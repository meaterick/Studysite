// 브라우저 Web Worker에서 Python 코드를 실행하는 스크립트.
// 메인 스레드를 막지 않기 위해 실행은 전부 이 워커 안에서 일어나고,
// Pyodide(wasm으로 컴파일된 CPython)는 첫 실행 요청이 들어올 때만
// CDN에서 지연 로드된다. 서버는 전혀 관여하지 않는다.
//
// 학습 자료의 코드 셀은 전역 이름공간 하나를 함께 쓰고, 과제 작업 공간(노트북)은
// 과제마다 별도 이름공간(ns)을 써서 셀 사이에 변수를 이어 쓰되 다른 페이지와는 섞이지 않게 한다.
const PYODIDE_VERSION = "v0.29.5";
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`;

// ─── 네트워크 차단 ─────────────────────────────────────────────────────
// 이 워커는 사이트와 같은 출처에서 돌기 때문에, 막지 않으면 Python 코드가 `from js import fetch`
// 등으로 로그인 쿠키가 실린 요청을 사이트에 보낼 수 있다. 운영자가 스터디원의 제출본을 다시 실행할 때
// 그 코드가 운영자 권한으로 서버 액션(채점 등)을 호출하거나 운영자 화면을 읽어 가지 못하도록,
// Pyodide CDN 말고는 어떤 네트워크 요청도, 다른 워커 생성도 할 수 없게 한다.
// (응답 헤더의 Content-Security-Policy(next.config.ts)가 브라우저 수준에서 같은 제한을 한 번 더 건다.)
(function lockDownNetwork() {
  const nativeFetch = self.fetch.bind(self);
  const nativeImportScripts = self.importScripts.bind(self);
  const allowed = (url) => {
    try {
      return new URL(String(url), PYODIDE_CDN).href.startsWith(PYODIDE_CDN);
    } catch {
      return false;
    }
  };
  const blocked = (name) =>
    function () {
      throw new Error(`${name} is disabled in this sandbox`);
    };
  const guards = {
    fetch(input, init) {
      const url = typeof input === "string" || input instanceof URL ? input : input && input.url;
      if (!allowed(url)) return Promise.reject(new TypeError("Network access is disabled in this sandbox"));
      // 인증 정보(쿠키)는 절대 싣지 않는다.
      return nativeFetch(input, { ...(init || {}), credentials: "omit" });
    },
    importScripts(...urls) {
      if (!urls.every(allowed)) throw new Error("importScripts is disabled in this sandbox");
      return nativeImportScripts(...urls);
    },
    XMLHttpRequest: blocked("XMLHttpRequest"),
    WebSocket: blocked("WebSocket"),
    EventSource: blocked("EventSource"),
    Worker: blocked("Worker"),
    SharedWorker: blocked("SharedWorker"),
    BroadcastChannel: blocked("BroadcastChannel"),
    WebTransport: blocked("WebTransport"),
    fetchLater: blocked("fetchLater"),
    caches: undefined,
    indexedDB: undefined,
  };
  for (const [name, value] of Object.entries(guards)) {
    // 프로토타입 체인에 원본이 남아 있으면 Object.getPrototypeOf(self).fetch로 되찾을 수 있으므로 모두 덮는다.
    for (let obj = self; obj; obj = Object.getPrototypeOf(obj)) {
      if (obj === self || Object.prototype.hasOwnProperty.call(obj, name)) {
        try {
          Object.defineProperty(obj, name, { value, writable: false, configurable: false, enumerable: false });
        } catch {
          // 이미 설정할 수 없는 속성이면 건너뛴다.
        }
      }
    }
  }
})();

let pyodideReadyPromise = null;
const namespaces = new Map();
let runQueue = Promise.resolve();
let activeRequestId = null;

const MAX_STREAM_CHARS = 65536;
const FLUSH_INTERVAL_MS = 60;
let streamBuf = { stdout: "", stderr: "" };
let streamCount = 0;
let streamTruncated = false;
let flushTimer = null;

function flushStreams() {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  const id = activeRequestId;
  if (streamBuf.stdout) {
    postMessage({ id, type: "stream", stream: "stdout", text: streamBuf.stdout });
    streamBuf.stdout = "";
  }
  if (streamBuf.stderr) {
    postMessage({ id, type: "stream", stream: "stderr", text: streamBuf.stderr });
    streamBuf.stderr = "";
  }
}

function enqueueStream(kind, text) {
  if (streamTruncated) return;
  const line = streamBuf[kind] ? `\n${text}` : text;
  if (streamCount + line.length > MAX_STREAM_CHARS) {
    const remain = Math.max(0, MAX_STREAM_CHARS - streamCount);
    if (remain > 0) streamBuf[kind] += line.slice(0, remain);
    streamBuf[kind] += "\n...(출력 한도를 초과해 이후 내용은 생략했습니다)";
    streamCount = MAX_STREAM_CHARS;
    streamTruncated = true;
    flushStreams();
    return;
  }
  streamBuf[kind] += line;
  streamCount += line.length;
  if (flushTimer === null) {
    flushTimer = setTimeout(flushStreams, FLUSH_INTERVAL_MS);
  }
}

function resetStreamState(id) {
  flushStreams();
  activeRequestId = id;
  streamBuf = { stdout: "", stderr: "" };
  streamCount = 0;
  streamTruncated = false;
}

// matplotlib은 화면이 없는 워커에서 동작하도록 Agg 백엔드를 쓰고, 실행이 끝나면 열린 그림을
// PNG(base64)로 모아 돌려준다. plt.show()가 내는 "non-interactive" 경고는 숨긴다.
const SETUP_CODE = `
import os, warnings
os.environ["MPLBACKEND"] = "agg"
warnings.filterwarnings("ignore", message=".*non-interactive.*")
warnings.filterwarnings("ignore", message=".*FigureCanvasAgg.*")

def __aegis_collect_figures():
    import sys
    if "matplotlib.pyplot" not in sys.modules:
        return []
    import io, base64
    import matplotlib.pyplot as plt
    images = []
    for num in plt.get_fignums()[:6]:
        fig = plt.figure(num)
        buf = io.BytesIO()
        fig.savefig(buf, format="png", dpi=96, bbox_inches="tight")
        images.append(base64.b64encode(buf.getvalue()).decode("ascii"))
    plt.close("all")
    return images
`;

function loadPyodideOnce() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = Promise.resolve()
      .then(() => {
        importScripts(`${PYODIDE_CDN}pyodide.js`);
        return loadPyodide({ indexURL: PYODIDE_CDN });
      })
      .then(async (pyodide) => {
        pyodide.setStdout({
          batched: (text) => enqueueStream("stdout", text),
        });
        pyodide.setStderr({
          batched: (text) => enqueueStream("stderr", text),
        });
        await pyodide.runPythonAsync(SETUP_CODE);
        return pyodide;
      })
      .catch((err) => {
        // 일시적인 CDN/네트워크 오류 시 다음 실행에서 재시도할 수 있도록 캐시를 비운다.
        pyodideReadyPromise = null;
        throw err;
      });
  }
  return pyodideReadyPromise;
}

function getNamespace(pyodide, ns) {
  if (!ns) return undefined;
  let dict = namespaces.get(ns);
  if (!dict) {
    dict = pyodide.runPython("dict()");
    dict.set("__name__", "__main__");
    namespaces.set(ns, dict);
  }
  return dict;
}

function collectFigures(pyodide) {
  let fn = null;
  let proxy = null;
  try {
    fn = pyodide.globals.get("__aegis_collect_figures");
    if (!fn) return [];
    proxy = fn();
    const images = proxy.toJs();
    return Array.from(images);
  } catch {
    return [];
  } finally {
    if (proxy && typeof proxy.destroy === "function") proxy.destroy();
    if (fn && typeof fn.destroy === "function") fn.destroy();
  }
}

async function handleTask(data) {
  const { id, type } = data;

  if (type === "reset") {
    const dict = namespaces.get(data.ns);
    if (dict) {
      dict.destroy();
      namespaces.delete(data.ns);
    }
    postMessage({ id, type: "result" });
    return;
  }

  if (type === "files") {
    try {
      const pyodide = await loadPyodideOnce();
      for (const f of data.files) {
        const dir = f.path.slice(0, f.path.lastIndexOf("/"));
        if (dir) pyodide.FS.mkdirTree(dir);
        pyodide.FS.writeFile(f.path, f.content, { encoding: "utf8" });
      }
      postMessage({ id, type: "result" });
    } catch (err) {
      postMessage({ id, type: "error", message: String(err) });
    }
    return;
  }

  if (type === "run") {
    const { code, ns } = data;
    let pyodide = null;
    resetStreamState(id);
    try {
      postMessage({ id, type: "status", status: "loading-runtime" });
      pyodide = await loadPyodideOnce();
      postMessage({ id, type: "status", status: "loading-packages" });
      try {
        await pyodide.loadPackagesFromImports(code, { messageCallback: () => {}, errorCallback: () => {} });
      } catch {
        // 알 수 없는/미지원 패키지 import는 무시하고 실행 시 ImportError로 그대로 보여 준다.
      }
      postMessage({ id, type: "status", status: "running" });
      const globals = getNamespace(pyodide, ns);
      // 실행마다 파일 이름을 달리 주면, 오류가 났을 때 그 줄의 코드와 틀린 자리(~~^~~)가 트레이스백에 함께 나온다.
      // 앞 셀에서 만든 함수가 틀려도 그 셀의 코드가 보인다. 화면에는 main.py로 적는다(src/lib/pyDiagnostics.ts).
      const result = await pyodide.runPythonAsync(code, { ...(globals && { globals }), filename: `main-${id}.py` });
      let repr;
      if (result !== undefined && result !== null) {
        repr = String(result);
        if (result && typeof result.destroy === "function") result.destroy();
      }
      flushStreams();
      postMessage({ id, type: "result", result: repr, images: collectFigures(pyodide) });
    } catch (err) {
      flushStreams();
      const images = pyodide ? collectFigures(pyodide) : [];
      postMessage({ id, type: "error", message: err && err.message ? err.message : String(err), images });
    } finally {
      activeRequestId = null;
    }
  }
}

self.onmessage = (event) => {
  const data = event.data;
  const { id, type } = data;

  if (type === "init") {
    loadPyodideOnce()
      .then(() => postMessage({ id, type: "ready" }))
      .catch((err) => postMessage({ id, type: "error", message: String(err) }));
    return;
  }

  if (type === "interrupt") {
    postMessage({ id, type: "interrupted" });
    return;
  }

  // 모든 실행·초기화·파일 쓰기는 단일 직렬 큐로 처리해 동시 실행 출력 뒤섞임을 차단한다.
  runQueue = runQueue.then(() => handleTask(data)).catch(() => {});
};
