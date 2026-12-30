import type { Resource } from "@/lib/companion/rules";

// 마을에서 쓰는 작은 그림: 기운(번개), 재료 셋(통나무·돌·열매), 짓기 목록의 모형 사진.
// 이름은 옆 글자로 읽히므로 모두 장식으로 숨긴다.

const ART: Record<Resource, React.ReactNode> = {
  wood: (
    <>
      <path d="M9 7.500 10.600 4l2.600.900-.900 3.300z" fill="#8a5230" />
      <rect x="1.500" y="7" width="18" height="11" rx="5.500" fill="#9a5f36" />
      <path d="M6.500 7.600h9.500a3 3 0 0 1 0 2.600H4.600a4.900 4.900 0 0 1 1.900-2.600z" fill="#bd7d4a" />
      <circle cx="17" cy="12.500" r="5.500" fill="#f3cf98" />
      <circle cx="17" cy="12.500" r="3" fill="none" stroke="#c98f54" strokeWidth="1.300" />
      <circle cx="17" cy="12.500" r=".900" fill="#c98f54" />
    </>
  ),
  stone: (
    <>
      <path d="M2.500 17 5 9.500 11 4.500l7 2L21.500 13l-2.300 6H5z" fill="#94a2b5" />
      <path d="M5 9.500 11 4.500l2.300 6L8 14z" fill="#d3dbe6" />
      <path d="M13.300 10.500 18 6.500l3.500 6.500-2.300 6-5.200-1.500z" fill="#6f7e94" />
    </>
  ),
  food: (
    <>
      <path d="M12 8.500c.300-3 2.300-5 6-5.300-.300 3.200-2.500 5-6 5.300z" fill="#56b05c" />
      <path d="M12 8.500c-.600-2.400-2.200-3.900-5-4 .200 2.600 2 4 5 4z" fill="#3f9549" />
      <circle cx="7.300" cy="13.300" r="5" fill="#dc3f57" />
      <circle cx="16.700" cy="13.300" r="5" fill="#c62d48" />
      <circle cx="12" cy="17" r="5" fill="#ee5a6e" />
      <circle cx="10.400" cy="15.300" r="1.300" fill="#fff" opacity=".800" />
    </>
  ),
};

/** 재료 한 가지(나무·돌·열매) */
export function ResourceIcon({ res, size = 16, className = "" }: { res: Resource; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} className={`shrink-0 ${className}`}>
      {ART[res]}
    </svg>
  );
}

/** 기운: 문제를 맞히면 생기고, 숲에서 한 번 모을 때 하나씩 든다 */
export function EnergyIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 20" width={(size * 16) / 20} height={size} className={`shrink-0 ${className}`}>
      <path d="M9.700 1.200 2.300 11.300h4.500L5.700 18.800l8-10.700H9z" fill="#ffc53d" stroke="#b97a06" strokeWidth="1.300" strokeLinejoin="round" />
    </svg>
  );
}

/** 지은 것 하나의 작은 사진. 마을과 같은 모형을 미리 찍어 두었다(scripts/town/render.mjs) */
export function ItemThumb({ kind, size = 48, className = "" }: { kind: string; size?: number; className?: string }) {
  return (
    // 이미 알맞은 크기로 찍어 둔 작은 그림이라 이미지 최적화를 거치지 않는다
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/sprites/items/${kind}.webp`} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} className={`shrink-0 select-none ${className}`} />
  );
}
