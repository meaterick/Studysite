import "server-only";
import { all, get, run, tx, type Param } from "../db";
import { normalizeIp } from "./ip";
import { CHANGE_KINDS, cleanLogText, DETECTION_KINDS, kindDef, logPath, SECURITY_KINDS, type EventSeverity, type SecurityKind } from "./catalog";
import type { SecurityContext } from "./context";

// 보안 신호 기록(security_events). 같은 5분 구간·종류·IP·계정·메서드·경로·상태는 한 줄로 묶어 횟수만 센다.
// 요청마다 DB에 쓰지 않고 메모리에서 묶었다가 1초마다(또는 500묶음이 차면) 한 트랜잭션으로 쓴다.
// 공격으로 같은 요청이 초당 수백 번 와도 쓰기는 초당 한 번이다. 읽는 쪽은 먼저 flush해 방금 신호도 보인다.

interface Pending {
  bucket: string; firstAt: string; lastAt: string; kind: SecurityKind; severity: EventSeverity;
  ip: string; userId: string; method: string; path: string; status: number; detail: string; count: number;
}
interface EventBuffer { rows: Map<string, Pending>; timer: ReturnType<typeof setTimeout> | null; writer: { at: string; failed: boolean } | null; errorAt: number }

const MAX_PENDING = 500;
const FLUSH_MS = 1000;
const MAX_ROWS = 10_000;
const RETENTION_DAYS = 30;

const holder = globalThis as unknown as { __aegisEventBuffer?: EventBuffer };
function buffer(): EventBuffer {
  return (holder.__aegisEventBuffer ??= { rows: new Map(), timer: null, writer: null, errorAt: 0 });
}

export function eventWriterStatus() {
  return buffer().writer;
}

/** 신호를 기록만 한다(점수 반영 없음). 점수까지 반영하려면 signals.ts의 recordSecurityEvent를 쓴다. */
export function logSecurityEvent(kind: SecurityKind, context: SecurityContext = {}): void {
  const def = kindDef(kind);
  if (!def) return;
  const buf = buffer();
  const now = new Date();
  const nowIso = now.toISOString();
  const bucket = new Date(Math.floor(now.getTime() / 300_000) * 300_000).toISOString();
  const row: Pending = {
    bucket, firstAt: nowIso, lastAt: nowIso, kind, severity: def.severity,
    ip: normalizeIp(context.ip), userId: cleanLogText(context.userId, 80), method: cleanLogText(context.method, 12).toUpperCase(),
    path: logPath(context.path ?? ""), status: Number.isInteger(context.status) ? context.status! : 0, detail: cleanLogText(context.detail, 500), count: 1,
  };
  const key = [row.bucket, row.kind, row.ip, row.userId, row.method, row.path, row.status].join("\u0001");
  const old = buf.rows.get(key);
  if (old) {
    old.count++;
    old.lastAt = nowIso;
    if (row.detail) old.detail = row.detail;
  } else {
    buf.rows.set(key, row);
  }
  if (buf.rows.size >= MAX_PENDING) flushSecurityEvents();
  else if (!buf.timer) {
    buf.timer = setTimeout(flushSecurityEvents, FLUSH_MS);
    buf.timer.unref?.();
  }
}

/** 묶어 둔 신호를 한 트랜잭션으로 쓴다. 실패해도 요청 처리는 막지 않고 상태만 남긴다(요청 내용은 출력하지 않는다). */
export function flushSecurityEvents(): void {
  const buf = buffer();
  if (buf.timer) {
    clearTimeout(buf.timer);
    buf.timer = null;
  }
  if (buf.rows.size === 0) return;
  const rows = [...buf.rows.values()];
  buf.rows.clear();
  try {
    tx(() => {
      for (const r of rows) {
        run(`INSERT INTO security_events (bucket, first_at, last_at, kind, severity, ip, user_id, method, path, status, detail, count)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (bucket, kind, ip, user_id, method, path, status)
          DO UPDATE SET last_at = MAX(last_at, excluded.last_at), count = count + excluded.count,
            detail = CASE WHEN excluded.detail <> '' THEN excluded.detail ELSE detail END`,
          r.bucket, r.firstAt, r.lastAt, r.kind, r.severity, r.ip, r.userId, r.method, r.path, r.status, r.detail, r.count);
      }
    });
    buf.writer = { at: new Date().toISOString(), failed: false };
  } catch {
    buf.writer = { at: new Date().toISOString(), failed: true };
    if (Date.now() - buf.errorAt > 60_000) {
      buf.errorAt = Date.now();
      console.error("[security] event storage unavailable");
    }
  }
}

export function pruneSecurityEvents(): void {
  flushSecurityEvents();
  run("DELETE FROM security_events WHERE last_at < ?", new Date(Date.now() - RETENTION_DAYS * 86400_000).toISOString());
  run("DELETE FROM security_events WHERE id IN (SELECT id FROM security_events ORDER BY id DESC LIMIT -1 OFFSET ?)", MAX_ROWS);
}

export interface SecurityEvent {
  id: number; first_at: string; last_at: string; kind: SecurityKind; severity: EventSeverity;
  ip: string; user_id: string; method: string; path: string; status: number; count: number; detail: string;
}
export interface SecurityFilters { hours: number; kind: string; severity: string; ip: string; page: number; group: "" | "detections" | "changes" }

export function securityFilters(raw: Record<string, string | string[] | undefined>): SecurityFilters {
  const scalar = (key: string) => (typeof raw[key] === "string" ? (raw[key] as string) : "");
  const hours = Number(scalar("hours"));
  const kind = scalar("kind");
  const severity = scalar("severity");
  const group = scalar("group");
  return {
    group: group === "detections" || group === "changes" ? group : "",
    hours: [1, 24, 168, 720].includes(hours) ? hours : 24,
    kind: Object.hasOwn(SECURITY_KINDS, kind) ? kind : "",
    severity: ["info", "warning", "high"].includes(severity) ? severity : "",
    ip: normalizeIp(scalar("ip")),
    page: Math.min(200, Math.max(1, Math.floor(Number(scalar("page")) || 1))),
  };
}

const placeholders = (n: number) => Array.from({ length: n }, () => "?").join(", ");

export function querySecurityEvents(filters: SecurityFilters, pageSize = 50) {
  flushSecurityEvents();
  const clauses = ["last_at >= ?"];
  const params: Param[] = [new Date(Date.now() - filters.hours * 3600_000).toISOString()];
  if (filters.kind) { clauses.push("kind = ?"); params.push(filters.kind); }
  if (filters.severity) { clauses.push("severity = ?"); params.push(filters.severity); }
  if (filters.ip) { clauses.push("ip = ?"); params.push(filters.ip); }
  if (filters.group) {
    const kinds = filters.group === "detections" ? DETECTION_KINDS : CHANGE_KINDS;
    clauses.push(`kind IN (${placeholders(kinds.length)})`);
    params.push(...kinds);
  }
  const where = clauses.join(" AND ");
  const total = get<{ n: number }>(`SELECT COUNT(*) AS n FROM security_events WHERE ${where}`, ...params)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(filters.page, pages);
  const events = all<SecurityEvent>(`SELECT * FROM security_events WHERE ${where} ORDER BY last_at DESC, id DESC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize);
  return { events, total, page, pages };
}

const SIGNAL_KINDS = (Object.keys(SECURITY_KINDS) as SecurityKind[]).filter((k) => "signal" in SECURITY_KINDS[k]);

/** 최근 24시간 숫자. 앱이 남긴 신호만 센다(웹 서버 로그 줄은 점수에만 들어간다). */
export function securitySummary() {
  flushSecurityEvents();
  const since = new Date(Date.now() - 86400_000).toISOString();
  const totals = get<{ signals: number; high: number; refused: number; limited: number; ips: number; geo: number; geoIps: number }>(`SELECT
      COALESCE(SUM(CASE WHEN kind IN (${placeholders(SIGNAL_KINDS.length)}) THEN count ELSE 0 END), 0) AS signals,
      COALESCE(SUM(CASE WHEN severity = 'high' THEN count ELSE 0 END), 0) AS high,
      COALESCE(SUM(CASE WHEN kind = 'ip_blocked' THEN count ELSE 0 END), 0) AS refused,
      COALESCE(SUM(CASE WHEN kind IN ('rate_limited', 'auth_rate_limited') THEN count ELSE 0 END), 0) AS limited,
      COUNT(DISTINCT CASE WHEN severity <> 'info' AND ip <> '' THEN ip END) AS ips,
      COALESCE(SUM(CASE WHEN kind = 'geo_blocked' THEN count ELSE 0 END), 0) AS geo,
      COUNT(DISTINCT CASE WHEN kind = 'geo_blocked' THEN ip END) AS geoIps
    FROM security_events WHERE last_at >= ?`, ...SIGNAL_KINDS, since)!;
  return totals;
}

export interface TimelinePoint { at: string; signals: number; refused: number; contained: number }

/** 시간대별 막대그래프 자료(기본 24시간, 1시간 단위). */
export function eventTimeline(hours = 24): TimelinePoint[] {
  flushSecurityEvents();
  const step = 3600_000;
  const end = Math.floor(Date.now() / step) * step + step;
  const start = end - hours * step;
  const rows = all<{ slot: number; signals: number; refused: number; contained: number }>(`SELECT
      CAST((strftime('%s', bucket) * 1000 - ?) / ? AS INTEGER) AS slot,
      SUM(CASE WHEN kind IN (${placeholders(SIGNAL_KINDS.length)}) THEN count ELSE 0 END) AS signals,
      SUM(CASE WHEN kind = 'ip_blocked' THEN count ELSE 0 END) AS refused,
      SUM(CASE WHEN kind = 'threat_contained' THEN count ELSE 0 END) AS contained
    FROM security_events WHERE bucket >= ? GROUP BY slot`, start, step, ...SIGNAL_KINDS, new Date(start).toISOString());
  const points: TimelinePoint[] = Array.from({ length: hours }, (_, i) => ({ at: new Date(start + i * step).toISOString(), signals: 0, refused: 0, contained: 0 }));
  for (const r of rows) {
    if (r.slot >= 0 && r.slot < hours) points[r.slot] = { ...points[r.slot], signals: r.signals, refused: r.refused, contained: r.contained };
  }
  return points;
}

export function blockedIpActivity(): Record<string, { count: number; lastAt: string }> {
  flushSecurityEvents();
  const rows = all<{ ip: string; n: number; last_at: string }>(`SELECT ip, SUM(count) AS n, MAX(last_at) AS last_at FROM security_events
    WHERE kind = 'ip_blocked' AND last_at >= ? GROUP BY ip`, new Date(Date.now() - 86400_000).toISOString());
  return Object.fromEntries(rows.map((r) => [r.ip, { count: r.n, lastAt: r.last_at }]));
}
