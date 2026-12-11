"use server";

import { findExercise } from "@/content/course";
import { fieldOfModule } from "@/content/catalog";
import { requireUser } from "./dal";
import { consumeRate, RateLimitError, RATE_LIMIT_MESSAGE, RATE_RULES } from "./rateLimit";
import { getExerciseItem, updateExerciseItem, type ExerciseState } from "./learningStore";
import { learnHref, projectHref } from "./routes";
import { checkAndGrantMilestones, grantCompanionReward, touchFieldActivity, type RewardGrantResult } from "./companion/engine";

// 코딩 실습 서버 액션. 학습자 코드는 브라우저(Pyodide)에서만 실행되고, 여기서는 채점 결과·힌트 사용을 기록한다.
// 개편 후 잠금 없이 자율 학습을 지원한다.

async function loadExercise(exerciseId: string) {
  const found = findExercise(exerciseId);
  if (!found) throw new Error("NOT_FOUND");
  const field = fieldOfModule(found.module.slug);
  const from = found.challenge ? projectHref(field.slug, found.module.slug) : learnHref(field.slug, found.module.slug, found.lesson.id);
  const user = await requireUser(from);
  return { userId: user.id, exercise: found.exercise, field, module: found.module, lessonId: found.challenge ? undefined : found.lesson.id };
}

function count(value: unknown, max: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? Math.min(n, max) : 0;
}

const emptyState = (total = 0): ExerciseState => ({ attempts: 0, bestPassed: 0, total, hintsUsed: 0 });

/** 브라우저에서 채점한 결과를 기록한다. 최초 통과 여부를 반환해 도트 캐릭터 보상에 연동한다. */
export async function recordExerciseGrade(exerciseId: string, passed: number, total: number) {
  const { userId, field, module, lessonId } = await loadExercise(exerciseId);
  if (!consumeRate(`learn:${userId}`, RATE_RULES.learningWrite)) return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  if (lessonId) touchFieldActivity(userId, field.slug, lessonId);
  const t = count(total, 100);
  const p = Math.min(count(passed, 100), t);
  const firstPass = updateExerciseItem(userId, exerciseId, (existing) => {
    const prev = existing ?? emptyState(t);
    const now = new Date().toISOString();
    const solved = t > 0 && p === t;
    return {
      next: {
        ...prev,
        attempts: prev.attempts + 1,
        bestPassed: Math.max(prev.bestPassed, p),
        total: t,
        lastGradedAt: now,
        passedAt: prev.passedAt ?? (solved ? now : undefined),
      },
      result: solved && !prev.passedAt,
    };
  });

  let reward: RewardGrantResult | undefined;
  if (firstPass) {
    reward = grantCompanionReward(userId, {
      sourceKind: "lab_pass",
      sourceId: exerciseId,
      fieldSlug: field.slug,
    });
    const milestones = checkAndGrantMilestones(userId, field.slug, module.slug);
    if (milestones.length > 0) {
      const last = milestones[milestones.length - 1];
      reward = {
        ...reward,
        totalXp: last.totalXp,
        stage: last.stage,
        leveledUp: reward.leveledUp || last.stage > reward.previousStage,
        stageName: last.stageName,
        spriteUrl: last.spriteUrl,
        milestones,
      };
    }
  }
  return { ok: true as const, firstPass, reward };
}

/** 열어 본 힌트 수를 기록한다(모범 답안 공개 조건). */
export async function recordExerciseHint(exerciseId: string, shown: number) {
  const { userId, exercise } = await loadExercise(exerciseId);
  if (!consumeRate(`learn:${userId}`, RATE_RULES.learningWrite)) throw new RateLimitError();
  const n = count(shown, exercise.hints.length);
  updateExerciseItem(userId, exerciseId, (existing) => {
    const prev = existing ?? emptyState();
    return { next: { ...prev, hintsUsed: Math.max(prev.hintsUsed, n) }, result: undefined };
  });
}

/**
 * 모범 답안을 돌려준다. 모든 항목을 통과했거나, 한 번 이상 채점해 보고 힌트를 모두 본 뒤에만 공개한다.
 * (채점은 브라우저에서 하므로 통과 기록은 학습자가 보고한 값이다. 이 조건은 먼저 스스로 풀어 보도록 하기 위한 장치다.)
 */
export async function getExerciseSolution(exerciseId: string) {
  const { userId, exercise } = await loadExercise(exerciseId);
  if (!consumeRate(`learn:${userId}`, RATE_RULES.learningWrite)) throw new RateLimitError();
  const state = getExerciseItem(userId, exerciseId);
  const allowed = !!state?.passedAt || (!!state && state.attempts > 0 && state.hintsUsed >= exercise.hints.length);
  if (!allowed) return { ok: false as const, error: "한 번 이상 채점하고 힌트를 모두 확인한 뒤에 모범 답안을 볼 수 있습니다." };
  updateExerciseItem(userId, exerciseId, (existing) => {
    const prev = existing ?? emptyState();
    return { next: { ...prev, solutionViewedAt: prev.solutionViewedAt ?? new Date().toISOString() }, result: undefined };
  });
  return { ok: true as const, solution: exercise.solution };
}
