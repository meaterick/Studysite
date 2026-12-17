import { RESOURCE_INFO, RESOURCE_SPRITE, type Resource } from "@/lib/companion/rules";

/** 한 줄로 늘어놓은 도트 아이콘 띠에서 index번째 칸을 정수 배로 키워 그린다. 장식이므로 숨긴다. */
function SheetIcon({
  url,
  size,
  count,
  index,
  scale,
  className = "",
}: {
  url: string;
  size: number;
  count: number;
  index: number;
  scale: number;
  className?: string;
}) {
  const px = size * scale;
  return (
    <span
      aria-hidden="true"
      className={`pixelated inline-block shrink-0 ${className}`}
      style={{
        width: `${px}px`,
        height: `${px}px`,
        backgroundImage: `url(${url})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${count * px}px ${px}px`,
        backgroundPosition: `${-index * px}px 0px`,
      }}
    />
  );
}

/** 숲에서 모아 오는 자원(나무·돌·식량). 이름은 옆 글자로 읽히므로 장식으로 숨긴다. */
export function ResourceIcon({ res, scale = 1, className = "" }: { res: Resource; scale?: 1 | 2 | 3; className?: string }) {
  return (
    <SheetIcon
      url={RESOURCE_SPRITE.url}
      size={RESOURCE_SPRITE.size}
      count={RESOURCE_SPRITE.count}
      index={RESOURCE_INFO[res].icon}
      scale={scale}
      className={className}
    />
  );
}

const HEART_ROWS = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];

/** 콩이를 쓰다듬을 때 피어오르는 도트 하트 */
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
