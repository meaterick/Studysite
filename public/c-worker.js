// 브라우저 Web Worker에서 C 코드를 컴파일하고 실행하는 스크립트.
// 컴파일러(LLVM/Clang을 wasm으로 옮긴 YoWASP 배포판)는 첫 요청이 들어올 때만 CDN에서 내려받는다.
// 컴파일 결과도 wasm이라 이 워커 안에서 바로 실행하고, 서버는 전혀 관여하지 않는다.
//
// 학습자의 C 코드가 바깥과 주고받는 통로는 아래 createWasi의 함수뿐이다(출력, 채점 결과, 시계, 난수).
// 네트워크·파일·화면에 닿는 함수를 넘겨주지 않으므로 코드가 이 사이트에 요청을 보낼 방법이 없다.
// 응답 헤더의 Content-Security-Policy(next.config.ts)도 컴파일러를 받는 주소 밖의 연결을 막는다.
const CLANG_VERSION = "22.0.0-git20695-13";
const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;

const MAX_STREAM_CHARS = 65536; // 화면에 보내는 출력의 한도
const MAX_WRITTEN_BYTES = 2 * 1024 * 1024; // 이만큼 쓰면 끝나지 않는 출력으로 보고 멈춘다
const MAX_REPORT_CHARS = 8192;
const EAGER_FLUSHES = 200; // 처음에는 줄마다 바로 보내 무한 루프에 빠지기 직전의 출력까지 보이게 하고,
const FLUSH_INTERVAL_MS = 60; // 출력이 많아지면 이 간격으로 모아 보낸다

const encoder = new TextEncoder();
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
  const decoder = new TextDecoder();
  let diagnostics = "";
  const collect = (bytes) => {
    if (bytes) diagnostics += decoder.decode(bytes, { stream: true });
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

// ─── 실행 ─────────────────────────────────────────────────────────────
class ProgramExit extends Error {
  constructor(code) {
    super("exit");
    this.code = code;
  }
}
class OutputLimit extends Error {}

const ERRNO = { SUCCESS: 0, BADF: 8, NOSYS: 52, SPIPE: 70 };

/** 줄 단위로 모아 보낸다. 끝나지 않은 줄은 프로그램이 끝날 때 보낸다. */
function createStream(id, name) {
  const decoder = new TextDecoder();
  let pending = "";
  let sent = 0;
  let flushes = 0;
  let lastFlush = 0;
  let truncated = false;
  const post = (text) => {
    if (truncated) return;
    if (sent + text.length > MAX_STREAM_CHARS) {
      truncated = true;
      self.postMessage({ type: "stream", id, name, text: `${text.slice(0, Math.max(0, MAX_STREAM_CHARS - sent))}\n...(출력 한도를 초과해 이후 내용은 생략했습니다)` });
      return;
    }
    sent += text.length + 1;
    self.postMessage({ type: "stream", id, name, text });
  };
  return {
    write(bytes) {
      pending += decoder.decode(bytes, { stream: true });
      const now = performance.now();
      if (flushes >= EAGER_FLUSHES && now - lastFlush < FLUSH_INTERVAL_MS && pending.length < 4096) return;
      const end = pending.lastIndexOf("\n");
      if (end < 0) return;
      flushes += 1;
      lastFlush = now;
      post(pending.slice(0, end));
      pending = pending.slice(end + 1);
    },
    end() {
      pending += decoder.decode();
      if (pending.endsWith("\n")) pending = pending.slice(0, -1);
      else if (pending === "") return;
      post(pending);
      pending = "";
    },
  };
}

function createWasi(args, write) {
  let memory = null;
  let written = 0;
  const argv = args.map((arg) => encoder.encode(`${arg}\0`));
  const view = () => new DataView(memory.buffer);
  const setU32 = (ptr, value) => view().setUint32(ptr, value, true);
  const setU64 = (ptr, value) => view().setBigUint64(ptr, value, true);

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
        new Uint8Array(memory.buffer).set(arg, at);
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
      setU64(ptr, 1000n);
      return ERRNO.SUCCESS;
    },
    clock_time_get(id, _precision, ptr) {
      const ms = id === 0 ? Date.now() : performance.now();
      setU64(ptr, BigInt(Math.round(ms * 1e6)));
      return ERRNO.SUCCESS;
    },
    random_get(ptr, length) {
      for (let at = 0; at < length; at += 65536) {
        crypto.getRandomValues(new Uint8Array(memory.buffer, ptr + at, Math.min(65536, length - at)));
      }
      return ERRNO.SUCCESS;
    },
    // 1 표준 출력, 2 표준 오류, 3 채점 결과
    fd_write(fd, iovs, count, writtenPtr) {
      if (fd < 1 || fd > 3) return ERRNO.BADF;
      let total = 0;
      for (let i = 0; i < count; i++) {
        const ptr = view().getUint32(iovs + i * 8, true);
        const length = view().getUint32(iovs + i * 8 + 4, true);
        if (length > 0) write(fd, new Uint8Array(memory.buffer, ptr, length));
        total += length;
      }
      setU32(writtenPtr, total);
      written += total;
      if (written > MAX_WRITTEN_BYTES) throw new OutputLimit();
      return ERRNO.SUCCESS;
    },
    // 키보드 입력은 없다. 읽으면 곧바로 파일 끝(EOF)이다.
    fd_read(fd, _iovs, _count, readPtr) {
      if (fd !== 0) return ERRNO.BADF;
      setU32(readPtr, 0);
      return ERRNO.SUCCESS;
    },
    fd_fdstat_get(fd, ptr) {
      if (fd > 3) return ERRNO.BADF;
      new Uint8Array(memory.buffer, ptr, 24).fill(0);
      // 문자 장치이면서 위치 이동 권한이 없으면 C 라이브러리가 터미널로 보고 줄마다 내보낸다.
      view().setUint8(ptr, 2);
      setU64(ptr + 8, BigInt(fd === 0 ? 1 << 1 : 1 << 6));
      return ERRNO.SUCCESS;
    },
    fd_prestat_get: () => ERRNO.BADF,
    fd_close: () => ERRNO.SUCCESS,
    fd_seek: () => ERRNO.SPIPE,
    proc_exit(code) {
      throw new ProgramExit(code);
    },
  };
  return {
    // 여기에 없는 기능(파일 열기, 잠들기 등)은 "지원하지 않음" 오류를 돌려준다.
    imports: new Proxy(wasi, { get: (target, name) => target[name] ?? (() => ERRNO.NOSYS) }),
    attach(instance) {
      memory = instance.exports.memory;
    },
  };
}

async function execute(id, program, args, streaming) {
  const reportDecoder = new TextDecoder();
  let report = "";
  const streams = streaming ? { 1: createStream(id, "stdout"), 2: createStream(id, "stderr") } : {};
  const wasi = createWasi(["program", ...args], (fd, bytes) => {
    if (fd === 3) {
      if (report.length < MAX_REPORT_CHARS) report += reportDecoder.decode(bytes, { stream: true });
    } else {
      streams[fd]?.write(bytes);
    }
  });
  const instance = await WebAssembly.instantiate(program, { wasi_snapshot_preview1: wasi.imports });
  wasi.attach(instance);
  const result = { exitCode: 0, trap: null, stack: "", outputLimit: false };
  try {
    instance.exports._start();
  } catch (error) {
    if (error instanceof ProgramExit) result.exitCode = error.code;
    else if (error instanceof OutputLimit) result.outputLimit = true;
    else {
      result.trap = String((error && error.message) || error);
      result.stack = String((error && error.stack) || "").slice(0, 4000);
    }
  }
  streams[1]?.end();
  streams[2]?.end();
  return { ...result, report };
}

// ─── 요청 처리 ────────────────────────────────────────────────────────
/**
 * files: 컴파일할 파일 { 이름: 내용 } / args: clang 명령 / output: 실행할 wasm 파일 이름(없으면 컴파일만 한다)
 * support: 함께 연결할 실행 지원 코드의 컴파일 명령
 * runs: 실행할 때마다 넘길 인자 목록. 실행마다 메모리를 새로 만들므로 앞 실행의 전역 변수가 남지 않는다.
 * streaming: 표준 출력과 표준 오류를 보낼지 여부
 */
async function runJob({ id, files, args, output, support, runs, streaming }) {
  try {
    const runClang = await loadCompiler();
    self.postMessage({ type: "status", id, status: "compiling" });
    const objects = support ? await buildSupport(runClang, support) : {};
    const compiled = await compile(runClang, { ...files, ...objects }, args, output);
    self.postMessage({ type: "compiled", id, ok: compiled.ok, diagnostics: compiled.diagnostics });
    if (compiled.ok && compiled.binary) {
      const program = await WebAssembly.compile(compiled.binary);
      for (let index = 0; index < runs.length; index++) {
        self.postMessage({ type: "run-start", id, index });
        self.postMessage({ type: "run-done", id, index, ...(await execute(id, program, runs[index], streaming)) });
      }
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
        const runClang = await loadCompiler();
        for (const support of message.supports) await buildSupport(runClang, support);
      } catch {
        self.postMessage({ type: "preload-failed" });
      }
    });
  } else if (message.type === "job") {
    queue = queue.then(() => runJob(message));
  }
};
