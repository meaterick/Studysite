import { useId } from "react";
import { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { mapGroups, mapShape, type Implicant } from "./logicMinimize";

export const GROUP_COLORS = [colors.blue, colors.orange, colors.green, colors.violet, colors.magenta, colors.aqua, colors.red, colors.yellow];

const CELL_W = 58;
const CELL_H = 46;
const LEFT = 62;
const TOP = 56;
const EDGE = 9;

/** 카르노 맵. terms마다 다른 색의 테두리를 그린다. onToggle이 있으면 칸을 눌러 값을 바꿀 수 있다. */
export function KarnaughMap({
  n,
  names,
  ones,
  dontCares = [],
  terms = [],
  onToggle,
  label,
}: {
  n: 3 | 4;
  names: readonly string[];
  ones: readonly number[];
  dontCares?: readonly number[];
  terms?: readonly Implicant[];
  onToggle?: (row: number) => void;
  label: string;
}) {
  const clip = useId();
  const { rowBits, rows, cols } = mapShape(n);
  const width = LEFT + 4 * CELL_W + EDGE + 3;
  const height = TOP + rows.length * CELL_H + EDGE + 3;
  const text = (v: number, bits: number) => v.toString(2).padStart(bits, "0");

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 430 }}>
        <defs>
          <clipPath id={clip}>
            <rect x={LEFT - EDGE} y={TOP - EDGE} width={4 * CELL_W + EDGE * 2} height={rows.length * CELL_H + EDGE * 2} />
          </clipPath>
        </defs>
        <text x={LEFT + 2 * CELL_W} y={14} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>{names.slice(rowBits).join("")}</text>
        <text x={14} y={TOP + (rows.length * CELL_H) / 2 + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>{names.slice(0, rowBits).join("")}</text>
        {cols.map((c, j) => (
          <text key={c} x={LEFT + (j + 0.5) * CELL_W} y={TOP - 14} textAnchor="middle" fontSize="12" fontFamily={mono} fill={inkSecondary}>{text(c, 2)}</text>
        ))}
        {rows.map((r, i) => (
          <text key={r} x={LEFT - 14} y={TOP + (i + 0.5) * CELL_H + 4} textAnchor="end" fontSize="12" fontFamily={mono} fill={inkSecondary}>{text(r, rowBits)}</text>
        ))}
        {rows.flatMap((r, i) =>
          cols.map((c, j) => {
            const row = (r << 2) | c;
            const mark = ones.includes(row) ? "1" : dontCares.includes(row) ? "X" : "0";
            const x = LEFT + j * CELL_W;
            const y = TOP + i * CELL_H;
            const press = onToggle && {
              role: "button",
              tabIndex: 0,
              "aria-label": `${row}번 칸, 현재 ${mark}`,
              className: "cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--series-blue)] [&:focus-visible>rect]:[stroke-width:3]",
              onClick: () => onToggle(row),
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onToggle(row);
              },
            };
            return (
              <g key={row} {...press}>
                <rect x={x} y={y} width={CELL_W} height={CELL_H} fill={mark === "0" ? cardBg : card2Bg} stroke={gridline} strokeWidth={1.2} />
                <text x={x + CELL_W / 2} y={y + CELL_H / 2 + 6} textAnchor="middle" fontSize="16" fontWeight={mark === "0" ? 400 : 700} fontFamily={mono} fill={mark === "0" ? inkMuted : ink}>{mark}</text>
              </g>
            );
          }),
        )}
        <g clipPath={`url(#${clip})`} fill="none" pointerEvents="none">
          {terms.flatMap((term, k) =>
            mapGroups(term, n).map(({ row, col }, p) => {
              const inset = 4 + (k % 4) * 3.2;
              const x1 = LEFT + col.start * CELL_W + (col.before ? -24 : inset);
              const x2 = LEFT + (col.start + col.size) * CELL_W + (col.after ? 24 : -inset);
              const y1 = TOP + row.start * CELL_H + (row.before ? -24 : inset);
              const y2 = TOP + (row.start + row.size) * CELL_H + (row.after ? 24 : -inset);
              return <rect key={`${k}-${p}`} x={x1} y={y1} width={x2 - x1} height={y2 - y1} rx={9} stroke={GROUP_COLORS[k % GROUP_COLORS.length]} strokeWidth={2.4} />;
            }),
          )}
        </g>
        {rows.flatMap((r, i) =>
          cols.map((c, j) => {
            const row = (r << 2) | c;
            const filled = ones.includes(row) || dontCares.includes(row);
            return <text key={row} x={LEFT + j * CELL_W + 6} y={TOP + i * CELL_H + 13} fontSize="9" fontFamily={mono} fill={inkSecondary} stroke={filled ? card2Bg : cardBg} strokeWidth={3.5} paintOrder="stroke" pointerEvents="none">{row}</text>;
          }),
        )}
      </svg>
    </div>
  );
}
