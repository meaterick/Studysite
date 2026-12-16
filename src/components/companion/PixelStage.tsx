"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type CSSProperties, type FormEvent } from "react";
import KongPet from "./KongPet";
import TownStrip, { type TownCrate } from "./TownStrip";
import ShopDialog, { type ShopTab } from "./ShopDialog";
import type { VillagerMood } from "./VillagerSprite";
import { CoinIcon, PixelHeart, TreatIcon } from "./PixelIcons";
import Icon from "@/components/Icon";
import { buyItemAction, feedTreatAction, placeDecorationAction, renameVillageAction, setThemeAction } from "@/lib/companion/actions";
import {
  POKE_COMBO,
  VILLAGE_NAME_MAX,
  josa,
  pokeLine,
  sanitizeVillageName,
  villageDisplayName,
  wakeLine,
  type VillageView,
} from "@/lib/companion/rules";
import {
  COIN_NAME,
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
import { buildLabel, planTown, type TownTalkContext } from "@/lib/companion/town";

export interface PixelStageProps {
  userName: string;
  village: VillageView;
  greeting: string;
  sleepy: boolean;
  affinities: { slug: string; title: string; color: string; xp: number }[];
  wallet: WalletState;
  inventory: InventoryState;
  /** 서버가 그린 시각(마을의 계절과 밤을 서버와 브라우저가 똑같이 그리도록) */
  now: number;
  /** 사용자마다 조금씩 다른 마을(주민 이름·색) */
  townSeed: number;
  /** 아직 공사장에 닿지 않은 자재(지난번 허브에 온 뒤 받은 보상). 마을은 그만큼 덜 지어진 모습에서 시작한다 */
  crates: TownCrate[];
  /** 여기까지 본 자재를 기억하는 쿠키(브라우저가 쓰면 다음부터는 그 뒤에 받은 보상만 내려온다) */
  seenCookie: string | null;
  /** 다 지은 건물을 기억하는 localStorage 이름(사용자마다 다름) */
  storageKey: string;
}

/** 공사 진행 막대 색(벽돌빛) */
const BUILD_COLOR = "#ec8a5d";

type Lag = { xp: number; affinity: Record<string, number> };

function lagOf(crates: TownCrate[]): Lag {
  const lag: Lag = { xp: 0, affinity: {} };
  for (const c of crates) {
    lag.xp += c.xp;
    lag.affinity[c.field] = (lag.affinity[c.field] ?? 0) + c.xp;
  }
  return lag;
}

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const roll = () => Math.random();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 로그인 홈("내 학습 허브")의 콩 마을. 정보는 상자 하나에 모으고, 도트 마을은 배경 없이 그 상자 윗변에 선다.
 * 문제를 풀면 건설 자재가 하늘에서 내려오고, 콩 주민들이 그걸 공사장으로 날라 건물을 하나씩 짓는다.
 * 빨간 모자 심부름꾼(KongPet)은 상자 윗변에 살면서 허브의 분야 카드 위 빈자리로도 놀러 다니며 마을 소식을 전한다.
 * 문제를 풀어 모은 콩알로 주민 간식을 사서 돌리면(공사가 빨라진다) 마을이 커지고, 꾸미기 소품과 풍경으로 마을을 꾸민다.
 */
export default function PixelStage(props: PixelStageProps) {
  const { userName, greeting, sleepy, affinities, storageKey, townSeed, seenCookie } = props;
  const [xp, setXp] = useState(props.village.xp);
  const [customName, setCustomName] = useState(props.village.customName);
  const [wallet, setWallet] = useState(props.wallet);
  const [inventory, setInventory] = useState(props.inventory);
  /** 처음 그릴 때 받은 자재(배달하는 동안 바뀌지 않는다) */
  const [crates] = useState(props.crates);
  const [lag, setLag] = useState(() => lagOf(props.crates));
  /** 사용자 동작에 따른 심부름꾼 몸짓(없으면 하던 일) */
  const [mood, setMood] = useState<VillagerMood | null>(sleepy ? "sleep" : null);
  const [line, setLine] = useState(greeting);
  const [lineKey, setLineKey] = useState(0);
  const [pokes, setPokes] = useState(0);
  const [hearts, setHearts] = useState<{ id: number; dx: number; size: number }[]>([]);
  const [floats, setFloats] = useState<{ id: number; text: string }[]>([]);
  const [treatShow, setTreatShow] = useState<{ id: number; treat: TreatId } | null>(null);
  const [summon, setSummon] = useState(0);
  const [cheer, setCheer] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.village.customName);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [feedOpen, setFeedOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>("treat");
  const [shopMessage, setShopMessage] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  const [fresh, setFresh] = useState<DecorationId | null>(null);
  const [announce, setAnnounce] = useState("");
  const [now, setNow] = useState(props.now);
  const [pending, startTransition] = useTransition();
  const timers = useRef({ mood: 0, later: new Set<number>() });
  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const villageName = villageDisplayName(customName);

  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.mood);
      t.later.forEach((id) => window.clearTimeout(id));
      t.later.clear();
    };
  }, []);

  // 여기까지 본 자재를 쿠키에 적는다(다음 방문에는 그 뒤에 받은 보상만 하늘에서 내려온다).
  useEffect(() => {
    if (seenCookie) document.cookie = seenCookie;
  }, [seenCookie]);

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

  // 마을의 밤은 한국 시간을 따른다. 페이지를 오래 열어 두면 1분마다 시각을 다시 읽는다.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const later = (fn: () => void, ms: number) => {
    const set = timers.current.later;
    const id = window.setTimeout(() => {
      set.delete(id);
      fn();
    }, ms);
    set.add(id);
  };

  /** 심부름꾼 말풍선. 사용자가 한 일에 대한 답은 화면 읽기 프로그램에도 알린다 */
  const say = (text: string, tell = true) => {
    setLine(text);
    setLineKey((k) => k + 1);
    if (tell) setAnnounce(text);
  };

  const react = (next: VillagerMood, ms: number) => {
    setMood(next);
    window.clearTimeout(timers.current.mood);
    timers.current.mood = window.setTimeout(() => setMood(null), ms);
  };

  const spawnHearts = (count: number) => {
    if (prefersReducedMotion()) return;
    const born = Array.from({ length: count }, (_, i) => ({
      id: ++seq.current,
      dx: Math.round((roll() - 0.5) * 40) + (i - (count - 1) / 2) * 12,
      size: 10 + Math.round(roll() * 4),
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

  const handlePoke = (napping: boolean) => {
    if (mood === "sleep" || napping) {
      say(wakeLine(userName));
      react("cheer", 1800);
      spawnHearts(1);
      return;
    }
    const n = pokes + 1;
    setPokes(n);
    say(pokeLine(n, roll()));
    if (n % POKE_COMBO === 0) {
      react("cheer", 2600);
      setCheer((c) => c + 1);
      spawnHearts(3);
    } else {
      react("cheer", 900);
      spawnHearts(1);
    }
  };

  const feed = (treatId: TreatId) => {
    const treat = getTreat(treatId);
    if (!treat || pending) return;
    setFeedOpen(false);
    setSummon((n) => n + 1);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof feedTreatAction>>;
      try {
        res = await feedTreatAction(treatId);
      } catch {
        say("앗, 간식을 나르지 못했어요. 잠시 뒤 다시 해 주세요.");
        return;
      }
      if (!res.ok) {
        say(res.error);
        return;
      }
      const remaining = res.remaining;
      const total = res.totalXp;
      setInventory((inv) => ({ ...inv, treats: { ...inv.treats, [treatId]: remaining } }));
      setXp((x) => Math.max(x, total));
      setTreatShow({ id: ++seq.current, treat: treatId });
      setCheer((c) => c + 1);
      react("cheer", 2000);
      say(eatLine(treat, roll()), false);
      floatText(`+${res.gainedXp} XP`, 650);
      setAnnounce(`${josa(treat.name, "을/를")} 주민들에게 돌렸어요. 공사 경험치 ${res.gainedXp} 올랐어요.`);
    });
  };

  const openShop = () => {
    setShopTab("treat");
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
          ? `${josa(item.name, "을/를")} 샀어요! ‘간식 돌리기’로 주민들에게 나눠 주세요.`
          : item.kind === "decoration"
            ? `${josa(item.name, "을/를")} 마을에 놓았어요!`
            : `마을 풍경이 ${josa(item.name, "(으)로")} 바뀌었어요!`;
      setShopMessage({ text, tone: "ok" });
      if (item.kind === "decoration") setFresh(item.id);
      if (item.kind !== "treat") {
        react("cheer", 1800);
        setCheer((c) => c + 1);
      }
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
      setShopMessage({ text: placed ? `${josa(name, "을/를")} 마을에 놓았어요.` : `${josa(name, "을/를")} 치웠어요. 언제든 다시 놓을 수 있어요.`, tone: "ok" });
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
      setShopMessage({ text: "마을 풍경을 바꿨어요!", tone: "ok" });
    });
  };

  const startEditing = () => {
    setDraft(customName);
    setRenameError(null);
    setEditing(true);
  };

  const submitRename = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeVillageName(draft);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof renameVillageAction>>;
      try {
        res = await renameVillageAction(clean);
      } catch {
        setRenameError("이름을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      if (!res.ok) {
        setRenameError(res.error);
        return;
      }
      setCustomName(clean);
      setEditing(false);
      setRenameError(null);
      say(`이제 우리 마을은 ${josa(res.name, "이에요/예요")}! 표지판도 새로 달았어요 ♥`);
      react("cheer", 1800);
      setCheer((c) => c + 1);
      spawnHearts(2);
    });
  };

  // 마을 소식(자재 도착·완공·마을 단계)은 심부름꾼이 집(정보 상자 윗변)으로 돌아와서 전한다(말풍선은 집에서만 보인다).
  const onTownNews = useCallback((text: string) => {
    setSummon((n) => n + 1);
    setLine(text);
    setLineKey((k) => k + 1);
    setAnnounce(text);
  }, []);
  const onChatter = useCallback((text: string) => {
    setLine(text);
    setLineKey((k) => k + 1);
  }, []);
  // 자재 하나가 공사장에 닿으면 그만큼 마을을 마저 짓는다
  const onDeliver = useCallback((c: TownCrate) => {
    setLag((l) => ({
      xp: Math.max(0, l.xp - c.xp),
      affinity: { ...l.affinity, [c.field]: Math.max(0, (l.affinity[c.field] ?? 0) - c.xp) },
    }));
  }, []);

  const asleep = mood === "sleep";
  const ownedTreats = TREATS.filter((t) => inventory.treats[t.id] > 0);
  const treatCount = ownedTreats.reduce((n, t) => n + inventory.treats[t.id], 0);
  const decorations = inventory.decorations;
  const placed = useMemo(
    () => Object.fromEntries(DECORATIONS.map((d) => [d.id, decorations[d.id].placed])) as Record<DecorationId, boolean>,
    [decorations]
  );
  const shownAffinity = useMemo(
    () => Object.fromEntries(affinities.map((a) => [a.slug, Math.max(0, a.xp - (lag.affinity[a.slug] ?? 0))])),
    [affinities, lag]
  );
  const fieldTitles = useMemo(() => Object.fromEntries(affinities.map((a) => [a.slug, a.title])), [affinities]);
  const plan = useMemo(
    () =>
      planTown({ xp: Math.max(0, xp - lag.xp), affinity: shownAffinity, placed, theme: inventory.theme, now, seed: townSeed }),
    [xp, lag, shownAffinity, placed, inventory.theme, now, townSeed]
  );
  const talk: TownTalkContext = useMemo(() => ({ plan, villageName, fieldTitles }), [plan, villageName, fieldTitles]);
  const progress = plan.progress;

  return (
    <section aria-label={`${villageName}: 공부할수록 주민들이 짓는 마을`} className="relative">
      {/* 도트 마을: 배경 없이 상자 윗변에 선다(위쪽 여백은 심부름꾼의 말풍선 자리) */}
      <div className="flex min-h-[136px] flex-col justify-end">
        <TownStrip
          plan={plan}
          talk={talk}
          crates={crates}
          onDeliver={onDeliver}
          storageKey={storageKey}
          fresh={fresh}
          cheer={cheer}
          onNews={onTownNews}
          focus="site"
          label={`${villageName}(${plan.tier.name}): 주민 ${plan.population}명, 건물 ${plan.buildings}채. ${buildLabel(progress)}`}
        />
      </div>

      <div data-kong-perch="home" className="glass-card relative px-4 py-3.5 sm:px-5">
        <KongPet
          label={asleep ? "심부름꾼 깨우기" : "심부름꾼에게 인사하기"}
          mood={mood}
          line={line}
          lineKey={lineKey}
          summon={summon}
          onPoke={handlePoke}
          onChatter={onChatter}
        >
          {hearts.map((h) => (
            <span key={h.id} className="companion-heart absolute -translate-x-1/2" style={{ "--heart-dx": `${h.dx}px` } as CSSProperties}>
              <PixelHeart size={h.size} />
            </span>
          ))}
          {floats.map((f) => (
            <span key={f.id} className="kong-pet-float">
              {f.text}
            </span>
          ))}
          {treatShow && (
            <span key={treatShow.id} className="kong-pet-treat">
              <TreatIcon id={treatShow.treat} scale={1} />
            </span>
          )}
        </KongPet>

        {editing ? (
          <form onSubmit={submitRename} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <label htmlFor="village-name" className="sr-only">
                새 마을 이름
              </label>
              <input
                id="village-name"
                ref={inputRef}
                value={draft}
                maxLength={VILLAGE_NAME_MAX * 2}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                }}
                placeholder={`최대 ${VILLAGE_NAME_MAX}자`}
                className="min-w-0 max-w-56 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-sm text-ink"
              />
              <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
                {pending ? "저장 중" : "저장"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary btn-sm">
                취소
              </button>
            </div>
            <p className={`text-[11px] ${renameError ? "text-[var(--status-bad)]" : "text-ink-muted"}`} role={renameError ? "alert" : undefined}>
              {renameError ?? "‘마을’은 저절로 붙어요. 비워 두면 ‘콩 마을’로 돌아가요."}
            </p>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* 마을 이름 · 단계 */}
            <div className="flex min-w-0 items-center gap-1.5 sm:order-1">
              <span className="truncate text-base font-bold tracking-[-0.02em] text-ink">{villageName}</span>
              <button
                type="button"
                onClick={startEditing}
                aria-label="마을 이름 바꾸기"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
              >
                <Icon name="pencil" size={13} />
              </button>
              <span className="whitespace-nowrap text-xs font-medium text-ink-secondary">
                {plan.tier.name} · 주민 {plan.population}명
              </span>
            </div>

            {/* 콩알(상점) */}
            <button
              type="button"
              onClick={openShop}
              aria-label={`${COIN_NAME} ${formatCoins(wallet.balance)}개, 상점 열기`}
              className="btn btn-secondary btn-sm ml-auto tabular-nums sm:order-4 sm:ml-0"
            >
              <CoinIcon />
              {formatCoins(wallet.balance)}
            </button>

            {/* 지금 짓는 건물 */}
            <div className="order-3 w-full min-w-0 sm:order-2 sm:w-auto sm:flex-1">
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate text-ink-secondary">{buildLabel(progress)}</span>
                {progress.current && (
                  <span className="shrink-0 font-mono tabular-nums text-ink-muted">{progress.xpLeft.toLocaleString("ko-KR")} XP 남음</span>
                )}
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] p-[2px]"
                role="progressbar"
                aria-valuenow={progress.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="지금 짓는 건물의 공사 진행률"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-700"
                  style={{
                    width: `${Math.max(6, progress.pct)}%`,
                    background: `repeating-linear-gradient(90deg, ${BUILD_COLOR} 0 6px, color-mix(in srgb, ${BUILD_COLOR} 72%, white) 6px 8px)`,
                  }}
                />
              </div>
            </div>

            {/* 간식 돌리기 */}
            <button
              type="button"
              onClick={() => setFeedOpen((v) => !v)}
              aria-expanded={feedOpen}
              aria-controls="village-treats"
              className="btn btn-secondary btn-sm order-4 w-full sm:order-3 sm:w-auto"
            >
              <TreatIcon id="apple" scale={1} />
              간식 돌리기
              {treatCount > 0 && <span className="font-mono text-[11px] tabular-nums text-ink-muted">{treatCount}</span>}
            </button>
          </div>
        )}

        {feedOpen && !editing && (
          <div id="village-treats" role="group" aria-label="주민들에게 돌릴 간식 고르기" className="mt-3 border-t border-[var(--border-hairline)] pt-3">
            {ownedTreats.length > 0 ? (
              <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
                {ownedTreats.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => feed(t.id)}
                      aria-label={`${t.name} 돌리기, ${inventory.treats[t.id]}개 있음, 공사 경험치 ${t.xp}`}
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <p>가진 간식이 없어요. 문제를 풀어 모은 {josa(COIN_NAME, "(으)로")} 사 올까요?</p>
                <button type="button" onClick={openShop} className="btn btn-primary btn-sm">
                  상점 가기
                </button>
              </div>
            )}
          </div>
        )}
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
    </section>
  );
}
