"use client";

import { useState, type CSSProperties } from "react";
import PixelDialog from "./PixelDialog";
import { CoinIcon, TreatIcon } from "@/components/companion/SnackIcon";
import { REWARD_KINDS, REWARD_LABEL } from "@/lib/companion/rules";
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
import { DECORATION_SPRITES, THEME_SPRITES, type WorldSprite } from "@/lib/companion/world";

export type ShopTab = "treat" | "decoration" | "theme";

const TABS: { id: ShopTab; label: string }[] = [
  { id: "treat", label: "간식" },
  { id: "decoration", label: "꾸미기" },
  { id: "theme", label: "테마" },
];

/** 상자(96×88)에 들어가는 가장 큰 정수 배율(1~3) */
function thumbScale(s: WorldSprite): number {
  return Math.max(1, Math.min(3, Math.floor(96 / s.w), Math.floor(88 / s.h)));
}

function SpriteThumb({ sprite }: { sprite: WorldSprite }) {
  const k = thumbScale(sprite);
  return (
    <span className="px-thumb" style={{ width: 96, height: 88 }} aria-hidden="true">
      <span
        className="village-sprite"
        style={{ position: "static", display: "block", width: sprite.w * k, height: sprite.h * k, backgroundImage: `url(${sprite.url})` }}
      />
    </span>
  );
}

function ThemeThumb({ theme }: { theme: ThemeId }) {
  const sp = THEME_SPRITES[theme];
  return (
    <span
      aria-hidden="true"
      className="px-thumb relative overflow-hidden"
      style={{ width: 96, height: 88, background: "linear-gradient(180deg, #82c7f5 0 40%, #abdbf8 40% 70%, #d8effb 70%)" }}
    >
      <span
        className="village-strip"
        style={{ bottom: 0, height: 24, backgroundImage: `url(${sp.ground.url})`, backgroundSize: "32px 32px", backgroundRepeat: "repeat" }}
      />
      <span
        className="village-strip"
        style={{ bottom: 20, height: 32, backgroundImage: `url(${sp.near.url})`, backgroundSize: "128px 32px" }}
      />
      <span
        className="village-sprite"
        style={{ left: 26, bottom: 14, width: sp.tree.w, height: sp.tree.h, backgroundImage: `url(${sp.tree.url})` }}
      />
    </span>
  );
}

function Price({ price }: { price: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <CoinIcon /> {formatCoins(price)}
    </span>
  );
}

/**
 * 콩알 상점. 간식은 사서 먹이고, 꾸미기 소품은 한 번 사면 마을에 놓거나 치울 수 있고, 테마는 마을 풍경을 바꾼다.
 * 실제 구매는 부모(PixelWorld)가 서버 액션으로 처리하고, 여기서는 고르고 누르는 화면만 맡는다.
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
  const [showEarn, setShowEarn] = useState(false);
  const balance = wallet.balance;
  const short = (price: number) => (balance < price ? `${formatCoins(price - balance)}개 부족` : null);

  return (
    <PixelDialog
      id="village-shop"
      title={`${COIN_NAME} 상점`}
      open={open}
      onClose={onClose}
      footer={
        <div>
          <button type="button" className="underline decoration-2 underline-offset-4" aria-expanded={showEarn} onClick={() => setShowEarn((v) => !v)}>
            {COIN_NAME} 버는 법 {showEarn ? "▲" : "▼"}
          </button>
          {showEarn && (
            <ul className="mt-2 grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
              {REWARD_KINDS.map((k) => (
                <li key={k} className="flex items-center justify-between gap-2">
                  <span>{REWARD_LABEL[k]}</span>
                  <span className="inline-flex items-center gap-1">
                    <CoinIcon /> +{COIN_REWARD[k]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2">
          <CoinIcon scale={2} />
          <span>
            지갑 <strong className="text-[24px] leading-none">{formatCoins(balance)}</strong> {COIN_NAME}
          </span>
        </p>
        <div role="tablist" aria-label="상점 칸" className="flex">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`village-shop-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="village-shop-panel"
              onClick={() => onTab(t.id)}
              className="px-btn px-btn-sm px-tab"
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <p role="status" aria-live="polite" className={`mt-2 min-h-[18px] ${message?.tone === "bad" ? "text-[#c4455e]" : "text-[#2f7a5f]"}`}>
        {message?.text ?? ""}
      </p>

      <div id="village-shop-panel" role="tabpanel" aria-labelledby={`village-shop-tab-${tab}`}>
        {tab === "treat" && (
          <ul className="mt-1 grid gap-1.5 sm:grid-cols-2">
            {TREATS.map((t) => {
              const lack = short(t.price);
              return (
                <li key={t.id} className="px-item">
                  <span className="px-thumb" style={{ width: 64, height: 56 }}>
                    <TreatIcon id={t.id} scale={3} />
                  </span>
                  <span className="min-w-0 flex-1 leading-snug">
                    {t.name} <span className="text-[#2f7a5f]">+{t.xp} XP</span>
                    <br />
                    <span className="text-[var(--ink-soft)]">{t.blurb}</span>
                    <br />
                    <span className="text-[var(--ink-soft)]">보유 {inventory.treats[t.id]}개</span>
                  </span>
                  <span className="flex flex-col items-end">
                    <button
                      type="button"
                      disabled={busy || lack !== null}
                      onClick={() => onBuy(t.id)}
                      className="px-btn px-btn-gold px-btn-sm"
                      aria-label={`${t.name} 사기, ${t.price} ${COIN_NAME}`}
                    >
                      <Price price={t.price} />
                    </button>
                    {lack && <span className="text-[#c4455e]">{lack}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {tab === "decoration" && (
          <ul className="mt-1 grid gap-1.5 sm:grid-cols-2">
            {DECORATIONS.map((d) => {
              const state = inventory.decorations[d.id];
              const lack = short(d.price);
              return (
                <li key={d.id} className="px-item">
                  <SpriteThumb sprite={DECORATION_SPRITES[d.id]} />
                  <span className="min-w-0 flex-1 leading-snug">
                    {d.name}
                    <br />
                    <span className="text-[var(--ink-soft)]">{d.blurb}</span>
                  </span>
                  {state.owned ? (
                    <span className="flex flex-col items-end">
                      <span className={state.placed ? "text-[#2f7a5f]" : "text-[var(--ink-soft)]"}>{state.placed ? "마을에 있어요 ✓" : "창고에 있어요"}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPlace(d.id, !state.placed)}
                        className={`px-btn px-btn-sm ${state.placed ? "" : "px-btn-mint"}`}
                        aria-label={`${d.name} ${state.placed ? "치우기" : "마을에 놓기"}`}
                      >
                        {state.placed ? "치우기" : "놓기"}
                      </button>
                    </span>
                  ) : (
                    <span className="flex flex-col items-end">
                      <button
                        type="button"
                        disabled={busy || lack !== null}
                        onClick={() => onBuy(d.id)}
                        className="px-btn px-btn-gold px-btn-sm"
                        aria-label={`${d.name} 사기, ${d.price} ${COIN_NAME}`}
                      >
                        <Price price={d.price} />
                      </button>
                      {lack && <span className="text-[#c4455e]">{lack}</span>}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {tab === "theme" && (
          <ul className="mt-1 grid gap-1.5 sm:grid-cols-2">
            {THEMES.map((t) => {
              const owned = inventory.themes.includes(t.id);
              const active = inventory.theme === t.id;
              const lack = short(t.price);
              return (
                <li key={t.id} className="px-item" style={active ? ({ background: "#fff3c4" } as CSSProperties) : undefined}>
                  <ThemeThumb theme={t.id} />
                  <span className="min-w-0 flex-1 leading-snug">
                    {t.name}
                    <br />
                    <span className="text-[var(--ink-soft)]">{t.blurb}</span>
                  </span>
                  {owned ? (
                    <button
                      type="button"
                      disabled={busy || active}
                      onClick={() => onTheme(t.id)}
                      className={`px-btn px-btn-sm ${active ? "px-btn-mint" : "px-btn-sky"}`}
                    >
                      {active ? "사용 중" : "바꾸기"}
                    </button>
                  ) : (
                    <span className="flex flex-col items-end">
                      <button
                        type="button"
                        disabled={busy || lack !== null}
                        onClick={() => onBuy(t.id)}
                        className="px-btn px-btn-gold px-btn-sm"
                        aria-label={`${t.name} 테마 사기, ${t.price} ${COIN_NAME}`}
                      >
                        <Price price={t.price} />
                      </button>
                      {lack && <span className="text-[#c4455e]">{lack}</span>}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PixelDialog>
  );
}
