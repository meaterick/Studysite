import { useId } from "react";

// 마을 화면의 뒷배경: 도트로 그린 해·달·구름·별과 언덕·먼 숲. 색은 계절과 밤에 따라 globals.css의 .town-scene이 정한다.
// 마을의 그림과 같은 3px 도트를 쓰고, 뒤에 있어 보이도록 색을 흐리게 하고 움직이지 않는다.

const DOT = 3;
const TILE = 160;

/** 2칸씩 끊은 언덕의 윗선 */
function hillPath(height: number, base: number, waves: readonly (readonly [number, number])[]): string {
  let d = `M0 ${height}`;
  for (let x = 0; x < TILE; x += 2) {
    const y = Math.round(height - base - waves.reduce((sum, [times, amp]) => sum + Math.sin((x / TILE) * Math.PI * 2 * times + times) * amp, 0));
    d += `V${y}H${x + 2}`;
  }
  return `${d}V${height}Z`;
}

/** 먼 숲: 키가 조금씩 다른 뾰족한 나무가 이어진 윗선 */
function forestPath(height: number): string {
  let d = `M0 ${height}`;
  let x = 0;
  for (let i = 0; x < TILE; i++) {
    const tall = 9 + ((i * 7) % 5) * 2;
    for (const [w, up] of [[1, 0.35], [1, 0.6], [1, 0.8], [2, 1], [1, 0.8], [1, 0.6], [1, 0.35]] as const) {
      if (x >= TILE) break;
      const to = Math.min(TILE, x + w);
      d += `V${height - 4 - Math.round(tall * up)}H${to}`;
      x = to;
    }
  }
  return `${d}V${height}Z`;
}

const HILL_H = 44;
const FOREST_H = 26;
const HILLS = hillPath(HILL_H, 22, [[1, 9], [2, 6], [5, 2]]);
const FOREST = forestPath(FOREST_H);

function Range({ height, d, className }: { height: number; d: string; className: string }) {
  const id = useId();
  return (
    <svg className={className} width="100%" height={height * DOT} shapeRendering="crispEdges">
      <defs>
        <pattern id={id} width={TILE} height={height} patternUnits="userSpaceOnUse" patternTransform={`scale(${DOT})`}>
          <path d={d} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const STARS = [
  [6, 30], [15, 12], [23, 44], [31, 22], [40, 8], [47, 36], [55, 18], [62, 48], [70, 10], [78, 30], [86, 46], [94, 20],
] as const;

export default function TownBackdrop({ night }: { night: boolean }) {
  return (
    <div className="town-backdrop" aria-hidden="true">
      {night ? (
        <>
          {STARS.map(([x, y], i) => (
            <i key={x} className="town-star" style={{ left: `${x}%`, top: `${y}%`, opacity: i % 3 ? 0.55 : 0.95 }} />
          ))}
          <svg className="town-moon" width={14 * DOT} height={14 * DOT} viewBox="0 0 14 14" shapeRendering="crispEdges">
            <path fill="#fdf3c9" d="M5 0h4v1h2v1h-3v1H7v2H6v4h1v2h1v1h3v1H9v1H5v-1H3v-1H2v-1H1V9H0V5h1V3h1V2h1V1h2z" />
          </svg>
        </>
      ) : (
        <>
          <svg className="town-cloud" style={{ left: "10%", top: "30%" }} width={26 * DOT} height={9 * DOT} viewBox="0 0 26 9" shapeRendering="crispEdges">
            <path fill="#fff" d="M8 0h7v1h2v2h5v1h2v2h2v3H0V6h2V4h4V1h2z" />
          </svg>
          <svg className="town-cloud" style={{ right: "7%", top: "42%" }} width={18 * DOT} height={6 * DOT} viewBox="0 0 18 6" shapeRendering="crispEdges">
            <path fill="#fff" d="M6 0h5v1h2v1h3v2h2v2H0V4h2V2h4z" />
          </svg>
        </>
      )}
      <Range className="town-hills" height={HILL_H} d={HILLS} />
      <Range className="town-forest" height={FOREST_H} d={FOREST} />
      <div className="town-ground" />
    </div>
  );
}
