import { NextRequest, NextResponse } from "next/server";
import {
  getGoogleOAuthConfig,
  GOOGLE_OAUTH_STATE_COOKIE,
  googleStateCookieOptions,
  idTokenMatches,
  oidcNonce,
  pkceVerifier,
  statesMatch,
  verifyGoogleOAuthState,
} from "@/lib/googleOAuth";
import { splitLang, withLang } from "@/i18n/config";
import { publicOrigin } from "@/lib/publicOrigin";
import { safeReturnPath } from "@/lib/returnPath";
import { audit } from "@/lib/security/audit";
import { deviceLabel } from "@/lib/security/context";
import { claimOAuthNonce, consumeAuthRequest } from "@/lib/security/guard";
import { createSession, revokeSessionBySid } from "@/lib/security/sessions";
import { recordSecurityEvent, securityRequest } from "@/lib/security/signals";
import { decryptSession, encryptSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { findOrCreateGoogleUser } from "@/lib/userStore";

export const runtime = "nodejs";

type GoogleProfile = {
  sub?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
};

function fail(request: NextRequest, code: string, from = "/account", alreadyRecorded = false) {
  if (!alreadyRecorded) recordSecurityEvent("login_failure", securityRequest(request));
  const url = new URL(withLang(splitLang(from).lang, "/login"), publicOrigin(request));
  url.searchParams.set("error", code);
  if (from !== "/account") url.searchParams.set("from", from);
  const response = NextResponse.redirect(url);
  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, "", { ...googleStateCookieOptions, maxAge: 0 });
  return response;
}

/**
 * Completes the code exchange (with the PKCE verifier), checks the ID token issued for this attempt (OIDC nonce)
 * and the Google-verified identity, then registers a new device session (fresh id on every login: no fixation).
 */
export async function GET(request: NextRequest) {
  const context = securityRequest(request);
  const limit = consumeAuthRequest(context.ip, "callback");
  if (!limit.allowed) {
    recordSecurityEvent("auth_rate_limited", { ...context, status: 429, detail: "로그인 callback 요청의 5분 IP 한도 초과" });
    return NextResponse.json({ error: "rate_limited", message: "로그인 요청이 잦습니다. 잠시 후 다시 시도해 주십시오." }, { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } });
  }
  const config = getGoogleOAuthConfig();
  const receivedState = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
  if (!config || !receivedState || !storedState || !statesMatch(receivedState, storedState)) {
    return fail(request, "oauth_failed");
  }

  const state = await verifyGoogleOAuthState(receivedState);
  if (!state) return fail(request, "oauth_failed");
  const returnPath = safeReturnPath(state.returnPath);
  const code = request.nextUrl.searchParams.get("code");
  if (!code || code.length > 2048 || request.nextUrl.searchParams.get("error")) return fail(request, "oauth_cancelled", returnPath);

  if (!claimOAuthNonce(state.nonce)) {
    recordSecurityEvent("oauth_replayed", { ...context, status: 307, detail: "로그인 상태 중복 처리 또는 재사용 방지 저장소 한도" });
    return fail(request, "oauth_failed", returnPath, true);
  }
  try {
    const callbackUrl = new URL("/api/auth/google/callback", publicOrigin(request)).toString();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
        code_verifier: pkceVerifier(state.nonce),
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const token = (await tokenResponse.json()) as { access_token?: unknown; id_token?: unknown };
    if (!tokenResponse.ok || typeof token.access_token !== "string") throw new Error("TOKEN_EXCHANGE_FAILED");

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const profile = (await profileResponse.json()) as GoogleProfile;
    if (
      !profileResponse.ok ||
      typeof profile.sub !== "string" ||
      typeof profile.email !== "string" ||
      profile.email_verified !== true
    ) {
      throw new Error("UNVERIFIED_GOOGLE_PROFILE");
    }
    if (!idTokenMatches(token.id_token, { clientId: config.clientId, nonce: oidcNonce(state.nonce), subject: profile.sub })) {
      throw new Error("ID_TOKEN_MISMATCH");
    }

    const user = await findOrCreateGoogleUser({
      subject: profile.sub,
      email: profile.email,
      name: typeof profile.name === "string" ? profile.name : "Google 사용자",
    });
    // 같은 브라우저에 남아 있던 이전 세션은 새 세션으로 바뀌므로 폐기한다.
    const previous = await decryptSession(request.cookies.get(SESSION_COOKIE)?.value);
    if (previous?.sid) revokeSessionBySid(previous.sid, "replaced");
    const device = deviceLabel(request.headers.get("user-agent"));
    const sid = createSession(user.id, { ip: context.ip, agent: device });
    const session = await encryptSession({ uid: user.id, role: user.role, sv: user.sessionVersion, sid });
    recordSecurityEvent("login_success", { ...securityRequest(request, user.id), detail: device });
    if (user.role === "admin") audit(user.id, "login", context.ip ?? "", device);
    const response = NextResponse.redirect(new URL(returnPath, publicOrigin(request)));
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions());
    response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, "", { ...googleStateCookieOptions, maxAge: 0 });
    return response;
  } catch {
    return fail(request, "oauth_failed", returnPath);
  }
}
