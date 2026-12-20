import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { all, get, run, tx } from "../db";
import { findUserById, type UserRecord } from "../userStore";
import { cleanLogText } from "./catalog";
import { normalizeIp } from "./ip";

// 로그인 세션 등록부. 쿠키(JWT)에는 무작위 sid가 들어가고, DB에는 그 SHA-256만 둔다(DB가 새도 쿠키를 만들 수 없다).
// 세션마다 로그아웃(폐기)·유휴 만료·기기 목록이 가능하다. 계정 전체 무효화는 users.session_version이 맡는다.

export const SESSION_TTL_MS = 30 * 86400_000;
const IDLE_MS = { admin: 7 * 86400_000, member: 14 * 86400_000 } as const;
const TOUCH_MS = 10 * 60_000;
const MAX_SESSIONS_PER_USER = 20;

export interface SessionRow {
  id: string; user_id: string; created_at: string; last_seen_at: string; expires_at: string;
  ip: string; agent: string; revoked_at: string; revoked_reason: string;
}

export function hashSessionId(sid: string): string {
  return createHash("sha256").update(`aegis-session:${sid}`).digest("hex");
}

const SID = /^[A-Za-z0-9_-]{32,64}$/;

/** 새 세션을 등록하고 쿠키에 넣을 원래 sid를 돌려준다. 계정당 오래된 세션이 20개를 넘으면 정리한다. */
export function createSession(userId: string, client: { ip?: string; agent?: string } = {}): string {
  const sid = randomBytes(24).toString("base64url");
  const now = Date.now();
  tx(() => {
    run(`INSERT INTO auth_sessions (id, user_id, created_at, last_seen_at, expires_at, ip, agent) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      hashSessionId(sid), userId, new Date(now).toISOString(), new Date(now).toISOString(), new Date(now + SESSION_TTL_MS).toISOString(),
      normalizeIp(client.ip), cleanLogText(client.agent, 60));
    run(`UPDATE auth_sessions SET revoked_at = ?, revoked_reason = 'limit' WHERE id IN (
        SELECT id FROM auth_sessions WHERE user_id = ? AND revoked_at = '' ORDER BY last_seen_at DESC LIMIT -1 OFFSET ?)`,
      new Date(now).toISOString(), userId, MAX_SESSIONS_PER_USER);
  });
  return sid;
}

export type SessionCheck =
  | { ok: true; user: UserRecord; session: SessionRow | null; legacy: boolean }
  | { ok: false; reason: "user" | "version" | "revoked" | "expired" | "idle" | "missing" };

/** 서명이 확인된 쿠키 내용을 DB 기준으로 다시 확인한다(계정·세션 버전·세션 폐기·유휴 만료). */
export function checkSession(payload: { uid: string; sv?: number; sid?: string } | null): SessionCheck {
  if (!payload) return { ok: false, reason: "missing" };
  const user = findUserById(payload.uid);
  if (!user) return { ok: false, reason: "user" };
  if ((payload.sv ?? 1) !== user.sessionVersion) return { ok: false, reason: "version" };
  // sid가 없는 쿠키는 v2 이전에 발급된 것이다. 만료(30일)까지 인정하고, Proxy가 첫 요청에서 새 세션으로 바꿔 준다.
  if (!payload.sid) return { ok: true, user, session: null, legacy: true };
  if (!SID.test(payload.sid)) return { ok: false, reason: "missing" };
  const session = get<SessionRow>("SELECT * FROM auth_sessions WHERE id = ?", hashSessionId(payload.sid));
  if (!session || session.user_id !== user.id) return { ok: false, reason: "missing" };
  if (session.revoked_at) return { ok: false, reason: "revoked" };
  const now = Date.now();
  if (Date.parse(session.expires_at) <= now) return { ok: false, reason: "expired" };
  if (now - Date.parse(session.last_seen_at) > IDLE_MS[user.role]) return { ok: false, reason: "idle" };
  return { ok: true, user, session, legacy: false };
}

/** 마지막 사용 시각을 10분에 한 번만 갱신한다(요청마다 쓰지 않는다). */
export function touchSession(session: SessionRow, client: { ip?: string; agent?: string }): void {
  if (Date.now() - Date.parse(session.last_seen_at) < TOUCH_MS) return;
  try {
    const ip = normalizeIp(client.ip);
    run("UPDATE auth_sessions SET last_seen_at = ?, ip = CASE WHEN ? <> '' THEN ? ELSE ip END, agent = CASE WHEN ? <> '' THEN ? ELSE agent END WHERE id = ?",
      new Date().toISOString(), ip, ip, cleanLogText(client.agent, 60), cleanLogText(client.agent, 60), session.id);
  } catch {
    // 갱신 실패는 로그인 유지에 영향을 주지 않는다.
  }
}

export function revokeSessionBySid(sid: string | undefined, reason: string): boolean {
  if (!sid || !SID.test(sid)) return false;
  return run("UPDATE auth_sessions SET revoked_at = ?, revoked_reason = ? WHERE id = ? AND revoked_at = ''", new Date().toISOString(), cleanLogText(reason, 40), hashSessionId(sid)).changes > 0;
}

/** 본인 세션 하나를 끝낸다(id는 해시, 소유자 확인 포함). */
export function revokeUserSession(userId: string, id: string, reason: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(id)) return false;
  return run("UPDATE auth_sessions SET revoked_at = ?, revoked_reason = ? WHERE id = ? AND user_id = ? AND revoked_at = ''",
    new Date().toISOString(), cleanLogText(reason, 40), id, userId).changes > 0;
}

export function revokeUserSessions(userId: string, reason: string, exceptId = ""): number {
  return run("UPDATE auth_sessions SET revoked_at = ?, revoked_reason = ? WHERE user_id = ? AND revoked_at = '' AND id <> ?",
    new Date().toISOString(), cleanLogText(reason, 40), userId, exceptId).changes;
}

export function listUserSessions(userId: string): SessionRow[] {
  return all<SessionRow>("SELECT * FROM auth_sessions WHERE user_id = ? AND revoked_at = '' AND expires_at > ? ORDER BY last_seen_at DESC LIMIT 20",
    userId, new Date().toISOString());
}

export function sessionStats() {
  const now = new Date().toISOString();
  const recent = new Date(Date.now() - 86400_000).toISOString();
  return get<{ active: number; users: number; adminSessions: number; seen24h: number }>(`SELECT
      COUNT(*) AS active, COUNT(DISTINCT s.user_id) AS users,
      COUNT(CASE WHEN u.role = 'admin' THEN 1 END) AS adminSessions,
      COUNT(CASE WHEN s.last_seen_at >= ? THEN 1 END) AS seen24h
    FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE s.revoked_at = '' AND s.expires_at > ?`, recent, now)!;
}

/** 관리자 세션이 최근 24시간 안에 쓴 IP인가(자동 차단 대상에서 제외 판단용). */
export function isRecentAdminIp(ip: string): boolean {
  const normalized = normalizeIp(ip);
  if (!normalized) return false;
  return !!get("SELECT 1 FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE s.ip = ? AND u.role = 'admin' AND s.revoked_at = '' AND s.last_seen_at >= ? LIMIT 1",
    normalized, new Date(Date.now() - 86400_000).toISOString());
}

export function pruneSessions(): void {
  const cutoff = new Date(Date.now() - 7 * 86400_000).toISOString();
  run("DELETE FROM auth_sessions WHERE expires_at < ? OR (revoked_at <> '' AND revoked_at < ?)", new Date().toISOString(), cutoff);
}
