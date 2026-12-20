import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { publicOrigin } from "@/lib/publicOrigin";
import { revokeSessionBySid } from "@/lib/security/sessions";
import { recordSecurityEvent, securityRequest } from "@/lib/security/signals";
import { decryptSession, deleteSession, SESSION_COOKIE } from "@/lib/session";

/** 로그아웃: 쿠키만 지우지 않고 서버의 세션도 폐기해, 복사된 쿠키로도 다시 들어올 수 없게 한다. */
export async function POST(req: Request) {
  if (req.headers.get("origin") !== publicOrigin(req)) {
    recordSecurityEvent("csrf_rejected", { ...securityRequest(req), status: 403 });
    return new NextResponse(null, { status: 403 });
  }
  const session = await decryptSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (session?.sid && revokeSessionBySid(session.sid, "logout")) {
    recordSecurityEvent("session_revoked", { ...securityRequest(req, session.uid), detail: "로그아웃" });
  }
  await deleteSession();
  return NextResponse.redirect(new URL("/", publicOrigin(req)), 303);
}
