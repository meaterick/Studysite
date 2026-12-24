// 브라우저 Web Worker에서 C 코드를 컴파일하고 실행하는 스크립트.
// 컴파일러(LLVM/Clang을 wasm으로 옮긴 YoWASP 배포판)는 첫 요청이 들어올 때만 CDN에서 내려받는다.
// 컴파일 결과도 wasm이라 이 워커 안에서 바로 실행하고, 서버는 전혀 관여하지 않는다.
//
// 학습자의 C 코드가 바깥과 주고받는 통로는 아래 createWasi의 함수와 execute의 host뿐이다(입력, 출력, 메모리 속 파일, 시계, 난수, 채점 결과).
// 네트워크·화면·이 컴퓨터의 파일에 닿는 함수를 넘겨주지 않으므로 코드가 이 사이트에 요청을 보낼 방법이 없다.
// 응답 헤더의 Content-Security-Policy(next.config.ts)도 컴파일러를 받는 주소 밖의 연결을 막는다.
const CLANG_VERSION = "22.0.0-git20695-13";
const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;

const MAX_STREAM_CHARS = 65536; // 화면에 보내는 출력의 한도
const MAX_WRITTEN_BYTES = 2 * 1024 * 1024; // 이만큼 쓰면 끝나지 않는 출력으로 보고 멈춘다
const MAX_FILE_CHARS = 20000; // 프로그램이 만든 파일을 화면에 보이는 한도
const EAGER_FLUSHES = 200; // 처음에는 줄마다 바로 보내 무한 루프에 빠지기 직전의 출력까지 보이게 하고,
const FLUSH_INTERVAL_MS = 60; // 출력이 많아지면 이 간격으로 모아 보낸다

// 오류가 난 줄을 찾으려면 호출 목록이 학습자의 함수까지 닿아야 한다.
Error.stackTraceLimit = 40;

const encoder = new TextEncoder();
const decoder = new TextDecoder();
let compiler = null;
let queue = Promise.resolve();
const supportObjects = new Map();

// ─── 컴파일러 ─────────────────────────────────────────────────────────
function loadCompiler() {
  if (compiler) return compiler;
  let shown = -1;
  compiler = import(CLANG_URL).then(async ({ runClang }) => {
    // 인자 없이 부르면 필요한 파일만 내려받는다.
    await runClang(null, {}, {
      fetchProgress: ({ totalLength, doneLength }) => {
        const percent = totalLength > 0 ? Math.min(100, Math.floor((doneLength / totalLength) * 100)) : 0;
        if (percent === shown) return;
        shown = percent;
        self.postMessage({ type: "loading", percent });
      },
    });
    self.postMessage({ type: "ready" });
    return runClang;
  });
  return compiler;
}

/** 컴파일 오류는 결과로 돌려주고, 컴파일러 자체의 고장은 예외로 던진다. */
async function compile(runClang, files, args, output) {
  const textDecoder = new TextDecoder();
  let diagnostics = "";
  const collect = (bytes) => {
    if (bytes) diagnostics += textDecoder.decode(bytes, { stream: true });
  };
  try {
    const out = await runClang(args, files, { stdout: collect, stderr: collect, decodeASCII: false });
    return { ok: true, diagnostics, binary: output ? out[output] : null };
  } catch (error) {
    if (error && typeof error.code === "number" && error.files) return { ok: false, diagnostics, binary: null };
    throw error;
  }
}

/** 실행을 돕는 코드(오류 안내, 채점 결과 보고)는 내용이 늘 같으므로 워커마다 한 번만 컴파일해 다시 쓴다. */
async function buildSupport(runClang, support) {
  const key = support.args.join(" ");
  if (!supportObjects.has(key)) {
    const { ok, diagnostics, binary } = await compile(runClang, support.files, support.args, support.output);
    if (!ok) throw new Error(diagnostics.slice(0, 200));
    supportObjects.set(key, binary);
  }
  return { [support.output]: supportObjects.get(key) };
}

// ─── 줄 번호 찾기 ─────────────────────────────────────────────────────
/** 프로그램에 함께 들어 있는 줄 번호 표(DWARF 4의 .debug_line)를 읽는다. 구간마다 [시작 주소, 파일, 줄] 목록을 돌려준다. */
function readLineTable(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ranges = [];
  let at = 0;
  const u8 = () => bytes[at++];
  const leb = (signed) => {
    let value = 0;
    let shift = 0;
    let byte;
    do {
      byte = u8();
      value |= (byte & 0x7f) << shift;
      shift += 7;
    } while (byte & 0x80);
    return signed && shift < 32 && byte & 0x40 ? value | (-1 << shift) : value;
  };
  const name = () => {
    const from = at;
    while (bytes[at] !== 0) at++;
    return decoder.decode(bytes.subarray(from, at++));
  };
  while (at + 4 <= bytes.length) {
    const end = at + 4 + view.getUint32(at, true);
    const version = view.getUint16(at + 4, true);
    if (version !== 4) {
      at = end;
      continue;
    }
    const programStart = at + 10 + view.getUint32(at + 6, true);
    at += 10;
    const minLength = u8();
    at += 2; // 한 명령의 최대 연산 수, is_stmt 기본값
    const lineBase = view.getInt8(at++);
    const lineRange = u8();
    const opcodeBase = u8();
    const lengths = [0];
    for (let i = 1; i < opcodeBase; i++) lengths.push(u8());
    while (bytes[at] !== 0) name();
    at++;
    const files = [""];
    while (bytes[at] !== 0) {
      files.push(name());
      leb();
      leb();
      leb();
    }
    at = programStart;
    let address = 0;
    let file = 1;
    let line = 1;
    let rows = [];
    const add = () => rows.push([address, files[file], line]);
    while (at < end) {
      const op = u8();
      if (op >= opcodeBase) {
        const adjusted = op - opcodeBase;
        address += Math.floor(adjusted / lineRange) * minLength;
        line += lineBase + (adjusted % lineRange);
        add();
      } else if (op === 0) {
        const next = leb() + at;
        const sub = u8();
        if (sub === 1) {
          // 지워진 함수의 줄은 주소가 0에서 시작한다.
          if (rows.length > 0 && rows[0][0] > 0) ranges.push({ from: rows[0][0], to: address, rows });
          address = 0;
          file = 1;
          line = 1;
          rows = [];
        } else if (sub === 2) address = view.getUint32(at, true);
        at = next;
      } else if (op === 1) add();
      else if (op === 2) address += leb() * minLength;
      else if (op === 3) line += leb(true);
      else if (op === 4) file = leb();
      else if (op === 8) address += Math.floor((255 - opcodeBase) / lineRange) * minLength;
      else if (op === 9) {
        address += view.getUint16(at, true);
        at += 2;
      } else for (let i = 0; i < lengths[op]; i++) leb();
    }
    at = end;
  }
  return ranges;
}

/** wasm 파일에서 코드 구역의 내용이 시작하는 위치. 줄 번호 표의 주소는 여기서부터 센다. */
function codeSectionStart(binary) {
  let at = 8;
  while (at < binary.length) {
    const id = binary[at++];
    let size = 0;
    let shift = 0;
    let byte;
    do {
      byte = binary[at++];
      size |= (byte & 0x7f) << shift;
      shift += 7;
    } while (byte & 0x80);
    if (id === 10) return at;
    at += size;
  }
  return 0;
}

/**
 * 호출 목록(Error의 stack)에서 학습자 파일(sources)에 있는 가장 가까운 줄을 찾는다.
 * 크롬과 파이어폭스는 호출마다 wasm 안의 위치를 적어 준다. 적지 않는 브라우저에서는 null이다.
 */
function createLocator(program, binary, sources) {
  let table = null;
  return (stack) => {
    if (!table) {
      const [section] = WebAssembly.Module.customSections(program, ".debug_line");
      table = { start: codeSectionStart(binary), ranges: section ? readLineTable(new Uint8Array(section)) : [] };
    }
    for (const [, offset] of String(stack).matchAll(/wasm-function\[\d+\]:0x([0-9a-f]+)/g)) {
      const address = parseInt(offset, 16) - table.start;
      const range = table.ranges.find((r) => address >= r.from && address < r.to);
      if (!range) continue;
      let found = range.rows[0];
      for (const row of range.rows) {
        if (row[0] > address) break;
        found = row;
      }
      if (sources.includes(found[1]) && found[2] > 0) return { file: found[1], line: found[2] };
    }
    return null;
  };
}

// ─── 실행 ─────────────────────────────────────────────────────────────
class ProgramExit extends Error {
  constructor(code) {
    super("exit");
    this.code = code;
  }
}
class OutputLimit extends Error {}
/** 검사에 걸려 멈춤 */
class Stopped extends Error {
  constructor(problem) {
    super("stopped");
    this.problem = problem;
  }
}
/** 채점 코드가 실행한 학습자의 프로그램이 스스로 끝나지 못함 */
class ChildFailed extends Error {
  constructor(result) {
    super("child");
    this.result = result;
  }
}

const ERRNO = { SUCCESS: 0, BADF: 8, EXIST: 20, INVAL: 28, NOENT: 44, NOSYS: 52, SPIPE: 70 };

/** 줄 단위로 모아 보낸다. 끝나지 않은 줄은 입력을 기다릴 때나 프로그램이 끝날 때 보낸다. text에는 줄바꿈이 그대로 들어 있다. */
function createStream(id, name) {
  const streamDecoder = new TextDecoder();
  let pending = "";
  let sent = 0;
  let flushes = 0;
  let lastFlush = 0;
  let truncated = false;
  const post = (text) => {
    if (truncated || text === "") return;
    if (sent + text.length > MAX_STREAM_CHARS) {
      truncated = true;
      self.postMessage({ type: "stream", id, name, text: `${text.slice(0, Math.max(0, MAX_STREAM_CHARS - sent))}\n...(출력 한도를 초과해 이후 내용은 생략했습니다)\n` });
      return;
    }
    sent += text.length;
    self.postMessage({ type: "stream", id, name, text });
  };
  return {
    write(bytes) {
      pending += streamDecoder.decode(bytes, { stream: true });
      const now = performance.now();
      if (flushes >= EAGER_FLUSHES && now - lastFlush < FLUSH_INTERVAL_MS && pending.length < 4096) return;
      const end = pending.lastIndexOf("\n") + 1;
      if (end === 0) return;
      flushes += 1;
      lastFlush = now;
      post(pending.slice(0, end));
      pending = pending.slice(end);
    },
    flush() {
      post(pending);
      pending = "";
    },
  };
}

/** 메모리 속 파일들. 폴더는 없다. */
function createFiles(initial = {}) {
  const files = new Map();
  const create = (name, bytes = new Uint8Array(0)) => {
    const file = { bytes, size: bytes.length, changed: false };
    files.set(name, file);
    return file;
  };
  for (const [name, text] of Object.entries(initial)) create(name, encoder.encode(text));
  return {
    files,
    create,
    put(file, at, bytes) {
      const end = at + bytes.length;
      if (end > file.bytes.length) {
        const grown = new Uint8Array(Math.max(end, file.bytes.length * 2, 256));
        grown.set(file.bytes.subarray(0, file.size));
        file.bytes = grown;
      }
      file.bytes.set(bytes, at);
      file.size = Math.max(file.size, end);
      file.changed = true;
    },
    /** 실행이 끝났을 때 남아 있는 파일. changed는 프로그램이 만들거나 고쳤다는 뜻이다. */
    list() {
      return [...files].map(([name, { bytes, size, changed }]) => ({ name, changed, text: decoder.decode(bytes.subarray(0, Math.min(size, MAX_FILE_CHARS))) }));
    },
  };
}

/**
 * C 라이브러리(wasi-libc)가 부르는 시스템 함수.
 * 0은 입력, 1은 표준 출력, 2는 표준 오류, 3은 파일이 있는 폴더, 4부터는 프로그램이 연 파일이다.
 */
function createWasi({ args, disk, write, read, onOpen, onClose }) {
  let memory = null;
  let written = 0;
  const argv = args.map((arg) => encoder.encode(`${arg}\0`));
  const opened = [];
  const view = () => new DataView(memory.buffer);
  const bytesAt = (ptr, length) => new Uint8Array(memory.buffer, ptr, length);
  const setU32 = (ptr, value) => view().setUint32(ptr, value, true);
  const setU64 = (ptr, value) => view().setBigUint64(ptr, BigInt(value), true);
  const nameAt = (ptr, length) => decoder.decode(bytesAt(ptr, length)).replace(/^(\.?\/)+/, "");
  const buffers = (iovs, count) => Array.from({ length: count }, (_, i) => bytesAt(view().getUint32(iovs + i * 8, true), view().getUint32(iovs + i * 8 + 4, true)));
  const stat = (ptr, type, size) => {
    bytesAt(ptr, 64).fill(0);
    view().setUint8(ptr + 16, type);
    setU64(ptr + 24, 1);
    setU64(ptr + 32, size);
    return ERRNO.SUCCESS;
  };
  const FOLDER = 3;
  const REGULAR = 4;

  const wasi = {
    args_sizes_get(countPtr, sizePtr) {
      setU32(countPtr, argv.length);
      setU32(sizePtr, argv.reduce((sum, a) => sum + a.length, 0));
      return ERRNO.SUCCESS;
    },
    args_get(argvPtr, bufPtr) {
      let at = bufPtr;
      argv.forEach((arg, i) => {
        setU32(argvPtr + i * 4, at);
        bytesAt(at, arg.length).set(arg);
        at += arg.length;
      });
      return ERRNO.SUCCESS;
    },
    environ_sizes_get(countPtr, sizePtr) {
      setU32(countPtr, 0);
      setU32(sizePtr, 0);
      return ERRNO.SUCCESS;
    },
    environ_get: () => ERRNO.SUCCESS,
    clock_res_get(_id, ptr) {
      setU64(ptr, 1000);
      return ERRNO.SUCCESS;
    },
    clock_time_get(id, _precision, ptr) {
      const ms = id === 0 ? Date.now() : performance.now();
      setU64(ptr, Math.round(ms * 1e6));
      return ERRNO.SUCCESS;
    },
    random_get(ptr, length) {
      for (let at = 0; at < length; at += 65536) crypto.getRandomValues(bytesAt(ptr + at, Math.min(65536, length - at)));
      return ERRNO.SUCCESS;
    },
    fd_write(fd, iovs, count, writtenPtr) {
      const file = opened[fd];
      if (fd !== 1 && fd !== 2 && !file) return ERRNO.BADF;
      let total = 0;
      for (const bytes of buffers(iovs, count)) {
        if (bytes.length === 0) continue;
        if (file) {
          if (file.append) file.at = file.data.size;
          disk.put(file.data, file.at, bytes);
          file.at += bytes.length;
        } else write(fd, bytes);
        total += bytes.length;
      }
      setU32(writtenPtr, total);
      written += total;
      if (written > MAX_WRITTEN_BYTES) throw new OutputLimit();
      return ERRNO.SUCCESS;
    },
    fd_read(fd, iovs, count, readPtr) {
      const file = opened[fd];
      if (fd !== 0 && !file) return ERRNO.BADF;
      let total = 0;
      for (const bytes of buffers(iovs, count)) {
        if (bytes.length === 0) continue;
        const from = file ? file.data.bytes.subarray(file.at, Math.min(file.data.size, file.at + bytes.length)) : read(bytes.length);
        bytes.set(from);
        if (file) file.at += from.length;
        total += from.length;
        if (!file || from.length < bytes.length) break; // 입력은 한 번에 한 줄씩 준다.
      }
      setU32(readPtr, total);
      return ERRNO.SUCCESS;
    },
    fd_fdstat_get(fd, ptr) {
      if (fd > 3 && !opened[fd]) return ERRNO.BADF;
      bytesAt(ptr, 24).fill(0);
      // 문자 장치이면서 위치 이동 권한이 없으면 C 라이브러리가 터미널로 보고 줄마다 내보낸다.
      view().setUint8(ptr, fd < 3 ? 2 : fd === 3 ? FOLDER : REGULAR);
      setU64(ptr + 8, fd === 0 ? 1 << 1 : fd < 3 ? 1 << 6 : 0x1fffffff);
      setU64(ptr + 16, fd === 3 ? 0x1fffffff : 0);
      return ERRNO.SUCCESS;
    },
    fd_fdstat_set_flags: () => ERRNO.SUCCESS,
    fd_filestat_get(fd, ptr) {
      if (fd > 3 && !opened[fd]) return ERRNO.BADF;
      return fd === 3 ? stat(ptr, FOLDER, 0) : stat(ptr, fd < 3 ? 2 : REGULAR, opened[fd]?.data.size ?? 0);
    },
    fd_prestat_get(fd, ptr) {
      if (fd !== 3) return ERRNO.BADF;
      setU32(ptr, 0);
      setU32(ptr + 4, 1);
      return ERRNO.SUCCESS;
    },
    fd_prestat_dir_name(_fd, ptr) {
      bytesAt(ptr, 1)[0] = 47; // "/"
      return ERRNO.SUCCESS;
    },
    path_open(_dir, _flags, namePtr, nameLength, create, rights, _inherited, flags, fdPtr) {
      const name = nameAt(namePtr, nameLength);
      let data = disk.files.get(name);
      if (data && create & 4) return ERRNO.EXIST;
      if (!data && (!(create & 1) || name === "" || name.includes("/"))) return ERRNO.NOENT;
      if (!data) {
        data = disk.create(name);
        data.changed = true;
      } else if (create & 8) {
        data.size = 0;
        data.changed = true;
      }
      let fd = 4;
      while (opened[fd]) fd++;
      opened[fd] = { data, at: 0, append: !!(flags & 1), writable: !!(rights & 64n) };
      onOpen(fd, name);
      setU32(fdPtr, fd);
      return ERRNO.SUCCESS;
    },
    fd_seek(fd, offset, whence, positionPtr) {
      const file = opened[fd];
      if (!file) return fd < 3 ? ERRNO.SPIPE : ERRNO.BADF;
      const at = (whence === 0 ? 0 : whence === 1 ? file.at : file.data.size) + Number(offset);
      if (at < 0) return ERRNO.INVAL;
      file.at = at;
      setU64(positionPtr, at);
      return ERRNO.SUCCESS;
    },
    fd_tell(fd, positionPtr) {
      if (!opened[fd]) return ERRNO.BADF;
      setU64(positionPtr, opened[fd].at);
      return ERRNO.SUCCESS;
    },
    fd_filestat_set_size(fd, size) {
      if (!opened[fd]) return ERRNO.BADF;
      const { data } = opened[fd];
      if (Number(size) > data.size) disk.put(data, data.size, new Uint8Array(Number(size) - data.size));
      data.size = Number(size);
      data.changed = true;
      return ERRNO.SUCCESS;
    },
    fd_sync: () => ERRNO.SUCCESS,
    fd_datasync: () => ERRNO.SUCCESS,
    fd_close(fd) {
      if (fd > 3 && !opened[fd]) return ERRNO.BADF;
      delete opened[fd];
      onClose(fd);
      return ERRNO.SUCCESS;
    },
    path_filestat_get(_dir, _flags, namePtr, nameLength, ptr) {
      const name = nameAt(namePtr, nameLength);
      if (name === "" || name === ".") return stat(ptr, FOLDER, 0);
      const file = disk.files.get(name);
      return file ? stat(ptr, REGULAR, file.size) : ERRNO.NOENT;
    },
    path_unlink_file(_dir, namePtr, nameLength) {
      return disk.files.delete(nameAt(namePtr, nameLength)) ? ERRNO.SUCCESS : ERRNO.NOENT;
    },
    path_rename(_dir, fromPtr, fromLength, _toDir, toPtr, toLength) {
      const from = nameAt(fromPtr, fromLength);
      const file = disk.files.get(from);
      if (!file) return ERRNO.NOENT;
      disk.files.delete(from);
      disk.files.set(nameAt(toPtr, toLength), file);
      file.changed = true;
      return ERRNO.SUCCESS;
    },
    proc_exit(code) {
      throw new ProgramExit(code);
    },
  };
  return {
    // 여기에 없는 기능(폴더 만들기, 잠들기 등)은 "지원하지 않음" 오류를 돌려준다.
    imports: new Proxy(wasi, { get: (target, name) => target[name] ?? (() => ERRNO.NOSYS) }),
    attach(instance) {
      memory = instance.exports.memory;
    },
  };
}

/**
 * 프로그램 하나를 처음부터 끝까지 실행한다. 실행마다 메모리를 새로 만들므로 앞 실행의 전역 변수가 남지 않는다.
 * test가 0 이상이면 그 번호의 채점 항목을, 아니면 main을 실행한다. 채점 항목은 다시 이 함수로 학습자의 main을 실행할 수 있다.
 */
function execute(program, { locate, placeText, test = -1, args = [], input = "", disk, failing = 0, emit, echo }) {
  let memory = null;
  let rest = encoder.encode(input);
  let captured = null;
  let child = null;
  let allocations = 0;
  let noInput = false;
  const reports = [];
  const leaks = [];
  const sites = new Map();
  const openFiles = new Map();
  const texts = { 1: "", 2: "", 3: "" };
  const textAt = (ptr) => {
    const bytes = new Uint8Array(memory.buffer);
    let end = ptr;
    while (bytes[end] !== 0) end++;
    return decoder.decode(bytes.subarray(ptr, end));
  };
  const wordAt = (ptr) => new DataView(memory.buffer).getUint32(ptr, true);
  const siteOf = (id) => {
    const site = sites.get(id);
    return site ? locate(site.stack) : null;
  };
  /** 실행 지원 코드가 @A번호@(할당한 곳), @F번호@(해제한 곳)로 적은 자리에 줄 번호를 넣는다. */
  const fill = (text) =>
    text.replace(/@([AF])(\d+)@/g, (_, kind, id) => {
      const place = placeText(siteOf(Number(id)));
      if (kind === "A") return place ? `${place}에서 할당한 ` : "할당한 ";
      return place ? `${place}에서 해제했습니다.` : "이미 해제했습니다.";
    });
  /** 해제하지 않은 메모리를 할당한 줄마다 모아 한 문장으로 적는다. */
  const leakText = () => {
    if (leaks.length === 0) return "";
    const bytes = leaks.reduce((sum, l) => sum + l.size, 0);
    const places = new Map();
    for (const { id } of leaks) {
      const place = placeText(siteOf(id));
      if (place) places.set(place, (places.get(place) ?? 0) + 1);
    }
    const list = [...places].slice(0, 4).map(([place, count]) => (places.size > 1 ? `${place} ${count}곳` : place));
    return `해제하지 않은 메모리가 ${leaks.length}곳(${bytes}바이트) 있습니다.${list.length ? ` 할당한 곳은 ${list.join(", ")}입니다.` : ""}`;
  };
  const unclosedText = ({ name, stack }) => {
    const place = placeText(locate(stack));
    return `닫지 않은 파일이 있습니다: ${name}${place ? `(${place}에서 열었습니다)` : ""}.`;
  };
  /** 돌려주지 않은 메모리와 닫지 않은 파일 */
  const leftoverText = () => [leakText(), ...[...openFiles.values()].map(unclosedText)].filter(Boolean).join(" ");

  const host = {
    mode: () => test,
    failing: () => failing,
    stop(filePtr, line, textPtr) {
      const file = textAt(filePtr);
      const { stack } = new Error();
      throw new Stopped({ message: fill(textAt(textPtr)), ...(line > 0 ? { file, line } : (locate(stack) ?? { file: "", line: 0 })) });
    },
    report: (kind, textPtr) => void reports.push({ kind: String.fromCharCode(kind), text: textAt(textPtr) }),
    site(id) {
      // 할당이 아주 많으면 뒤의 것은 줄 번호를 기억하지 않는다.
      if (++allocations < 20000) sites.set(id, new Error());
    },
    leak: (id, size) => void leaks.push({ id, size }),
    spawn(inputPtr, argsPtr, failing) {
      const list = [];
      for (let at = argsPtr; argsPtr && wordAt(at) !== 0; at += 4) list.push(textAt(wordAt(at)));
      const decoders = { 1: new TextDecoder(), 2: new TextDecoder() };
      texts[1] = "";
      texts[2] = "";
      child = execute(program, { locate, placeText, args: list, input: textAt(inputPtr), disk, failing, emit: (fd, bytes) => void (texts[fd] += decoders[fd].decode(bytes, { stream: true })) });
      if (child.problem || child.trap || child.outputLimit) throw new ChildFailed(child);
      return child.exitCode;
    },
    capture: () => void (captured = new TextDecoder()),
    text(which, ptr, size) {
      if (which === 3) captured = null;
      const text = which === 4 ? [leftoverText(), child?.leaks ?? ""].filter(Boolean).join(" ") : texts[which];
      const bytes = encoder.encode(text);
      if (ptr) new Uint8Array(memory.buffer, ptr, size).set(bytes.subarray(0, size));
      if (ptr && which === 3) texts[3] = "";
      return bytes.length;
    },
    input: (textPtr) => void (rest = encoder.encode(textAt(textPtr))),
  };
  const wasi = createWasi({
    args: ["program", ...args],
    disk,
    write(fd, bytes) {
      if (captured && fd === 1) texts[3] += captured.decode(bytes, { stream: true });
      else emit?.(fd, bytes);
    },
    read(size) {
      const newline = rest.indexOf(10);
      const line = rest.subarray(0, Math.min(size, newline < 0 ? rest.length : newline + 1));
      rest = rest.subarray(line.length);
      if (line.length > 0) echo?.(line);
      else if (input === "") noInput = true;
      return line;
    },
    onOpen: (fd, name) => void openFiles.set(fd, { name, stack: new Error().stack }),
    onClose: (fd) => void openFiles.delete(fd),
  });

  const result = { exitCode: 0, problem: null, trap: null, stack: "", outputLimit: false };
  try {
    const instance = new WebAssembly.Instance(program, { wasi_snapshot_preview1: wasi.imports, aegis: host });
    memory = instance.exports.memory;
    wasi.attach(instance);
    instance.exports._start();
  } catch (error) {
    if (error instanceof ProgramExit) result.exitCode = error.code;
    else if (error instanceof Stopped) result.problem = error.problem;
    else if (error instanceof OutputLimit) result.outputLimit = true;
    else if (error instanceof ChildFailed) return { ...error.result, reports: [] };
    else {
      result.trap = String((error && error.message) || error);
      result.stack = String((error && error.stack) || "").slice(0, 8000);
      const place = locate(result.stack);
      if (place) result.place = place;
    }
  }
  return { ...result, reports, noInput, leaks: result.problem || result.trap ? "" : leftoverText() };
}

// ─── 요청 처리 ────────────────────────────────────────────────────────
/**
 * files: 컴파일할 파일 { 이름: 내용 } / args: clang 명령 / output: 실행할 wasm 파일 이름(없으면 컴파일만 한다)
 * support: 함께 연결할 실행 지원 코드의 컴파일 명령
 * sources: 줄 번호를 알릴 파일의 이름(첫 항목은 편집기에 보이는 파일)
 * runs: 실행 목록. test는 채점 항목의 번호이고 없으면 main을 실행한다. input은 키보드 입력, data는 처음부터 있는 파일이다.
 * streaming: 표준 출력과 표준 오류를 보낼지 여부
 */
async function runJob({ id, files, args, output, support, sources = [], runs, streaming }) {
  try {
    const runClang = await loadCompiler();
    self.postMessage({ type: "status", id, status: "compiling" });
    const objects = support ? await buildSupport(runClang, support) : {};
    const compiled = await compile(runClang, { ...files, ...objects }, args, output);
    self.postMessage({ type: "compiled", id, ok: compiled.ok, diagnostics: compiled.diagnostics });
    if (compiled.ok && compiled.binary) {
      const program = await WebAssembly.compile(compiled.binary);
      const locate = createLocator(program, compiled.binary, sources);
      const placeText = (place) => (place ? `${sources.length > 1 ? `${place.file} ` : ""}${place.line}번째 줄` : "");
      runs.forEach(({ test, input, data, args: programArgs }, index) => {
        self.postMessage({ type: "run-start", id, index });
        const disk = createFiles(data);
        const streams = streaming ? { 1: createStream(id, "stdout"), 2: createStream(id, "stderr") } : null;
        const result = execute(program, {
          locate,
          placeText,
          test,
          input,
          args: programArgs,
          disk,
          emit: streams && ((fd, bytes) => streams[fd].write(bytes)),
          // 터미널에서 친 글자가 화면에 남는 것처럼, 읽어 간 입력을 출력 사이에 보여 준다.
          echo: streams && ((line) => {
            streams[1].flush();
            self.postMessage({ type: "stream", id, name: "stdin", text: decoder.decode(line) });
          }),
        });
        streams?.[1].flush();
        streams?.[2].flush();
        self.postMessage({ type: "run-done", id, index, ...result, files: streaming ? disk.list() : [] });
      });
    }
    self.postMessage({ type: "done", id });
  } catch (error) {
    self.postMessage({ type: "failed", id, message: String((error && error.message) || error).slice(0, 300) });
  }
}

self.onmessage = (event) => {
  const message = event.data;
  if (message.type === "preload") {
    // 지원 코드를 미리 컴파일하면 컴파일러도 한 번 돌아가 첫 실행이 빨라진다.
    queue = queue.then(async () => {
      try {
        await buildSupport(await loadCompiler(), message.support);
      } catch {
        self.postMessage({ type: "preload-failed" });
      }
    });
  } else if (message.type === "job") {
    queue = queue.then(() => runJob(message));
  }
};
