import "server-only";
import { all, get, run, tx } from "@/lib/db";
import { getField, type FieldSlug } from "@/content/catalog";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, moduleAutoProgress } from "@/lib/study";
import { DEFAULT_CHARACTER_ID, getCompanionDefinition, getStageMeta, type CompanionStageMeta } from "./catalog";
import { REWARD_XP, stageForXp, xpProgressInStage, type RewardSourceKind } from "./rules";

export interface UserFieldEntry {
  fieldSlug: FieldSlug;
  pinned: boolean;
  lastLesson: string;
  updatedAt: string;
}

export interface RewardEventItem {
  sourceKind: RewardSourceKind;
  sourceId: string;
  fieldSlug: string;
  xpDelta: number;
  createdAt: string;
}

export interface CompanionSnapshot {
  characterId: string;
  xp: number;
  stage: number;
  stageMeta: CompanionStageMeta;
  nextStage?: CompanionStageMeta;
  xpToNext: number;
  pct: number;
  fieldAffinity: Record<string, number>;
  unlocks: string[];
  recentRewards: RewardEventItem[];
  updatedAt: string;
}

export interface RewardGrantResult {
  awarded: boolean;
  xpDelta: number;
  totalXp: number;
  stage: number;
  previousStage: number;
  leveledUp: boolean;
  stageName: string;
  spriteUrl: string;
  sourceKind: RewardSourceKind;
  milestones?: RewardGrantResult[];
}

interface CharacterRow {
  user_id: string;
  character_id: string;
  xp: number;
  stage: number;
  field_affinity_json: string;
  equipped_json: string;
  unlocks_json: string;
  updated_at: string;
}

function safeRecord<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getCompanionSnapshot(userId: string): CompanionSnapshot {
  const row = get<CharacterRow>("SELECT * FROM character_state WHERE user_id = ?", userId);
  const characterId = row?.character_id ?? DEFAULT_CHARACTER_ID;
  const def = getCompanionDefinition(characterId);
  const xp = row?.xp ?? 0;
  const progress = xpProgressInStage(def, xp);
  const fieldAffinity = safeRecord<Record<string, number>>(row?.field_affinity_json, {});
  const unlocks = safeRecord<string[]>(row?.unlocks_json, []);
  const recentRows = all<{
    source_kind: string;
    source_id: string;
    field_slug: string;
    xp_delta: number;
    created_at: string;
  }>(
    "SELECT source_kind, source_id, field_slug, xp_delta, created_at FROM reward_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 6",
    userId
  );

  return {
    characterId,
    xp,
    stage: progress.current.stage,
    stageMeta: progress.current,
    nextStage: progress.next,
    xpToNext: progress.xpToNext,
    pct: progress.pct,
    fieldAffinity,
    unlocks,
    recentRewards: recentRows.map((r) => ({
      sourceKind: r.source_kind as RewardSourceKind,
      sourceId: r.source_id,
      fieldSlug: r.field_slug,
      xpDelta: r.xp_delta,
      createdAt: r.created_at,
    })),
    updatedAt: row?.updated_at ?? "",
  };
}

/**
 * 멱등(idempotent) 보상 지급.
 * PRIMARY KEY (user_id, source_kind, source_id) 덕분에 재풀기·중복 요청 시 절대로 XP가 중복 지급되지 않는다.
 */
export function grantCompanionReward(
  userId: string,
  input: {
    sourceKind: RewardSourceKind;
    sourceId: string;
    fieldSlug: string;
    xpOverride?: number;
  }
): RewardGrantResult {
  const xpDelta = input.xpOverride ?? REWARD_XP[input.sourceKind];
  const now = new Date().toISOString();

  return tx(() => {
    const existing = get<CharacterRow>("SELECT * FROM character_state WHERE user_id = ?", userId);
    const characterId = existing?.character_id ?? DEFAULT_CHARACTER_ID;
    const def = getCompanionDefinition(characterId);
    const currentXp = existing?.xp ?? 0;
    const currentStageMeta = stageForXp(def, currentXp);

    const inserted = run(
      "INSERT OR IGNORE INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      userId,
      input.sourceKind,
      input.sourceId,
      input.fieldSlug,
      xpDelta,
      now
    );

    if (inserted.changes === 0) {
      return {
        awarded: false,
        xpDelta: 0,
        totalXp: currentXp,
        stage: currentStageMeta.stage,
        previousStage: currentStageMeta.stage,
        leveledUp: false,
        stageName: currentStageMeta.name,
        spriteUrl: currentStageMeta.spriteUrl,
        sourceKind: input.sourceKind,
      };
    }

    const nextXp = currentXp + xpDelta;
    const nextStageMeta = stageForXp(def, nextXp);
    const affinity = safeRecord<Record<string, number>>(existing?.field_affinity_json, {});
    affinity[input.fieldSlug] = (affinity[input.fieldSlug] ?? 0) + xpDelta;

    const unlocks = new Set<string>(safeRecord<string[]>(existing?.unlocks_json, []));
    unlocks.add(`field:${input.fieldSlug}`);
    if (nextStageMeta.stage > currentStageMeta.stage) {
      unlocks.add(`stage:${nextStageMeta.stage}`);
    }

    run(
      `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
       VALUES (?, ?, ?, ?, ?, '{}', ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         xp = excluded.xp,
         stage = excluded.stage,
         field_affinity_json = excluded.field_affinity_json,
         unlocks_json = excluded.unlocks_json,
         updated_at = excluded.updated_at`,
      userId,
      characterId,
      nextXp,
      nextStageMeta.stage,
      JSON.stringify(affinity),
      JSON.stringify([...unlocks]),
      now
    );

    return {
      awarded: true,
      xpDelta,
      totalXp: nextXp,
      stage: nextStageMeta.stage,
      previousStage: currentStageMeta.stage,
      leveledUp: nextStageMeta.stage > currentStageMeta.stage,
      stageName: nextStageMeta.name,
      spriteUrl: getStageMeta(characterId, nextStageMeta.stage).spriteUrl,
      sourceKind: input.sourceKind,
    };
  });
}

/**
 * 자동 채점 통과 후 해당 모듈 또는 분야의 모든 자동 채점 항목을 마쳤다면 마일스톤 보너스를 1회 지급한다.
 */
export function checkAndGrantMilestones(userId: string, fieldSlug: FieldSlug, moduleSlug: string): RewardGrantResult[] {
  const field = getField(fieldSlug);
  if (!field) return [];
  const mod = field.modules.find((m) => m.slug === moduleSlug);
  const record = getLearningRecord(userId);
  const awarded: RewardGrantResult[] = [];

  if (mod) {
    const mp = moduleAutoProgress(mod, record);
    if (mp.total > 0 && mp.done >= mp.total) {
      const mRes = grantCompanionReward(userId, {
        sourceKind: "module_milestone",
        sourceId: mod.slug,
        fieldSlug: field.slug,
      });
      if (mRes.awarded) awarded.push(mRes);
    }
  }

  const fp = fieldAutoProgress(field, record);
  if (fp.total > 0 && fp.done >= fp.total) {
    const fRes = grantCompanionReward(userId, {
      sourceKind: "field_milestone",
      sourceId: field.slug,
      fieldSlug: field.slug,
    });
    if (fRes.awarded) awarded.push(fRes);
  }

  return awarded;
}

/** 사용자가 레슨을 열거나 풀 때 해당 분야의 최근 활동(last_lesson)을 갱신하고 자동으로 내 분야에 담는다. */
export function touchFieldActivity(userId: string, fieldSlug: FieldSlug, lessonId: string): void {
  const now = new Date().toISOString();
  run(
    `INSERT INTO user_fields (user_id, field_slug, pinned, last_lesson, updated_at)
     VALUES (?, ?, 1, ?, ?)
     ON CONFLICT(user_id, field_slug) DO UPDATE SET
       last_lesson = excluded.last_lesson,
       updated_at = excluded.updated_at`,
    userId,
    fieldSlug,
    lessonId,
    now
  );
}

/** 사용자가 허브나 분야 페이지에서 관심 분야를 핀 고정하거나 해제한다. */
export function setFieldPinned(userId: string, fieldSlug: FieldSlug, pinned: boolean): void {
  const now = new Date().toISOString();
  run(
    `INSERT INTO user_fields (user_id, field_slug, pinned, last_lesson, updated_at)
     VALUES (?, ?, ?, '', ?)
     ON CONFLICT(user_id, field_slug) DO UPDATE SET
       pinned = excluded.pinned,
       updated_at = excluded.updated_at`,
    userId,
    fieldSlug,
    pinned ? 1 : 0,
    now
  );
}

export function getUserFields(userId: string): UserFieldEntry[] {
  const rows = all<{ field_slug: string; pinned: number; last_lesson: string; updated_at: string }>(
    "SELECT field_slug, pinned, last_lesson, updated_at FROM user_fields WHERE user_id = ? ORDER BY updated_at DESC",
    userId
  );
  const valid: UserFieldEntry[] = [];
  for (const r of rows) {
    if (!getField(r.field_slug)) continue;
    valid.push({
      fieldSlug: r.field_slug as FieldSlug,
      pinned: r.pinned === 1,
      lastLesson: r.last_lesson,
      updatedAt: r.updated_at,
    });
  }
  return valid;
}
