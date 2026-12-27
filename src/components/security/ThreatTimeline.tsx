import { formatTime } from "@/lib/datetime";
import type { TimelinePoint } from "@/lib/security/events";

// 최근 24시간, 1시간 단위 막대. 세 값은 크기가 크게 달라(거절 수천 대 자동 차단 몇 건) 한 축에 겹치지 않고
// 같은 가로축을 쓰는 작은 그래프 세 줄로 나눈다(줄마다 자기 축). 값은 마우스를 올리면 보이고, 표로도 볼 수 있다.

const ROWS = [
  { key: "signals", label: "위협 신호", note: "앱이 남긴 공격 신호(탐색·위조·권한 위반 등)" },
  { key: "refused", label: "차단 IP 요청 거절", note: "차단 중인 IP가 보낸 요청" },
  { key: "contained", label: "자동 차단", note: "위험 점수가 기준을 넘어 시스템이 막은 횟수" },
] as const;

const PLOT = 44;
const ROW = PLOT + 30;

function column(x: number, width: number, height: number, base: number): string {
  // 위쪽 끝만 4px 둥글게, 바닥은 각지게(기준선에서 자란다)
  const r = Math.min(4, height / 2, width / 2);
  const top = base - height;
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${base}Z`;
}

function Chart({ points, width, text, className }: { points: TimelinePoint[]; width: number; text: number; className: string }) {
  const height = ROWS.length * ROW + 18;
  const slot = width / 24;
  const bar = Math.min(14, slot - 4);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="최근 24시간 시간대별 위협 신호, 차단 IP 요청 거절, 자동 차단 횟수" className={`h-auto overflow-visible ${className}`}>
      {ROWS.map((row, r) => {
        const values = points.map((p) => p[row.key]);
        const max = Math.max(...values, 0);
        const total = values.reduce((n, v) => n + v, 0);
        const top = r * ROW + 16;
        const base = top + PLOT;
        return (
          <g key={row.key}>
            <text x={0} y={top - 4} fontSize={text} fontWeight={650} fill="var(--text-primary)">{row.label}</text>
            <text x={width} y={top - 4} fontSize={text} textAnchor="end" fill="var(--text-secondary)" style={{ fontVariantNumeric: "tabular-nums" }}>
              {`합계 ${total.toLocaleString()} · 최대 ${max.toLocaleString()}/시간`}
            </text>
            <line x1={0} x2={width} y1={base + 0.5} y2={base + 0.5} stroke="var(--border-strong)" strokeWidth={1} />
            {max > 0 && <line x1={0} x2={width} y1={top + 0.5} y2={top + 0.5} stroke="var(--border-hairline)" strokeWidth={1} />}
            {points.map((p, i) => {
              const value = p[row.key];
              const h = max > 0 && value > 0 ? Math.max(2, (value / max) * PLOT) : 0;
              const x = i * slot + (slot - bar) / 2;
              return (
                <g key={p.at}>
                  {h > 0 && <path d={column(x, bar, h, base)} fill="var(--series-blue)" />}
                  {/* 막대보다 넓은 투명 영역이 마우스 위치를 받는다 */}
                  <rect x={i * slot} y={top} width={slot} height={PLOT} fill="transparent">
                    <title>{`${formatTime(p.at)}부터 1시간 · ${row.label} ${value.toLocaleString()}건`}</title>
                  </rect>
                </g>
              );
            })}
          </g>
        );
      })}
      {points.map((p, i) => (i % 6 === 0 || i === points.length - 1) && (
        <text key={p.at} x={i * slot + slot / 2} y={height - 2} fontSize={text - 1} textAnchor="middle" fill="var(--text-muted)" style={{ fontVariantNumeric: "tabular-nums" }}>
          {i === points.length - 1 ? "지금" : formatTime(p.at).slice(0, 2) + "시"}
        </text>
      ))}
    </svg>
  );
}

export default function ThreatTimeline({ points }: { points: TimelinePoint[] }) {
  return (
    <figure className="m-0">
      {/* 넓은 그림을 휴대폰 폭으로 줄이면 글자를 읽을 수 없으므로 좁은 그림을 따로 그린다. */}
      <Chart points={points} width={720} text={11} className="block max-sm:hidden" />
      <Chart points={points} width={330} text={13} className="block sm:hidden" />
      <figcaption className="mt-2 text-2xs leading-relaxed text-ink-muted">
        한국 시각 · 줄마다 자기 눈금(최대값 기준)입니다. <span className="pointer-coarse:hidden">막대에 마우스를 올리면 그 시간의 횟수가 보입니다.</span>
        <span className="hidden pointer-coarse:inline">시간마다의 횟수는 아래 표에 있습니다.</span>
      </figcaption>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-ink-secondary pointer-coarse:py-3">표로 보기</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-[var(--border-hairline)]">
          <table className="data-table">
            <thead><tr><th>시간(한국)</th>{ROWS.map((r) => <th key={r.key}>{r.label}</th>)}</tr></thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.at}>
                  <td className="tabular-nums">{formatTime(p.at)}</td>
                  {ROWS.map((r) => <td key={r.key} className="tabular-nums">{p[r.key].toLocaleString()}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
