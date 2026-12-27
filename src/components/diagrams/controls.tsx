import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { cardBg, colors } from "./DiagramFrame";

/** 손가락으로 쓰는 기기에서 실험의 단추 크기 */
export const TOUCH = "pointer-coarse:min-h-10 pointer-coarse:rounded-lg pointer-coarse:px-3.5 pointer-coarse:text-sm";

/** 그림 안에서 눌러 고르는 부분(g)에 붙이는 속성. 마우스와 손가락, 키보드의 Enter와 스페이스로 누른다. */
export function pressable(label: string, onPress: () => void, pressed?: boolean) {
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    "aria-pressed": pressed,
    className: "cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--series-blue)] [&:focus-visible>rect]:[stroke-width:3]",
    onClick: onPress,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      onPress();
    },
  };
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
  color = "var(--series-blue)",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  color?: string;
}) {
  return (
    <label className="flex min-w-0 flex-1 basis-[220px] flex-col gap-1.5 text-xs pointer-coarse:gap-0.5">
      <span className="flex items-center justify-between font-semibold text-ink">
        <span>{label}</span>
        <span className="font-mono" style={{ color }}>
          {format ? format(value) : value}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format?.(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--series-blue)]"
        style={{ accentColor: color, color, "--fill": `${((value - min) / (max - min || 1)) * 100}%` } as CSSProperties}
      />
    </label>
  );
}

export function PresetButtons<T extends string | number>({
  label,
  options,
  value,
  onChange,
  formatLabel,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  formatLabel?: (v: T) => string;
}) {
  return (
    <div className="flex min-w-0 flex-1 basis-[220px] flex-col gap-1.5 text-xs">
      <span className="font-semibold text-ink">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = opt === value;
          return (
            <button
              key={String(opt)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt)}
              className="rounded-md border px-2.5 py-1 font-mono text-[11.5px] font-semibold transition pointer-coarse:min-h-10 pointer-coarse:min-w-11 pointer-coarse:rounded-lg pointer-coarse:px-3.5 pointer-coarse:text-sm"
              style={
                active
                  ? { background: "var(--series-blue)", borderColor: "var(--series-blue)", color: "#fff" }
                  : { background: "var(--surface-card)", borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }
              }
            >
              {formatLabel ? formatLabel(opt) : String(opt)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ControlRow({ children }: { children: ReactNode }) {
  return <div className="control-row flex flex-wrap items-end gap-4 max-sm:grid max-sm:grid-cols-1 max-sm:gap-3.5 max-sm:[&>button]:justify-self-start">{children}</div>;
}

/** 조작 도구와 표·수치를 담는 실험 상자(SVG 그림이 없는 실험에 쓴다). */
export function ExperimentPanel({ title, controls, children }: { title: string; controls: ReactNode; children: ReactNode }) {
  return (
    <figure className="experiment not-prose bleed my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <figcaption className="border-b border-[var(--border-hairline)] px-4 py-2.5 text-sm font-semibold text-ink">{title}</figcaption>
      <div className="experiment-controls border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">
        <ControlRow>{controls}</ControlRow>
      </div>
      <div className="space-y-4 px-4 py-4">{children}</div>
    </figure>
  );
}

/** 실험의 측정값 목록. 값이 바뀌면 화면 낭독기가 읽는다. */
export function Measurements({ values }: { values: [label: string, value: string][] }) {
  return (
    <dl aria-live="polite" className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
      {values.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="mt-0.5 font-mono font-semibold tabular-nums text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 실험의 표에서 머리칸과 줄. 본문에서 물려받는 overflow-wrap: anywhere를 되돌려, 좁은 화면에서 낱말 가운데가 끊기지 않게 한다. */
export const thClass = "px-1 py-1.5 font-sans font-medium text-ink-muted [overflow-wrap:normal] sm:px-2";
export const rowClass = "border-b border-[var(--border-hairline)] last:border-0";

/** 한 걸음씩 진행하는 실험의 단추 */
export function StepButtons({ onNext, onReset, done }: { onNext: () => void; onReset: () => void; done: boolean }) {
  return (
    <div className="step-buttons flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={onNext}
        disabled={done}
        className={`rounded-md border border-[var(--border-hairline)] bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[var(--border-strong)] disabled:opacity-45 ${TOUCH}`}
      >
        다음 단계
      </button>
      <button type="button" onClick={onReset} className={`rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted underline-offset-2 hover:underline ${TOUCH}`}>
        처음부터
      </button>
    </div>
  );
}

/** 실험의 작은 단추. plain은 테두리 없이 글자만 보인다. */
export function SmallButton({ children, onClick, plain = false, disabled = false }: { children: ReactNode; onClick: () => void; plain?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 ${TOUCH} ${
        plain ? "text-ink-muted underline-offset-2 hover:underline" : "border border-[var(--border-hairline)] bg-card text-ink transition hover:border-[var(--border-strong)]"
      }`}
    >
      {children}
    </button>
  );
}

/** 여러 부분을 이어 그린 가로 막대. 부분에 이름이 있으면 아래에 색의 뜻을 적는다. */
export function Bars({ rows, max }: { rows: { label: string; text: string; parts: { value: number; color: string; name?: string }[] }[]; max: number }) {
  const legend = new Map(rows.flatMap((r) => r.parts.flatMap((p) => (p.name ? [[p.name, p.color] as const] : []))));
  return (
    <div className="space-y-2.5">
      {rows.map((row) => (
        <div key={row.label} className="text-xs">
          <div className="mb-1 flex justify-between gap-3">
            <span className="font-medium text-ink-secondary">{row.label}</span>
            <span className="font-mono font-semibold tabular-nums text-ink">{row.text}</span>
          </div>
          <div className="flex h-5 overflow-hidden rounded bg-[var(--surface-card-2)]" aria-hidden="true">
            {row.parts.map((p, i) => <div key={i} style={{ width: `${Math.min(100, (p.value / max) * 100)}%`, background: p.color }} />)}
          </div>
        </div>
      ))}
      {legend.size > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
          {[...legend].map(([name, color]) => (
            <span key={name} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: color }} aria-hidden="true" />{name}</span>
          ))}
        </p>
      )}
    </div>
  );
}

/** 지금 실행한 줄을 표시하는 코드 */
export function CodeLines({ lines, active, label }: { lines: string[]; active: number | null; label: string }) {
  return (
    <ol aria-label={label} className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card-2)] py-2 font-mono text-xs leading-6 text-ink">
      {lines.map((line, i) => (
        <li key={i} aria-current={i === active ? "step" : undefined} className="min-w-max whitespace-pre border-l-[3px] px-3" style={i === active ? { borderColor: colors.orange, background: cardBg } : { borderColor: "transparent" }}>
          {line || " "}
        </li>
      ))}
    </ol>
  );
}
