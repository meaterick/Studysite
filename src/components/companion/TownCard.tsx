"use client";

import { useRef, useState } from "react";
import Icon from "@/components/Icon";
import Link from "@/components/Link";
import { heroRow } from "@/lib/companion/town";
import KongPet, { type KongHome } from "./KongPet";
import { EnergyIcon } from "./PixelIcons";
import VillagerSprite from "./VillagerSprite";

/**
 * 홈의 콩 마을 카드: 콩이와 남은 기운을 한 줄로 보이고, 누르면 마을(/town)로 간다.
 * 한가할 때는 콩이가 이 카드에서 나와 분야 카드 위로 놀러 다닌다(KongPet).
 */
export default function TownCard({
  heroName,
  villageName,
  tierName,
  era,
  energy,
  gained,
  sleepy,
}: {
  heroName: string;
  villageName: string;
  tierName: string;
  era: number;
  energy: number;
  /** 지난번 마을에 간 뒤 문제를 맞혀 새로 생긴 기운 */
  gained: number;
  sleepy: boolean;
}) {
  const [away, setAway] = useState(false);
  const home = useRef<KongHome | null>({
    heroFree: () => !sleepy,
    heroDuck: async () => setAway(true),
    heroPop: () => setAway(false),
  });
  return (
    <div data-kong-perch="home" className="glass-card glass-card-interactive relative">
      <KongPet api={home} heroName={heroName} era={era} />
      <Link href="/town" className="flex min-h-[4.5rem] items-center gap-3.5 px-4 py-3 sm:px-5">
        <span className="town-card-stage" aria-hidden="true">
          <span className="block transition-opacity duration-200" style={{ opacity: away ? 0 : 1 }}>
            <VillagerSprite mood={sleepy ? "sleep" : gained > 0 ? "cheer" : "idle"} row={heroRow(era)} scale={3} />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="max-w-full shrink-0 truncate text-[15px] font-bold tracking-[-0.02em] text-ink">{villageName}</span>
            <span className="min-w-0 truncate text-xs text-ink-muted">{tierName}</span>
          </span>
          <span className="mt-0.5 block text-[13px] leading-snug text-ink-secondary">
            {gained > 0
              ? `기운이 ${gained} 늘었어요. 마을에서 써 보세요.`
              : energy > 0
                ? "기운으로 마을을 지어 보세요."
                : "문제를 맞히면 기운이 생겨요."}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm">
          <EnergyIcon size={15} />
          <span className="sr-only">기운</span>
          <span className="font-mono font-bold tabular-nums text-ink">{energy}</span>
          <Icon name="chevronRight" size={16} className="ml-1 text-ink-muted" />
        </span>
      </Link>
    </div>
  );
}
