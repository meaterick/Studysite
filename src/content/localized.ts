import fs from "node:fs";
import path from "node:path";
import type { Lang } from "../i18n/config";
import type { Messages } from "../i18n/translate";
import { getModule, mapLessonText, mapModuleText, refTable, resolveRefs, type RefTable } from "./course";
import { parseMarkdownUncached, slugify } from "./markdown";
import { MODULE_SOURCES } from "./modules";
import { mapLesson, mapModuleHead, testTexts, textKey, type MapText } from "./segments";
import type { Block, Lesson, Module } from "./types";

// 다른 언어의 학습 자료. 번역은 원문의 키(segments.ts의 textKey)로 찾는 JSON 파일이며 translations/<언어>에 있다.
//   lessons/<레슨 id>.json, modules/<모듈 slug>.json   본문, 문제, 실습, 과제
//   catalog.json                                       목록에 보이는 제목·목표·소개와 검색에 쓰는 소제목
// 서버 메모리가 작아 번역은 필요한 파일만 읽고, 최근에 연 레슨 몇 개만 들고 있는다. 번역이 없는 글은 한국어로 보인다.
// 만드는 방법: docs/development/translation.md

type Pack = Record<string, string>;

const ROOT = path.join(process.cwd(), "translations");

function readJson<T>(lang: Lang, file: string, empty: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, lang, file), "utf8")) as T;
  } catch {
    return empty;
  }
}

/** 최근에 쓴 것만 남기는 저장소 */
class Recent<T> {
  private readonly items = new Map<string, T>();
  constructor(private readonly limit: number) {}
  get(key: string, make: () => T): T {
    const found = this.items.get(key) ?? make();
    this.items.delete(key);
    this.items.set(key, found);
    if (this.items.size > this.limit) this.items.delete(this.items.keys().next().value!);
    return found;
  }
}

const lookup = (pack: Pack): MapText => (text) => pack[textKey(text)] ?? text;

interface Catalog {
  /** 화면에 보이는 한국어의 키 → 번역 */
  text: Pack;
  /** 레슨 id → 본문의 소제목(검색용) */
  headings: Record<string, string>;
}
const catalogs = new Map<Lang, Catalog>();
function catalogOf(lang: Lang): Catalog {
  let catalog = catalogs.get(lang);
  if (!catalog) catalogs.set(lang, (catalog = readJson<Catalog>(lang, "catalog.json", { text: {}, headings: {} })));
  return catalog;
}

/** 모듈과 레슨의 제목, 목표, 소개를 찾는 함수. src/i18n/server.ts가 화면 문구에 없는 글을 여기에서 찾는다. */
export const catalogText = (lang: Lang) => (text: string): string | undefined => catalogOf(lang).text[textKey(text)];
export const headingsOf = (lang: Lang, lessonId: string): string => catalogOf(lang).headings[lessonId] ?? "";

const tables = new Map<Lang, RefTable>();
function refsOf(lang: Lang): RefTable {
  let table = tables.get(lang);
  if (!table) tables.set(lang, (table = refTable(MODULE_SOURCES, (title) => catalogText(lang)(title) ?? title)));
  return table;
}

function headingBlocks(blocks: Block[]): Extract<Block, { type: "heading" }>[] {
  return blocks.flatMap((b) => (b.type === "heading" ? [b] : b.type === "callout" ? headingBlocks(b.blocks) : []));
}

/** 제목의 위치 이름(#…)은 한국어 본문과 같게 둔다. 언어를 바꾸어도 같은 자리로 갈 수 있다. */
function keepHeadingIds(blocks: Block[], original: Block[]): Block[] {
  const [mine, theirs] = [headingBlocks(blocks), headingBlocks(original)];
  mine.forEach((h, i) => (h.id ??= theirs[i] && (theirs[i].id ?? slugify(theirs[i].text))));
  return blocks;
}

const lessons = new Recent<Lesson>(32);
const modules = new Recent<Module>(24);
const packs = new Recent<Pack>(12);
const packOf = (lang: Lang, file: string) => packs.get(`${lang}/${file}`, () => readJson<Pack>(lang, file, {}));

const SOURCE_BY_SLUG = new Map(MODULE_SOURCES.map((m) => [m.slug, m]));

/** 그 언어로 바꾼 레슨. 저장 키, 순서, 예상 시간은 한국어 레슨과 같다. */
export function localizeLesson(lang: Lang, lesson: Lesson): Lesson {
  if (lang === "ko") return lesson;
  return lessons.get(`${lang}/${lesson.id}`, () => {
    const source = SOURCE_BY_SLUG.get(lesson.module)!.lessons.find((l) => l.id === lesson.id)!;
    const text = mapLessonText(mapLesson(source, lookup(packOf(lang, `lessons/${lesson.id}.json`))), (t) => resolveRefs(t, refsOf(lang)));
    return { ...lesson, ...text, learn: keepHeadingIds(parseMarkdownUncached(text.body), lesson.learn) };
  });
}

/** 그 언어로 바꾼 모듈(소개, 백지 복습, 과제). 레슨 목록은 한국어 그대로이며, 제목은 화면이 그릴 때 번역된다. */
export function localizeModule(lang: Lang, mod: Module): Module {
  if (lang === "ko") return mod;
  return modules.get(`${lang}/${mod.slug}`, () => {
    const source = { ...SOURCE_BY_SLUG.get(mod.slug)!, lessons: [] };
    return { ...mod, ...mapModuleText(mapModuleHead(source, lookup(packOf(lang, `modules/${mod.slug}.json`))), (t) => resolveRefs(t, refsOf(lang))), lessons: mod.lessons };
  });
}

const unescape = (text: string) => text.replace(/\\(.)/g, (_, ch: string) => (ch === "n" ? "\n" : ch === "t" ? "\t" : ch));

/** 채점 코드에 적힌 설명을 화면 문구로 바꾼다. 값이 들어갈 자리({got})는 순서대로 번호를 붙인다. */
function asMessage(source: string, translated: string): [string, string] {
  const holes: string[] = [];
  const key = unescape(source).replace(/\{[^{}]*\}/g, (hole) => `{${holes.push(hole) - 1}}`);
  const left = holes.map((hole, i) => [hole, i] as const);
  const text = unescape(translated).replace(/\{[^{}]*\}/g, (hole) => {
    const at = left.findIndex(([h]) => h === hole);
    return at < 0 ? hole : `{${left.splice(at, 1)[0][1]}}`;
  });
  return [key, text];
}

/** 채점 항목의 이름과 실패 설명의 번역. 채점 코드는 고치지 않고, 결과를 보여 줄 때 이 문구로 바꾼다. */
export function testMessages(lang: Lang, owner: { lesson: string } | { module: string }, tests: string): Messages | undefined {
  if (lang === "ko") return undefined;
  const pack = packOf(lang, "lesson" in owner ? `lessons/${owner.lesson}.json` : `modules/${owner.module}.json`);
  return Object.fromEntries(testTexts(tests).flatMap(({ text }) => (pack[textKey(text)] ? [asMessage(text, pack[textKey(text)])] : [])));
}

/** 번역하지 않은 글이 남은 레슨인가(원문을 고친 뒤 번역을 다시 하지 않은 레슨 포함) */
export function untranslatedCount(lang: Lang, lesson: Lesson): number {
  const pack = packOf(lang, `lessons/${lesson.id}.json`);
  let missing = 0;
  mapLesson(SOURCE_BY_SLUG.get(lesson.module)!.lessons.find((l) => l.id === lesson.id)!, (text) => {
    if (!pack[textKey(text)]) missing++;
    return text;
  });
  return missing;
}

export { getModule };
