// 정답 코드가 그대로 적힌 힌트를 두 단계로 나눈다. 먼저 코드의 뼈대만 보여 주어 스스로 채워 보게 하고,
// 그래도 막히면 코드까지 연다. React·Node 의존성이 없어 화면과 검사 스크립트가 함께 쓴다.
import type { CodeLang } from "@/content/types";

/** 이보다 짧은 코드(변수 이름, 함수 이름, 짧은 식)는 가려도 생각할 거리가 되지 않는다. */
const MIN_LENGTH = 12;

const squeeze = (text: string) => text.replace(/\s+/g, "");
const CLOSER: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
/** C의 형 변환 (uint8_t)는 가리지 않는다. */
const CAST = /^(?:const |volatile |unsigned |signed )*(?:u?int\d+_t|u?intptr_t|int|char|short|long|unsigned|size_t|float|double|void|struct \w+)\s*\**$/;

/** 가장 바깥 괄호 안을 …로 바꾼다. 비어 있는 괄호는 그대로 둔다. */
function foldBrackets(code: string): string {
  let out = "";
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '"' || ch === "'") {
      let end = i + 1;
      while (end < code.length && code[end] !== ch) end += code[end] === "\\" ? 2 : 1;
      out += code.slice(i, end + 1);
      i = end;
      continue;
    }
    if (!(ch in CLOSER)) {
      out += ch;
      continue;
    }
    let depth = 0;
    let end = i;
    for (; end < code.length; end++) {
      if (code[end] in CLOSER) depth++;
      else if (Object.values(CLOSER).includes(code[end]) && --depth === 0) break;
    }
    const inner = code.slice(i + 1, end);
    out += `${ch}${inner === "" || (ch === "(" && CAST.test(inner)) ? inner : "…"}${CLOSER[ch]}`;
    i = end;
  }
  return out;
}

/** 식의 뼈대: 어떤 함수를 어떤 연산으로 잇는지만 남긴다. 남길 구조가 없으면 통째로 가린다. */
function outlineExpression(code: string): string {
  const arrow = code.match(/^((?:async )?(?:\([^()]*\)|[\w$]+) =>)\s*([\s\S]+)$/);
  if (arrow) return `${arrow[1]} ${arrow[2].startsWith("{") ? "{…}" : "…"}`;
  const folded = foldBrackets(code);
  return folded === code || squeeze(folded).replace(/[…()[\]{}]/g, "") === "" ? "…" : folded;
}

function outlineStatement(code: string): string {
  const block = code.match(/^(if|elif|while|for|with|return|yield|raise|def|class|lambda)\b\s*(.*)$/);
  if (block) {
    const [, word, rest] = block;
    if (word === "def" || word === "class") return code;
    if (word === "return" || word === "yield" || word === "raise") return rest ? `${word} ${outlineExpression(rest)}` : word;
    const loop = word === "for" ? rest.match(/^(.+?) in (.+)$/) : null;
    const [head, tail] = splitColon(loop ? loop[2] : rest);
    const body = tail === null ? "" : tail.trim() ? `: ${outlineCode(tail.trim())}` : ":";
    if (loop) return `for ${loop[1]} in ${outlineExpression(head)}${body}`;
    const condition = foldBrackets(head);
    return `${word} ${condition === head ? "…" : condition}${body}`;
  }
  if (/^(continue|break|pass)$/.test(code)) return code;
  const assign = code.match(/^((?:[^=!<>]|->)*?[^=!<>+\-*/%&|^\s])\s*(<<|>>|\/\/|\*\*|[+\-*/%&|^])?=(?!=)\s*(.+)$/);
  if (assign && balanced(assign[1])) return `${assign[1]} ${assign[2] ?? ""}= ${outlineExpression(assign[3])}`;
  return outlineExpression(code);
}

const count = (text: string, chars: string) => [...text].filter((ch) => chars.includes(ch)).length;
const balanced = (text: string) => count(text, "([{") === count(text, ")]}");

/** 괄호 밖에서 처음 나오는 글자의 위치. 없으면 -1 */
function findOutside(text: string, chars: string): number {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] in CLOSER) depth++;
    else if (Object.values(CLOSER).includes(text[i])) depth--;
    else if (depth === 0 && chars.includes(text[i])) return i;
  }
  return -1;
}

function splitColon(text: string): [string, string | null] {
  const at = findOutside(text, ":");
  return at < 0 ? [text, null] : [text.slice(0, at), text.slice(at + 1)];
}

/** 세미콜론이나 줄바꿈으로 이어진 문장마다 뼈대를 만든다. */
function outlineCode(code: string): string {
  const end = findOutside(code, ";\n");
  const [head, tail] = end < 0 ? [code, ""] : [code.slice(0, end), code[end] + outlineCode(code.slice(end + 1))];
  return (head.trim() && head.match(/^\s*/)![0] + outlineStatement(head.trim())) + tail;
}

/** 태그와 속성의 이름만 남긴다. */
const outlineHtml = (code: string) => code.replace(/="[^"]*"/g, '="…"').replace(/>\s*[^<>\s][^<>]*</g, ">…<");
/** 선택자와 속성의 이름만 남긴다. */
const outlineCss = (code: string) => code.replace(/([\w-]+\s*:\s*)[^;{}]+(?=[;}]|$)/g, "$1…");

/**
 * 힌트에서 모범 답안과 똑같은 코드를 뼈대로 바꾼 글. 가릴 것이 없으면 null
 * (문법 예시, 시작 코드에 이미 있는 코드, 짧은 이름은 가리지 않는다).
 */
export function hintOutline(hint: string, solution: string, starter: string, lang?: CodeLang): string | null {
  const outlineOf = lang === "html" ? outlineHtml : lang === "css" ? outlineCss : outlineCode;
  const answer = squeeze(solution);
  const given = squeeze(starter);
  const outline = hint.replace(/(`+)([\s\S]+?)\1/g, (span, ticks: string, code: string) => {
    const key = squeeze(code);
    if (key.length < MIN_LENGTH || given.includes(key) || !answer.includes(key)) return span;
    return ticks + outlineOf(code) + ticks;
  });
  return outline === hint ? null : outline;
}
