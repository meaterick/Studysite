"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import PixelSprite from "./PixelSprite";
import PixelYard from "./PixelYard";
import ShopDialog, { type ShopTab } from "./ShopDialog";
import EvolutionScene, { buildEvolution, type Evolution } from "./EvolutionScene";
import { CoinIcon, PixelHeart, SnackIcon, TreatIcon } from "./SnackIcon";
import { getCompanionDefinition, type CompanionMood } from "@/lib/companion/catalog";
import {
  buyItemAction,
  feedTreatAction,
  placeDecorationAction,
  renameCompanionAction,
  setThemeAction,
} from "@/lib/companion/actions";
import {
  NICKNAME_MAX,
  POKE_COMBO,
  REWARD_KINDS,
  REWARD_LABEL,
  REWARD_SNACK,
  REWARD_XP,
  companionView,
  josa,
  pokeLine,
  sanitizeNickname,
  wakeLine,
  type CompanionView,
  type RewardSourceKind,
} from "@/lib/companion/rules";
import {
  COIN_NAME,
  COIN_REWARD,
  DECORATIONS,
  TREATS,
  eatLine,
  formatCoins,
  getShopItem,
  getTreat,
  type DecorationId,
  type InventoryState,
  type ShopItemId,
  type ThemeId,
  type TreatId,
  type WalletState,
} from "@/lib/companion/shop";
import { YARD_CHARACTER, YARD_CHARACTER_SCALE, YARD_SCALE, type DayPhase } from "@/lib/companion/world";

export interface AlbumStage {
  stage: number;
  name: string;
  minLevel: number;
  tagline: string;
  spriteUrl: string;
}

export interface PixelStageProps {
  userName: string;
  view: CompanionView;
  greeting: string;
  sleepy: boolean;
  todaySnackCount: number;
  album: AlbumStage[];
  affinities: { slug: string; title: string; color: string; xp: number }[];
  recentRewards: { sourceKind: RewardSourceKind; fieldTitle: string; xpDelta: number }[];
  /** 마당 하늘(한국 시간의 새벽·낮·노을·밤) */
  phase: DayPhase;
  wallet: WalletState;
  inventory: InventoryState;
}

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const roll = () => Math.random();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function GrowthBar({ label, detail, pct, color, ariaLabel }: { label: string; detail: string; pct: number; color: string; ariaLabel: string }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-medium text-ink-secondary">{label}</span>
        <span className="shrink-0 font-mono tabular-nums text-ink-muted">{detail}</span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] p-[2px]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={ariaLabel}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{
            width: `${Math.max(6, pct)}%`,
            background: `repeating-linear-gradient(90deg, ${color} 0 6px, color-mix(in srgb, ${color} 78%, white) 6px 8px)`,
          }}
        />
      </div>
    </div>
  );
}

/**
 * 로그인 홈("내 학습 허브")의 콩룡 방. 방 안은 작은 도트 마당이다.
 * 눌러서 쓰다듬으면 하트가 피어오르고, 다섯 번 연달아 쓰다듬으면 춤을 춘다. 오래 쉬었다 오면 낮잠을 자고 있다가 반갑게 깬다.
 * 문제를 풀어 모은 콩알로 간식을 사서 먹이면 경험치가 오르고, 꾸미기 소품과 테마로 마당을 꾸민다.
 */
export default function PixelStage(props: PixelStageProps) {
  const { userName, greeting, sleepy, todaySnackCount, album, affinities, recentRewards, phase } = props;
  const def = getCompanionDefinition(props.view.characterId);
  const [view, setView] = useState(props.view);
  const [wallet, setWallet] = useState(props.wallet);
  const [inventory, setInventory] = useState(props.inventory);
  const [mood, setMood] = useState<CompanionMood>(sleepy ? "sleep" : "idle");
  const [line, setLine] = useState(greeting);
  const [lineKey, setLineKey] = useState(0);
  const [pokes, setPokes] = useState(0);
  const [hearts, setHearts] = useState<{ id: number; dx: number; size: number }[]>([]);
  const [floats, setFloats] = useState<{ id: number; text: string }[]>([]);
  const [treatShow, setTreatShow] = useState<{ id: number; treat: TreatId } | null>(null);
  const [nickname, setNickname] = useState(props.view.nickname);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.view.nickname);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [feedOpen, setFeedOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>("treat");
  const [shopMessage, setShopMessage] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  const [fresh, setFresh] = useState<DecorationId | null>(null);
  const [evolution, setEvolution] = useState<Evolution | null>(null);
  const [announce, setAnnounce] = useState("");
  const [pending, startTransition] = useTransition();
  const timers = useRef({ mood: 0, later: new Set<number>() });
  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.mood);
      t.later.forEach((id) => window.clearTimeout(id));
      t.later.clear();
    };
  }, []);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  // 간식 고르기 칸은 Esc로 닫는다.
  useEffect(() => {
    if (!feedOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFeedOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [feedOpen]);

  const later = (fn: () => void, ms: number) => {
    const set = timers.current.later;
    const id = window.setTimeout(() => {
      set.delete(id);
      fn();
    }, ms);
    set.add(id);
  };

  const say = (text: string) => {
    setLine(text);
    setLineKey((k) => k + 1);
  };

  const react = (next: CompanionMood, ms: number) => {
    setMood(next);
    window.clearTimeout(timers.current.mood);
    timers.current.mood = window.setTimeout(() => setMood("idle"), ms);
  };

  const spawnHearts = (count: number) => {
    if (prefersReducedMotion()) return;
    const born = Array.from({ length: count }, (_, i) => ({
      id: ++seq.current,
      dx: Math.round((roll() - 0.5) * 56) + (i - (count - 1) / 2) * 14,
      size: 12 + Math.round(roll() * 6),
    }));
    setHearts((h) => [...h.slice(-8), ...born]);
    const ids = new Set(born.map((b) => b.id));
    later(() => setHearts((h) => h.filter((x) => !ids.has(x.id))), 1050);
  };

  const floatText = (text: string, delay = 0) => {
    const id = ++seq.current;
    later(() => setFloats((f) => [...f.slice(-3), { id, text }]), delay);
    later(() => setFloats((f) => f.filter((x) => x.id !== id)), delay + 1600);
  };

  const handlePoke = () => {
    if (mood === "sleep") {
      say(wakeLine(userName));
      react("celebrate", 1800);
      spawnHearts(1);
      return;
    }
    const n = pokes + 1;
    setPokes(n);
    say(pokeLine(view.stage, n, roll()));
    if (n % POKE_COMBO === 0) {
      react("celebrate", 2600);
      spawnHearts(3);
    } else {
      react("love", 1500);
      spawnHearts(1);
    }
  };

  const feed = (treatId: TreatId) => {
    const treat = getTreat(treatId);
    if (!treat || pending) return;
    setFeedOpen(false);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof feedTreatAction>>;
      try {
        res = await feedTreatAction(treatId);
      } catch {
        say("앗, 간식을 받지 못했어요. 잠시 뒤 다시 주세요.");
        return;
      }
      if (!res.ok) {
        say(res.error);
        return;
      }
      const g = res.growth;
      const remaining = res.remaining;
      setInventory((inv) => ({ ...inv, treats: { ...inv.treats, [treatId]: remaining } }));
      setView(companionView(def, g.totalXp, nickname));
      setTreatShow({ id: ++seq.current, treat: treatId });
      react("celebrate", 2000);
      say(eatLine(treat, roll()));
      floatText(`+${g.gainedXp} XP`, 650);
      if (g.leveledUp) floatText(`Lv.${g.level}!`, 1400);
      spawnHearts(2);
      setAnnounce(
        `${josa(treat.name, "을/를")} 먹였어요. 경험치 ${g.gainedXp} 올라 Lv.${g.level}${g.evolved ? `, ${josa(g.stageName, "(으)로")} 진화!` : ""}`
      );
      if (g.evolved) later(() => setEvolution(buildEvolution(def.id, nickname, g.previousStage, g.stage)), 1300);
    });
  };

  const openShop = (tab: ShopTab) => {
    setShopTab(tab);
    setShopMessage(null);
    setFeedOpen(false);
    setShopOpen(true);
  };

  const buy = (itemId: ShopItemId) => {
    const item = getShopItem(itemId);
    if (!item || pending) return;
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof buyItemAction>>;
      try {
        res = await buyItemAction(itemId, 1);
      } catch {
        setShopMessage({ text: "지금은 살 수 없어요. 잠시 뒤 다시 해 주세요.", tone: "bad" });
        return;
      }
      if (!res.ok) {
        if (res.wallet) setWallet(res.wallet);
        setShopMessage({ text: res.error, tone: "bad" });
        return;
      }
      setWallet(res.wallet);
      setInventory(res.inventory);
      const text =
        item.kind === "treat"
          ? `${josa(item.name, "을/를")} 샀어요! ‘간식 주기’로 먹여 보세요.`
          : item.kind === "decoration"
            ? `${josa(item.name, "을/를")} 마당에 놓았어요!`
            : `마당이 ${item.name} 테마로 바뀌었어요!`;
      setShopMessage({ text, tone: "ok" });
      if (item.kind === "decoration") setFresh(item.id);
      if (item.kind !== "treat") react("celebrate", 1800);
    });
  };

  const place = (itemId: DecorationId, placed: boolean) => {
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof placeDecorationAction>>;
      try {
        res = await placeDecorationAction(itemId, placed);
      } catch {
        setShopMessage({ text: "지금은 옮길 수 없어요. 잠시 뒤 다시 해 주세요.", tone: "bad" });
        return;
      }
      if (!res.ok) {
        setShopMessage({ text: res.error, tone: "bad" });
        return;
      }
      setInventory((inv) => ({ ...inv, decorations: { ...inv.decorations, [itemId]: { owned: true, placed } } }));
      if (placed) setFresh(itemId);
      const name = DECORATIONS.find((d) => d.id === itemId)?.name ?? "소품";
      setShopMessage({ text: placed ? `${josa(name, "을/를")} 마당에 놓았어요.` : `${josa(name, "을/를")} 치웠어요. 언제든 다시 놓을 수 있어요.`, tone: "ok" });
    });
  };

  const applyTheme = (themeId: ThemeId) => {
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof setThemeAction>>;
      try {
        res = await setThemeAction(themeId);
      } catch {
        setShopMessage({ text: "지금은 바꿀 수 없어요. 잠시 뒤 다시 해 주세요.", tone: "bad" });
        return;
      }
      if (!res.ok) {
        setShopMessage({ text: res.error, tone: "bad" });
        return;
      }
      setInventory((inv) => ({ ...inv, theme: themeId }));
      setShopMessage({ text: "마당 풍경을 바꿨어요!", tone: "ok" });
    });
  };

  const startEditing = () => {
    setDraft(nickname);
    setRenameError(null);
    setEditing(true);
  };

  const submitRename = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeNickname(draft);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof renameCompanionAction>>;
      try {
        res = await renameCompanionAction(clean);
      } catch {
        setRenameError("이름을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      if (!res.ok) {
        setRenameError(res.error);
        return;
      }
      setNickname(res.nickname);
      setEditing(false);
      setRenameError(null);
      say(`이제 제 이름은 ${josa(res.nickname, "이에요/예요")}! 마음에 쏙 들어요 ♥`);
      react("love", 1800);
      spawnHearts(2);
    });
  };

  const closeEvolution = useCallback(() => setEvolution(null), []);

  const accent = view.accentColor;
  const asleep = mood === "sleep";
  const ownedTreats = TREATS.filter((t) => inventory.treats[t.id] > 0);
  const treatCount = ownedTreats.reduce((n, t) => n + inventory.treats[t.id], 0);
  const placed = Object.fromEntries(DECORATIONS.map((d) => [d.id, inventory.decorations[d.id].placed])) as Record<DecorationId, boolean>;

  return (
    <section aria-label={`${josa(nickname, "와/과")} 함께하는 성장 공간`} className="glass-card relative overflow-hidden p-5 sm:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(55% 100% at 10% 0%, color-mix(in srgb, ${accent} 16%, transparent), transparent 70%)`,
        }}
      />
      <div className="relative grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        {/* 콩룡의 방: 작은 도트 마당 */}
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={handlePoke}
            aria-label={asleep ? `${nickname} 깨우기` : `${nickname} 쓰다듬기`}
            className="group relative isolate block h-64 w-full overflow-hidden rounded-[28px] ring-1 ring-[var(--border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_34px_-22px_rgba(0,0,0,0.6)] transition hover:ring-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <PixelYard phase={phase} theme={inventory.theme} placed={placed} fresh={fresh} />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-3.5 z-30 rounded-full bg-[var(--surface-page)]/85 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-ink ring-1 ring-[var(--border-hairline)] backdrop-blur-sm"
            >
              STAGE {view.stage}/{view.totalStages}
            </span>

            <span
              className="pointer-events-none absolute z-10 -translate-x-1/2"
              style={{ left: `calc(50% + ${YARD_CHARACTER.x * YARD_SCALE}px)`, bottom: YARD_CHARACTER.feet * YARD_SCALE }}
            >
              <span className="relative block transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0.5">
                {/* 하트 */}
                <span aria-hidden="true" className="absolute left-1/2 top-3 z-20">
                  {hearts.map((h) => (
                    <span key={h.id} className="companion-heart absolute -translate-x-1/2" style={{ "--heart-dx": `${h.dx}px` } as CSSProperties}>
                      <PixelHeart size={h.size} />
                    </span>
                  ))}
                </span>
                {floats.map((f) => (
                  <span key={f.id} aria-hidden="true" className="yard-float">
                    {f.text}
                  </span>
                ))}
                {treatShow && (
                  <span key={treatShow.id} aria-hidden="true" className="yard-treat">
                    <TreatIcon id={treatShow.treat} scale={2} />
                  </span>
                )}
                <PixelSprite spriteUrl={view.spriteUrl} mood={mood} scale={YARD_CHARACTER_SCALE} alt={`${nickname}(${view.stageName})`} />
              </span>
            </span>
          </button>

          {/* 이름표 */}
          {editing ? (
            <form onSubmit={submitRename} className="flex w-full flex-col items-center gap-1.5">
              <label htmlFor="companion-nickname" className="sr-only">
                새 이름
              </label>
              <div className="flex w-full items-center gap-1.5">
                <input
                  id="companion-nickname"
                  ref={inputRef}
                  value={draft}
                  maxLength={NICKNAME_MAX * 2}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(false);
                  }}
                  placeholder={`최대 ${NICKNAME_MAX}자`}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-sm text-ink"
                />
                <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
                  {pending ? "저장 중" : "저장"}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary btn-sm">
                  취소
                </button>
              </div>
              <p className={`text-[11px] ${renameError ? "text-[var(--status-bad)]" : "text-ink-muted"}`} role={renameError ? "alert" : undefined}>
                {renameError ?? "비워 두면 기본 이름 ‘콩이’로 돌아가요."}
              </p>
            </form>
          ) : (
            <div className="flex flex-col items-center gap-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-[-0.02em] text-ink">{nickname}</span>
                <button
                  type="button"
                  onClick={startEditing}
                  className="rounded-full px-1.5 py-0.5 text-[11px] font-medium text-ink-muted ring-1 ring-[var(--border-hairline)] transition hover:text-ink hover:ring-[var(--border-strong)]"
                >
                  이름 짓기
                </button>
              </div>
              <span className="text-[11px] text-ink-muted">{asleep ? "콕 눌러서 깨워 주세요" : "콕 눌러서 쓰다듬어 주세요"}</span>
            </div>
          )}

          {/* 간식 주기 · 상점 */}
          <div className="flex w-full items-center gap-2">
            <button
              type="button"
              onClick={() => setFeedOpen((v) => !v)}
              aria-expanded={feedOpen}
              aria-controls="companion-feed"
              className="btn btn-secondary btn-sm flex-1"
            >
              <TreatIcon id="apple" scale={1} />
              간식 주기
              {treatCount > 0 && <span className="font-mono text-[11px] tabular-nums text-ink-muted">{treatCount}</span>}
            </button>
            <button type="button" onClick={() => openShop("treat")} className="btn btn-secondary btn-sm flex-1">
              <CoinIcon />
              {COIN_NAME} 상점
            </button>
          </div>
          {feedOpen && (
            <div
              id="companion-feed"
              role="group"
              aria-label="먹일 간식 고르기"
              className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 shadow-[0_10px_24px_-18px_rgba(0,0,0,0.45)]"
            >
              <p className="text-xs font-medium text-ink-secondary">어떤 간식을 줄까요?</p>
              {ownedTreats.length > 0 ? (
                <ul className="mt-2 grid grid-cols-2 gap-1.5">
                  {ownedTreats.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => feed(t.id)}
                        aria-label={`${t.name} 먹이기, ${inventory.treats[t.id]}개 있음, 경험치 ${t.xp}`}
                        className="flex w-full items-center gap-2 rounded-xl bg-[var(--surface-card-2)] px-2 py-1.5 text-left text-xs ring-[var(--border-strong)] transition hover:ring-1 disabled:opacity-60"
                      >
                        <TreatIcon id={t.id} scale={2} />
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink">
                            {t.name} <span className="font-mono font-normal text-ink-muted">×{inventory.treats[t.id]}</span>
                          </span>
                          <span className="block font-mono text-[11px] text-[var(--status-good)]">+{t.xp} XP</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  <p>가진 간식이 없어요. 문제를 풀어 모은 {josa(COIN_NAME, "(으)로")} 상점에서 사 올까요?</p>
                  <button type="button" onClick={() => openShop("treat")} className="btn btn-primary btn-sm mt-2">
                    상점 가기
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 말풍선 & 성장 정보 */}
        <div className="min-w-0 space-y-5">
          <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3.5 shadow-[0_10px_24px_-18px_rgba(0,0,0,0.45)]">
            <span
              aria-hidden="true"
              className="absolute -left-[7px] top-6 hidden h-3 w-3 rotate-45 border-b border-l border-[var(--border-hairline)] bg-[var(--surface-card)] lg:block"
            />
            <span
              aria-hidden="true"
              className="absolute -top-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-[var(--border-hairline)] bg-[var(--surface-card)] lg:hidden"
            />
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: `color-mix(in srgb, ${accent} 70%, var(--text-primary))` }}>
              {nickname}
            </p>
            <p key={lineKey} role="status" className="companion-pop mt-1 text-base font-semibold leading-snug text-ink sm:text-lg">
              {line}
            </p>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-bold text-ink"
                style={{
                  background: `color-mix(in srgb, ${accent} 22%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${accent} 50%, transparent)`,
                }}
              >
                Lv.{view.level}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-ink">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: accent }} />
                {view.stageName}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">{view.xp.toLocaleString()} XP</span>
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                <SnackIcon kind="check_pass" />
                오늘 받은 간식 {todaySnackCount}개
              </span>
              <button
                type="button"
                onClick={() => openShop("treat")}
                aria-label={`${COIN_NAME} ${formatCoins(wallet.balance)}개, 상점 열기`}
                className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-ink transition hover:bg-[var(--surface-card-2)]"
              >
                <CoinIcon />
                <span className="font-mono tabular-nums">{formatCoins(wallet.balance)}</span>
                {COIN_NAME}
                {wallet.todayEarned > 0 && (
                  <span className="font-mono text-[11px] font-medium text-[var(--status-good)]">오늘 +{formatCoins(wallet.todayEarned)}</span>
                )}
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">{view.tagline}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <GrowthBar
              label={view.isMaxLevel ? "최고 레벨 달성!" : `Lv.${view.level} → Lv.${view.level + 1}`}
              detail={view.isMaxLevel ? "MAX" : `${view.xpToNextLevel.toLocaleString()} XP 남음`}
              pct={view.levelPct}
              color={accent}
              ariaLabel="다음 레벨까지 진행률"
            />
            <GrowthBar
              label={view.nextStageName ? `다음 모습: ${view.nextStageName}` : "모든 모습을 만났어요!"}
              detail={view.nextStageName ? `Lv.${view.nextStageLevel}까지 ${view.xpToNextStage.toLocaleString()} XP` : "COMPLETE"}
              pct={view.stagePct}
              color="var(--accent)"
              ariaLabel="다음 진화까지 진행률"
            />
          </div>

          {/* 성장 앨범 */}
          <div>
            <p className="mb-2 text-xs font-medium text-ink-secondary">성장 앨범</p>
            <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {album.map((s) => {
                const met = s.stage <= view.stage;
                const current = s.stage === view.stage;
                return (
                  <li
                    key={s.stage}
                    title={met ? s.tagline : `Lv.${s.minLevel}이 되면 만날 수 있어요`}
                    className={`flex flex-col items-center rounded-xl px-1 pb-1.5 pt-1 ${
                      current
                        ? "bg-[var(--surface-card)] ring-2"
                        : "bg-[color-mix(in_srgb,var(--text-primary)_4%,transparent)] ring-1 ring-[var(--border-hairline)]"
                    }`}
                    style={current ? ({ "--tw-ring-color": accent } as CSSProperties) : undefined}
                  >
                    <PixelSprite
                      spriteUrl={s.spriteUrl}
                      scale={2}
                      mood="idle"
                      paused={!current}
                      silhouette={!met}
                      alt={met ? s.name : `아직 만나지 못한 ${s.stage}단계 모습`}
                    />
                    <span className={`mt-0.5 text-center text-[11px] font-semibold leading-tight ${met ? "text-ink" : "text-ink-muted"}`}>
                      {met ? s.name : "???"}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">Lv.{s.minLevel}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* 간식 기록 · 좋아하는 분야 */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
            {recentRewards.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 font-medium text-ink-muted">최근 먹은 간식</span>
                {recentRewards.slice(0, 4).map((r, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-card-2)] py-0.5 pl-1 pr-2 text-[11px] text-ink-secondary"
                  >
                    <SnackIcon kind={r.sourceKind} />
                    {REWARD_SNACK[r.sourceKind].name} · {r.fieldTitle}
                    <strong className="font-mono text-[var(--status-good)]">+{r.xpDelta}</strong>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-ink-muted">자동 채점 문제를 처음 맞히면 {nickname}에게 간식과 {josa(COIN_NAME, "이/가")} 배달돼요. 첫 쿠키를 기다리고 있어요!</p>
            )}
            {affinities.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 font-medium text-ink-muted">좋아하는 분야</span>
                {affinities.slice(0, 4).map((a) => (
                  <Link
                    key={a.slug}
                    href={`/fields/${a.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] px-2.5 py-0.5 text-[11px] text-ink-secondary transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />
                    <span>{a.title}</span>
                    <span className="font-mono tabular-nums text-ink-muted">{a.xp.toLocaleString()}</span>
                  </Link>
                ))}
              </div>
            )}
            <details className="group rounded-xl bg-[color-mix(in_srgb,var(--text-primary)_4%,transparent)] px-3 py-2">
              <summary className="cursor-pointer select-none font-medium text-ink-secondary marker:text-ink-muted">간식 메뉴판</summary>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {REWARD_KINDS.map((kind) => (
                  <li key={kind} className="flex items-center gap-2 text-[11px] text-ink-secondary">
                    <SnackIcon kind={kind} scale={2} />
                    <span className="min-w-0">
                      <strong className="font-semibold text-ink">{REWARD_SNACK[kind].name}</strong> · {REWARD_LABEL[kind]}
                    </span>
                    <span className="ml-auto inline-flex shrink-0 items-center gap-2 font-mono">
                      <strong className="text-[var(--status-good)]">+{REWARD_XP[kind]}</strong>
                      <span className="inline-flex items-center gap-0.5 text-ink-secondary">
                        <CoinIcon />+{COIN_REWARD[kind]}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                간식은 문제를 처음 맞힐 때 한 번씩 받아요. 함께 받는 {josa(COIN_NAME, "(으)로")} 상점에서 간식을 사 주거나 마당을 꾸밀 수 있어요. 며칠
                쉬었다 와도 경험치와 {josa(COIN_NAME, "은/는")} 줄지 않고, {josa(nickname, "은/는")} 낮잠을 자며 기다려요.
              </p>
            </details>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <ShopDialog
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        tab={shopTab}
        onTab={(t) => {
          setShopTab(t);
          setShopMessage(null);
        }}
        wallet={wallet}
        inventory={inventory}
        busy={pending}
        message={shopMessage}
        onBuy={buy}
        onPlace={place}
        onTheme={applyTheme}
      />
      {evolution && <EvolutionScene evolution={evolution} onClose={closeEvolution} />}
    </section>
  );
}
