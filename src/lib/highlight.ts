// 이 사이트 실습 코드(Python, C, 웹 언어, bash, Verilog, RISC-V 어셈블리)만 예쁘게 칠하면 되는
// 아주 작은 구문 강조기입니다. shiki 같은 완전한 라이브러리를 쓰는 대신
// markdown.ts와 같은 방식으로 필요한 만큼만 손으로 짰습니다 — 배포 서버가
// RAM 1GB짜리 OCI 인스턴스라 무거운 문법 데이터베이스를 올리지 않기 위함.

export type TokenKind =
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "call"
  | "decorator"
  | "builtin"
  | "plain";

export interface Token {
  kind: TokenKind;
  text: string;
}

export const C_KEYWORDS = new Set(
  "auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool true false NULL".split(" ")
);
export const C_TYPE_NAMES = new Set("uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t int64_t size_t bool uintptr_t".split(" "));

const KEYWORDS: Record<string, Set<string>> = {
  python: new Set(
    "def return import from as if elif else for while in is not and or class try except finally with lambda True False None break continue pass yield raise global nonlocal assert del async await".split(" ")
  ),
  bash: new Set("if then else fi for do done while in echo export cd source function return exit set".split(" ")),
  javascript: new Set(
    "const let var function return if else for while do in of import from export default class extends super static get set new this async await true false null undefined typeof instanceof delete void try catch finally throw break continue switch case yield".split(" ")
  ),
  c: C_KEYWORDS,
  verilog: new Set(
    "module endmodule input output inout wire reg logic integer parameter localparam assign always initial begin end if else case endcase default for posedge negedge or".split(" ")
  ),
  // RISC-V(RV32I와 M 확장)의 명령어와 자주 쓰는 의사 명령어
  asm: new Set(
    "add sub and or xor sll srl sra slt sltu addi andi ori xori slli srli srai slti sltiu lw lh lhu lb lbu sw sh sb beq bne blt bge bltu bgeu jal jalr lui auipc ecall fence mul mulh mulhu mulhsu div divu rem remu nop li la mv not neg j jr ret call bgt ble beqz bnez bltz bgez seqz snez mret amoadd lr sc vsetvli vle32 vse32 vadd vmsgt".split(" ")
  ),
};
KEYWORDS.py = KEYWORDS.python;
// 브라우저(Pyodide)에 없는 패키지(torch·transformers 등)를 쓰는 코드는 실행
// 셀이 아니라 읽기용 블록으로 보여준다 — 강조는 Python과 똑같이 한다.
KEYWORDS["python-colab"] = KEYWORDS.python;
KEYWORDS.js = KEYWORDS.javascript;
KEYWORDS.ts = KEYWORDS.javascript;
KEYWORDS.typescript = KEYWORDS.javascript;
KEYWORDS.sh = KEYWORDS.bash;
KEYWORDS.shell = KEYWORDS.bash;
KEYWORDS.cpp = KEYWORDS.c;
KEYWORDS["c-run"] = KEYWORDS.c;

const BUILTINS = new Set([
  ..."self print len range np numpy pd torch nn F plt enumerate zip map filter sum max min abs int float str list dict tuple set super".split(" "),
  ...C_TYPE_NAMES,
]);

/** RISC-V 레지스터의 번호(x0~x31)와 쓰임에 따른 이름 */
const REGISTERS = new Set([
  ..."zero ra sp gp tp fp pc".split(" "),
  ...[["x", 32], ["t", 7], ["s", 12], ["a", 8], ["v", 32]].flatMap(([name, count]) => Array.from({ length: Number(count) }, (_, i) => `${name}${i}`)),
]);

/** C 전처리기 줄(#include, #define). 줄 끝의 주석은 빼고 읽는다. */
export const C_DIRECTIVE = /^#(?:(?!\/\/|\/\*).)*/;

const COMMENT_CHAR: Record<string, string> = {
  python: "#",
  py: "#",
  "python-colab": "#",
  bash: "#",
  sh: "#",
  shell: "#",
  asm: "#",
};

function lineCommentChar(lang: string): string | undefined {
  if (lang in COMMENT_CHAR) return COMMENT_CHAR[lang];
  if (["javascript", "js", "typescript", "ts", "c", "c-run", "cpp", "verilog"].includes(lang)) return "//";
  return undefined;
}

const TOKEN_RE = /(#.*$)|(\/\/.*$)|(\/\*[\s\S]*?\*\/)|('''[\s\S]*?'''|"""[\s\S]*?""")|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(@\w+)|(\b\d+'[bdho][\dA-Fa-f_xz]+\b|\b0[xX][0-9A-Fa-f_]+[uUlL]*\b|\b0[bB][01_]+[uUlL]*\b|\b\d+(?:\.\d+)?[uUlLfF]*\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)|(\s+)|(.)/g;

// 콘텐츠(code)는 빌드에 포함된 상수라 매 요청마다 다시 토큰화할 필요가 없다. 학습자가 쓴 글의 코드도 여기를 거치므로
// 보관하는 양에 한도를 두고, 넘치면 오래 쓰지 않은 것부터 버린다. 콘텐츠의 코드를 모두 합치면 62만 글자(12.5MB)다.
const MAX_CACHED_CHARS = 1_000_000;
const highlightCache = new Map<string, Token[][]>();
let cachedChars = 0;

/** 한 언어 전체 코드를 줄 단위 토큰 배열로 변환합니다. */
export function highlightCode(code: string, lang?: string): Token[][] {
  const cacheKey = `${lang ?? ""}\u0000${code}`;
  const cached = highlightCache.get(cacheKey);
  // Map은 넣은 순서를 지키므로, 쓴 것을 뒤로 옮기면 맨 앞이 가장 오래 쓰지 않은 것이 된다.
  if (cached) highlightCache.delete(cacheKey);
  else cachedChars += cacheKey.length;
  const result = cached ?? highlightCodeUncached(code, lang);
  highlightCache.set(cacheKey, result);
  for (const oldest of highlightCache.keys()) {
    if (cachedChars <= MAX_CACHED_CHARS) break;
    highlightCache.delete(oldest);
    cachedChars -= oldest.length;
  }
  return result;
}

// ─── 웹 언어 ──────────────────────────────────────────────────────────
// 템플릿 문자열과 주석처럼 여러 줄에 걸치는 토큰이 있어, 글 전체를 읽은 뒤 줄로 나눈다.

const SPACE_OR_COMMENT = String.raw`\s+|\/\*[\s\S]*?(?:\*\/|$)`;
const JS_TOKEN = new RegExp(String.raw`${SPACE_OR_COMMENT}|\/\/.*|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\d[\w.]*|[A-Za-z_$#][\w$]*|[^]`, "y");
const JS_REGEX = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\/[a-z]*/y;
const CSS_TOKEN = new RegExp(String.raw`${SPACE_OR_COMMENT}|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|@[\w-]+|#[\w-]+|\.[A-Za-z_][\w-]*|::?[a-z-]+|[+-]?(?:\d+\.?\d*|\.\d+)[a-z%]*|--[\w-]+|[A-Za-z][\w-]*|[^]`, "y");
const HTML_TOKEN = /<!--[\s\S]*?(?:-->|$)|<!doctype[^>]*>|<\/?[a-z][\w-]*|[^<]+|</iy;

function next(pattern: RegExp, code: string, at: number): string {
  pattern.lastIndex = at;
  return pattern.exec(code)?.[0] ?? "";
}

/** nested면 짝이 되는 }를 만난 자리에서 멈춘다(템플릿 문자열의 ${ } 안). 읽은 끝 위치를 돌려준다. */
function readJs(code: string, start: number, out: Token[], nested = false): number {
  let depth = 0;
  let before = "";
  let i = start;
  while (i < code.length) {
    if (code[i] === "`") {
      let from = i++;
      for (; i < code.length && code[i] !== "`"; i++) {
        if (code[i] === "\\") i++;
        else if (code.startsWith("${", i)) {
          out.push({ kind: "string", text: code.slice(from, i) }, { kind: "decorator", text: "${" });
          from = i = readJs(code, i + 2, out, true);
          if (code[i] === "}") {
            out.push({ kind: "decorator", text: "}" });
            from = i + 1;
          }
        }
      }
      out.push({ kind: "string", text: code.slice(from, ++i) });
      before = "a";
      continue;
    }
    // 값이 나올 자리의 /는 나눗셈이 아니라 정규식의 시작이다.
    const regex = code[i] === "/" && !/[/*]/.test(code[i + 1] ?? "") && (before === "" || /[(,=:[!&|?{};+\-*%<>~^]/.test(before)) ? next(JS_REGEX, code, i) : "";
    const text = regex || next(JS_TOKEN, code, i);
    if (nested && text === "}" && depth === 0) return i;
    i += text.length;
    if (/^\s/.test(text)) out.push({ kind: "plain", text });
    else if (/^\/[/*]/.test(text) && !regex) out.push({ kind: "comment", text });
    else {
      if (text === "{") depth++;
      if (text === "}") depth--;
      const word = /^[A-Za-z_$#]/.test(text);
      const kind: TokenKind =
        regex || /^["']/.test(text) ? "string"
        : /^\d/.test(text) ? "number"
        : !word ? "plain"
        : before !== "." && KEYWORDS.javascript.has(text) ? "keyword"
        : code[i] === "(" ? "call"
        : "plain";
      out.push({ kind, text });
      before = word || kind !== "plain" ? "a" : text;
    }
  }
  return i;
}

function readCss(code: string, out: Token[]) {
  let depth = 0;
  /** 선언의 콜론 뒤(값)인가 */
  let value = false;
  for (let i = 0; i < code.length; ) {
    const text = next(CSS_TOKEN, code, i);
    i += text.length;
    // 블록 안의 { 앞쪽은 선택자다(@media 안의 규칙, 중첩 규칙).
    const selector = !value && (depth === 0 || /^[^;}]*\{/.test(code.slice(i)));
    let kind: TokenKind = "plain";
    if (text === "{" || text === "}") {
      depth += text === "{" ? 1 : -1;
      value = false;
    } else if (text === ";") value = false;
    else if (/^\/\*/.test(text)) kind = "comment";
    else if (/^["']/.test(text)) kind = "string";
    else if (text[0] === "@") kind = "keyword";
    else if (selector) kind = /^\d/.test(text) ? "number" : /^(?:[.#:]?[A-Za-z]|::)/.test(text) ? "call" : "plain";
    else if (text === ":") value = true;
    else if (!value) kind = /^(?:--|[a-z])/.test(text) ? "builtin" : "plain";
    else if (/^(?:#[0-9a-f]|[+-]?[\d.])/i.test(text)) kind = "number";
    else if (code[i] === "(") kind = "call";
    if (!selector && !value && /^:[a-z-]+$/.test(text)) {
      // "color:red"처럼 띄어 쓰지 않은 값
      out.push({ kind: "plain", text });
      value = true;
      continue;
    }
    out.push({ kind, text });
  }
}

function readHtml(code: string, out: Token[]) {
  for (let i = 0; i < code.length; ) {
    const text = next(HTML_TOKEN, code, i);
    i += text.length;
    if (text.startsWith("<!")) {
      out.push({ kind: "comment", text });
      continue;
    }
    const tag = /^<\/?([a-z][\w-]*)$/i.exec(text)?.[1];
    if (!tag) {
      out.push({ kind: "plain", text });
      continue;
    }
    out.push({ kind: "plain", text: text.slice(0, -tag.length) }, { kind: "keyword", text: tag });
    while (i < code.length && code[i] !== ">") {
      const part = /\s+|=\s*"[^"]*"?|=\s*'[^']*'?|=\s*[^\s>"']+|[^\s=>]+|=/y;
      part.lastIndex = i;
      const piece = part.exec(code)?.[0] ?? code[i];
      i += piece.length;
      if (piece.length > 1 && piece[0] === "=") out.push({ kind: "plain", text: "=" }, { kind: "string", text: piece.slice(1) });
      else out.push({ kind: /^[\w@:-]/.test(piece) ? "call" : "plain", text: piece });
    }
    if (i < code.length) out.push({ kind: "plain", text: code[i++] });
    if (text[1] === "/" || !/^(?:script|style)$/i.test(tag)) continue;
    const close = code.toLowerCase().indexOf(`</${tag.toLowerCase()}`, i);
    const inner = code.slice(i, close < 0 ? undefined : close);
    if (/^script$/i.test(tag)) readJs(inner, 0, out);
    else readCss(inner, out);
    i += inner.length;
  }
}

const WEB: Record<string, (code: string, out: Token[]) => void> = {
  javascript: (code, out) => void readJs(code, 0, out),
  css: readCss,
  html: readHtml,
};
WEB.js = WEB["js-run"] = WEB.javascript;
WEB["html-run"] = WEB.html;

function splitLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]];
  for (const { kind, text } of tokens) {
    text.split("\n").forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece) lines.at(-1)!.push({ kind, text: piece });
    });
  }
  return lines;
}

function highlightCodeUncached(code: string, lang?: string): Token[][] {
  const language = (lang ?? "").toLowerCase();
  if (WEB[language]) {
    const tokens: Token[] = [];
    WEB[language](code, tokens);
    return splitLines(tokens);
  }
  const keywords = KEYWORDS[language];
  const builtins = language === "asm" ? REGISTERS : BUILTINS;
  const commentChar = lineCommentChar(language);

  return code.split("\n").map((line) => {
    if (!keywords && !commentChar) {
      return [{ kind: "plain", text: line }];
    }
    const tokens: Token[] = [];
    TOKEN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = TOKEN_RE.exec(line)) !== null) {
      const [
        ,
        hashComment,
        slashComment,
        blockComment,
        tripleString,
        string,
        decorator,
        number,
        call,
        word,
        space,
        other,
      ] = match;
      if (hashComment !== undefined) {
        if (commentChar === "#") tokens.push({ kind: "comment", text: hashComment });
        else if (keywords === C_KEYWORDS) {
          // #define 줄 끝의 주석은 주석으로 보이게 거기까지만 읽는다.
          const directive = hashComment.match(C_DIRECTIVE)![0];
          tokens.push({ kind: "decorator", text: directive });
          TOKEN_RE.lastIndex = match.index + directive.length;
        } else tokens.push({ kind: "plain", text: hashComment });
      } else if (slashComment !== undefined) {
        if (commentChar === "//") tokens.push({ kind: "comment", text: slashComment });
        else if (keywords === KEYWORDS.python) {
          // Python의 //는 정수 나눗셈이다. 뒤에 나오는 코드와 주석을 계속 읽는다.
          tokens.push({ kind: "plain", text: "//" });
          TOKEN_RE.lastIndex = match.index + 2;
        } else tokens.push({ kind: "plain", text: slashComment });
      } else if (blockComment !== undefined) {
        if (commentChar === "//") tokens.push({ kind: "comment", text: blockComment });
        else tokens.push({ kind: "plain", text: blockComment });
      } else if (tripleString !== undefined) {
        tokens.push({ kind: "string", text: tripleString });
      } else if (string !== undefined) {
        tokens.push({ kind: "string", text: string });
      } else if (decorator !== undefined) {
        tokens.push({ kind: "decorator", text: decorator });
      } else if (number !== undefined) {
        tokens.push({ kind: "number", text: number });
      } else if (call !== undefined) {
        tokens.push({ kind: "call", text: call });
      } else if (word !== undefined) {
        if (keywords?.has(word)) {
          // vadd.vv, amoadd.w처럼 점이 들어 있는 명령어는 끝까지 읽는다.
          const rest = language === "asm" ? (line.slice(TOKEN_RE.lastIndex).match(/^(?:\.\w+)+/)?.[0] ?? "") : "";
          TOKEN_RE.lastIndex += rest.length;
          tokens.push({ kind: "keyword", text: word + rest });
        }
        else if (builtins.has(word)) tokens.push({ kind: "builtin", text: word });
        else tokens.push({ kind: "plain", text: word });
      } else if (space !== undefined) {
        tokens.push({ kind: "plain", text: space });
      } else if (other !== undefined) {
        tokens.push({ kind: "plain", text: other });
      }
    }
    return tokens;
  });
}
