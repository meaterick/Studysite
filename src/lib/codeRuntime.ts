"use client";

// 언어마다 다른 실행 환경(Python은 Pyodide, C는 Clang, 웹 언어는 브라우저 자신)을 코드 셀·실습·자유 실행 화면이 같은 방법으로 쓰도록 감싼다.
import { useCallback, useState } from "react";
import type { CodeLang, PageParts } from "@/content/types";
import { loadRuntimeMessages, trHere, trRun } from "@/i18n/client";
import { cProjectFiles, cTestNames, splitCFiles, type CFile } from "./cHarness";
import { CODE_LABELS } from "./codeLabels";
import { forceStopC, gradeC, isCCompilerReady, preloadCCompiler, runC, type COutputFile, type CStatus } from "./cRunner";
import { composePage, jsTestNames, showsPage } from "./jsJob";
import { buildGradeProgram, parseGradeReport, pythonTestNames, type LabGradeReport } from "./labHarness";
import { appendOutput, type NotebookOutput } from "./notebook";
import { forceStop, preloadPyodide, resetNamespace, runPython, type RunStatus } from "./pyRunner";

interface RunResult {
  ok: boolean;
  /** 마지막 식의 값(Python) 또는 종료 코드 안내(C) */
  result?: string;
  error?: string;
  /** 그린 그림(PNG, base64) */
  images?: string[];
  files?: COutputFile[];
}

interface GradeResult {
  /** 채점을 끝내지 못했으면 null이고, 까닭은 error에 있다. */
  report: LabGradeReport | null;
  error?: string;
  images?: string[];
}

interface RunHandlers {
  onStatus: (text: string) => void;
  /** 글은 줄바꿈까지 들어 있어 앞의 것에 그대로 이어 붙인다. */
  onStream: (name: "stdout" | "stderr" | "stdin", text: string) => void;
}

interface RunOptions {
  /** 같은 id로 실행한 Python 코드끼리 변수를 공유한다. C는 실행할 때마다 새 프로그램이다. */
  ns?: string;
  /** 앞서 만든 변수를 지우고 실행한다. */
  fresh?: boolean;
  /** C 프로그램이 키보드에서 읽을 글과, 빈칸으로 나누어 적은 실행 인자 */
  input?: string;
  args?: string;
  /** 앞선 실행이 남긴 파일 */
  disk?: Record<string, string>;
}

interface CodeRuntime {
  label: string;
  /** 채점 항목의 이름. 채점하기 전에도 통과 조건으로 보여 준다. */
  testNames: (tests: string) => string[];
  /** 편집기가 화면 근처에 오면 부른다. */
  prepareNear?: () => void;
  /** 학습자가 코드를 고치기 시작하면 부른다. */
  prepareOnEdit?: () => void;
  run: (code: string, handlers: RunHandlers, options: RunOptions) => Promise<RunResult>;
  /** page는 화면을 만드는 웹 실습에서 미리 완성해 둔 나머지 부분이다. */
  grade: (code: string, tests: string, onStatus: RunHandlers["onStatus"], page?: PageParts) => Promise<GradeResult>;
  stop: () => void;
}

const PYTHON_STATUS: Record<RunStatus, string> = {
  "loading-runtime": "Python 실행 환경을 준비하고 있습니다…",
  "loading-packages": "필요한 패키지를 불러오고 있습니다…",
  running: "실행 중…",
};
const GRADE_NS = "lab-grade";

const python: CodeRuntime = {
  label: CODE_LABELS.python,
  testNames: pythonTestNames,
  prepareNear: preloadPyodide,
  async run(code, { onStatus, onStream }, { ns = "default", fresh }) {
    if (fresh) await resetNamespace(ns);
    return runPython(code, { onStatus: (status) => onStatus(PYTHON_STATUS[status]), onStream }, { ns });
  },
  async grade(code, tests, onStatus) {
    await resetNamespace(GRADE_NS);
    const res = await runPython(buildGradeProgram(code, tests), { onStatus: (status) => onStatus(PYTHON_STATUS[status]) }, { ns: GRADE_NS });
    return { report: res.ok ? parseGradeReport(res.result) : null, error: res.error, images: res.images };
  },
  stop: forceStop,
};

function cStatus(status: CStatus, percent?: number): string {
  if (status === "compiling") return "컴파일하고 있습니다…";
  if (status === "running") return "실행 중…";
  const progress = percent === undefined ? "" : ` ${percent}%`;
  return isCCompilerReady() ? `C 컴파일러를 준비하고 있습니다…${progress}` : `C 컴파일러를 내려받고 있습니다(처음 한 번, 약 22MB)…${progress}`;
}

const runCFiles = (files: CFile[], { onStatus, onStream }: RunHandlers, { input = "", args = "", disk }: RunOptions): Promise<RunResult> =>
  runC(
    files,
    { onStatus: (status, percent) => onStatus(cStatus(status, percent)), onStream },
    // 마지막 줄 끝에서도 Enter를 누른 것으로 본다.
    { input: input && !input.endsWith("\n") ? `${input}\n` : input, args: args.split(/\s+/).filter(Boolean), disk },
  );

/** C 프로젝트의 칸을 모두 함께 컴파일해 실행한다. */
export const runCProject = (cells: { name?: string; code: string }[], handlers: RunHandlers, options: RunOptions) => runCFiles(cProjectFiles(cells), handlers, options);

const c: CodeRuntime = {
  label: CODE_LABELS.c,
  testNames: cTestNames,
  prepareOnEdit: preloadCCompiler,
  run: (code, handlers, options) => runCFiles(splitCFiles(code), handlers, options),
  grade: (code, tests, onStatus) => gradeC(splitCFiles(code), tests, { onStatus: (status, percent) => onStatus(cStatus(status, percent)) }),
  stop: forceStopC,
};

// 웹 실행기는 코드 분석기까지 딸려 있어, 웹 실습이 화면 근처에 왔을 때 불러온다.
const loadWebRunner = () => import("./jsRunner");

/** run은 출력만 있는 JavaScript에 쓴다. 화면이 있는 실습은 PagePreview가 연다. */
const web = (lang: "javascript" | "html" | "css"): CodeRuntime => ({
  label: CODE_LABELS[lang],
  testNames: jsTestNames,
  prepareNear: () => void loadWebRunner(),
  async run(code, { onStream }) {
    const { runJs } = await loadWebRunner();
    let printed = false;
    const res = await runJs(code, {
      onStream: (name, text) => {
        printed = true;
        onStream(name, text);
      },
    });
    return res.ok && !printed ? { ok: true, result: "출력이 없습니다. 값을 보려면 console.log(값)을 넣으십시오." } : res;
  },
  async grade(code, tests, _onStatus, page) {
    const { gradeJs, gradePage } = await loadWebRunner();
    return showsPage(lang, page) ? gradePage(composePage(lang, code, page), tests, code) : gradeJs(code, tests);
  },
  stop: () => void loadWebRunner().then(({ forceStopJs }) => forceStopJs()),
});

export const CODE_RUNTIMES: Record<CodeLang, CodeRuntime> = {
  python,
  c,
  javascript: web("javascript"),
  html: web("html"),
  css: web("css"),
};

/** 코드를 실행하면서 상태 문구와 출력을 모은다. */
export function useCodeRun<T>(start: (code: T, handlers: RunHandlers, options: RunOptions) => Promise<RunResult>) {
  const [status, setStatus] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<NotebookOutput[]>([]);

  const run = useCallback(
    async (code: T, options: RunOptions) => {
      let collected: NotebookOutput[] = [];
      const show = (...added: NotebookOutput[]) => {
        collected = added.reduce(appendOutput, collected);
        setOutputs(collected);
      };
      show();
      await loadRuntimeMessages();
      const res = await start(code, { onStatus: setStatus, onStream: (name, text) => show({ type: "stream", name, text: name === "stderr" ? trRun(trHere, text) : text }) }, options);
      setStatus(null);
      show(
        ...(res.images ?? []).map((data) => ({ type: "image" as const, data })),
        ...(res.files ?? []).filter((f) => f.changed).map(({ name, text }) => ({ type: "file" as const, name, text })),
        ...(res.ok ? (res.result === undefined ? [] : [{ type: "result" as const, text: res.result }]) : [{ type: "error" as const, text: trRun(trHere, res.error ?? "알 수 없는 오류가 발생했습니다.") }])
      );
      return res;
    },
    [start]
  );

  return { status, setStatus, outputs, setOutputs, run };
}
