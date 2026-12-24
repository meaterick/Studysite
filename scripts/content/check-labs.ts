/**
 * 코딩 실습·출력 예측·과제 자동 테스트를 이 컴퓨터의 CPython과 C 컴파일러로 실제 실행해 검증한다(브라우저와 같은 채점 프로그램 사용).
 *   0. 레슨 본문의 실행 가능한 코드 셀(\`\`\`python)을 레슨마다 새 이름공간에서 위에서부터 차례로 실행해 오류가 없어야 한다.
 *      브라우저에서 학습자가 셀을 순서대로 실행하는 것과 같다. Colab 전용 셀(\`\`\`python-colab)은 건너뛴다.
 *      C 셀(\`\`\`c-run)은 셀마다 따로 컴파일해 실행하며 경고도 없어야 한다.
 *      셀 바로 아래에 실행 결과 블록(\`\`\`output)이 있으면 그 셀의 실제 출력과 같아야 한다(줄 끝 공백만 무시).
 *   1. 레슨 실습·과제 심화 문제: 모범 답안은 모든 채점 항목을 통과하고, 시작 코드는 통과하지 못해야 한다.
 *      화면에 미리 보여 주는 통과 조건(채점 코드에서 읽은 항목 이름)이 실제 채점 항목과 같아야 한다.
 *      C 실습은 시작 코드도 경고 없이 컴파일되어야 한다.
 *   2. 출력 예측 문제: 코드를 실행한 출력이 정답(expected)과 같아야 한다.
 *   3. 과제 자동 테스트: 시작 코드의 TODO를 채운 참조 노트북(scripts/content/fixtures.ts)은 통과하고,
 *      채우지 않은 시작 코드는 하나 이상 실패해야 한다.
 *
 * 사용법: npm run check:labs [-- <모듈 slug | 레슨 id | 과제 key> ...]
 *   Python과 numpy·pandas·scikit-learn·matplotlib가 필요하다(scripts/content/requirements.txt). PYTHON으로 실행 파일을 지정할 수 있다.
 *   C 실습에는 clang이나 gcc가 필요하다. CC로 실행 파일을 지정할 수 있다.
 * 빌드에는 필요하지 않은 개발용 검사다. 콘텐츠 구조 검사는 npm run validate:content가 한다.
 */
import { spawnSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { MODULES, courseDocuments, itemId } from "../../src/content/course";
import type { Block, Exercise, Lesson, Predict } from "../../src/content/types";
import { buildAutoTestProgram, buildGradeProgram, normalizeOutput, parseAutoTestResults, parseGradeReport, pythonTestNames } from "../../src/lib/labHarness";
import { ASSIGNMENT_FIXTURES } from "./fixtures";
import { NativeC } from "./native-c";

const only = process.argv.slice(2);
const unknown = only.filter((name) => !MODULES.some((m) => m.slug === name || m.assignment?.key === name || m.lessons.some((l) => l.id === name)));
if (unknown.length) {
  console.error(`모듈·레슨·과제가 없습니다: ${unknown.join(", ")}\n모듈 slug: ${MODULES.map((m) => m.slug).join(", ")}`);
  process.exit(2);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-labs-"));
const courseDir = path.join(tmp, "course");
fs.mkdirSync(courseDir);
for (const doc of courseDocuments()) fs.writeFileSync(path.join(courseDir, path.basename(doc.path)), doc.content);
const nativeC = new NativeC(tmp);

let failures = 0;
let checks = 0;
function fail(msg: string) {
  failures++;
  console.error(`✗ ${msg}`);
}

/** CPython 기준 채점 1회의 허용 시간(초). 브라우저(Pyodide)는 몇 배 느리고 채점은 30초가 지나면 강제 중단된다. */
const SLOW_SECS = 4;

function runPython(source: string, timeoutMs = 300_000): { stdout: string; stderr: string; status: number | null } {
  const file = path.join(tmp, `run-${checks++}.py`);
  fs.writeFileSync(file, source.replaceAll("/course/", `${courseDir.replace(/\\/g, "/")}/`));
  // 코드가 만드는 파일(CSV·JSON 등)이 저장소에 남지 않도록 임시 폴더에서 실행한다.
  const res = spawnSync(process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3"), [file], {
    encoding: "utf8",
    cwd: tmp,
    timeout: timeoutMs,
    env: { ...process.env, MPLBACKEND: "agg", PYTHONWARNINGS: "ignore", PYTHONIOENCODING: "utf-8" },
  });
  return { stdout: res.stdout ?? "", stderr: res.stderr ?? "", status: res.status };
}

/** 마지막 줄(채점 함수 호출)의 반환값을 출력하도록 바꾼다. Pyodide에서는 마지막 식의 값이 그대로 반환된다. */
function printLastExpression(program: string): string {
  const lines = program.trimEnd().split("\n");
  lines[lines.length - 1] = `print(${lines[lines.length - 1]})`;
  return lines.join("\n") + "\n";
}

const lastLine = (text: string) => text.trimEnd().split("\n").pop() ?? "";

/** 본문의 실행 코드 셀 하나와, 셀 바로 아래에 있으면 그 실행 결과 블록(```output) */
interface LessonCell {
  code: string;
  expected?: string;
}

/** 본문(콜아웃 안 포함)의 실행 가능한 코드 셀, 화면에 나오는 순서대로 */
function runnableCells(blocks: Block[], langs: string[]): LessonCell[] {
  return blocks.flatMap((b, i): LessonCell[] => {
    if (b.type === "code" && b.lang && langs.includes(b.lang)) {
      const next = blocks[i + 1];
      return [{ code: b.code, expected: next?.type === "code" && next.lang === "output" ? next.code : undefined }];
    }
    return b.type === "callout" ? runnableCells(b.blocks, langs) : [];
  });
}

/** 실행 결과 블록 비교용: 줄 끝 공백과 앞뒤 빈 줄만 무시한다(화면에 그대로 보이는 출력이라 공백 차이도 본다). */
const outputLines = (text: string) => text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trimEnd()).join("\n").replace(/^\n+|\n+$/g, "");

/** 코드 셀 하나가 이 시간(초)을 넘기면 경고한다. 브라우저(Pyodide)는 CPython보다 몇 배 느리다. */
const SLOW_CELL_SECS = 5;

function checkLessonCells(lesson: Lesson) {
  const cells = runnableCells(lesson.learn, ["python", "py"]);
  if (cells.length === 0) return;
  const script = `
import contextlib, io, time, json
import matplotlib
matplotlib.use("agg")
import matplotlib.pyplot as plt
plt.show = lambda *a, **k: None
__ns = {"__name__": "__main__"}
__report = []
for __i, __src in enumerate(${JSON.stringify(cells.map((c) => c.code))}):
    __t = time.time()
    __out = io.StringIO()
    try:
        with contextlib.redirect_stdout(__out):
            exec(compile(__src, f"<셀 {__i + 1}>", "exec"), __ns)
        __err = None
    except Exception as e:
        __err = f"{type(e).__name__}: {e}"
    plt.close("all")
    __report.append({"cell": __i + 1, "secs": round(time.time() - __t, 2), "error": __err, "stdout": __out.getvalue()})
print("@@REPORT@@" + json.dumps(__report, ensure_ascii=False))
`;
  const res = runPython(script, 600_000);
  const line = res.stdout.split("\n").find((l) => l.startsWith("@@REPORT@@"));
  if (!line) {
    fail(`${lesson.id}: 본문 코드 셀 실행 결과를 읽지 못함\n${res.stderr.slice(-800)}`);
    return;
  }
  const report = JSON.parse(line.slice("@@REPORT@@".length)) as { cell: number; secs: number; error: string | null; stdout: string }[];
  let outputs = 0;
  let ok = true;
  for (const r of report) {
    const expected = cells[r.cell - 1].expected;
    if (r.error) {
      ok = false;
      fail(`${lesson.id}: 본문 코드 셀 ${r.cell} 실행 오류 — ${r.error}`);
    } else if (r.secs > SLOW_CELL_SECS) fail(`${lesson.id}: 본문 코드 셀 ${r.cell}이(가) ${r.secs}s 걸림(기준 ${SLOW_CELL_SECS}s) — 브라우저에서 오래 걸립니다`);
    if (expected === undefined || r.error) continue;
    outputs++;
    if (outputLines(r.stdout) !== outputLines(expected)) {
      ok = false;
      fail(`${lesson.id}: 본문 코드 셀 ${r.cell}의 실행 결과 블록이 실제 출력과 다름\n  실제: ${JSON.stringify(outputLines(r.stdout))}\n  블록: ${JSON.stringify(outputLines(expected))}`);
    }
  }
  console.log(`  ${ok ? "✓" : "✗"} ${lesson.id} 본문 코드 셀 ${cells.length}개${outputs ? `(실행 결과 블록 ${outputs}개)` : ""}`);
}

function checkCCells(lesson: Lesson) {
  const cells = runnableCells(lesson.learn, ["c-run"]);
  if (cells.length === 0) return;
  let ok = true;
  const bad = (cell: number, msg: string) => {
    ok = false;
    fail(`${lesson.id}: 본문 C 셀 ${cell} ${msg}`);
  };
  cells.forEach(({ code, expected }, i) => {
    const res = nativeC.run(code);
    if (res.diagnostics) bad(i + 1, `${res.compiled ? "컴파일 경고" : "컴파일 오류"}\n${res.diagnostics}`);
    if (res.error) bad(i + 1, `실행 오류 — ${res.error}`);
    if (res.compiled && !res.error && expected !== undefined && outputLines(res.stdout) !== outputLines(expected))
      bad(i + 1, `의 실행 결과 블록이 실제 출력과 다름\n  실제: ${JSON.stringify(outputLines(res.stdout))}\n  블록: ${JSON.stringify(outputLines(expected))}`);
  });
  console.log(`  ${ok ? "✓" : "✗"} ${lesson.id} 본문 C 셀 ${cells.length}개`);
}

function checkCExercise(id: string, ex: Exercise) {
  const good = nativeC.grade(ex.solution, ex.tests);
  const starter = nativeC.grade(ex.starter, ex.tests);
  for (const [label, res, code] of [["모범 답안", good, ex.solution], ["시작 코드", starter, ex.starter]] as const) {
    if (res.diagnostics) fail(`${id}: ${label} ${res.tests ? "컴파일 경고" : "컴파일 오류"}\n${res.diagnostics}`);
    // 채점할 때는 main을 실행하지 않으므로 "실행" 단추로 하는 실행도 확인한다.
    const run = nativeC.run(code);
    if (run.error) fail(`${id}: ${label}를 실행하면 오류 — ${run.error}`);
    else if (run.compiled && !run.stdout.trim()) fail(`${id}: ${label}의 main이 아무것도 출력하지 않음`);
  }
  const bad = good.tests?.filter((t) => !t.ok) ?? [];
  if (good.tests?.length === 0) fail(`${id}: 채점 항목이 없음`);
  if (bad.length) fail(`${id}: 모범 답안이 통과하지 못한 항목 — ${bad.map((t) => `${t.name}: ${t.message}`).join(" / ")}`);
  const passed = starter.tests?.filter((t) => t.ok).length ?? 0;
  if (starter.tests?.length && passed === starter.tests.length) fail(`${id}: 시작 코드가 모든 채점 항목을 통과함(TODO 없이도 통과)`);
  console.log(`  ${good.tests && !bad.length ? "✓" : "✗"} ${id} (C, ${good.tests?.length ?? 0}항목, 시작 코드 ${passed}개 통과)`);
}

/** 출력 예측 문제의 코드를 실행한 출력. 실행하지 못하면 오류를 돌려준다. */
function predictOutput(item: Predict): { stdout: string; error?: string } {
  if (item.lang === "c") {
    const res = nativeC.run(item.code);
    return { stdout: res.stdout, error: res.diagnostics || res.error || undefined };
  }
  const res = runPython(item.code);
  return { stdout: res.stdout, error: res.status === 0 ? undefined : res.stderr.slice(-500) };
}

function checkExercise(id: string, ex: Exercise) {
  if (ex.lang === "c") return checkCExercise(id, ex);
  const t0 = Date.now();
  const good = runPython(printLastExpression(buildGradeProgram(ex.solution, ex.tests)), 60_000);
  const report = parseGradeReport(lastLine(good.stdout));
  if (!report) fail(`${id}: 모범 답안 채점 결과를 읽지 못함\n${good.stderr.slice(-800)}`);
  else if (report.error) fail(`${id}: 모범 답안 실행 오류 — ${report.error}`);
  else if (report.tests.length === 0) fail(`${id}: 채점 항목이 없음`);
  else {
    const bad = report.tests.filter((t) => !t.ok);
    if (bad.length) fail(`${id}: 모범 답안이 통과하지 못한 항목 — ${bad.map((t) => `${t.name}: ${t.message}`).join(" / ")}`);
    const shown = pythonTestNames(ex.tests);
    if (shown.join("\n") !== report.tests.map((t) => t.name).join("\n")) fail(`${id}: 화면에 보이는 통과 조건이 실제 채점 항목과 다름 — ${JSON.stringify(shown)}`);
  }
  const goodSecs = (Date.now() - t0) / 1000;
  const t1 = Date.now();
  const starter = runPython(printLastExpression(buildGradeProgram(ex.starter, ex.tests)), 60_000);
  const starterSecs = (Date.now() - t1) / 1000;
  for (const [label, secs] of [["모범 답안", goodSecs], ["시작 코드", starterSecs]] as const) {
    if (secs > SLOW_SECS) fail(`${id}: ${label} 채점이 ${secs.toFixed(1)}s 걸림(기준 ${SLOW_SECS}s) — 브라우저에서 시간 초과될 수 있음`);
  }
  const sReport = parseGradeReport(lastLine(starter.stdout));
  if (!sReport) fail(`${id}: 시작 코드 채점 결과를 읽지 못함\n${starter.stderr.slice(-800)}`);
  else if (!sReport.error && sReport.tests.every((t) => t.ok)) fail(`${id}: 시작 코드가 모든 채점 항목을 통과함(TODO 없이도 통과)`);
  const ok = report && !report.error && report.tests.every((t) => t.ok);
  const passed = sReport?.error ? "실행 오류" : `${sReport?.tests.filter((t) => t.ok).length ?? 0}개 통과`;
  console.log(`  ${ok ? "✓" : "✗"} ${id} (${report?.tests.length ?? 0}항목, 시작 코드 ${passed}, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

const notebookScript = (sources: string[], program: string) => `
import matplotlib
matplotlib.use("agg")
import matplotlib.pyplot as plt
plt.show = lambda *a, **k: None
__ns = {"__name__": "__main__"}
for __i, __src in enumerate(${JSON.stringify(sources)}):
    try:
        exec(compile(__src, f"<셀 {__i}>", "exec"), __ns)
    except Exception as e:
        print(f"[셀 {__i} 오류] {type(e).__name__}: {e}")
exec(compile(${JSON.stringify(program)}, "<자동 테스트>", "exec"), __ns)
`;

for (const mod of MODULES) {
  const whole = only.length === 0 || only.includes(mod.slug);
  const lessons = whole ? mod.lessons : mod.lessons.filter((l) => only.includes(l.id));
  const spec = whole || only.includes(mod.assignment?.key ?? "") ? mod.assignment : undefined;
  if (lessons.length === 0 && !spec) continue;
  console.log(`\n── ${mod.code} ${mod.slug}`);

  for (const lesson of lessons) {
    checkLessonCells(lesson);
    checkCCells(lesson);
    for (const ex of lesson.exercises ?? []) checkExercise(itemId(lesson.id, ex.key), ex);
    for (const item of lesson.predicts ?? []) {
      const id = itemId(lesson.id, item.key);
      const res = predictOutput(item);
      const got = normalizeOutput(res.stdout);
      const accepted = [item.expected, ...(item.alternatives ?? [])].map(normalizeOutput);
      if (res.error) fail(`${id}: 코드 실행 오류\n${res.error}`);
      else if (!accepted.includes(got)) fail(`${id}: 출력이 정답과 다름\n  실제: ${JSON.stringify(got)}\n  정답: ${JSON.stringify(accepted[0])}`);
      else console.log(`  ✓ ${id}`);
    }
  }

  if (!spec) continue;
  for (const ch of spec.challenges) checkExercise(itemId(spec.key, ch.key), ch);
  if (spec.autoTests.length === 0) continue;
  const fixture = ASSIGNMENT_FIXTURES[spec.key] ?? {};
  for (const cellId of Object.keys(fixture)) {
    if (!spec.tasks.some((t) => t.cells.some((c) => c.id === cellId))) fail(`${spec.key} 참조 노트북: 과제에 없는 셀 "${cellId}"`);
  }
  const cells = spec.tasks.flatMap((t) => t.cells).filter((c) => c.kind === "code");
  const notebook = (patched: boolean) =>
    cells.map((c) => {
      let src = c.kind === "code" ? c.starter : "";
      if (patched) {
        for (const [find, replace] of fixture[c.id] ?? []) {
          if (!src.includes(find)) fail(`${spec.key} 참조 노트북: ${c.id}에서 "${find.slice(0, 40)}"를 찾지 못함`);
          src = src.replace(find, replace);
        }
      }
      return src;
    });
  const program = printLastExpression(buildAutoTestProgram(spec.autoTests));
  const t0 = Date.now();
  const good = runPython(notebookScript(notebook(true), program), 900_000);
  const results = parseAutoTestResults(lastLine(good.stdout));
  const cellErrors = good.stdout.split("\n").filter((l) => l.startsWith("[셀 "));
  if (cellErrors.length) fail(`${spec.key} 참조 노트북 셀 오류: ${cellErrors.join(" / ")}`);
  if (!results) fail(`${spec.key}: 참조 노트북 자동 테스트 결과를 읽지 못함\n${good.stderr.slice(-800)}`);
  else {
    const bad = results.filter((r) => !r.ok);
    if (bad.length) fail(`${spec.key}: 참조 노트북이 통과하지 못한 자동 테스트 — ${bad.map((r) => `${r.id}: ${r.message}`).join(" / ")}`);
    else console.log(`  ✓ 과제 자동 테스트 ${results.length}개 통과 (참조 노트북, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  const starter = runPython(notebookScript(notebook(false), program), 900_000);
  const sResults = parseAutoTestResults(lastLine(starter.stdout));
  if (!sResults) fail(`${spec.key}: 시작 코드 자동 테스트 결과를 읽지 못함\n${starter.stderr.slice(-800)}`);
  else if (sResults.every((r) => r.ok)) fail(`${spec.key}: 시작 코드가 자동 테스트를 모두 통과함`);
  else console.log(`  ✓ 시작 코드는 자동 테스트 ${sResults.filter((r) => !r.ok).length}/${sResults.length}개 미통과`);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n검사 완료: 실패 ${failures}건`);
if (failures > 0) process.exit(1);
