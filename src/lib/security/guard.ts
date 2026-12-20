import "server-only";
import { createHash } from "node:crypto";
import { get, run, tx } from "../db";
import { normalizeIp } from "./ip";
import { defenseLevel } from "./policy";

// 로그인 요청 한도(IP별 5분)와 OAuth 응답 재사용 방지. 겹친 두 프로세스가 같이 지키도록 DB에 둔다.
// 공격 대응 단계에서는 한도를 절반으로 줄인다.

const LIMITS = { start: 30, callback: 60 } as const;

export function consumeAuthRequest(rawIp: string | undefined, operation: "start" | "callback") {
  const ip = normalizeIp(rawIp);
  if (!ip) return { allowed: true, retryAfter: 0 };
  const limit = defenseLevel() === "high" ? Math.ceil(LIMITS[operation] / 2) : LIMITS[operation];
  return tx(() => {
    const now = Date.now(), ttl = 5 * 60_000, key = `${operation}:${ip}`;
    const old = get<{ count: number; expires_at: number }>("SELECT count, expires_at FROM security_request_limits WHERE key = ?", key);
    if (old && old.expires_at <= now) run("DELETE FROM security_request_limits WHERE key = ?", key);
    const live = old && old.expires_at > now ? old : undefined;
    if (!live && (get<{ n: number }>("SELECT COUNT(*) AS n FROM security_request_limits")?.n ?? 0) >= 5000) {
      // 분산 공격으로 표가 차면 만료된 것부터, 없으면 가장 오래된 것 하나를 비워 정상 로그인을 막지 않는다.
      if (run("DELETE FROM security_request_limits WHERE expires_at <= ?", now).changes === 0) {
        run("DELETE FROM security_request_limits WHERE key = (SELECT key FROM security_request_limits ORDER BY started_at ASC LIMIT 1)");
      }
    }
    if (live && live.count >= limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((live.expires_at - now) / 1000)) };
    run(`INSERT INTO security_request_limits (key, started_at, count, expires_at) VALUES (?, ?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET count = count + 1`, key, now, now + ttl);
    return { allowed: true, retryAfter: 0 };
  });
}

/** OAuth state의 nonce를 해시로만 저장해 한 번만 쓰게 한다. 토큰 교환(외부 요청) 전에 먼저 차지한다. */
export function claimOAuthNonce(nonce: string): boolean {
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(nonce)) return false;
  return tx(() => {
    run("DELETE FROM security_oauth_used WHERE expires_at <= ?", Date.now());
    if ((get<{ n: number }>("SELECT COUNT(*) AS n FROM security_oauth_used")?.n ?? 0) >= 5000) return false;
    return run("INSERT INTO security_oauth_used (nonce_hash, expires_at) VALUES (?, ?) ON CONFLICT DO NOTHING",
      createHash("sha256").update(nonce).digest("hex"), Date.now() + 10 * 60_000).changes > 0;
  });
}

export function pruneRequestGuards(): void {
  run("DELETE FROM security_request_limits WHERE expires_at <= ?", Date.now());
  run("DELETE FROM security_oauth_used WHERE expires_at <= ?", Date.now());
}
