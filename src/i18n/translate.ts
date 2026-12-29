import type { Lang } from "./config";

// 화면 문구 번역. 한국어 문구가 그대로 키다: tr("모듈 {0}개", 3). 번역이 없으면 한국어를 보인다.
// JSX에 적은 글은 src/i18n/jsx가 저절로 번역하므로, 화면 코드에서 이 함수를 직접 부를 일은 드물다.

/** 한국어 문구 → 번역한 문구. 값이 들어갈 자리는 {0}, {1}, 글 가운데의 태그가 들어갈 자리는 <0/>, <1/>로 적는다. */
export type Messages = Record<string, string>;

export interface Translate {
  (text: string, ...values: (string | number)[]): string;
  lang: Lang;
  /** 문구 묶음(앞에 있는 것부터 찾는다) */
  layers: Messages[];
}

const HANGUL = /[가-힣]/;
const hangulCount = (text: string) => text.match(/[가-힣]/g)?.length ?? 0;
export const hasHangul = (text: string) => HANGUL.test(text);

const fill = (text: string, values: (string | number)[]) => text.replace(/\{(\d+)\}/g, (whole, n: string) => String(values[Number(n)] ?? whole));

interface Pattern {
  regex: RegExp;
  /** 앞의 자리에 되도록 긴 글이 들어가는 식. regex로 찾은 값이 번역되지 않을 때 쓴다. */
  greedy: RegExp;
  text: string;
  order: number[];
  /** 고정된 글자가 거의 없어("{0}개") 아무 글에나 맞을 수 있는 문구 */
  loose: boolean;
}

const HOLE = /\{\d+\}/g;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fixedLength = (key: string) => key.replace(HOLE, "").length;

/** 값이 이미 들어간 글("모듈 3개")에서 어느 문구인지 찾는 식. 고정된 글자가 많은 문구부터 맞춰 본다. */
function compile(messages: Messages): Pattern[] {
  return Object.keys(messages)
    .filter((key) => /\{\d+\}/.test(key) && HANGUL.test(key))
    .sort((a, b) => fixedLength(b) - fixedLength(a))
    .map((key) => ({
      regex: new RegExp(`^${key.split(/\{\d+\}/).map(escape).join("([\\s\\S]*?)")}$`),
      greedy: new RegExp(`^${key.split(/\{\d+\}/).map(escape).join("([\\s\\S]*)")}$`),
      text: messages[key],
      order: [...key.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1])),
      loose: fixedLength(key) < 5,
    }));
}

const compiled = new WeakMap<Messages, Pattern[]>();
function patternsOf(messages: Messages): Pattern[] {
  let patterns = compiled.get(messages);
  if (!patterns) compiled.set(messages, (patterns = compile(messages)));
  return patterns;
}

/** 이보다 긴 글은 화면 문구가 아니라 번역하지 않은 학습 자료이므로 식으로 찾지 않는다. */
const LONGEST = 600;
const REMEMBER = 4000;

/** lookup: 문구 묶음에 없는 글(레슨 제목처럼 학습 자료에서 온 글)을 찾는 곳 */
export function makeTranslate(lang: Lang, layers: Messages[], lookup?: (text: string) => string | undefined): Translate {
  const memory = new Map<string, string>();

  const exact = (text: string): string | undefined => {
    for (const layer of layers) if (Object.hasOwn(layer, text)) return layer[text];
    return lookup?.(text);
  };

  const match = (text: string): string | undefined => {
    if (text.length > LONGEST) return undefined;
    let partly: string | undefined;
    for (const layer of layers) {
      for (const p of patternsOf(layer)) {
        for (const regex of p.order.length > 1 ? [p.regex, p.greedy] : [p.regex]) {
          const found = regex.exec(text);
          if (!found) break;
          const values: string[] = [];
          p.order.forEach((n, i) => (values[n] = tr(found[i + 1])));
          const result = fill(p.text, values);
          // 값까지 모두 번역되는 문구를 먼저 고른다("{0}개"가 "모듈 3개"를 가로채지 않게 한다).
          if (!values.some((v) => v !== undefined && HANGUL.test(v))) return result;
          if (!p.loose) partly ??= result;
        }
      }
    }
    return partly;
  };

  /** 문구의 앞이나 뒤에 한글이 없는 글이 붙은 것("✗ 곱할 수 없다", "교대로 0과 1 (0101)"). 문구를 되도록 길게 잡는다. */
  const trimmed = (text: string): string | undefined => {
    for (let i = text.indexOf(" "); i > 0 && !HANGUL.test(text.slice(0, i)); i = text.indexOf(" ", i + 1)) {
      const known = exact(text.slice(i + 1));
      if (known !== undefined) return text.slice(0, i + 1) + known;
    }
    for (let i = text.lastIndexOf(" "); i > 0 && !HANGUL.test(text.slice(i)); i = text.lastIndexOf(" ", i - 1)) {
      const known = exact(text.slice(0, i));
      if (known !== undefined) return known + text.slice(i);
    }
    return undefined;
  };

  /** 여러 문구를 이은 글("나무 6 · 돌 3"), 앞에 번호가 붙은 글("1. 컴파일"), 뒤에 수가 붙은 글("논리회로 6%")은 나누어 번역한다. */
  const piecewise = (text: string): string | undefined => {
    if (text.length > LONGEST) return undefined;
    const known = trimmed(text);
    if (known !== undefined) return known;
    const parts = text.split(/((?:^| )[·→/—] |: |^(?:[✓✗]|\d+\.) )/);
    if (parts.length > 1) return parts.map((part, i) => (i % 2 ? part : tr(part))).join("");
    const counted = /^(\D*[^\d\s+-])(\s+[+-]?\d[\d,.]*%?)$/.exec(text);
    return counted ? tr(counted[1]) + counted[2] : undefined;
  };

  /** 한글이 덜 남는 쪽을 고른다. */
  const best = (a: string | undefined, b: string | undefined) => (a === undefined || (b !== undefined && hangulCount(b) < hangulCount(a)) ? b : a);

  const search = (text: string): string | undefined => {
    const whole = match(text);
    return whole !== undefined && !HANGUL.test(whole) ? whole : best(whole, piecewise(text));
  };

  const tr = ((text: string, ...values: (string | number)[]): string => {
    if (lang === "ko" || !HANGUL.test(text)) return values.length ? fill(text, values) : text;
    if (values.length) return fill(exact(text) ?? text, values.map((v) => (typeof v === "string" ? tr(v) : v)));
    const known = memory.get(text);
    if (known !== undefined) return known;
    const result = exact(text) ?? search(text) ?? text;
    if (memory.size >= REMEMBER) memory.clear();
    memory.set(text, result);
    return result;
  }) as Translate;
  tr.lang = lang;
  tr.layers = layers;
  return tr;
}
