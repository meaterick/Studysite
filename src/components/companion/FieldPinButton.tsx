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

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={pinned}
        className={`shrink-0 rounded-full px-2.5 py-1 text-2xs font-medium transition pointer-coarse:min-h-10 pointer-coarse:px-3.5 pointer-coarse:text-[13px] ${
          pinned
            ? "bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] text-ink hover:bg-[color-mix(in_srgb,var(--status-critical)_14%,transparent)] hover:text-[var(--status-critical)]"
            : "bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] text-ink-secondary hover:bg-[var(--surface-card-2)] hover:text-ink"
        }`}
      >
        {pinned ? "허브 고정됨 ✓" : "+ 허브 담기"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={pinned}
      className={`btn btn-sm ${pinned ? "btn-secondary" : "btn-ghost"}`}
    >
      {pinned ? "내 허브에 담김 ✓" : "+ 내 허브에 담기"}
    </button>
  );
}
