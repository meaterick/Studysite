import type { CompanionDefinition, CompanionStageMeta } from "./catalog";

export type RewardSourceKind =
  | "check_pass"
  | "predict_pass"
  | "lab_pass"
  | "project_pass"
  | "module_milestone"
  | "field_milestone";

export const REWARD_XP: Record<RewardSourceKind, number> = {
  check_pass: 10,
  predict_pass: 15,
  lab_pass: 35,
  project_pass: 60,
  module_milestone: 40,
  field_milestone: 150,
};

export const REWARD_LABEL: Record<RewardSourceKind, string> = {
  check_pass: "확인 문제 정답",
  predict_pass: "출력 예측 정답",
  lab_pass: "코딩 실습 통과",
  project_pass: "미니 프로젝트 통과",
  module_milestone: "모듈 자동 채점 완료",
  field_milestone: "분야 전체 완주",
};

export function stageForXp(def: CompanionDefinition, xp: number): CompanionStageMeta {
  let current = def.stages[0];
  for (const s of def.stages) {
    if (xp >= s.minXp) current = s;
  }
  return current;
}

export function xpProgressInStage(def: CompanionDefinition, xp: number): {
  current: CompanionStageMeta;
  next?: CompanionStageMeta;
  xpInStage: number;
  xpSpan: number;
  xpToNext: number;
  pct: number;
} {
  const current = stageForXp(def, xp);
  const idx = def.stages.findIndex((s) => s.stage === current.stage);
  const next = idx >= 0 && idx < def.stages.length - 1 ? def.stages[idx + 1] : undefined;
  if (!next) {
    return { current, next: undefined, xpInStage: xp - current.minXp, xpSpan: 0, xpToNext: 0, pct: 100 };
  }
  const xpSpan = Math.max(1, next.minXp - current.minXp);
  const xpInStage = Math.max(0, xp - current.minXp);
  const xpToNext = Math.max(0, next.minXp - xp);
  const pct = Math.min(100, Math.round((xpInStage / xpSpan) * 100));
  return { current, next, xpInStage, xpSpan, xpToNext, pct };
}

/**
 * 무처벌 원칙의 따뜻한 인사말. 쉬었다 돌아와도 절대 질책하거나 감소 경고를 띄우지 않는다.
 */
export function companionGreeting(stage: number, xp: number, topFieldTitle?: string): string {
  if (xp === 0) {
    return "반가워요! 관심 있는 분야를 하나 골라 첫 확인 문제나 코딩 실습을 풀어 볼까요?";
  }
  if (stage === 1) {
    return topFieldTitle
      ? `${topFieldTitle} 에너지가 모이고 있어요! 조금만 더 채우면 곧 부화할 것 같아요.`
      : "코어가 따뜻하게 빛나고 있어요. 편한 속도로 하나씩 풀어 나가 봐요!";
  }
  if (stage === 2) {
    return topFieldTitle
      ? `${topFieldTitle} 쪽 회로가 반짝반짝해요! 오늘도 재미있는 개념 하나 만나 볼까요?`
      : "언제 돌아와도 괜찮아요. 오늘은 어떤 분야를 탐험해 볼까요?";
  }
  if (stage === 3) {
    return topFieldTitle
      ? `${topFieldTitle} 탐험 실력이 부쩍 늘었어요! 새로운 분야를 넘나들어도 좋아요.`
      : "탄탄하게 성장 중이에요. 원하는 모듈부터 자유롭게 이어 가 보세요!";
  }
  if (stage === 4) {
    return topFieldTitle
      ? `${topFieldTitle} 부스터 가동 완료! 이제 최고 단계 진화까지 한 걸음 남았어요.`
      : "엔지니어 봇이 준비됐어요. 코딩 실습과 프로젝트로 실력을 다져 봐요!";
  }
  return topFieldTitle
    ? `${topFieldTitle} 마스터 에너지로 빛나고 있어요! 다른 분야도 함께 정복해 볼까요?`
    : "최고 단계 아키텍트 봇에 도달했어요! 앞으로도 자유롭게 탐구를 이어 가요.";
}
