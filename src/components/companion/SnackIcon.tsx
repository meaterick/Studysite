import { REWARD_SNACK, SNACK_SPRITE, type RewardSourceKind } from "@/lib/companion/rules";
import { COIN_SPRITE, TREAT_SPRITE, getTreat, type TreatId } from "@/lib/companion/shop";
import { UI_ICON_SPRITE, UI_ICONS, type UiIconName } from "@/lib/companion/world";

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

/** 콩알(가상 화폐) 동전 */
export function CoinIcon({ scale = 1, className = "" }: { scale?: 1 | 2 | 3; className?: string }) {
  return <SheetIcon url={COIN_SPRITE.url} size={COIN_SPRITE.size} count={1} index={0} scale={scale} className={className} />;
}

/** 상점 간식(사과·우유·도넛·푸딩·아이스크림·별사탕) */
export function TreatIcon({ id, scale = 2, className = "" }: { id: TreatId; scale?: 1 | 2 | 3; className?: string }) {
  const treat = getTreat(id);
  return (
    <SheetIcon url={TREAT_SPRITE.url} size={TREAT_SPRITE.size} count={TREAT_SPRITE.count} index={treat?.icon ?? 0} scale={scale} className={className} />
  );
}

/** 마을 버튼 아이콘(하트·책·연필·가방·붓·반짝이) */
export function UiIcon({ name, scale = 2, className = "" }: { name: UiIconName; scale?: 1 | 2 | 3; className?: string }) {
  return (
    <SheetIcon url={UI_ICON_SPRITE.url} size={UI_ICON_SPRITE.size} count={UI_ICON_SPRITE.count} index={UI_ICONS[name]} scale={scale} className={className} />
  );
}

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
