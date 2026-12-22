import { RESOURCE_INFO, RESOURCE_SPRITE, type Resource } from "@/lib/companion/rules";
import { SKY_Y, TOWN_SPRITES, itemParts, type TownItemDef } from "@/lib/companion/town";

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

/** 재료 한 가지(나무·돌·열매) 그림. 이름은 옆 글자로 읽히므로 장식으로 숨긴다. */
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

const BOLT_ROWS = [".....ooo", "....oyyo", "...oyho.", "..oyho..", ".oyyyooo", "oyyyyyyo", "ooooyyo.", "...oyyo.", "..oyyo..", "..oyo...", "..oo...."];
const BOLT_COLORS: Record<string, string> = { o: "#2b2141", y: "#ffc93d", h: "#fff3b0" };

/** 기운(문제를 맞히면 생기고, 숲에서 한 번 모을 때 하나씩 든다): 도트 번개. 이름은 옆 글자로 읽히므로 장식으로 숨긴다. */
export function EnergyIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 8 11" width={(size * 8) / 11} height={size} shapeRendering="crispEdges" className={`shrink-0 ${className}`}>
      {BOLT_ROWS.flatMap((row, y) =>
        Array.from(row).map((ch, x) => (BOLT_COLORS[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={BOLT_COLORS[ch]} /> : null))
      )}
    </svg>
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

/**
 * 짓기 목록의 작은 그림: 지은 것의 몸통과 덧그림(발사대 위 로켓·풍차 날개)을 box 안에 들어가게 키워 그린다.
 * 들어가면 2배·1배 같은 정수 배로, 큰 것(성·탑)은 줄여서 그린다. 나무·풀은 여름 모습이다. 장식이므로 숨긴다.
 */
export function ItemThumb({ def, box = 40, className = "" }: { def: TownItemDef; box?: number; className?: string }) {
  const parts = itemParts(def, 0).map((p) => ({ ...p, y: def.layer === "sky" ? p.y - SKY_Y : p.y }));
  let lo = Infinity;
  let hi = -Infinity;
  let top = 0;
  for (const p of parts) {
    const sp = TOWN_SPRITES[p.sprite];
    lo = Math.min(lo, p.x);
    hi = Math.max(hi, p.x + sp.w);
    top = Math.max(top, p.y + sp.h);
  }
  const fit = box / Math.max(hi - lo, top);
  const k = fit >= 2 ? 2 : fit >= 1 ? 1 : fit;
  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 ${className}`} style={{ width: (hi - lo) * k, height: top * k }}>
      {parts.map((p, i) => {
        const sp = TOWN_SPRITES[p.sprite];
        const frame = sp.frames === 4 ? 1 : 0;
        return (
          <span
            key={i}
            className="pixelated absolute"
            style={{
              left: (p.x - lo) * k,
              bottom: p.y * k,
              width: sp.w * k,
              height: sp.h * k,
              backgroundImage: `url(${sp.url})`,
              backgroundRepeat: "no-repeat",
              backgroundSize: `${sp.w * sp.frames * k}px ${sp.h * k}px`,
              backgroundPosition: `${-frame * sp.w * k}px 0`,
            }}
          />
        );
      })}
    </span>
  );
}
