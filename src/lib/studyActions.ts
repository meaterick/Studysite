"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createElement, type ReactNode } from "react";
import { getLesson, getModule, moduleOfAssignment, recallKey } from "@/content/course";
import { fieldOfModule } from "@/content/catalog";
import { parseMarkdown } from "@/content/markdown";
import { BlocksRenderer, Inline } from "@/components/MarkdownBlocks";
import { requireUser } from "./dal";
import { consumeRate, RateLimitError, RATE_LIMIT_MESSAGE, RATE_RULES, type RateRule } from "./rateLimit";
import { updateLessonItem, updateProjectItem, updateRecallItem, type RecallMark, type ReviewStatus } from "./learningStore";
import { normalizeOutput } from "./labHarness";
import { learnHref, recallHref } from "./routes";
import { checkAndGrantMilestones, grantCompanionReward, touchFieldActivity, type RewardGrantResult } from "./companion/engine";

// 모든 액션은 브라우저에서 임의로 호출될 수 있으므로 로그인·입력값을 검증한다.
// 개편 후 학습자는 잠금 없이 원하는 분야·레슨을 자유롭게 열 수 있으며, 자동 채점 최초 통과 시 보상이 연동된다.

const ANSWER_MAX = 4000;

function limit(userId: string, name: string, rule: RateRule) {
  if (!consumeRate(`${name}:${userId}`, rule)) throw new RateLimitError();
}

async function loadLessonContext(lessonId: string) {
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error("NOT_FOUND");
  const mod = getModule(lesson.module)!;
  const field = fieldOfModule(mod.slug);
  const user = await requireUser(learnHref(field.slug, mod.slug, lesson.id));
  return { user, lesson, module: mod, field };
}

// ─── 확인 문제 ───────────────────────────────────────────────────────────

export interface CheckResult {
  correct: boolean;
  state: { correct: boolean; wrong: number[]; attempts: number };
  /** 맞힌 뒤에만 */
  correctIndex?: number;
  /** 맞히거나 두 번 틀린 뒤에만 */
  explanation?: ReactNode;
  /** 진단 평가에서 이 답으로 레슨의 확인 문제를 모두 맞혀 완료로 인정되었는가 */
  credited?: boolean;
  /** 이번 제출로 최초 정답 달성 여부(도트 성장 보상 트리거용) */
  firstPass?: boolean;
  /** 이미 맞힌 문항을 "다시 풀기"로 연습했을 때의 단발 채점 결과 */
  retryCorrect?: boolean;
  reward?: RewardGrantResult;
}

/**
 * 확인 문제 답 제출.
 * - practiceRetry=true: 이미 맞힌 문항을 연습으로 다시 풀 때 사용(기존 기록/보상 중복 없이 정오답만 판정).
 */
export async function answerCheck(lessonId: string, key: string, choice: number, credit = false, practiceRetry = false): Promise<CheckResult> {
  const { user, lesson, module, field } = await loadLessonContext(lessonId);
  limit(user.id, "check", RATE_RULES.checkAnswer);
  const check = lesson.checks.find((c) => c.key === key);
  if (!check || !Number.isInteger(choice) || choice < 0 || choice >= check.choices.length) throw new Error("INVALID_CHOICE");
  const correct = choice === check.answer;
  touchFieldActivity(user.id, field.slug, lesson.id);

  if (practiceRetry) {
    const existing = updateLessonItem(user.id, lesson.id, (st) => st.checks[key] ?? { correct: true, attempts: 1, wrong: [] });
    return {
      correct: existing.correct,
      retryCorrect: correct,
      state: { correct: existing.correct, wrong: existing.wrong, attempts: existing.attempts },
      correctIndex: correct ? check.answer : undefined,
      explanation: correct ? createElement(Inline, { text: check.explanation }) : undefined,
      firstPass: false,
    };
  }

  const result = updateLessonItem(user.id, lesson.id, (st) => {
    st.startedAt ??= new Date().toISOString();
    const prev = st.checks[key] ?? { correct: false, attempts: 0, wrong: [] };
    const firstPass = !prev.correct && correct;
    if (!prev.correct) {
      st.checks[key] = {
        correct,
        attempts: prev.attempts + 1,
        wrong: correct || prev.wrong.includes(choice) ? prev.wrong : [...prev.wrong, choice],
      };
    }
    const allChecksDone = lesson.checks.every((c) => st.checks[c.key]?.correct);
    let credited = false;
    if (allChecksDone && !st.completedAt && !st.creditedAt) {
      if (credit) {
        st.creditedAt = new Date().toISOString();
        credited = true;
      } else {
        st.completedAt = new Date().toISOString();
      }
    }
    return { state: st.checks[key], credited, firstPass };
  });

  let reward: RewardGrantResult | undefined;
  if (result.firstPass) {
    reward = grantCompanionReward(user.id, {
      sourceKind: "check_pass",
      sourceId: `${lesson.id}:${key}`,
      fieldSlug: field.slug,
    });
    const milestones = checkAndGrantMilestones(user.id, field.slug, module.slug);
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

  const state = result.state;
  const reveal = state.correct || state.wrong.length >= 2;
  return {
    correct: state.correct,
    state: { correct: state.correct, wrong: state.wrong, attempts: state.attempts },
    correctIndex: state.correct ? check.answer : undefined,
    explanation: reveal ? createElement(Inline, { text: check.explanation }) : undefined,
    credited: result.credited,
    firstPass: result.firstPass,
    reward,
  };
}

// ─── 서술형 ─────────────────────────────────────────────────────────────

/** 서술형 저장. 모범답안과 핵심 요소는 답을 저장한 뒤에만 내려준다. */
export async function saveDescriptive(lessonId: string, key: string, text: string) {
  const { user, lesson } = await loadLessonContext(lessonId);
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  const item = lesson.descriptive?.find((d) => d.key === key);
  if (!item) throw new Error("INVALID_QUESTION");
  const trimmed = String(text ?? "").trim().slice(0, ANSWER_MAX);
  if (!trimmed) return { ok: false as const, error: "답안을 먼저 작성해 주십시오." };
  updateLessonItem(user.id, lesson.id, (st) => {
    st.startedAt ??= new Date().toISOString();
    const prev = st.answers[key];
    st.answers[key] = { text: trimmed, answeredAt: new Date().toISOString(), review: prev?.review, checkedPoints: prev?.checkedPoints };
  });
  return {
    ok: true as const,
    text: trimmed,
    modelAnswer: createElement(BlocksRenderer, { blocks: parseMarkdown(item.answer) }) as ReactNode,
    keyPoints: item.keyPoints.map((p, i) => createElement(Inline, { key: i, text: p })) as ReactNode[],
  };
}

/** 서술형 자기평가와 확인한 핵심 요소를 저장한다. */
export async function reviewDescriptive(lessonId: string, key: string, review: ReviewStatus, checkedPoints: number[]) {
  const { user, lesson } = await loadLessonContext(lessonId);
  limit(user.id, "learn", RATE_RULES.learningWrite);
  const item = lesson.descriptive?.find((d) => d.key === key);
  if (!item || (review !== "correct" && review !== "incorrect")) throw new Error("INVALID_REVIEW");
  const points = [...new Set((Array.isArray(checkedPoints) ? checkedPoints : []).filter((i) => Number.isInteger(i) && i >= 0 && i < item.keyPoints.length))];
  const saved = updateLessonItem(user.id, lesson.id, (st) => {
    const answer = st.answers[key];
    if (answer) {
      answer.review = review;
      answer.checkedPoints = points;
    }
    return !!answer;
  });
  return { ok: saved, review, checkedPoints: points };
}

// ─── 출력 예측 ───────────────────────────────────────────────────────────

export interface PredictResult {
  correct: boolean;
  state: { correct: boolean; attempts: number; lastAnswer?: string; revealed: boolean };
  /** 공개된 뒤에만 */
  expected?: string;
  explanation?: ReactNode;
  firstPass?: boolean;
  retryCorrect?: boolean;
  reward?: RewardGrantResult;
}

function predictResult(
  item: { expected: string; explanation: string },
  s: { correct?: boolean; attempts: number; lastAnswer?: string; revealed?: boolean },
  extra?: { firstPass?: boolean; retryCorrect?: boolean; reward?: RewardGrantResult }
): PredictResult {
  const revealed = !!s.correct || !!s.revealed;
  return {
    correct: !!s.correct,
    state: { correct: !!s.correct, attempts: s.attempts, lastAnswer: s.lastAnswer, revealed },
    expected: revealed ? item.expected : undefined,
    explanation: revealed ? createElement(Inline, { text: item.explanation }) : undefined,
    firstPass: extra?.firstPass,
    retryCorrect: extra?.retryCorrect,
    reward: extra?.reward,
  };
}

/** 출력 예측: 줄 끝 공백·연속 공백 차이는 무시하고 비교한다. 정답 공개 뒤에도 재도전·다시 풀기를 허용한다. */
export async function answerPredict(lessonId: string, key: string, answer: string, practiceRetry = false) {
  const { user, lesson, module, field } = await loadLessonContext(lessonId);
  limit(user.id, "learn", RATE_RULES.learningWrite);
  const item = lesson.predicts?.find((p) => p.key === key);
  if (!item) throw new Error("INVALID_QUESTION");
  const text = String(answer ?? "").slice(0, ANSWER_MAX);
  if (!text.trim()) return { ok: false as const, error: "예상 출력을 먼저 적어 주십시오." };
  const accepted = [item.expected, ...(item.alternatives ?? [])].map(normalizeOutput);
  const correct = accepted.includes(normalizeOutput(text));
  touchFieldActivity(user.id, field.slug, lesson.id);

  if (practiceRetry) {
    const existing = updateLessonItem(user.id, lesson.id, (st) => st.predicts[key] ?? { attempts: 1, correct: true, revealed: true });
    return { ok: true as const, ...predictResult(item, existing, { firstPass: false, retryCorrect: correct }) };
  }

  const { state: s, firstPass } = updateLessonItem(user.id, lesson.id, (st) => {
    st.startedAt ??= new Date().toISOString();
    const prev = st.predicts[key] ?? { attempts: 0 };
    if (prev.correct) return { state: prev, firstPass: false };
    const attempts = prev.attempts + 1;
    const next = { ...prev, attempts, correct, lastAnswer: text, revealed: prev.revealed || correct || attempts >= 2 };
    st.predicts[key] = next;
    return { state: next, firstPass: correct };
  });

  let reward: RewardGrantResult | undefined;
  if (firstPass) {
    reward = grantCompanionReward(user.id, {
      sourceKind: "predict_pass",
      sourceId: `${lesson.id}:${key}`,
      fieldSlug: field.slug,
    });
    const milestones = checkAndGrantMilestones(user.id, field.slug, module.slug);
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

  return { ok: true as const, ...predictResult(item, s, { firstPass, reward }) };
}

/** 출력 예측: 정답 보기. 정답으로 기록하지 않으며, 이후에도 다시 도전해 맞힐 수 있다. */
export async function revealPredict(lessonId: string, key: string): Promise<PredictResult> {
  const { user, lesson } = await loadLessonContext(lessonId);
  limit(user.id, "learn", RATE_RULES.learningWrite);
  const item = lesson.predicts?.find((p) => p.key === key);
  if (!item) throw new Error("INVALID_QUESTION");
  const s = updateLessonItem(user.id, lesson.id, (st) => {
    st.startedAt ??= new Date().toISOString();
    st.predicts[key] = { ...(st.predicts[key] ?? { attempts: 0 }), revealed: true };
    return st.predicts[key];
  });
  return predictResult(item, s);
}

// ─── 자동 테스트 미니 프로젝트 통과 기록 ──────────────────────────────────

export async function recordProjectAutoTests(assignmentKey: string, passed: number, total: number) {
  const mod = moduleOfAssignment(assignmentKey);
  if (!mod?.assignment) throw new Error("NOT_FOUND");
  const field = fieldOfModule(mod.slug);
  const user = await requireUser(`/learn/${field.slug}/${mod.slug}/project`);
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  const expectedTotal = mod.assignment.autoTests.length;
  if (expectedTotal <= 0) return { ok: false as const, error: "자동 테스트가 없는 참고 프로젝트입니다." };
  const t = Math.min(Math.max(0, Math.floor(total)), expectedTotal);
  const p = Math.min(Math.max(0, Math.floor(passed)), t);
  const firstPass = updateProjectItem(user.id, assignmentKey, (existing) => {
    const prev = existing ?? { attempts: 0, bestPassed: 0, total: expectedTotal };
    const now = new Date().toISOString();
    const solved = t === expectedTotal && p === expectedTotal;
    return {
      next: {
        attempts: prev.attempts + 1,
        bestPassed: Math.max(prev.bestPassed, p),
        total: expectedTotal,
        lastRunAt: now,
        passedAt: prev.passedAt ?? (solved ? now : undefined),
      },
      result: solved && !prev.passedAt,
    };
  });

  let reward: RewardGrantResult | undefined;
  if (firstPass) {
    reward = grantCompanionReward(user.id, {
      sourceKind: "project_pass",
      sourceId: mod.slug,
      fieldSlug: field.slug,
    });
    const milestones = checkAndGrantMilestones(user.id, field.slug, mod.slug);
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

// ─── 레슨 완료 ───────────────────────────────────────────────────────────

/** 확인 문제를 모두 맞힌 레슨을 완료로 기록하고 다음 레슨으로 이동한다. */
export async function completeLesson(lessonId: string) {
  const { user, lesson, module, field } = await loadLessonContext(lessonId);
  limit(user.id, "learn", RATE_RULES.learningWrite);
  const ready = updateLessonItem(user.id, lesson.id, (st) => {
    const ok = lesson.checks.every((c) => st.checks[c.key]?.correct);
    if (ok) st.completedAt ??= new Date().toISOString();
    return ok;
  });
  if (!ready) return { ok: false as const, error: "확인 문제를 모두 맞힌 뒤에 레슨을 완료할 수 있습니다." };
  const after = module.lessons.slice(lesson.order);
  const next = after[0];
  if (next) redirect(learnHref(field.slug, module.slug, next.id));
  redirect(`/fields/${field.slug}`);
}

// ─── 백지 복습(선택 참고) ────────────────────────────────────────────────

async function loadRecallContext(moduleSlug: string) {
  const mod = getModule(moduleSlug);
  if (!mod) throw new Error("NOT_FOUND");
  const user = await requireUser(recallHref(moduleSlug));
  return { user, module: mod };
}

export async function saveRecall(moduleSlug: string, answers: Record<string, string>, submit: boolean) {
  const { user, module } = await loadRecallContext(moduleSlug);
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  const clean: Record<string, string> = {};
  module.recall.forEach((item, index) => {
    const key = recallKey(item, index);
    clean[key] = String(answers?.[key] ?? "").slice(0, ANSWER_MAX);
  });
  if (submit && Object.values(clean).some((v) => !v.trim())) {
    return { ok: false as const, error: "모든 칸을 채운 뒤 제출해 주십시오. 떠오르지 않는 부분은 '기억나지 않음'이라고 적어도 됩니다." };
  }
  updateRecallItem(user.id, module.slug, (prev) => {
    const now = new Date().toISOString();
    return {
      next: { ...prev, answers: clean, savedAt: now, submittedAt: submit ? prev.submittedAt ?? now : prev.submittedAt },
      result: undefined,
    };
  });
  refresh();
  return { ok: true as const };
}

export async function markRecall(moduleSlug: string, field: string, mark: RecallMark) {
  const { user, module } = await loadRecallContext(moduleSlug);
  limit(user.id, "learn", RATE_RULES.learningWrite);
  const keys = module.recall.map(recallKey);
  if (!keys.includes(field) || (mark !== "ok" && mark !== "weak")) throw new Error("INVALID_MARK");
  updateRecallItem(user.id, module.slug, (prev) => ({
    next: { ...prev, marks: { ...prev.marks, [field]: mark } },
    result: undefined,
  }));
  refresh();
}
