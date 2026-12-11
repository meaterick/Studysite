import "server-only";
import { all, get, run } from "./db";

export type ReportCategory = "typo" | "code" | "concept" | "other";
export type ReportStatus = "open" | "resolved" | "dismissed";

export interface ContentReport {
  id: number;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  fieldSlug: string;
  lessonId: string;
  category: ReportCategory;
  message: string;
  status: ReportStatus;
  createdAt: string;
}

interface ReportRow {
  id: number;
  user_id: string | null;
  user_name: string | null;
  user_email: string | null;
  field_slug: string;
  lesson_id: string;
  category: ReportCategory;
  message: string;
  status: ReportStatus;
  created_at: string;
}

export const REPORT_CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: "typo", label: "오타·표기 오류" },
  { value: "code", label: "코드·실습 오류" },
  { value: "concept", label: "개념·수식 오류" },
  { value: "other", label: "기타 개선 제안" },
];

export function createContentReport(input: {
  userId: string;
  fieldSlug: string;
  lessonId: string;
  category: ReportCategory;
  message: string;
}): number {
  const now = new Date().toISOString();
  run(
    `INSERT INTO content_reports (user_id, field_slug, lesson_id, category, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'open', ?)`,
    input.userId,
    input.fieldSlug.slice(0, 80),
    input.lessonId.slice(0, 120),
    input.category,
    input.message.slice(0, 1500),
    now
  );
  return get<{ id: number }>("SELECT last_insert_rowid() AS id")?.id ?? 0;
}

export function countOpenContentReports(): number {
  return get<{ n: number }>("SELECT COUNT(*) AS n FROM content_reports WHERE status = 'open'")?.n ?? 0;
}

export function listContentReports(status?: ReportStatus, limit = 100): ContentReport[] {
  const where = status ? "WHERE r.status = ?" : "";
  const params = status ? [status, limit] : [limit];
  const rows = all<ReportRow>(
    `SELECT r.id, r.user_id, u.name AS user_name, u.email AS user_email,
            r.field_slug, r.lesson_id, r.category, r.message, r.status, r.created_at
     FROM content_reports r
     LEFT JOIN users u ON u.id = r.user_id
     ${where}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ?`,
    ...params
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: r.user_name,
    userEmail: r.user_email,
    fieldSlug: r.field_slug,
    lessonId: r.lesson_id,
    category: r.category,
    message: r.message,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export function updateContentReportStatus(id: number, status: ReportStatus): boolean {
  return run("UPDATE content_reports SET status = ? WHERE id = ?", status, id).changes > 0;
}
