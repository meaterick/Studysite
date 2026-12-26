"use client";

import { plainFileNames, readableTraceback } from "./pyDiagnostics";

// Pyodide Web Worker를 감싸는 싱글턴 클라이언트.
// 페이지 안의 모든 CodeCell이 이 하나의 워커(=하나의 Pyodide 런타임)를
// 공유한다 — 코드 셀마다 워커를 새로 만들면 Pyodide(수 MB의 wasm)를
// 그만큼 여러 번 내려받고 초기화하게 되어 매우 느려진다.
export type RunStatus = "loading-runtime" | "loading-packages" | "running";

export interface RunHandlers {
  onStatus?: (status: RunStatus) => void;
  /** 글은 줄바꿈까지 들어 있어 앞의 것에 그대로 이어 붙인다. */
  onStream?: (stream: "stdout" | "stderr", text: string) => void;
}

export interface RunResult {
  ok: boolean;
  result?: string;
  error?: string;
  timedOut?: boolean;
  /** 실행 중에 그린 matplotlib 그림(PNG, base64) */
  images?: string[];
}

export interface RunOptions {
  /** 이름공간 id. 같은 id로 실행한 코드끼리 변수를 공유한다(레슨·과제 격리). 생략하면 전역 이름공간. */
  ns?: string;
  /** 실제 실행 시작("running") 이후 타임아웃(ms). 기본 30초, 0이면 무제한. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<
  number,
  {
    resolve: (r: RunResult) => void;
    handlers?: RunHandlers;
    timeoutMs: number;
    timer: ReturnType<typeof setTimeout> | null;
  }
>();

function clearEntryTimer(entry: { timer: ReturnType<typeof setTimeout> | null }) {
  if (entry.timer) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
}

function failAllAndReset(message: string, timedOut = false) {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  for (const [, entry] of pending) {
    clearEntryTimer(entry);
    entry.resolve({ ok: false, error: message, timedOut });
  }
  pending.clear();
  resetListeners.forEach((l) => l());
}

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker("/pyodide-worker.js");
  worker.onerror = () => {
    failAllAndReset("Python 실행 환경에 오류가 발생해 초기화했습니다. 다시 실행해 주십시오.");
  };
  worker.onmessageerror = () => {
    failAllAndReset("Python 실행 결과를 전달받지 못했습니다. 다시 실행해 주십시오.");
  };
  worker.onmessage = (event: MessageEvent) => {
    const data = event.data as
      | { id: number; type: "status"; status: RunStatus }
      | { id: number | null; type: "stream"; stream: "stdout" | "stderr"; text: string }
      | { id: number; type: "result"; result?: string; images?: string[] }
      | { id: number; type: "error"; message: string; images?: string[] }
      | { id: number; type: "ready" }
      | { id: number; type: "interrupted" };

    if (data.type === "stream") {
      const entry = typeof data.id === "number" ? pending.get(data.id) : undefined;
      entry?.handlers?.onStream?.(data.stream, `${data.stream === "stderr" ? plainFileNames(data.text) : data.text}\n`);
      return;
    }

    const entry = pending.get(data.id);
    if (!entry) return;

    if (data.type === "status") {
      if (data.status === "running" && entry.timeoutMs > 0 && !entry.timer) {
        const seconds = Math.round(entry.timeoutMs / 1000);
        entry.timer = setTimeout(() => {
          failAllAndReset(`실행 시간이 ${seconds}초를 넘어 중단했습니다. 반복문의 종료 조건을 확인하십시오.`, true);
        }, entry.timeoutMs);
      }
      entry.handlers?.onStatus?.(data.status);
      return;
    }
    if (data.type === "result") {
      clearEntryTimer(entry);
      pending.delete(data.id);
      entry.resolve({ ok: true, result: data.result, images: data.images });
      return;
    }
    if (data.type === "error") {
      clearEntryTimer(entry);
      pending.delete(data.id);
      entry.resolve({ ok: false, error: readableTraceback(data.message), images: data.images });
      return;
    }
  };
  return worker;
}

/** Pyodide 로딩을 미리 시작해두고 싶을 때(예: 코드 셀이 화면에 보이는 시점) 호출. */
export function preloadPyodide() {
  if (typeof window === "undefined") return;
  getWorker().postMessage({ id: -1, type: "init" });
}

export function runPython(code: string, handlers?: RunHandlers, options?: RunOptions): Promise<RunResult> {
  return usesRiscv(code) ? runWithRiscv(code, handlers, options) : post(code, handlers, options);
}

/** 컴퓨터 구조론의 실습처럼 사이트가 제공하는 riscv 모듈을 불러오는 코드인지 */
const usesRiscv = (code: string) => /^\s*(?:from|import)\s+riscv\b/m.test(code);

/** 모듈을 실행 환경의 작업 폴더에 써 둔 뒤 실행한다. 실행 환경이 새로 만들어졌을 수 있어 매번 쓴다. */
async function runWithRiscv(code: string, handlers?: RunHandlers, options?: RunOptions): Promise<RunResult> {
  const { RISCV_PY } = await import("./riscvPy");
  handlers?.onStatus?.("loading-runtime");
  const written = await writeRuntimeFiles([{ path: "/home/pyodide/riscv.py", content: RISCV_PY }]);
  return written.ok ? post(code, handlers, options) : written;
}

function post(code: string, handlers?: RunHandlers, options?: RunOptions): Promise<RunResult> {
  return new Promise((resolve) => {
    const id = ++seq;
    const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    pending.set(id, { resolve, handlers, timeoutMs, timer: null });
    getWorker().postMessage({ id, type: "run", code, ns: options?.ns });
  });
}

function request(message: Record<string, unknown>): Promise<RunResult> {
  return new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, { resolve, timeoutMs: 0, timer: null });
    getWorker().postMessage({ id, ...message });
  });
}

/** 노트북 이름공간을 비운다(변수를 모두 지움). */
export function resetNamespace(ns: string): Promise<RunResult> {
  return request({ type: "reset", ns });
}

/** 코드에서 읽을 수 있도록 텍스트 파일을 실행 환경의 가상 파일 시스템에 쓴다. */
export function writeRuntimeFiles(files: { path: string; content: string }[]): Promise<RunResult> {
  return request({ type: "files", files });
}

const resetListeners = new Set<() => void>();

/** 강제 중단 등으로 실행 환경이 새로 만들어질 때 알림을 받는다(이름공간·파일이 모두 사라진다). */
export function onRuntimeReset(listener: () => void): () => void {
  resetListeners.add(listener);
  return () => resetListeners.delete(listener);
}

/**
 * 무한루프 등으로 응답이 없는 실행을 강제 종료한다. Pyodide는 wasm 위의
 * 단일 스레드 인터프리터라 진짜 인터럽트가 불가능하므로, 유일한 방법은
 * 워커 자체를 종료하고 다음 실행을 위해 새 워커(=새 Pyodide 인스턴스)를
 * 준비하는 것이다. 그만큼 다음 실행 때 초기화 시간이 다시 든다.
 */
export function forceStop() {
  failAllAndReset("실행을 중단했습니다.", false);
}
