// 번역한 작업 파일을 검사해 translations/에 저장하고, 목록과 검색이 쓰는 catalog.json을 만든다. 오류가 있는 글은 저장하지 않는다.
// 사용: npm run i18n:import -- [작업 폴더]     작업 폴더를 적지 않으면 저장된 번역만 다시 정리한다.
import fs from "node:fs";
import path from "node:path";
import { MODULES } from "../../src/content/course";
import { catalogText, localizeLesson } from "../../src/content/localized";
import { refTable, resolveRefs } from "../../src/content/course";
import { MODULE_SOURCES } from "../../src/content/modules";
import { exerciseTests, hasHangul, mapLesson, mapModuleHead, textKey, type MapText } from "../../src/content/segments";
import type { Block } from "../../src/content/types";
import type { Lang } from "../../src/i18n/config";
import { TARGETS, checkText, readSegments } from "./check.mjs";

const work = process.argv[2];
const root = path.join(import.meta.dirname, "../../translations");

type Pack = Record<string, string>;
const read = (file: string): Pack => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {});

function write(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`);
}

let refused = 0;
/** 작업 파일의 번역 가운데 검사를 통과한 것 */
function translated(lang: string, module: string, name: string): Pack {
  const pack: Pack = {};
  const dir = work && path.join(work, "src", module);
  if (!dir || !fs.existsSync(dir)) return pack;
  for (const file of fs.readdirSync(dir).filter((f) => f.replace(/(@[a-z+]+)?\.txt$/, "") === name)) {
    const target = path.join(work, lang, module, file);
    if (!fs.existsSync(target)) continue;
    const texts = readSegments(target);
    for (const [n, s] of readSegments(path.join(dir, file))) {
      const text = texts.get(n)?.text;
      if (text === undefined) continue;
      const { errors } = checkText(s.text, text, s.kind, lang);
      if (errors.length) {
        refused++;
        console.log(`저장하지 않음 ${lang}/${module}/${file} @@${n}: ${errors[0]}`);
      } else pack[textKey(s.text)] = text;
    }
  }
  return pack;
}

const missing: Record<string, number> = {};
/** 지금 원문에 있는 글의 번역만 원문 순서대로 저장한다. */
function store(lang: string, stored: string, module: string, name: string, collect: (map: MapText) => void) {
  const file = path.join(root, lang, stored);
  const known = { ...read(file), ...translated(lang, module, name) };
  const pack: Pack = {};
  collect((text) => {
    const key = textKey(text);
    if (known[key]) pack[key] = known[key];
    else missing[lang] = (missing[lang] ?? 0) + 1;
    return text;
  });
  if (Object.keys(pack).length) write(file, pack);
}

for (const lang of TARGETS as Lang[]) {
  for (const m of MODULE_SOURCES) {
    store(lang, `modules/${m.slug}.json`, m.slug, "_module", (map) => {
      mapModuleHead(m, map);
      for (const t of exerciseTests(m.assignment?.challenges)) map(t.text, t.kind);
    });
    for (const l of m.lessons)
      store(lang, `lessons/${l.id}.json`, m.slug, l.id, (map) => {
        mapLesson(l, map);
        for (const t of exerciseTests(l.exercises)) map(t.text, t.kind);
      });
  }

  // 목록에 보이는 글. 화면이 들고 있는 한국어는 레슨 참조를 푼 글이므로 푼 뒤의 글을 키로 쓴다.
  const text: Pack = {};
  const add = (ko: string, target: string | undefined) => {
    if (target && hasHangul(ko) && target !== ko) text[textKey(ko)] = target;
  };
  const headings: Record<string, string> = {};
  const packOf = (file: string) => read(path.join(root, lang, file));
  for (const m of MODULE_SOURCES) for (const l of m.lessons) add(l.title, packOf(`lessons/${l.id}.json`)[textKey(l.title)]);
  const korean = refTable(MODULE_SOURCES);
  const local = refTable(MODULE_SOURCES, (title) => text[textKey(title)] ?? title);
  for (const m of MODULE_SOURCES) {
    const head = packOf(`modules/${m.slug}.json`);
    for (const t of [m.title, m.summary, ...m.objectives]) add(t, head[textKey(t)]);
    for (const l of m.lessons) {
      const pack = packOf(`lessons/${l.id}.json`);
      for (const t of [l.goal, l.why]) add(resolveRefs(t, korean), pack[textKey(t)] && resolveRefs(pack[textKey(t)], local));
    }
  }
  write(path.join(root, lang, "catalog.json"), { text, headings });
}

const headingText = (blocks: Block[]): string[] => blocks.flatMap((b) => (b.type === "heading" ? [b.text] : b.type === "callout" ? headingText(b.blocks) : []));
for (const lang of TARGETS as Lang[]) {
  catalogText(lang)("");
  const file = path.join(root, lang, "catalog.json");
  const catalog = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const m of MODULES) for (const l of m.lessons) catalog.headings[l.id] = headingText(localizeLesson(lang, l).learn).join(" · ");
  write(file, catalog);
}
console.log(`번역이 없는 글: ${TARGETS.map((l: string) => `${l} ${missing[l] ?? 0}`).join(", ")}${refused ? ` · 저장하지 않은 글 ${refused}` : ""}`);
