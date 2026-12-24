import type { Track, TrackId } from "../types";

// 트랙: 필수 개념의 여섯 분류에 과정 개요(0)·캡스톤(7)과 선택 분야를 더한 최상위 단위.
// 화면의 표시 순서와 이름·설명·색은 이 파일 한 곳에서 정한다. 선택 분야(optional)의 규칙은 Track 타입의 주석을 따른다.

export const TRACKS: Track[] = [
  {
    id: "intro",
    number: 0,
    code: "0",
    title: "과정 개요",
    summary: "AI 시스템의 구성 요소와 예측·생성 시스템의 실행 흐름을 먼저 확인한다.",
    why: "프로그래밍·수학·데이터·머신러닝·딥러닝·LLM에서 배우는 개념이 하나의 AI 시스템 안에서 각각 어떤 역할을 하는지 먼저 확인하면, 각 레슨을 배우는 이유가 분명해진다.",
    color: "var(--track-0)",
  },
  {
    id: "programming",
    number: 1,
    code: "1",
    title: "Python",
    summary: "값과 연산, 조건문과 반복문, 컬렉션과 함수, 파일·오류·모듈, 클래스·상속과 시간복잡도.",
    why: "이 과정의 모든 실습·과제·도구 호출은 Python 코드로 작성한다. 데이터 처리, 모델 학습, LLM 응용은 모두 이 분야에서 배우는 문법 위에서 동작한다.",
    color: "var(--track-1)",
  },
  {
    id: "math",
    number: 2,
    code: "2",
    title: "수학 기초",
    summary: "수식 읽기와 함수, 벡터·행렬, 미분과 최적화, 확률, 통계, 가능도와 엔트로피.",
    why: "모델은 입력을 출력으로 바꾸는 함수이고, 데이터는 벡터와 행렬로 표현된다. 학습은 미분으로 손실을 줄이는 최적화이며, 예측의 불확실성과 실험 결과의 신뢰도는 확률과 통계로 판단한다.",
    color: "var(--track-2)",
  },
  {
    id: "data",
    number: 3,
    code: "3",
    title: "데이터 처리 기초",
    summary: "NumPy 배열 연산, pandas 표 데이터 처리, 정제·탐색·특성 준비.",
    why: "모델의 성능은 입력 데이터의 품질과 형태에 크게 좌우된다. 이 분야에서는 원시 데이터를 모델이 학습할 수 있는 수치 표로 바꾸는 과정을 다룬다.",
    color: "var(--track-3)",
  },
  {
    id: "ml",
    number: 4,
    code: "4",
    title: "머신러닝 기초",
    summary: "문제 설정과 데이터 분할, 선형 모델, 평가 지표, 일반화와 검증, 대표 알고리즘.",
    why: "데이터에서 예측 규칙을 학습하는 방법과, 학습한 모델의 성능을 신뢰할 수 있는 방식으로 측정하는 방법을 다룬다. 이후 신경망과 LLM의 평가도 같은 원칙을 따른다.",
    color: "var(--track-4)",
  },
  {
    id: "dl",
    number: 5,
    code: "5",
    title: "딥러닝 기초",
    summary: "신경망과 역전파, 최적화기, PyTorch와 깊은 신경망 학습 기법, CNN과 RNN.",
    why: "여러 층으로 이루어진 신경망이 특성을 직접 학습하는 원리와, PyTorch를 바탕으로 깊은 신경망을 안정적으로 학습시키는 기법, 이미지·시퀀스 데이터를 위한 구조를 다룬다.",
    color: "var(--track-5)",
  },
  {
    id: "genai",
    number: 6,
    code: "6",
    title: "생성형 AI와 언어 모델",
    summary: "토큰화와 트랜스포머, 사전학습과 디코딩, 미세조정과 정렬, RAG·도구·에이전트, 평가와 운영.",
    why: "앞선 분야에서 배운 개념을 결합해 대규모 언어 모델의 구조와 학습, 생성 방식, 이를 활용하는 시스템의 설계·평가·운영을 다룬다.",
    color: "var(--track-6)",
  },
  {
    id: "capstone",
    number: 7,
    code: "7",
    title: "캡스톤",
    summary: "스스로 정한 문제를 문제 정의부터 평가와 보고까지 수행한다.",
    why: "배운 개념과 도구를 하나의 프로젝트에 적용하고, 결과를 재현 가능한 형태로 보고한다.",
    color: "var(--track-7)",
  },
  {
    id: "devtools",
    number: -1,
    code: "T",
    title: "개발 도구",
    summary: "터미널 명령줄 기초, Git 버전 관리, GitHub 브랜치·PR 협업, Jupyter Notebook과 재현 가능한 실행.",
    why: "로컬 환경과 실험 결과는 코드·데이터·설정이 조금만 달라도 바뀐다. 터미널로 파일과 경로를 다루고 Git으로 변경 이력을 남기며, 노트북의 실행 순서·시드·환경을 기록하면 누구나 같은 결과를 다시 얻을 수 있다.",
    color: "var(--track-t)",
    optional: true,
    standalone: true,
  },
  {
    id: "extension",
    number: -1,
    code: "X",
    title: "확장",
    summary: "심화·특화 주제: 책임 있는 AI, 비전과 생성 모델.",
    why: "기초 모델 학습 이후 공정성·프라이버시·안전성이나 비전·생성 모델 같은 주제를 더 깊이 탐색한다.",
    color: "var(--track-x)",
    optional: true,
  },
  {
    id: "electromagnetism",
    number: -1,
    code: "E",
    title: "전자기학",
    summary: "전하와 전기장, 전압·전류·저항, 직류 회로와 전력, 자기장과 전자기 유도.",
    why: "전기력이 어떻게 생기는지부터 시작해 저항 회로에서 전류와 전압 분배를 계산하고, 전류와 자기장의 관계로 발전기·변압기와 전자기파의 원리를 설명한다.",
    color: "var(--track-e)",
    optional: true,
    standalone: true,
  },
  {
    id: "embedded",
    number: -1,
    code: "ES",
    title: "임베디드",
    summary: "임베디드 입문과 2진수·LED·버튼(GPIO), MCU 메모리·비트·C 포인터·MMIO, 인터럽트·타이머·ADC, 직렬 통신 버스, RTOS와 실시간 신뢰성.",
    why: "전자회로나 C 레지스터를 처음 접하는 입문자도 센서·MCU·구동기와 LED·버튼부터 시작해, C 포인터·레지스터 제어·타이머·통신 버스·RTOS 스케줄링까지 단계별로 익힌다.",
    color: "var(--track-es)",
    optional: true,
    standalone: true,
  },
  {
    id: "os",
    number: -1,
    code: "OS",
    title: "운영체제",
    summary: "커널과 시스템 콜, 프로세스와 스레드, CPU 스케줄링, 동기화와 교착 상태, 가상 메모리, 파일 시스템.",
    why: "모든 프로그램은 운영체제가 나누어 주는 CPU 시간과 메모리, 파일로 실행된다. 프로그램이 느려지거나 멈추고 데이터가 깨지는 원인을 찾으려면 스케줄링·동기화·페이징·파일 시스템의 동작을 알아야 한다.",
    color: "var(--track-os)",
    optional: true,
    standalone: true,
  },
  {
    id: "web",
    number: -1,
    code: "WEB",
    title: "웹 개발",
    summary: "HTML과 CSS, JavaScript, 화면과 이벤트, 비동기 통신, 앱 구조와 테스트, 웹 보안.",
    why: "데이터를 다루는 프로그램도 사람이 쓰려면 화면이 필요하다. 브라우저가 문서를 그리고 이벤트를 처리하며 서버와 통신하는 방식을 알면, 화면이 느리거나 데이터가 어긋나거나 외부 스크립트에 뚫리는 원인을 찾아 고칠 수 있다.",
    color: "var(--track-web)",
    optional: true,
    standalone: true,
  },
  {
    id: "c",
    number: -1,
    code: "C",
    title: "C 언어",
    summary: "컴파일과 자료형, 배열과 문자열, 포인터, 구조체와 동적 메모리, 자료구조와 알고리즘, 여러 파일로 만드는 프로그램.",
    why: "운영체제, 데이터베이스, 파이썬 실행기와 펌웨어는 대부분 C로 쓰여 있다. 값이 메모리의 어디에 얼마만큼 놓이고 언제 사라지는지 알면, 느리거나 멈추는 프로그램의 원인을 언어와 관계없이 설명할 수 있다.",
    color: "var(--track-c)",
    optional: true,
    standalone: true,
  },
];

const BY_ID = new Map(TRACKS.map((t) => [t.id, t]));

export function getTrack(id: TrackId): Track {
  const track = BY_ID.get(id);
  if (!track) throw new Error(`알 수 없는 트랙: ${id}`);
  return track;
}

/** 선택 분야인가: AI 필수 경로·기본 일정·학습 자료 파일에서 빠진다. */
export function isOptionalTrack(id: TrackId): boolean {
  return getTrack(id).optional === true;
}
