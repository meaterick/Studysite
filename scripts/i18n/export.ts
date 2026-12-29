// 아직 번역되지 않은(또는 원문이 바뀐) 학습 자료의 글을 모듈별 작업 파일로 뽑는다.
// 사용: npm run i18n:export -- <작업 폴더> [모듈 slug ...]
import fs from "node:fs";
import path from "node:path";
import { MODULE_SOURCES } from "../../src/content/modules";
import { exerciseTests, mapLesson, mapModuleHead, textKey, type MapText, type SegmentKind } from "../../src/content/segments";
import { TARGETS } from "./check.mjs";

const [work, ...only] = process.argv.slice(2);
if (!work) throw new Error("작업 폴더를 적으십시오.");
const root = path.join(import.meta.dirname, "../..");

function known(lang: string, file: string): Record<string, string> {
  const at = path.join(root, "translations", lang, file);
  return fs.existsSync(at) ? JSON.parse(fs.readFileSync(at, "utf8")) : {};
}

let total = 0;
let chars = 0;
function write(module: string, name: string, stored: string, collect: (map: MapText) => void) {
  const packs = TARGETS.map((lang: string) => known(lang, stored));
  // 번역이 없는 언어가 같은 글끼리 한 파일에 모은다.
  const files = new Map<string, Map<string, { text: string; kind: SegmentKind }>>();
  collect((text, kind) => {
    const key = textKey(text);
    const missing = TARGETS.filter((_: string, i: number) => !packs[i][key]);
    if (missing.length) {
      const file = missing.length === TARGETS.length ? name : `${name}@${missing.join("+")}`;
      const segments = files.get(file) ?? files.set(file, new Map()).get(file)!;
      if (!segments.has(key)) segments.set(key, { text, kind });
    }
    return text;
  });
  const dir = path.join(work, "src", module);
  for (const [file, segments] of files) {
    fs.mkdirSync(dir, { recursive: true });
    const body = [...segments.values()].map((s, i) => `@@${i + 1} ${s.kind}\n${s.text}`).join("\n");
    fs.writeFileSync(path.join(dir, `${file}.txt`), `${body}\n`);
    total += segments.size;
    chars += body.length;
  }
}

for (const m of MODULE_SOURCES) {
  if (only.length && !only.includes(m.slug)) continue;
  write(m.slug, "_module", `modules/${m.slug}.json`, (map) => {
    mapModuleHead(m, map);
    for (const t of exerciseTests(m.assignment?.challenges)) map(t.text, t.kind);
  });
  for (const l of m.lessons)
    write(m.slug, l.id, `lessons/${l.id}.json`, (map) => {
      mapLesson(l, map);
      for (const t of exerciseTests(l.exercises)) map(t.text, t.kind);
    });
}
console.log(`글 ${total}개, ${chars}자`);
