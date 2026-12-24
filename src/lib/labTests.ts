// 채점 코드에 적힌 항목 이름을 언어에 맞게 읽는다. 콘텐츠 검사와 테스트가 쓴다(화면은 lib/codeRuntime.ts의 언어별 함수를 쓴다).
import type { Exercise } from "@/content/types";
import { cTestNames } from "./cHarness";
import { isWebLang, jsTestNames } from "./jsJob";
import { pythonTestNames } from "./labHarness";

export function labTestNames({ lang, tests }: Pick<Exercise, "lang" | "tests">): string[] {
  if (lang === "c") return cTestNames(tests);
  return isWebLang(lang) ? jsTestNames(tests) : pythonTestNames(tests);
}

/** 채점 항목을 적는 형식. 형식이 어긋나면 화면에 통과 조건이 보이지 않는다. */
export function labTestMark(lang: Exercise["lang"]): string {
  if (lang === "c") return "TEST(";
  return isWebLang(lang) ? "test(" : "@test(";
}
