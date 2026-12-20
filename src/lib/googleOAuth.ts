import "server-only";
import crypto from "crypto";
import { SignJWT, decodeJwt, jwtVerify } from "jose";
import { signingKey } from "./securityConfig";
import { safeReturnPath } from "./returnPath";

export const GOOGLE_OAUTH_STATE_COOKIE = "aegis_google_oauth_state";
const OAUTH_STATE_TTL_SECONDS = 10 * 60;
const OAUTH_STATE_AUDIENCE = "meatericked:oauth_state";

type GoogleOAuthState = {
  nonce: string;
  returnPath: string;
};

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** 새 로그인 시도: 서명된 state 토큰과 그 안의 nonce(PKCE·OIDC nonce를 만드는 재료). */
export async function startGoogleOAuthState(returnPath: string): Promise<{ state: string; nonce: string }> {
  const payload: GoogleOAuthState = {
    nonce: crypto.randomBytes(32).toString("base64url"),
    returnPath: safeReturnPath(returnPath),
  };
  const state = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "oauth_state" })
    .setAudience(OAUTH_STATE_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_STATE_TTL_SECONDS}s`)
    .sign(signingKey());
  return { state, nonce: payload.nonce };
}

export async function createGoogleOAuthState(returnPath: string): Promise<string> {
  return (await startGoogleOAuthState(returnPath)).state;
}

export async function verifyGoogleOAuthState(token: string): Promise<GoogleOAuthState | null> {
  if (token.length > 4096) return null;
  try {
    const { payload, protectedHeader } = await jwtVerify(token, signingKey(), {
      algorithms: ["HS256"],
      audience: OAUTH_STATE_AUDIENCE,
    });
    if (protectedHeader.typ !== "oauth_state") return null;
    if (typeof payload.nonce !== "string" || typeof payload.returnPath !== "string") return null;
    return { nonce: payload.nonce, returnPath: safeReturnPath(payload.returnPath) };
  } catch {
    return null;
  }
}

/**
 * PKCE(RFC 7636)와 OIDC nonce. state 토큰은 주소창·Google을 거치며 보일 수 있으므로 그 안의 nonce를 그대로 쓰지 않고
 * 서버 비밀값으로 HMAC해 만든다. 그래서 가로챈 인가 코드만으로는(검증 값이 없어) 토큰으로 바꿀 수 없고,
 * 돌려받은 ID 토큰이 이 로그인 시도에서 나온 것인지 확인할 수 있다.
 */
function derive(label: string, nonce: string): string {
  return crypto.createHmac("sha256", Buffer.from(signingKey())).update(`${label}:${nonce}`).digest("base64url");
}
export function pkceVerifier(nonce: string): string {
  return derive("pkce", nonce);
}
export function pkceChallenge(nonce: string): string {
  return crypto.createHash("sha256").update(pkceVerifier(nonce)).digest("base64url");
}
export function oidcNonce(nonce: string): string {
  return derive("oidc", nonce);
}

/**
 * 토큰 엔드포인트에서 TLS로 직접 받은 ID 토큰의 주장을 확인한다(OIDC Core 3.1.3.7: 직접 받은 토큰은 TLS로 발급자를 확인할 수 있다).
 * 발급자·대상·만료·nonce가 모두 맞아야 하고, 사용자 정보의 sub와 같아야 한다.
 */
export function idTokenMatches(idToken: unknown, expected: { clientId: string; nonce: string; subject: string }): boolean {
  if (typeof idToken !== "string" || idToken.length > 8192) return false;
  try {
    const claims = decodeJwt(idToken);
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    const now = Math.floor(Date.now() / 1000);
    return (claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com")
      && audience.length === 1 && audience[0] === expected.clientId
      && typeof claims.exp === "number" && claims.exp > now - 60
      && (typeof claims.iat !== "number" || claims.iat <= now + 300)
      && typeof claims.nonce === "string" && statesMatch(claims.nonce, expected.nonce)
      && claims.sub === expected.subject;
  } catch {
    return false;
  }
}

/** Constant-time comparison prevents a callback state token oracle. */
export function statesMatch(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && crypto.timingSafeEqual(leftBytes, rightBytes);
}

export const googleStateCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/auth/google",
  maxAge: OAUTH_STATE_TTL_SECONDS,
};
