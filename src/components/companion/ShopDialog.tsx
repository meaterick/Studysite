"use client";

import { useEffect, useRef } from "react";
import Icon from "@/components/Icon";
import { CoinIcon, TreatIcon } from "./SnackIcon";
import { REWARD_KINDS, REWARD_LABEL, josa } from "@/lib/companion/rules";
import {
  COIN_NAME,
  COIN_REWARD,
  DECORATIONS,
  THEMES,
  TREATS,
  formatCoins,
  type DecorationId,
  type InventoryState,
  type ShopItemId,
  type ThemeId,
  type WalletState,
} from "@/lib/companion/shop";
import { SEASON_HILLS, type Season } from "@/lib/companion/world";
import { ROAD_SPRITES, TOWN_SPRITES, type TownSprite, type TownSpriteId } from "@/lib/companion/town";

export type ShopTab = "treat" | "decoration" | "theme";

const TABS: { id: ShopTab; label: string }[] = [
  { id: "treat", label: "간식" },
  { id: "decoration", label: "마을 꾸미기" },
  { id: "theme", label: "마을 풍경" },
];

/** 꾸미기 소품마다 마을에 놓이는 그림 */
const DECORATION_SPRITES: Record<DecorationId, TownSpriteId> = {
  flowers: "deco-flowers",
  mushrooms: "deco-mushroom",
  fence: "deco-fence",
  bench: "deco-bench",
  lamp: "deco-lamp",
  pond: "deco-pond",
  swing: "deco-swing",
  telescope: "deco-telescope",
  balloon: "deco-balloon",
};

/** 풍경 미리보기의 계절: 사계절 들판은 여름 모습으로 보여 준다 */
const THEME_SEASON: Record<ThemeId, Season> = { meadow: "summer", sakura: "spring", snow: "winter" };

const THUMB = { w: 88, h: 64 };

/** 그림(첫 칸)을 상자(88×64)에 들어가는 가장 큰 정수 배율(1~3)로 키운다. */
function SpriteThumb({ sprite }: { sprite: TownSprite }) {
  const k = Math.max(1, Math.min(3, Math.floor(THUMB.w / sprite.w), Math.floor(THUMB.h / sprite.h)));
  return (
    <span aria-hidden="true" className="shop-thumb" style={{ width: THUMB.w, height: THUMB.h }}>
      <span
        className="pixelated block"
        style={{
          width: sprite.w * k,
          height: sprite.h * k,
          backgroundImage: `url(${sprite.url})`,
          backgroundSize: `${sprite.w * sprite.frames * k}px ${sprite.h * k}px`,
          backgroundPosition: "0 0",
        }}
      />
    </span>
  );
}

/** 풍경 미리보기: 하늘·언덕·길·나무를 1배로 */
function ThemeThumb({ theme }: { theme: ThemeId }) {
  const season = THEME_SEASON[theme];
  const hills = SEASON_HILLS[season];
  const road = ROAD_SPRITES[season];
  const tree = TOWN_SPRITES["tree-round"];
  const frame = ["spring", "summer", "autumn", "winter"].indexOf(season);
  return (
    <span aria-hidden="true" className="shop-thumb shop-thumb-sky relative overflow-hidden" style={{ width: THUMB.w, height: THUMB.h }}>
      <span
        className="pixelated absolute inset-x-0"
        style={{ bottom: 10, height: hills.near.h, backgroundImage: `url(${hills.near.url})`, backgroundRepeat: "repeat-x", backgroundPosition: "center bottom" }}
      />
      <span className="pixelated absolute inset-x-0 bottom-0" style={{ height: road.h, backgroundImage: `url(${road.url})`, backgroundRepeat: "repeat-x" }} />
      <span
        className="pixelated absolute"
        style={{
          left: 18,
          bottom: 10,
          width: tree.w,
          height: tree.h,
          backgroundImage: `url(${tree.url})`,
          backgroundSize: `${tree.w * tree.frames}px ${tree.h}px`,
          backgroundPosition: `${-frame * tree.w}px 0`,
        }}
      />
    </span>
  );
}

function BuyButton({ name, price, balance, busy, onBuy, label }: { name: string; price: number; balance: number; busy: boolean; onBuy: () => void; label?: string }) {
  const lack = balance < price ? price - balance : 0;
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy || lack > 0}
        onClick={onBuy}
        className="btn btn-primary btn-sm tabular-nums"
        aria-label={`${label ?? name} 사기, ${formatCoins(price)} ${COIN_NAME}`}
      >
        <CoinIcon /> {formatCoins(price)}
      </button>
      {lack > 0 && <span className="text-[11px] text-[var(--status-bad)]">{formatCoins(lack)}개 부족</span>}
    </span>
  );
}

/**
 * 콩알 상점. 간식은 사서 먹이고, 꾸미기 소품은 한 번 사면 콩룡 마을에 놓거나 치울 수 있고, 풍경은 마을의 계절을 바꾼다.
 * 실제 구매는 부모(PixelStage)가 서버 액션으로 처리하고, 여기서는 고르고 누르는 화면만 맡는다.
 */
export default function ShopDialog({
  open,
  onClose,
  tab,
  onTab,
  wallet,
  inventory,
  busy,
  message,
  onBuy,
  onPlace,
  onTheme,
}: {
  open: boolean;
  onClose: () => void;
  tab: ShopTab;
  onTab: (tab: ShopTab) => void;
  wallet: WalletState;
  inventory: InventoryState;
  busy: boolean;
  message: { text: string; tone: "ok" | "bad" } | null;
  onBuy: (itemId: ShopItemId) => void;
  onPlace: (itemId: DecorationId, placed: boolean) => void;
  onTheme: (themeId: ThemeId) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const balance = wallet.balance;

  // 브라우저 기본 <dialog>(showModal)로 초점 가두기와 Esc 닫기를 얻는다.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="companion-shop-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="surface m-auto w-[calc(100%-2rem)] max-w-2xl p-0 text-ink shadow-[var(--shadow-raised)] backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div className="min-w-0">
          <h2 id="companion-shop-title" className="text-lg font-semibold text-ink">
            {COIN_NAME} 상점
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">문제를 풀어 모은 {josa(COIN_NAME, "(으)로")} 간식을 사 주고 콩룡 마을을 꾸며요.</p>
        </div>
        <button type="button" onClick={onClose} className="icon-btn shrink-0" aria-label="상점 닫기">
          <Icon name="close" size={16} />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-hairline)] px-5 py-2.5">
        <p className="inline-flex items-center gap-2 text-sm text-ink-secondary">
          <CoinIcon scale={2} />
          지갑 <strong className="font-mono text-base tabular-nums text-ink">{formatCoins(balance)}</strong> {COIN_NAME}
        </p>
        <div role="tablist" aria-label="상점 칸" className="flex items-center gap-1 text-xs font-medium">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`companion-shop-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="companion-shop-panel"
              onClick={() => onTab(t.id)}
              className={`rounded-full px-3 py-1 transition ${tab === t.id ? "bg-[var(--surface-card-2)] text-ink" : "text-ink-muted hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[min(60vh,32rem)] overflow-y-auto px-5 py-3">
        <p
          role="status"
          aria-live="polite"
          className={`mb-2 min-h-5 text-xs font-medium ${message?.tone === "bad" ? "text-[var(--status-bad)]" : "text-[var(--status-good)]"}`}
        >
          {message?.text ?? ""}
        </p>

        <div id="companion-shop-panel" role="tabpanel" aria-labelledby={`companion-shop-tab-${tab}`}>
          {tab === "treat" && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {TREATS.map((t) => (
                <li key={t.id} className="shop-item">
                  <span aria-hidden="true" className="shop-thumb" style={{ width: 56, height: 56 }}>
                    <TreatIcon id={t.id} scale={3} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">
                      {t.name} <span className="font-mono text-xs text-[var(--status-good)]">+{t.xp} XP</span>
                    </span>
                    <span className="block text-xs text-ink-muted">{t.blurb}</span>
                    <span className="mt-0.5 block text-[11px] text-ink-secondary">보유 {inventory.treats[t.id]}개</span>
                  </span>
                  <BuyButton name={t.name} price={t.price} balance={balance} busy={busy} onBuy={() => onBuy(t.id)} />
                </li>
              ))}
            </ul>
          )}

          {tab === "decoration" && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {DECORATIONS.map((d) => {
                const state = inventory.decorations[d.id];
                return (
                  <li key={d.id} className="shop-item">
                    <SpriteThumb sprite={TOWN_SPRITES[DECORATION_SPRITES[d.id]]} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{d.name}</span>
                      <span className="block text-xs text-ink-muted">{d.blurb}</span>
                      {state.owned && (
                        <span className={`mt-0.5 block text-[11px] ${state.placed ? "text-[var(--status-good)]" : "text-ink-secondary"}`}>
                          {state.placed ? "마을에 있어요" : "보관 중이에요"}
                        </span>
                      )}
                    </span>
                    {state.owned ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPlace(d.id, !state.placed)}
                        className="btn btn-secondary btn-sm shrink-0"
                        aria-label={`${d.name} ${state.placed ? "치우기" : "마을에 놓기"}`}
                      >
                        {state.placed ? "치우기" : "놓기"}
                      </button>
                    ) : (
                      <BuyButton name={d.name} price={d.price} balance={balance} busy={busy} onBuy={() => onBuy(d.id)} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {tab === "theme" && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {THEMES.map((t) => {
                const owned = inventory.themes.includes(t.id);
                const active = inventory.theme === t.id;
                return (
                  <li key={t.id} className={`shop-item ${active ? "ring-2 ring-[var(--accent)]" : ""}`}>
                    <ThemeThumb theme={t.id} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{t.name}</span>
                      <span className="block text-xs text-ink-muted">{t.blurb}</span>
                    </span>
                    {owned ? (
                      <button
                        type="button"
                        disabled={busy || active}
                        onClick={() => onTheme(t.id)}
                        className="btn btn-secondary btn-sm shrink-0"
                        aria-label={active ? `${t.name} 풍경 사용 중` : `${josa(t.name, "(으)로")} 바꾸기`}
                      >
                        {active ? "사용 중" : "바꾸기"}
                      </button>
                    ) : (
                      <BuyButton name={t.name} label={`${t.name} 풍경`} price={t.price} balance={balance} busy={busy} onBuy={() => onBuy(t.id)} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <details className="border-t border-[var(--border-hairline)] px-5 py-3 text-xs">
        <summary className="cursor-pointer select-none font-medium text-ink-secondary marker:text-ink-muted">{COIN_NAME} 버는 법</summary>
        <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {REWARD_KINDS.map((k) => (
            <li key={k} className="flex items-center justify-between gap-2 text-ink-secondary">
              <span>{REWARD_LABEL[k]}</span>
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-ink">
                <CoinIcon /> +{COIN_REWARD[k]}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">문제를 처음 맞힐 때 한 번씩 받아요. 쉬었다 와도 {josa(COIN_NAME, "은/는")} 줄지 않아요.</p>
      </details>
    </dialog>
  );
}
