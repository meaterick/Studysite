"use client";

import { openSearch } from "@/lib/searchDialog";

/** 넓은 화면 머리글의 검색 단추. 창은 components/SearchDialog.tsx에 하나만 있다. */
export default function SearchButton() {
  return (
    <button
      type="button"
      onClick={openSearch}
      aria-label="전체 검색 열기 (Ctrl+K)"
      className="inline-flex items-center gap-2.5 rounded-full bg-[var(--surface-card)] py-1.5 pl-3.5 pr-2 text-xs text-ink-secondary ring-1 ring-[var(--border-hairline)] transition pointer-coarse:min-h-11 pointer-coarse:px-4 pointer-coarse:text-sm hover:bg-[var(--surface-card-2)] hover:text-ink hover:ring-[var(--border-strong)]"
    >
      <span>검색</span>
      <kbd className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2 py-0.5 font-mono text-[10px] text-ink-muted pointer-coarse:hidden">Ctrl K</kbd>
    </button>
  );
}
