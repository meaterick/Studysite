import { StreamLanguage, indentService, type StringStream } from "@codemirror/language";
import { C_DIRECTIVE, C_KEYWORDS, C_TYPE_NAMES } from "@/lib/highlight";

// C 편집기의 문법 강조와 자동 들여쓰기. 색은 정적 코드 블록(lib/highlight.ts)과 맞춘다.

interface CState {
  inComment: boolean;
}

function readComment(stream: StringStream, state: CState) {
  if (stream.skipTo("*/")) {
    stream.pos += 2;
    state.inComment = false;
  } else {
    stream.skipToEnd();
  }
  return "comment";
}

const highlighting = StreamLanguage.define<CState>({
  name: "c",
  startState: () => ({ inComment: false }),
  token(stream, state) {
    if (state.inComment) return readComment(stream, state);
    if (stream.eatSpace()) return null;
    if (stream.match("//")) {
      stream.skipToEnd();
      return "comment";
    }
    if (stream.match("/*")) {
      state.inComment = true;
      return readComment(stream, state);
    }
    if (stream.match(C_DIRECTIVE)) return "variableName.standard";
    if (stream.match(/^"(?:\\.|[^"\\])*"?|^'(?:\\.|[^'\\])*'?/)) return "string";
    if (stream.match(/^0[xX][0-9A-Fa-f]+[uUlL]*|^0[bB][01]+[uUlL]*|^\d+(?:\.\d*)?(?:[eE][+-]?\d+)?[uUlLfF]*/)) return "number";
    const word = stream.match(/^[A-Za-z_]\w*/);
    if (word) {
      const name = (word as RegExpMatchArray)[0];
      if (C_KEYWORDS.has(name)) return "keyword";
      if (C_TYPE_NAMES.has(name)) return "variableName.standard";
      return stream.match(/^\s*\(/, false) ? "variableName.function" : null;
    }
    stream.next();
    return null;
  },
  languageData: {
    commentTokens: { line: "//", block: { open: "/*", close: "*/" } },
    closeBrackets: { brackets: ["(", "[", "{", "'", '"'] },
    indentOnInput: /^\s*\}$/,
  },
});

const OPENS = /[{([]\s*$|^\s*(?:case\b.*|default\s*):\s*$/;

/** 바로 앞줄의 들여쓰기를 따르고, 괄호를 연 줄 다음은 한 단계 들이고, 닫는 괄호로 시작하는 줄은 한 단계 내어 쓴다. */
const indentation = indentService.of((cx, pos) => {
  const before = cx.state.doc.sliceString(0, pos).split("\n");
  while (before.length > 0 && before[before.length - 1].trim() === "") before.pop();
  const previous = before.pop();
  if (previous === undefined) return 0;
  const code = previous.replace(/\/\/.*$/, "");
  const base = previous.length - previous.trimStart().length;
  const opens = OPENS.test(code) ? cx.unit : 0;
  const closes = /^\s*[})\]]/.test(cx.textAfterPos(pos)) ? cx.unit : 0;
  return Math.max(0, base + opens - closes);
});

export const cSupport = [highlighting, indentation];
