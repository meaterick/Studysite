import { colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import type { Bit } from "./logicSimulations";

export interface WaveRow {
  id: string;
  label: string;
  /** 시간 간격마다의 값. null은 정해지지 않은 값이다. 글자이면 여러 비트로 이루어진 값으로 그린다. */
  values: readonly (Bit | null | string)[];
  color?: string;
  /** 있으면 간격을 눌러 값을 바꿀 수 있다. */
  onToggle?: (slot: number) => void;
}

/** 시간에 따라 바뀌는 신호를 위아래로 맞추어 그린 그림. 값이 1이면 위, 0이면 아래에 선을 그린다. */
export function Waveforms({
  rows,
  label,
  slot = 24,
  left = 58,
  rowHeight = 36,
  guides = [],
  ticks = [],
  bands = [],
  minWidth,
}: {
  rows: readonly WaveRow[];
  label: string;
  /** 시간 간격 하나의 폭 */
  slot?: number;
  left?: number;
  rowHeight?: number;
  /** 세로 점선을 그을 간격의 번호(그 간격이 시작하는 시각) */
  guides?: readonly number[];
  ticks?: readonly { at: number; text: string }[];
  bands?: readonly { row: string; from: number; to: number; color: string }[];
  minWidth?: number;
}) {
  const count = rows[0].values.length;
  const width = left + count * slot + 8;
  const top = ticks.length ? 20 : 6;
  const height = top + rows.length * rowHeight + 6;
  const x = (i: number) => left + i * slot;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} className="mx-auto block w-full" style={{ minWidth: minWidth ?? Math.min(300, width * 0.8), maxWidth: width * 1.4 }}>
        {ticks.map((t) => <text key={t.at} x={x(t.at)} y={12} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{t.text}</text>)}
        {bands.map((b, i) => {
          const r = rows.findIndex((row) => row.id === b.row);
          return r < 0 ? null : <rect key={i} x={x(b.from)} y={top + r * rowHeight + 2} width={(b.to - b.from) * slot} height={rowHeight - 4} fill={b.color} opacity={0.22} />;
        })}
        {guides.map((g) => <line key={g} x1={x(g)} x2={x(g)} y1={top - 2} y2={height - 4} stroke={inkMuted} strokeWidth={1} strokeDasharray="3 3" opacity={0.7} />)}
        {rows.map((row, r) => {
          const high = top + r * rowHeight + 8;
          const low = top + (r + 1) * rowHeight - 7;
          const color = row.color ?? ink;
          const text = row.values.some((v) => typeof v === "string");
          return (
            <g key={row.id}>
              <text x={left - 8} y={(high + low) / 2 + 4} textAnchor="end" fontSize="12" fontWeight="700" fontFamily={mono} fill={color}>{row.label}</text>
              <line x1={left} x2={x(count)} y1={low + 5} y2={low + 5} stroke={gridline} strokeWidth={0.8} />
              {text ? <BusLine values={row.values} x={x} high={high} low={low} color={color} /> : <BitLine values={row.values as (Bit | null)[]} x={x} high={high} low={low} color={color} />}
              {row.onToggle &&
                row.values.map((v, i) => (
                  <rect
                    key={i}
                    x={x(i)}
                    y={high - 5}
                    width={slot}
                    height={low - high + 10}
                    fill="transparent"
                    role="button"
                    tabIndex={0}
                    aria-label={`${row.label} ${i + 1}번째 구간, 현재 ${v}`}
                    className="cursor-pointer outline-none hover:fill-[color-mix(in_srgb,var(--series-orange)_14%,transparent)] focus-visible:stroke-[var(--series-blue)]"
                    strokeWidth={2}
                    onClick={() => row.onToggle!(i)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      row.onToggle!(i);
                    }}
                  />
                ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function BitLine({ values, x, high, low, color }: { values: readonly (Bit | null)[]; x: (i: number) => number; high: number; low: number; color: string }) {
  const parts: string[] = [];
  const y = (v: Bit) => (v ? high : low);
  values.forEach((v, i) => {
    if (v === null) return;
    const before = i > 0 ? values[i - 1] : null;
    parts.push(before === null ? `M${x(i)},${y(v)}` : before === v ? "" : `V${y(v)}`, `H${x(i + 1)}`);
  });
  return (
    <>
      {values.map((v, i) =>
        v === null ? (
          <g key={i}>
            <rect x={x(i)} y={high} width={x(i + 1) - x(i)} height={low - high} fill={gridline} />
            <text x={(x(i) + x(i + 1)) / 2} y={(high + low) / 2 + 4} textAnchor="middle" fontSize="11" fill={inkMuted}>?</text>
          </g>
        ) : null,
      )}
      <path d={parts.join(" ")} fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
    </>
  );
}

/** 여러 비트의 값. 값이 같은 구간을 하나로 이어 육각형 안에 적는다. */
function BusLine({ values, x, high, low, color }: { values: readonly (Bit | null | string)[]; x: (i: number) => number; high: number; low: number; color: string }) {
  const runs: { from: number; to: number; text: string }[] = [];
  values.forEach((v, i) => {
    const last = runs.at(-1);
    if (last && last.text === String(v ?? "")) last.to = i + 1;
    else runs.push({ from: i, to: i + 1, text: String(v ?? "") });
  });
  const mid = (high + low) / 2;
  return runs.map(({ from, to, text }) => {
    const x1 = x(from) + 1;
    const x2 = x(to) - 1;
    return (
      <g key={from}>
        <path d={`M${x1},${mid} L${x1 + 4},${high} H${x2 - 4} L${x2},${mid} L${x2 - 4},${low} H${x1 + 4} Z`} fill="none" stroke={color} strokeWidth={1.6} />
        <text x={(x1 + x2) / 2} y={mid + 4} textAnchor="middle" fontSize="11" fontWeight="600" fontFamily={mono} fill={inkSecondary}>{text}</text>
      </g>
    );
  });
}

export const WAVE_COLORS = { input: colors.blue, clock: inkSecondary, output: colors.orange, inner: ink } as const;
