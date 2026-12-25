// 코딩 실습의 실행·채점 도구(src/lib)와 실습 구성 규칙을 확인한다. 모범 답안이 통과하는지는 npm run check:labs가 본다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { Worker } from "node:worker_threads";
import { MODULES, getLesson, prerequisitesOf } from "../../src/content/course";
import { FIELDS } from "../../src/content/catalog";
import type { Exercise, Lesson } from "../../src/content/types";
import { renderInline } from "../../src/content/markdown";
import { explainCDiagnostic, formatCDiagnostic, parseCDiagnostics } from "../../src/lib/cDiagnostics";
import { C_ANSWER_FILE, buildCGrade, buildCRun, cAutoTests, cDataFiles, cProgramNeeds, cProjectFiles, cTestNames, splitCFiles } from "../../src/lib/cHarness";
import { hintOutline } from "../../src/lib/hintOutline";
import { cssProblems, explainJsError, findBracketProblem, htmlProblems } from "../../src/lib/jsDiagnostics";
import { JS_HARNESS } from "../../src/lib/jsHarness";
import { composePage, isWebLang, jsTestNames, showsPage, type JsJob, type JsMessage } from "../../src/lib/jsJob";
import { guardLoops, prepareJsTests } from "../../src/lib/jsTools";
import { buildGradeProgram, parseGradeReport, pythonTestNames } from "../../src/lib/labHarness";
import { appendOutput, type NotebookOutput } from "../../src/lib/notebook";
import { labTestNames } from "../../src/lib/labTests";
import { explainPythonError, readableTraceback } from "../../src/lib/pyDiagnostics";

const LESSONS = MODULES.flatMap((m) => m.lessons.map((lesson) => ({ lesson, module: m })));
const labsOf = (lesson: Lesson, lang: "c" | "python") => (lesson.exercises ?? []).filter((e) => (e.lang ?? "python") === lang);
const FIRST_C_LESSON = "c-language-basics";
/** C 언어 분야는 다른 분야를 거치지 않고 시작한다. */
const firstCLesson = (track: string) => (track === "c" ? "c-compile-run" : FIRST_C_LESSON);

/** 선수 레슨을 끝까지 따라가 모은 id */
function allPrerequisites(id: string, seen = new Set<string>()): Set<string> {
  for (const l of prerequisitesOf(getLesson(id)!)) {
    if (seen.has(l.id)) continue;
    seen.add(l.id);
    allPrerequisites(l.id, seen);
  }
  return seen;
}

test("required C labs come after the first C lesson, and fields that promise no C keep them optional", () => {
  const withC = LESSONS.filter(({ lesson }) => labsOf(lesson, "c").length);
  assert.ok(withC.length >= 15, `C labs in ${withC.length} lessons`);
  for (const { lesson, module } of withC) {
    const required = labsOf(lesson, "c").filter((e) => !e.optional);
    if (module.track === "os") assert.equal(required.length, 0, `${lesson.id}: the OS field does not require C`);
    else if (required.length && lesson.id !== firstCLesson(module.track)) assert.ok(allPrerequisites(lesson.id).has(firstCLesson(module.track)) || lesson.tier !== "core", lesson.id);
    // C를 처음 보는 사람이 어디서 배우는지 알 수 있어야 한다.
    if (module.track === "os") for (const e of labsOf(lesson, "c")) assert.match(e.prompt, new RegExp(`\\(/learn/embedded/[\\w-]+/${FIRST_C_LESSON}\\)`), `${lesson.id}/${e.key}`);
  }
  assert.equal(FIELDS.find((f) => f.slug === "embedded")!.modules.some((m) => m.lessons.some((l) => l.id === FIRST_C_LESSON)), true);
});

test("every lab shows named pass conditions that differ from each other", () => {
  const labs: { id: string; e: Exercise }[] = [
    ...LESSONS.flatMap(({ lesson }) => (lesson.exercises ?? []).map((e) => ({ id: `${lesson.id}/${e.key}`, e }))),
    ...MODULES.flatMap((m) => (m.assignment?.challenges ?? []).map((e) => ({ id: `${m.assignment!.key}/${e.key}`, e }))),
  ];
  assert.ok(labs.length > 300);
  for (const { id, e } of labs) {
    const names = labTestNames(e);
    const written = e.tests.match(e.lang === "c" ? /^TEST\(/gm : isWebLang(e.lang) ? /^\s*test\(/gm : /^@test\(/gm)?.length ?? 0;
    assert.equal(names.length, written, `${id}: every test name is readable before grading`);
    assert.ok(names.length > 0, id);
    assert.equal(new Set(names).size, names.length, id);
    for (const name of names) assert.ok(name.trim() && (isWebLang(e.lang) || !name.includes("\\")), `${id}: ${name}`);
  }
});

test("test names keep escaped quotes", () => {
  assert.deepEqual(pythonTestNames(`@test("값은 [\\"1,234\\"]")\ndef _(): pass\n@test('따옴표 \\'x\\'')\ndef _(): pass`), ['값은 ["1,234"]', "따옴표 'x'"]);
  assert.deepEqual(cTestNames(`TEST("문자열 \\"AB\\"") {\n}\n  TEST("들여 쓴 것은 항목이 아니다") {}\nTEST("둘") {\n}`), ['문자열 "AB"', "둘"]);
  assert.deepEqual(jsTestNames(`test("글은 \\"가\\"", () => {});\ntest('하나', async () => {\n  test("안쪽은 항목이 아니다");\n});`), ['글은 "가"', "하나"]);
});

test("hints that contain the answer show its outline first", () => {
  const solution = "def mean(xs):\n    return sum(xs) / len(xs)\n";
  const starter = "def mean(xs):\n    pass  # TODO\n";
  assert.equal(hintOutline("`return sum(xs) / len(xs)`로 돌려줍니다.", solution, starter), "`return sum(…) / len(…)`로 돌려줍니다.");
  // 시작 코드에 이미 있는 코드, 짧은 이름, 답과 다른 문법 예시는 가리지 않는다.
  assert.equal(hintOutline("`def mean(xs):` 아래를 채웁니다.", solution, starter), null);
  assert.equal(hintOutline("`len(xs)`를 씁니다.", solution, starter), null);
  assert.equal(hintOutline("`return max(values) - min(values)`처럼 씁니다.", solution, starter), null);
  // C의 형 변환은 남기고 식만 가린다.
  assert.equal(
    hintOutline("`*reg = (uint32_t)(value << shift);`", "void f(void) {\n    *reg = (uint32_t)(value << shift);\n}\n", "void f(void) { /* TODO */ }\n"),
    "`*reg = (uint32_t)(…);`",
  );
});

test("python tracebacks keep only the learner's lines and explain the error", () => {
  const raw = [
    "Traceback (most recent call last):",
    '  File "/lib/python313.zip/_pyodide/_base.py", line 411, in run_async',
    "    coroutine = eval(self.code, globals, locals)",
    '  File "main-12.py", line 3, in <module>',
    "    print(average([]))",
    "          ~~~~~~~^^^^",
    '  File "main-4.py", line 2, in average',
    "    return sum(values) / len(values)",
    "           ~~~~~~~~~~~~^~~~~~~~~~~~~",
    "ZeroDivisionError: division by zero",
    "",
  ].join("\n");
  const shown = readableTraceback(raw);
  assert.ok(!shown.includes("_pyodide") && !/main-\d/.test(shown), shown);
  assert.ok(shown.includes('  File "main.py", line 2, in average\n    return sum(values) / len(values)\n'), shown);
  assert.ok(shown.endsWith(`ZeroDivisionError: division by zero\n\n${explainPythonError("ZeroDivisionError: division by zero")}`), shown);
  assert.equal(readableTraceback("실행 시간이 30초를 넘어 중단했습니다."), "실행 시간이 30초를 넘어 중단했습니다.");
});

test("common python errors get a Korean explanation, unknown ones stay as they are", () => {
  for (const [message, word] of [
    ["NameError: name 'totl' is not defined", "totl"],
    ["TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'", "None"],
    ["IndexError: list index out of range (3번째 줄)", "길이 - 1"],
    ["KeyError: 'agee' (2번째 줄)", "'agee'"],
    ["SyntaxError: expected ':' (1번째 줄)", "콜론"],
  ]) {
    assert.ok(explainPythonError(message).includes(word), `${message} → ${explainPythonError(message)}`);
  }
  assert.ok(!explainPythonError("KeyError: 'agee' (2번째 줄)").includes("번째"));
  assert.equal(explainPythonError("MyError: 처음 보는 오류"), "");
});

test("clang diagnostics are placed in the learner's file and explained in Korean", () => {
  const raw = [
    `${C_ANSWER_FILE}:4:27: error: expected ';' after expression`,
    '    4 |     printf("LED 준비 완료\\n")',
    "      |                           ^",
    "      |                           ;",
    `${C_ANSWER_FILE}:9:5: warning: implicit conversion from 'int' to 'uint8_t' (aka 'unsigned char') changes value from 300 to 44 [-Wconstant-conversion]`,
    "wasm-ld: error: /tmp/x.o: undefined symbol: blink",
  ].join("\n");
  const found = parseCDiagnostics(raw);
  assert.deepEqual(found.map((d) => [d.severity, d.file, d.line]), [["error", C_ANSWER_FILE, 4], ["warning", C_ANSWER_FILE, 9], ["error", "", 0]]);
  assert.equal(explainCDiagnostic(found[0]), "문장 끝에 세미콜론(;)이 빠졌습니다.");
  assert.ok(explainCDiagnostic(found[1])!.includes("300 → 44"));
  assert.ok(explainCDiagnostic(found[2])!.includes("'blink'의 정의가 없습니다"));
  const shown = formatCDiagnostic(found[0], [C_ANSWER_FILE]).split("\n");
  assert.equal(shown[0], "4번째 줄: 문장 끝에 세미콜론(;)이 빠졌습니다.");
  assert.equal(shown[1], '    printf("LED 준비 완료\\n")');
  assert.equal(shown.at(-1), "    expected ';' after expression", "the original message stays for searching");
});

test("a C program is built from the learner's file, with line numbers that match the editor", () => {
  const code = "int twice(int x) { return x * 2; }\nint main(void) { return 0; }\n";
  const files = splitCFiles(code);
  assert.ok(buildCRun(files).files[C_ANSWER_FILE].startsWith(code));
  // 파일이 하나면 채점 코드를 그 뒤에 붙여, 채점 코드가 학습자의 자료형도 쓸 수 있다.
  const graded = buildCGrade(files, 'TEST("두 배") {\n    CHECK_EQ(twice(3), 6, "twice(3)");\n}\n');
  assert.deepEqual(Object.keys(graded.files), [C_ANSWER_FILE]);
  assert.ok(graded.files[C_ANSWER_FILE].indexOf(code) < graded.files[C_ANSWER_FILE].indexOf('TEST("두 배")'));
  assert.deepEqual(graded.sources, [C_ANSWER_FILE]);
});

test("one editor can hold several C files and a data file", () => {
  const files = splitCFiles('// ===== twice.h =====\nint twice(int x);\n// ===== main.c =====\n#include "twice.h"\nint main(void) { return twice(1); }\n// ===== scores.txt =====\n3\n5\n');
  assert.deepEqual(files.map((f) => [f.name, f.line]), [["twice.h", 2], ["main.c", 4], ["scores.txt", 7]]);
  assert.deepEqual(cDataFiles(files), { "scores.txt": "3\n5\n" });
  const graded = buildCGrade(files, 'TEST("하나") {\n}\n');
  // clang이 세는 줄과 #line이 정한 줄이 같아야 "본문이 빈 반복문" 경고가 나온다. 그래서 앞을 빈 줄로 채운다.
  assert.ok(graded.files["main.c"].startsWith(`#line 2 "${C_ANSWER_FILE}"\n`));
  assert.equal(graded.files["main.c"].split("\n").indexOf('#include "twice.h"') + 1, 4, "errors point at the line in the editor");
  assert.ok(graded.args.includes("main.c") && !graded.args.includes("twice.h") && !("scores.txt" in graded.files));
});

test("code written before the first file mark is a file of its own, comments alone are not", () => {
  assert.deepEqual(splitCFiles("int main(void) { return 0; }\n// ===== scores.txt =====\n3\n").map((f) => [f.name, f.line]), [[C_ANSWER_FILE, 1], ["scores.txt", 3]]);
  assert.deepEqual(splitCFiles("// 파일 둘\n/* 설명 */\n// ===== a.c =====\nint a;\n").map((f) => f.name), ["a.c"]);
});

test("mistakes that appear with several files are explained in Korean", () => {
  const explained = (message: string) => explainCDiagnostic({ severity: "error", file: "", line: 0, message, source: "", notes: [] }) ?? "";
  for (const [message, word] of [
    ["typedef redefinition with different types ('struct Point' vs 'struct Point')", "#ifndef"],
    ["duplicate symbol: twice", "정의가 두 파일"],
    ["undefined symbol: total", "static"],
    ["undefined symbol: main", "main 함수가 없습니다"],
  ]) assert.ok(explained(message).includes(word), message);
});

test("asking malloc for a count instead of bytes is explained", () => {
  const note = explainCDiagnostic({ severity: "warning", file: "", line: 0, message: "allocation of insufficient size '3' for type 'int' with size '4'", source: "", notes: [] }) ?? "";
  assert.match(note, /^3바이트를 할당했는데 'int' 하나의 크기가 4바이트입니다\..*sizeof\(int\)$/);
});

test("every cell of a C project is a file, and its tests see the project's headers", () => {
  const files = cProjectFiles([{ name: "twice.h", code: "int twice(int x);" }, { name: "twice.c", code: "int twice(int x) { return x * 2; }" }]);
  const tests = cAutoTests(files, [{ title: "두 배", code: 'CHECK_EQ(twice(3), 6, "twice(3)");' }]);
  assert.deepEqual(cTestNames(tests), ["두 배"]);
  assert.match(tests.split("TEST(")[0], /^#include "twice\.h"$/m);
  assert.deepEqual(buildCGrade(files, tests).sources, ["twice.h", "twice.c"]);
});

test("the input box appears only for C programs that read input or take arguments", () => {
  assert.deepEqual(cProgramNeeds('int main(void) { int n; scanf("%d", &n); }'), { input: true, args: false });
  assert.deepEqual(cProgramNeeds("int main(int argc, char *argv[]) { char s[9]; fgets(s, 9, stdin); }"), { input: true, args: true });
  assert.deepEqual(cProgramNeeds('int main(void) { FILE *f = fopen("a.txt", "r"); int n; fscanf(f, "%d", &n); }  // scanf("%d")'), { input: false, args: false });
});

test("program output keeps its own line breaks, and echoed input stays apart", () => {
  const all = [["stdout", "이름? "], ["stdin", "콩이\n"], ["stdout", "안녕"], ["stdout", ", 콩이\n"]] as const;
  const outputs = all.reduce((shown: NotebookOutput[], [name, text]) => appendOutput(shown, { type: "stream", name, text }), []);
  assert.deepEqual(outputs.map((o) => (o.type === "stream" ? [o.name, o.text] : [])), [["stdout", "이름? "], ["stdin", "콩이\n"], ["stdout", "안녕, 콩이\n"]]);
});

test("inline code can contain backticks when it is written with two, and bold text can contain code with asterisks", () => {
  assert.deepEqual(renderInline("**`2 ** 10`은 1024**이고 **$t^*$ 값**, *기울임*"), [{ bold: "`2 ** 10`은 1024" }, "이고 ", { bold: "$t^*$ 값" }, ", ", { italic: "기울임" }]);
  assert.deepEqual(renderInline("**가격 $5**와 $x$"), [{ bold: "가격 $5" }, "와 ", { math: "x" }]);
  assert.deepEqual(renderInline("`a`와 `` `${n}개` ``, `b`"), [{ code: "a" }, "와 ", { code: "`${n}개`" }, ", ", { code: "b" }]);
});

// ── 웹 실습 ───────────────────────────────────────────────────────────
test("learner loops call the stop check without moving any line", () => {
  const code = "for (const x of xs) total += x;\nwhile (go) {\n  step();\n}\ndo { n++; } while (n < 3);\n";
  const guarded = guardLoops(code);
  assert.equal(guarded.match(/__tick\(\);/g)?.length, 3);
  assert.equal(guarded.split("\n").length, code.split("\n").length);
  assert.equal(guarded.split("\n")[0], "for (const x of xs) {__tick();total += x;}");
  assert.equal(guardLoops("while (true {\n"), "while (true {\n", "code with a syntax error stays as written");
  assert.equal(guardLoops('const all = [...f(xs), "끝"];\nMath.max(...all);'), 'const all = [...__each(f(xs), "f(xs)"), "끝"];\nMath.max(...__each(all, "all"));');
  const untouched = "const copy = { ...user };\nconst [first, ...rest] = xs;\nfunction sum(...numbers) {}\n";
  assert.equal(guardLoops(untouched), untouched, "object spread and rest are not loops over a value");
});

test("JavaScript errors and unmatched brackets are explained in Korean", () => {
  for (const [message, word] of [
    ["ReferenceError: totl is not defined", "totl"],
    ["ReferenceError: Can't find variable: totl", "totl"],
    ["TypeError: Cannot read properties of undefined (reading 'name')", "name"],
    ["TypeError: Assignment to constant variable.", "const"],
    ["TypeError: save is not a function", "save"],
    ["SyntaxError: missing ) after argument list", "쉼표"],
    ["RangeError: Invalid array length", "끝나지 않는 반복"],
    ["RangeError: Map maximum size exceeded", "Map"],
    ["TypeError: Iterator result undefined is not an object", "next"],
  ]) assert.ok(explainJsError(message).includes(word), `${message} → ${explainJsError(message)}`);
  assert.equal(explainJsError("MyError: 처음 보는 오류"), "");

  assert.deepEqual(findBracketProblem('function f() {\n  g("(");  // )\n'), { line: 1, message: findBracketProblem("{")!.message }, "brackets in strings and comments do not count");
  assert.equal(findBracketProblem("const a = [1, 2);")?.line, 1);
  assert.equal(findBracketProblem("const s = `${f({ a: 1 })}`; const r = /[(]/;"), null);
});

test("HTML and CSS mistakes that browsers skip silently are reported", () => {
  assert.deepEqual(htmlProblems("<main>\n  <p>안녕</p>\n</main>\n"), []);
  assert.equal(htmlProblems("<main>\n  <p>안녕</b>\n</main>\n").length > 0, true);
  const supports = (property: string, value: string) => property === "color" && value !== "bleu";
  assert.deepEqual(cssProblems("p { color: blue; }", supports), []);
  assert.match(cssProblems("p { color: bleu; }", supports)[0], /bleu/);
  assert.match(cssProblems("p { colr: blue; }", supports)[0], /colr/);
});

/** 콘솔 실습을 사이트의 실행 코드로 Node에서 돌린다. 워커의 껍데기(public/js-worker.js)만 다르다. */
const NODE_SHELL = `
const { parentPort, workerData } = require("node:worker_threads");
globalThis.self = globalThis;
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
(0, eval)(workerData.harness)({ post: (message) => parentPort.postMessage(message) })[workerData.job.mode](workerData.job);
`;

function runJob(job: JsJob): Promise<JsMessage[]> {
  return new Promise((resolve, reject) => {
    const messages: JsMessage[] = [];
    const worker = new Worker(NODE_SHELL, { eval: true, workerData: { harness: JS_HARNESS, job } });
    const finish = (error?: unknown) => {
      clearTimeout(timer);
      void worker.terminate();
      if (error) reject(error);
      else resolve(messages);
    };
    const timer = setTimeout(() => finish(new Error("시간 초과")), 20_000);
    worker.on("error", finish);
    worker.on("message", (message: JsMessage) => {
      messages.push(message);
      if (message.type === "done") finish();
    });
  });
}

/** 항목마다 [통과했는가, 안내]. 문법 오류면 빈 배열이다. */
async function gradeConsole(code: string, tests: string): Promise<[boolean, string][]> {
  const messages = await runJob({ mode: "grade", scripts: [{ code: guardLoops(code) }], tests: prepareJsTests(tests), total: jsTestNames(tests).length, source: code });
  return messages.flatMap((m) => (m.type === "test" ? [[m.ok, m.message ?? m.error?.message ?? ""] as [boolean, string]] : []));
}

test("a failed web check tells what came out, and each check starts from fresh code", async () => {
  const tests = `test("합계", () => { equal(total([1, 2]), 3); });
test("여러 번 불러도 같다", () => { total([5]); equal(total([1]), 1); });
test("기다린 뒤", async () => { clock.start(); let done = false; setTimeout(() => { done = true; }, 1000); await clock.tick(999); equal(done, false); await clock.tick(1); equal(done, true); });
test("서버", async () => { equal((await (await fetch("/api/users/1")).json()).name, "민지"); equal(server.requests.length, 1); });`;
  const right = "const total = (xs) => xs.reduce((sum, x) => sum + x, 0);";
  assert.deepEqual((await gradeConsole(right, tests)).map(([ok]) => ok), [true, true, true, true]);
  const kept = await gradeConsole("let sum = 0;\nconst total = (xs) => { for (const x of xs) sum += x; return sum; };", tests);
  assert.deepEqual(kept.map(([ok]) => ok), [true, false, true, true], "the second check does not see the first one's sum");
  assert.equal(kept[1][1], "total([1]) = 6 (기대한 값 1)");
  const [[ok, message]] = await gradeConsole("const total = (xs) => xs.length;", tests);
  assert.deepEqual([ok, message], [false, "total([1, 2]) = 2 (기대한 값 3)"]);
  const broken = await runJob({ mode: "grade", scripts: [{ code: "const total = (;" }], tests: prepareJsTests(tests), total: 4 });
  assert.ok(broken.some((m) => m.type === "syntax"), "a syntax error is reported once instead of failing every check");
});

test("endless values stop with a message before they fill the memory", async () => {
  const run = async (code: string) => (await runJob({ mode: "run", scripts: [{ code: guardLoops(code) }] })).flatMap((m) => (m.type === "error" ? [`${m.error.line}: ${m.error.name ? `${m.error.name}: ` : ""}${m.error.message}`] : []));
  const naturals = "function* naturals() { let n = 0; while (true) yield n++; }\n";
  const forgotten = "const xs = { [Symbol.iterator]() { let n = 0; return { next: () => ({ value: n++, done: false }) }; } };\n";
  const [spread, called, custom, pushed] = await Promise.all([
    run(`${naturals}const all = [...naturals()];`),
    run(`${naturals}Math.max(1, ...naturals());`),
    run(`${forgotten}const all = [...xs];`),
    run("const all = [];\nwhile (true) {\n  all.push({ n: all.length });\n}"),
  ]);
  for (const errors of [spread, called, custom]) assert.match(errors.join(), /^2: .*(?:1,000만 개|2초 넘게)/);
  assert.match(pushed.join(), /^[23]: .*2초 넘게/);
  // 끝이 있는 값은 그대로 꺼내고, 꺼낼 수 없는 값은 브라우저와 같은 이름으로 알린다.
  const finite = await gradeConsole(`${naturals}const take = function* (xs, n) { for (const x of xs) { if (n-- <= 0) return; yield x; } };`, `test("a", () => { equal([...take(naturals(), 3), ...new Set("가나"), ...new Map([[1, 2]]).keys()], [0, 1, 2, "가", "나", 1]); });
test("b", () => { const user = { name: "하나" }; [...user]; });
test("c", () => { [...{ [Symbol.iterator]: () => ({ next: () => 1 }) }]; });
test("채점 코드가 펼칠 때", () => { [...{ [Symbol.iterator]: () => ({ next: () => ({ value: 1 }) }) }]; });`);
  assert.deepEqual(finite.map(([ok]) => ok), [true, false, false, false]);
  assert.match(finite[1][1], /^user is not iterable$/);
  assert.match(finite[2][1], /Iterator result 1 is not an object/);
  assert.match(finite[3][1], /1,000만 개|2초 넘게/);
});

test("every console web lab passes with the model answer and not with the starter code", async () => {
  const labs = [
    ...LESSONS.flatMap(({ lesson }) => (lesson.exercises ?? []).map((e) => ({ id: `${lesson.id}/${e.key}`, e }))),
    ...MODULES.flatMap((m) => (m.assignment?.challenges ?? []).map((e) => ({ id: `${m.assignment!.key}/${e.key}`, e }))),
  ].filter(({ e }) => isWebLang(e.lang));
  const consoles = labs.filter(({ e }) => !showsPage(e.lang!, e.page));
  assert.ok(consoles.length >= 30 && labs.length - consoles.length >= 30, `${consoles.length} console labs, ${labs.length} web labs`);
  const waiting = [...consoles];
  const grade = async () => {
    for (let lab = waiting.pop(); lab; lab = waiting.pop()) {
      const { id, e } = lab;
      const names = labTestNames(e);
      const good = await gradeConsole(e.solution, e.tests);
      assert.equal(good.length, names.length, id);
      good.forEach(([ok, message], i) => assert.ok(ok, `${id} · ${names[i]}: ${message}`));
      const start = await gradeConsole(e.starter, e.tests);
      assert.ok(start.length < names.length || start.some(([ok]) => !ok), `${id}: the starter code already passes`);
    }
  };
  await Promise.all([grade(), grade(), grade(), grade()]);
});

test("a page lab joins the learner's part with the parts that are given", () => {
  assert.deepEqual(composePage("css", "p {}", { html: "<p>글</p>" }), { html: "<p>글</p>", css: "p {}", scripts: [] });
  assert.deepEqual(composePage("javascript", "run();", { html: "<p>글</p>", js: "const run = () => {};" }).scripts, [{ code: "const run = () => {};", given: true }, { code: "run();" }]);
});

// ── Python 채점 코드는 실제로 실행해 본다 ────────────────────────────────
const python = ["python3", "python"].find((cmd) => spawnSync(cmd, ["-c", "import sys; sys.exit(sys.version_info < (3, 9))"]).status === 0);

function grade(code: string, tests: string) {
  const program = buildGradeProgram(code, tests).trimEnd().split("\n");
  // 화면에서는 마지막 줄의 값이 결과로 돌아온다. 여기서는 그 값을 출력한다.
  program[program.length - 1] = `print(${program.at(-1)})`;
  const result = spawnSync(python!, ["-I", "-"], { input: program.join("\n"), encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  assert.equal(result.status, 0, result.stderr);
  return parseGradeReport(result.stdout.trim())!;
}

test("rerun grades script labs with other inputs, so typing in the answer does not pass", { skip: !python && "python is not installed" }, () => {
  const tests = `@test("90점이면 A")
def _():
    assert rerun(score=90)["grade"] == "A"
@test("80점이면 B")
def _():
    assert rerun(score=80)["grade"] == "B"
`;
  const good = grade('score = 85\nif score >= 90:\n    grade = "A"\nelse:\n    grade = "B"\n', tests);
  assert.deepEqual(good.tests.map((t) => t.ok), [true, true]);
  const typed = grade('score = 85\ngrade = "B"\n', tests);
  assert.deepEqual(typed.tests.map((t) => t.ok), [false, true]);
  assert.equal(typed.tests[0].message, "grade(score = 90일 때) = 'B' (기대한 값 'A')");
  const removed = grade('grade = "B"\n', tests);
  assert.ok(removed.tests.every((t) => !t.ok && t.message!.includes("score에 값을 넣는 줄을 찾을 수 없습니다")), JSON.stringify(removed));
});

test("a failed check tells what came out and what was expected", { skip: !python && "python is not installed" }, () => {
  const tests = `@test("평균")
def _():
    assert mean([1, 2, 6]) == 3
@test("빈 목록은 0")
def _():
    assert mean([]) == 0
`;
  const report = grade("def mean(xs):\n    return sum(xs) / 2\n", tests);
  assert.equal(report.tests[0].message, "mean([1, 2, 6]) = 4.5 (기대한 값 3)");
  assert.equal(report.tests[1].ok, true);
  const crash = grade("def mean(xs):\n    return sum(xs) / len(xs)\n", tests);
  assert.equal(crash.tests[0].ok, true);
  assert.match(crash.tests[1].message!, /^ZeroDivisionError: division by zero \(2번째 줄\)\n0으로 나누었습니다/);
  // 코드가 도중에 멈춰도 그때까지 만든 것은 채점하고, 만들지 못한 것은 그렇게 알린다. 통과로는 치지 않는다.
  const halfway = grade("def mean(xs):\n    return sum(xs) / max(len(xs), 1)\n\nprint(median([1]))\ntotal = 3\n", `${tests}@test("합계")\ndef _():\n    assert total == 3\n`);
  assert.equal(halfway.error, null);
  assert.deepEqual(halfway.tests.map((t) => [t.name, t.ok]), [["코드가 끝까지 실행된다", false], ["평균", true], ["빈 목록은 0", true], ["합계", false]]);
  assert.match(halfway.tests[0].message!, /^NameError: name 'median' is not defined \(4번째 줄\)\n/);
  assert.equal(halfway.tests[3].message, "코드가 앞에서 멈춰 확인하지 못했습니다.");
  const broken = grade("def mean(xs)\n    return 0\n", tests);
  assert.match(broken.error!, /^SyntaxError: expected ':' \(1번째 줄\)\nif·for/);
});
