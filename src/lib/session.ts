import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { signingKey } from "./securityConfig";
import type { Role } from "./userStore";

export const SESSION_COOKIE = "aegis_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30일
const SESSION_AUDIENCE = "meatericked:session";

export interface SessionPayload {
  uid: string;
  role: Role;
  sv?: number;
  /** 세션 등록부(auth_sessions)의 무작위 id. DB에는 이 값의 해시만 있다. 없는 쿠키는 이전 버전이 발급한 것이다. */
  sid?: string;
  [key: string]: unknown;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function encryptSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload, sv: payload.sv ?? 1 })
    .setProtectedHeader({ alg: "HS256", typ: "session" })
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(signingKey());
}

export async function decryptSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token || token.length > 4096) return null;
  try {
    const { payload, protectedHeader } = await jwtVerify(token, signingKey(), {
      algorithms: ["HS256"],
      audience: SESSION_AUDIENCE,
    });
    if (protectedHeader.typ !== "session") return null;
    if (typeof payload.uid !== "string" || !payload.uid || !["admin", "member"].includes(String(payload.role))) return null;
    const sv = typeof payload.sv === "number" && Number.isInteger(payload.sv) && payload.sv >= 1 ? payload.sv : 1;
    // sid가 있는데 형식이 틀리면 이전 버전 쿠키처럼 받아 주지 않고 거절한다.
    if (payload.sid !== undefined && (typeof payload.sid !== "string" || !/^[A-Za-z0-9_-]{32,64}$/.test(payload.sid))) return null;
    const sid = typeof payload.sid === "string" ? payload.sid : undefined;
    return { uid: payload.uid, role: payload.role as Role, sv, ...(sid ? { sid } : {}) };
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
