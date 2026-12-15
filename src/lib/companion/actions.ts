"use server";

import { refresh } from "next/cache";
import { getField, type FieldSlug } from "@/content/catalog";
import { requireUser } from "@/lib/dal";
import { consumeRate, RATE_LIMIT_MESSAGE, RATE_RULES } from "@/lib/rateLimit";
import { getCompanionSnapshot, renameCompanion, setFieldPinned } from "./engine";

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

/** 콩룡 이름 짓기. 브라우저에서 임의 값이 올 수 있으므로 길이·문자를 서버에서 다시 정리한다. */
export async function renameCompanionAction(rawNickname: string) {
  const user = await requireUser("/");
  if (typeof rawNickname !== "string" || rawNickname.length > 200) {
    return { ok: false as const, error: "이름을 다시 확인해 주세요." };
  }
  if (!consumeRate(`learn:${user.id}`, RATE_RULES.learningWrite)) {
    return { ok: false as const, error: RATE_LIMIT_MESSAGE };
  }
  const nickname = renameCompanion(user.id, rawNickname);
  refresh();
  return { ok: true as const, nickname };
}
