import assert from "node:assert/strict";
import { test } from "node:test";
import { CONCEPTS, CORE_PATH, MODULES, courseDocuments, getLesson, getModule, modulesOfTrack, prerequisitesOf } from "../../src/content/course";
import { learningField } from "../../src/content/fields";
import { CAPSTONE_PLAN, CAPSTONE_PLAN_HREF } from "../../src/content/curriculum/capstone-plan";
import { SCHEDULE } from "../../src/content/curriculum/schedule";
import { emptyRecord, readLessonState } from "../../src/lib/learningStore";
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
  assert.deepEqual([...new Set(optional.map((m) => m.track))], ["devtools", "extension", "electromagnetism"]);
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
  assert.deepEqual(modules.map((m) => m.slug), [
    "electrostatics-basics", "dc-circuit-basics", "magnetism-induction", "ac-circuit-basics", "electromagnetic-field-laws",
  ]);
  const introductoryLessons = modules.slice(0, 3).flatMap((m) => m.lessons.filter((l) => l.tier === "core"));
  const lessons = modules.flatMap((m) => m.lessons.filter((l) => l.tier === "core"));
  assert.deepEqual(introductoryLessons.map((lesson) => lesson.id), [
    "electric-charge", "electric-field", "electric-potential", "electric-current", "electrical-resistance",
    "ohms-law", "dc-circuits", "magnetic-field", "electromagnetic-induction", "electromagnetic-waves",
  ]);
  assert.deepEqual(prerequisites(introductoryLessons[0].id), []);
  for (const [index, lesson] of introductoryLessons.slice(1).entries()) {
    assert.deepEqual(prerequisites(lesson.id), [introductoryLessons[index].id]);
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
  assert.deepEqual(prerequisites("ac-waveforms"), ["dc-circuits", "electromagnetic-induction"]);
  assert.deepEqual(prerequisites("ac-reactance"), ["ac-waveforms", "capacitance"]);
  assert.deepEqual(prerequisites("rc-low-pass"), ["ac-reactance"]);
  assert.deepEqual(prerequisites("series-resonance"), ["rc-low-pass"]);
  assert.deepEqual(prerequisites("electric-flux"), ["electric-field", "electromagnetic-induction"]);
  assert.deepEqual(prerequisites("gauss-law"), ["electric-flux"]);
  assert.deepEqual(prerequisites("ampere-maxwell"), ["gauss-law", "magnetic-field"]);
  assert.deepEqual(prerequisites("maxwell-waves"), ["ampere-maxwell", "electromagnetic-waves"]);
});

test("the Python track keeps only Python lessons; Git and Jupyter live in the devtools track", () => {
  assert.equal(getModule("python-objects-tools")!.trackInfo.title, "Python");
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

test("capstone preparation links outside locked lessons and matches milestone weeks", () => {
  const status = moduleStatus(getModule("capstone-project")!, emptyRecord(), "lock");
  assert.equal(canOpenLesson(status, "capstone-design", false), false);
  assert.equal(CAPSTONE_PLAN_HREF, "/curriculum/details#capstone-plan");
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
