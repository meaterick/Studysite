"use client";

import { useState, useTransition } from "react";
import { toggleFieldPinAction } from "@/lib/companion/actions";

export default function FieldPinButton({
  fieldSlug,
  initialPinned,
  compact = false,
}: {
  fieldSlug: string;
  initialPinned: boolean;
  compact?: boolean;
}) {
  const [pinned, setPinned] = useState(initialPinned);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !pinned;
    setPinned(next);
    startTransition(async () => {
      const res = await toggleFieldPinAction(fieldSlug, next);
      if (!res.ok) setPinned(!next);
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={pinned}
      className={
        compact
          ? `rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              pinned
                ? "border-[var(--border-strong)] bg-[var(--surface-card-2)] text-ink hover:text-[var(--status-critical)]"
                : "border-[var(--border-hairline)] text-ink-secondary hover:border-[var(--border-strong)] hover:text-ink"
            }`
          : `btn btn-sm ${pinned ? "btn-secondary" : "btn-ghost"}`
      }
    >
      {pinned ? (compact ? "허브 고정됨 ✓" : "내 허브에 담김 ✓") : "+ 내 허브에 담기"}
    </button>
  );
}
