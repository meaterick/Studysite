/** @jsxImportSource react */
"use client";

import { createContext, use, useContext, useMemo, type ReactNode } from "react";
import { SOURCE_LANG, isLang, type Lang } from "./config";
import { setSpokenLang } from "./spoken";
import { hasHangul, makeTranslate, type Messages, type Translate } from "./translate";

// 브라우저에서 실행하는 화면이 쓰는 번역. 서버 화면은 server.ts를 쓰고, 둘 다 쓰는 파일은 "#i18n"에서 가져온다(package.json의 imports).
// 문구 파일은 언어마다 따로 받고 브라우저가 오래 보관한다. 한국어 화면은 문구 파일을 받지 않는다.

const korean = makeTranslate(SOURCE_LANG, []);
const Context = createContext<Translate>(korean);

/** 화면을 그리는 함수 밖(코드 실행, 이벤트 처리)에서 쓰는 번역. 언어를 바꾸면 페이지를 새로 열므로 한 페이지의 언어는 하나다. */
let here: Translate = korean;
export const trHere: Translate = Object.assign(((text: string, ...values: (string | number)[]) => here(text, ...values)) as Translate, { lang: SOURCE_LANG, layers: [] });
/** 이 페이지의 언어(브라우저에서만 부른다) */
export function langHere(): Lang {
  const lang = document.documentElement.lang.slice(0, 2);
  return isLang(lang) ? lang : SOURCE_LANG;
}

const loading = new Map<string, Promise<Messages>>();
/** 파일에서 받은 문구. 나머지는 MessagesProvider로 준 채점 항목의 문구다. */
const fromFiles = new WeakSet<Messages>();
/** 코드 실행 문구. 서버는 여러 언어의 화면을 함께 그리므로 언어별로 둔다. */
const runtimes = new Map<Lang, Messages>();

/** 문구 묶음 하나를 받는다. group은 src/i18n/messages/<언어>의 파일 이름이다. */
function load(lang: Lang, group: string): Promise<Messages> {
  const key = `${lang}/${group}`;
  let pending = loading.get(key);
  if (!pending) {
    pending = import(`./messages/${lang}/${group}.json`).then((m) => {
      const messages = m.default as Messages;
      fromFiles.add(messages);
      if (group === "runtime") runtimes.set(lang, messages);
      if (typeof window !== "undefined") here = makeTranslate(lang, [messages, ...here.layers]);
      return messages;
    });
    loading.set(key, pending);
  }
  return pending;
}

/** 이 안의 화면이 쓸 문구를 더한다. 바깥에서 준 문구도 그대로 쓸 수 있다. */
export function MessagesProvider({ messages, children }: { messages: Messages; children: ReactNode }) {
  const outer = useContext(Context);
  const tr = useMemo(() => (outer.lang === SOURCE_LANG ? outer : makeTranslate(outer.lang, [messages, ...outer.layers])), [outer, messages]);
  return <Context value={tr}>{children}</Context>;
}

function Loaded({ lang, group, children }: { lang: Lang; group: string; children: ReactNode }) {
  const outer = useContext(Context);
  const messages = use(load(lang, group));
  const tr = useMemo(() => makeTranslate(lang, [messages, ...outer.layers]), [lang, messages, outer]);
  return <Context value={tr}>{children}</Context>;
}

/** 화면 전체의 언어를 정한다(src/app/layout.tsx). */
export function LanguageProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return lang === SOURCE_LANG ? children : <Loaded lang={lang} group="client">{children}</Loaded>;
}

/** 필요한 화면에서만 받는 문구 묶음(실험 그림, 코드 실행) */
export function MessagesGroup({ group, children }: { group: string; children: ReactNode }) {
  const { lang } = useContext(Context);
  return lang === SOURCE_LANG ? children : <Loaded lang={lang} group={group}>{children}</Loaded>;
}

/** 코드를 실행하기 전에 오류 설명과 채점 결과의 문구를 받아 둔다. */
export async function loadRuntimeMessages(): Promise<void> {
  const lang = langHere();
  if (lang !== SOURCE_LANG) await load(lang, "runtime");
}

const forRuns = new WeakMap<Translate, { translate: Translate; runtime?: Messages }>();
/**
 * 실행 오류와 채점 결과의 설명을 줄마다 번역한다. 그 문구만 찾으므로, 설명에 든 학습자의 값("정답" 같은 글)은 화면 문구로 잘못 바뀌지 않는다.
 * loadRuntimeMessages가 끝난 뒤에 부른다.
 */
export function trRun(tr: Translate, text: string): string {
  // 저장해 둔 결과는 서버에서도 그린다. 브라우저에서는 trHere도 받으므로 페이지의 언어를 쓴다.
  const lang = typeof window === "undefined" ? tr.lang : langHere();
  if (lang === SOURCE_LANG || !hasHangul(text)) return text;
  // 실행 문구를 받기 전에 그린 화면도 있으므로, 받은 뒤에는 다시 만든다.
  const runtime = runtimes.get(lang);
  let known = forRuns.get(tr);
  if (!known || known.runtime !== runtime) forRuns.set(tr, (known = { translate: makeTranslate(lang, [...tr.layers.filter((layer) => !fromFiles.has(layer)), runtime ?? {}]), runtime }));
  const { translate } = known;
  return text.split("\n").map((line) => line.replace(/^(\s*)(.*?)(\s*)$/, (_, before: string, body: string, after: string) => before + translate(body) + after)).join("\n");
}

/** 실행한 뒤에 나오는 설명 한 덩어리 */
export function RunText({ text }: { text: string }) {
  const tr = useTr();
  const shown = trRun(tr, text);
  if (tr.lang === SOURCE_LANG || runtimes.has(tr.lang) || !hasHangul(shown)) return shown;
  // 저장해 둔 결과는 코드를 실행하지 않아도 보이므로, 실행 문구가 필요하면 여기에서 받는다.
  use(load(tr.lang, "runtime"));
  return trRun(tr, text);
}

export const useTr = (): Translate => useContext(Context);
export const useLang = (): Lang => useContext(Context).lang;

/** JSX를 만드는 순간의 번역(src/i18n/jsx). 화면을 그리는 함수 밖에서 만든 JSX에는 이 페이지의 언어를 쓴다. */
export function currentTr(): Translate {
  try {
    // JSX는 늘 화면을 그리는 함수 안에서 만들므로 훅의 규칙에 맞는다. 밖에서 만든 드문 경우에만 오류를 받아 넘긴다.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return use(Context);
  } catch {
    return here;
  }
}

setSpokenLang(() => (typeof window === "undefined" ? currentTr().lang : langHere()));
