import { REWARD_SNACK, SNACK_SPRITE, type RewardSourceKind } from "@/lib/companion/rules";

/** 보상 종류별 간식 도트 아이콘(16×16, public/sprites/snacks.png). 이름은 옆 글자로 읽히므로 장식으로 숨긴다. */
export function SnackIcon({ kind, scale = 1, className = "" }: { kind: RewardSourceKind; scale?: 1 | 2 | 3; className?: string }) {
  const size = SNACK_SPRITE.size * scale;
  return (
    <span
      aria-hidden="true"
      className={`pixelated inline-block shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${SNACK_SPRITE.url})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${SNACK_SPRITE.count * size}px ${size}px`,
        backgroundPosition: `${-REWARD_SNACK[kind].icon * size}px 0px`,
      }}
    />
  );
}

const HEART_ROWS = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];

/** 쓰다듬을 때 피어오르는 도트 하트 */
export function PixelHeart({ size = 14, color = "#ff6f91", className = "" }: { size?: number; color?: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 7 6"
      width={size}
      height={(size * 6) / 7}
      shapeRendering="crispEdges"
      className={className}
    >
      {HEART_ROWS.flatMap((row, y) =>
        Array.from(row).map((ch, x) => (ch === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} /> : null))
      )}
      <rect x={1} y={1} width={1} height={1} fill="#ffffff" opacity={0.85} />
    </svg>
  );
}
