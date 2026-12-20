import "server-only";
import { all, get, run, tx } from "@/lib/db";
import { getField, type FieldSlug } from "@/content/catalog";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, moduleAutoProgress } from "@/lib/study";
import { REWARD_XP, isRewardKind, sanitizeHeroName, villageView, type RewardSourceKind, type VillageView } from "./rules";
import { kstDayNumber } from "./time";
import { fitProblem, placeProblem, resourcesGained, townState, type PlaceProblem, type TownItem, type TownState } from "./town";

/** 마지막 학습 뒤 이만큼 지나면 허브에서 콩이가 낮잠을 잔다(눌러서 깨우면 반갑게 인사한다). */
export const SLEEP_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

/** character_state.character_id에 적는 값(마을 하나를 짓는 상태) */
export const VILLAGE_STATE_ID = "kong-village";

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
  /** 열린 시대 번호(1 빈 들판 ~ 9 우주 시대) */
  tier: number;
  /** 마을에 놓인 것과 자원 */
  town: TownState;
  fieldAffinity: Record<string, number>;
  recentRewards: RewardEventItem[];
  lastActiveAt: string;
  sleepy: boolean;
  /** 날마다 다른 인사말을 고르는 값(한국 시간 기준 날짜 번호) */
  greetingSeed: number;
  /** 이 요약을 만든 시각(마을의 계절·밤을 서버와 브라우저가 같게 그리도록 함께 넘긴다) */
  now: number;
  updatedAt: string;
}

/** 보상 한 건을 지급한 결과(멱등: 같은 출처는 한 번만 지급된다) */
export interface RewardGrantResult {
  awarded: boolean;
  sourceKind: RewardSourceKind;
  xpDelta: number;
  previousXp: number;
  totalXp: number;
  /** 보상을 받은 분야의 XP(받기 전·후) */
  fieldXp: { before: number; after: number };
}

/**
 * 문항 통과 보상과 그에 이어 받은 모듈·분야 완주 보상을 합친 결과. 브라우저의 마을 위젯이 그대로 쓴다.
 * 무중단 배포 중에는 이전 버전 화면이 이 값을 받을 수 있으므로 예전 이름(snacks·gainedXp·totalXp·completed…)을 그대로 둔다.
 */
export interface CompanionReward {
  awarded: boolean;
  /** 받은 보상 종류와 그 XP */
  snacks: { kind: RewardSourceKind; xp: number }[];
  previousXp: number;
  totalXp: number;
  gainedXp: number;
  /** 예전 화면용(이제 저절로 지어지는 건물이 없으므로 늘 빈 목록) */
  completed: string[];
  fieldBuildings: string[];
  tierUp: string | null;
  /** 이번에 생긴 자원 */
  resources: number;
  /** 지금 쓸 수 있는 자원 */
  balance: number;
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
  town_peak?: number;
  town_seq?: number;
}

/** 마을에 놓인 것과 자원(지금까지 모은 자원 − 서 있는 것들에 든 자원) */
function loadTown(userId: string, row?: Pick<CharacterRow, "xp" | "town_peak">): TownState {
  const state = row ?? get<Pick<CharacterRow, "xp" | "town_peak">>("SELECT xp, town_peak FROM character_state WHERE user_id = ?", userId);
  const items = all<TownItem>("SELECT id, kind, x FROM town_items WHERE user_id = ? ORDER BY id", userId);
  return townState(state?.xp ?? 0, items, state?.town_peak ?? 0);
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
    // 같은 밀리초에 쌓인 보상(문제 + 모듈·분야 완주)은 큰 보상을 더 나중 것으로 본다(문제 → 모듈 완주 → 분야 완주 순).
    "SELECT source_kind, source_id, field_slug, xp_delta, created_at FROM reward_events WHERE user_id = ? ORDER BY created_at DESC, xp_delta DESC, source_kind DESC, source_id DESC LIMIT 6",
    userId
  );
  // 문제를 풀거나 분야를 담은 가장 최근 시각(그 뒤로 사흘이 지나면 낮잠)
  const lastActive = get<{ t: string | null }>(
    `SELECT MAX(t) AS t FROM (
       SELECT MAX(created_at) AS t FROM reward_events WHERE user_id = ?
       UNION ALL
       SELECT MAX(updated_at) AS t FROM user_fields WHERE user_id = ?
     )`,
    userId,
    userId
  )?.t ?? "";
  const lastMs = lastActive ? Date.parse(lastActive) : NaN;

  const town = loadTown(userId, row ?? undefined);

  return {
    village: villageView(row?.nickname ?? "", xp),
    xp,
    tier: town.era,
    town,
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
    now,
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
    const currentXp = existing?.xp ?? 0;
    const affinity = safeRecord<Record<string, number>>(existing?.field_affinity_json, {});
    const fieldBefore = affinity[input.fieldSlug] ?? 0;

    // coins 열(예전 콩알)은 더 쓰지 않으므로 비워 둔다.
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
        xpDelta: 0,
        previousXp: currentXp,
        totalXp: currentXp,
        fieldXp: { before: fieldBefore, after: fieldBefore },
      };
    }

    const nextXp = currentXp + xpDelta;
    affinity[input.fieldSlug] = fieldBefore + xpDelta;

    const unlocks = new Set<string>(safeRecord<string[]>(existing?.unlocks_json, []));
    unlocks.add(`field:${input.fieldSlug}`);

    // stage 열(예전 마을 단계)은 더 쓰지 않는다. 시대는 town_peak로 정한다.
    run(
      `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
       VALUES (?, ?, ?, 1, ?, '{}', ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         xp = excluded.xp,
         field_affinity_json = excluded.field_affinity_json,
         unlocks_json = excluded.unlocks_json,
         updated_at = excluded.updated_at`,
      userId,
      VILLAGE_STATE_ID,
      nextXp,
      JSON.stringify(affinity),
      JSON.stringify([...unlocks]),
      now
    );

    return {
      awarded: true,
      sourceKind: input.sourceKind,
      xpDelta,
      previousXp: currentXp,
      totalXp: nextXp,
      fieldXp: { before: fieldBefore, after: affinity[input.fieldSlug] },
    };
  });
}

/**
 * 자동 채점 통과 후 해당 모듈 또는 분야의 모든 자동 채점 항목을 마쳤다면 완주 보상(모듈 80 XP·분야 300 XP)을 한 번 지급한다.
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
 * 문항을 처음 통과했을 때 부르는 진입점: 보상을 주고, 이어서 모듈·분야 완주 보상까지 확인해
 * 이번에 생긴 마을 자원과 지금 쓸 수 있는 자원을 한 번에 돌려준다.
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
  const previousXp = first.previousXp;
  const totalXp = Math.max(previousXp, last.totalXp);
  return {
    awarded: granted.length > 0,
    snacks: granted.map((r) => ({ kind: r.sourceKind, xp: r.xpDelta })),
    previousXp,
    totalXp,
    gainedXp: totalXp - previousXp,
    completed: [],
    fieldBuildings: [],
    tierUp: null,
    resources: resourcesGained(previousXp, totalXp),
    balance: loadTown(userId).balance,
  };
}

// ─── 마을 짓기: 놓기·옮기기·허물기 ─────────────────────────────────────

/** 마을을 바꾼 결과. 바꾸지 못했으면 까닭(problem)과 지금 마을을 돌려준다 */
export type TownEditResult =
  | { ok: true; town: TownState; item: TownItem | null }
  | { ok: false; problem: PlaceProblem | "missing"; town: TownState };

export function getTownState(userId: string): TownState {
  return loadTown(userId);
}

/** 마지막으로 매긴 번호와 가장 크게 지었던 마을 규모를 늘린다(둘 다 줄이지 않는다) */
function raiseTownMarks(userId: string, seq: number, value: number, now: string): void {
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, town_peak, town_seq)
     VALUES (?, ?, 0, 1, '{}', '{}', '[]', ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       town_peak = MAX(character_state.town_peak, excluded.town_peak),
       town_seq = MAX(character_state.town_seq, excluded.town_seq)`,
    userId,
    VILLAGE_STATE_ID,
    now,
    value,
    seq
  );
}

/** 짓기 목록의 것(kind)을 들판의 x(왼쪽 끝)에 놓는다. 시대·자원·자리를 서버에서 다시 확인한다 */
export function placeTownItem(userId: string, kind: string, x: number): TownEditResult {
  return tx(() => {
    const town = loadTown(userId);
    const problem = placeProblem(town, kind, x);
    if (problem) return { ok: false as const, problem, town };
    // 번호는 계속 늘어난다: 허문 것의 번호를 다시 쓰지 않는다
    const maxId = get<{ m: number | null }>("SELECT MAX(id) AS m FROM town_items WHERE user_id = ?", userId)?.m ?? 0;
    const seq = get<{ s: number | null }>("SELECT town_seq AS s FROM character_state WHERE user_id = ?", userId)?.s ?? 0;
    const id = Math.max(maxId, seq) + 1;
    const now = new Date().toISOString();
    run("INSERT INTO town_items (user_id, id, kind, x, created_at) VALUES (?, ?, ?, ?, ?)", userId, id, kind, x, now);
    const next = loadTown(userId);
    raiseTownMarks(userId, id, next.value, now);
    return { ok: true as const, town: next, item: { id, kind, x } };
  });
}

/** 놓인 것을 다른 자리로 옮긴다(자원은 그대로) */
export function moveTownItem(userId: string, id: number, x: number): TownEditResult {
  return tx(() => {
    const town = loadTown(userId);
    const item = town.items.find((it) => it.id === id);
    if (!item) return { ok: false as const, problem: "missing" as const, town };
    const problem = fitProblem(town.items, item.kind, x, id);
    if (problem) return { ok: false as const, problem, town };
    run("UPDATE town_items SET x = ? WHERE user_id = ? AND id = ?", x, userId, id);
    return { ok: true as const, town: loadTown(userId), item: { ...item, x } };
  });
}

/** 놓인 것을 허문다(든 자원은 모두 돌아오고, 열린 시대는 그대로다) */
export function removeTownItem(userId: string, id: number): TownEditResult {
  return tx(() => {
    const town = loadTown(userId);
    const item = town.items.find((it) => it.id === id);
    if (!item) return { ok: false as const, problem: "missing" as const, town };
    run("DELETE FROM town_items WHERE user_id = ? AND id = ?", userId, id);
    return { ok: true as const, town: loadTown(userId), item: null };
  });
}

/** 콩이에게 이름을 지어 준다(마을 이름은 "이름네 마을"). 빈 이름이면 "콩이"로 돌아간다. 화면에 쓰이는 이름을 돌려준다. */
export function renameHero(userId: string, rawName: unknown): string {
  const name = sanitizeHeroName(rawName);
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
  return villageView(name, 0).heroName;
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
