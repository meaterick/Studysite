import "server-only";
import { randomBytes } from "node:crypto";
import { all, get, run, tx, type Param } from "../db";
import { cleanLogText, INCIDENT_STATUS, type IncidentSeverity, type IncidentStatus, type ThreatFamily } from "./catalog";

// 사건(incident): 위험 점수 엔진이 열고, 자동 차단하면 "자동 차단됨", 조용해지면 스스로 닫는다.
// 운영자에게는 자동화가 끝낼 수 없는 것(needs_review = 1)만 "확인이 필요한 일"로 보인다.

export type Suggestion = "" | "block" | "allow" | "revoke_sessions" | "check_host" | "check_config";
export interface IncidentEvidence { families: Partial<Record<ThreatFamily, number>>; paths: string[]; hits: number }
export interface Incident {
  id: string; subject: string; ip: string; user_id: string; family: ThreatFamily; title: string; severity: IncidentSeverity;
  status: IncidentStatus; needs_review: number; review_reason: string; suggestion: Suggestion; score_peak: number; signals: number;
  evidence: string; response: string; first_at: string; last_at: string; closed_at: string; closed_by: string; note: string;
}

const RETENTION_DAYS = 90;
const MAX_ROWS = 2000;
const OPEN = "status IN ('active', 'contained')";
const SEVERITY_RANK: Record<IncidentSeverity, number> = { warning: 1, high: 2, critical: 3 };

export function parseEvidence(raw: string): IncidentEvidence {
  try {
    const v = JSON.parse(raw);
    return { families: v && typeof v.families === "object" ? v.families : {}, paths: Array.isArray(v?.paths) ? v.paths.slice(0, 12).map(String) : [], hits: Number(v?.hits) || 0 };
  } catch {
    return { families: {}, paths: [], hits: 0 };
  }
}

export function findOpenIncident(subject: string): Incident | undefined {
  return get<Incident>(`SELECT * FROM security_incidents WHERE subject = ? AND ${OPEN} ORDER BY last_at DESC LIMIT 1`, subject);
}

export function findIncident(id: string): Incident | undefined {
  return /^[a-f0-9]{24}$/.test(id) ? get<Incident>("SELECT * FROM security_incidents WHERE id = ?", id) : undefined;
}

export interface IncidentInput {
  subject: string; ip?: string; userId?: string; family: ThreatFamily; title: string; severity: IncidentSeverity;
  score: number; signals: number; evidence: IncidentEvidence; status?: "active" | "contained"; response?: string;
  needsReview?: boolean; reviewReason?: string; suggestion?: Suggestion;
}

/** 같은 대상의 열린 사건이 있으면 갱신하고, 없으면 새로 연다. 위험도·확인 요청은 낮아지지 않는다. */
export function upsertIncident(input: IncidentInput): Incident {
  return tx(() => {
    const now = new Date().toISOString();
    const evidence = JSON.stringify({ families: input.evidence.families, paths: input.evidence.paths.slice(0, 12).map((p) => cleanLogText(p, 200)), hits: input.evidence.hits });
    const old = findOpenIncident(input.subject);
    if (old) {
      const severity = SEVERITY_RANK[input.severity] > SEVERITY_RANK[old.severity] ? input.severity : old.severity;
      const status = input.status === "contained" || old.status === "contained" ? "contained" : "active";
      const needs = input.needsReview ? 1 : old.needs_review;
      run(`UPDATE security_incidents SET severity = ?, status = ?, needs_review = ?, review_reason = ?, suggestion = ?, score_peak = MAX(score_peak, ?),
          signals = MAX(signals, ?), evidence = ?, response = ?, last_at = ?, title = ? WHERE id = ?`,
        severity, status, needs, input.needsReview ? cleanLogText(input.reviewReason, 300) : old.review_reason,
        input.needsReview ? input.suggestion ?? "" : old.suggestion, Math.round(input.score), input.signals, evidence,
        input.response ? cleanLogText(input.response, 300) : old.response, now, cleanLogText(input.title, 120), old.id);
      return get<Incident>("SELECT * FROM security_incidents WHERE id = ?", old.id)!;
    }
    const id = randomBytes(12).toString("hex");
    run(`INSERT INTO security_incidents (id, subject, ip, user_id, family, title, severity, status, needs_review, review_reason, suggestion,
        score_peak, signals, evidence, response, first_at, last_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, input.subject, input.ip ?? "", input.userId ?? "", input.family, cleanLogText(input.title, 120), input.severity, input.status ?? "active",
      input.needsReview ? 1 : 0, cleanLogText(input.reviewReason, 300), input.suggestion ?? "", Math.round(input.score), input.signals, evidence,
      cleanLogText(input.response, 300), now, now);
    return get<Incident>("SELECT * FROM security_incidents WHERE id = ?", id)!;
  });
}

/** 마지막 신호 뒤 quietMs 동안 조용했고, 차단 중이 아니며, 운영자 확인이 필요 없는 사건을 닫는다. */
export function resolveQuietIncidents(quietMs: number, stillBlocked: (ip: string) => boolean): Incident[] {
  return tx(() => {
    const cutoff = new Date(Date.now() - quietMs).toISOString();
    const candidates = all<Incident>(`SELECT * FROM security_incidents WHERE ${OPEN} AND needs_review = 0 AND last_at < ? LIMIT 200`, cutoff);
    const now = new Date().toISOString();
    const closed: Incident[] = [];
    for (const c of candidates) {
      if (c.ip && c.status === "contained" && stillBlocked(c.ip)) continue;
      run("UPDATE security_incidents SET status = 'resolved', closed_at = ?, closed_by = 'system', note = ? WHERE id = ?",
        now, c.status === "contained" ? "차단 만료 뒤 재발 없음 — 자동 종료" : "기준 아래로 내려간 뒤 재발 없음 — 자동 종료", c.id);
      closed.push(c);
    }
    return closed;
  });
}

export function closeIncident(id: string, status: "resolved" | "dismissed", actorId: string, note: string): Incident | undefined {
  return tx(() => {
    const found = findIncident(id);
    if (!found) return undefined;
    run("UPDATE security_incidents SET status = ?, needs_review = 0, closed_at = ?, closed_by = ?, note = ? WHERE id = ?",
      status, new Date().toISOString(), cleanLogText(actorId, 80), cleanLogText(note, 300), id);
    return get<Incident>("SELECT * FROM security_incidents WHERE id = ?", id);
  });
}

export function acknowledgeIncident(id: string, actorId: string, note: string): Incident | undefined {
  return tx(() => {
    const found = findIncident(id);
    if (!found) return undefined;
    // 확인만 하고 사건은 열린 채 둔다(자동 종료 규칙이 이어서 닫는다). 누가 확인했는지는 감사 기록에 남는다.
    run("UPDATE security_incidents SET needs_review = 0, note = ? WHERE id = ?", cleanLogText(note || `확인 · ${actorId.slice(0, 8)}`, 300), id);
    return get<Incident>("SELECT * FROM security_incidents WHERE id = ?", id);
  });
}

/** 운영자가 제안된 조치(차단 등)를 실행했을 때: 확인 요청을 내리고 대응 내용을 남긴다. */
export function containIncident(id: string, response: string): Incident | undefined {
  return tx(() => {
    const found = findIncident(id);
    if (!found) return undefined;
    run("UPDATE security_incidents SET needs_review = 0, status = CASE WHEN status IN ('active', 'contained') THEN 'contained' ELSE status END, response = ? WHERE id = ?",
      cleanLogText(response, 300), id);
    return get<Incident>("SELECT * FROM security_incidents WHERE id = ?", id);
  });
}

export type IncidentFilter = "review" | "open" | "contained" | "closed" | "all";
export const INCIDENT_FILTERS: Record<IncidentFilter, string> = { review: "확인 필요", open: "진행 중", contained: "자동 차단됨", closed: "종료", all: "전체" };

export function listIncidents(filter: IncidentFilter, ip = "", requestedPage = 1, pageSize = 20) {
  const clauses: string[] = [];
  const params: Param[] = [];
  if (filter === "review") clauses.push("needs_review = 1");
  else if (filter === "open") clauses.push(OPEN);
  else if (filter === "contained") clauses.push("status = 'contained'");
  else if (filter === "closed") clauses.push("status IN ('resolved', 'dismissed')");
  if (ip) { clauses.push("ip = ?"); params.push(ip); }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const total = get<{ n: number }>(`SELECT COUNT(*) AS n FROM security_incidents ${where}`, ...params)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pages, Math.max(1, Math.floor(requestedPage) || 1));
  const incidents = all<Incident>(`SELECT * FROM security_incidents ${where}
    ORDER BY needs_review DESC, CASE WHEN status IN ('active', 'contained') THEN 0 ELSE 1 END,
      CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, last_at DESC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize);
  return { incidents, total, page, pages };
}

export function incidentSummary() {
  const since = new Date(Date.now() - 86400_000).toISOString();
  return get<{ review: number; open: number; contained: number; critical: number; autoClosed: number; opened24h: number }>(`SELECT
      COUNT(CASE WHEN needs_review = 1 THEN 1 END) AS review,
      COUNT(CASE WHEN ${OPEN} THEN 1 END) AS open,
      COUNT(CASE WHEN status = 'contained' THEN 1 END) AS contained,
      COUNT(CASE WHEN ${OPEN} AND severity = 'critical' THEN 1 END) AS critical,
      COUNT(CASE WHEN status = 'resolved' AND closed_by = 'system' AND closed_at >= ? THEN 1 END) AS autoClosed,
      COUNT(CASE WHEN first_at >= ? THEN 1 END) AS opened24h
    FROM security_incidents`, since, since)!;
}

export function pruneIncidents(): void {
  run(`DELETE FROM security_incidents WHERE status IN ('resolved', 'dismissed') AND last_at < ?`, new Date(Date.now() - RETENTION_DAYS * 86400_000).toISOString());
  run(`DELETE FROM security_incidents WHERE id IN (SELECT id FROM security_incidents WHERE status IN ('resolved', 'dismissed') ORDER BY last_at DESC LIMIT -1 OFFSET ?)`, MAX_ROWS);
}

export { INCIDENT_STATUS };
