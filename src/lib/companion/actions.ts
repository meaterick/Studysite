"use server";

import { refresh } from "next/cache";
import { getField, type FieldSlug } from "@/content/catalog";
import { requireUser } from "@/lib/dal";
import { consumeRate, RATE_LIMIT_MESSAGE, RATE_RULES } from "@/lib/rateLimit";
import { getCompanionSnapshot, setFieldPinned } from "./engine";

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
