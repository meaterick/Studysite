// JavaScript 실습을 실행 환경에 넘길 때 주고받는 자료의 모양과, 채점 코드에서 통과 조건을 읽는 함수.
// 모든 실습 화면이 불러오므로 가볍게 둔다. 실행 코드(lib/jsHarness.ts)와 화면 쪽(lib/jsRunner.ts)이 함께 쓴다.
import type { CodeLang, PageParts } from "@/content/types";

export interface JsErrorInfo {
  /** 던진 값이 Error가 아니면 빈 문자열 */
  name: string;
  message: string;
  /** 학습자 코드의 줄 번호 */
  line?: number;
  /** 주어진 코드에서 난 오류 */
  given?: boolean;
  /** 채점 코드에서 난 오류면 그 줄 번호 */
  testLine?: number;
}

export interface JsScript {
  /** 화면에 보일 파일 이름 */
  name?: string;
  code: string;
  /** 학습자가 고치지 않는, 먼저 실행하는 코드 */
  given?: boolean;
}

/** 화면 하나를 이루는 코드 */
export interface PageSource {
  html?: string;
  css?: string;
  scripts?: JsScript[];
}

export const isWebLang = (lang?: CodeLang) => lang === "html" || lang === "css" || lang === "javascript";

/** 편집기 아래에 화면을 보여 주는 실습인가. 아니면 출력만 확인한다. */
export const showsPage = (lang: CodeLang, page?: PageParts) => lang === "html" || lang === "css" || (lang === "javascript" && !!page);

/** 학습자가 고치는 코드와 미리 완성해 둔 나머지를 한 화면으로 모은다. */
export function composePage(lang: CodeLang, code: string, given: PageParts = {}): PageSource {
  return {
    html: lang === "html" ? code : given.html,
    css: lang === "css" ? code : given.css,
    scripts: [...(given.js ? [{ code: given.js, given: true }] : []), ...(lang === "javascript" ? [{ code }] : [])],
  };
}

/** 웹 프로젝트의 칸을 순서대로 이어 한 화면으로 만든다. 이름은 오류가 난 파일을 알리는 데 쓴다. */
export function composeProject(cells: { lang?: CodeLang; name?: string; code: string }[]): PageSource {
  const joined = (lang: CodeLang) => cells.filter((c) => c.lang === lang).map((c) => c.code).join("\n");
  return { html: joined("html"), css: joined("css"), scripts: cells.filter((c) => c.lang === "javascript").map(({ name, code }) => ({ name, code })) };
}

/** 프로젝트의 자동 테스트를 실습과 같은 모양의 채점 코드로 바꾼다. */
export const pageAutoTests = (tests: { title: string; code: string }[]) =>
  tests.map((t) => `test(${JSON.stringify(t.title)}, async () => {\n${t.code.trim()}\n});`).join("\n");

/** 실행 환경에 보내는 일 한 건 */
export interface JsJob {
  mode: "run" | "grade";
  scripts: JsScript[];
  /** 화면 실습의 HTML과 CSS */
  html?: string;
  css?: string;
  /** prepareJsTests가 이름표를 붙인 채점 코드 */
  tests?: string;
  /** 이 번호의 항목만 채점한다(화면 실습은 항목마다 화면을 새로 연다). */
  only?: number;
  total?: number;
  /** 채점용 화면의 너비(px). 프레임이 이 크기가 된 뒤에 시작한다. */
  width?: number;
  /** 글로 확인하는 채점 항목이 읽는 학습자의 코드(HTML·CSS 실습). 생략하면 학습자의 JavaScript */
  source?: string;
  /** 새로 고침할 때 이어 쓸 저장소의 내용 */
  storage?: Record<string, string>;
}

export type JsMessage =
  | { type: "stream"; name: "stdout" | "stderr"; text: string }
  | { type: "syntax"; error: JsErrorInfo }
  | { type: "error"; error: JsErrorInfo }
  | { type: "started" }
  | { type: "main"; stdout: string; stopped: JsErrorInfo | null }
  | { type: "test-start"; index: number }
  | { type: "test"; index: number; ok: boolean; message?: string; error?: JsErrorInfo }
  | { type: "height"; value: number }
  | { type: "storage"; value: Record<string, string> }
  | { type: "resize"; width: number; plain?: boolean }
  | { type: "done" };

/** 채점 코드의 test("이름")을 순서대로 읽는다. 채점하기 전에 통과 조건으로 보여 준다. */
export function jsTestNames(tests: string): string[] {
  return [...tests.matchAll(/^test\((["'])((?:\\.|(?!\1).)*)\1/gm)].map((m) => m[2].replace(/\\(["'\\])/g, "$1"));
}
