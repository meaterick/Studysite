import Link from "@/components/Link";
import PageHeader from "@/components/PageHeader";
import { requireAdmin } from "@/lib/dal";
import { listContentReports, REPORT_CATEGORIES, type ReportStatus } from "@/lib/reportStore";
import { setContentReportStatus } from "@/lib/reportActions";
import { formatDateTime } from "@/lib/datetime";

export const metadata = { title: "오류 제보 관리" };

const CATEGORY_LABEL = Object.fromEntries(REPORT_CATEGORIES.map((c) => [c.value, c.label]));
const STATUS_TABS: { value: ReportStatus | "all"; label: string }[] = [
  { value: "open", label: "미처리" },
  { value: "resolved", label: "해결됨" },
  { value: "dismissed", label: "보류/기각" },
  { value: "all", label: "전체" },
];

export default async function OperatorReportsPage({ searchParams }: PageProps<"/operator/reports">) {
  await requireAdmin("/operator/reports");
  const sp = await searchParams;
  const raw = typeof sp.status === "string" ? sp.status : "open";
  const statusFilter: ReportStatus | undefined = raw === "open" || raw === "resolved" || raw === "dismissed" ? raw : undefined;
  const currentTab = statusFilter ?? "all";
  const reports = listContentReports(statusFilter);

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader title="오류 제보 관리" description="학습자가 보낸 오타·수식·코드 오류 제보와 개선 의견을 확인하고 상태를 정리합니다." />

      <div className="mb-8 flex flex-wrap gap-2 border-b border-[var(--border-hairline)] pb-3">
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value === "open" ? "/operator/reports" : `/operator/reports?status=${tab.value}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition pointer-coarse:py-3 ${
              currentTab === tab.value
                ? "bg-[var(--text-primary)] text-[var(--surface-page)]"
                : "border border-[var(--border-hairline)] text-ink-secondary hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {reports.length === 0 ? (
        <p className="border-y border-[var(--border-hairline)] py-12 text-center text-sm text-ink-muted">해당 상태의 제보가 없습니다.</p>
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 max-sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[var(--surface-card-2)] px-2 py-0.5 font-medium text-ink">
                    {CATEGORY_LABEL[r.category] ?? r.category}
                  </span>
                  <span className="font-mono">
                    {r.fieldSlug} / {r.lessonId}
                  </span>
                  <span>·</span>
                  <span>{r.userName ? `${r.userName} (${r.userEmail ?? ""})` : "탈퇴한 사용자"}</span>
                </div>
                <span className="tabular-nums">{formatDateTime(r.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">{r.message}</p>
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                {r.status !== "resolved" && (
                  <form action={setContentReportStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="resolved" />
                    <button type="submit" className="btn btn-primary btn-sm">
                      해결 완료
                    </button>
                  </form>
                )}
                {r.status !== "dismissed" && (
                  <form action={setContentReportStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="dismissed" />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      보류/기각
                    </button>
                  </form>
                )}
                {r.status !== "open" && (
                  <form action={setContentReportStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="open" />
                    <button type="submit" className="btn btn-secondary btn-sm">
                      다시 열기
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
