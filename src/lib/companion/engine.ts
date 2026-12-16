import "server-only";
import { all, get, run, tx } from "@/lib/db";
import { getField, type FieldSlug } from "@/content/catalog";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, moduleAutoProgress } from "@/lib/study";
import { VILLAGE_STATE_ID, getWallet } from "./economy";
import { REWARD_XP, isRewardKind, sanitizeVillageName, villageView, type RewardSourceKind, type VillageView } from "./rules";
import { COIN_REWARD } from "./shop";
import { kstDayNumber } from "./time";
import { FIELD_BUILDINGS, fieldBuilt, townChange, townProgress } from "./town";

/** 마지막 학습 뒤 이만큼 지나면 홈에서 심부름꾼이 낮잠을 잔다(눌러서 깨우면 반갑게 인사한다). */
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
  village: VillageView;
  xp: number;
  /** 마을 단계 번호(1~6) */
  tier: number;
  fieldAffinity: Record<string, number>;
  recentRewards: RewardEventItem[];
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
  xpDelta: number;
  /** 함께 받은 콩알 */
  coins: number;
  previousXp: number;
  totalXp: number;
  /** 보상을 받은 분야의 XP(받기 전·후) */
  fieldXp: { before: number; after: number };
}

/**
 * 문항 통과 보상과 그에 이어 받은 모듈·분야 완주 보상을 합친 결과. 브라우저의 마을 위젯이 그대로 쓴다.
 * 무중단 배포 중에는 이전 버전 화면이 이 값을 받을 수 있으므로 예전 이름(snacks·gainedXp·totalXp)을 그대로 쓴다.
 */
export interface CompanionReward {
  awarded: boolean;
  /** 받은 자재(보상 종류)와 그 XP·콩알 */
  snacks: { kind: RewardSourceKind; xp: number; coins: number }[];
  previousXp: number;
  totalXp: number;
  gainedXp: number;
  /** 이번에 완공된 마을 건물 이름 */
  completed: string[];
  /** 이번에 완공된 분야 건물 이름 */
  fieldBuildings: string[];
  /** 이번에 커진 마을 단계 이름(없으면 null) */
  tierUp: string | null;
  /** 이번에 받은 콩알 */
  coins: number;
  /** 받은 뒤 지갑에 있는 콩알 */
  wallet: number;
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

export function getCompanionSnapshot(userId: string, now = Date.now()): CompanionSnapshot {
  const row = get<CharacterRow>("SELECT * FROM character_state WHERE user_id = ?", userId);
  const xp = Math.max(0, row?.xp ?? 0);
  const recentRows = all<{
    source_kind: string;
    source_id: string;
    field_slug: string;
    xp_delta: number;
    created_at: string;
  }>(
    // 같은 밀리초에 쌓인 보상(문제 + 모듈·분야 완주)은 큰 보상을 더 나중 것으로 본다: 자재는 문제 → 수레 → 망치 순으로 내려온다.
    "SELECT source_kind, source_id, field_slug, xp_delta, created_at FROM reward_events WHERE user_id = ? ORDER BY created_at DESC, xp_delta DESC, source_kind DESC, source_id DESC LIMIT 6",
    userId
  );
  // 문제를 풀거나, 분야를 담거나, 상점에서 사거나 주민에게 간식을 돌린 가장 최근 시각(그 뒤로 사흘이 지나면 낮잠)
  const lastActive = get<{ t: string | null }>(
    `SELECT MAX(t) AS t FROM (
       SELECT MAX(created_at) AS t FROM reward_events WHERE user_id = ?
       UNION ALL
       SELECT MAX(updated_at) AS t FROM user_fields WHERE user_id = ?
       UNION ALL
       SELECT MAX(created_at) AS t FROM companion_feedings WHERE user_id = ?
       UNION ALL
       SELECT MAX(created_at) AS t FROM coin_spends WHERE user_id = ?
     )`,
    userId,
    userId,
    userId,
    userId
  )?.t ?? "";
  const lastMs = lastActive ? Date.parse(lastActive) : NaN;

  return {
    village: villageView(row?.nickname ?? "", xp),
    xp,
    tier: townProgress(xp).tier.tier,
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
    lastActiveAt: lastActive,
    sleepy: Number.isFinite(lastMs) && now - lastMs > SLEEP_AFTER_MS,
    greetingSeed: kstDayNumber(now),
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
  const coins = COIN_REWARD[input.sourceKind];
  const now = new Date().toISOString();

  return tx(() => {
    const existing = get<CharacterRow>("SELECT * FROM character_state WHERE user_id = ?", userId);
    const currentXp = existing?.xp ?? 0;
    const affinity = safeRecord<Record<string, number>>(existing?.field_affinity_json, {});
    const fieldBefore = affinity[input.fieldSlug] ?? 0;

    const inserted = run(
      "INSERT OR IGNORE INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, coins, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      userId,
      input.sourceKind,
      input.sourceId,
      input.fieldSlug,
      xpDelta,
      coins,
      now
    );

    if (inserted.changes === 0) {
      return {
        awarded: false,
        sourceKind: input.sourceKind,
        xpDelta: 0,
        coins: 0,
        previousXp: currentXp,
        totalXp: currentXp,
        fieldXp: { before: fieldBefore, after: fieldBefore },
      };
    }

    const nextXp = currentXp + xpDelta;
    affinity[input.fieldSlug] = fieldBefore + xpDelta;

    const unlocks = new Set<string>(safeRecord<string[]>(existing?.unlocks_json, []));
    unlocks.add(`field:${input.fieldSlug}`);

    // stage 열에는 마을 단계(1~6)를 적는다.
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
      VILLAGE_STATE_ID,
      nextXp,
      townProgress(nextXp).tier.tier,
      JSON.stringify(affinity),
      JSON.stringify([...unlocks]),
      now
    );

    return {
      awarded: true,
      sourceKind: input.sourceKind,
      xpDelta,
      coins,
      previousXp: currentXp,
      totalXp: nextXp,
      fieldXp: { before: fieldBefore, after: affinity[input.fieldSlug] },
    };
  });
}

/**
 * 자동 채점 통과 후 해당 모듈 또는 분야의 모든 자동 채점 항목을 마쳤다면 완주 보상(자재 수레·황금 망치)을 한 번 지급한다.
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
 * 문항을 처음 통과했을 때 부르는 진입점: 자재 보상을 주고, 이어서 모듈·분야 완주 보상까지 확인해
 * 이번에 완공된 건물·커진 마을 단계를 한 번에 돌려준다.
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
  const last = granted[granted.length - 1] ?? first;
  const change = townChange(first.previousXp, last.totalXp);
  const building = FIELD_BUILDINGS[input.fieldSlug];
  const fieldDone = !!building && !fieldBuilt(first.fieldXp.before) && fieldBuilt(last.fieldXp.after);
  return {
    awarded: granted.length > 0,
    snacks: granted.map((r) => ({ kind: r.sourceKind, xp: r.xpDelta, coins: r.coins })),
    previousXp: change.previousXp,
    totalXp: change.totalXp,
    gainedXp: change.gainedXp,
    completed: change.completed,
    fieldBuildings: fieldDone ? [building.name] : [],
    tierUp: change.tierUp?.name ?? null,
    coins: granted.reduce((n, r) => n + r.coins, 0),
    wallet: getWallet(userId).balance,
  };
}

/** 마을 이름을 짓는다. 빈 이름이면 기본 이름으로 돌아간다. 화면에 쓰이는 이름을 돌려준다. */
export function renameVillage(userId: string, rawName: unknown): string {
  const name = sanitizeVillageName(rawName);
  const now = new Date().toISOString();
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, nickname)
     VALUES (?, ?, 0, 1, '{}', '{}', '[]', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET nickname = excluded.nickname`,
    userId,
    VILLAGE_STATE_ID,
    now,
    name
  );
  return villageView(name, 0).name;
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
