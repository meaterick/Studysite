import assert from "node:assert/strict";
import { test } from "node:test";
import { CONCEPTS, CORE_PATH, MODULES, courseDocuments, getLesson, getModule, modulesOfTrack, prerequisitesOf } from "../../src/content/course";
import { FIELDS, fieldOfModule, unmappedModules } from "../../src/content/catalog";
import { parseMarkdownUncached } from "../../src/content/markdown";
import { searchCatalog } from "../../src/content/searchIndex";
import { learningField } from "../../src/content/fields";
import { CAPSTONE_PLAN, CAPSTONE_PLAN_HREF } from "../../src/content/curriculum/capstone-plan";
import { SCHEDULE } from "../../src/content/curriculum/schedule";
import { emptyRecord, readLessonState } from "../../src/lib/learningStore";
import { MODULE_FIELD_MAP } from "../../src/lib/routes";
import { canOpenLesson, moduleStatus } from "../../src/lib/study";

function prerequisites(id: string) {
  const lesson = getLesson(id);
  assert.ok(lesson, `Missing lesson ${id}`);
  return prerequisitesOf(lesson).map((l) => l.id).sort();
}

test("explicit optional prerequisites replace the unrelated mod-wide fallback", () => {
  assert.deepEqual(prerequisites("mle-map"), ["bayes", "likelihood-entropy"]);
  assert.deepEqual(prerequisites("gd-convergence"), ["gradient-descent", "rank-eigen"]);
  assert.deepEqual(prerequisites("entropy-kl"), ["likelihood-entropy"]);
  assert.deepEqual(prerequisites("naive-bayes"), ["baselines", "bayes"]);
  assert.ok(prerequisites("model-evaluation-stats").includes("statistical-inference"));
  assert.ok(prerequisites("loss-likelihood").includes("likelihood-entropy"));
});

test("optional lessons without requires still use the mod core fallback", () => {
  const lesson = getLesson("cnn-architectures")!;
  assert.equal(lesson.requires, undefined);
  assert.deepEqual(prerequisites(lesson.id), getModule(lesson.module)!.lessons.filter((l) => l.tier === "core").map((l) => l.id).sort());
});

test("optional tracks without standalone courses have explicit preparation guidance", () => {
  for (const mod of MODULES.filter((m) => m.trackInfo.optional && !m.trackInfo.standalone)) {
    for (const lesson of mod.lessons) {
      assert.ok(lesson.requires?.length, lesson.id);
      assert.ok(prerequisitesOf(lesson).length, lesson.id);
    }
  }
});

test("optional tracks stay out of the required path, schedule and course documents", () => {
  const optional = MODULES.filter((m) => m.trackInfo.optional);
  assert.deepEqual([...new Set(optional.map((m) => m.track))], ["devtools", "extension", "electromagnetism", "embedded"]);
  const docs = new Set(courseDocuments().map((d) => d.path));
  for (const mod of optional) {
    if (!mod.trackInfo.standalone) assert.ok(mod.lessons.every((l) => l.tier !== "core"), mod.slug);
    assert.ok(mod.lessons.every((l) => !l.concepts?.length), mod.slug);
    assert.ok(!SCHEDULE.some((w) => w.modules.includes(mod.slug)), mod.slug);
    assert.ok(!docs.has(`/course/${mod.slug}.md`), mod.slug);
    for (const l of mod.lessons) assert.ok(!CORE_PATH.some((c) => c.id === l.id), l.id);
  }
});

test("electromagnetism has a beginner entry point and sequential prerequisites within the field", () => {
  assert.equal(learningField("electromagnetism").standalone, true);
  const modules = modulesOfTrack("electromagnetism");
  assert.deepEqual(modules.map((m) => m.slug), ["electrostatics-basics", "dc-circuit-basics", "magnetism-induction"]);
  const lessons = modules.flatMap((m) => m.lessons.filter((l) => l.tier === "core"));
  assert.deepEqual(lessons.map((lesson) => lesson.id), [
    "electric-charge", "electric-field", "electric-potential", "electric-current", "electrical-resistance",
    "ohms-law", "dc-circuits", "magnetic-field", "electromagnetic-induction", "electromagnetic-waves",
  ]);
  assert.equal(lessons[0].id, "electric-charge");
  assert.deepEqual(prerequisites(lessons[0].id), []);
  for (const [index, lesson] of lessons.slice(1).entries()) {
    assert.deepEqual(prerequisites(lesson.id), [lessons[index].id]);
  }

  const start = moduleStatus(modules[0], emptyRecord(), "lock");
  assert.equal(start.currentLesson?.id, "electric-charge");
  assert.equal(canOpenLesson(start, "electric-charge", false), true);

  const record = emptyRecord();
  for (const lesson of lessons) {
    record.lessons[lesson.id] = { ...readLessonState(record, lesson.id), completedAt: "2026-12-06T00:00:00Z" };
  }
  for (const courseModule of modules) {
    assert.ok(courseModule.checkpoint, courseModule.slug);
    assert.ok(courseModule.lessons.some((lesson) => lesson.experiment), courseModule.slug);
    assert.equal(moduleStatus(courseModule, record, "lock").coreDone, true, courseModule.slug);
  }
  assert.deepEqual(prerequisites("capacitance"), ["electric-potential"]);
  assert.deepEqual(prerequisites("rc-charging"), ["capacitance", "dc-circuits"]);
  assert.deepEqual(prerequisites("magnetic-force"), ["magnetic-field"]);
});

test("embedded has a beginner entry point, sequential prerequisites, and hands-on experiments", () => {
  assert.equal(learningField("embedded").standalone, true);
  const modules = modulesOfTrack("embedded");
  assert.deepEqual(modules.map((m) => m.slug), [
    "embedded-foundations",
    "embedded-architecture",
    "gpio-interrupts-timers",
    "serial-communication-buses",
    "rtos-realtime-reliability",
  ]);
  const lessons = modules.flatMap((m) => m.lessons.filter((l) => l.tier === "core"));
  assert.deepEqual(lessons.map((lesson) => lesson.id), [
    "embedded-intro-first-steps",
    "digital-voltage-binary-basics",
    "gpio-electrical-io",
    "binary-fixed-width-bits",
    "embedded-systems-mcu",
    "embedded-c-pointers-structs",
    "mmio-registers-volatile",
    "interrupts-nvic-concurrency",
    "timers-pwm-control",
    "adc-sampling-sensors",
    "uart-async-serial",
    "spi-sync-bus",
    "i2c-open-drain-bus",
    "superloop-fsm-rtos",
    "realtime-scheduling-sync",
    "watchdog-power-reliability",
  ]);
  assert.deepEqual(prerequisites(lessons[0].id), []);
  for (const [index, lesson] of lessons.slice(1).entries()) {
    assert.deepEqual(prerequisites(lesson.id), [lessons[index].id]);
  }

  const start = moduleStatus(modules[0], emptyRecord(), "lock");
  assert.equal(start.currentLesson?.id, "embedded-intro-first-steps");
  assert.equal(canOpenLesson(start, "embedded-intro-first-steps", false), true);

  const record = emptyRecord();
  for (const lesson of lessons) {
    record.lessons[lesson.id] = { ...readLessonState(record, lesson.id), completedAt: "2026-12-12T00:00:00Z" };
  }
  for (const courseModule of modules) {
    assert.ok(courseModule.checkpoint, courseModule.slug);
    assert.ok(courseModule.lessons.some((lesson) => lesson.experiment), courseModule.slug);
    assert.equal(moduleStatus(courseModule, record, "lock").coreDone, true, courseModule.slug);
  }
  assert.deepEqual(prerequisites("fixed-point-arithmetic"), ["binary-fixed-width-bits"]);
  assert.deepEqual(prerequisites("dma-zero-copy"), ["adc-sampling-sensors", "interrupts-nvic-concurrency"]);
  assert.deepEqual(prerequisites("protocol-selection-checksum"), ["i2c-open-drain-bus"]);
  assert.deepEqual(prerequisites("response-time-analysis-edf"), ["realtime-scheduling-sync"]);
});

test("nested lists stay under their item and the outer numbering continues", () => {
  assert.deepEqual(parseMarkdownUncached("1. a\n   - a1\n   - a2\n2. b\n3. c"), [
    { type: "list", ordered: true, items: ["a"] },
    { type: "list", ordered: false, items: ["a1", "a2"], nested: true },
    { type: "list", ordered: true, items: ["b", "c"], start: 2 },
  ]);
  assert.deepEqual(parseMarkdownUncached("- a\n  - a1\n- b"), [
    { type: "list", ordered: false, items: ["a"] },
    { type: "list", ordered: false, items: ["a1"], nested: true },
    { type: "list", ordered: false, items: ["b"] },
  ]);
});

test("the Python track keeps only Python lessons; Git and Jupyter live in the standalone devtools track", () => {
  assert.equal(getModule("python-objects-tools")!.trackInfo.title, "Python");
  assert.equal(learningField("devtools").standalone, true);
  const devtoolsModules = modulesOfTrack("devtools");
  assert.deepEqual(devtoolsModules.map((m) => m.slug), ["git-jupyter"]);
  const coreLessons = devtoolsModules[0].lessons.filter((l) => l.tier === "core");
  assert.deepEqual(coreLessons.map((l) => l.id), [
    "terminal-cli-basics",
    "git-basics",
    "git-branches-github",
    "notebooks-reproducibility",
  ]);
  assert.equal(devtoolsModules[0].assignment?.key, "git-workflow-repro");
  assert.deepEqual(prerequisites(coreLessons[0].id), []);
  for (const [index, lesson] of coreLessons.slice(1).entries()) {
    assert.deepEqual(prerequisites(lesson.id), [coreLessons[index].id]);
  }
  for (const id of ["git-basics", "notebooks-reproducibility"]) {
    const lesson = getLesson(id)!;
    assert.equal(lesson.module, "git-jupyter");
    assert.equal(getModule(lesson.module)!.track, "devtools");
  }
  for (const mod of MODULES.filter((m) => m.track === "programming")) {
    assert.ok(!mod.lessons.some((l) => l.id === "git-basics" || l.id === "notebooks-reproducibility"), mod.slug);
  }
});

test("resolved lesson prerequisites contain no missing references or cycles", () => {
  const visiting = new Set<string>();
  const done = new Set<string>();
  function visit(id: string) {
    if (done.has(id)) return;
    assert.ok(!visiting.has(id), `Prerequisite cycle at ${id}`);
    visiting.add(id);
    const lesson = getLesson(id)!;
    for (const required of lesson.requires ?? []) assert.ok(getLesson(required), `${id} -> ${required}`);
    for (const required of prerequisitesOf(lesson)) visit(required.id);
    visiting.delete(id);
    done.add(id);
  }
  for (const mod of MODULES) for (const lesson of mod.lessons) visit(lesson.id);
});

test("concept numbering follows prerequisites while keeping IDs and the core lesson order", () => {
  assert.equal(CONCEPTS.length, 78);
  assert.equal(CONCEPTS.find((c) => c.id === "functions-scope")!.order, 7);
  assert.equal(CONCEPTS.find((c) => c.id === "mutability-copy")!.order, 8);
  assert.ok(CORE_PATH.findIndex((l) => l.id === "functions-scope") < CORE_PATH.findIndex((l) => l.id === "mutability-copy"));
  for (const concept of CONCEPTS) {
    for (const id of concept.requires) assert.ok(CONCEPTS.find((c) => c.id === id)!.order < concept.order, `${concept.id} -> ${id}`);
  }
});

test("capstone preparation link points to capstone-design #capstone-plan heading and matches milestone weeks", () => {
  assert.equal(CAPSTONE_PLAN_HREF, "/learn/llm/capstone-project/capstone-design#capstone-plan");
  const capstoneDesign = getLesson("capstone-design");
  assert.ok(capstoneDesign, "Missing capstone-design lesson");
  assert.ok(
    capstoneDesign.learn.some((b) => b.type === "heading" && b.id === "capstone-plan"),
    "capstone-design must define explicit {#capstone-plan} heading anchor"
  );
  for (const week of SCHEDULE.filter((w) => w.milestone)) {
    assert.equal(CAPSTONE_PLAN.find((step) => step.week === week.week)?.title, week.milestone);
  }
  assert.equal(CAPSTONE_PLAN.at(-1)?.week, 16);
});

test("fields and tracks share their displayed names", () => {
  for (const mod of MODULES) assert.equal(learningField(mod.track).title, mod.trackInfo.title);
});

test("assignment summaries describe self-checking instead of promising operator grades", () => {
  for (const mod of MODULES) {
    if (mod.assignment) assert.doesNotMatch(mod.assignment.summary, /점수 대신 피드백|채점 기준|항목들만 채점/, mod.slug);
  }
});

test("equal 9-field catalog covers every module uniquely without orphans and stays synced with MODULE_FIELD_MAP", () => {
  assert.equal(FIELDS.length, 9);
  assert.deepEqual(unmappedModules(), []);
  const seen = new Set<string>();
  for (const field of FIELDS) {
    assert.ok(field.modules.length > 0, `empty field ${field.slug}`);
    for (const mod of field.modules) {
      assert.ok(getModule(mod.slug), `unknown module ${mod.slug} in field ${field.slug}`);
      assert.equal(seen.has(mod.slug), false, `duplicate module ${mod.slug}`);
      seen.add(mod.slug);
      assert.equal(fieldOfModule(mod.slug)?.slug, field.slug);
      assert.equal(MODULE_FIELD_MAP[mod.slug], field.slug, `MODULE_FIELD_MAP out of sync for ${mod.slug}`);
    }
  }
  assert.equal(seen.size, MODULES.length);
  assert.equal(Object.keys(MODULE_FIELD_MAP).length, MODULES.length);
});

test("catalog search finds Korean and English topics across all fields", () => {
  const uart = searchCatalog("UART");
  assert.ok(uart.some((hit) => hit.fieldSlug === "embedded"), "finds embedded UART lesson");
  const backprop = searchCatalog("역전파");
  assert.ok(backprop.some((hit) => hit.fieldSlug === "dl"), "finds DL backprop");
  const ohm = searchCatalog("옴의 법칙");
  assert.ok(ohm.some((hit) => hit.fieldSlug === "electromagnetism"), "finds electromagnetism Ohm's law");
});
