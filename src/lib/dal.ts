import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { withLang } from "@/i18n/config";
import { getLang } from "@/i18n/lang";
import { clientIp, deviceLabel } from "./security/context";
import { checkSession, hashSessionId, touchSession } from "./security/sessions";
import { recordSecurityEvent } from "./security/signals";
import { decryptSession, SESSION_COOKIE } from "./session";
import { toPublic, type PublicUser } from "./userStore";

/**
 * 현재 요청의 로그인 세션. 쿠키 서명을 확인한 뒤 DB에서 계정·세션 버전·세션 폐기·유휴 만료를 다시 확인한다.
 * Proxy의 확인과 별개로 페이지·서버 액션마다 다시 확인한다(Proxy는 1차 방어선일 뿐이다).
 */
export const getCurrentSession = cache(async () => {
  const payload = await decryptSession((await cookies()).get(SESSION_COOKIE)?.value);
  const result = checkSession(payload);
  if (!payload || !result.ok) return null;
  if (result.session) {
    const h = await headers();
    touchSession(result.session, { ip: clientIp(h), agent: deviceLabel(h.get("user-agent")) });
  }
  return { user: result.user, sid: payload.sid, sessionId: payload.sid ? hashSessionId(payload.sid) : "" };
});

/** 현재 로그인한 사용자의 공개 정보를 반환합니다. 로그인하지 않았다면 null입니다. */
export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
  const session = await getCurrentSession();
  return session ? toPublic(session.user) : null;
});

/** 로그인이 필요한 페이지/액션에서 사용 — 없으면 로그인 페이지로 보냅니다. */
export async function requireUser(from?: string): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    const lang = await getLang();
    const qs = from ? `?from=${encodeURIComponent(withLang(lang, from))}` : "";
    redirect(withLang(lang, `/login${qs}`));
  }
  return user;
}

/** 관리자 전용 페이지/액션에서 사용 — 로그인 안 했으면 로그인으로, 관리자가 아니면 홈으로. */
export async function requireAdmin(from?: string): Promise<PublicUser> {
  const user = await requireUser(from);
  if (user.role !== "admin") {
    const h = await headers();
    recordSecurityEvent("forbidden", { ip: clientIp(h), userId: user.id, method: "GET", path: from, status: 403 });
    redirect("/");
  }
  return user;
}
