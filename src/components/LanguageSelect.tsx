"use client";

import { LANG_COOKIE, LANG_NAMES, LANGS, HTML_LANG, withLang, type Lang } from "@/i18n/config";
import { useLang } from "@/i18n/client";
import Icon from "./Icon";

/** 언어를 바꾼다. 고른 언어를 쿠키에 적고, 지금 보는 화면을 그 언어의 주소로 새로 연다. */
function switchTo(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax${window.location.protocol === "https:" ? "; secure" : ""}`;
  const { pathname, search, hash } = window.location;
  window.location.assign(withLang(lang, pathname) + search + hash);
}

/** 머리글의 언어 선택. 휴대폰에서는 아이콘만 보이고, 누르면 기기의 목록이 열린다. */
export default function LanguageSelect() {
  const lang = useLang();
  return (
    <span className="relative inline-flex items-center gap-1.5 rounded-full text-[13px] font-medium text-ink-secondary transition hover:text-ink has-[select:focus-visible]:shadow-[var(--focus-ring)] md:px-2">
      <span aria-hidden="true" className="icon-btn md:h-auto! md:w-auto! md:min-h-0! md:min-w-0! md:bg-transparent!">
        <Icon name="globe" size={17} />
      </span>
      <span aria-hidden="true" translate="no" className="max-md:hidden">
        {LANG_NAMES[lang]}
      </span>
      <select aria-label="언어 선택" value={lang} onChange={(e) => switchTo(e.target.value as Lang)} className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0">
        {LANGS.map((l) => (
          <option key={l} value={l} lang={HTML_LANG[l]} translate="no">
            {LANG_NAMES[l]}
          </option>
        ))}
      </select>
    </span>
  );
}

/** 번역한 화면에서 한국어 원문으로 가는 단추 */
export function KoreanOriginal({ children }: { children: string }) {
  return (
    <button type="button" onClick={() => switchTo("ko")} className="font-medium underline underline-offset-4 transition hover:text-ink pointer-coarse:-my-3 pointer-coarse:py-3">
      {children}
    </button>
  );
}
