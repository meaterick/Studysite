import { TRACKS, getTrack } from "./curriculum/tracks";
import type { TrackId } from "./types";

const fieldInfo: Record<TrackId, { description: string; topics: string[]; studyGuide?: string }> = {
  intro: { description: "AI 시스템의 개요를 학습하고 예측·생성 예제를 실행합니다.", topics: [] },
  programming: { description: "값과 연산부터 함수·자료구조·파일·예외 처리·클래스까지, 작은 프로그램을 직접 실행하며 Python 문법을 익힙니다.", topics: ["값·연산·조건문·반복문", "컬렉션과 함수", "파일·오류·모듈", "클래스와 시간복잡도"] },
  math: { description: "데이터와 모델을 설명하는 수학 개념을 손계산과 코드로 확인합니다.", topics: ["함수·수열·벡터와 행렬", "미분과 최적화", "확률·통계·가능도와 정보량"] },
  data: { description: "원본 데이터를 읽고 정리해 분석에 쓸 수 있는 형태로 바꿉니다.", topics: ["NumPy", "pandas", "데이터 정제·탐색·특성 공학"] },
  ml: { description: "예측 모델을 학습시키고 어떤 실험과 지표로 성능을 평가할지 익힙니다.", topics: ["회귀와 분류", "교차검증", "모델 평가·대표 알고리즘"] },
  dl: { description: "신경망이 학습하는 원리를 이해하고 이미지와 시퀀스 모델을 실습합니다.", topics: ["신경망·역전파·학습 안정화", "PyTorch", "CNN과 RNN"] },
  genai: { description: "언어 모델의 구조와 학습 방법을 이해하고 검색과 도구를 결합한 시스템을 실습합니다.", topics: ["트랜스포머", "LLM 학습", "RAG·에이전트·평가와 운영"] },
  capstone: { description: "관심 있는 문제를 정해 실험을 설계하고 결과와 한계를 정리합니다.", topics: ["문제 정의", "실험과 평가", "보고서와 모델카드"] },
  devtools: { description: "Git으로 코드 변경 이력을 남기고, Jupyter Notebook에서 같은 결과를 다시 얻는 실행 방법을 익힙니다. 완료 조건이 없는 선택 분야입니다.", topics: ["Git과 버전 관리", "Jupyter Notebook", "재현 가능한 실행"] },
  extension: { description: "책임 있는 AI, 컴퓨터 비전, 생성 모델 등 관심 주제를 더 깊이 탐색합니다.", topics: ["책임 있는 AI", "컴퓨터 비전", "생성 모델"] },
  electromagnetism: {
    description: "물리를 처음 배우는 분도 사칙연산부터 시작할 수 있습니다. 전하와 전기장을 익히고, 직류 회로의 전류를 계산한 뒤 자기장과 전자기 유도를 살펴봅니다.",
    topics: ["전하·전기장·전압", "전류·저항·직류 회로", "자기장·전자기 유도·전자기파"],
    studyGuide: "핵심 레슨은 위에서부터 순서대로 공부하십시오. 실험에서는 먼저 결과를 예상하고, 한 번에 변수 하나를 바꿔 관찰값을 기록하십시오. 확인 문제와 모듈의 백지 복습으로 이해를 점검한 뒤, 보충 레슨에서 축전기·RC 회로·전동기에 적용할 수 있습니다.",
  },
  embedded: {
    description: "마이크로컨트롤러의 메모리 구조와 비트 연산부터 시작해 GPIO·인터럽트·타이머·ADC, UART·SPI·I2C 통신 버스, RTOS 스케줄링과 시스템 신뢰성까지 학습합니다.",
    topics: ["MCU 구조·비트 연산·MMIO", "GPIO·인터럽트·타이머·ADC", "UART·SPI·I2C 통신 버스", "RTOS 스케줄링·동기화·신뢰성"],
    studyGuide: "핵심 레슨은 위에서부터 순서대로 공부하십시오. 본문의 C 펌웨어 패턴을 확인하고 Python 시뮬레이션 셀을 직접 실행해 레지스터 값과 타이밍을 검증하십시오. 브라우저 실험에서는 먼저 결과를 계산해 예상한 뒤 변수를 바꿔 관찰값과 비교하고, 확인 문제·코딩 실습·백지 복습으로 이해를 점검하십시오.",
  },
};

export function learningField(id: TrackId) {
  return { ...getTrack(id), ...fieldInfo[id] };
}

export const LEARNING_FIELDS = TRACKS.filter((track) => track.id !== "intro").map((track) => learningField(track.id));
