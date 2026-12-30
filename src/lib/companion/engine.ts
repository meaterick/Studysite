import "server-only";
import { createHash } from "node:crypto";
import { all, get, run, tx } from "@/lib/db";
import { fieldOfLesson, getField, type FieldSlug } from "@/content/catalog";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, moduleAutoProgress } from "@/lib/study";
import { REWARD_XP, isRewardKind, sanitizeHeroName, villageView, type Resource, type RewardSourceKind, type VillageView } from "./rules";
import { kstDayNumber } from "./time";
import {
  GATHER_YIELD,
  MAX_REGROW_MS,
  centerOf,
  checkGather,
  energyGained,
  fitProblem,
  footprint,
  itemDef,
  legacyEraOf,
  placeProblem,
  settleLegacy,
  townCost,
  townSeed,
  townState,
  townValue,
  type GatherProblem,
  type PlaceProblem,
  type TownItem,
  type TownSpot,
  type TownState,
} from "./town";
import { legacyX } from "./legacy";

/** 마지막 학습 뒤 이만큼 지나면 마을 화면에서 콩이가 낮잠을 잔다(눌러서 깨우면 반갑게 인사한다). */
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
  /** 열린 시대 번호(1 야생 숲 ~ 9 우주 시대) */
  tier: number;
  /** 마을에 놓인 것, 기운과 재료, 다시 자라는 중인 곳 */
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
  /** 이번에 생긴 기운(예전 이름 그대로) */
  resources: number;
  /** 지금 쓸 수 있는 기운(예전 이름 그대로) */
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

interface TownRow {
  xp: number;
  town_peak: number;
  town_era: number;
  town_wood: number;
  town_stone: number;
  town_food: number;
  town_energy_used: number;
}

/** 마을 그림의 열쇠(숲의 모양을 정하는 값). 사용자 id를 그대로 드러내지 않는다 */
export function townKeyOf(userId: string): string {
  return createHash("sha256").update(`kong-town:${userId}`).digest("hex").slice(0, 16);
}

/** 사용자의 숲 모양(서버와 브라우저가 같은 숲을 그린다) */
export function townSeedOf(userId: string): number {
  return townSeed(townKeyOf(userId));
}

/**
 * 야생 숲 전에 지은 마을(v14, town_legacy = 1)을 한 번 옮긴다. 지은 것은 그대로 두고, 그것들에 든 재료를 모은 것으로 치고(재료 잔액 0),
 * 예전 자원을 쓴 만큼 기운을 쓴 것으로 친다(남은 자원이 그대로 기운이 된다). 가장 크게 지었던 규모는 새 단위(×3)로 바꾼다.
 */
function convertLegacyTown(userId: string): void {
  tx(() => {
    const row = get<{ town_legacy: number }>("SELECT town_legacy FROM character_state WHERE user_id = ?", userId);
    if (row?.town_legacy !== 1) return;
    const items = all<{ kind: string }>("SELECT kind FROM town_items WHERE user_id = ? ORDER BY id", userId);
    const cost = townCost(items);
    // 새 재료 수는 예전 자원의 GATHER_YIELD배이므로 예전에 쓴 자원 = 새 규모 ÷ GATHER_YIELD
    const spent = Math.round(townValue(items) / GATHER_YIELD);
    run(
      `UPDATE character_state SET
         town_wood = town_wood + ?, town_stone = town_stone + ?, town_food = town_food + ?,
         town_energy_used = town_energy_used + ?, town_peak = town_peak * ?, town_legacy = 0
       WHERE user_id = ? AND town_legacy = 1`,
      cost.wood,
      cost.stone,
      cost.food,
      spent,
      GATHER_YIELD,
      userId
    );
  });
}

interface ItemRow {
  id: number;
  kind: string;
  x: number;
  gx: number | null;
  gz: number | null;
  rot: number;
}

/** 이전 버전이 읽는 x 열에 적을 값 */
function oldX(kind: string, at: TownSpot): number {
  const def = itemDef(kind);
  return legacyX(def ? centerOf(footprint(def, at)).x : at.x);
}

/**
 * 마을에 놓인 것들. 섬으로 옮기기 전에 지은 것(gx가 빈 것)이 있으면 자리를 정해 적는다.
 * 놓을 자리가 끝내 없는 것은 허문다. 재료는 서 있는 것으로 계산하므로 그대로 돌아온다.
 */
function loadItems(userId: string): TownItem[] {
  const read = () => all<ItemRow>("SELECT id, kind, x, gx, gz, rot FROM town_items WHERE user_id = ? ORDER BY id", userId);
  const settled = (rows: ItemRow[]): TownItem[] => rows.filter((r) => r.gx !== null && r.gz !== null).map((r) => ({ id: r.id, kind: r.kind, x: r.gx!, z: r.gz!, r: r.rot }));
  const rows = read();
  if (rows.every((r) => r.gx !== null && r.gz !== null)) return settled(rows);
  return tx(() => {
    const now = read();
    const moved = settleLegacy(settled(now), now.filter((r) => r.gx === null || r.gz === null));
    for (const it of moved.items) run("UPDATE town_items SET gx = ?, gz = ?, rot = ? WHERE user_id = ? AND id = ?", it.x, it.z, it.r, userId, it.id);
    for (const id of moved.lost) run("DELETE FROM town_items WHERE user_id = ? AND id = ?", userId, id);
    return settled(read());
  });
}

/** 마을에 놓인 것, 기운(받은 것 − 쓴 것)과 재료(모은 것 − 서 있는 것들에 든 것), 다시 자라는 중인 곳, 다다른 시대 */
function loadTown(userId: string, now = Date.now()): TownState {
  convertLegacyTown(userId);
  const row = get<TownRow>("SELECT xp, town_peak, town_era, town_wood, town_stone, town_food, town_energy_used FROM character_state WHERE user_id = ?", userId);
  const items = loadItems(userId);
  const taken: Record<string, number> = {};
  for (const r of all<{ source: string; taken_at: number }>("SELECT source, taken_at FROM town_sources WHERE user_id = ? AND taken_at > ?", userId, now - MAX_REGROW_MS)) {
    taken[r.source] = r.taken_at;
  }
  const town = townState(
    {
      xp: row?.xp ?? 0,
      gathered: { wood: row?.town_wood ?? 0, stone: row?.town_stone ?? 0, food: row?.town_food ?? 0 },
      energyUsed: row?.town_energy_used ?? 0,
      // town_era가 0이면 과제가 생기기 전의 사용자다: 그때 연 시대를 이어 받는다
      era: row?.town_era || legacyEraOf(row?.town_peak ?? 0),
    },
    items,
    taken
  );
  // 과제를 마쳐 오른 시대는 적어 둔다(허물어도 내려가지 않는다)
  if (row && town.era > row.town_era) run("UPDATE character_state SET town_era = ? WHERE user_id = ? AND town_era < ?", town.era, userId, town.era);
  return town;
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

  const town = loadTown(userId, now);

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

    // stage 열(예전 마을 단계)은 더 쓰지 않는다. 시대는 마을 과제로 올라 town_era에 적는다.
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
 * 이번에 생긴 기운과 지금 쓸 수 있는 기운을 한 번에 돌려준다.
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
    resources: energyGained(previousXp, totalXp),
    balance: loadTown(userId).energy,
  };
}

// ─── 숲에서 모으기 ───────────────────────────────────────────────

/** 모은 결과. 모으지 못했으면 까닭(problem)과 지금 마을을 돌려준다 */
export type GatherResult =
  | { ok: true; town: TownState; res: Resource; gained: number }
  | { ok: false; problem: GatherProblem; town: TownState };

const RES_COLUMN: Record<Resource, "town_wood" | "town_stone" | "town_food"> = { wood: "town_wood", stone: "town_stone", food: "town_food" };

/**
 * 숲의 나무·바위·덤불(또는 심은 것) 한 곳에서 재료를 모은다: 기운 1을 쓰고 재료 GATHER_YIELD개를 얻는다.
 * 그곳은 다시 자랄 때까지(REGROW_MS) 또 모을 수 없다. 있는 곳인지·다 자랐는지·기운이 있는지를 트랜잭션 안에서 다시 본다.
 */
export function gatherTownSource(userId: string, source: string, now = Date.now()): GatherResult {
  return tx(() => {
    const town = loadTown(userId, now);
    const check = checkGather(town, townSeedOf(userId), source, now);
    if (!check.ok) return { ok: false as const, problem: check.problem, town };
    const col = RES_COLUMN[check.source.res];
    run(
      `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, town_energy_used, ${col})
       VALUES (?, ?, 0, 1, '{}', '{}', '[]', ?, 1, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         town_energy_used = character_state.town_energy_used + 1,
         ${col} = character_state.${col} + excluded.${col}`,
      userId,
      VILLAGE_STATE_ID,
      new Date(now).toISOString(),
      GATHER_YIELD
    );
    // 다 자란 지 오래된 기록은 지운다(곳마다 한 줄이라 쌓이지 않지만, 허문 것의 기록까지 남길 까닭은 없다)
    run("DELETE FROM town_sources WHERE user_id = ? AND taken_at <= ?", userId, now - MAX_REGROW_MS);
    run(
      `INSERT INTO town_sources (user_id, source, taken_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id, source) DO UPDATE SET taken_at = excluded.taken_at`,
      userId,
      source,
      now
    );
    return { ok: true as const, town: loadTown(userId, now), res: check.source.res, gained: GATHER_YIELD };
  });
}

// ─── 마을 짓기: 놓기·옮기기·허물기 ─────────────────────────────────────

/** 마을을 바꾼 결과. 바꾸지 못했으면 까닭(problem)과 지금 마을을 돌려준다 */
export type TownEditResult =
  | { ok: true; town: TownState; item: TownItem | null }
  | { ok: false; problem: PlaceProblem | "missing"; town: TownState };

export function getTownState(userId: string): TownState {
  return loadTown(userId);
}

/** 마지막으로 매긴 번호를 늘린다(줄이지 않는다). 행이 없으면 만든다 */
function raiseTownSeq(userId: string, seq: number, now: string): void {
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, town_seq)
     VALUES (?, ?, 0, 1, '{}', '{}', '[]', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET town_seq = MAX(character_state.town_seq, excluded.town_seq)`,
    userId,
    VILLAGE_STATE_ID,
    now,
    seq
  );
}

/** 짓기 목록의 것(kind)을 섬의 한 자리에 놓는다. 시대·재료·자리를 서버에서 다시 확인한다 */
export function placeTownItem(userId: string, kind: string, at: TownSpot): TownEditResult {
  return tx(() => {
    const town = loadTown(userId);
    const problem = placeProblem(town, kind, at);
    if (problem) return { ok: false as const, problem, town };
    // 번호는 계속 늘어난다: 허문 것의 번호를 다시 쓰지 않는다
    const maxId = get<{ m: number | null }>("SELECT MAX(id) AS m FROM town_items WHERE user_id = ?", userId)?.m ?? 0;
    const seq = get<{ s: number | null }>("SELECT town_seq AS s FROM character_state WHERE user_id = ?", userId)?.s ?? 0;
    const id = Math.max(maxId, seq) + 1;
    const now = new Date().toISOString();
    run("INSERT INTO town_items (user_id, id, kind, x, gx, gz, rot, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", userId, id, kind, oldX(kind, at), at.x, at.z, at.r, now);
    raiseTownSeq(userId, id, now);
    return { ok: true as const, town: loadTown(userId), item: { id, kind, x: at.x, z: at.z, r: at.r } };
  });
}

/** 놓인 것을 다른 자리로 옮기거나 돌린다(재료는 그대로) */
export function moveTownItem(userId: string, id: number, at: TownSpot): TownEditResult {
  return tx(() => {
    const town = loadTown(userId);
    const item = town.items.find((it) => it.id === id);
    if (!item) return { ok: false as const, problem: "missing" as const, town };
    const problem = fitProblem(town.items, item.kind, at, id);
    if (problem) return { ok: false as const, problem, town };
    run("UPDATE town_items SET x = ?, gx = ?, gz = ?, rot = ? WHERE user_id = ? AND id = ?", oldX(item.kind, at), at.x, at.z, at.r, userId, id);
    return { ok: true as const, town: loadTown(userId), item: { ...item, x: at.x, z: at.z, r: at.r } };
  });
}

/** 놓인 것을 허문다(든 재료는 모두 돌아오고, 열린 시대는 그대로다) */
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

/** 사용자가 홈이나 분야 페이지에서 관심 분야를 핀 고정하거나 해제한다. */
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
  const known = new Set(rows.map((r) => r.field_slug));
  for (const r of rows) {
    if (!getField(r.field_slug)) continue;
    // 보던 레슨이 그 뒤 다른 분야로 옮겨졌으면, 옮겨 간 분야에서 이어서 배우게 한다.
    // 그 분야를 직접 담거나 뺀 기록이 있으면 그 기록을 따른다.
    const home = r.last_lesson ? fieldOfLesson(r.last_lesson)?.slug : undefined;
    if (home && !known.has(home)) {
      known.add(home);
      valid.push({ fieldSlug: home, pinned: r.pinned === 1, lastLesson: r.last_lesson, updatedAt: r.updated_at });
    }
    valid.push({
      fieldSlug: r.field_slug as FieldSlug,
      pinned: r.pinned === 1,
      lastLesson: r.last_lesson,
      updatedAt: r.updated_at,
    });
  }
  return valid;
}
