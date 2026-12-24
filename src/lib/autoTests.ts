"use client";

// 프로젝트의 자동 테스트. Python은 셀을 실행한 이름공간에서, 웹은 모든 칸을 합친 화면을, C는 모든 칸을 함께 컴파일한 프로그램을 테스트마다 새로 열어 실행한다.
import { cAutoTests, cProjectFiles } from "./cHarness";
import { pageAutoTests, type PageSource } from "./jsJob";
import { buildAutoTestProgram, parseAutoTestResults, type AutoTestResult } from "./labHarness";
import { runPython, type RunStatus } from "./pyRunner";

export interface AutoTestCase {
  id: string;
  title: string;
  code: string;
}

export interface AutoTestOutcome {
  /** 실행하지 못했으면 null이고, 까닭은 error에 있다. */
  results: AutoTestResult[] | null;
  error?: string;
}

const PYTHON_STATUS: Record<RunStatus, string> = {
  "loading-runtime": "Python 실행 환경을 준비하고 있습니다…",
  "loading-packages": "필요한 패키지를 불러오고 있습니다…",
  running: "자동 테스트를 실행하고 있습니다…",
};

export async function runPythonAutoTests(tests: AutoTestCase[], ns: string, onStatus: (text: string) => void): Promise<AutoTestOutcome> {
  const res = await runPython(buildAutoTestProgram(tests), { onStatus: (s) => onStatus(PYTHON_STATUS[s]) }, { ns, timeoutMs: 30_000 });
  const results = res.ok ? parseAutoTestResults(res.result) : null;
  return results ? { results } : { results, error: `자동 테스트를 실행하지 못했습니다. ${res.error ?? ""}` };
}

export async function runPageAutoTests(tests: AutoTestCase[], page: PageSource, onStatus: (text: string) => void): Promise<AutoTestOutcome> {
  onStatus("화면을 열어 직접 누르고 입력하면서 확인하고 있습니다…");
  const { gradePage } = await import("./jsRunner");
  const { report, error } = await gradePage(page, pageAutoTests(tests), (page.scripts ?? []).map((s) => s.code).join("\n"));
  if (!report || report.error) return { results: null, error: report?.error ?? error };
  // 코드가 도중에 멈췄으면 그 까닭을 알리는 항목이 맨 앞에 하나 더 있다.
  const graded = report.tests.slice(-tests.length);
  return {
    results: graded.map(({ ok, message }, i) => ({ id: tests[i].id, ok, message })),
    error: report.tests.length > tests.length ? report.tests[0].message : undefined,
  };
}

export async function runCAutoTests(tests: AutoTestCase[], cells: { name?: string; code: string }[], onStatus: (text: string) => void): Promise<AutoTestOutcome> {
  const { gradeC } = await import("./cRunner");
  const files = cProjectFiles(cells);
  const { report, error } = await gradeC(files, cAutoTests(files, tests), {
    onStatus: (status, percent) =>
      onStatus(status === "loading-compiler" ? `C 컴파일러를 준비하고 있습니다…${percent === undefined ? "" : ` ${percent}%`}` : status === "compiling" ? "모든 파일을 함께 컴파일하고 있습니다…" : PYTHON_STATUS.running),
  });
  if (!report || report.error) return { results: null, error: report?.error ?? error };
  return { results: report.tests.map(({ ok, message }, i) => ({ id: tests[i].id, ok, message })) };
}
