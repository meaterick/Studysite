import { MODULES, getModule } from "./course";
import type { Lesson, Module, TrackId } from "./types";

// 동등한 1급 평탄 학습 분야(Field) 카탈로그.
// 기존 16주 부트캠프·optional/standalone 구분을 해체하고 모든 36개 모듈을 9개 동등 분야에 배치한다.

export type FieldSlug =
  | "python"
  | "math"
  | "devtools"
  | "data"
  | "ml"
  | "dl"
  | "llm"
  | "electromagnetism"
  | "embedded";

export interface FieldSpec {
  slug: FieldSlug;
  code: string;
  title: string;
  summary: string;
  description: string;
  topics: string[];
  color: string;
  /** 비강제 교차 선수 추천 분야 */
  recommendedPrerequisites: FieldSlug[];
  studyGuide?: string;
  moduleSlugs: string[];
}

export interface Field extends FieldSpec {
  modules: Module[];
  lessons: Lesson[];
  checksTotal: number;
  predictsTotal: number;
  exercisesTotal: number;
  projectsTotal: number;
  autoGradableTotal: number;
}

const FIELD_SPECS: FieldSpec[] = [
  {
    slug: "python",
    code: "PY",
    title: "Python 프로그래밍",
    summary: "변수·제어문·함수·자료구조·파일·오류 처리·클래스와 시간복잡도까지 코드로 익힙니다.",
    description: "값과 연산부터 함수·자료구조·파일·예외 처리·클래스까지, 작은 프로그램을 직접 실행하고 자동 채점 실습으로 검증하며 Python 문법을 익힙니다.",
    topics: ["값·연산·조건·반복", "컬렉션과 함수", "파일·예외·모듈", "클래스와 시간복잡도"],
    color: "var(--track-1)",
    recommendedPrerequisites: [],
    moduleSlugs: ["python-flow", "python-collections-functions", "python-files-errors", "python-objects-tools"],
  },
  {
    slug: "math",
    code: "MA",
    title: "수학 기초",
    summary: "함수·선형대수·미분과 최적화·확률·통계·정보이론을 손계산과 코드로 연결합니다.",
    description: "공학·데이터·AI 전반에 쓰이는 함수, 벡터와 행렬, 편미분과 경사하강법, 확률·통계·엔트로피를 수식과 Python 코드로 직접 확인합니다.",
    topics: ["함수·수열", "벡터·행렬·선형변환", "미분과 최적화", "확률·통계·엔트로피"],
    color: "var(--track-2)",
    recommendedPrerequisites: [],
    moduleSlugs: [
      "math-functions",
      "linear-algebra",
      "calculus-optimization",
      "probability-basics",
      "descriptive-statistics",
      "inference-information",
    ],
  },
  {
    slug: "devtools",
    code: "DT",
    title: "개발 도구 (Git · Notebook)",
    summary: "Git 버전 관리와 Jupyter Notebook 기반의 재현 가능한 실험 환경을 익힙니다.",
    description: "Git으로 코드 변경 이력을 안전하게 관리하고, 노트북 실행 순서·시드·환경을 고정해 재현 가능한 실습 환경을 구성하는 방법을 다룹니다.",
    topics: ["Git 커밋·브랜치", "Jupyter Notebook", "재현 가능한 실행"],
    color: "var(--track-t)",
    recommendedPrerequisites: [],
    moduleSlugs: ["git-jupyter"],
  },
  {
    slug: "data",
    code: "DA",
    title: "데이터 처리 (NumPy · pandas)",
    summary: "NumPy 배열 연산, pandas 표 데이터 정제, 탐색과 특성 준비를 실습합니다.",
    description: "원시 데이터를 읽고 결측·이상치를 정제해 수치 배열과 정돈된 표 형태로 변환하는 핵심 데이터 처리 기법을 익힙니다.",
    topics: ["NumPy 벡터화", "pandas 표 처리", "정제·탐색·특성 공학"],
    color: "var(--track-3)",
    recommendedPrerequisites: ["python"],
    moduleSlugs: ["numpy", "pandas", "data-preparation"],
  },
  {
    slug: "ml",
    code: "ML",
    title: "머신러닝",
    summary: "AI 시스템 개요부터 문제 정의, 선형 모델, 평가 지표, 일반화와 대표 알고리즘을 다룹니다.",
    description: "데이터 누수 없이 예측 문제를 설계하고, 선형 모델·트리·앙상블 등 핵심 알고리즘을 학습시키며 교차검증과 평가지표로 검증합니다.",
    topics: ["AI 시스템 흐름", "회귀·분류", "교차검증·일반화", "트리·앙상블"],
    color: "var(--track-4)",
    recommendedPrerequisites: ["python", "math", "data"],
    moduleSlugs: ["course-overview", "ml-framing", "linear-models", "generalization", "ml-algorithms"],
  },
  {
    slug: "dl",
    code: "DL",
    title: "딥러닝",
    summary: "신경망과 역전파, 깊은 학습 안정화, PyTorch, CNN·RNN, 비전과 생성 모델을 학습합니다.",
    description: "다층 신경망과 역전파 원리에서 출발해 최적화·정규화, PyTorch 구현, 합성곱·순환 신경망, 현대 비전 및 생성 모델 구조까지 실습합니다.",
    topics: ["역전파·최적화", "PyTorch", "CNN · RNN", "비전 · 생성 모델"],
    color: "var(--track-5)",
    recommendedPrerequisites: ["ml"],
    moduleSlugs: ["neural-networks", "deep-training", "cnn-rnn", "vision-generative"],
  },
  {
    slug: "llm",
    code: "LM",
    title: "생성형 AI · LLM",
    summary: "트랜스포머, LLM 사전학습·정렬, RAG·에이전트, 평가·운영, 책임 있는 AI를 다룹니다.",
    description: "토큰화와 셀프 어텐션에서 시작해 사전학습·디코딩·미세조정·정렬, RAG·도구 호출 에이전트, 운영 평가와 안전성까지 실전적으로 학습합니다.",
    topics: ["트랜스포머", "사전학습·정렬", "RAG · 에이전트", "평가 · 안전성"],
    color: "var(--track-6)",
    recommendedPrerequisites: ["dl"],
    moduleSlugs: ["transformers", "llm-training", "llm-systems", "llm-agents-ops", "responsible-ai", "capstone-project"],
  },
  {
    slug: "electromagnetism",
    code: "EM",
    title: "전자기학",
    summary: "전하와 전기장, 전압·전류·저항과 직류 회로, 자기장과 전자기 유도를 실험과 함께 배웁니다.",
    description: "사칙연산 수준에서 시작해 전하·전기장·전위를 이해하고, 옴의 법칙과 직류 회로를 계산한 뒤 자기장·전자기 유도·전자기파의 원리를 탐구합니다.",
    topics: ["전하·전기장·전압", "전류·저항·직류 회로", "자기장·전자기 유도"],
    color: "var(--track-e)",
    recommendedPrerequisites: ["math"],
    studyGuide: "각 레슨의 좌측 개념과 실험 도해를 확인하며 우측 확인 문제·출력 예측·코딩 실습을 차례로 풀어 보십시오.",
    moduleSlugs: ["electrostatics-basics", "dc-circuit-basics", "magnetism-induction"],
  },
  {
    slug: "embedded",
    code: "ES",
    title: "임베디드 시스템",
    summary: "MCU 메모리와 비트·MMIO 제어, GPIO·인터럽트·타이머·ADC, 직렬 통신 버스, RTOS를 다룹니다.",
    description: "마이크로컨트롤러의 레지스터 비트 제어에서 시작해 GPIO·인터럽트·타이머·ADC, UART·SPI·I2C 통신 버스, RTOS 실시간 스케줄링과 신뢰성까지 익힙니다.",
    topics: ["MCU · 비트 · MMIO", "GPIO · 인터럽트 · 타이머 · ADC", "UART · SPI · I2C", "RTOS · 신뢰성"],
    color: "var(--track-es)",
    recommendedPrerequisites: ["python", "electromagnetism"],
    studyGuide: "본문의 C 펌웨어 패턴과 타이밍 도해를 확인하고 우측 Python 시뮬레이션·자동 채점 실습으로 레지스터 동작을 직접 검증하십시오.",
    moduleSlugs: ["embedded-architecture", "gpio-interrupts-timers", "serial-communication-buses", "rtos-realtime-reliability"],
  },
];

function buildFields(): Field[] {
  return FIELD_SPECS.map((spec) => {
    const modules = spec.moduleSlugs.map((slug) => getModule(slug)).filter((m): m is Module => !!m);
    const lessons = modules.flatMap((m) => m.lessons);
    const checksTotal = lessons.reduce((n, l) => n + l.checks.length, 0);
    const predictsTotal = lessons.reduce((n, l) => n + (l.predicts?.length ?? 0), 0);
    const exercisesTotal = lessons.reduce((n, l) => n + (l.exercises?.length ?? 0), 0);
    const projectsTotal = modules.filter((m) => (m.assignment?.autoTests.length ?? 0) > 0).length;
    return {
      ...spec,
      modules,
      lessons,
      checksTotal,
      predictsTotal,
      exercisesTotal,
      projectsTotal,
      autoGradableTotal: checksTotal + predictsTotal + exercisesTotal + projectsTotal,
    };
  });
}

export const FIELDS: Field[] = buildFields();

const FIELD_BY_SLUG = new Map<string, Field>(FIELDS.map((f) => [f.slug, f]));
const MODULE_TO_FIELD = new Map<string, Field>();
const LESSON_TO_FIELD = new Map<string, Field>();

for (const field of FIELDS) {
  for (const mod of field.modules) {
    MODULE_TO_FIELD.set(mod.slug, field);
    for (const lesson of mod.lessons) {
      LESSON_TO_FIELD.set(lesson.id, field);
    }
  }
}

export function getField(slug: string): Field | undefined {
  return FIELD_BY_SLUG.get(slug);
}

export function fieldOfModule(moduleSlug: string): Field {
  const found = MODULE_TO_FIELD.get(moduleSlug);
  if (found) return found;
  // 안전 폴백: 등록 누락 시 첫 분야 반환
  return FIELDS[0];
}

export function fieldOfLesson(lessonId: string): Field | undefined {
  return LESSON_TO_FIELD.get(lessonId);
}

/** 기존 트랙 ID를 새 1급 평탄 분야 slug로 변환한다(레거시 308 리다이렉트용). */
export const LEGACY_TRACK_TO_FIELD: Record<TrackId, FieldSlug> = {
  intro: "ml",
  programming: "python",
  math: "math",
  data: "data",
  ml: "ml",
  dl: "dl",
  genai: "llm",
  capstone: "llm",
  devtools: "devtools",
  extension: "dl",
  electromagnetism: "electromagnetism",
  embedded: "embedded",
};

/** 모듈이 분야 안에서 갖는 표시 번호 (예: "PY-1", "ES-3") */
export function fieldModuleCode(moduleSlug: string): string {
  const field = fieldOfModule(moduleSlug);
  const idx = field.modules.findIndex((m) => m.slug === moduleSlug);
  return idx >= 0 ? `${field.code}-${idx + 1}` : getModule(moduleSlug)?.code ?? moduleSlug;
}

/** 모든 모듈이 정확히 하나의 분야에 속하는지 검증하는 헬퍼(테스트용) */
export function unmappedModules(): Module[] {
  return MODULES.filter((m) => !MODULE_TO_FIELD.has(m.slug));
}
