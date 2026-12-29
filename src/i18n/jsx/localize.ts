import { isValidElement, type ReactNode } from "react";
import { hasHangul, type Translate } from "../translate";

// JSX에 적은 한국어를 번역한다. 문구를 뽑는 스크립트(scripts/i18n/messages.mjs)가 소스 코드에서 같은 규칙으로 키를 만든다.
//   <p>모듈 {n}개</p>                          → "모듈 {0}개"
//   <p>로그인하면 <a>방침</a>에 동의합니다</p>  → "로그인하면 <0/>에 동의합니다"와 "방침"

export type Props = Record<string, unknown> & { children?: ReactNode };

/** 화면 낭독기나 풍선 도움말이 읽는 속성 */
const TEXT_PROPS = ["aria-label", "alt", "placeholder", "aria-valuetext"];
/** HTML 태그와 SVG 태그에만 글로 쓰이는 속성. 컴포넌트에 준 값은 그 컴포넌트가 그릴 때 번역한다. */
const TAG_PROPS = ["title", "label"];

const isText = (x: unknown): x is string | number => typeof x === "string" || typeof x === "number";
const korean = (x: unknown) => typeof x === "string" && hasHangul(x);

/** 번역할 글이 있는가. translate="no"를 적은 태그의 글(프로그램의 출력, 이용자가 쓴 글)은 그대로 둔다. */
export function needsTranslation(type: unknown, props: Props, many: boolean): boolean {
  if (props.translate === "no") return false;
  const { children } = props;
  if (korean(children) || (many && (children as ReactNode[]).some(korean))) return true;
  if (TEXT_PROPS.some((name) => korean(props[name]))) return true;
  return typeof type === "string" && TAG_PROPS.some((name) => korean(props[name]));
}

/** 앞뒤 빈칸은 그대로 두고 번역한다. */
function translateText(text: string, tr: Translate): string {
  if (!hasHangul(text)) return text;
  const start = text.length - text.trimStart().length;
  const end = text.trimEnd().length;
  return text.slice(0, start) + tr(text.slice(start, end)) + text.slice(end);
}

/** 글이 든 태그만 문장의 일부로 본다. 아이콘이나 입력란은 문장 가운데에 있을 때만 센다. */
const isWordy = (x: ReactNode) => isValidElement<{ children?: ReactNode }>(x) && x.props.children !== undefined;

/** 글과 태그가 섞인 문장을 통째로 찾는다. 언어마다 태그의 자리가 다르기 때문이다. */
function translateSentence(children: ReactNode[], tr: Translate): ReactNode[] | undefined {
  let [from, to] = [0, children.length];
  const skip = (x: ReactNode) => !isText(x) && !isWordy(x);
  while (from < to && skip(children[from])) from++;
  while (to > from && skip(children[to - 1])) to--;
  const elements: ReactNode[] = [];
  let key = "";
  for (const child of children.slice(from, to)) {
    if (isText(child)) key += child;
    else if (isValidElement(child)) {
      key += `<${elements.length}/>`;
      elements.push(child);
    } else if (child !== null && child !== undefined && typeof child !== "boolean") return undefined;
  }
  if (elements.length === 0) return undefined;
  const found = tr(key.trim());
  if (found === key.trim()) return undefined;
  const lead = key.length - key.trimStart().length ? " " : "";
  const tail = key.length - key.trimEnd().length ? " " : "";
  const parts = `${lead}${found}${tail}`.split(/<(\d+)\/>/).map((part, i) => (i % 2 ? elements[Number(part)] : part));
  return [...children.slice(0, from), ...parts, ...children.slice(to)];
}

/** many: 태그 안에 글과 태그를 여럿 적은 것. 배열을 값으로 넘긴 것({목록.map(…)})은 이어 붙이지 않는다. */
function translateChildren(children: ReactNode, many: boolean, tr: Translate): ReactNode {
  if (typeof children === "string") return translateText(children, tr);
  if (!many || !Array.isArray(children)) return children;
  const sentence = translateSentence(children, tr);
  if (sentence) return sentence;
  // 이웃한 글과 값은 이어서 한 문구로 찾는다. 태그의 자리가 밀리면 입력하던 칸이 새로 그려지므로 빈자리는 null로 채운다.
  const out: ReactNode[] = [...children];
  for (let i = 0; i < out.length; i++) {
    if (!isText(out[i])) continue;
    let end = i + 1;
    while (end < out.length && isText(out[end])) end++;
    const run = out.slice(i, end).join("");
    if (hasHangul(run)) {
      out[i] = translateText(run, tr);
      out.fill(null, i + 1, end);
    }
    i = end;
  }
  return out;
}

// ─── SVG 글자의 폭 ────────────────────────────────────────────────────────

/** 글자가 차지하는 폭의 어림값(글자 크기 1 기준) */
function widthOf(text: string): number {
  let width = 0;
  for (const ch of text) width += /[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch) ? 0.92 : /[A-Z0-9mw%]/.test(ch) ? 0.62 : /[ .,:;'|ilj()]/.test(ch) ? 0.3 : 0.52;
  return width;
}

/** 번역한 글이 한국어보다 이만큼 넓어질 때까지는 그대로 두고, 더 넓으면 글자를 줄인다. */
const ROOM = 1.15;
const SMALLEST = 0.7;

const plain = (children: ReactNode): string => (isText(children) ? String(children) : Array.isArray(children) ? children.filter(isText).join("") : "");

/** 그림의 글자는 자리가 정해져 있으므로, 번역이 길면 글자를 줄여 옆의 글이나 상자를 덮지 않게 한다. */
function fitText(before: ReactNode, after: ReactNode, size: number): number {
  const fit = (widthOf(plain(before)) * ROOM) / widthOf(plain(after));
  return fit < 1 ? Math.round(size * Math.max(SMALLEST, fit) * 10) / 10 : size;
}

export function localizeProps(type: unknown, props: Props, many: boolean, tr: Translate): Props {
  const next: Props = { ...props };
  for (const name of typeof type === "string" ? [...TEXT_PROPS, ...TAG_PROPS] : TEXT_PROPS) if (korean(next[name])) next[name] = translateText(next[name] as string, tr);
  if (props.children !== undefined) next.children = translateChildren(props.children, many, tr);
  if ((type === "text" || type === "tspan") && Number(props.fontSize)) next.fontSize = fitText(props.children, next.children, Number(props.fontSize));
  return next;
}
