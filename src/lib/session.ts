import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { signingKey } from "./securityConfig";
import type { Role } from "./userStore";

export const SESSION_COOKIE = "aegis_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30일
const SESSION_AUDIENCE = "meatericked:session";

interface SessionPayload {
  uid: string;
  role: Role;
  sv?: number;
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
    return { ...(payload as unknown as SessionPayload), sv };
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
