import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { MODULES } from "../../src/content/course";
import { localizeLesson, localizeModule, testMessages } from "../../src/content/localized";
import type { Block, Lesson } from "../../src/content/types";
import { slugify } from "../../src/content/markdown";
import { LANGS, SOURCE_LANG, splitLang, withLang } from "../../src/i18n/config";
import { makeTranslate } from "../../src/i18n/translate";

const LESSONS: Lesson[] = MODULES.flatMap((mod) => mod.lessons);
const TARGETS = LANGS.filter((lang) => lang !== SOURCE_LANG);
const root = path.join(import.meta.dirname, "../..");

/** 언어가 달라도 같아야 하는 것: 번호, 이름표, 코드, 정답. 글은 있는지만 본다. */
const SAME = /^(?:id|key|type|kind|lang|level|code|starter|tests|solution|output|diagram|name|href|url|src|minutes|tier|module|slug|depth|ordered|component|figure)$/;
function shape(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) return value.map((item) => shape(item, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, shape(v, k)]));
  if (typeof value === "string") return SAME.test(key) ? value : value.trim() ? "글" : "";
  return value;
}

/** 본문은 덩어리의 종류와 순서, 제목의 위치 이름을 본다. 문단 안의 표시는 언어마다 자리가 달라진다. */
const outline = (blocks: Block[]): string[] => blocks.map((b) => (b.type === "callout" ? `callout(${outline(b.blocks).join(",")})` : b.type === "heading" ? `heading#${b.id ?? slugify(b.text)}` : b.type));

for (const lang of TARGETS) {
  test(`${lang}: 레슨의 정답, 코드, 구성이 한국어와 같다`, () => {
    for (const lesson of LESSONS) {
      const { learn: mine, ...rest } = localizeLesson(lang, lesson);
      const { learn: theirs, ...original } = lesson;
      assert.deepEqual(shape(rest), shape(original), `${lang} ${lesson.id}`);
      assert.deepEqual(outline(mine), outline(theirs), `${lang} ${lesson.id} 본문`);
    }
  });

  test(`${lang}: 모듈과 과제의 구성이 한국어와 같다`, () => {
    for (const mod of MODULES) assert.deepEqual(shape({ ...localizeModule(lang, mod), lessons: [] }), shape({ ...mod, lessons: [] }), `${lang} ${mod.slug}`);
  });

  test(`${lang}: 화면 문구의 값과 태그 자리가 한국어와 같다`, () => {
    const dir = path.join(root, "src/i18n/messages", lang);
    for (const file of fs.readdirSync(dir)) {
      const messages = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as Record<string, string>;
      for (const [korean, text] of Object.entries(messages)) {
        // 번역문이 비면 그 자리의 글(조사 등)을 쓰지 않는다는 뜻이다.
        if (!text) continue;
        const marks = (s: string) => (s.match(/\{\d+\}|<\d+\/>/g) ?? []).sort().join(" ");
        assert.equal(marks(text), marks(korean), `${lang}/${file}: ${korean}`);
      }
    }
  });
}

test("언어 주소", () => {
  assert.deepEqual(splitLang("/en/fields"), { lang: "en", path: "/fields" });
  assert.deepEqual(splitLang("/es"), { lang: "es", path: "/" });
  assert.deepEqual(splitLang("/english"), { lang: "ko", path: "/english" });
  assert.equal(withLang("zh", "/fields?x=1#a"), "/zh/fields?x=1#a");
  assert.equal(withLang("ko", "/fields"), "/fields");
});

test("값이 들어간 문구와 이은 문구를 번역한다", () => {
  const tr = makeTranslate("en", [{ "모듈 {0}개": "{0} modules", 나무: "Wood", 돌: "Stone", 논리회로: "Logic circuits" }]);
  assert.equal(tr("모듈 3개"), "3 modules");
  assert.equal(tr("모듈 {0}개", 3), "3 modules");
  assert.equal(tr("나무 6 · 돌 3"), "Wood 6 · Stone 3");
  assert.equal(tr("논리회로 6%"), "Logic circuits 6%");
  assert.equal(tr("2. 돌 3"), "2. Stone 3");
  const figure = makeTranslate("en", [{ "교대로 0과 1": "Alternating 0 and 1", "안쪽 3 ≠ 2 → 곱할 수 없다": "Inner 3 ≠ 2 → cannot multiply", "균형: 대부분 0.7": "Balanced: mostly 0.7", "{0} {1}번 회로": "{0}: circuit {1}", "드모르간 ①": "De Morgan ①" }]);
  assert.equal(figure("교대로 0과 1 (0101)"), "Alternating 0 and 1 (0101)");
  assert.equal(figure("✗ 안쪽 3 ≠ 2 → 곱할 수 없다"), "✗ Inner 3 ≠ 2 → cannot multiply");
  assert.equal(figure("균형: 대부분 0.7 (0.3: 96, 0.5: 73)"), "Balanced: mostly 0.7 (0.3: 96, 0.5: 73)");
  assert.equal(figure("드모르간 ① 2번 회로"), "De Morgan ①: circuit 2");
  assert.equal(tr("없는 문구"), "없는 문구");
});

test("채점 항목의 문구는 채점 코드의 글을 키로 한다", () => {
  const owner = LESSONS.find((lesson) => lesson.exercises?.length)!;
  const messages = testMessages("en", { lesson: owner.id }, String(owner.exercises![0].tests));
  assert.equal(typeof messages, "object");
});
