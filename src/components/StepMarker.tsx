import Icon from "./Icon";

/**
 * 단계 목록 왼쪽의 작은 원. 완료는 초록 체크, 남은 단계는 얇은 테두리 번호.
 */
export default function StepMarker({ state, label, size = 28 }: { state: "done" | "todo"; label?: string | number; size?: number }) {
  const box = "grid shrink-0 place-items-center rounded-full text-xs tabular-nums";
  const dim = { width: size, height: size };
  if (state === "done")
    return (
      <span aria-hidden="true" style={dim} className={`${box} bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]`}>
        <Icon name="check" size={size * 0.5} strokeWidth={2} />
      </span>
    );
  return (
    <span aria-hidden="true" style={dim} className={`${box} border border-[var(--border-strong)] font-medium text-ink-muted`}>
      {label}
    </span>
  );
}
