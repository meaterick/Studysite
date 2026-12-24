// C 코드를 브라우저에서 컴파일하고 채점하는 규칙: 코드 칸에 담긴 파일 나누기, clang 명령, 채점 항목의 이름.
// 컴파일과 실행은 워커(public/c-worker.js)가 맡고, 함께 연결하는 실행 지원 코드는 cRuntime.ts에 있다.
// 이 파일은 React·Node 의존성이 없어 화면(cRunner.ts)과 검증 스크립트, 테스트가 함께 쓴다.
//
// 채점 코드는 이렇게 쓴다. TEST마다 프로그램을 새로 시작하므로 앞 항목이 바꾼 전역 변수가 남지 않는다.
//   TEST("가득 찬 버퍼에는 넣지 않는다") {
//       CHECK_EQ(rb_put(&rb, 9), 0, "가득 찬 뒤 rb_put의 반환값");
//   }
//   TEST("입력한 두 수의 합을 출력한다") {
//       CHECK_OUTPUT(RUN_MAIN("3 5\n"), "합: 8\n", "3 5를 입력했을 때의 출력");
//   }
import { C_RUNTIME, C_TEST_HEADER, C_WRAPPED } from "./cRuntime";

/** 코드 칸의 코드가 오류 위치에 나타나는 이름 */
export const C_ANSWER_FILE = "answer.c";
const TESTS_FILE = "tests.c";
const RUNTIME_FILE = "aegis.c";
const RUNTIME_OBJECT = "aegis.o";
const PROGRAM_FILE = "program.wasm";

/**
 * 최적화는 켜지 않는다. 쓰지 않은 malloc이나 반복문이 사라지지 않아 적은 대로 실행되고, 멈춘 함수의 이름도 남는다.
 * UNDEFINED는 실행 중에 잡아낼 정의되지 않은 동작이다. 부호 없는 정수의 넘침처럼 C가 결과를 정해 둔 동작은 넣지 않는다.
 */
const UNDEFINED = "alignment,bool,bounds,builtin,float-cast-overflow,integer-divide-by-zero,null,pointer-overflow,shift,signed-integer-overflow,unreachable,vla-bound";

/** 학습자 코드에 켜 두는 경고. 아직 쓰지 않은 변수·함수는 실습 도중에 늘 생기므로 알리지 않는다. */
const WARNINGS = ["-Wall", "-Wno-unused-variable", "-Wno-unused-but-set-variable", "-Wno-unused-function", "-Wno-unused-parameter"];

/** <time.h>에 clock이 나타나게 한다. 구현은 cRuntime.ts에 있다. */
const CLOCK = "-D_WASI_EMULATED_PROCESS_CLOCKS";

const CODE_ARGS = [
  "-std=gnu17",
  CLOCK,
  ...WARNINGS,
  "-fno-color-diagnostics",
  `-fsanitize=${UNDEFINED}`,
  "-fno-sanitize-recover=all",
  // clang의 겉 명령은 이 대상에 메모리 검사를 허용하지 않지만, 코드를 만드는 단계에는 기능이 있다. 처리 함수는 cRuntime.ts에 있다.
  ...["-fsanitize=address", "-fsanitize-address-use-after-scope"].flatMap((flag) => ["-Xclang", flag]),
  ...["-asan-instrumentation-with-call-threshold=0", "-asan-use-after-return=never"].flatMap((flag) => ["-mllvm", flag]),
  // 초기화하지 않은 변수가 우연히 0이 되지 않게 한다(정수는 -1, 포인터는 쓸 수 없는 주소).
  "-ftrivial-auto-var-init=pattern",
  // 멈춘 곳의 줄 번호를 찾는 표를 넣는다.
  "-gdwarf-4",
  "-gline-tables-only",
];

/** 메모리의 앞 8MiB는 검사용 그림자이고 그 위 1MiB가 스택이다(cRuntime.ts). 크기를 정해 두어 끝없는 재귀와 할당이 탭 전체를 멈추지 않게 한다. */
const LINK_ARGS = [
  "-nostartfiles",
  "-Wl,--stack-first",
  "-Wl,-z,stack-size=9437184",
  "-Wl,--max-memory=67108864",
  // 감싼 함수의 원본은 이름을 바꾸어 부르므로, 라이브러리에서 꺼내 두라고 따로 적지 않으면 연결 단계가 실패한다.
  ...C_WRAPPED.flatMap((name) => [`-Wl,--wrap=${name}`, `-Wl,-u,${name}`]),
];

/** 파일 하나. 코드 칸 하나에 여러 파일을 적을 수도 있고(splitCFiles), 프로젝트처럼 칸마다 파일이 하나일 수도 있다. */
export interface CFile {
  name: string;
  text: string;
  /** 오류 위치에 적을 파일 이름과, 이 파일의 첫 줄이 편집기에서 몇 번째 줄인지 */
  shown: string;
  line: number;
}

/** 여러 파일을 한 칸에 적을 때 파일의 시작을 나타내는 줄: // ===== counter.h ===== */
const FILE_MARK = /^\/\/ =+ ([\w.-]+) =+\s*$/;

const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");

export function splitCFiles(code: string): CFile[] {
  const lines = code.split("\n");
  const marks = lines.flatMap((text, i) => {
    const name = text.match(FILE_MARK)?.[1];
    return name ? [{ name, at: i + 1 }] : [];
  });
  if (marks.length === 0) return [{ name: C_ANSWER_FILE, text: code, shown: C_ANSWER_FILE, line: 1 }];
  const files = marks.map(({ name, at }, i) => ({
    name,
    text: lines.slice(at, marks[i + 1] ? marks[i + 1].at - 1 : undefined).join("\n"),
    shown: C_ANSWER_FILE,
    line: at + 1,
  }));
  // 첫 표시보다 앞에 적은 코드도 파일 하나로 다룬다. 주석만 있으면 넘어간다.
  const lead = lines.slice(0, marks[0].at - 1).join("\n");
  if (withoutComments(lead).trim()) files.unshift({ name: C_ANSWER_FILE, text: lead, shown: C_ANSWER_FILE, line: 1 });
  return files;
}

const isCode = (file: CFile) => /\.[ch]$/.test(file.name);

/** C가 아닌 파일(scores.txt 등)은 프로그램이 읽을 수 있는 자료가 된다. */
export function cDataFiles(files: CFile[]): Record<string, string> {
  return Object.fromEntries(files.filter((file) => !isCode(file)).map((file) => [file.name, `${file.text.trimEnd()}\n`]));
}

/** 프로그램이 키보드 입력이나 실행 인자를 쓰는지. 쓸 때만 적는 칸을 보인다. */
export function cProgramNeeds(code: string): { input: boolean; args: boolean } {
  const text = withoutComments(code);
  return { input: /\b(?:scanf|getchar|getline)\s*\(|\bstdin\b/.test(text), args: /\bmain\s*\(\s*int\s+\w+\s*,/.test(text) };
}

/** 프로젝트의 칸 하나가 파일 하나다. */
export const cProjectFiles = (cells: { name?: string; code: string }[]): CFile[] =>
  cells.map(({ name = C_ANSWER_FILE, code }) => ({ name, text: code, shown: name, line: 1 }));

/** 프로젝트의 자동 테스트를 실습과 같은 모양의 채점 코드로 바꾼다. 테스트는 프로젝트의 헤더와 stdlib.h, string.h를 쓸 수 있다. */
export const cAutoTests = (files: CFile[], tests: { title: string; code: string }[]): string =>
  [
    "#include <stdlib.h>",
    "#include <string.h>",
    ...files.filter(({ name }) => name.endsWith(".h")).map(({ name }) => `#include "${name}"`),
    ...tests.map(({ title, code }) => `TEST(${JSON.stringify(title)}) {\n${code.trim()}\n}`),
  ].join("\n");

/** clang 명령 하나: 넘길 파일, 인자(첫 항목은 프로그램 이름), 만들어지는 파일 */
interface CStep {
  files: Record<string, string>;
  args: string[];
  output?: string;
}

export interface CBuild extends CStep {
  /** 함께 연결할 실행 지원 코드. 내용이 늘 같아 워커가 한 번만 컴파일해 둔다. */
  support?: CStep;
  /** 학습자가 쓴 파일이 오류 위치에 나타나는 이름 */
  sources: string[];
}

export const C_SUPPORT: CStep = {
  files: { [RUNTIME_FILE]: C_RUNTIME },
  args: ["clang", "-c", RUNTIME_FILE, "-o", RUNTIME_OBJECT, "-std=gnu17", CLOCK, "-O1", "-fno-builtin"],
  output: RUNTIME_OBJECT,
};

/**
 * 오류의 줄 번호를 편집기와 맞춘다. clang은 실제 줄과 #line이 정한 줄이 다르면 "본문이 빈 반복문" 경고를 내지 않으므로,
 * 앞을 빈 줄로 채워 둘을 같게 둔다. #line은 파일 이름이 다를 때만 쓴다(한 칸에 여러 파일을 적으면 첫 줄은 언제나 파일 표시다).
 */
const located = (file: CFile) => `${file.name === file.shown ? "" : `#line 2 "${file.shown}"`}${"\n".repeat(file.line - 1)}${file.text}\n`;

function build(files: CFile[], tests?: string): CBuild {
  const code = files.filter(isCode);
  const contents = Object.fromEntries(code.map((file) => [file.name, located(file)]));
  const units = code.map((file) => file.name).filter((name) => name.endsWith(".c"));
  if (tests !== undefined) {
    const graded = `#line 1 "aegis_test.h"\n${C_TEST_HEADER.trim()}\n#line 1 "${TESTS_FILE}"\n${tests}\n`;
    if (code.length === 1) {
      // 파일이 하나면 그 뒤에 붙인다. 채점 코드가 학습자의 자료형과 static 함수도 쓸 수 있다.
      contents[units[0]] += graded;
    } else {
      contents[TESTS_FILE] = graded;
      units.push(TESTS_FILE);
    }
  }
  return {
    files: contents,
    args: ["clang", ...units, RUNTIME_OBJECT, "-o", PROGRAM_FILE, ...CODE_ARGS, ...LINK_ARGS],
    output: PROGRAM_FILE,
    support: C_SUPPORT,
    sources: [...new Set(code.map((file) => file.shown))],
  };
}

/** 학습자의 프로그램(main부터 시작) */
export const buildCRun = (files: CFile[]): CBuild => build(files);

/** 학습자의 코드와 채점 코드 */
export const buildCGrade = (files: CFile[], tests: string): CBuild => build(files, tests);

/** 학습자 코드만 따로 검사한다. 채점용 컴파일이 실패했을 때 원인이 학습자 코드인지 가린다. */
export function buildCSyntaxCheck(files: CFile[]): CBuild {
  const { files: contents, sources } = build(files);
  return { files: contents, sources, args: ["clang", ...Object.keys(contents).filter((name) => name.endsWith(".c")), "-fsyntax-only", ...CODE_ARGS] };
}

/** 채점 코드에 적힌 항목 이름. 컴파일하지 않고도 항목 수와 이름을 알 수 있게 TEST("이름")을 줄 머리에 쓴다. */
export function cTestNames(tests: string): string[] {
  return [...tests.matchAll(/^TEST\("((?:[^"\\]|\\.)*)"\)/gm)].map((m) => m[1].replace(/\\(["\\])/g, "$1"));
}
