import "server-only";
import { all, get, run } from "../db";
import { cleanLogText } from "./catalog";

// 보안 조치 감사 기록: 자동 대응(actor = "system")과 운영자의 모든 변경을 한 줄씩 남긴다.
// 공격 신호(security_events)와 표를 나눠, 대량 공격으로 신호 기록이 넘쳐도 조치 기록은 밀려나지 않는다.

export const AUDIT_ACTIONS = {
  auto_block: "자동 차단",
  auto_escalate: "재범 차단 연장",
  auto_release: "차단 만료",
  auto_resolve: "사건 자동 종료",
  auto_review: "운영자 확인 요청",
  defense_level: "방어 단계 변경",
  self_heal: "자동 정비",
  posture: "점검 결과 변화",
  block: "수동 차단",
  allow: "허용 목록 등록",
  unblock: "규칙 해제",
  incident: "사건 처리",
  policy: "정책 변경",
  geo: "국외 접속 차단 설정",
  geo_refresh: "국가 IP 목록 갱신",
  sessions: "세션 종료",
  member: "회원 변경",
  settings: "운영 설정 변경",
  login: "운영자 로그인",
} as const;
export type AuditAction = keyof typeof AUDIT_ACTIONS;

export interface AuditEntry { id: number; at: string; actor: string; action: AuditAction; target: string; detail: string; actor_name?: string | null }

const MAX_ROWS = 5000;
const RETENTION_DAYS = 90;

export function audit(actor: string, action: AuditAction, target = "", detail = ""): void {
  try {
    run("INSERT INTO security_audit (at, actor, action, target, detail) VALUES (?, ?, ?, ?, ?)",
      new Date().toISOString(), cleanLogText(actor, 80) || "system", action, cleanLogText(target, 120), cleanLogText(detail, 400));
  } catch {
    // 감사 기록 실패가 원래 조치(차단·해제)를 되돌리지 않는다.
  }
}

export function recentAudit(options: { who?: "system" | "people" | ""; limit?: number; page?: number } = {}) {
  const limit = Math.min(100, Math.max(1, options.limit ?? 30));
  const where = options.who === "system" ? "WHERE a.actor = 'system'" : options.who === "people" ? "WHERE a.actor <> 'system'" : "";
  const total = get<{ n: number }>(`SELECT COUNT(*) AS n FROM security_audit a ${where}`)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(pages, Math.max(1, Math.floor(options.page ?? 1)));
  const entries = all<AuditEntry>(`SELECT a.*, u.name AS actor_name FROM security_audit a LEFT JOIN users u ON u.id = a.actor ${where}
    ORDER BY a.at DESC, a.id DESC LIMIT ? OFFSET ?`, limit, (page - 1) * limit);
  return { entries, total, page, pages };
}

export function auditCountsSince(sinceIso: string): Partial<Record<AuditAction, number>> {
  const rows = all<{ action: AuditAction; n: number }>("SELECT action, COUNT(*) AS n FROM security_audit WHERE at >= ? GROUP BY action", sinceIso);
  return Object.fromEntries(rows.map((r) => [r.action, r.n]));
}

export function pruneAudit(): void {
  run("DELETE FROM security_audit WHERE at < ?", new Date(Date.now() - RETENTION_DAYS * 86400_000).toISOString());
  run("DELETE FROM security_audit WHERE id IN (SELECT id FROM security_audit ORDER BY id DESC LIMIT -1 OFFSET ?)", MAX_ROWS);
}
