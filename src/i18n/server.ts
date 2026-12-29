import "server-only";
import { cache, use } from "react";
import { catalogText } from "@/content/localized";
import { SOURCE_LANG, type Lang } from "./config";
import { getLang } from "./lang";
import { setSpokenLang } from "./spoken";
import { makeTranslate, type Messages, type Translate } from "./translate";

// 서버에서 그리는 화면이 쓰는 번역. 언어는 Proxy가 주소에서 읽어 헤더로 넘긴다(src/proxy.ts).

const loading = new Map<Lang, Promise<Translate>>();

/** 그 언어의 서버 화면 문구. 처음 쓸 때 읽어 두고 계속 쓴다. */
export function translateFor(lang: Lang): Promise<Translate> {
  let pending = loading.get(lang);
  if (!pending) {
    pending =
      lang === SOURCE_LANG
        ? Promise.resolve(makeTranslate(lang, []))
        : Promise.all(["client", "server", "figures"].map((group) => import(`./messages/${lang}/${group}.json`))).then((files) => makeTranslate(lang, files.map((f) => f.default as Messages), catalogText(lang)));
    loading.set(lang, pending);
  }
  return pending;
}

/** 요청 하나를 그리는 동안 정해진 번역을 담아 둔다. 요청 밖에서 부르면 부를 때마다 새 자리라 비어 있다. */
const slot = cache((): { tr?: Translate } => ({}));

export { getLang };

/** async 화면과 서버 액션에서: const tr = await getTr(); */
export const getTr = cache(async (): Promise<Translate> => (slot().tr = await translateFor(await getLang())));

/** async가 아닌 서버 화면에서 */
export const useTr = (): Translate => use(getTr());
export const useLang = (): Lang => useTr().lang;

/** JSX를 만드는 순간의 번역(src/i18n/jsx). 아직 정해지지 않았으면 undefined이고, 그 JSX를 그릴 때 번역한다. */
export const currentTr = (): Translate | undefined => slot().tr;
setSpokenLang(() => currentTr()?.lang);
