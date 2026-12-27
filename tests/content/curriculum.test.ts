import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { CONCEPTS, CORE_PATH, MODULES, courseDocuments, getLesson, getModule, modulesOfTrack, prerequisitesOf } from "../../src/content/course";
import type { TrackId } from "../../src/content/types";
import { FIELDS, fieldOfModule, unmappedModules } from "../../src/content/catalog";
import { parseMarkdownUncached } from "../../src/content/markdown";
import { searchCatalog } from "../../src/content/searchIndex";
import { getTrack } from "../../src/content/curriculum/tracks";
import { CAPSTONE_PLAN, CAPSTONE_PLAN_HREF } from "../../src/content/curriculum/capstone-plan";
import { SCHEDULE } from "../../src/content/curriculum/schedule";
import {
  BUILD_CASES,
  BUILD_STAGES,
  POINTER_START,
  SEARCH_VALUES,
  cacheHits,
  callSteps,
  convertInt,
  copyToBuffer,
  growthCost,
  hashBuckets,
  listSteps,
  pointerAt,
  runPointerStatement,
  searchSteps,
  sortComparisons,
  sortValues,
  structLayout,
  type MemberKind,
  type PointerStatement,
  type SortAlgo,
  type SortInput,
} from "../../src/components/diagrams/cSimulations";
import {
  compareDeclarations,
  contrastRatio,
  easingProgress,
  formBody,
  formFields,
  gridTracks,
  hslToRgb,
  paintOrder,
  pickImage,
  resolveSteps,
  EASINGS,
  type CascadeLayer,
  type CascadeSelector,
  type Declaration,
} from "../../src/components/diagrams/htmlCssSimulations";
import { TRIP, localDays, parseDateText, pipelineWork, recursionSteps, regexFinds, searchCosts, wallClock } from "../../src/components/diagrams/jsSimulations";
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
import { highlightCode } from "../../src/lib/highlight";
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
  assert.deepEqual([...new Set(optional.map((m) => m.track))], ["devtools", "extension", "electromagnetism", "embedded", "os", "html", "javascript", "web", "c", "logic", "architecture"]);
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
  assert.equal(getTrack("electromagnetism").standalone, true);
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
  assert.equal(getTrack("embedded").standalone, true);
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
  assert.equal(getTrack("os").standalone, true);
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

const coreLessons = (track: TrackId) => modulesOfTrack(track).flatMap((m) => m.lessons.filter((l) => l.tier === "core"));

/**
 * 핵심 레슨은 앞의 핵심 레슨만 딛고, 모든 레슨에 실습이 있고, 프로젝트로 끝나는 분야.
 * buildsOn이 없으면 프로그래밍을 처음 배우는 사람도 시작할 수 있고, 있으면 그 분야의 핵심 레슨도 딛는다.
 */
function checkField(track: TrackId, core: [string, string[]][], project: string, buildsOn: TrackId[] = []) {
  assert.equal(getTrack(track).standalone, true);
  const modules = modulesOfTrack(track);
  assert.deepEqual(
    modules.map((m) => [m.slug, m.lessons.filter((l) => l.tier === "core").map((l) => l.id)]),
    core,
  );
  const learned = new Set(buildsOn.flatMap(coreLessons).map((l) => l.id));
  for (const lesson of coreLessons(track)) {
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
    for (const lesson of courseModule.lessons) assert.ok(lesson.exercises?.length, `${lesson.id}: every lesson has a lab`);
  }
  assert.equal(modules.at(-1)?.assignment?.key, project);
}

test("HTML and CSS have a beginner entry point, core lessons that build only on earlier core lessons, and a project", () => {
  checkField(
    "html",
    [
      ["web-page-basics", ["browser-request-render", "html-structure-semantics", "css-selectors-cascade", "css-box-model", "css-flex-grid"]],
      ["html-documents", ["html-text-content", "html-links-paths", "html-images-media", "html-tables", "html-form-inputs", "html-form-validation"]],
      ["css-styling", ["css-colors-contrast", "css-text-fonts", "css-backgrounds-shadows", "css-states-pseudo", "css-variables-calc"]],
      ["css-layout-motion", ["css-flow-sizing", "css-position-stacking", "css-flex-patterns", "css-grid-areas", "css-transitions-animations"]],
    ],
    "html-css-event-page"
  );
});

test("JavaScript has a beginner entry point, core lessons that build only on earlier core lessons, and a project", () => {
  checkField(
    "javascript",
    [
      ["javascript-basics", ["js-values-variables", "js-control-flow", "js-functions-scope", "js-arrays", "js-objects-references", "js-errors-debugging"]],
      ["javascript-data", ["js-strings-unicode", "js-regex", "js-numbers-precision", "js-destructuring-spread", "js-map-set", "js-dates-intl"]],
      ["javascript-patterns", ["js-recursion-trees", "js-higher-order", "js-iterators-generators", "js-search-sort-cost"]],
    ],
    "js-markdown-converter"
  );
});

test("web builds only on the first modules of HTML·CSS and JavaScript, and ends with a project", () => {
  checkField(
    "web",
    [
      ["dom-events", ["dom-select-update", "events-listeners", "list-rendering-delegation", "forms-validation"]],
      ["async-network", ["event-loop-timers", "promises-async-await", "http-json-api", "fetch-loading-errors"]],
      ["web-app-structure", ["state-driven-render", "pure-functions-modules", "ui-components", "web-unit-tests"]],
      ["web-security", ["xss-escaping", "cookies-sessions", "same-origin-cors", "csrf-safe-requests"]],
    ],
    "web-todo-app",
    ["html", "javascript"]
  );
  // 화면에 "두 분야의 1단계까지 마치면 시작할 수 있다"고 안내한다.
  const first = new Set(["web-page-basics", "javascript-basics", ...modulesOfTrack("web").map((m) => m.slug)]);
  for (const lesson of modulesOfTrack("web").flatMap((m) => m.lessons)) {
    for (const p of prerequisitesOf(lesson)) assert.ok(first.has(p.module), `${lesson.id} -> ${p.id}`);
  }
});

test("C has a beginner entry point, core lessons that build only on earlier core lessons, and a project", () => {
  checkField(
    "c",
    [
      ["c-first-steps", ["c-compile-run", "c-variables-types", "c-operators-conversions", "c-control-flow", "c-functions-scope", "c-scanf-input"]],
      ["c-arrays-strings", ["c-arrays", "c-strings", "c-string-functions", "c-line-input"]],
      ["c-pointers", ["c-address-pointer", "c-pointer-array", "c-out-parameters"]],
      ["c-structs-memory", ["c-structs", "c-malloc-free", "c-dynamic-array", "c-linked-list", "c-memory-errors"]],
      ["c-data-structures", ["c-stack-queue", "c-recursion", "c-sorting", "c-binary-search", "c-hash-table"]],
      ["c-programs", ["c-headers-files", "c-file-io", "c-error-handling", "c-debugging-tests"]],
    ],
    "c-ledger"
  );
});

test("logic circuits have a beginner entry point, core lessons that build only on earlier core lessons, and a project", () => {
  checkField(
    "logic",
    [
      ["digital-number-systems", ["digital-signals-bits", "number-base-conversion", "twos-complement", "binary-addition-overflow"]],
      ["logic-gates-boolean-algebra", ["logic-gates-truth-tables", "boolean-expressions-circuits", "boolean-algebra-laws", "canonical-forms-minterms"]],
      ["logic-minimization", ["karnaugh-map-basics", "karnaugh-map-four-variables", "nand-nor-implementation"]],
      ["combinational-circuits", ["half-full-adders", "adder-subtractor-comparator", "decoders-encoders", "multiplexers-demultiplexers", "propagation-delay-hazards"]],
      ["sequential-circuits", ["sr-d-latches", "edge-triggered-flip-flops", "jk-t-flip-flops", "registers-shift-registers", "synchronous-counters"]],
      ["state-machines-memory", ["finite-state-machines", "fsm-circuit-design", "memory-circuits-rom-ram"]],
    ],
    "gate-level-multiplier"
  );
});

test("computer architecture builds only on logic circuits and ends with a project", () => {
  checkField(
    "architecture",
    [
      ["computer-organization-performance", ["computer-components-stored-program", "instruction-cycle", "cpu-performance-equation", "amdahls-law"]],
      ["instruction-set-architecture", ["isa-registers-arithmetic", "memory-load-store", "branches-loops-assembly", "procedure-calls-stack", "instruction-formats-encoding"]],
      ["computer-arithmetic", ["alu-design-flags", "multiplication-division-hardware", "floating-point-ieee754", "floating-point-addition-rounding"]],
      ["processor-datapath-pipeline", ["single-cycle-datapath", "control-unit-design", "pipelining-throughput", "data-hazards-forwarding", "control-hazards-branch-prediction"]],
      ["memory-hierarchy-cache", ["memory-hierarchy-locality", "cache-direct-mapped", "cache-associativity-replacement", "cache-write-policy-amat"]],
      ["io-parallel-architecture", ["io-bus-memory-mapped", "polling-interrupt-dma", "parallelism-flynn-simd", "multicore-cache-coherence"]],
    ],
    "riscv-performance-simulator",
    ["logic"]
  );
});

test("logic and architecture explanations name a choice by its content, not by its position", () => {
  // 화면에서는 문항마다 선택지의 순서를 섞으므로 "첫째 보기"는 다른 선택지를 가리킨다.
  const byPosition = /(첫째|둘째|셋째|넷째|[첫두세네] 번째|마지막) (보기|선택지|식|방법|설명)|(^|\. )(첫째|둘째|셋째|넷째)(와|는|은|의) |앞의 (두|세) (보기|식|방법|설명)/;
  const found = [...modulesOfTrack("logic"), ...modulesOfTrack("architecture")].flatMap((m) =>
    m.lessons.flatMap((l) => l.checks.filter((c) => byPosition.test(c.explanation)).map((c) => `${l.id}:${c.key}`)),
  );
  assert.deepEqual(found, []);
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

test("C experiments follow the rules quoted in the lessons", () => {
  const stage = (name: string) => BUILD_STAGES[BUILD_CASES[name].stage ?? -1];
  assert.deepEqual(["이름 오타", "함수의 본문이 없음", "틀린 계산식"].map(stage), ["컴파일", "링크", "결과 확인"]);

  assert.equal(convertInt(300, "unsigned char").result, 44);
  assert.deepEqual([convertInt(200, "unsigned char").result, convertInt(200, "signed char").result], [200, -56]);
  assert.equal(convertInt(-1, "unsigned int").result, 4294967295);

  const steps = callSteps();
  assert.deepEqual(steps.filter((s) => s.line === 0).map((s) => s.frames.at(-1)!.vars[0].value), [3, 4], "square를 호출할 때마다 n이 새로 만들어진다");
  assert.equal(steps.at(-1)!.output, "25");

  const copied = (text: string, size: number, method: "strcpy" | "snprintf") => copyToBuffer(text, size, method);
  assert.deepEqual([copied("hello", 5, "strcpy").overflow, copied("hello", 6, "strcpy").overflow], [1, 0]);
  assert.equal(copied("hello", 5, "snprintf").cells.map((c) => c.shown).join(""), "hell\\0");
  assert.equal(copied("안녕", 7, "strcpy").needed, 7);

  const pointer = (...statements: PointerStatement[]) => statements.reduce(runPointerStatement, POINTER_START);
  assert.deepEqual(pointer("p = &a;", "p = &b;", "*p = 7;"), { a: 5, b: 7, p: "b", crashed: false });
  assert.equal(pointer("p = NULL;", "*p = 7;").crashed, true);
  assert.deepEqual((["char", "int", "double"] as const).map((kind) => pointerAt(kind, 3).address - pointerAt(kind, 2).address), [1, 4, 8]);
  assert.deepEqual([5, 6, -1].map((i) => [pointerAt("int", i).value, pointerAt("int", i).end]), [[null, true], [null, false], [null, false]]);

  const layout = (...kinds: MemberKind[]) => {
    const { size, padding } = structLayout(kinds.map((kind) => ({ kind, name: kind })));
    return [size, padding];
  };
  assert.deepEqual([layout("char", "double", "char", "int"), layout("double", "int", "char", "char")], [[24, 10], [16, 2]]);

  const copies = (n: number) => (["1개씩", "100개씩", "두 배씩"] as const).map((growth) => growthCost(n, growth).copies);
  assert.deepEqual([copies(500), copies(1000)], [[124_750, 1_000, 511], [499_500, 4_500, 1_023]]);
  assert.equal(growthCost(520, "두 배씩").unused, 504);

  assert.deepEqual(
    (["맨 앞에 삽입", "맨 앞에 삽입(순서가 틀림)", "가운데 삭제", "가운데 삭제(순서가 틀림)"] as const).map((task) => listSteps(task).findIndex((s) => s.error)),
    [-1, 4, -1, 3]
  );

  const sorted = (algo: SortAlgo, input: SortInput, n: number) => {
    const values = sortValues(input, n);
    const result = sortComparisons(algo, values);
    assert.deepEqual(result.sorted, [...values].sort((a, b) => a - b), `${algo}, ${input}`);
    return result.comparisons;
  };
  assert.deepEqual([sorted("선택 정렬", "무작위", 100), sorted("선택 정렬", "무작위", 1000)], [4_950, 499_500]);
  assert.deepEqual([sorted("병합 정렬", "무작위", 100), sorted("병합 정렬", "무작위", 1000)], [541, 8_707]);
  assert.deepEqual([sorted("삽입 정렬", "이미 정렬됨", 1000), sorted("퀵 정렬", "이미 정렬됨", 1000)], [999, 499_500]);
  assert.equal(new Set((["무작위", "이미 정렬됨", "거꾸로"] as const).map((input) => sorted("선택 정렬", input, 1000))).size, 1);

  const search = (target: number) => searchSteps(SEARCH_VALUES, target);
  assert.equal(Math.max(...SEARCH_VALUES.map((v) => search(v).steps.length)), 4);
  assert.deepEqual([search(3).steps.length, search(77).steps.length, SEARCH_VALUES.length], [4, 4, 15]);
  assert.equal(SEARCH_VALUES.findIndex((v) => v > 40), 8);

  const words = ["stop", "pots", "spot", "tops", "listen", "silent", "apple", "pear", "grape", "melon", "peach", "plum"];
  const buckets = (count: number, kind: "문자 코드의 합" | "31을 곱하며 더하기") => {
    const { longest, average: mean } = hashBuckets(words, count, kind);
    return [longest, mean.toFixed(2)];
  };
  assert.deepEqual([buckets(8, "문자 코드의 합"), buckets(8, "31을 곱하며 더하기")], [[5, "2.08"], [3, "1.58"]]);
  assert.deepEqual([4, 16].map((count) => buckets(count, "31을 곱하며 더하기")[1]), ["2.58", "1.17"]);

  const misses = (n: number, order: "행을 따라" | "열을 따라", lines: number) => cacheHits(n, order, lines).misses;
  assert.deepEqual([misses(8, "행을 따라", 4), misses(8, "열을 따라", 4), misses(8, "열을 따라", 8)], [16, 64, 16]);
  assert.deepEqual([misses(16, "열을 따라", 8), misses(16, "열을 따라", 16)], [256, 64]);
});

test("HTML and CSS experiments follow the rules quoted in the lessons", () => {
  // 상대 경로는 브라우저의 URL과 같은 주소가 된다.
  const origin = "https://example.com";
  for (const page of ["/shop/cups/list.html", "/shop/cups/", "/index.html", "/shop/list.html?sort=price"]) {
    for (const href of ["red.html", "../about.html", "../../../top.html", "/img/a.png", "#reviews", "?sort=new", "./b/../c.html", "../"]) {
      assert.equal(resolveSteps(origin, page, href).result, new URL(href, origin + page).href, `${page} + ${href}`);
    }
  }

  // 필요한 픽셀을 채우는 가장 작은 파일. sizes가 없으면 화면의 폭만큼 필요하다고 본다.
  const picked = (viewport: number, dpr: number, sizes: boolean) => pickImage({ viewport, dpr, sizes }).chosen.width;
  assert.deepEqual([picked(1200, 1, true), picked(1200, 2, true), picked(1200, 1, false), picked(390, 1, true), picked(390, 3, true)], [400, 800, 1200, 400, 1200]);

  const sent = (gift: boolean, giftValue: boolean, lock: "없음" | "readonly" | "disabled") => formBody(formFields({ user: "김 하나", gift, giftValue, lock }));
  assert.equal(sent(true, false, "readonly"), "user=%EA%B9%80+%ED%95%98%EB%82%98&size=m&gift=on&member=silver&memo=");
  assert.equal(sent(false, true, "disabled"), "user=%EA%B9%80+%ED%95%98%EB%82%98&size=m&memo=");

  assert.equal(contrastRatio([255, 255, 255], [0, 0, 0]), 21);
  assert.equal(contrastRatio([118, 118, 118], [255, 255, 255]).toFixed(2), "4.54");
  assert.deepEqual([hslToRgb(0, 100, 50), hslToRgb(120, 100, 25), hslToRgb(220, 0, 50)], [[255, 0, 0], [0, 128, 0], [128, 128, 128]]);

  // !important → style 속성 → 레이어 → 명시도 → 작성한 순서. !important끼리는 레이어의 순서가 거꾸로다.
  const rule = (selector: CascadeSelector, layer: CascadeLayer = "밖", important = false): Declaration => ({ selector, layer, important });
  const winner = (a: Declaration, b: Declaration) => {
    const { winner: side, decidedBy } = compareDeclarations(a, b);
    return `${side} ${decidedBy}`;
  };
  assert.equal(winner(rule("#main .title"), rule(".title")), "A 4. 명시도");
  assert.equal(winner(rule(":where(#main) .title"), rule(".title")), "B 5. 작성 순서");
  assert.equal(winner(rule("h2"), rule("#main .title", "app")), "A 3. 레이어");
  assert.equal(winner(rule("h2", "lib", true), rule("#main .title", "밖", true)), "A 3. 레이어");
  assert.equal(winner(rule("style 속성"), rule("#main .title")), "A 2. style 속성");
  assert.equal(winner(rule("h2", "밖", true), rule("style 속성")), "A 1. !important");

  // 부모가 묶음을 만들면 자식의 z-index가 아무리 커도 부모와 함께 아래에 놓인다.
  const order = (parentZ: number | "auto", parentOpacity: number) => paintOrder({ parentZ, parentOpacity, childZ: 999, siblingZ: 2 }).order;
  assert.deepEqual(order("auto", 1), ["부모", "옆 상자", "자식"]);
  assert.deepEqual(order(1, 1), ["부모", "자식", "옆 상자"]);
  assert.deepEqual(order("auto", 0.9), ["부모", "자식", "옆 상자"]);

  const grid = (items: number, fit: boolean) => gridTracks({ width: 860, min: 200, gap: 20, items, fit });
  assert.deepEqual([grid(2, false).columns, grid(2, false).track, grid(2, true).columns, grid(2, true).track], [4, 200, 2, 420]);
  assert.deepEqual([grid(9, true).columns, grid(9, true).rows, gridTracks({ width: 180, min: 200, gap: 20, items: 3, fit: true }).overflow], [4, 3, 20]);

  // https://developer.mozilla.org/ko/docs/Web/CSS/easing-function 의 곡선에서 절반의 시간이 지났을 때
  const halfway = EASINGS.map(({ name, points }) => `${name} ${easingProgress(points, 0.5).toFixed(2)}`);
  assert.deepEqual(halfway, ["linear 0.50", "ease 0.80", "ease-in 0.32", "ease-out 0.68", "ease-in-out 0.50"]);
});

test("JavaScript experiments follow the rules quoted in the lessons", () => {
  const tags = "<b>굵게</b>와 <i>기울임</i>";
  assert.deepEqual([regexFinds("<.+>", true, tags).length, regexFinds("<.+?>", true, tags).length, regexFinds("<.+?>", false, tags).length], [1, 4, 1]);

  // 날짜만 쓰면 협정 세계시(UTC)의 0시, 시간까지 쓰면 컴퓨터의 시간대로 해석한다.
  const iso = (text: string, zone: "Asia/Seoul" | "Europe/London" | "America/New_York") => new Date(parseDateText(text, zone)).toISOString();
  assert.equal(iso("2027-01-16", "America/New_York"), "2027-01-16T00:00:00.000Z");
  assert.equal(iso("2027-01-16T00:00", "Asia/Seoul"), "2027-01-15T15:00:00.000Z");
  assert.equal(iso("2027-01-16T00:00", "America/New_York"), "2027-01-16T05:00:00.000Z");
  assert.equal(iso("2027-07-01T00:00", "Europe/London"), "2027-06-30T23:00:00.000Z");
  assert.equal(iso("2027-01-16T00:00+09:00", "Europe/London"), "2027-01-15T15:00:00.000Z");
  assert.equal(wallClock(Date.UTC(2027, 0, 15, 23), "Asia/Seoul").day, 16);
  // 뉴욕의 시계는 2027년 3월 14일에 한 시간 앞으로 간다.
  const [spring] = localDays(Date.parse("2027-03-14T05:00:00Z"), Date.parse("2027-03-15T04:00:00Z"), "America/New_York");
  assert.deepEqual([spring.month, spring.day], [3, 14]);

  const steps = recursionSteps(TRIP);
  assert.equal(steps.at(-1)?.note.endsWith("전체 크기는 505이다."), true);
  assert.equal(Math.max(...steps.map((s) => s.frames.length)), 3);
  assert.deepEqual(steps.at(-1)?.answers, { "바다.jpg": 300, "산.jpg": 200, 사진: 500, "일정.txt": 5, 여행: 505 });

  // 배열 메서드는 모두 제곱한 다음 모두 검사하고, 제너레이터는 두 개를 찾으면 멈춘다.
  const [whole, lazy] = (["배열 메서드", "제너레이터"] as const).map((mode) => pipelineWork(mode, 8, 2));
  assert.deepEqual([whole.result, whole.work, lazy.result, lazy.work], [[4, 16], 16, [4, 16], 8]);

  for (const n of [1, 10, 100, 1000]) {
    let worst = 0;
    for (let target = 0; target <= n; target++) {
      let [low, high, looked] = [0, n, 0];
      while (low < high) {
        looked++;
        const middle = (low + high) >> 1;
        if (middle < target) low = middle + 1;
        else high = middle;
      }
      worst = Math.max(worst, looked);
    }
    let pairs = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs++;
    assert.deepEqual(searchCosts(n), { linear: n, binary: worst, pairs, set: n }, `n=${n}`);
  }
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

test("code blocks highlight Verilog, RISC-V assembly and integer division in Python", () => {
  const kinds = (code: string, lang: string) => highlightCode(code, lang).flat().filter((t) => t.kind !== "plain").map((t) => `${t.kind} ${t.text}`);
  assert.deepEqual(kinds("assign y = a & 4'b1010; // 출력", "verilog"), ["keyword assign", "number 4'b1010", "comment // 출력"]);
  assert.deepEqual(kinds("loop: lw t0, -4(a0)  # 읽기", "asm"), ["keyword lw", "builtin t0", "number 4", "builtin a0", "comment # 읽기"]);
  assert.deepEqual(kinds("vadd.vv v1, v2, v3", "asm"), ["keyword vadd.vv", "builtin v1", "builtin v2", "builtin v3"]);
  assert.deepEqual(kinds("block = address // 16  # 몫", "python"), ["number 16", "comment # 몫"]);
});

test("the Python track keeps only Python lessons; Git and Jupyter live in the standalone devtools track", () => {
  assert.equal(getModule("python-objects-tools")!.trackInfo.title, "Python");
  assert.equal(getTrack("devtools").standalone, true);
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

test("interactive diagrams reach the registry only through lazy.tsx", () => {
  const dir = path.resolve("src/components/diagrams");
  const source = (name: string) => {
    const file = [`${name}.tsx`, `${name}.ts`].map((f) => path.join(dir, f)).find((f) => existsSync(f));
    assert.ok(file, `${name} 파일이 없음`);
    return readFileSync(file, "utf8");
  };
  const seen = new Set<string>();
  const visit = (name: string, from: string) => {
    if (name === "lazy" || seen.has(name)) return;
    seen.add(name);
    const text = source(name);
    assert.doesNotMatch(text, /^\s*["']use client["']/, `${from}이(가) ${name}을(를) 직접 가져옴 — lazy.tsx를 거쳐야 이 그림이 없는 화면이 스크립트를 받지 않는다`);
    for (const m of text.matchAll(/^import (?!type\b)[^;]*?from "\.\/([\w-]+)";/gm)) visit(m[1], name);
  };
  visit("index", "레슨 화면");
  assert.ok(seen.size > 20, "등록부의 import를 읽지 못함");
  assert.match(source("lazy"), /^"use client";/);
});

test("assignment summaries describe self-checking instead of promising operator grades", () => {
  for (const mod of MODULES) {
    if (mod.assignment) assert.doesNotMatch(mod.assignment.summary, /점수 대신 피드백|채점 기준|항목들만 채점/, mod.slug);
  }
});

test("equal 16-field catalog covers every module uniquely without orphans and stays synced with MODULE_FIELD_MAP", () => {
  assert.equal(FIELDS.length, 16);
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
  for (const query of ["flexbox", "시맨틱", "명도 대비", "애니메이션"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "html-css"), `finds an HTML·CSS lesson for ${query}`);
  }
  for (const query of ["정규식", "클로저", "재귀", "Proxy"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "javascript"), `finds a JavaScript lesson for ${query}`);
  }
  for (const query of ["비동기", "XSS", "CORS", "리듀서"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "web"), `finds a web lesson for ${query}`);
  }
  // 화면의 표기와 다르게 적어도 그 분야가 맨 앞에 나온다.
  for (const [query, field] of [["HTML", "html-css"], ["css", "html-css"], ["자바스크립트", "javascript"], ["c언어", "c"], ["파이썬", "python"], ["웹개발", "web"], ["컴퓨터구조", "computer-architecture"], ["불대수", "logic-circuits"]]) {
    assert.equal(searchCatalog(query)[0]?.fieldSlug, field, `the first hit for ${query}`);
  }
  // "c 언어"의 c가 "javascript"의 일부와 맞으면 안 된다.
  assert.ok(searchCatalog("C 언어", 6).every((hit) => ["c", "embedded"].includes(hit.fieldSlug)), "only C material at the top for C 언어");
  assert.ok(searchCatalog("C 언어", 6).some((hit) => hit.fieldSlug === "c" && hit.kind !== "field"), "finds a C module or lesson for C 언어");
  for (const query of ["포인터", "malloc", "연결 리스트", "해시 테이블"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "c"), `finds a C lesson for ${query}`);
  }
  for (const query of ["카르노 맵", "플립플롭", "멀티플렉서", "2의 보수", "Verilog"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "logic-circuits"), `finds a logic circuit lesson for ${query}`);
  }
  for (const query of ["파이프라인", "RISC-V", "캐시", "MESI", "암달의 법칙", "부동소수점"]) {
    assert.ok(searchCatalog(query).some((hit) => hit.fieldSlug === "computer-architecture"), `finds a computer architecture lesson for ${query}`);
  }
});
