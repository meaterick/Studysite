"use server";

import { refresh } from "next/cache";
import { getField, type FieldSlug } from "@/content/catalog";
import { requireUser } from "@/lib/dal";
import { consumeRate, RATE_LIMIT_MESSAGE, RATE_RULES } from "@/lib/rateLimit";
import { getCompanionSnapshot, renameVillage, setFieldPinned } from "./engine";
import { buyItem, feedTreat, setDecorationPlaced, setTheme, type BuyFailure } from "./economy";
import { josa } from "./rules";
import { COIN_NAME, MAX_TREAT_STACK } from "./shop";

export async function toggleFieldPinAction(fieldSlug: string, pinned: boolean) {
  const field = getField(fieldSlug);
  if (!field) return { ok: false as const, error: "존재하지 않는 학습 분야입니다." };
  const user = await requireUser("/");
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  setFieldPinned(user.id, field.slug as FieldSlug, pinned);
  refresh();
  return { ok: true as const, pinned };
}

export async function fetchCompanionSnapshotAction() {
  const user = await requireUser("/");
  return getCompanionSnapshot(user.id);
}

/** 마을 이름 짓기. 브라우저에서 임의 값이 올 수 있으므로 길이·문자를 서버에서 다시 정리한다. */
export async function renameVillageAction(rawName: string) {
  const user = await requireUser("/");
  if (typeof rawName !== "string" || rawName.length > 200) {
    return { ok: false as const, error: "이름을 다시 확인해 주세요." };
  }
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  const name = renameVillage(user.id, rawName);
  refresh();
  return { ok: true as const, name };
}

// ─── 콩알 상점: 주민 간식·마을 꾸미기 ─────────────────────────────

const BUY_ERRORS: Record<BuyFailure, (missing: number) => string> = {
  unknown_item: () => "상점에 없는 물건이에요.",
  bad_quantity: () => "살 개수를 다시 확인해 주세요.",
  already_owned: () => "이미 갖고 있어요.",
  stack_full: () => `간식은 종류마다 ${MAX_TREAT_STACK}개까지 보관할 수 있어요.`,
  not_enough_coins: (missing) => `${josa(COIN_NAME, "이/가")} ${missing.toLocaleString("ko-KR")}개 모자라요. 문제를 풀고 모아 와요!`,
};

function badId(value: unknown): boolean {
  return typeof value !== "string" || value.length === 0 || value.length > 40;
}

/** 상점에서 간식·소품·테마를 산다. 잔액 확인과 차감은 서버의 한 트랜잭션 안에서 한다. */
export async function buyItemAction(itemId: string, quantity: number = 1) {
  const user = await requireUser("/");
  if (badId(itemId)) return { ok: false as const, error: BUY_ERRORS.unknown_item(0) };
  if (!consumeRate(`companion-shop:${user.id}`, RATE_RULES.companionShop)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  const res = buyItem(user.id, itemId, quantity);
  if (!res.ok) return { ok: false as const, error: BUY_ERRORS[res.reason](res.missing), wallet: res.wallet };
  return { ok: true as const, itemId: res.itemId, quantity: res.quantity, cost: res.cost, wallet: res.wallet, inventory: res.inventory };
}

/** 가진 간식 하나를 콩 주민들에게 돌린다. 오른 경험치와 이번에 완공된 건물을 돌려준다. */
export async function feedTreatAction(treatId: string) {
  const user = await requireUser("/");
  if (badId(treatId)) return { ok: false as const, error: "없는 간식이에요." };
  if (!consumeRate(`companion-shop:${user.id}`, RATE_RULES.companionShop)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  const res = feedTreat(user.id, treatId);
  if (!res.ok) {
    return { ok: false as const, error: res.reason === "no_treat" ? "그 간식은 다 나눠 먹었어요. 상점에서 더 사 올까요?" : "없는 간식이에요." };
  }
  const c = res.change;
  return {
    ok: true as const,
    treatId: res.treatId,
    remaining: res.remaining,
    previousXp: c.previousXp,
    totalXp: c.totalXp,
    gainedXp: c.gainedXp,
    completed: c.completed,
    tierUp: c.tierUp?.name ?? null,
  };
}

/** 산 소품을 마을에 놓거나 치운다. */
export async function placeDecorationAction(itemId: string, placed: boolean) {
  const user = await requireUser("/");
  if (badId(itemId) || typeof placed !== "boolean") return { ok: false as const, error: "소품을 다시 확인해 주세요." };
  if (!consumeRate(`companion-shop:${user.id}`, RATE_RULES.companionShop)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  if (!setDecorationPlaced(user.id, itemId, placed)) return { ok: false as const, error: "아직 갖고 있지 않은 소품이에요." };
  return { ok: true as const, itemId, placed };
}

/** 가진 풍경(테마)으로 마을의 계절을 바꾼다. */
export async function setThemeAction(themeId: string) {
  const user = await requireUser("/");
  if (badId(themeId)) return { ok: false as const, error: "없는 테마예요." };
  if (!consumeRate(`companion-shop:${user.id}`, RATE_RULES.companionShop)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  if (!setTheme(user.id, themeId)) return { ok: false as const, error: "아직 갖고 있지 않은 테마예요." };
  return { ok: true as const, themeId };
}
