import { TRACKS, getTrack } from "./curriculum/tracks";
import type { TrackId } from "./types";

const fieldInfo: Record<TrackId, { description: string; topics: string[]; studyGuide?: string }> = {
  intro: { description: "AI 시스템의 개요를 학습하고 예측·생성 예제를 실행합니다.", topics: [] },
  programming: {
    description: "값과 연산부터 함수·자료구조·파일·예외 처리·클래스·상속까지, 작은 프로그램을 직접 실행하며 Python 문법을 익힙니다.",
    topics: ["값·연산·조건문·반복문", "컬렉션과 함수", "파일·오류·모듈", "클래스·상속·시간복잡도"],
    studyGuide: "프로그래밍이 처음이라면 1번 모듈부터 위에서 순서대로 학습하십시오. 본문 코드 셀의 출력을 먼저 예상한 뒤 실행하고, 준비 실습과 본 실습으로 문법을 확인하십시오.",
  },
  math: {
    description: "수식 기호 읽기부터 시작해 데이터와 모델을 설명하는 수학 개념을 손계산과 코드로 확인합니다.",
    topics: ["수식 읽기·함수·수열·벡터와 행렬", "미분과 최적화", "확률·통계·가능도와 정보량"],
    studyGuide: "첫 레슨의 수식 읽기 안내부터 확인하고, 각 공식의 작은 숫자 단계표를 손으로 따라간 뒤 Python 셀로 검산하십시오.",
  },
  data: { description: "원본 데이터를 읽고 정리해 분석에 쓸 수 있는 형태로 바꿉니다.", topics: ["NumPy", "pandas", "데이터 정제·탐색·특성 공학"] },
  ml: { description: "예측 모델을 학습시키고 어떤 실험과 지표로 성능을 평가할지 익힙니다.", topics: ["회귀와 분류", "교차검증", "모델 평가·대표 알고리즘"] },
  dl: { description: "신경망이 학습하는 원리를 이해하고 PyTorch로 이미지와 시퀀스 모델을 실습합니다.", topics: ["신경망·역전파", "PyTorch·학습 안정화", "CNN과 RNN"] },
  genai: { description: "언어 모델의 구조와 학습 방법을 이해하고 검색과 도구를 결합한 시스템을 실습합니다.", topics: ["트랜스포머", "LLM 학습", "RAG·에이전트·평가와 운영"] },
  capstone: { description: "관심 있는 문제를 정해 실험을 설계하고 결과와 한계를 정리합니다.", topics: ["문제 정의", "실험과 평가", "보고서와 모델카드"] },
  devtools: {
    description: "터미널 명령줄 기초부터 Git 버전 관리, GitHub 브랜치·PR 협업, Jupyter Notebook에서 같은 결과를 다시 얻는 재현 실행 방법까지 익힙니다.",
    topics: ["터미널·경로 기초", "Git과 버전 관리", "브랜치·충돌·GitHub PR", "Jupyter Notebook·재현성"],
    studyGuide: "핵심 레슨을 위에서 순서대로 학습하며 터미널 경로, Git 커밋과 브랜치, 노트북 재현성 실습을 직접 검증하십시오.",
  },
  extension: { description: "책임 있는 AI, 컴퓨터 비전, 생성 모델 등 관심 주제를 더 깊이 탐색합니다.", topics: ["책임 있는 AI", "컴퓨터 비전", "생성 모델"] },
  electromagnetism: {
    description: "물리를 처음 배우는 분도 사칙연산부터 시작할 수 있습니다. 전하와 전기장을 익히고, 직류 회로의 전류·전력·전압 분배를 계산한 뒤 자기장과 전자기 유도를 살펴봅니다.",
    topics: ["전하·전기장·전압", "전류·저항·직류 회로·전력", "자기장·전자기 유도·전자기파"],
    studyGuide: "핵심 레슨은 위에서부터 순서대로 공부하십시오. 인터랙티브 실험에서 먼저 결과를 예상하고 변수를 바꿔 관찰값을 기록한 뒤, Python 계산 실습과 확인 문제로 이해를 점검하십시오.",
  },
  embedded: {
    description: "전자회로나 C 언어를 처음 배우는 분도 센서·MCU·구동기 구조와 2진수·16진수, LED·버튼(GPIO)부터 시작할 수 있습니다. 이후 비트 마스크·메모리·임베디드 C 포인터·MMIO, 인터럽트·타이머·ADC, UART·SPI·I2C 통신 버스, RTOS 실시간 스케줄링과 디버깅·신뢰성까지 한 흐름으로 익힙니다.",
    topics: ["입문·2진수·16진수·GPIO", "비트 제어·MCU 메모리·C 포인터·MMIO", "인터럽트·타이머·PWM·ADC", "UART·SPI·I2C·RTOS·신뢰성"],
    studyGuide: "ES-1의 디지털 신호·LED·버튼 입문부터 위에서 차례대로 공부하십시오. 인터랙티브 실험에서 먼저 결과를 예상해 보고, 우측 확인 문제·출력 예측·C와 Python 코딩 실습과 모듈 백지 복습으로 이해를 점검하십시오.",
  },
  os: {
    description: "프로그램 하나가 실행되는 과정에서 출발해, 운영체제가 CPU·메모리·저장 장치를 여러 프로그램에 나누어 주는 원리를 배웁니다. 각 알고리즘을 작은 숫자로 계산하고 Python으로 시뮬레이션합니다.",
    topics: ["커널 모드·시스템 콜·인터럽트", "프로세스·스레드·CPU 스케줄링", "잠금·세마포어·교착 상태", "페이징·페이지 교체·파일 시스템"],
    studyGuide: "OS-1의 시스템 콜과 인터럽트부터 순서대로 공부하십시오. 본문의 단계표를 손으로 따라 계산한 뒤 Python 코드로 검산하고, 브라우저 실험에서 값을 바꿔 결과가 달라지는 이유를 확인하십시오. C 언어나 리눅스를 써 본 적이 없어도 따라갈 수 있습니다. 커널 코드를 C로 구현하는 실습은 선택입니다.",
  },
  web: {
    description: "주소를 입력하면 화면이 나타나는 과정에서 출발해 HTML과 CSS로 화면을 만들고, JavaScript로 입력과 목록을 다루고, 서버와 데이터를 주고받는 앱을 완성합니다. 코드를 고치면 옆의 미리보기가 바로 바뀝니다.",
    topics: ["HTML·CSS·반응형 배치", "JavaScript·DOM·이벤트", "이벤트 루프·Promise·fetch", "상태 관리·테스트·웹 보안"],
    studyGuide: "프로그래밍이 처음이어도 WEB-1의 HTML부터 순서대로 따라갈 수 있습니다. 코드를 고치기 전에 화면이 어떻게 바뀔지 먼저 예상하고, 미리보기와 비교하십시오. 자동 채점 실습은 통과 조건을 먼저 읽고 시작하면 헤매지 않습니다.",
  },
  c: {
    description: "첫 프로그램을 컴파일하는 것에서 출발해 배열과 문자열, 포인터, 구조체와 동적 메모리를 익히고, 자료구조와 파일 입출력으로 명령줄 프로그램을 완성합니다. 배열의 범위를 벗어나거나 메모리를 해제하지 않으면 그 줄을 바로 알려 줍니다.",
    topics: ["컴파일·자료형·함수·입력", "배열·문자열·포인터", "구조체·malloc·연결 리스트", "정렬·탐색·해시 테이블·파일"],
    studyGuide: "프로그래밍이 처음이어도 C-1부터 순서대로 따라갈 수 있습니다. 실행하기 전에 출력을 먼저 예상하고, 오류가 나면 첫 번째 오류의 줄 번호부터 확인하십시오. 포인터를 다룰 때는 실험에서 문장을 하나씩 실행하며 주소와 값을 확인하십시오.",
  },
};

export function learningField(id: TrackId) {
  return { ...getTrack(id), ...fieldInfo[id] };
}

export const LEARNING_FIELDS = TRACKS.filter((track) => track.id !== "intro").map((track) => learningField(track.id));
