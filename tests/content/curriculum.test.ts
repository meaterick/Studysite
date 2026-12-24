import assert from "node:assert/strict";
import { test } from "node:test";
import { CONCEPTS, CORE_PATH, MODULES, courseDocuments, getLesson, getModule, modulesOfTrack, prerequisitesOf } from "../../src/content/course";
import { FIELDS, fieldOfModule, unmappedModules } from "../../src/content/catalog";
import { parseMarkdownUncached } from "../../src/content/markdown";
import { searchCatalog } from "../../src/content/searchIndex";
import { learningField } from "../../src/content/fields";
import { CAPSTONE_PLAN, CAPSTONE_PLAN_HREF } from "../../src/content/curriculum/capstone-plan";
import { SCHEDULE } from "../../src/content/curriculum/schedule";
import { average, diskOrder, faultCount, headMovement, scheduleMetrics, simulateRace, simulateReplacement, simulateSchedule, type DiskAlgo, type Job, type ReplaceAlgo } from "../../src/components/diagrams/osSimulations";
import {
  LOOP_PROGRAMS,
  boxSize,
  bubblePath,
  closestNode,
  cookieSent,
  corsVerdict,
  diffByIndex,
  diffByKey,
  eventLoopSteps,
  flexWidths,
  pageLoad,
  referenceSteps,
  requestTimeline,
  COOKIE_REQUESTS,
  type CorsCase,
} from "../../src/components/diagrams/webSimulations";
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
  assert.deepEqual([...new Set(optional.map((m) => m.track))], ["devtools", "extension", "electromagnetism", "embedded", "os", "web"]);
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
    "c-language-basics",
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

test("os has a beginner entry point, prerequisites that follow each module, and a hands-on experiment per module", () => {
  assert.equal(learningField("os").standalone, true);
  const modules = modulesOfTrack("os");
  assert.deepEqual(
    modules.map((m) => [m.slug, m.lessons.filter((l) => l.tier === "core").map((l) => l.id)]),
    [
      ["os-foundations", ["os-role-resources", "kernel-mode-system-calls", "interrupts-timer-preemption"]],
      ["processes-threads", ["process-states-context-switch", "process-creation-fork-exec", "threads-parallel-speedup"]],
      ["cpu-scheduling", ["scheduling-metrics-sjf", "round-robin-priority", "mlfq-scheduler"]],
      ["synchronization-deadlock", ["race-conditions-critical-section", "locks-mutex-spinlock", "semaphores-condition-variables", "deadlock-bankers"]],
      ["memory-management", ["address-translation-fragmentation", "paging-tlb", "demand-paging-faults", "page-replacement-thrashing"]],
      ["storage-file-systems", ["storage-io-disk-scheduling", "files-directories-inodes", "file-allocation-blocks", "crash-consistency-journaling"]],
    ],
  );
  // 모듈 안에서는 바로 앞 핵심 레슨이 선수 레슨이다. 모듈의 첫 레슨은 바로 앞 모듈이 아니라 내용상 필요한 레슨을 가리킨다.
  const lessons = modules.flatMap((m) => m.lessons.filter((l) => l.tier === "core"));
  for (const courseModule of modules) {
    const core = courseModule.lessons.filter((l) => l.tier === "core");
    for (const [index, lesson] of core.slice(1).entries()) assert.deepEqual(prerequisites(lesson.id), [core[index].id], lesson.id);
  }
  assert.deepEqual(modules.map((m) => prerequisites(m.lessons[0].id)), [
    [],
    ["interrupts-timer-preemption"],
    ["process-states-context-switch"],
    ["threads-parallel-speedup"],
    ["process-creation-fork-exec"],
    ["process-creation-fork-exec"],
  ]);

  const start = moduleStatus(modules[0], emptyRecord(), "lock");
  assert.equal(start.currentLesson?.id, "os-role-resources");
  assert.equal(canOpenLesson(start, "os-role-resources", false), true);

  const record = emptyRecord();
  for (const lesson of lessons) {
    record.lessons[lesson.id] = { ...readLessonState(record, lesson.id), completedAt: "2026-12-24T00:00:00Z" };
  }
  for (const courseModule of modules) {
    assert.ok(courseModule.checkpoint, courseModule.slug);
    assert.ok(courseModule.lessons.some((lesson) => lesson.experiment), courseModule.slug);
    assert.equal(moduleStatus(courseModule, record, "lock").coreDone, true, courseModule.slug);
  }
  assert.equal(modules.at(-1)?.assignment?.key, "mini-os-simulator");
  assert.deepEqual(prerequisites("linux-process-observation"), ["threads-parallel-speedup"]);
  assert.deepEqual(prerequisites("linux-fair-scheduling"), ["mlfq-scheduler"]);
  assert.deepEqual(prerequisites("readers-writers-lock"), ["deadlock-bankers"]);
  assert.deepEqual(prerequisites("multilevel-page-tables"), ["paging-tlb"]);
  assert.deepEqual(prerequisites("virtualization-containers"), ["demand-paging-faults", "files-directories-inodes"]);
});

test("os experiments reproduce the textbook results quoted in the lessons", () => {
  const wait = (jobs: Job[], algo: Parameters<typeof simulateSchedule>[1], quantum = 4) =>
    average(scheduleMetrics(jobs, simulateSchedule(jobs, algo, quantum)).map((m) => m.waiting));
  const convoy: Job[] = [{ id: "P1", arrival: 0, burst: 24 }, { id: "P2", arrival: 0, burst: 3 }, { id: "P3", arrival: 0, burst: 3 }];
  assert.equal(wait(convoy, "FCFS"), 17);
  assert.equal(wait(convoy, "SJF"), 3);
  assert.ok(Math.abs(wait(convoy, "RR", 4) - 17 / 3) < 1e-9);
  const arrivals: Job[] = [{ id: "P1", arrival: 0, burst: 8 }, { id: "P2", arrival: 1, burst: 4 }, { id: "P3", arrival: 2, burst: 9 }, { id: "P4", arrival: 3, burst: 5 }];
  assert.equal(wait(arrivals, "SRTF"), 6.5);
  assert.equal(wait(arrivals, "SJF"), 7.75);

  const counter = (...args: Parameters<typeof simulateRace>) => simulateRace(...args).at(-1)?.counter;
  assert.equal(counter("A가 끝난 뒤 B", false), 2);
  assert.equal(counter("A가 읽은 직후 B로 전환", false), 1);
  assert.equal(counter("한 단계씩 번갈아", false), 1);
  for (const order of ["A가 끝난 뒤 B", "A가 읽은 직후 B로 전환", "한 단계씩 번갈아"] as const) assert.equal(counter(order, true), 2, order);

  const faults = (refs: number[], frames: number) =>
    (["FIFO", "LRU", "Clock", "OPT"] as ReplaceAlgo[]).map((algo) => faultCount(simulateReplacement(refs, frames, algo)));
  const belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  assert.deepEqual(faults(belady, 3), [9, 10, 9, 7]);
  assert.deepEqual(faults(belady, 4), [10, 8, 10, 6]);
  assert.deepEqual(faults([7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], 3), [15, 12, 14, 9]);

  const requests = [98, 183, 37, 122, 14, 124, 65, 67];
  const moved = (algo: DiskAlgo, upward: boolean) => headMovement(53, diskOrder(requests, 53, algo, upward));
  assert.deepEqual([moved("FCFS", false), moved("SSTF", false), moved("SCAN", false), moved("SCAN", true), moved("C-LOOK", true)], [640, 236, 236, 331, 322]);
});

test("web has a beginner entry point, core lessons that build only on earlier core lessons, and a project", () => {
  assert.equal(learningField("web").standalone, true);
  const modules = modulesOfTrack("web");
  assert.deepEqual(
    modules.map((m) => [m.slug, m.lessons.filter((l) => l.tier === "core").map((l) => l.id)]),
    [
      ["web-page-basics", ["browser-request-render", "html-structure-semantics", "css-selectors-cascade", "css-box-model", "css-flex-grid"]],
      ["javascript-basics", ["js-values-variables", "js-control-flow", "js-functions-scope", "js-arrays", "js-objects-references", "js-errors-debugging"]],
      ["dom-events", ["dom-select-update", "events-listeners", "list-rendering-delegation", "forms-validation"]],
      ["async-network", ["event-loop-timers", "promises-async-await", "http-json-api", "fetch-loading-errors"]],
      ["web-app-structure", ["state-driven-render", "pure-functions-modules", "ui-components", "web-unit-tests"]],
      ["web-security", ["xss-escaping", "cookies-sessions", "same-origin-cors", "csrf-safe-requests"]],
    ],
  );
  const learned = new Set<string>();
  for (const lesson of modules.flatMap((m) => m.lessons.filter((l) => l.tier === "core"))) {
    const needed = prerequisites(lesson.id);
    assert.equal(needed.length === 0, learned.size === 0, `${lesson.id}: only the first lesson has no prerequisite`);
    for (const id of needed) assert.ok(learned.has(id), `${lesson.id} -> ${id}`);
    learned.add(lesson.id);
  }

  const record = emptyRecord();
  for (const id of learned) record.lessons[id] = { ...readLessonState(record, id), completedAt: "2026-12-24T00:00:00Z" };
  for (const courseModule of modules) {
    assert.ok(courseModule.checkpoint, courseModule.slug);
    assert.ok(courseModule.lessons.some((lesson) => lesson.experiment), courseModule.slug);
    assert.equal(moduleStatus(courseModule, record, "lock").coreDone, true, courseModule.slug);
    for (const lesson of courseModule.lessons) assert.ok(lesson.exercises?.length, `${lesson.id}: every web lesson has a lab`);
  }
  assert.equal(modules.at(-1)?.assignment?.key, "web-todo-app");
});

test("core lessons never require an optional lesson", () => {
  for (const mod of MODULES) {
    for (const lesson of mod.lessons) if (lesson.tier === "core") for (const p of prerequisitesOf(lesson)) assert.equal(p.tier, "core", `${lesson.id} -> ${p.id}`);
  }
});

test("web experiments follow the rules quoted in the lessons", () => {
  // <head>의 스크립트는 첫 화면을 막고, defer는 막지 않는다. 살아 있는 연결은 왕복 두 번과 DNS를 아낀다.
  const load = { rtt: 50, script: 300, defer: false, connected: false };
  const blocked = pageLoad(load);
  const deferred = pageLoad({ ...load, defer: true });
  assert.equal(blocked.firstPaint, blocked.ready);
  assert.equal(deferred.ready, blocked.ready);
  assert.ok(deferred.firstPaint <= blocked.firstPaint - load.script);
  assert.equal(blocked.html - pageLoad({ ...load, connected: true }).html, 20 + 2 * load.rtt);

  assert.deepEqual(boxSize({ width: 200, padding: 20, border: 5, sizing: "content-box" }), { content: 200, box: 250 });
  assert.deepEqual(boxSize({ width: 200, padding: 20, border: 5, sizing: "border-box" }), { content: 150, box: 200 });

  const items = (grow: number[], shrink = [1, 1, 1]) => [80, 120, 160].map((basis, i) => ({ basis, grow: grow[i], shrink: shrink[i] }));
  assert.deepEqual(flexWidths(480, 0, items([0, 0, 0])), [80, 120, 160]);
  assert.deepEqual(flexWidths(480, 0, items([1, 1, 1])), [120, 160, 200]);
  assert.deepEqual(flexWidths(480, 0, items([1, 0, 2])), [120, 120, 240]);
  assert.deepEqual(flexWidths(270, 0, items([1, 1, 1])), [60, 90, 120], "줄어드는 너비는 기준 너비에 비례한다");
  assert.deepEqual(flexWidths(300, 0, items([0, 0, 0], [0, 1, 0])), [80, 60, 160]);

  assert.equal(referenceSteps("assign").result, 'a.name은 "준호", a.tags는 ["웹", "CSS"]');
  assert.equal(referenceSteps("spread").result, 'a.name은 "민지", a.tags는 ["웹", "CSS"]');
  assert.equal(referenceSteps("deep").result, 'a.name은 "민지", a.tags는 ["웹"]');

  assert.deepEqual(bubblePath("button", null), ["button", "li", "ul", "body"]);
  assert.deepEqual(bubblePath("button", "li"), ["button", "li"]);
  assert.equal(closestNode("span", "button"), null);
  assert.equal(closestNode("button", "li"), "li");

  const total = (limit: number) => Math.max(...requestTimeline([300, 200, 400], limit).map((r) => r.end));
  assert.deepEqual([total(1), total(2), total(3)], [900, 600, 400]);

  const foods = ["우유", "빵", "달걀"];
  assert.deepEqual(diffByIndex(foods, ["버터", ...foods]), { created: 1, removed: 0, updated: 3, moved: 0 });
  assert.deepEqual(diffByKey(foods, ["버터", ...foods]), { created: 1, removed: 0, updated: 0, moved: 0 });
  assert.deepEqual(diffByKey(foods, ["달걀", "우유", "빵"]), { created: 0, removed: 0, updated: 0, moved: 1 });

  const sent = (sameSite: "Strict" | "Lax" | "None", secure = true) => COOKIE_REQUESTS.map((r) => cookieSent({ sameSite, secure }, r));
  assert.deepEqual(sent("Strict"), [true, false, false, false]);
  assert.deepEqual(sent("Lax"), [true, true, false, false]);
  assert.deepEqual(sent("None"), [true, true, true, true]);
  assert.deepEqual(sent("None", false), [false, false, false, false], "Secure가 없으면 저장되지 않는다");

  const cors = (changes: Partial<CorsCase>) => {
    const v = corsVerdict({ sameOrigin: false, method: "GET", json: false, credentials: false, allowOrigin: "없음", allowCredentials: false, allowRest: false, ...changes });
    return [v.preflight, v.sent, v.readable];
  };
  assert.deepEqual(cors({}), [false, true, false], "허락이 없어도 단순한 요청은 서버에 도착한다");
  assert.deepEqual(cors({ allowOrigin: "*" }), [false, true, true]);
  assert.deepEqual(cors({ method: "DELETE", allowOrigin: "*" }), [true, false, false]);
  assert.deepEqual(cors({ method: "POST", json: true, allowOrigin: "*", allowRest: true }), [true, true, true]);
  assert.deepEqual(cors({ credentials: true, allowOrigin: "*", allowCredentials: true }), [false, true, false]);
  assert.deepEqual(cors({ credentials: true, allowOrigin: "이 페이지의 출처", allowCredentials: true }), [false, true, true]);
  assert.deepEqual(cors({ sameOrigin: true, method: "DELETE" }), [false, true, true]);
});

test("the event loop experiment prints in the order the code really runs", async () => {
  for (const [name, { code, ops }] of Object.entries(LOOP_PROGRAMS)) {
    const printed: string[] = [];
    new Function("console", code)({ log: (text: string) => printed.push(text) });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(eventLoopSteps(ops).at(-1)!.output, printed, name);
  }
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

test("equal 11-field catalog covers every module uniquely without orphans and stays synced with MODULE_FIELD_MAP", () => {
  assert.equal(FIELDS.length, 11);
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
  for (const query of ["교착 상태", "TLB", "inode"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "os"), `finds an OS lesson for ${query}`);
  }
  for (const query of ["flexbox", "비동기", "XSS", "CORS"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "web"), `finds a web lesson for ${query}`);
  }
});
