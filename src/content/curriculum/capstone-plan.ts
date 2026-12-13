// 준비 안내는 레슨 잠금과 관계없이 읽을 수 있어야 한다. 화면과 레슨이 같은 단계표를 사용한다.
export const CAPSTONE_PLAN_HREF = "/learn/llm/capstone-project/capstone-design#capstone-plan";
export const CAPSTONE_PLAN = [
  { week: 10, title: "주제 초안", timing: "머신러닝 분야를 마친 시점(참고 일정 10주)", task: "유형과 주제를 고르고 문제·가설·성공 기준·사용할 데이터를 한 문단 계획서로 정리합니다." },
  { week: 12, title: "데이터와 기준 모델", timing: "딥러닝 분야를 마친 시점(참고 일정 12주)", task: "데이터를 확보하고 학습·평가 분할을 고정한 뒤, 기준 모델의 점수를 여러 시드로 확인합니다." },
  { week: 15, title: "평가와 위험 점검", timing: "생성형 AI·LLM 주요 모듈을 마친 시점(참고 일정 15주)", task: "제안 방법과 기준 모델을 같은 조건에서 비교하고, 위험 점검표와 모델카드 초안을 작성합니다." },
  { week: 16, title: "최종 자기 점검", timing: "캡스톤 마무리 시점(참고 일정 16주)", task: "실행 환경 초기화 후 전체 실행으로 재현을 확인하고, 리포트·모델카드·발표 개요·성찰문을 작성해 자기 점검합니다. 공유와 발표는 선택입니다." },
] as const;
