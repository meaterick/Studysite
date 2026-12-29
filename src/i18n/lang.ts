import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { LANG_HEADER, SOURCE_LANG, isLang, type Lang } from "./config";

/** 이번 요청의 언어. Proxy가 주소에서 읽어 헤더로 넘긴다(src/proxy.ts). 문구나 학습 자료를 읽지 않아 어디에서나 쓸 수 있다. */
export const getLang = cache(async (): Promise<Lang> => {
  const lang = (await headers()).get(LANG_HEADER);
  return isLang(lang) ? lang : SOURCE_LANG;
});
