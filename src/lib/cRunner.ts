"use client";

// C 컴파일러 워커(public/c-worker.js)를 감싸는 싱글턴 클라이언트.
// 컴파일러는 처음 한 번만 내려받고(약 22MB, 이후에는 브라우저 캐시), 페이지의 모든 C 코드가 워커 하나를 함께 쓴다.
// 실행은 wasm이라 워커를 막으므로, 끝나지 않는 코드는 워커째 종료하고 다음 실행 때 새로 만든다.
import { C_ANSWER_FILE, C_SUPPORTS, buildCGrade, buildCRun, buildCSyntaxCheck, cTestNames, parseCReport, type CBuild } from "./cHarness";
import { explainCDiagnostic, formatCDiagnostic, parseCDiagnostics } from "./cDiagnostics";
import type { LabGradeReport, LabTestResult } from "./labHarness";

export type CStatus = "loading-compiler" | "compiling" | "running";

export interface CHandlers {
  /** percent는 컴파일러를 내려받는 동안에만 온다. */
  onStatus?: (status: CStatus, percent?: number) => void;
  onStream?: (name: "stdout" | "stderr", text: string) => void;
}

export interface CRunResult {
  ok: boolean;
  /** main이 0이 아닌 값을 돌려주었을 때의 안내 */
  result?: string;
  error?: string;
  timedOut?: boolean;
}

export interface CGradeResult {
  report: LabGradeReport | null;
  error?: string;
}

/** 실행 버튼과 채점 항목 하나의 시간 제한. 내려받기와 컴파일 시간은 넣지 않는다. */
export const C_RUN_LIMIT_MS = 10_000;
const C_TEST_LIMIT_MS = 5_000;
/** 컴파일러는 메모리를 250MB쯤 쓰므로, 한동안 쓰지 않으면 워커를 정리한다. */
const IDLE_LIMIT_MS = 5 * 60_000;

const STOPPED = "실행을 중단했습니다.";
const LOOP_HINT = "반복문의 종료 조건을 확인하십시오.";

interface RunOutcome {
  exitCode: number;
  trap: string | null;
  stack: string;
  outputLimit: boolean;
  report: string;
}

interface JobResult {
  end: "done" | "stopped" | "timeout" | "failed";
  /** 컴파일이 끝났으면 그 결과 */
  compiled?: { ok: boolean; diagnostics: string };
  runs: RunOutcome[];
  message?: string;
}

interface JobHandlers extends CHandlers {
  /** 컴파일에 성공했을 때, 실행하기 전에 부른다. */
  onCompiled?: (diagnostics: string) => void;
}

interface Job extends JobHandlers {
  limitMs: number;
  timer: ReturnType<typeof setTimeout> | null;
  result: JobResult;
  resolve: (result: JobResult) => void;
}

type WorkerMessage =
  | { type: "loading"; percent: number }
  | { type: "ready" }
  | { type: "preload-failed" }
  | { type: "status"; id: string; status: CStatus }
  | { type: "compiled"; id: string; ok: boolean; diagnostics: string }
  | { type: "stream"; id: string; name: "stdout" | "stderr"; text: string }
  | { type: "run-start"; id: string; index: number }
  | ({ type: "run-done"; id: string; index: number } & RunOutcome)
  | { type: "done"; id: string }
  | { type: "failed"; id: string; message: string };

let worker: Worker | null = null;
let sequence = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
const jobs = new Map<string, Job>();

// ─── 내려받은 적이 있는지 기억하기 ─────────────────────────────────────
const READY_KEY = "meaterickedu:c-compiler-ready";
const readyListeners = new Set<() => void>();
let readyNow = false;

/** 이 브라우저에서 C 컴파일러를 내려받은 적이 있는가(첫 실행 안내를 보일지 정한다). */
export function isCCompilerReady(): boolean {
  if (readyNow) return true;
  try {
    return localStorage.getItem(READY_KEY) === "1";
  } catch {
    return false;
  }
}

export function subscribeCCompilerReady(listener: () => void) {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

function markReady() {
  if (readyNow) return;
  readyNow = true;
  try {
    localStorage.setItem(READY_KEY, "1");
  } catch {
    // 저장하지 못하면 다음 방문에서 안내가 한 번 더 보일 뿐이다.
  }
  readyListeners.forEach((listener) => listener());
}

// ─── 워커 ─────────────────────────────────────────────────────────────
function finish(id: string, end: JobResult["end"], message?: string) {
  const job = jobs.get(id);
  if (!job) return;
  jobs.delete(id);
  if (job.timer) clearTimeout(job.timer);
  job.resolve({ ...job.result, end, message });
  dropWhenIdle();
}

/** 할 일이 없으면 시간을 재기 시작한다. 그사이 새 요청이 오면 getWorker가 취소한다. */
function dropWhenIdle() {
  if (jobs.size > 0) return;
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(dropWorker, IDLE_LIMIT_MS);
}

function dropWorker() {
  worker?.terminate();
  worker = null;
}

/** 워커를 종료하고 진행 중이던 요청을 모두 끝낸다. */
function resetWorker(end: JobResult["end"], message?: string) {
  dropWorker();
  for (const id of [...jobs.keys()]) finish(id, end, message);
}

function handleMessage(message: WorkerMessage) {
  if (message.type === "loading") {
    jobs.forEach((job) => job.onStatus?.("loading-compiler", message.percent));
    return;
  }
  if (message.type === "ready") {
    markReady();
    dropWhenIdle();
    return;
  }
  if (message.type === "preload-failed") {
    // 실패한 내려받기는 워커를 새로 만들어야 다시 시도된다.
    if (jobs.size === 0) dropWorker();
    return;
  }
  const job = jobs.get(message.id);
  if (!job) return;
  switch (message.type) {
    case "status":
      job.onStatus?.(message.status);
      break;
    case "compiled":
      job.result.compiled = { ok: message.ok, diagnostics: message.diagnostics };
      if (message.ok) job.onCompiled?.(message.diagnostics);
      break;
    case "stream":
      job.onStream?.(message.name, message.text);
      break;
    case "run-start":
      if (message.index === 0) job.onStatus?.("running");
      job.timer = setTimeout(() => {
        finish(message.id, "timeout");
        resetWorker("stopped");
      }, job.limitMs);
      break;
    case "run-done":
      if (job.timer) clearTimeout(job.timer);
      job.timer = null;
      job.result.runs.push({ exitCode: message.exitCode, trap: message.trap, stack: message.stack, outputLimit: message.outputLimit, report: message.report });
      break;
    case "done":
      finish(message.id, "done");
      break;
    case "failed":
      resetWorker("failed", message.message);
      break;
  }
}

function getWorker(): Worker {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (!worker) {
    worker = new Worker("/c-worker.js");
    worker.onmessage = (event: MessageEvent<WorkerMessage>) => handleMessage(event.data);
    worker.onerror = (event) => {
      event.preventDefault();
      resetWorker("failed", event.message);
    };
  }
  return worker;
}

function submit(build: CBuild, runs: string[][], limitMs: number, handlers: JobHandlers): Promise<JobResult> {
  return new Promise((resolve) => {
    const id = String(++sequence);
    const target = getWorker();
    jobs.set(id, { ...handlers, limitMs, timer: null, result: { end: "done", runs: [] }, resolve });
    handlers.onStatus?.("loading-compiler");
    target.postMessage({ type: "job", id, ...build, runs, streaming: !!handlers.onStream });
  });
}

/** 컴파일러를 미리 내려받는다. 용량이 크므로 학습자가 C 편집기를 건드렸을 때만 부른다(데이터 절약 모드에서는 받지 않는다). */
export function preloadCCompiler() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (worker || connection?.saveData) return;
  getWorker().postMessage({ type: "preload", supports: C_SUPPORTS });
}

export function forceStopC() {
  resetWorker("stopped");
}

// ─── 결과를 글로 바꾸기 ────────────────────────────────────────────────
function failureText(job: JobResult): string {
  if (job.end === "stopped") return STOPPED;
  const reason = job.message ? ` (${job.message})` : "";
  return job.compiled
    ? `C 실행 환경에 문제가 생겼습니다. 다시 실행하십시오.${reason}`
    : `C 컴파일러를 준비하지 못했습니다. 인터넷 연결을 확인하고 다시 실행하십시오.${reason}`;
}

const MAX_SHOWN = 3;

function diagnosticsText(raw: string, severity: "error" | "warning"): string {
  // 같은 까닭의 오류가 여러 줄에서 되풀이되면 처음 것만 보인다.
  const seen = new Set<string>();
  const all = parseCDiagnostics(raw).filter((d) => {
    const reason = explainCDiagnostic(d) ?? d.message;
    if (d.severity !== severity || seen.has(reason)) return false;
    seen.add(reason);
    return true;
  });
  if (all.length === 0) return severity === "error" ? raw.trim() : "";
  const shown = all.slice(0, MAX_SHOWN).map((d) => formatCDiagnostic(d, C_ANSWER_FILE));
  if (all.length > MAX_SHOWN) shown.push(severity === "error" ? "앞의 오류를 고치면 뒤의 오류가 함께 사라질 때가 많습니다." : `경고가 ${all.length - MAX_SHOWN}개 더 있습니다.`);
  return shown.join("\n");
}

/** wasm이 스스로 멈춘 까닭. 문구는 브라우저마다 다르다. */
function trapText(trap: string): string {
  if (/call stack|recursion/i.test(trap)) return "함수 호출이 끝없이 이어져 스택이 넘쳤습니다. 재귀가 끝나는 조건을 확인하십시오.";
  if (/indirect call|null function|table index|signature mismatch/i.test(trap)) return "NULL이거나 모양이 다른 함수 포인터를 불렀습니다.";
  if (/memory|out of bounds/i.test(trap)) return "프로그램에 없는 메모리에 접근했습니다. 배열 번호와 포인터를 확인하십시오.";
  if (/unreachable/i.test(trap)) return "abort나 assert로 프로그램이 멈췄습니다.";
  return `프로그램이 멈췄습니다. (${trap})`;
}

/** 멈춘 곳에서 가장 가까운 학습자 함수의 이름 */
function trapFunction(stack: string, code: string): string | null {
  for (const line of stack.split("\n")) {
    // 크롬 "at program.wasm.fill (wasm://", 파이어폭스 "program.wasm.fill@", 사파리 "wasm-function[fill]@"
    const raw = line.match(/^\s*at (?:[\w-]+\.)*(\w+) \(wasm:/)?.[1] ?? line.match(/^(?:[\w-]+\.)*(\w+)@.*wasm/)?.[1] ?? line.match(/wasm-function\[([A-Za-z_]\w*)\]/)?.[1];
    const name = raw === "__original_main" ? "main" : raw;
    if (name && new RegExp(`\\b${name}\\s*\\(`).test(code)) return name;
  }
  return null;
}

/** 실행 중 오류를 한 줄로 적는다. 오류가 없으면 null */
function runtimeError(run: RunOutcome, code: string): string | null {
  if (run.outputLimit) return `출력이 너무 많아 중단했습니다. ${LOOP_HINT}`;
  if (run.trap) {
    if (!/\bmain\s*\(/.test(code)) return "main 함수가 없습니다. 프로그램은 int main(void)에서 시작합니다.";
    const name = trapFunction(run.stack, code);
    return `${trapText(run.trap)}${name ? ` (${name} 함수에서 멈춤)` : ""}`;
  }
  const report = parseCReport(run.report);
  if (report?.kind !== "error") return null;
  return report.file === C_ANSWER_FILE ? `${report.line}번째 줄: ${report.message}` : `함수가 돌려준 값을 확인하다가 멈췄습니다. ${report.message}`;
}

// ─── 실행과 채점 ──────────────────────────────────────────────────────
/** main부터 실행한다. 경고는 표준 오류로, 출력은 나오는 대로 넘긴다. */
export async function runC(code: string, handlers: CHandlers = {}): Promise<CRunResult> {
  const { onStatus, onStream = () => undefined } = handlers;
  const onCompiled = (diagnostics: string) => {
    const warnings = diagnosticsText(diagnostics, "warning");
    if (warnings) onStream("stderr", warnings);
  };
  const job = await submit(buildCRun(code), [[]], C_RUN_LIMIT_MS, { onStatus, onStream, onCompiled });
  if (job.compiled && !job.compiled.ok) return { ok: false, error: diagnosticsText(job.compiled.diagnostics, "error") };
  if (job.end === "timeout") return { ok: false, timedOut: true, error: `실행 시간이 ${C_RUN_LIMIT_MS / 1000}초를 넘어 중단했습니다. ${LOOP_HINT}` };
  if (job.end !== "done") return { ok: false, error: failureText(job) };
  const run = job.runs[0];
  const error = runtimeError(run, code);
  if (error) return { ok: false, error };
  return { ok: true, result: run.exitCode !== 0 ? `종료 코드: ${run.exitCode} (main이 돌려준 값)` : undefined };
}

function testResult(name: string, run: RunOutcome, code: string): LabTestResult {
  const error = runtimeError(run, code);
  if (error) return { name, ok: false, message: error };
  const report = parseCReport(run.report);
  if (report?.kind === "pass") return { name, ok: true };
  if (report?.kind === "fail") return { name, ok: false, message: report.message };
  return { name, ok: false, message: run.exitCode === 2 ? "채점 항목을 찾지 못했습니다." : "함수가 끝나기 전에 프로그램이 종료되었습니다(exit 호출)." };
}

/** 학습자의 함수를 채점 코드로 검사한다. 항목마다 프로그램을 새로 시작한다. */
export async function gradeC(code: string, tests: string, handlers: Pick<CHandlers, "onStatus"> = {}): Promise<CGradeResult> {
  const names = cTestNames(tests);
  const job = await submit(buildCGrade(code, tests), names.map((_, i) => [String(i)]), C_TEST_LIMIT_MS, handlers);
  if (job.compiled && !job.compiled.ok) {
    const own = await submit(buildCSyntaxCheck(code), [], C_TEST_LIMIT_MS, handlers);
    if (own.end !== "done") return { report: null, error: failureText(own) };
    const error = own.compiled?.ok
      ? `채점 코드가 부르는 함수나 자료형이 시작 코드와 다릅니다. 이름, 인자, 반환형을 바꾸지 않았는지 확인하십시오.\n${diagnosticsText(job.compiled.diagnostics, "error")}`
      : diagnosticsText(own.compiled?.diagnostics ?? "", "error");
    return { report: { stdout: "", error, tests: [] } };
  }
  if (job.end === "done" || job.end === "timeout") {
    const results = names.map((name, i): LabTestResult => {
      if (i < job.runs.length) return testResult(name, job.runs[i], code);
      return i === job.runs.length
        ? { name, ok: false, message: `${C_TEST_LIMIT_MS / 1000}초 안에 끝나지 않아 중단했습니다. ${LOOP_HINT}` }
        : { name, ok: false, message: "앞 항목이 끝나지 않아 실행하지 않았습니다." };
    });
    return { report: { stdout: "", error: null, tests: results } };
  }
  return { report: null, error: failureText(job) };
}
