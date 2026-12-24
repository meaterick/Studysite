// 코딩 실습의 실행·채점 도구(src/lib)와 실습 구성 규칙을 확인한다. 모범 답안이 통과하는지는 npm run check:labs가 본다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { MODULES, getLesson, prerequisitesOf } from "../../src/content/course";
import { FIELDS } from "../../src/content/catalog";
import type { Exercise, Lesson } from "../../src/content/types";
import { explainCDiagnostic, formatCDiagnostic, parseCDiagnostics } from "../../src/lib/cDiagnostics";
import { C_ANSWER_FILE, C_TESTS_FILE, buildCGrade, buildCRun, cTestNames, parseCReport } from "../../src/lib/cHarness";
import { hintOutline } from "../../src/lib/hintOutline";
import { buildGradeProgram, parseGradeReport, pythonTestNames } from "../../src/lib/labHarness";
import { explainPythonError, readableTraceback } from "../../src/lib/pyDiagnostics";

const LESSONS = MODULES.flatMap((m) => m.lessons.map((lesson) => ({ lesson, module: m })));
const labsOf = (lesson: Lesson, lang: "c" | "python") => (lesson.exercises ?? []).filter((e) => (e.lang ?? "python") === lang);
const FIRST_C_LESSON = "c-language-basics";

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
    else if (required.length && lesson.id !== FIRST_C_LESSON) assert.ok(allPrerequisites(lesson.id).has(FIRST_C_LESSON) || lesson.tier !== "core", lesson.id);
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
    const names = e.lang === "c" ? cTestNames(e.tests) : pythonTestNames(e.tests);
    const written = e.tests.match(e.lang === "c" ? /^TEST\(/gm : /^@test\(/gm)?.length ?? 0;
    assert.equal(names.length, written, `${id}: every test name is readable before grading`);
    assert.ok(names.length > 0, id);
    assert.equal(new Set(names).size, names.length, id);
    for (const name of names) assert.ok(name.trim() && !name.includes("\\"), `${id}: ${name}`);
  }
});

test("test names keep escaped quotes", () => {
  assert.deepEqual(pythonTestNames(`@test("값은 [\\"1,234\\"]")\ndef _(): pass\n@test('따옴표 \\'x\\'')\ndef _(): pass`), ['값은 ["1,234"]', "따옴표 'x'"]);
  assert.deepEqual(cTestNames(`TEST("문자열 \\"AB\\"") {\n}\n  TEST("들여 쓴 것은 항목이 아니다") {}\nTEST("둘") {\n}`), ['문자열 "AB"', "둘"]);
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
  assert.ok(explainCDiagnostic(found[2])!.includes("'blink'의 본문이 없습니다"));
  const shown = formatCDiagnostic(found[0], C_ANSWER_FILE).split("\n");
  assert.equal(shown[0], "4번째 줄: 문장 끝에 세미콜론(;)이 빠졌습니다.");
  assert.equal(shown[1], '    printf("LED 준비 완료\\n")');
  assert.equal(shown.at(-1), "    expected ';' after expression", "the original message stays for searching");
});

test("C programs are built from the learner's file, and each test reports one result", () => {
  const code = "int twice(int x) { return x * 2; }\nint main(void) { return 0; }\n";
  const run = buildCRun(code);
  assert.ok(run.files[C_ANSWER_FILE].startsWith(code), "line numbers in the learner's file do not shift");
  // 채점할 때는 한 파일로 잇되, #line으로 줄 번호와 파일 이름을 학습자 코드와 채점 코드에 맞춘다.
  const [graded] = Object.values(buildCGrade(code, 'TEST("두 배") {\n    CHECK_EQ(twice(3), 6, "twice(3)");\n}\n').files);
  assert.ok(graded.includes(`#line 1 "${C_ANSWER_FILE}"\n${code}`), "line numbers match the editor");
  assert.ok(graded.includes(`#line 1 "${C_TESTS_FILE}"\nTEST("두 배")`));
  assert.deepEqual(parseCReport("P\n"), { kind: "pass" });
  assert.deepEqual(parseCReport("Ftwice(3) = 9 (기대한 값 6)\n"), { kind: "fail", message: "twice(3) = 9 (기대한 값 6)" });
  assert.deepEqual(parseCReport(`E${C_ANSWER_FILE}:7:배열의 범위를 벗어났습니다.`), { kind: "error", file: C_ANSWER_FILE, line: 7, message: "배열의 범위를 벗어났습니다." });
  assert.equal(parseCReport(""), null);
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
