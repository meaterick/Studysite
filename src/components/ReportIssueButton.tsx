"use client";

import { useState, useTransition } from "react";
import { submitContentReport } from "@/lib/reportActions";

const CATEGORIES = [
  { value: "typo", label: "오타·표기 오류" },
  { value: "code", label: "코드·실습 오류" },
  { value: "concept", label: "개념·수식 오류" },
  { value: "other", label: "기타 개선 제안" },
] as const;

export default function ReportIssueButton({
  fieldSlug,
  lessonId,
  label = "오류 제보",
  className = "btn btn-ghost btn-sm",
}: {
  fieldSlug: string;
  lessonId: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("typo");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await submitContentReport({ fieldSlug, lessonId, category, message });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDone(true);
      setMessage("");
      setTimeout(() => {
        setOpen(false);
        setDone(false);
      }, 1200);
    });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-issue-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-page)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 id="report-issue-title" className="text-base font-semibold text-ink">
                콘텐츠 오류 제보 · 피드백
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-xs text-ink-muted hover:bg-[var(--surface-card-2)] hover:text-ink"
              >
                닫기
              </button>
            </div>
            {done ? (
              <p className="py-6 text-center text-sm font-medium text-[var(--status-good)]">제보가 접수되었습니다. 감사합니다.</p>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label htmlFor="report-category" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    유형
                  </label>
                  <select
                    id="report-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-2 text-sm text-ink"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="report-message" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    상세 내용
                  </label>
                  <textarea
                    id="report-message"
                    rows={4}
                    required
                    minLength={5}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="오류가 있는 문장, 수식, 코드 셀이나 개선 아이디어를 적어 주세요."
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-3 text-sm text-ink"
                  />
                </div>
                {error && (
                  <p role="alert" className="text-xs text-[var(--status-critical)]">
                    {error}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
                    취소
                  </button>
                  <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
                    {pending ? "접수 중..." : "제보 보내기"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
