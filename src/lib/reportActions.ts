"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "./dal";
import { consumeRate, RATE_LIMIT_MESSAGE, RATE_RULES } from "./rateLimit";
import { createContentReport, updateContentReportStatus, type ReportCategory, type ReportStatus } from "./reportStore";
import { recordSecurityEvent, securityRequest } from "./security/signals";

const VALID_CATEGORIES = new Set<ReportCategory>(["typo", "code", "concept", "other"]);
const VALID_STATUSES = new Set<ReportStatus>(["open", "resolved", "dismissed"]);

export type SubmitReportResult = { ok: true } | { ok: false; error: string };

export async function submitContentReport(input: {
  fieldSlug: string;
  lessonId: string;
  category: string;
  message: string;
}): Promise<SubmitReportResult> {
  const user = await requireUser();
  if (!consumeRate(`report:${user.id}`, RATE_RULES.contentReport)) {
    return { ok: false, error: RATE_LIMIT_MESSAGE };
  }
  const category = VALID_CATEGORIES.has(input.category as ReportCategory) ? (input.category as ReportCategory) : "other";
  const message = input.message.trim();
  if (message.length < 5) {
    return { ok: false, error: "내용을 5자 이상 입력해 주십시오." };
  }
  if (message.length > 1500) {
    return { ok: false, error: "내용은 1,500자 이하로 입력해 주십시오." };
  }
  createContentReport({
    userId: user.id,
    fieldSlug: input.fieldSlug.trim() || "general",
    lessonId: input.lessonId.trim() || "general",
    category,
    message,
  });
  revalidatePath("/operator/reports");
  return { ok: true };
}

export async function setContentReportStatus(formData: FormData): Promise<void> {
  const admin = await requireAdmin("/operator/reports");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "") as ReportStatus;
  if (!Number.isInteger(id) || id <= 0 || !VALID_STATUSES.has(status)) return;
  if (updateContentReportStatus(id, status)) {
    recordSecurityEvent("admin_change", {
      ...securityRequest({ headers: await headers(), method: "POST" }, admin.id),
      path: "/operator/reports",
      status: 200,
      detail: `오류 제보 #${id} 상태 변경 -> ${status}`,
    });
  }
  revalidatePath("/operator/reports");
  revalidatePath("/operator");
}
