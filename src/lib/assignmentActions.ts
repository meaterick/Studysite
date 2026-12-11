"use server";

import { moduleOfAssignment } from "@/content/course";
import { fieldOfModule } from "@/content/catalog";
import { requireUser } from "./dal";
import { projectHref } from "./routes";
import { updateDraftAtomically, writeDraft } from "./assignmentDraftStore";
import { applyDraftPatch, sanitizeDraft } from "./notebook";
import { consumeRate, RATE_LIMIT_MESSAGE, RATE_RULES } from "./rateLimit";
import { DISK_FULL_MESSAGE, hasDiskSpaceFor } from "./diskGuard";

async function loadAssignmentContext(key: string) {
  const mod = moduleOfAssignment(key);
  if (!mod?.assignment) throw new Error("NOT_FOUND");
  const field = fieldOfModule(mod.slug);
  const user = await requireUser(projectHref(field.slug, mod.slug));
  return { user, spec: mod.assignment };
}

/** stale: 변경분 저장에서 서버 초안이 기준과 달라 합칠 수 없음(클라이언트가 전체 저장으로 다시 보낸다) */
export type ActionResult = { ok: true; savedAt?: string } | { ok: false; error: string; stale?: boolean };

/** 초안을 명세 기준으로 정리해 저장한다(전체 저장·변경분 저장 공통). */
async function persistDraft(userId: string, key: string, spec: Parameters<typeof sanitizeDraft>[0], raw: unknown): Promise<ActionResult> {
  const clean = sanitizeDraft(spec, raw);
  if (!clean) {
    return { ok: false, error: "작업 내용이 너무 커서 저장하지 못했습니다. 그림이나 출력이 많은 셀을 정리해 주십시오." };
  }
  if (!hasDiskSpaceFor(Buffer.byteLength(JSON.stringify(clean), "utf8"))) return { ok: false, error: DISK_FULL_MESSAGE };
  await writeDraft(userId, key, clean);
  return { ok: true, savedAt: clean.updatedAt };
}

/** 작업 공간 전체 저장. 클라이언트가 보낸 초안은 명세 기준으로 정리한 뒤 저장한다. */
export async function saveAssignmentDraft(key: string, draft: unknown): Promise<ActionResult> {
  const { user, spec } = await loadAssignmentContext(key);
  if (!consumeRate(`draft:${user.id}`, RATE_RULES.draftSave)) return { ok: false, error: RATE_LIMIT_MESSAGE };
  return persistDraft(user.id, key, spec, draft);
}

/**
 * 작업 공간 자동 저장(변경분). 읽기·병합·검증·저장을 동일 키 비동기 락 안에서 원자적으로 처리해
 * 동시 패치 Lost Update를 차단한다.
 */
export async function saveAssignmentDraftPatch(key: string, patch: unknown): Promise<ActionResult> {
  const { user, spec } = await loadAssignmentContext(key);
  if (!consumeRate(`draft:${user.id}`, RATE_RULES.draftSave)) return { ok: false, error: RATE_LIMIT_MESSAGE };
  const { base, tasks } = (patch && typeof patch === "object" ? patch : {}) as { base?: unknown; tasks?: unknown };
  return updateDraftAtomically<ActionResult>(user.id, key, (stored) => {
    const merged = stored && typeof base === "string" && stored.updatedAt === base ? applyDraftPatch(stored, tasks) : null;
    if (!merged) return { result: { ok: false, error: "초안을 다시 저장해야 합니다.", stale: true } };
    const clean = sanitizeDraft(spec, merged);
    if (!clean) {
      return { result: { ok: false, error: "작업 내용이 너무 커서 저장하지 못했습니다. 그림이나 출력이 많은 셀을 정리해 주십시오." } };
    }
    if (!hasDiskSpaceFor(Buffer.byteLength(JSON.stringify(clean), "utf8"))) {
      return { result: { ok: false, error: DISK_FULL_MESSAGE } };
    }
    return { draft: clean, result: { ok: true, savedAt: clean.updatedAt } };
  });
}
