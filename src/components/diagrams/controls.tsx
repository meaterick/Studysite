import type { ReactNode } from "react";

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
    <label className="flex min-w-0 flex-1 basis-[220px] flex-col gap-1.5 text-xs">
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
        style={{ accentColor: color }}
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
              className="rounded-md border px-2.5 py-1 font-mono text-[11.5px] font-semibold transition"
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
  return <div className="flex flex-wrap items-end gap-4">{children}</div>;
}

/** 조작 도구와 표·수치를 담는 실험 상자(SVG 그림이 없는 실험에 쓴다). */
export function ExperimentPanel({ title, controls, children }: { title: string; controls: ReactNode; children: ReactNode }) {
  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <figcaption className="border-b border-[var(--border-hairline)] px-4 py-2.5 text-sm font-semibold text-ink">{title}</figcaption>
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">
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
