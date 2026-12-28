"use client";

// 학습자의 JavaScript·HTML·CSS를 격리된 곳에서 실행하고 채점한다.
//   콘솔 실습: 요청마다 새로 만드는 워커(public/js-worker.js). 끝나지 않으면 워커째 종료한다.
//   화면 실습: 출처가 없는 프레임(public/web-sandbox.html). 채점할 때는 항목마다 프레임을 새로 연다.
// 실행하는 코드는 lib/jsHarness.ts 하나이고, 받는 쪽은 그 글을 실행하는 껍데기다. 내려받는 것은 없다.
import { trHere } from "@/i18n/client";
import { cssProblems, formatJsError, formatJsSyntaxError, htmlProblems, type LocateLine } from "./jsDiagnostics";
import { JS_HARNESS } from "./jsHarness";
import { jsTestNames, type JsErrorInfo, type JsJob, type JsMessage, type JsScript, type PageSource } from "./jsJob";
import { guardHtmlScripts, guardLoops, prepareJsTests } from "./jsTools";
import type { LabGradeReport, LabTestResult } from "./labHarness";

// 껍데기 두 파일은 하루 동안 다시 묻지 않고 쓴다(next.config.ts). 파일이나 응답 헤더를 바꾸면 이 번호를 올린다.
const WORKER_URL = "/js-worker.js?v=1";
const SANDBOX_URL = "/web-sandbox.html?v=1";
const RUN_LIMIT_MS = 10_000;
const TEST_LIMIT_MS = 5_000;
const LOOP_HINT = "반복문의 종료 조건을 확인하십시오.";
const STOPPED = "실행을 중단했습니다.";
/** 채점용 화면의 너비(px) */
const GRADE_WIDTH = 800;
/** 화면을 보이지 않게 열 때. display:none이면 크기를 잴 수 없다. */
const HIDDEN_STYLE = `position:fixed;left:0;top:0;width:${GRADE_WIDTH}px;height:600px;border:0;opacity:0;pointer-events:none;z-index:-1`;
/** 프레임에 준 배율이 안쪽 문서까지 닿는가. 채점할 때 처음 확인한다. */
let zoomReaches = true;
/**
 * 화면 배율이 정수가 아니면 테두리가 기기의 점에 맞춰 잘려 1px이 0.8px로 읽히고, 상자의 크기도 조금씩 달라진다.
 * 그래서 채점용 프레임을 배율이 정수가 되는 만큼 키운다(125%면 4배로 키워 500%). 보이지 않는 프레임이라 학습자에게는 차이가 없다.
 */
function gradeZoom() {
  const scale = window.devicePixelRatio;
  for (let zoom = 1; zoomReaches && zoom <= 20; zoom++) {
    const whole = Math.round(scale * zoom);
    if (Math.abs(scale * zoom - whole) < 0.002) return whole / scale;
  }
  return zoomReaches ? 4 : 1;
}

export interface JsRunHandlers {
  onStream?: (name: "stdout" | "stderr", text: string) => void;
}

export interface JsRunResult {
  ok: boolean;
  error?: string;
}

export interface JsGradeResult {
  report: LabGradeReport | null;
  error?: string;
}

type End = "done" | "stopped" | "timeout" | "failed";
const running = new Set<(end: End) => void>();

export function forceStopJs() {
  for (const stop of [...running]) stop("stopped");
}

// ─── 줄 번호 ──────────────────────────────────────────────────────────
/** 여러 파일을 이어 실행했을 때, 이어 붙인 줄 번호를 파일 이름과 그 파일의 줄 번호로 바꾼다. */
function locator(scripts: JsScript[]): LocateLine | undefined {
  const own = scripts.filter((s) => !s.given);
  if (own.length < 2) return undefined;
  return (line) => {
    let rest = line;
    for (const script of own) {
      const lines = script.code.split("\n").length;
      if (rest <= lines) return `${script.name ?? "코드"} ${rest}번째 줄`;
      rest -= lines;
    }
    return `${line}번째 줄`;
  };
}

const ownCode = (scripts: JsScript[]) => scripts.filter((s) => !s.given).map((s) => s.code).join("\n");

function describe(scripts: JsScript[]) {
  const locate = locator(scripts);
  return {
    error: (error: JsErrorInfo) => formatJsError(error, locate),
    syntax: (error: JsErrorInfo) => (error.given ? formatJsError(error, locate) : formatJsSyntaxError(error, ownCode(scripts), locate)),
  };
}

// ─── 실행 환경 ────────────────────────────────────────────────────────
interface Follow {
  onMessage: (message: JsMessage) => void;
  /** 다음 신호를 이만큼 기다린다. 시작했다는 신호가 온 뒤부터 잰다. */
  limitMs: number;
}

/** 실행이 끝날 때까지 기다린다. open은 메시지를 받을 함수와 고장을 알릴 함수를 받아 실행을 시작하고, 정리하는 함수를 돌려준다. */
function follow(open: (receive: (message: JsMessage) => void, fail: () => void) => () => void, { onMessage, limitMs }: Follow, keepOpen = false): Promise<End> {
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let ended = false;
    let close: (() => void) | null = null;
    const finish = (end: End) => {
      if (ended) return;
      ended = true;
      running.delete(finish);
      if (timer) clearTimeout(timer);
      if (!keepOpen || end !== "done") close?.();
      resolve(end);
    };
    const wait = (ms: number, end: End) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => finish(end), ms);
    };
    running.add(finish);
    // 실행 환경이 열리지 않으면 언제까지나 기다리게 된다.
    wait(15_000, "failed");
    close = open(
      (message) => {
        if (ended) {
          if (keepOpen) onMessage(message);
          return;
        }
        if (message.type === "started" || message.type === "test" || message.type === "test-start") wait(limitMs, "timeout");
        onMessage(message);
        if (message.type === "done") finish("done");
      },
      () => finish("failed"),
    );
    if (ended) close();
  });
}

function openWorker(job: JsJob) {
  return (receive: (message: JsMessage) => void, fail: () => void) => {
    const worker = new Worker(WORKER_URL);
    worker.onmessage = (event: MessageEvent<JsMessage>) => receive(event.data);
    worker.onerror = (event) => {
      event.preventDefault();
      fail();
    };
    worker.postMessage({ harness: JS_HARNESS, job });
    return () => worker.terminate();
  };
}

function createFrame(title: string): HTMLIFrameElement {
  const frame = document.createElement("iframe");
  frame.title = title;
  // allow-same-origin을 주지 않으므로 이 사이트의 쿠키·저장소·화면에 닿지 못한다. 폼은 제출 이벤트를 연습하는 데만 쓴다.
  frame.setAttribute("sandbox", "allow-scripts allow-forms");
  frame.src = SANDBOX_URL;
  return frame;
}

/** 프레임이 열릴 때마다 일을 보낸다. 학습자의 코드가 페이지를 새로 열면 저장소의 내용을 이어 준다. */
function connectFrame(frame: HTMLIFrameElement, job: JsJob, receive: (message: JsMessage) => void, onLoop?: () => void) {
  let port: MessagePort | null = null;
  let storage: Record<string, string> = job.storage ?? {};
  const opened: number[] = [];
  const onReady = (event: MessageEvent) => {
    if (event.source !== frame.contentWindow || event.data?.type !== "web-sandbox-ready") return;
    const now = Date.now();
    opened.push(now);
    if (opened.filter((t) => now - t < 3000).length > 5) {
      onLoop?.();
      return;
    }
    port?.close();
    const channel = new MessageChannel();
    port = channel.port1;
    port.onmessage = ({ data }: MessageEvent<JsMessage>) => {
      if (data.type === "storage") storage = data.value;
      else if (data.type === "resize") {
        if (data.plain) {
          zoomReaches = false;
          frame.style.zoom = "";
        }
        frame.style.width = `${data.width}px`;
        port?.postMessage({ type: "resized" });
      } else receive(data);
    };
    frame.contentWindow?.postMessage({ harness: JS_HARNESS, job: { ...job, storage } }, "*", [channel.port2]);
  };
  window.addEventListener("message", onReady);
  return {
    restyle: (css: string) => port?.postMessage({ type: "restyle", css }),
    close: () => {
      window.removeEventListener("message", onReady);
      port?.close();
      frame.remove();
    },
  };
}

const guardScripts = (scripts: JsScript[]) => scripts.map((s) => ({ ...s, code: guardLoops(s.code) }));

// ─── 콘솔 실행 ────────────────────────────────────────────────────────
export async function runJs(code: string, { onStream }: JsRunHandlers = {}): Promise<JsRunResult> {
  const scripts = [{ code }];
  const say = describe(scripts);
  let error: string | null = null;
  const end = await follow(openWorker({ mode: "run", scripts: guardScripts(scripts) }), {
    limitMs: RUN_LIMIT_MS,
    onMessage(message) {
      if (message.type === "stream") onStream?.(message.name, `${message.text}\n`);
      if (message.type === "syntax") error ??= say.syntax(message.error);
      if (message.type === "error") error ??= say.error(message.error);
    },
  });
  if (error) return { ok: false, error };
  if (end === "timeout") {
    const timer = /setInterval|setTimeout/.test(code) ? "clearInterval로 멈추지 않은 타이머가 있거나, " : "";
    return { ok: false, error: `실행 시간이 ${RUN_LIMIT_MS / 1000}초를 넘어 중단했습니다. ${timer}끝나지 않는 반복이 있는지 확인하십시오.` };
  }
  if (end === "stopped") return { ok: false, error: STOPPED };
  return end === "failed" ? { ok: false, error: "JavaScript 실행 환경을 열지 못했습니다. 다시 실행하십시오." } : { ok: true };
}

// ─── 화면 미리보기 ────────────────────────────────────────────────────
export interface PageHandlers extends JsRunHandlers {
  onError?: (text: string) => void;
  /** 내용의 높이(px) */
  onHeight?: (height: number) => void;
}

export interface OpenPage {
  frame: HTMLIFrameElement;
  /** 처음 실행이 끝나면 풀린다. 그 뒤에도 화면은 살아 있어 누르고 입력할 수 있다. */
  opened: Promise<End>;
  /** 화면을 다시 만들지 않고 CSS만 바꾼다. */
  restyle: (css: string) => void;
  close: () => void;
}

function pageJob(source: PageSource): Pick<JsJob, "html" | "css" | "scripts"> {
  return { html: guardHtmlScripts(source.html ?? ""), css: source.css, scripts: guardScripts(source.scripts ?? []) };
}

const supports = (property: string, value: string) => CSS.supports(property, value);
/** HTML 안의 <style>만 남기고 나머지를 빈칸으로 바꾼다. 줄 번호는 그대로다. */
const stylesOf = (html: string) => html.replace(/([\s\S]*?)(?:<style[^>]*>([\s\S]*?)<\/style>|$)/gi, (_, before: string, css: string = "") => `${before.replace(/[^\n]/g, "")}${css}`);

/** 학습자가 고치는 HTML·CSS에서 브라우저가 말없이 건너뛰는 실수를 찾는다. */
export function pageProblems({ html = "", css = "" }: { html?: string; css?: string }): string[] {
  return [...htmlProblems(html), ...cssProblems(stylesOf(html), supports), ...cssProblems(css, supports)].slice(0, 3);
}

/** host 안에 화면을 연다. 닫을 때까지 학습자가 누르고 입력할 수 있다. */
export function openPage(host: HTMLElement, source: PageSource, handlers: PageHandlers): OpenPage {
  const frame = createFrame(trHere("실행 화면"));
  const scripts = source.scripts ?? [];
  const say = describe(scripts);
  const report = (text: string) => handlers.onError?.(text);
  let link: ReturnType<typeof connectFrame> | null = null;
  const opened = follow(
    (receive, fail) => {
      link = connectFrame(frame, { mode: "run", ...pageJob(source) }, receive, () => {
        report("페이지가 짧은 시간에 여러 번 새로 열려 중단했습니다. location을 바꾸는 코드가 반복되지 않는지 확인하십시오.");
        fail();
      });
      host.append(frame);
      return link.close;
    },
    {
      limitMs: RUN_LIMIT_MS,
      onMessage(message) {
        if (message.type === "stream") handlers.onStream?.(message.name, `${message.text}\n`);
        else if (message.type === "syntax") report(say.syntax(message.error));
        else if (message.type === "error") report(say.error(message.error));
        else if (message.type === "height") handlers.onHeight?.(message.value);
      },
    },
    true,
  ).then((end) => {
    if (end === "timeout") report(`실행 시간이 ${RUN_LIMIT_MS / 1000}초를 넘어 중단했습니다. ${LOOP_HINT}`);
    return end;
  });
  return { frame, opened, restyle: (css) => link?.restyle(css), close: () => link?.close() };
}

/** 보이지 않는 곳에서 화면을 한 번 열어, 처음 실행하는 동안 난 첫 오류를 돌려준다. */
export async function firstPageError(source: PageSource): Promise<string | null> {
  const host = document.createElement("div");
  host.style.cssText = HIDDEN_STYLE;
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);
  let error: string | null = null;
  const page = openPage(host, source, { onError: (text) => (error ??= text) });
  page.frame.tabIndex = -1;
  page.frame.style.cssText = "width:100%;height:100%;border:0";
  await page.opened;
  page.close();
  host.remove();
  return error;
}

// ─── 채점 ─────────────────────────────────────────────────────────────
interface Collected {
  stdout: string;
  stopped: JsErrorInfo | null;
  syntax: JsErrorInfo | null;
  results: Map<number, LabTestResult>;
}

/** 여러 번 나누어 받은 채점 결과를 모은다. */
function collector(names: string[], scripts: JsScript[]) {
  const say = describe(scripts);
  const all: Collected = { stdout: "", stopped: null, syntax: null, results: new Map() };
  return {
    all,
    onMessage(message: JsMessage) {
      if (message.type === "syntax") all.syntax = message.error;
      if (message.type === "main") {
        all.stdout = message.stdout;
        all.stopped = message.stopped;
      }
      if (message.type === "test") {
        const text = [message.message, message.error && say.error(message.error)].filter(Boolean).join("\n");
        all.results.set(message.index, { name: names[message.index], ok: message.ok, ...(text && { message: text }) });
      }
    },
    report(): LabGradeReport {
      if (all.syntax) return { stdout: "", error: say.syntax(all.syntax), tests: [] };
      const tests = names.map((name, i) => all.results.get(i) ?? { name, ok: false, message: "앞 항목이 끝나지 않아 실행하지 않았습니다." });
      if (all.stopped) tests.unshift({ name: "코드가 끝까지 실행된다", ok: false, message: say.error(all.stopped) });
      return { stdout: all.stdout, error: null, tests };
    },
  };
}

const timeoutResult = (name: string): LabTestResult => ({ name, ok: false, message: `${TEST_LIMIT_MS / 1000}초 안에 끝나지 않아 중단했습니다. ${LOOP_HINT}` });
const failure = (end: End) => ({ report: null, error: end === "stopped" ? STOPPED : "JavaScript 실행 환경을 열지 못했습니다. 다시 채점하십시오." });

/** 콘솔 실습 채점. 항목마다 학습자 코드를 처음부터 다시 실행한다. */
export async function gradeJs(code: string, tests: string): Promise<JsGradeResult> {
  const names = jsTestNames(tests);
  const scripts = [{ code }];
  const { all, onMessage, report } = collector(names, scripts);
  const end = await follow(openWorker({ mode: "grade", scripts: guardScripts(scripts), tests: prepareJsTests(tests), total: names.length, source: code }), { limitMs: TEST_LIMIT_MS, onMessage });
  if (end === "stopped" || end === "failed") return failure(end);
  if (end === "timeout") all.results.set(all.results.size, timeoutResult(names[all.results.size]));
  return { report: report() };
}

/** 화면 실습 채점. 항목마다 프레임을 새로 열어 앞 항목이 바꾼 화면이 남지 않게 한다. source는 글로 확인하는 항목이 읽는 학습자의 코드다. */
export async function gradePage(page: PageSource, tests: string, source: string): Promise<JsGradeResult> {
  const names = jsTestNames(tests);
  const scripts = page.scripts ?? [];
  const { all, onMessage, report } = collector(names, scripts);
  const job: JsJob = { mode: "grade", ...pageJob(page), tests: prepareJsTests(tests), total: names.length, width: GRADE_WIDTH, source };
  const focused = document.activeElement;
  try {
    for (let only = 0; only < names.length && !all.syntax; only++) {
      const end = await follow(
        (receive, fail) => {
          const frame = createFrame(trHere("채점용 화면"));
          frame.style.cssText = HIDDEN_STYLE;
          frame.style.zoom = String(gradeZoom());
          frame.setAttribute("aria-hidden", "true");
          frame.tabIndex = -1;
          // 다른 출처의 프레임은 누르기 전에는 초점을 옮길 수 없다. 초점을 확인하는 항목이 있어 채점할 때만 허락한다.
          frame.allow = "focus-without-user-activation";
          const link = connectFrame(frame, { ...job, only }, receive, fail);
          document.body.append(frame);
          return link.close;
        },
        { limitMs: TEST_LIMIT_MS, onMessage },
      );
      if (end === "stopped" || end === "failed") return failure(end);
      if (end === "timeout") all.results.set(only, timeoutResult(names[only]));
    }
  } finally {
    // 채점 코드가 입력 칸에 초점을 옮기므로 학습자가 있던 자리로 돌려놓는다.
    if (focused instanceof HTMLElement && document.activeElement !== focused) focused.focus({ preventScroll: true });
  }
  return { report: report() };
}
