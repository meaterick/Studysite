import "server-only";
import { all, get, run, tx } from "@/lib/db";
import { DEFAULT_CHARACTER_ID, getCompanionDefinition } from "./catalog";
import { REWARD_KINDS, growthChange, levelForXp, stageForLevel, type GrowthChange } from "./rules";
import {
  COIN_REWARD,
  DEFAULT_THEME,
  MAX_TREAT_BUY,
  MAX_TREAT_STACK,
  THEMES,
  emptyInventory,
  getShopItem,
  getTheme,
  getTreat,
  isThemeId,
  type InventoryState,
  type ShopItemId,
  type ThemeId,
  type TreatId,
  type WalletState,
} from "./shop";
import { DAY_MS, startOfTodayKst } from "./time";

// 콩알 지갑과 콩알 상점(서버 전용).
//
// 잔액은 따로 저장하지 않고 "문제를 풀어 번 콩알 − 상점에서 쓴 콩알"로 매번 계산한다. 그래서 보상 원장
// (reward_events)만 있으면 이 기능 전에 푼 문제의 콩알도 바로 들어오고, 잔액이 어긋날 일이 없다.
// 사고 먹이는 일은 tx() 안(BEGIN IMMEDIATE)에서 잔액·재고를 다시 읽고 바꾸므로 요청이 겹쳐도 콩알이
// 음수가 되거나 간식이 두 번 먹히지 않는다.

/** reward_events 한 줄의 콩알. 비어 있으면(이 기능 전 기록·이전 버전이 쓴 기록) 보상 종류별 기본값 */
const COIN_EXPR = `COALESCE(coins, CASE source_kind ${REWARD_KINDS.map((k) => `WHEN '${k}' THEN ${COIN_REWARD[k]}`).join(" ")} ELSE 0 END)`;

export function getWallet(userId: string, now = Date.now()): WalletState {
  const earned = get<{ n: number }>(`SELECT COALESCE(SUM(${COIN_EXPR}), 0) AS n FROM reward_events WHERE user_id = ?`, userId)?.n ?? 0;
  const todayEarned =
    get<{ n: number }>(
      `SELECT COALESCE(SUM(${COIN_EXPR}), 0) AS n FROM reward_events WHERE user_id = ? AND created_at >= ?`,
      userId,
      startOfTodayKst(now)
    )?.n ?? 0;
  const spent = get<{ n: number }>("SELECT COALESCE(SUM(price), 0) AS n FROM coin_spends WHERE user_id = ?", userId)?.n ?? 0;
  return { balance: Math.max(0, earned - spent), earned, spent, todayEarned };
}

function equippedOf(userId: string): Record<string, unknown> {
  const raw = get<{ equipped_json: string }>("SELECT equipped_json FROM character_state WHERE user_id = ?", userId)?.equipped_json;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function getInventory(userId: string): InventoryState {
  const inv = emptyInventory();
  const ownedThemes = new Set<ThemeId>([DEFAULT_THEME]);
  const rows = all<{ item_id: string; quantity: number; placed: number }>(
    "SELECT item_id, quantity, placed FROM companion_inventory WHERE user_id = ?",
    userId
  );
  for (const r of rows) {
    const item = getShopItem(r.item_id);
    if (!item || r.quantity <= 0) continue;
    if (item.kind === "treat") inv.treats[item.id] = Math.min(MAX_TREAT_STACK, r.quantity);
    else if (item.kind === "decoration") inv.decorations[item.id] = { owned: true, placed: r.placed === 1 };
    else ownedThemes.add(item.id);
  }
  inv.themes = THEMES.filter((t) => ownedThemes.has(t.id)).map((t) => t.id);
  const equipped = equippedOf(userId).theme;
  inv.theme = isThemeId(equipped) && ownedThemes.has(equipped) ? equipped : DEFAULT_THEME;
  return inv;
}

/** 최근 사흘 안에 모듈이나 분야를 끝까지 마쳤다(콩룡 마을에 축제가 열린다) */
export function hasRecentMilestone(userId: string, now = Date.now()): boolean {
  const since = new Date(now - 3 * DAY_MS).toISOString();
  return !!get<{ n: number }>(
    "SELECT 1 AS n FROM reward_events WHERE user_id = ? AND source_kind IN ('module_milestone', 'field_milestone') AND created_at >= ? LIMIT 1",
    userId,
    since
  );
}

export interface WorldSnapshot {
  wallet: WalletState;
  inventory: InventoryState;
  festival: boolean;
  /** 이 값을 읽은 시각(콩룡 마을의 계절·날씨·낮과 밤을 서버와 브라우저가 같은 시각으로 그린다) */
  now: number;
}

export function getWorldSnapshot(userId: string, now = Date.now()): WorldSnapshot {
  return { wallet: getWallet(userId, now), inventory: getInventory(userId), festival: hasRecentMilestone(userId, now), now };
}

// ─── 사기 ────────────────────────────────────────────────────────

export type BuyFailure = "unknown_item" | "bad_quantity" | "already_owned" | "stack_full" | "not_enough_coins";

export type BuyResult =
  | { ok: true; itemId: ShopItemId; quantity: number; cost: number; wallet: WalletState; inventory: InventoryState }
  | { ok: false; reason: BuyFailure; wallet: WalletState; missing: number };

function writeTheme(userId: string, themeId: ThemeId, stamp: string) {
  const equipped = { ...equippedOf(userId), theme: themeId };
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
     VALUES (?, ?, 0, 1, '{}', ?, '[]', ?)
     ON CONFLICT(user_id) DO UPDATE SET equipped_json = excluded.equipped_json`,
    userId,
    DEFAULT_CHARACTER_ID,
    JSON.stringify(equipped),
    stamp
  );
}

/**
 * 상점에서 하나를 산다. 간식은 한 번에 여러 개(최대 MAX_TREAT_BUY)까지, 소품·테마는 한 번만 살 수 있다.
 * 새로 산 소품은 바로 마을에 놓이고, 새로 산 풍경(테마)은 바로 적용된다.
 */
export function buyItem(userId: string, itemId: unknown, quantity: unknown = 1, now = Date.now()): BuyResult {
  const item = getShopItem(itemId);
  const qty = typeof quantity === "number" && Number.isInteger(quantity) ? quantity : NaN;
  const stamp = new Date(now).toISOString();

  return tx(() => {
    const wallet = getWallet(userId, now);
    const fail = (reason: BuyFailure, missing = 0): BuyResult => ({ ok: false, reason, wallet, missing });
    if (!item) return fail("unknown_item");
    if (!(qty >= 1 && qty <= (item.kind === "treat" ? MAX_TREAT_BUY : 1))) return fail("bad_quantity");

    const owned = get<{ quantity: number }>(
      "SELECT quantity FROM companion_inventory WHERE user_id = ? AND item_id = ?",
      userId,
      item.id
    )?.quantity ?? 0;
    if (item.kind === "theme" && item.id === DEFAULT_THEME) return fail("already_owned");
    if (item.kind !== "treat" && owned > 0) return fail("already_owned");
    if (item.kind === "treat" && owned + qty > MAX_TREAT_STACK) return fail("stack_full");

    const cost = item.price * qty;
    if (wallet.balance < cost) return fail("not_enough_coins", cost - wallet.balance);

    run(
      "INSERT INTO coin_spends (user_id, item_id, quantity, price, created_at) VALUES (?, ?, ?, ?, ?)",
      userId,
      item.id,
      qty,
      cost,
      stamp
    );
    run(
      `INSERT INTO companion_inventory (user_id, item_id, quantity, placed, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, item_id) DO UPDATE SET
         quantity = companion_inventory.quantity + excluded.quantity,
         placed = MAX(companion_inventory.placed, excluded.placed),
         updated_at = excluded.updated_at`,
      userId,
      item.id,
      qty,
      item.kind === "decoration" ? 1 : 0,
      stamp
    );
    if (item.kind === "theme") writeTheme(userId, item.id, stamp);

    return {
      ok: true,
      itemId: item.id,
      quantity: qty,
      cost,
      wallet: { ...wallet, balance: wallet.balance - cost, spent: wallet.spent + cost },
      inventory: getInventory(userId),
    };
  });
}

// ─── 간식 먹이기 ──────────────────────────────────────────────────

export type FeedResult =
  | { ok: true; treatId: TreatId; remaining: number; growth: GrowthChange }
  | { ok: false; reason: "unknown_item" | "no_treat" };

/** 가진 간식 하나를 콩룡에게 먹인다. 경험치가 오르고, 문턱을 넘으면 레벨 업·진화한다. */
export function feedTreat(userId: string, treatId: unknown, now = Date.now()): FeedResult {
  const treat = getTreat(treatId);
  if (!treat) return { ok: false, reason: "unknown_item" };
  const stamp = new Date(now).toISOString();

  return tx(() => {
    const have = get<{ quantity: number }>(
      "SELECT quantity FROM companion_inventory WHERE user_id = ? AND item_id = ?",
      userId,
      treat.id
    )?.quantity ?? 0;
    if (have < 1) return { ok: false as const, reason: "no_treat" as const };

    run(
      "UPDATE companion_inventory SET quantity = quantity - 1, updated_at = ? WHERE user_id = ? AND item_id = ?",
      stamp,
      userId,
      treat.id
    );

    const existing = get<{ character_id: string; xp: number; unlocks_json: string }>(
      "SELECT character_id, xp, unlocks_json FROM character_state WHERE user_id = ?",
      userId
    );
    // 예전 캐릭터(core-bot)로 남은 기록도 지금 캐릭터로 이어 쓴다(engine.ts의 보상 지급과 같다).
    const def = getCompanionDefinition(existing?.character_id ?? DEFAULT_CHARACTER_ID);
    const previousXp = existing?.xp ?? 0;
    const totalXp = previousXp + treat.xp;
    const prevStage = stageForLevel(def, levelForXp(previousXp)).stage;
    const nextStage = stageForLevel(def, levelForXp(totalXp)).stage;
    let unlocks: string[] = [];
    try {
      const parsed = JSON.parse(existing?.unlocks_json ?? "[]") as unknown;
      if (Array.isArray(parsed)) unlocks = parsed.filter((u): u is string => typeof u === "string");
    } catch {}
    const unlockSet = new Set(unlocks);
    for (let s = prevStage + 1; s <= nextStage; s++) unlockSet.add(`stage:${s}`);

    run(
      `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
       VALUES (?, ?, ?, ?, '{}', '{}', ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         character_id = excluded.character_id,
         xp = excluded.xp,
         stage = excluded.stage,
         unlocks_json = excluded.unlocks_json,
         updated_at = excluded.updated_at`,
      userId,
      def.id,
      totalXp,
      nextStage,
      JSON.stringify([...unlockSet]),
      stamp
    );
    run(
      "INSERT INTO companion_feedings (user_id, item_id, xp_delta, created_at) VALUES (?, ?, ?, ?)",
      userId,
      treat.id,
      treat.xp,
      stamp
    );

    return { ok: true as const, treatId: treat.id, remaining: have - 1, growth: growthChange(def, previousXp, totalXp) };
  });
}

// ─── 꾸미기 ──────────────────────────────────────────────────────

/** 산 소품을 마을에 놓거나 치운다. 갖고 있지 않은 소품이면 false */
export function setDecorationPlaced(userId: string, itemId: unknown, placed: boolean, now = Date.now()): boolean {
  const item = getShopItem(itemId);
  if (item?.kind !== "decoration") return false;
  const res = run(
    "UPDATE companion_inventory SET placed = ?, updated_at = ? WHERE user_id = ? AND item_id = ? AND quantity > 0",
    placed ? 1 : 0,
    new Date(now).toISOString(),
    userId,
    item.id
  );
  return res.changes > 0;
}

/** 가진 풍경(테마)으로 마을의 계절을 바꾼다. 사계절 들판은 처음부터 갖고 있다. 갖고 있지 않은 테마면 false */
export function setTheme(userId: string, themeId: unknown, now = Date.now()): boolean {
  const theme = getTheme(themeId);
  if (!theme) return false;
  const stamp = new Date(now).toISOString();
  return tx(() => {
    if (theme.id !== DEFAULT_THEME) {
      const owned = get<{ quantity: number }>(
        "SELECT quantity FROM companion_inventory WHERE user_id = ? AND item_id = ?",
        userId,
        theme.id
      )?.quantity ?? 0;
      if (owned < 1) return false;
    }
    writeTheme(userId, theme.id, stamp);
    return true;
  });
}
