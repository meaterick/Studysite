import { Fragment, type JSX } from "react";
import * as runtime from "react/jsx-runtime";
import { currentTr, useTr } from "#i18n";
import { localizeProps, needsTranslation, type Props } from "./localize";

// 이 사이트의 JSX는 모두 이 파일을 거친다(tsconfig.json의 jsxImportSource). 한국어 글이 든 태그를 만들 때 지금 언어로 번역하므로,
// 화면 코드에는 한국어를 그대로 적으면 된다. 한국어 화면에서는 아무것도 바꾸지 않는다.

export type { JSX };
export { Fragment };

type Make = (type: unknown, props: unknown, ...rest: unknown[]) => JSX.Element;

/** 서버에서 언어를 알기 전에 만든 태그. 그릴 때 번역한다. */
function Localized({ type, props, many }: { type: unknown; props: Props; many: boolean }) {
  const tr = useTr();
  return (many ? runtime.jsxs : runtime.jsx)(type as never, (tr.lang === "ko" ? props : localizeProps(type, props, many, tr)) as never);
}

/** isMany: 태그 안에 글과 태그를 여럿 적은 것인지 */
export function wrap(make: Make, isMany: (rest: unknown[]) => boolean) {
  return (type: unknown, props: Props, ...rest: unknown[]) => {
    const many = isMany(rest);
    if (!needsTranslation(type, props, many)) return make(type, props, ...rest);
    const tr = currentTr();
    if (!tr) return make(Localized, { type, props, many }, ...rest);
    return make(type, tr.lang === "ko" ? props : localizeProps(type, props, many, tr), ...rest);
  };
}

export const jsx = wrap(runtime.jsx as Make, () => false);
export const jsxs = wrap(runtime.jsxs as Make, () => true);
