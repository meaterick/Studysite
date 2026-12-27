"use client";

import { useState, useTransition } from "react";
import { updateSiteSettings } from "@/lib/settingsActions";

export default function SettingsForm({
  mode,
  cohortStart,
}: {
  mode: "warn" | "lock";
  cohortStart?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const submit = (formData: FormData) => {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await updateSiteSettings(formData);
        setMessage(result.ok ? { tone: "ok", text: "저장했습니다." } : { tone: "error", text: result.error });
      } catch {
        setMessage({ tone: "error", text: "저장하지 못했습니다. 잠시 후 다시 시도해 주십시오." });
      }
    });
  };

  return (
    <form action={submit} className="space-y-14">
      <fieldset className="min-w-0">
        <legend className="section-title mb-4">학습 안내 방식</legend>
        <div className="space-y-3">
          <label className="flex cursor-pointer gap-3 rounded-2xl border border-[var(--border-hairline)] p-4 transition has-[:checked]:border-[var(--text-primary)] has-[:checked]:bg-[var(--surface-card-2)]">
            <input type="radio" name="progressionMode" value="warn" defaultChecked={mode === "warn"} className="mt-1 accent-[var(--text-primary)]" />
            <span>
              <span className="font-medium text-ink">자유 탐색 · 권장 선수 안내 (기본)</span>
              <span className="mt-1 block text-sm leading-relaxed text-ink-secondary">
                모든 분야와 레슨이 잠금 없이 열려 있으며, 먼저 보면 좋은 선수 개념만 비차단 배너로 안내합니다.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer gap-3 rounded-2xl border border-[var(--border-hairline)] p-4 transition has-[:checked]:border-[var(--text-primary)] has-[:checked]:bg-[var(--surface-card-2)]">
            <input type="radio" name="progressionMode" value="lock" defaultChecked={mode === "lock"} className="mt-1 accent-[var(--text-primary)]" />
            <span>
              <span className="font-medium text-ink">레거시 설정 호환 모드</span>
              <span className="mt-1 block text-sm leading-relaxed text-ink-secondary">
                구버전 설정 호환용 값입니다. 현재 meaterickedu 통합 레슨은 모든 학습자에게 자유 탐색을 기본 제공합니다.
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="section-title">기준 시작일 (선택)</legend>
        <p className="mb-4 mt-1 text-sm leading-relaxed text-ink-muted">
          필요한 경우 운영 참고용 기준일을 기록해 둘 수 있습니다. 학습자 화면에는 노출되지 않습니다.
        </p>
        <input
          type="date"
          name="cohortStart"
          aria-label="기수 시작일"
          defaultValue={cohortStart ?? ""}
          className="rounded-lg border border-[var(--border-strong)] bg-card px-3 py-1.5 text-sm tabular-nums text-ink pointer-coarse:min-h-11"
        />
      </fieldset>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "저장 중…" : "설정 저장"}
        </button>
        {message && (
          <p className={`text-sm ${message.tone === "ok" ? "text-[var(--status-good)]" : "text-[var(--status-critical)]"}`}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
