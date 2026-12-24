// 웹 언어의 편집기 지원. 웹 개발 실습을 열 때만 불러오도록 CodeEditor에서 동적으로 가져온다.
import { css, cssLanguage } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

// 색은 정적인 코드 블록(lib/highlight.ts)과 맞춘다. HTML 안의 <style>에도 적용된다.
const cssStyle = syntaxHighlighting(
  HighlightStyle.define(
    [
      { tag: t.propertyName, color: "var(--syn-builtin)" },
      { tag: [t.tagName, t.className, t.labelName, t.definitionOperator], color: "var(--syn-call)" },
      { tag: [t.unit, t.color], color: "var(--syn-number)" },
      { tag: t.modifier, color: "var(--syn-keyword)" },
    ],
    { scope: cssLanguage },
  ),
);

export const WEB_LANGUAGES = {
  javascript: () => javascript(),
  html: () => [html(), cssStyle],
  css: () => [css(), cssStyle],
};
