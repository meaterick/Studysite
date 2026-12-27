"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { withLang } from "@/i18n/config";
import { getLang } from "@/i18n/lang";
import { getCurrentSession, requireUser } from "./dal";
import { revokeUserSession } from "./security/sessions";
import { recordSecurityEvent, securityRequest } from "./security/signals";
import { deleteSession, encryptSession, SESSION_COOKIE, sessionCookieOptions } from "./session";
import { bumpSessionVersion, deleteUser } from "./userStore";

export type DeleteAccountState = { error: string } | null;
export type SessionActionState = { ok: boolean; message: string } | null;

async function context(userId: string, path: string) {
  return { ...securityRequest({ headers: await headers(), method: "POST" }, userId), path, status: 200 };
}

async function loginAgain() {
  const lang = await getLang();
  return withLang(lang, `/login?from=${withLang(lang, "/account")}`);
}

/** 현재 계정의 모든 기기 세션을 즉시 폐기하고 로그아웃한다. */
export async function logoutAllDevices(): Promise<void> {
  const user = await requireUser("/account");
  bumpSessionVersion(user.id);
  recordSecurityEvent("session_revoked", { ...(await context(user.id, "/account/logout-all")), detail: "사용자 요청으로 모든 기기 세션 종료" });
  await deleteSession();
  redirect(withLang(await getLang(), "/login"));
}

/**
 * 지금 쓰는 기기만 남기고 다른 기기를 모두 로그아웃한다. 세션 버전을 올려 이전 버전 쿠키까지 끊고,
 * 이 기기에는 새 버전의 쿠키를 다시 준다(같은 세션 id를 이어 쓴다).
 */
export async function logoutOtherDevices(): Promise<SessionActionState> {
  const current = await getCurrentSession();
  if (!current) redirect(await loginAgain());
  const sv = bumpSessionVersion(current.user.id, current.sessionId);
  if (current.sid) {
    (await cookies()).set(SESSION_COOKIE, await encryptSession({ uid: current.user.id, role: current.user.role, sv, sid: current.sid }), sessionCookieOptions());
  }
  recordSecurityEvent("session_revoked", { ...(await context(current.user.id, "/account/logout-others")), detail: "사용자 요청으로 다른 기기 세션 종료" });
  refresh();
  if (!current.sid) redirect(withLang(await getLang(), "/login"));
  return { ok: true, message: "다른 기기를 모두 로그아웃했습니다." };
}

/** 기기 목록에서 세션 하나를 끝낸다(본인 소유만). 지금 기기면 로그아웃과 같다. */
export async function revokeDevice(_prev: SessionActionState, formData: FormData): Promise<SessionActionState> {
  const current = await getCurrentSession();
  if (!current) redirect(await loginAgain());
  const id = String(formData.get("session") ?? "");
  if (!revokeUserSession(current.user.id, id, "user")) return { ok: false, message: "이미 끝났거나 찾을 수 없는 세션입니다." };
  recordSecurityEvent("session_revoked", { ...(await context(current.user.id, "/account/sessions")), detail: "사용자가 기기 하나를 로그아웃" });
  if (id === current.sessionId) {
    await deleteSession();
    redirect(withLang(await getLang(), "/login"));
  }
  refresh();
  return { ok: true, message: "그 기기를 로그아웃했습니다." };
}

/**
 * 로그인한 본인의 계정을 삭제(회원 탈퇴)한다. 확인은 화면의 확인 창에서 받는다.
 * 마지막 관리자 보호는 deleteUser()의 SQLite 트랜잭션 안에서 원자적으로 검증한다.
 */
export async function deleteMyAccount(): Promise<DeleteAccountState> {
  const user = await requireUser("/account");
  try {
    await deleteUser(user.id);
  } catch (err) {
    if (err instanceof Error && err.message === "LAST_ADMIN") {
      return { error: "마지막 관리자 계정은 탈퇴할 수 없습니다. 다른 관리자 계정이 남아 있어야 탈퇴할 수 있습니다." };
    }
    throw err;
  }
  recordSecurityEvent("admin_change", { ...(await context(user.id, "/account/delete")), detail: `회원 자진 탈퇴 (${user.role})` });
  await deleteSession();
  redirect(withLang(await getLang(), "/"));
}
