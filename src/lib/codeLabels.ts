import type { CodeLang } from "@/content/types";

/** 화면에 적는 언어 이름. 실행 도구(codeRuntime.ts)를 받지 않는 화면에서도 쓰도록 따로 둔다. */
export const CODE_LABELS: Record<CodeLang, string> = { python: "Python", c: "C", javascript: "JavaScript", html: "HTML", css: "CSS" };
