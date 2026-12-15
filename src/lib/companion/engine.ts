import "server-only";
import { all, get, run, tx } from "@/lib/db";
import { getField, type FieldSlug } from "@/content/catalog";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, moduleAutoProgress } from "@/lib/study";
import { DEFAULT_CHARACTER_ID, getCompanionDefinition, type CompanionStageMeta } from "./catalog";
import {
  REWARD_XP,
  companionView,
  growthFor,
  isRewardKind,
  levelForXp,
  sanitizeNickname,
  stageForLevel,
  type CompanionView,
  type RewardSourceKind,
} from "./rules";

/** 마지막 학습 뒤 이만큼 지나면 홈에서 콩룡이 낮잠을 잔다(눌러서 깨우면 반갑게 인사한다). */
export const SLEEP_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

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
  view: CompanionView;
  characterId: string;
  /** 사용자가 직접 지어 준 이름(없으면 빈 문자열) */
  customNickname: string;
  xp: number;
  level: number;
  stage: number;
  stageMeta: CompanionStageMeta;
  nextStage?: CompanionStageMeta;
  fieldAffinity: Record<string, number>;
  recentRewards: RewardEventItem[];
  /** 오늘(한국 시간) 받아먹은 간식 수 */
  todaySnackCount: number;
  lastActiveAt: string;
  sleepy: boolean;
  /** 날마다 다른 인사말을 고르는 값(한국 시간 기준 날짜 번호) */
  greetingSeed: number;
  updatedAt: string;
}

/** 보상 한 건을 지급한 결과(멱등: 같은 출처는 한 번만 지급된다) */
export interface RewardGrantResult {
  awarded: boolean;
  sourceKind: RewardSourceKind;
  characterId: string;
  xpDelta: number;
  previousXp: number;
  totalXp: number;
}

/** 문항 통과 보상과 그에 이어 받은 모듈·분야 완주 보상을 합친 결과. 브라우저의 콩룡 위젯이 그대로 쓴다. */
export interface CompanionReward {
  awarded: boolean;
  gainedXp: number;
  previousXp: number;
  totalXp: number;
  previousLevel: number;
  level: number;
  leveledUp: boolean;
  previousStage: number;
  stage: number;
  evolved: boolean;
  stageName: string;
  spriteUrl: string;
  snacks: { kind: RewardSourceKind; xp: number }[];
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
  nickname?: string;
}

function safeRecord<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘 0시(한국 시간)를 UTC ISO 문자열로. 한국은 일광 절약 시간이 없어 +9시간으로 계산한다. */
function startOfTodayKst(now: number): string {
  return new Date(Math.floor((now + KST_OFFSET_MS) / DAY_MS) * DAY_MS - KST_OFFSET_MS).toISOString();
}

export function getCompanionSnapshot(userId: string, now = Date.now()): CompanionSnapshot {
  const row = get<CharacterRow>("SELECT * FROM character_state WHERE user_id = ?", userId);
  const def = getCompanionDefinition(row?.character_id);
  const xp = row?.xp ?? 0;
  const customNickname = sanitizeNickname(row?.nickname ?? "");
  const growth = growthFor(def, xp);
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
  const lastActive = get<{ t: string | null }>(
    `SELECT MAX(t) AS t FROM (
       SELECT MAX(created_at) AS t FROM reward_events WHERE user_id = ?
       UNION ALL
       SELECT MAX(updated_at) AS t FROM user_fields WHERE user_id = ?
     )`,
    userId,
    userId
  )?.t ?? "";
  const today = get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM reward_events WHERE user_id = ? AND created_at >= ?",
    userId,
    startOfTodayKst(now)
  )?.n ?? 0;
  const lastMs = lastActive ? Date.parse(lastActive) : NaN;

  return {
    view: companionView(def, xp, customNickname),
    characterId: def.id,
    customNickname,
    xp: growth.xp,
    level: growth.level,
    stage: growth.stage.stage,
    stageMeta: growth.stage,
    nextStage: growth.nextStage,
    fieldAffinity: safeRecord<Record<string, number>>(row?.field_affinity_json, {}),
    recentRewards: recentRows
      .filter((r) => isRewardKind(r.source_kind))
      .map((r) => ({
        sourceKind: r.source_kind as RewardSourceKind,
        sourceId: r.source_id,
        fieldSlug: r.field_slug,
        xpDelta: r.xp_delta,
        createdAt: r.created_at,
      })),
    todaySnackCount: today,
    lastActiveAt: lastActive,
    sleepy: Number.isFinite(lastMs) && now - lastMs > SLEEP_AFTER_MS,
    greetingSeed: Math.floor((now + KST_OFFSET_MS) / DAY_MS),
    updatedAt: row?.updated_at ?? "",
  };
}

/**
 * 멱등(idempotent) 보상 지급.
 * PRIMARY KEY (user_id, source_kind, source_id) 덕분에 다시 풀거나 요청이 겹쳐도 XP가 두 번 쌓이지 않는다.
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
    // 예전 캐릭터(core-bot)로 남아 있던 기록도 지금 캐릭터로 이어 쓴다.
    const def = getCompanionDefinition(existing?.character_id ?? DEFAULT_CHARACTER_ID);
    const currentXp = existing?.xp ?? 0;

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
        sourceKind: input.sourceKind,
        characterId: def.id,
        xpDelta: 0,
        previousXp: currentXp,
        totalXp: currentXp,
      };
    }

    const nextXp = currentXp + xpDelta;
    const prevStage = stageForLevel(def, levelForXp(currentXp)).stage;
    const nextStage = stageForLevel(def, levelForXp(nextXp)).stage;
    const affinity = safeRecord<Record<string, number>>(existing?.field_affinity_json, {});
    affinity[input.fieldSlug] = (affinity[input.fieldSlug] ?? 0) + xpDelta;

    const unlocks = new Set<string>(safeRecord<string[]>(existing?.unlocks_json, []));
    unlocks.add(`field:${input.fieldSlug}`);
    for (let s = prevStage + 1; s <= nextStage; s++) unlocks.add(`stage:${s}`);

    run(
      `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
       VALUES (?, ?, ?, ?, ?, '{}', ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         character_id = excluded.character_id,
         xp = excluded.xp,
         stage = excluded.stage,
         field_affinity_json = excluded.field_affinity_json,
         unlocks_json = excluded.unlocks_json,
         updated_at = excluded.updated_at`,
      userId,
      def.id,
      nextXp,
      nextStage,
      JSON.stringify(affinity),
      JSON.stringify([...unlocks]),
      now
    );

    return {
      awarded: true,
      sourceKind: input.sourceKind,
      characterId: def.id,
      xpDelta,
      previousXp: currentXp,
      totalXp: nextXp,
    };
  });
}

/**
 * 자동 채점 통과 후 해당 모듈 또는 분야의 모든 자동 채점 항목을 마쳤다면 완주 보상(꿀단지·축하 케이크)을 한 번 지급한다.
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

/**
 * 문항을 처음 통과했을 때 부르는 진입점: 간식 보상을 주고, 이어서 모듈·분야 완주 보상까지 확인해
 * 레벨 업·진화 여부를 한 번에 돌려준다.
 */
export function awardCompanionReward(
  userId: string,
  input: { sourceKind: RewardSourceKind; sourceId: string; fieldSlug: FieldSlug; moduleSlug: string }
): CompanionReward {
  const first = grantCompanionReward(userId, {
    sourceKind: input.sourceKind,
    sourceId: input.sourceId,
    fieldSlug: input.fieldSlug,
  });
  const milestones = checkAndGrantMilestones(userId, input.fieldSlug, input.moduleSlug);
  const granted = [first, ...milestones].filter((r) => r.awarded);
  const def = getCompanionDefinition(first.characterId);
  const previousXp = first.previousXp;
  const totalXp = granted.length > 0 ? granted[granted.length - 1].totalXp : first.totalXp;
  const before = growthFor(def, previousXp);
  const after = growthFor(def, totalXp);
  return {
    awarded: granted.length > 0,
    gainedXp: totalXp - previousXp,
    previousXp,
    totalXp,
    previousLevel: before.level,
    level: after.level,
    leveledUp: after.level > before.level,
    previousStage: before.stage.stage,
    stage: after.stage.stage,
    evolved: after.stage.stage > before.stage.stage,
    stageName: after.stage.name,
    spriteUrl: after.stage.spriteUrl,
    snacks: granted.map((r) => ({ kind: r.sourceKind, xp: r.xpDelta })),
  };
}

/** 콩룡에게 이름을 지어 준다. 빈 이름이면 기본 이름으로 돌아간다. 실제로 쓰이는 이름을 돌려준다. */
export function renameCompanion(userId: string, rawNickname: unknown): string {
  const nickname = sanitizeNickname(rawNickname);
  const now = new Date().toISOString();
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, nickname)
     VALUES (?, ?, 0, 1, '{}', '{}', '[]', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET nickname = excluded.nickname`,
    userId,
    DEFAULT_CHARACTER_ID,
    now,
    nickname
  );
  const row = get<{ character_id: string }>("SELECT character_id FROM character_state WHERE user_id = ?", userId);
  return nickname || getCompanionDefinition(row?.character_id).defaultNickname;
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
