// 머리글 링크 모양. 지금 보고 있는 화면은 옅은 바탕과 진한 글자로만 표시한다.
export const NAV_STYLES = {
  base: "relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition pointer-coarse:min-h-11",
  active: "bg-[var(--surface-card-2)] text-ink",
  idle: "text-ink-muted hover:text-ink",
} as const;

/** 새 소식 개수 */
export const NAV_BADGE =
  "grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold max-md:text-2xs leading-none text-[var(--on-accent)]";
