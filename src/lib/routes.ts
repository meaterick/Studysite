// 학습 화면 주소 규칙. 서버·클라이언트 공용(의존성 없음). 주소를 만드는 곳은 모두 이 함수를 쓴다.

export const FIELD_MODULES = [
  { slug: "python", code: "PY", modules: ["python-flow", "python-collections-functions", "python-files-errors", "python-objects-tools"] },
  { slug: "math", code: "MA", modules: ["math-functions", "linear-algebra", "calculus-optimization", "probability-basics", "descriptive-statistics", "inference-information"] },
  { slug: "devtools", code: "DT", modules: ["git-jupyter"] },
  { slug: "data", code: "DA", modules: ["numpy", "pandas", "data-preparation"] },
  { slug: "ml", code: "ML", modules: ["course-overview", "ml-framing", "linear-models", "generalization", "ml-algorithms"] },
  { slug: "dl", code: "DL", modules: ["neural-networks", "deep-training", "cnn-rnn", "vision-generative"] },
  { slug: "llm", code: "LM", modules: ["transformers", "llm-training", "llm-systems", "llm-agents-ops", "responsible-ai", "capstone-project"] },
  { slug: "electromagnetism", code: "EM", modules: ["electrostatics-basics", "dc-circuit-basics", "magnetism-induction"] },
  { slug: "embedded", code: "ES", modules: ["embedded-foundations", "embedded-architecture", "gpio-interrupts-timers", "serial-communication-buses", "rtos-realtime-reliability"] },
  { slug: "os", code: "OS", modules: ["os-foundations", "processes-threads", "cpu-scheduling", "synchronization-deadlock", "memory-management", "storage-file-systems"] },
  { slug: "html-css", code: "HC", modules: ["web-page-basics", "html-documents", "css-styling", "css-layout-motion"] },
  { slug: "javascript", code: "JS", modules: ["javascript-basics", "javascript-data", "javascript-patterns"] },
  { slug: "web", code: "WEB", modules: ["dom-events", "async-network", "web-app-structure", "web-security"] },
  { slug: "c", code: "C", modules: ["c-first-steps", "c-arrays-strings", "c-pointers", "c-structs-memory", "c-data-structures", "c-programs"] },
  { slug: "logic-circuits", code: "LC", modules: ["digital-number-systems", "logic-gates-boolean-algebra", "logic-minimization", "combinational-circuits", "sequential-circuits", "state-machines-memory"] },
  { slug: "computer-architecture", code: "CA", modules: ["computer-organization-performance", "instruction-set-architecture", "computer-arithmetic", "processor-datapath-pipeline", "memory-hierarchy-cache", "io-parallel-architecture"] },
] as const;

export const FIELD_MODULE_SLUGS: Record<string, readonly string[]> = Object.fromEntries(
  FIELD_MODULES.map((f) => [f.slug, f.modules])
);

export const MODULE_FIELD_MAP: Record<string, string> = Object.fromEntries(
  FIELD_MODULES.flatMap((f) => f.modules.map((slug) => [slug, f.slug]))
);

export const MODULE_CODE_MAP: Record<string, string> = Object.fromEntries(
  FIELD_MODULES.flatMap((f) => f.modules.map((slug, idx) => [slug, `${f.code}-${idx + 1}`]))
);

/** 모듈의 표준 분야 표시 코드(예: "PY-1", "ML-2", "ES-3") */
export function fieldModuleCodeOf(moduleSlug: string, fallback?: string): string {
  return MODULE_CODE_MAP[moduleSlug] ?? fallback ?? moduleSlug;
}

export const fieldsHref = () => "/fields";
export const fieldHref = (field: string) => `/fields/${field}`;
export const learnHref = (field: string, module: string, lesson: string) => `/learn/${field}/${module}/${lesson}`;
export const projectHref = (field: string, module: string) => `/learn/${field}/${module}/project`;

// 레거시 호환 헬퍼(기존 내부 참조가 자동으로 새 통합 경로를 생성하도록 연결)
export const trackHref = (track: string) => `/tracks/${track}`;
export const moduleHref = (module: string) => {
  const field = MODULE_FIELD_MAP[module];
  return field ? `/fields/${field}#module-${module}` : `/modules/${module}`;
};
export const lessonHref = (module: string, lesson: string) => {
  const field = MODULE_FIELD_MAP[module];
  return field ? learnHref(field, module, lesson) : `/modules/${module}/lessons/${lesson}`;
};
export const practiceHref = (module: string, lesson: string) => lessonHref(module, lesson);
export const experimentHref = (module: string, lesson: string) => `${lessonHref(module, lesson)}#experiment`;
export const recallHref = (module: string) => moduleHref(module);
export const assignmentHref = (module: string) => {
  const field = MODULE_FIELD_MAP[module];
  return field ? projectHref(field, module) : `/modules/${module}/assignment`;
};
export const reviewHref = (module: string) => moduleHref(module);
export const diagnosticHref = (module: string) => moduleHref(module);
