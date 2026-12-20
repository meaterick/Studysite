"use client";

import { useActionState } from "react";
import { logoutOtherDevices, revokeDevice } from "@/lib/accountActions";

export interface DeviceSessionView {
  id: string;
  device: string;
  network: string;
  lastSeen: string;
  since: string;
  current: boolean;
}

/**
 * 로그인된 기기 목록. 모르는 기기는 그 자리에서 로그아웃시킬 수 있다(서버가 본인 세션인지 다시 확인한다).
 * 자바스크립트 없이도 일반 폼 제출로 동작한다.
 */
export default function DeviceSessions({ sessions }: { sessions: DeviceSessionView[] }) {
  const [revoked, revokeAction, revoking] = useActionState(revokeDevice, null);
  const [others, othersAction, clearing] = useActionState(logoutOtherDevices, null);
  const result = others ?? revoked;
  const hasOthers = sessions.some((s) => !s.current);

  return (
    <div>
      <ul className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] text-sm">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                {s.device}
                {s.current && (
                  <span className="rounded-full border border-[var(--border-strong)] px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">지금 이 기기</span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {s.network ? `${s.network} · ` : ""}마지막 사용 {s.lastSeen} · 로그인 {s.since}
              </p>
            </div>
            {!s.current && (
              <form action={revokeAction} className="shrink-0">
                <input type="hidden" name="session" value={s.id} />
                <button disabled={revoking} className="btn btn-ghost border border-[var(--border-hairline)] px-3 py-1.5 text-xs">
                  로그아웃
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {hasOthers && (
        <form action={othersAction} className="mt-3">
          <button disabled={clearing} className="btn btn-ghost w-full border border-[var(--border-hairline)] text-sm">
            {clearing ? "로그아웃하는 중…" : "이 기기만 남기고 모두 로그아웃"}
          </button>
        </form>
      )}
      {result?.message && (
        <p role={result.ok ? "status" : "alert"} className={`mt-2 text-xs ${result.ok ? "text-ink-secondary" : "text-[var(--status-critical)]"}`}>
          {result.message}
        </p>
      )}
    </div>
  );
}
