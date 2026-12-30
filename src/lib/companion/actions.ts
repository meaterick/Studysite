"use server";

import { refresh } from "next/cache";
import { getField, type FieldSlug } from "@/content/catalog";
import { requireUser } from "@/lib/dal";
import { consumeRate, RATE_LIMIT_MESSAGE, RATE_RULES } from "@/lib/rateLimit";
import {
  gatherTownSource,
  moveTownItem,
  placeTownItem,
  removeTownItem,
  renameHero,
  setFieldPinned,
  type TownEditResult,
} from "./engine";
import type { Resource } from "./rules";
import { GATHER_PROBLEM_TEXT, PLACE_PROBLEM_TEXT, SOURCE_ID_RE, isSpot, itemDef, type GatherProblem, type TownSpot, type TownState } from "./town";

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

/** 콩이 이름 짓기. 브라우저에서 임의 값이 올 수 있으므로 길이·문자를 서버에서 다시 정리한다. */
export async function renameHeroAction(rawName: string) {
  const user = await requireUser("/");
  if (typeof rawName !== "string" || rawName.length > 200) {
    return { ok: false as const, error: "이름을 다시 확인해 주세요." };
  }
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  const name = renameHero(user.id, rawName);
  refresh();
  return { ok: true as const, name };
}

// ─── 콩 마을: 숲에서 모으기와 짓기 ───
// 브라우저에서 임의 값이 올 수 있으므로 종류·자리·번호를 서버에서 다시 확인한다(시대·기운·재료·겹침·다시 자라는 중인지는 engine이 트랜잭션 안에서 본다).
// 결과에는 언제나 서버의 마을 전체가 담겨 마을 화면이 그대로 다시 그리므로, 페이지를 새로 그리지 않는다.

type TownActionResult = { ok: true; town: TownState; itemId: number | null } | { ok: false; error: string; town?: TownState };

const MISSING_TEXT = "이미 없어진 것이에요. 마을을 다시 불러올게요.";

function townResult(res: TownEditResult): TownActionResult {
  if (res.ok) return { ok: true, town: res.town, itemId: res.item?.id ?? null };
  return { ok: false, error: res.problem === "missing" ? MISSING_TEXT : PLACE_PROBLEM_TEXT[res.problem], town: res.town };
}

/** 자리 값(칸과 돌린 횟수)만 골라 담는다. 꼴이 틀리면 null */
function spotOf(raw: unknown): TownSpot | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { x, z, r } = raw as Record<string, unknown>;
  const at = { x, z, r };
  return isSpot(at) ? at : null;
}
const validId = (id: unknown): id is number => typeof id === "number" && Number.isInteger(id) && id > 0 && id < 1e9;

async function townUser() {
  const user = await requireUser("/");
  return consumeRate(`town:${user.id}`, RATE_RULES.townWrite) ? user : null;
}

type GatherActionResult =
  | { ok: true; town: TownState; res: Resource; gained: number }
  | { ok: false; error: string; problem?: GatherProblem; town?: TownState };

/** 숲의 나무·바위·덤불(또는 심은 것) 한 곳에서 재료를 모은다(기운 1) */
export async function gatherTownSourceAction(source: unknown): Promise<GatherActionResult> {
  if (typeof source !== "string" || source.length > 40 || !SOURCE_ID_RE.test(source)) {
    return { ok: false, error: GATHER_PROBLEM_TEXT.missing, problem: "missing" };
  }
  const user = await townUser();
  if (!user) return { ok: false, error: RATE_LIMIT_MESSAGE };
  const res = gatherTownSource(user.id, source);
  if (res.ok) return res;
  return { ok: false, error: GATHER_PROBLEM_TEXT[res.problem], problem: res.problem, town: res.town };
}

/** 짓기 목록의 것을 섬에 놓는다 */
export async function placeTownItemAction(kind: unknown, spot: unknown): Promise<TownActionResult> {
  if (typeof kind !== "string" || kind.length > 40 || !itemDef(kind)) return { ok: false, error: PLACE_PROBLEM_TEXT.unknown };
  const at = spotOf(spot);
  if (!at) return { ok: false, error: PLACE_PROBLEM_TEXT.bounds };
  const user = await townUser();
  if (!user) return { ok: false, error: RATE_LIMIT_MESSAGE };
  const res = townResult(placeTownItem(user.id, kind, at));
  return res;
}

/** 놓인 것을 옮기거나 돌린다 */
export async function moveTownItemAction(id: unknown, spot: unknown): Promise<TownActionResult> {
  const at = spotOf(spot);
  if (!validId(id) || !at) return { ok: false, error: PLACE_PROBLEM_TEXT.bounds };
  const user = await townUser();
  if (!user) return { ok: false, error: RATE_LIMIT_MESSAGE };
  const res = townResult(moveTownItem(user.id, id, at));
  return res;
}

/** 놓인 것을 허문다(재료는 모두 돌아온다) */
export async function removeTownItemAction(id: unknown): Promise<TownActionResult> {
  if (!validId(id)) return { ok: false, error: MISSING_TEXT };
  const user = await townUser();
  if (!user) return { ok: false, error: RATE_LIMIT_MESSAGE };
  const res = townResult(removeTownItem(user.id, id));
  return res;
}
