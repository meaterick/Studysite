// 지원하는 언어와 주소 규칙. 서버·브라우저·스크립트 공용(의존성 없음).
// 한국어 주소에는 아무것도 붙이지 않고, 다른 언어는 맨 앞에 붙인다: /fields → /en/fields

export const LANGS = ["ko", "en", "zh", "es"] as const;
export type Lang = (typeof LANGS)[number];
export const SOURCE_LANG: Lang = "ko";

/** 언어를 고르는 자리에 보이는 이름(그 언어로 적는다) */
export const LANG_NAMES: Record<Lang, string> = { ko: "한국어", en: "English", zh: "简体中文", es: "Español" };
/** <html lang>에 적는 값 */
export const HTML_LANG: Record<Lang, string> = { ko: "ko", en: "en", zh: "zh-Hans", es: "es" };

/** 고른 언어를 기억하는 쿠키. 언어가 없는 주소로 들어오면 이 언어의 주소로 보낸다(src/proxy.ts). */
export const LANG_COOKIE = "lang";
/** Proxy가 주소에서 읽은 언어를 화면에 넘기는 요청 헤더. 브라우저가 보낸 값은 Proxy가 덮어쓴다. */
export const LANG_HEADER = "x-lang";

export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

/** 번역한 주소가 없는 영역. 운영자 화면은 한국어로만 둔다. */
const UNTRANSLATED = /^\/(?:operator|api|_next|images|brand|sprites|logout)(?:\/|$)/;

export const isUntranslated = (path: string) => UNTRANSLATED.test(path);

/** 주소에서 언어와 나머지 경로를 나눈다. */
export function splitLang(pathname: string): { lang: Lang; path: string } {
  const [, first, rest] = pathname.match(/^\/([^/]+)(\/.*)?$/) ?? [];
  return isLang(first) && first !== SOURCE_LANG ? { lang: first, path: rest ?? "/" } : { lang: SOURCE_LANG, path: pathname };
}

/** 사이트 안 주소를 그 언어의 주소로 바꾼다. 바깥 주소, 화면 안 위치(#…), 번역하지 않는 영역은 그대로 둔다. */
export function withLang(lang: Lang, href: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || UNTRANSLATED.test(href)) return href;
  const [, path, tail] = href.match(/^([^?#]*)(.*)$/)!;
  const bare = splitLang(path).path;
  return lang === SOURCE_LANG ? bare + tail : `/${lang}${bare === "/" ? "" : bare}${tail}`;
}
