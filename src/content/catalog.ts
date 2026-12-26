import { MODULES, getModule } from "./course";
import { FIELD_MODULE_SLUGS } from "../lib/routes";
import type { Lesson, Module, TrackId } from "./types";

// 동등한 1급 평탄 학습 분야(Field) 카탈로그.
// 기존 16주 부트캠프·optional/standalone 구분을 해체하고 모든 모듈을 동등한 분야에 하나씩 배치한다.

export type FieldSlug =
  | "python"
  | "math"
  | "devtools"
  | "data"
  | "ml"
  | "dl"
  | "llm"
  | "electromagnetism"
  | "embedded"
  | "os"
  | "html-css"
  | "javascript"
  | "web"
  | "c"
  | "logic-circuits"
  | "computer-architecture";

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
  moduleSlugs: readonly string[];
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
    summary: "변수·제어문·함수·자료구조·파일·오류 처리·클래스·상속과 시간복잡도까지 코드로 익힙니다.",
    description: "프로그래밍을 처음 접하는 학습자도 브라우저에서 바로 코드를 실행하며 값과 연산, 제어 흐름, 컬렉션·함수, 파일·오류, 클래스·상속과 시간복잡도까지 단계별로 익힙니다.",
    topics: ["값·연산·조건·반복", "컬렉션과 함수", "파일·예외·모듈", "클래스·상속·시간복잡도"],
    color: "var(--track-1)",
    recommendedPrerequisites: [],
    studyGuide: "처음 코딩을 배운다면 1번 모듈부터 위에서 아래로 순서대로 읽고, 본문 코드 셀을 실행하기 전에 출력을 먼저 예상해 보십시오. 우측 준비 실습(ex0)으로 문법을 확인한 뒤 본 실습과 확인 문제를 풀면 무리 없이 이어집니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.python,
  },
  {
    slug: "math",
    code: "MA",
    title: "수학 기초",
    summary: "수식 읽기와 함수·선형대수·미분과 최적화·확률·통계·정보이론을 손계산과 코드로 연결합니다.",
    description: "기초 기호 읽기부터 시작해 함수, 벡터와 행렬, 편미분과 경사하강법, 확률·통계·가능도와 엔트로피를 작은 숫자의 손계산과 Python 코드로 직접 확인합니다.",
    topics: ["수식 읽기·함수·수열", "벡터·행렬·선형변환", "미분과 최적화", "확률·통계·엔트로피"],
    color: "var(--track-2)",
    recommendedPrerequisites: [],
    studyGuide: "수식 기호가 낯설다면 첫 레슨의 수식 읽기 표부터 확인하십시오. 각 공식은 작은 숫자의 단계표로 손계산한 뒤 바로 아래 Python 코드로 검산하는 흐름으로 구성되어 있습니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.math,
  },
  {
    slug: "devtools",
    code: "DT",
    title: "개발 도구 (CLI · Git · Notebook)",
    summary: "터미널 명령줄, Git 버전 관리, GitHub 브랜치·PR 협업, Jupyter Notebook 재현 실험 환경을 익힙니다.",
    description: "터미널과 경로 다루기부터 시작해 Git 커밋·브랜치·충돌 해결·GitHub 협업과 Jupyter Notebook의 재현 가능한 실험 환경 구성을 단계별로 익힙니다.",
    topics: ["터미널·경로 기초", "Git 커밋·.gitignore", "브랜치·충돌·GitHub PR", "Jupyter · 재현성"],
    color: "var(--track-t)",
    recommendedPrerequisites: [],
    studyGuide: "로컬 개발 환경이 처음이라면 터미널 기초 레슨부터 순서대로 보십시오. 브라우저에서는 Python 시뮬레이션 실습으로 경로·무시 규칙·충돌 해결·시드 재현을 직접 검증할 수 있습니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.devtools,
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
    studyGuide: "NumPy의 배열 모양(shape)·축(axis)과 pandas의 인덱스 정렬 규칙을 도식과 코드 출력으로 먼저 익힌 뒤, 마지막 모듈의 중고차 매물 프로젝트로 전 과정을 통합해 보십시오.",
    moduleSlugs: FIELD_MODULE_SLUGS.data,
  },
  {
    slug: "ml",
    code: "ML",
    title: "머신러닝",
    summary: "AI 시스템 개요부터 문제 정의, 선형 모델, 평가 지표, 일반화와 대표 알고리즘을 다룹니다.",
    description: "AI 전체 지형도와 끝단-끝단 실행 예제로 시작해 데이터 누수 없이 예측 문제를 설계하고, 선형 모델·트리·앙상블·군집·PCA와 파이프라인을 교차검증과 지표로 검증합니다.",
    topics: ["AI 시스템 흐름", "회귀·분류·지표", "교차검증·일반화", "트리·부스팅·파이프라인"],
    color: "var(--track-4)",
    recommendedPrerequisites: ["python", "math", "data"],
    studyGuide: "AI가 처음이라면 첫 모듈(AI 시스템 개요)로 전체 그림을 잡은 뒤 문제 설정부터 차례로 진행하십시오. 이미 데이터 처리를 마쳤다면 ML-2(문제 설정과 실험 설계)부터 바로 시작해도 됩니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.ml,
  },
  {
    slug: "dl",
    code: "DL",
    title: "딥러닝",
    summary: "신경망과 역전파, PyTorch와 학습 안정화, CNN·RNN, 비전과 생성 모델을 학습합니다.",
    description: "다층 신경망과 자동미분 원리에서 출발해 PyTorch 기초, 초기화·정규화·전이학습, 합성곱·순환 신경망, 현대 비전 및 생성 모델 구조까지 실습합니다.",
    topics: ["역전파·최적화", "PyTorch·학습 안정화", "CNN · RNN", "비전 · 생성 모델"],
    color: "var(--track-5)",
    recommendedPrerequisites: ["ml"],
    studyGuide: "DL-1에서 NumPy와 미니 자동미분으로 역전파를 손에 익힌 뒤, DL-2의 첫 레슨(PyTorch 기초)을 먼저 학습하면 이후 정규화·드롭아웃·전이학습 코드가 매끄럽게 연결됩니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.dl,
  },
  {
    slug: "llm",
    code: "LM",
    title: "생성형 AI · LLM",
    summary: "트랜스포머, LLM 학습·정렬, RAG·멀티모달·평가, 에이전트·운영, 책임 있는 AI와 캡스톤을 다룹니다.",
    description: "토큰화와 셀프 어텐션에서 시작해 사전학습·디코딩·미세조정·추론 모델 정렬, RAG·멀티모달·도구 호출 에이전트, 운영 평가, 공정성·프라이버시와 종합 캡스톤 프로젝트까지 실전적으로 학습합니다.",
    topics: ["트랜스포머·파라미터", "사전학습·정렬·추론", "RAG · 멀티모달 · 에이전트", "안전성 · 캡스톤"],
    color: "var(--track-6)",
    recommendedPrerequisites: ["dl"],
    studyGuide: "LM-1~LM-4의 핵심 레슨으로 트랜스포머부터 에이전트·운영까지 큰 줄기를 먼저 완주하고, 관심에 따라 보충·심화 레슨과 LM-5(책임 있는 AI)·LM-6(캡스톤 프로젝트)로 확장하십시오.",
    moduleSlugs: FIELD_MODULE_SLUGS.llm,
  },
  {
    slug: "electromagnetism",
    code: "EM",
    title: "전자기학",
    summary: "전하와 전기장, 전압·전류·저항·직류 회로(KVL/KCL·전압 분배·전력), 자기장과 전자기 유도를 실험·코드와 함께 배웁니다.",
    description: "물리를 처음 배우는 분도 사칙연산과 SI 단위 접두사부터 시작할 수 있습니다. 전하·전기장·전위를 이해하고, 옴의 법칙·직류 회로·전압 분배기와 RC 회로를 계산한 뒤 자기장·전자기 유도·변압기·전자기파의 원리를 탐구합니다.",
    topics: ["전하·전기장·전압", "옴의 법칙·직류 회로·전력", "RC 회로·전압 분배", "자기장·전자기 유도·전자기파"],
    color: "var(--track-e)",
    recommendedPrerequisites: ["math"],
    studyGuide: "핵심 레슨을 위에서 순서대로 읽고, 본문의 인터랙티브 실험에서 먼저 결과를 예상한 뒤 변수를 하나씩 바꿔 관찰하십시오. 우측 Python 계산 실습과 확인 문제로 공식을 손에 익히고 직류 회로 프로젝트로 마무리하십시오.",
    moduleSlugs: FIELD_MODULE_SLUGS.electromagnetism,
  },
  {
    slug: "embedded",
    code: "ES",
    title: "임베디드 시스템",
    summary: "전압·0과 1·LED·버튼 입문에서 출발해 MCU 메모리·비트·C 포인터·MMIO, 인터럽트·타이머·ADC, UART·SPI·I2C, RTOS와 신뢰성까지 다룹니다.",
    description: "전자회로나 C 언어, 이진수가 처음인 입문자도 센서·MCU·구동기 구조와 2진수·16진수, LED·버튼(GPIO)부터 시작해 비트 마스크·메모리 맵·포인터와 구조체·MMIO, 인터럽트·타이머·ADC, UART·SPI·I2C 통신 버스, RTOS 실시간 스케줄링과 디버깅·신뢰성까지 단계별로 익힙니다.",
    topics: ["디지털 신호 · LED · 버튼", "MCU · 비트 · C 포인터 · MMIO", "인터럽트 · 타이머 · ADC", "UART · SPI · I2C · RTOS"],
    color: "var(--track-es)",
    recommendedPrerequisites: ["python"],
    studyGuide: "전자회로나 C 경험이 없어도 ES-1의 디지털 신호·LED·버튼 입문부터 순서대로 따라갈 수 있습니다. C 언어는 ES-2의 ‘C 언어 첫걸음’에서 배우고, 그 뒤로는 레지스터·인터럽트·통신 버스를 다루는 함수를 브라우저에서 C로 작성해 채점받습니다. 인터랙티브 실험에서 먼저 결과를 예상해 보고, 우측 확인 문제·출력 예측·C와 Python 자동 채점 실습과 마지막 센서 노드 프로젝트로 마무리하십시오.",
    moduleSlugs: FIELD_MODULE_SLUGS.embedded,
  },
  {
    slug: "os",
    code: "OS",
    title: "운영체제",
    summary: "운영체제는 여러 프로그램이 CPU·메모리·저장 장치를 함께 쓰도록 관리합니다. 프로그램의 실행 순서를 정하고, 메모리를 할당하고, 파일을 저장하는 방법을 작은 값으로 계산한 뒤 Python 코드로 확인합니다.",
    description: "프로그램 하나가 실행되는 과정부터 시작해, 운영체제가 CPU·메모리·저장 장치를 여러 프로그램에 할당하는 방법을 배웁니다. 실행 중인 프로그램(프로세스)의 상태와 실행 순서, 여러 작업이 같은 데이터를 동시에 변경할 때 생기는 오류와 예방 방법, 메모리가 부족할 때의 처리, 파일을 저장 장치에 기록하는 방법을 차례로 다룹니다. 모든 계산은 작은 수로 직접 해 보고 Python 코드로 확인합니다.",
    topics: ["커널 · 시스템 콜 · 인터럽트", "프로세스 · 스레드 · 스케줄링", "동기화 · 교착 상태", "가상 메모리 · 파일 시스템"],
    color: "var(--track-os)",
    recommendedPrerequisites: ["python"],
    studyGuide: "C 언어나 리눅스(Linux)를 사용한 적이 없어도 OS-1부터 순서대로 배울 수 있습니다. 본문의 표를 직접 계산한 뒤 Python 코드의 결과와 비교하고, 실험에서 값을 바꾸어 결과가 달라지는 이유를 확인하십시오. C를 배웠다면 운영체제의 일부를 C로 작성하는 선택 실습도 풀 수 있습니다. 마지막 모듈에서는 실행 순서 결정, 메모리 관리, 파일 저장을 하나의 프로그램으로 구현합니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.os,
  },
  {
    slug: "html-css",
    code: "HC",
    title: "HTML·CSS",
    summary: "웹 페이지의 내용은 HTML로, 모양은 CSS로 작성합니다. 링크·이미지·표·입력 양식부터 색·글꼴·배치·애니메이션까지 배워 휴대폰과 PC에서 모두 읽기 쉬운 페이지를 만듭니다. 코드를 수정하면 결과가 옆 화면에 바로 표시됩니다.",
    description: "프로그래밍이 처음이어도 태그 하나부터 시작할 수 있습니다. 주소를 입력했을 때 화면이 표시되기까지의 과정을 먼저 배운 뒤, HTML로 문장·링크·이미지·표·입력 양식(폼)을 작성하고 브라우저의 입력 검사 기능을 사용합니다. CSS에서는 한 요소에 여러 규칙이 적용될 때 어느 규칙이 우선하는지 판단하고, 글자와 배경의 명암 대비, 줄의 길이, 마우스를 올리거나 선택했을 때의 모양을 지정합니다. 이어서 Flexbox와 Grid로 요소를 배치하고 전환과 애니메이션을 추가해, 화면 너비에 맞게 배치가 달라지는 행사 안내 페이지를 완성합니다.",
    topics: ["문서 구조 · 링크 · 이미지", "표 · 폼 · 입력 검사", "색 · 글꼴 · 상태 · 변수", "Flexbox · Grid · 반응형 · 애니메이션"],
    color: "var(--track-html)",
    recommendedPrerequisites: [],
    studyGuide: "프로그래밍이 처음이어도 HC-1부터 순서대로 배울 수 있습니다. 편집기에서 코드를 수정하면 미리보기가 바로 변경되므로, 수정하기 전에 결과를 먼저 예상하십시오. HTML 레슨에서는 내용의 의미에 맞는 태그를 선택했는지, CSS 레슨에서는 화면 너비를 변경해도 내용이 넘치지 않는지 확인하십시오. 버튼을 눌렀을 때 동작하는 기능은 JavaScript와 웹 개발 분야에서 이어서 배웁니다.",
    moduleSlugs: FIELD_MODULE_SLUGS["html-css"],
  },
  {
    slug: "javascript",
    code: "JS",
    title: "JavaScript",
    summary: "웹 브라우저에서 실행되는 프로그래밍 언어 JavaScript를 배웁니다. 값과 조건, 함수부터 배열과 객체, 문자열과 날짜, 탐색과 정렬까지 익혀, 간단한 기호로 작성한 문서를 웹 페이지로 변환하는 프로그램을 만듭니다.",
    description: "프로그래밍이 처음이어도 값 하나를 출력하는 것부터 시작할 수 있습니다. 조건과 반복, 함수, 배열과 객체로 기초를 배운 뒤, 정규 표현식으로 문자열을 검색하고 바꾸며, 소수 계산의 오차와 시간대의 차이를 처리합니다. Map과 Set으로 데이터를 분류하고, 함수가 자기 자신을 호출하는 재귀로 여러 단계로 이루어진 데이터를 처리하며, 반복자와 제너레이터로 필요한 값만 계산합니다. 마지막에는 간단한 기호로 작성한 문서(마크다운)를 웹 페이지로 변환하는 프로그램을 완성합니다.",
    topics: ["값 · 조건 · 함수", "배열 · 객체 · Map · Set", "문자열 · 정규 표현식 · 숫자 · 날짜", "재귀 · 반복자 · 탐색과 정렬"],
    color: "var(--track-javascript)",
    recommendedPrerequisites: [],
    studyGuide: "프로그래밍이 처음이어도 JS-1부터 순서대로 배울 수 있습니다. 실행하기 전에 출력을 먼저 예상하고, 결과가 다르면 어느 줄부터 달라졌는지 확인하십시오. Python을 배웠다면 JS-1에서 두 언어의 차이(자료형 변환, ===, 참조)를 비교하며 빠르게 학습할 수 있습니다. 코드는 프로그램을 설치하지 않아도 브라우저 안의 분리된 실행 환경에서 실행됩니다. 화면을 변경하고 서버와 통신하는 방법은 웹 개발 분야에서 이어서 배웁니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.javascript,
  },
  {
    slug: "web",
    code: "WEB",
    title: "웹 개발",
    summary: "버튼·입력 칸·목록이 사용자의 조작에 반응하는 화면을 만들고, 서버와 데이터를 주고받는 앱을 완성합니다. 상태 관리와 테스트, 보안도 함께 배웁니다. 코드를 수정하면 결과가 옆 화면에 바로 표시됩니다.",
    description: "HTML·CSS와 JavaScript를 함께 사용해 사용자의 조작에 반응하는 화면을 만듭니다. 버튼·입력·목록에서 발생하는 이벤트를 처리하고, 서버의 응답처럼 시간이 걸리는 작업을 기다리는 비동기 코드의 실행 순서를 파악하며, fetch로 서버와 데이터를 주고받습니다. 이어서 앱의 데이터(상태)와 화면을 표시하는 코드를 분리하고 자동 테스트를 작성합니다. 마지막에는 XSS와 CSRF 공격이 발생하는 이유와 방어 방법, 다른 사이트의 요청을 제한하는 CORS를 배우고 할 일 앱을 완성합니다.",
    topics: ["DOM · 이벤트 · 폼 · 저장소", "비동기 · HTTP · fetch", "상태 관리 · 컴포넌트 · 테스트", "XSS · 쿠키 · CORS · CSRF"],
    color: "var(--track-web)",
    recommendedPrerequisites: ["html-css", "javascript"],
    studyGuide: "HTML·CSS 분야의 첫 모듈(HC-1)과 JavaScript 분야의 첫 모듈(JS-1)을 마치면 시작할 수 있습니다. 편집기에서 코드를 수정하면 미리보기가 바로 변경되므로, 수정하기 전에 결과를 먼저 예상하십시오. 실습 코드는 브라우저 안의 분리된 화면에서 실행되고, 통신 실습에서는 연습용 서버가 응답합니다. 마지막 모듈에서 할 일 앱을 처음부터 끝까지 구현합니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.web,
  },
  {
    slug: "c",
    code: "C",
    title: "C 언어",
    summary: "메모리를 직접 다루는 프로그래밍 언어 C를 배웁니다. 첫 프로그램부터 배열과 문자열, 포인터, 동적 메모리까지 익힌 뒤 자료구조를 구현하고, 여러 파일로 된 프로그램을 완성합니다. 메모리를 잘못 사용하면 줄 번호와 원인을 알려 줍니다.",
    description: "프로그래밍이 처음이어도 첫 프로그램을 작성하는 것부터 시작할 수 있습니다. 자료형과 함수, 배열과 문자열을 배우고, 포인터와 구조체로 메모리에 저장된 데이터를 직접 다룹니다. 이어서 실행 중에 크기를 늘리는 동적 배열과 연결 리스트, 해시 테이블을 구현하고, 정렬과 탐색에 필요한 계산 횟수를 비교합니다. 마지막에는 파일 입출력과 오류 처리, 테스트를 갖춘 명령줄 프로그램을 완성합니다.",
    topics: ["컴파일 · 자료형 · 함수", "배열 · 문자열 · 포인터", "구조체 · malloc · 연결 리스트", "정렬 · 해시 테이블 · 파일"],
    color: "var(--track-c)",
    recommendedPrerequisites: [],
    studyGuide: "프로그래밍이 처음이어도 C-1부터 순서대로 배울 수 있습니다. 실행하기 전에 출력을 먼저 예상하고, 오류가 발생하면 첫 번째 오류의 줄 번호부터 확인하십시오. C 코드를 실행 파일로 변환하는 컴파일러(약 22MB)는 처음 한 번만 내려받으며 브라우저 안에서 실행됩니다. 배열의 범위를 벗어나거나 할당한 메모리를 해제하지 않으면 실행 환경이 해당 줄을 알려 줍니다. 포인터가 어려우면 C-3의 실험에서 문장을 하나씩 실행하며 주소와 값을 확인하십시오. 마지막 모듈에서 수입과 지출을 파일에 저장하는 가계부 프로그램을 완성합니다. 이후에는 임베디드 시스템 분야에서 하드웨어를 제어하는 C를, 운영체제 분야의 선택 실습에서 운영체제의 일부를 구현하는 C를 이어서 배울 수 있습니다.",
    moduleSlugs: FIELD_MODULE_SLUGS.c,
  },
  {
    slug: "logic-circuits",
    code: "LC",
    title: "논리회로",
    summary: "컴퓨터와 디지털 장치를 이루는 논리회로를 배웁니다. 이진수와 논리 게이트에서 시작해 덧셈기와 멀티플렉서, 값을 저장하는 플립플롭과 카운터, 유한 상태 기계까지 진리표와 논리식으로 설계하고, 실험과 Python 코드로 동작을 확인합니다.",
    description: "전자회로를 배운 적이 없어도 전압을 0과 1로 해석하는 규칙부터 시작할 수 있습니다. 이진수와 2의 보수로 수를 표현하고, 논리 게이트와 불 대수로 논리식을 만든 뒤 카르노 맵으로 게이트 수를 줄입니다. 이어서 덧셈기·디코더·멀티플렉서처럼 현재 입력만으로 출력이 정해지는 조합 논리 회로와, 플립플롭·레지스터·카운터처럼 이전 값을 저장하는 순차 논리 회로를 설계합니다. 마지막에는 유한 상태 기계와 메모리를 배우고, 논리 게이트로 구성한 8비트 곱셈 장치를 Python으로 완성합니다.",
    topics: ["이진수 · 2의 보수 · 오버플로", "논리 게이트 · 불 대수 · 카르노 맵", "덧셈기 · 디코더 · 멀티플렉서", "플립플롭 · 카운터 · 상태 기계 · 메모리"],
    color: "var(--track-logic)",
    recommendedPrerequisites: ["python"],
    studyGuide: "전자회로나 디지털 부품을 다룬 적이 없어도 LC-1부터 순서대로 배울 수 있습니다. 진리표와 단계표를 먼저 손으로 작성한 뒤 실험의 결과와 비교하고, 같은 회로를 Python 함수로 작성해 자동 채점으로 확인하십시오. 실습 코드에 나오는 Python 문법은 레슨 안에서 표로 설명합니다. 컴퓨터 구조론을 배우려면 LC-1, LC-2, LC-4, LC-5의 핵심 레슨을 먼저 학습하십시오.",
    moduleSlugs: FIELD_MODULE_SLUGS["logic-circuits"],
  },
  {
    slug: "computer-architecture",
    code: "CA",
    title: "컴퓨터 구조론",
    summary: "프로그램이 하드웨어에서 실행되는 과정을 배웁니다. 컴퓨터의 구성과 성능 식에서 시작해 RISC-V 명령어, 산술 연산 장치, 데이터패스와 파이프라인, 캐시, 입출력과 멀티코어까지 단계별로 학습하고, 실험과 Python 코드로 동작을 확인합니다.",
    description: "논리회로 분야에서 배운 덧셈기와 레지스터, 상태 기계를 연결해 명령어를 실행하는 프로세서를 구성합니다. 먼저 명령어 수와 CPI, 클록 주파수로 실행 시간을 계산하고, RISC-V 명령어로 반복문과 함수 호출을 작성합니다. 이어서 곱셈기와 부동소수점 표현, 한 클록에 명령어 하나를 실행하는 데이터패스, 여러 명령어를 겹쳐 실행하는 파이프라인을 배웁니다. 마지막에는 캐시의 구조와 적중률, 인터럽트와 DMA, 멀티코어의 캐시 일관성을 다루고, 실행 시간을 분석하는 RISC-V 시뮬레이터를 Python으로 완성합니다.",
    topics: ["성능 식 · 암달의 법칙 · RISC-V 명령어", "곱셈기 · IEEE 754 부동소수점", "데이터패스 · 파이프라인 · 분기 예측", "캐시 · 입출력 · 멀티코어"],
    color: "var(--track-architecture)",
    recommendedPrerequisites: ["python", "logic-circuits"],
    studyGuide: "논리회로 분야에서 LC-1, LC-2, LC-4, LC-5의 핵심 레슨을 먼저 학습한 뒤 CA-1부터 순서대로 배우십시오. 덧셈기와 멀티플렉서, 레지스터가 이후의 회로에 그대로 사용됩니다. 단계표를 손으로 작성한 뒤 실험의 결과와 비교하고, 같은 동작을 Python으로 작성해 자동 채점으로 확인하십시오. 운영체제 분야를 배웠다면 인터럽트와 가상 메모리를 하드웨어의 관점에서 다시 확인할 수 있습니다.",
    moduleSlugs: FIELD_MODULE_SLUGS["computer-architecture"],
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
  os: "os",
  html: "html-css",
  javascript: "javascript",
  web: "web",
  c: "c",
  logic: "logic-circuits",
  architecture: "computer-architecture",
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
