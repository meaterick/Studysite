import { FIELDS, fieldModuleCode } from "./catalog";
import { fieldHref, learnHref } from "@/lib/routes";
import { makeTranslate, type Translate } from "@/i18n/translate";
import { headingsOf } from "./localized";
import type { Block } from "./types";

export interface SearchEntry {
  kind: "field" | "module" | "lesson";
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  fieldSlug: string;
  fieldTitle: string;
  fieldColor: string;
  searchText: string;
}
export type SearchHit = Omit<SearchEntry, "searchText">;

function headingTexts(blocks: Block[]): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "heading") out.push(b.text);
    else if (b.type === "callout") out.push(...headingTexts(b.blocks));
  }
  return out;
}

/** 제목과 소개는 그 언어로 보이고, 찾을 때는 한국어로 적은 말도 함께 찾는다. */
function buildSearchIndex(tr: Translate): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const both = (parts: string[]) => (tr.lang === "ko" ? parts : [...parts, ...parts.map((part) => tr(part))]).join(" ").toLowerCase();
  for (const field of FIELDS) {
    entries.push({
      kind: "field",
      title: tr(field.title),
      subtitle: tr("학습 분야 · 모듈 {0}개 · 레슨 {1}개", field.modules.length, field.lessons.length),
      snippet: tr(field.summary),
      href: fieldHref(field.slug),
      fieldSlug: field.slug,
      fieldTitle: tr(field.title),
      fieldColor: field.color,
      searchText: both([field.title, field.slug, field.code, field.summary, field.description, ...field.topics]),
    });
    for (const mod of field.modules) {
      const mCode = fieldModuleCode(mod.slug);
      const firstLesson = mod.lessons[0];
      entries.push({
        kind: "module",
        title: tr(mod.title),
        subtitle: `${tr(field.title)} · ${mCode} · ${tr("레슨 {0}개", mod.lessons.length)}`,
        snippet: tr(mod.summary),
        href: firstLesson ? learnHref(field.slug, mod.slug, firstLesson.id) : fieldHref(field.slug),
        fieldSlug: field.slug,
        fieldTitle: tr(field.title),
        fieldColor: field.color,
        searchText: both([mod.title, mod.slug, mCode, mod.summary, ...mod.objectives, field.title]),
      });
      for (const lesson of mod.lessons) {
        const headings = headingTexts(lesson.learn);
        entries.push({
          kind: "lesson",
          title: tr(lesson.title),
          subtitle: `${tr(field.title)} · ${mCode} ${tr(mod.title)}`,
          snippet: tr(lesson.goal || lesson.why),
          href: learnHref(field.slug, mod.slug, lesson.id),
          fieldSlug: field.slug,
          fieldTitle: tr(field.title),
          fieldColor: field.color,
          searchText: `${both([lesson.title, lesson.id, lesson.goal, lesson.why])} ${headings.join(" ").toLowerCase()} ${headingsOf(tr.lang, lesson.id).toLowerCase()} ${both([mod.title, field.title])}`.replaceAll("`", ""),
        });
      }
    }
  }
  return entries;
}

// 모든 화면의 머리글이 이 파일을 읽으므로, 색인은 처음 검색할 때 만든다.
const indexes = new Map<string, SearchEntry[]>();
const korean = makeTranslate("ko", []);

/** 흔히 적지만 이 사이트에는 다르게 적힌 말. 낱말마다 바꾸어 찾는다. */
const SPELLINGS: Record<string, string> = {
  자바스크립트: "javascript",
  파이썬: "python",
  c언어: "c 언어",
  씨언어: "c 언어",
  웹개발: "웹 개발",
  프론트엔드: "웹 개발",
  프런트엔드: "웹 개발",
  정규표현식: "정규식",
  시맨틱: "semantic",
  레이아웃: "css 배치",
  플렉스: "flex",
  플렉스박스: "flexbox",
  그리드: "grid",
  프록시: "proxy",
  깃: "git",
  쉘: "셸",
  넘파이: "numpy",
  판다스: "pandas",
  기계학습: "머신러닝",
  컴퓨터구조: "컴퓨터 구조",
  컴퓨터구조론: "컴퓨터 구조론",
  폰노이만: "폰 노이만",
  riscv: "risc-v",
  어셈블리어: "어셈블리",
  파이프라이닝: "파이프라인",
  분기예측: "분기 예측",
  캐쉬: "캐시",
  부울: "불",
  불대수: "불 대수",
  부울대수: "불 대수",
  논리게이트: "논리 게이트",
  카르노맵: "카르노 맵",
  "2의보수": "2의 보수",
  오버플로우: "오버플로",
  mux: "멀티플렉서",
  상태기계: "상태 기계",
};

export function searchCatalog(rawQuery: string, limit = 24, tr: Translate = korean): SearchHit[] {
  const words = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const q = words.map((word) => (Object.hasOwn(SPELLINGS, word) ? SPELLINGS[word] : word)).join(" ");
  if (!q) return [];
  // 뒤에 다른 낱말이 이어지는 영문자 하나("c 언어"의 c)는 홀로 쓰인 글자만 찾는다. "javascript"의 c와 맞지 않게 한다.
  const tokens = q.split(" ").slice(0, 6).map((word, i, all) => {
    const alone = /^[a-z]$/.test(word) && i < all.length - 1 ? new RegExp(`(?<![a-z0-9])${word}(?![a-z0-9])`) : null;
    return (text: string) => (alone ? alone.test(text) : text.includes(word));
  });
  const scored: { score: number; entry: SearchEntry }[] = [];

  let index = indexes.get(tr.lang);
  if (!index) indexes.set(tr.lang, (index = buildSearchIndex(tr)));
  for (const entry of index) {
    if (!tokens.every((found) => found(entry.searchText))) continue;
    const titleLower = entry.title.toLowerCase();
    let score = 1;
    if (titleLower === q) score += 100;
    else if (titleLower.startsWith(q)) score += 50;
    else if (titleLower.includes(q)) score += 30;
    if (entry.kind === "field") score += 15;
    else if (entry.kind === "module") score += 8;
    for (const found of tokens) {
      if (found(titleLower)) score += 10;
    }
    scored.push({ score, entry });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ entry }) => ({
    kind: entry.kind,
    title: entry.title,
    subtitle: entry.subtitle,
    snippet: entry.snippet,
    href: entry.href,
    fieldSlug: entry.fieldSlug,
    fieldTitle: entry.fieldTitle,
    fieldColor: entry.fieldColor,
  }));
}
