import "server-only";
import type { NextRequest } from "next/server";
import { checkSession } from "./security/sessions";
import { recordSecurityEvent, securityRequest } from "./security/signals";
import { decryptSession, SESSION_COOKIE } from "./session";

/** Re-check database authority (account, session version, revoked/idle session) inside every protected route, independently of Proxy. */
export async function apiUser(request: NextRequest) {
  const result = checkSession(await decryptSession(request.cookies.get(SESSION_COOKIE)?.value));
  if (!result.ok) {
    recordSecurityEvent("auth_required", { ...securityRequest(request), status: 401 });
    return undefined;
  }
  return result.user;
}
