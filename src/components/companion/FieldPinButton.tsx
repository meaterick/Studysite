"use client";

import { useState, useTransition } from "react";
import { toggleFieldPinAction } from "@/lib/companion/actions";

export default function FieldPinButton({
  fieldSlug,
  initialPinned,
  compact = false,
  pixel = false,
}: {
  fieldSlug: string;
  initialPinned: boolean;
  compact?: boolean;
  /** 콩룡 마을 퀘스트 게시판의 도트 버튼 모양 */
  pixel?: boolean;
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

  if (pixel) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={pinned}
        className={`px-btn px-btn-sm ${pinned ? "px-btn-mint" : ""}`}
      >
        {pinned ? "허브 고정됨 ✓" : "+ 허브 담기"}
      </button>
    );
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={pinned}
        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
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
