"use client";

import { useActionState, type ReactNode } from "react";
import { manageSecurity } from "@/lib/security/actions";

/**
 * 보안 센터의 모든 변경 폼. 서버 액션(manageSecurity)이 관리자·입력을 다시 확인하고, 결과 문장을 폼 아래에 보여 준다.
 * 자바스크립트 없이도 일반 폼 제출로 동작한다. 숨은 입력(operation 등)은 children으로 받는다.
 */
export default function SecurityForm({ children, className = "", confirm }: { children: ReactNode; className?: string; confirm?: string }) {
  const [result, action, pending] = useActionState(manageSecurity, null);
  return (
    <form
      action={action}
      className={className}
      onSubmit={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}
    >
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {result?.message && (
        <p role={result.ok ? "status" : "alert"} aria-live="polite" className={`mt-2 basis-full text-xs ${result.ok ? "text-ink-secondary" : "text-[var(--status-critical)]"}`}>
          {result.message}
        </p>
      )}
    </form>
  );
}
