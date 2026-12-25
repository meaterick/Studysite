// JavaScript 오류 문장과 HTML·CSS의 흔한 실수를 처음 배우는 사람이 읽을 수 있게 설명한다. 원문은 그대로 함께 보여 준다.
// 오류 문장은 브라우저마다 다르므로 크롬, 파이어폭스, 사파리의 표현을 함께 적는다. React·Node 의존성이 없다.
import { parser as htmlParser } from "@lezer/html";
import type { JsErrorInfo } from "./jsJob";

type Explain = (m: RegExpMatchArray) => string;

const missingName = (m: RegExpMatchArray) => `선언하지 않은 이름입니다: ${m[1]}. 철자가 맞는지, 이 줄보다 먼저 선언했는지 확인하십시오.`;
const emptyValue = (kind: string, property?: string) =>
  `${kind}에서 ${property ? `${property} 속성을 ` : "속성을 "}읽거나 바꾸려 했습니다. 점(.) 앞의 값이 비어 있지 않은지, 함수라면 return이 있는지, 요소라면 선택자가 맞는지 확인하십시오.`;

/** "오류 종류: 메시지"를 앞에서부터 맞춰 보고 처음 맞는 설명을 쓴다. */
const RULES: [RegExp, Explain][] = [
  // JSON (실행 중에 나는 SyntaxError)
  [/^SyntaxError: .*(?:in JSON|JSON input|valid JSON|JSON\.parse|JSON Parse error)/, () => "올바른 JSON이 아닌 문자열을 JSON으로 읽으려고 했습니다. JSON은 이름과 문자열을 큰따옴표로 감싸고, 마지막 값 뒤에 쉼표를 두지 않습니다."],
  // 문법 오류
  [/^SyntaxError: (?:Unexpected end of input|expected expression, got end of script|missing \} (?:after|in)|Unexpected end of script)/, () => "코드가 끝났는데 닫지 않은 괄호나 따옴표가 있습니다."],
  [/^SyntaxError: (?:missing \) after argument list|Expected '\)')/, () => "함수를 호출하는 괄호 안에 쉼표가 빠졌거나 닫는 괄호 )가 없습니다."],
  [/^SyntaxError: (?:missing \) |Expected '\(')/, () => "조건을 감싸는 괄호 ( )가 맞지 않습니다."],
  [/^SyntaxError: (?:Invalid or unexpected token|.*literal not terminated|.*unescaped line break|Unexpected EOF|Unterminated)/, () => "닫지 않은 따옴표가 있거나 쓸 수 없는 문자가 있습니다."],
  [/^SyntaxError: (?:Identifier '(.+?)' has already been declared|redeclaration of \w+ (\S+)|Cannot declare .*?twice: '(.+?)')/, (m) => `같은 이름을 두 번 선언했습니다: ${m[1] ?? m[2] ?? m[3]}. 값을 변경하려는 것이면 앞의 let이나 const를 지우십시오.`],
  [/^SyntaxError: (?:Missing initializer in const|missing = in const|const declared variable)/, () => "const로 변수를 선언할 때는 값을 함께 지정해야 합니다."],
  [/^SyntaxError: (?:Invalid left-hand side in assignment|invalid assignment left-hand side|Left side of assignment)/, () => "= 왼쪽에는 값을 저장할 변수의 이름을 씁니다. 같은지 비교하려면 ===를 씁니다."],
  [/^SyntaxError: await is only valid/, () => "await는 async 함수 안에서만 쓸 수 있습니다. 바깥 함수 앞에 async를 붙이십시오."],
  [/^SyntaxError: (?:Cannot use import statement|Unexpected token 'export'|import declarations|export declarations)/, () => "이 실행 환경은 파일 하나로 실행하므로 import와 export를 쓰지 않습니다."],
  [/^SyntaxError: (?:Function statements require a function name|function statement requires a name)/, () => "function 뒤에 함수 이름이 필요합니다."],
  [/^SyntaxError: (?:Unexpected (?:strict mode )?reserved word|.*is a reserved identifier|.*reserved word)/, () => "JavaScript의 문법에 쓰이는 단어이므로 이름으로 쓸 수 없습니다."],
  [/^SyntaxError: Invalid regular expression/, () => "정규식의 괄호나 기호가 맞지 않습니다."],
  [/^SyntaxError: (?:Unexpected (?:token|identifier|string|number|template)|unexpected token|missing |expected )/, () => "이 줄이나 바로 앞줄에 빠지거나 남는 괄호, 쉼표, 따옴표가 없는지 확인하십시오."],
  // 이름
  [/^ReferenceError: (.+?) is not defined/, missingName],
  [/^ReferenceError: Can't find variable: (.+)/, missingName],
  [/^ReferenceError: (?:Cannot access '(.+?)' before initialization|can't access lexical declaration '(.+?)' before|Cannot access uninitialized variable)/, (m) => `let이나 const로 선언하기 전에 그 이름을 사용했습니다${m[1] ?? m[2] ? `: ${m[1] ?? m[2]}` : ""}. 선언하는 줄을 앞으로 옮기십시오.`],
  // 빈 값
  [/^TypeError: Cannot (?:read|set) propert(?:ies|y) of (undefined|null)(?: \((?:reading|setting) '(.+?)'\))?/, (m) => emptyValue(m[1], m[2])],
  [/^TypeError: can't access property "(.+?)", .* is (undefined|null)/, (m) => emptyValue(m[2], m[1])],
  [/^TypeError: (undefined|null) is not an object/, (m) => emptyValue(m[1])],
  [/^TypeError: (?:Cannot destructure|.*cannot be destructured|Cannot convert undefined or null to object|can't convert (?:undefined|null) to object)/, () => "비어 있는 값(undefined나 null)에서 속성을 읽으려고 했습니다. 전달한 값이 있는지 확인하십시오."],
  // 자료형
  [/^TypeError: (?:.*[.\s])?addEventListener is not a function/, () => "요소가 아닌 값에 이벤트 리스너를 등록했습니다. querySelectorAll의 결과라면 요소마다 등록해야 합니다."],
  [/^TypeError: (.+?) is not a function/, (m) => `함수가 아닌 값 뒤에 괄호 ( )를 붙였습니다: ${m[1]}. 철자와 자료형을 확인하십시오.`],
  [/^TypeError: (?:Assignment to constant variable|invalid assignment to const|Attempted to assign to readonly)/, () => "const로 선언한 변수에는 다른 값을 대입할 수 없습니다. 변경해야 하는 값이면 let으로 선언하십시오."],
  [/^TypeError: (.+?) is not (?:iterable|async iterable)/, (m) => `원소를 하나씩 읽을 수 없는 값입니다: ${m[1]}. 배열이 있어야 하는 위치인지 확인하십시오.`],
  [/^TypeError: Result of the Symbol\.iterator method is not an object|^TypeError: \[Symbol\.iterator\]\(\) returned a non-object value/, () => "[Symbol.iterator]가 반복자를 반환하지 않았습니다. next 메서드가 있는 객체를 반환해야 합니다."],
  [/^TypeError: (?:Iterator result .*is not an object|iterator\.next\(\) returned a non-object value)/, () => "next가 객체를 반환하지 않았습니다. { value: 값, done: false }나 { value: undefined, done: true } 형식으로 반환해야 합니다."],
  [/^TypeError: Cannot assign to read only property .* of string /, () => "문자열의 문자 하나만 변경할 수는 없습니다. slice와 +로 새 문자열을 만드십시오."],
  [/^TypeError: (?:Cannot assign to read only property|Cannot add property|Cannot delete property|.*read-only|.*not extensible)/, () => "Object.freeze로 변경하지 못하게 한 객체를 변경하려고 했습니다. 변경한 내용으로 새 객체를 만드십시오."],
  [/^TypeError: Reduce of empty array|^TypeError: reduce of empty array/, () => "빈 배열에 reduce를 사용하면서 초깃값을 지정하지 않았습니다. 두 번째 인자로 초깃값을 전달하십시오."],
  [/^TypeError: (?:Converting circular structure|cyclic object value|JSON\.stringify cannot serialize)/, () => "자기 자신을 속성으로 가진 객체는 JSON으로 변환할 수 없습니다."],
  [/^TypeError: Class constructor/, () => "클래스로 객체를 만들 때는 앞에 new를 붙입니다."],
  [/^ReferenceError: (?:Must call super|must call super)/, () => "extends로 상속받은 클래스의 constructor에서는 this를 사용하기 전에 super()를 호출해야 합니다."],
  [/^TypeError: Request with GET\/HEAD/, () => "GET 요청에는 본문을 포함할 수 없습니다. method를 확인하십시오."],
  [/^TypeError: (?:Failed to fetch|NetworkError|Load failed)/, () => "서버에 연결하지 못했습니다."],
  // DOM
  [/^TypeError: .*(?:parameter 1 is not of type 'Node'|does not implement interface Node|must be an instance of Node)/, () => "요소를 전달해야 하는 위치에 다른 값을 전달했습니다. 텍스트를 추가하려면 append나 textContent를 사용하십시오."],
  [/^SyntaxError: .*(?:not a valid selector|did not match the expected pattern)/, () => "CSS 선택자의 형식이 맞지 않습니다. 클래스는 .이름, id는 #이름으로 씁니다."],
  // 범위와 시간
  [/^(?:RangeError: Maximum call stack|InternalError: too much recursion)/, () => "함수가 자기 자신을 끝없이 호출합니다. 종료 조건이 있는지 확인하십시오."],
  [/^RangeError: (?:Invalid|invalid) array length/, () => "배열의 길이로 쓸 수 없는 값이거나, 배열이 너무 길어졌습니다. 끝나지 않는 반복에서 항목을 추가하고 있지 않은지 확인하십시오."],
  [/^RangeError: (Map|Set) maximum size exceeded/, (m) => `${m[1]}에 저장할 수 있는 개수를 넘었습니다. 끝나지 않는 반복에서 항목을 추가하고 있지 않은지 확인하십시오.`],
  [/^(?:RangeError: Invalid string length|InternalError: allocation size overflow)/, () => "문자열이 너무 길어졌습니다. 끝나지 않는 반복에서 문자열을 연결하고 있지 않은지 확인하십시오."],
  [/^AbortError|^TimeoutError/, () => "요청이 끝나기 전에 취소되었습니다."],
];

/** "TypeError: …"처럼 오류 종류로 시작하는 문장의 설명. 아는 규칙이 없으면 빈 문자열 */
export function explainJsError(error: string): string {
  for (const [pattern, explain] of RULES) {
    const m = error.match(pattern);
    if (m) return explain(m);
  }
  return "";
}

const CLOSER: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const NAME_OF: Record<string, string> = { "(": "괄호", "[": "대괄호", "{": "중괄호", ")": "괄호", "]": "대괄호", "}": "중괄호" };

/** 문법 오류가 난 코드에서 짝이 맞지 않는 괄호를 찾는다. 문자열·주석·정규식 안의 괄호는 세지 않는다. */
export function findBracketProblem(code: string): { line: number; message: string } | null {
  const open: { ch: string; line: number }[] = [];
  /** 템플릿 문자열의 \${ } 안에 들어갔을 때, 닫는 중괄호를 만나면 템플릿으로 돌아간다. */
  const templates: number[] = [];
  let line = 1;
  let last = "";
  let i = 0;
  const skipTemplate = () => {
    for (; i < code.length; i++) {
      if (code[i] === "\n") line++;
      else if (code[i] === "\\") i++;
      else if (code[i] === "`") return i++;
      else if (code[i] === "$" && code[i + 1] === "{") {
        open.push({ ch: "{", line });
        templates.push(open.length);
        i += 2;
        return;
      }
    }
  };
  while (i < code.length) {
    const ch = code[i];
    if (ch === "\n") line++;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (code.startsWith("//", i)) {
      while (i < code.length && code[i] !== "\n") i++;
      continue;
    }
    if (code.startsWith("/*", i)) {
      const end = code.indexOf("*/", i + 2);
      if (end < 0) return { line, message: "주석을 닫는 */가 없습니다." };
      line += code.slice(i, end).split("\n").length - 1;
      i = end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const start = line;
      for (i++; i < code.length && code[i] !== ch && code[i] !== "\n"; i++) if (code[i] === "\\") i++;
      if (code[i] !== ch) return { line: start, message: `문자열을 닫는 따옴표 ${ch}가 없습니다.` };
      i++;
      last = "a";
      continue;
    }
    if (ch === "`") {
      const start = line;
      i++;
      skipTemplate();
      if (i >= code.length && code[code.length - 1] !== "`") return { line: start, message: "템플릿 문자열을 닫는 백틱(`)이 없습니다." };
      last = "a";
      continue;
    }
    if (ch === "/" && (last === "" || /[(,=:[!&|?{};+\-*%<>~^]/.test(last))) {
      let inClass = false;
      for (i++; i < code.length && code[i] !== "\n" && (inClass || code[i] !== "/"); i++) {
        if (code[i] === "\\") i++;
        else if (code[i] === "[") inClass = true;
        else if (code[i] === "]") inClass = false;
      }
      i++;
      last = "a";
      continue;
    }
    if (ch in CLOSER) open.push({ ch, line });
    else if (ch === ")" || ch === "]" || ch === "}") {
      const top = open.pop();
      if (!top) return { line, message: `닫는 ${NAME_OF[ch]} ${ch}의 짝이 되는 여는 ${NAME_OF[ch]}가 없습니다.` };
      if (CLOSER[top.ch] !== ch) {
        return { line: top.line, message: `이 줄에서 연 ${NAME_OF[top.ch]} ${top.ch}를 닫기 전에 ${line}번째 줄에서 ${ch}가 나옵니다. 닫는 ${NAME_OF[top.ch]} ${CLOSER[top.ch]}가 빠지지 않았는지 확인하십시오.` };
      }
      if (ch === "}" && templates.at(-1) === open.length + 1) {
        templates.pop();
        i++;
        skipTemplate();
        last = "a";
        continue;
      }
    }
    last = ch;
    i++;
  }
  const left = open[0];
  return left ? { line: left.line, message: `이 줄에서 연 ${NAME_OF[left.ch]} ${left.ch}를 닫지 않았습니다. 이 묶음 안에서 닫는 ${NAME_OF[left.ch]} ${CLOSER[left.ch]}가 빠진 곳을 찾으십시오.` } : null;
}

/** 줄 번호 앞에 붙일 파일 이름. 코드 칸이 하나면 적지 않는다. */
export type LocateLine = (line: number) => string;
const plainLine: LocateLine = (line) => `${line}번째 줄`;

/** 실행 중에 난 오류를 화면에 보일 글로 바꾼다. */
export function formatJsError(error: JsErrorInfo, locate: LocateLine = plainLine): string {
  const raw = error.name ? `${error.name}: ${error.message}` : error.message;
  const help = error.name ? explainJsError(raw) : "";
  const missing = error.testLine ? raw.match(/^ReferenceError: (?:(.+?) is not defined|Can't find variable: (.+))/) : null;
  if (missing) return `코드에서 이 이름을 찾지 못했습니다: ${missing[1] ?? missing[2]}. 시작 코드의 이름을 바꾸거나 지우지 않았는지 확인하십시오.`;
  const where = error.line ? `${locate(error.line)}: ` : error.given ? "주어진 코드에서 멈췄습니다: " : error.testLine ? "결과를 확인하다가 멈췄습니다: " : "";
  return help ? `${where}${help}\n${raw}` : `${where}${raw}`;
}

/** 실행하지 못한 까닭(문법 오류). 짝이 맞지 않는 괄호를 찾으면 그 줄을 먼저 알려 준다. */
export function formatJsSyntaxError(error: JsErrorInfo, code: string, locate: LocateLine = plainLine): string {
  const problem = findBracketProblem(code);
  if (!problem) return formatJsError(error, locate);
  return `${locate(problem.line)}: ${problem.message}\n${error.name}: ${error.message}`;
}

// ─── HTML과 CSS ───────────────────────────────────────────────────────
// 브라우저는 잘못 쓴 HTML과 CSS를 말없이 건너뛴다. 화면이 그대로인 까닭을 찾을 수 있게 흔한 실수만 짚어 준다.

const lineOf = (text: string, at: number) => text.slice(0, at).split("\n").length;

/** 짝이 맞지 않는 태그 */
export function htmlProblems(html: string): string[] {
  const found: string[] = [];
  htmlParser.parse(html).iterate({
    enter({ name, node, from, to }) {
      if (name === "MismatchedCloseTag") found.push(`${lineOf(html, from)}번째 줄: 짝이 되는 여는 태그가 없습니다: ${html.slice(from, to)}`);
      if (name !== "Element" || !node.firstChild || node.firstChild.name !== "OpenTag" || node.getChild("CloseTag")) return;
      const tag = node.firstChild.getChild("TagName");
      // li·p·td처럼 닫는 태그를 생략해도 되는 요소는 문법 오류가 아니지만, 처음 배울 때는 모두 닫는 편이 안전하다.
      if (tag) found.push(`${lineOf(html, from)}번째 줄: 닫는 태그가 없습니다: <${html.slice(tag.from, tag.to)}>`);
    },
  });
  return found.slice(0, 3);
}

/** 브라우저가 받아들이지 않는 선언과 짝이 맞지 않는 중괄호. supports는 브라우저의 CSS.supports다. */
export function cssProblems(css: string, supports: (property: string, value: string) => boolean): string[] {
  // 주석을 같은 길이의 빈칸으로 바꾸어 위치를 지킨다.
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
  const found: string[] = [];
  const add = (at: number, message: string) => void found.push(`${lineOf(css, at)}번째 줄: ${message}`);
  const checkDeclaration = (from: number, to: number) => {
    const raw = text.slice(from, to);
    const at = from + raw.search(/\S/);
    const declaration = raw.trim();
    if (!declaration || declaration.startsWith("@")) return;
    const colon = declaration.indexOf(":");
    const property = declaration.slice(0, colon < 0 ? undefined : colon).trim();
    const value = colon < 0 ? "" : declaration.slice(colon + 1).replace(/!important\s*$/, "").trim();
    if (colon < 0) add(at, `속성 이름 뒤에 콜론(:)과 값이 필요합니다: ${declaration.split("\n")[0]}`);
    else if (/\n\s*[a-z-]+\s*:/.test(value)) add(at, "이 줄 끝에 세미콜론(;)이 없습니다.");
    else if (!value) add(at, `값이 없습니다: ${property}`);
    else if (!property.startsWith("--") && !supports(property, value)) add(at, supports(property, "inherit") ? `${property}에 쓸 수 없는 값입니다: ${value}` : `브라우저가 모르는 속성입니다: ${property}`);
  };
  const open: number[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const end = text.indexOf(ch, i + 1);
      if (end < 0) break;
      i = end;
    } else if (ch === "{") {
      open.push(i);
      start = i + 1;
    } else if (ch === "}" || ch === ";") {
      if (open.length > 0) checkDeclaration(start, i);
      else if (ch === "}") add(i, "닫는 중괄호 }의 짝이 되는 여는 중괄호가 없습니다.");
      if (ch === "}") open.pop();
      start = i + 1;
    }
  }
  if (open.length > 0) add(open[0], "이 줄에서 연 중괄호 {를 닫지 않았습니다.");
  return found.slice(0, 3);
}
