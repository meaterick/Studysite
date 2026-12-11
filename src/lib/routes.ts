// 학습 화면 주소 규칙. 서버·클라이언트 공용(의존성 없음). 주소를 만드는 곳은 모두 이 함수를 쓴다.

export const MODULE_FIELD_MAP: Record<string, string> = {
  "python-flow": "python",
  "python-collections-functions": "python",
  "python-files-errors": "python",
  "python-objects-tools": "python",
  "math-functions": "math",
  "linear-algebra": "math",
  "calculus-optimization": "math",
  "probability-basics": "math",
  "descriptive-statistics": "math",
  "inference-information": "math",
  "git-jupyter": "devtools",
  numpy: "data",
  pandas: "data",
  "data-preparation": "data",
  "course-overview": "ml",
  "ml-framing": "ml",
  "linear-models": "ml",
  generalization: "ml",
  "ml-algorithms": "ml",
  "neural-networks": "dl",
  "deep-training": "dl",
  "cnn-rnn": "dl",
  "vision-generative": "dl",
  transformers: "llm",
  "llm-training": "llm",
  "llm-systems": "llm",
  "llm-agents-ops": "llm",
  "responsible-ai": "llm",
  "capstone-project": "llm",
  "electrostatics-basics": "electromagnetism",
  "dc-circuit-basics": "electromagnetism",
  "magnetism-induction": "electromagnetism",
  "embedded-architecture": "embedded",
  "gpio-interrupts-timers": "embedded",
  "serial-communication-buses": "embedded",
  "rtos-realtime-reliability": "embedded",
};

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
