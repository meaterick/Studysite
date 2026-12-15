"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import PixelSprite from "@/components/companion/PixelSprite";
import { CoinIcon, PixelHeart, TreatIcon, UiIcon } from "@/components/companion/SnackIcon";
import EvolutionScene, { buildEvolution, type Evolution } from "@/components/companion/EvolutionScene";
import AlbumDialog, { type AlbumStage } from "./AlbumDialog";
import ShopDialog, { type ShopTab } from "./ShopDialog";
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
  companionView,
  josa,
  pokeLine,
  sanitizeNickname,
  wakeLine,
  type CompanionView,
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
import {
  DECORATION_PLACEMENTS,
  DECORATION_SPRITES,
  FIXED_PLACEMENTS,
  GROUND_HEIGHT,
  ROWS,
  STAGE_WIDTH,
  THEME_SPRITES,
  WALK_RANGE,
  WORLD_SPRITES,
  type DayPhase,
  type WorldSprite,
} from "@/lib/companion/world";

export interface PixelWorldProps {
  userName: string;
  view: CompanionView;
  greeting: string;
  sleepy: boolean;
  phase: DayPhase;
  wallet: WalletState;
  inventory: InventoryState;
  album: AlbumStage[];
  todaySnackCount: number;
  /** "공부하기" 버튼이 여는 곳(이어서 할 레슨, 없으면 아래 퀘스트 게시판) */
  study: { href: string; label: string };
}

/** 월드 픽셀 n칸의 CSS 길이 */
const wp = (n: number) => `calc(var(--px) * ${n})`;

/** 화면에 늘 같은 자리에 그리도록 정수로 만든 [0, 1) 값(렌더링 중 Math.random을 쓰지 않는다) */
function hash01(i: number, salt: number): number {
  let x = (Math.imul(i + 1, 374761393) + Math.imul(salt + 7, 668265263)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

const STARS = Array.from({ length: 34 }, (_, i) => ({
  left: `${(hash01(i, 1) * 100).toFixed(2)}%`,
  top: `${(hash01(i, 2) * 50).toFixed(2)}%`,
  big: i % 6 === 0,
  dur: `${(1.8 + hash01(i, 3) * 2.4).toFixed(2)}s`,
  delay: `${(-hash01(i, 4) * 3).toFixed(2)}s`,
}));

const CLOUDS = [
  { big: true, top: "9%", dur: "120s", delay: "-30s", x0: "6vw" },
  { big: false, top: "21%", dur: "86s", delay: "-60s", x0: "62vw" },
  { big: true, top: "30%", dur: "150s", delay: "-100s", x0: "34vw" },
  { big: false, top: "4%", dur: "100s", delay: "-15s", x0: "84vw" },
];

const PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(hash01(i, 11) * 100).toFixed(2)}%`,
  dur: `${(7 + hash01(i, 12) * 6).toFixed(2)}s`,
  delay: `${(-hash01(i, 13) * 12).toFixed(2)}s`,
}));

const SUN_POS: Record<DayPhase, { left: string; top: string }> = {
  dawn: { left: "16%", top: "30%" },
  day: { left: "72%", top: "11%" },
  sunset: { left: "80%", top: "33%" },
  night: { left: "74%", top: "9%" },
};

const WALK_SPEED = 14; // wp/s

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const nowMs = () => Date.now();
const roll = () => Math.random();
const REST_MOOD: CompanionMood = "idle";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function objStyle(sprite: WorldSprite, x: number, feet: number, z: number): CSSProperties {
  return {
    left: wp(x - sprite.w / 2),
    bottom: wp(feet),
    width: wp(sprite.w),
    height: wp(sprite.h),
    zIndex: z,
    backgroundImage: `url(${sprite.url})`,
  };
}

interface Float {
  id: number;
  text: string;
}

interface Bubble {
  id: number;
  text: string;
  align: "start" | "center" | "end";
}

/**
 * 로그인 홈을 화면 가득 채우는 콩룡 마을.
 * 하늘(한국 시간의 새벽·낮·노을·밤), 언덕과 땅, 집과 퀘스트 게시판, 상점에서 산 소품이 있고
 * 콩룡이 땅 위를 콩콩 산책한다. 누르면 쓰다듬고, 콩알로 산 간식을 먹이면 경험치가 올라 진화한다.
 */
export default function PixelWorld(props: PixelWorldProps) {
  const { userName, greeting, sleepy, phase, album, todaySnackCount, study } = props;
  const def = getCompanionDefinition(props.view.characterId);

  const [view, setView] = useState(props.view);
  const [nickname, setNickname] = useState(props.view.nickname);
  const [wallet, setWallet] = useState(props.wallet);
  const [inventory, setInventory] = useState(props.inventory);
  const [asleep, setAsleep] = useState(sleepy);
  const [mood, setMood] = useState<CompanionMood>(sleepy ? "sleep" : REST_MOOD);
  const [pos, setPos] = useState(() => ({
    x: sleepy ? FIXED_PLACEMENTS.house.x + 24 : Math.round((WALK_RANGE.min + WALK_RANGE.max) / 2),
    ms: 0,
    walking: false,
    facing: "right" as "left" | "right",
  }));
  const [bubble, setBubble] = useState<Bubble | null>({ id: 0, text: greeting, align: "center" });
  const [hearts, setHearts] = useState<{ id: number; dx: number; size: number }[]>([]);
  const [floats, setFloats] = useState<Float[]>([]);
  const [treatShow, setTreatShow] = useState<{ id: number; treat: TreatId } | null>(null);
  const [pokes, setPokes] = useState(0);
  const [feedOpen, setFeedOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>("treat");
  const [shopMessage, setShopMessage] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [evolution, setEvolution] = useState<Evolution | null>(null);
  const [fresh, setFresh] = useState<DecorationId | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.view.nickname);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [pending, startTransition] = useTransition();

  const rootRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  // 산책·말풍선 계산에 쓰는 값(렌더링에는 쓰지 않는다)
  const ctl = useRef({
    x: pos.x,
    range: { min: WALK_RANGE.min as number, max: WALK_RANGE.max as number },
    busyUntil: Number.POSITIVE_INFINITY,
    timers: new Set<number>(),
    mood: 0,
  });

  const later = useCallback((fn: () => void, ms: number) => {
    const timers = ctl.current.timers;
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }, []);

  useEffect(() => {
    const c = ctl.current;
    // 첫 인사를 하는 동안은 제자리에 서 있다.
    c.busyUntil = Date.now() + 6000;
    return () => {
      c.timers.forEach((id) => window.clearTimeout(id));
      c.timers.clear();
      window.clearTimeout(c.mood);
    };
  }, []);

  // 첫 인사 말풍선은 잠시 뒤 접는다.
  useEffect(() => {
    const id = window.setTimeout(() => setBubble((b) => (b && b.id === 0 ? null : b)), 7000);
    return () => window.clearTimeout(id);
  }, []);

  // 좁은 화면에서는 마을을 옆으로 밀어 둘러본다: 처음에는 가운데를 보여 주고, 콩룡은 보이는 곳 안에서만 산책한다.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const root = rootRef.current;
    if (!scroller || !root) return;
    const measure = () => {
      const px = parseFloat(getComputedStyle(root).getPropertyValue("--px")) || 3;
      const stageW = STAGE_WIDTH * px;
      const landW = Math.max(scroller.clientWidth, stageW);
      const stageLeft = (landW - stageW) / 2;
      const visMin = (scroller.scrollLeft - stageLeft) / px;
      const visMax = (scroller.scrollLeft + scroller.clientWidth - stageLeft) / px;
      const min = Math.max(WALK_RANGE.min, Math.ceil(visMin + 22));
      const max = Math.min(WALK_RANGE.max, Math.floor(visMax - 22));
      ctl.current.range = min < max ? { min, max } : { min: WALK_RANGE.min, max: WALK_RANGE.max };
    };
    scroller.scrollLeft = Math.max(0, (scroller.scrollWidth - scroller.clientWidth) / 2);
    measure();
    let frame = 0;
    const onChange = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    scroller.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, []);

  // 산책: 잠깐 쉬었다가 보이는 범위 안의 다른 곳으로 콩콩 걸어간다(움직임 줄이기 설정이면 제자리).
  useEffect(() => {
    if (asleep || prefersReducedMotion()) return;
    let timer = 0;
    const step = () => {
      const c = ctl.current;
      const now = Date.now();
      if (now < c.busyUntil || document.hidden) {
        timer = window.setTimeout(step, 900);
        return;
      }
      const { min, max } = c.range;
      let target = c.x;
      if (c.x < min || c.x > max) {
        target = Math.round(min + (max - min) * (0.3 + Math.random() * 0.4));
      } else {
        for (let i = 0; i < 6 && Math.abs(target - c.x) < 18; i++) {
          target = Math.round(min + Math.random() * (max - min));
        }
      }
      const ms = Math.round((Math.abs(target - c.x) / WALK_SPEED) * 1000);
      const facing: "left" | "right" = target < c.x ? "left" : "right";
      c.x = target;
      setPos({ x: target, ms, walking: ms > 0, facing });
      timer = window.setTimeout(() => {
        setPos((p) => ({ ...p, walking: false }));
        timer = window.setTimeout(step, 2600 + Math.random() * 4200);
      }, ms);
    };
    timer = window.setTimeout(step, 2400);
    return () => window.clearTimeout(timer);
  }, [asleep]);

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

  /** 걷던 것을 멈추고 ms 동안 그 자리에 서 있게 한다. */
  const hold = (ms: number) => {
    const c = ctl.current;
    c.busyUntil = Math.max(c.busyUntil, nowMs() + ms);
    setPos((p) => (p.walking ? { ...p, walking: false, ms: 0 } : p));
  };

  const say = (text: string, ms = 4200) => {
    const c = ctl.current;
    const span = c.range.max - c.range.min;
    const align = c.x < c.range.min + span * 0.25 ? "start" : c.x > c.range.max - span * 0.25 ? "end" : "center";
    const id = ++seq.current;
    setBubble({ id, text, align });
    later(() => setBubble((b) => (b && b.id === id ? null : b)), ms);
  };

  const react = (next: CompanionMood, ms: number) => {
    setMood(next);
    window.clearTimeout(ctl.current.mood);
    ctl.current.mood = window.setTimeout(() => setMood(REST_MOOD), ms);
  };

  const spawnHearts = (count: number) => {
    if (prefersReducedMotion()) return;
    const born = Array.from({ length: count }, (_, i) => ({
      id: ++seq.current,
      dx: Math.round((roll() - 0.5) * 48) + (i - (count - 1) / 2) * 14,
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

  const pet = () => {
    hold(3000);
    if (asleep) {
      setAsleep(false);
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
    hold(3500);
    if (asleep) setAsleep(false);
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
      setInventory((inv) => ({ ...inv, treats: { ...inv.treats, [treatId]: res.remaining } }));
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
      if (g.evolved) {
        later(() => setEvolution(buildEvolution(def.id, nickname, g.previousStage, g.stage)), 1300);
      }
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
          ? `${josa(item.name, "을/를")} 샀어요! ‘간식’ 버튼으로 먹여 보세요.`
          : item.kind === "decoration"
            ? `${josa(item.name, "을/를")} 마을에 놓았어요!`
            : `${item.name} 테마로 바뀌었어요!`;
      setShopMessage({ text, tone: "ok" });
      if (item.kind === "decoration") setFresh(item.id);
      if (item.kind !== "treat") {
        hold(2500);
        react("celebrate", 1800);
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
      setShopMessage({ text: placed ? `${josa(name, "을/를")} 다시 놓았어요.` : `${josa(name, "을/를")} 창고에 넣었어요.`, tone: "ok" });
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
      setView((v) => ({ ...v, nickname: res.nickname }));
      setEditing(false);
      setRenameError(null);
      hold(3000);
      say(`이제 제 이름은 ${josa(res.nickname, "이에요/예요")}! 마음에 쏙 들어요 ♥`);
      react("love", 1800);
      spawnHearts(2);
    });
  };

  const closeEvolution = useCallback(() => setEvolution(null), []);

  const theme = THEME_SPRITES[inventory.theme];
  const night = phase === "night";
  const lit = phase !== "day";
  const ownedTreats = TREATS.filter((t) => inventory.treats[t.id] > 0);
  const treatCount = ownedTreats.reduce((n, t) => n + inventory.treats[t.id], 0);
  const placed = (id: DecorationId) => inventory.decorations[id].placed;
  const sunSprite = night ? WORLD_SPRITES.moon : WORLD_SPRITES.sun;
  const particle = inventory.theme === "sakura" ? "#ffc4da" : inventory.theme === "snow" ? "#ffffff" : null;
  const balloon = DECORATION_PLACEMENTS.balloon;
  const shownMood: CompanionMood = asleep ? "sleep" : mood;

  return (
    <section
      ref={rootRef}
      className="village"
      data-phase={phase}
      aria-labelledby="village-title"
    >
      {/* 해 질 녘·밤에 땅과 소품을 물들이는 색 필터(곱하기) */}
      <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
        <filter id="village-tint-dawn" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.93 0 0 0 0  0 0.88 0 0 0  0 0 1 0 0  0 0 0 1 0" />
        </filter>
        <filter id="village-tint-sunset" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 0.84 0 0 0  0 0 0.76 0 0  0 0 0 1 0" />
        </filter>
        <filter id="village-tint-night" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.46 0 0 0 0  0 0.5 0 0 0  0 0 0.8 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      {/* 하늘 */}
      <div className="village-sky" aria-hidden="true" />
      {(night || phase === "dawn") &&
        STARS.map((s, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="village-star"
            data-big={s.big}
            style={{ left: s.left, top: s.top, opacity: phase === "dawn" ? 0.45 : 1, "--dur": s.dur, "--delay": s.delay } as CSSProperties}
          />
        ))}
      <span
        aria-hidden="true"
        className="village-sprite"
        style={{
          ...SUN_POS[phase],
          width: wp(sunSprite.w),
          height: wp(sunSprite.h),
          backgroundImage: `url(${sunSprite.url})`,
        }}
      />
      {CLOUDS.map((c, i) => {
        const sp = c.big ? WORLD_SPRITES.cloudBig : WORLD_SPRITES.cloudSmall;
        return (
          <span
            key={i}
            aria-hidden="true"
            className="village-sprite village-cloud village-dim"
            style={
              {
                top: c.top,
                width: wp(sp.w),
                height: wp(sp.h),
                backgroundImage: `url(${sp.url})`,
                opacity: night ? 0.55 : 0.95,
                "--dur": c.dur,
                "--delay": c.delay,
                "--x0": c.x0,
              } as CSSProperties
            }
          />
        );
      })}

      {/* 땅: 좁은 화면에서는 옆으로 밀어서 둘러본다 */}
      <div ref={scrollerRef} className="village-scroller">
        <div className="village-land" style={{ "--stage-w": STAGE_WIDTH } as CSSProperties}>
          <div className="village-tinted">
            <span
              aria-hidden="true"
              className="village-strip"
              style={{ bottom: wp(GROUND_HEIGHT + 14), height: wp(theme.far.h), backgroundImage: `url(${theme.far.url})`, backgroundSize: `${wp(theme.far.w)} ${wp(theme.far.h)}` }}
            />
            <span
              aria-hidden="true"
              className="village-strip"
              style={{ bottom: wp(GROUND_HEIGHT - 2), height: wp(theme.near.h), backgroundImage: `url(${theme.near.url})`, backgroundSize: `${wp(theme.near.w)} ${wp(theme.near.h)}` }}
            />
            <span
              aria-hidden="true"
              className="village-strip"
              style={{
                bottom: 0,
                height: wp(GROUND_HEIGHT),
                backgroundImage: `url(${theme.ground.url})`,
                backgroundSize: `${wp(theme.ground.w)} ${wp(theme.ground.h)}`,
                backgroundRepeat: "repeat",
              }}
            />
            <span
              aria-hidden="true"
              className="village-strip"
              style={{ bottom: wp(GROUND_HEIGHT - 1), height: wp(theme.edge.h), backgroundImage: `url(${theme.edge.url})`, backgroundSize: `${wp(theme.edge.w)} ${wp(theme.edge.h)}` }}
            />

            <div className="village-stage">
              <span aria-hidden="true" className="village-obj" style={objStyle(theme.tree, FIXED_PLACEMENTS.treeLeft.x, ROWS.back.feet, ROWS.back.z)} />
              <button
                type="button"
                className="village-obj"
                onClick={() => setAlbumOpen(true)}
                aria-label={`${nickname}의 집: 성장 앨범 열기`}
                title="성장 앨범"
                style={objStyle(WORLD_SPRITES.house, FIXED_PLACEMENTS.house.x, ROWS.back.feet, ROWS.back.z)}
              />
              <span aria-hidden="true" className="village-obj" style={objStyle(theme.bush, FIXED_PLACEMENTS.bush.x, ROWS.back.feet, ROWS.back.z)} />
              <a
                href="#quest-board"
                className="village-obj"
                aria-label="퀘스트 게시판으로 내려가기"
                title="퀘스트 게시판"
                style={objStyle(WORLD_SPRITES.board, FIXED_PLACEMENTS.board.x, ROWS.back.feet, ROWS.back.z)}
              />
              <span aria-hidden="true" className="village-obj" style={objStyle(theme.tree, FIXED_PLACEMENTS.treeRight.x, ROWS.back.feet + 2, ROWS.back.z)} />

              {DECORATIONS.map((d) => {
                const at = DECORATION_PLACEMENTS[d.id];
                if (at.row === "sky" || !placed(d.id)) return null;
                const row = ROWS[at.row];
                return (
                  <span
                    key={d.id}
                    aria-hidden="true"
                    className={`village-obj ${fresh === d.id ? "village-obj-new" : ""}`}
                    style={objStyle(DECORATION_SPRITES[d.id], at.x, row.feet, row.z)}
                  />
                );
              })}
            </div>
          </div>

          {/* 불빛과 콩룡(어둠 필터 위) */}
          <div className="village-stage">
            {night && (
              <span
                aria-hidden="true"
                className="village-light village-sprite"
                style={objStyle(WORLD_SPRITES.houseLight, FIXED_PLACEMENTS.house.x, ROWS.back.feet, 4)}
              />
            )}
            {lit && placed("lamp") && (
              <span
                aria-hidden="true"
                className="village-light village-sprite village-glow"
                style={objStyle(WORLD_SPRITES.lampGlow, DECORATION_PLACEMENTS.lamp.x, ROWS.middle.feet + 22, 4)}
              />
            )}

            <div
              className="village-actor"
              data-facing={pos.facing}
              data-walking={pos.walking}
              style={{ left: wp(pos.x), bottom: wp(ROWS.walk.feet), "--walk-ms": `${pos.ms}ms` } as CSSProperties}
            >
              {bubble && (
                <p key={bubble.id} className="village-bubble companion-pop" data-align={bubble.align}>
                  <span className="village-name">{nickname}</span>
                  <br />
                  {bubble.text}
                </p>
              )}
              <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[20%] z-[8]">
                {hearts.map((h) => (
                  <span key={h.id} className="companion-heart absolute -translate-x-1/2" style={{ "--heart-dx": `${h.dx}px` } as CSSProperties}>
                    <PixelHeart size={h.size} />
                  </span>
                ))}
              </span>
              {floats.map((f) => (
                <span key={f.id} aria-hidden="true" className="village-float" data-show="true">
                  {f.text}
                </span>
              ))}
              {treatShow && (
                <span key={treatShow.id} aria-hidden="true" className="village-treat" data-show="true">
                  <TreatIcon id={treatShow.treat} scale={2} />
                </span>
              )}
              <div className="village-actor-body">
                <button
                  type="button"
                  onClick={pet}
                  className="village-actor-hit"
                  aria-label={asleep ? `${nickname} 깨우기` : `${nickname} 쓰다듬기`}
                >
                  <PixelSprite
                    className="village-actor-sprite"
                    spriteUrl={view.spriteUrl}
                    mood={shownMood}
                    unit="var(--px)"
                    alt={`${nickname}(${view.stageName})`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 하늘에 뜬 열기구 */}
      {placed("balloon") && (
        <span
          aria-hidden="true"
          className={`village-sprite village-balloon village-dim ${fresh === "balloon" ? "village-obj-new" : ""}`}
          style={{
            left: `calc(50% + var(--px) * ${balloon.x - STAGE_WIDTH / 2 - DECORATION_SPRITES.balloon.w / 2})`,
            bottom: `min(calc(var(--px) * 130), calc(100% - var(--px) * 64))`,
            width: wp(DECORATION_SPRITES.balloon.w),
            height: wp(DECORATION_SPRITES.balloon.h),
            backgroundImage: `url(${DECORATION_SPRITES.balloon.url})`,
            zIndex: 1,
          }}
        />
      )}

      {/* 테마 날씨: 벚꽃잎·눈 */}
      {particle &&
        PARTICLES.map((p, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="village-particle"
            style={{ left: p.left, background: particle, "--dur": p.dur, "--delay": p.delay } as CSSProperties}
          />
        ))}

      {/* 왼쪽 위: 제목과 이름표 */}
      <div className="village-hud left-2 top-2 flex max-w-[calc(100%-1rem)] flex-col items-start gap-1 sm:left-4 sm:top-4 sm:max-w-[22rem]">
        <p className="px-kicker">내 학습 허브</p>
        <h1 id="village-title" className="px-title max-w-[calc(100vw-9.5rem)] sm:max-w-full">
          {userName}님의 콩룡 마을
        </h1>
        <div className="px-panel mt-1 w-[17.5rem] max-w-[calc(100vw-2.5rem)] px-3 py-2">
          {editing ? (
            <form onSubmit={submitRename} className="flex flex-col gap-1">
              <label htmlFor="village-nickname">새 이름(최대 {NICKNAME_MAX}자)</label>
              <div className="flex items-center gap-1">
                <input
                  id="village-nickname"
                  ref={inputRef}
                  value={draft}
                  maxLength={NICKNAME_MAX * 2}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(false);
                  }}
                  className="px-input w-0 flex-1"
                />
                <button type="submit" disabled={pending} className="px-btn px-btn-mint px-btn-sm">
                  저장
                </button>
                <button type="button" onClick={() => setEditing(false)} className="px-btn px-btn-sm">
                  취소
                </button>
              </div>
              <p className={renameError ? "text-[#c4455e]" : "text-[var(--ink-soft)]"} role={renameError ? "alert" : undefined}>
                {renameError ?? `비워 두면 기본 이름 ‘${def.defaultNickname}’로 돌아가요.`}
              </p>
            </form>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="px-badge">Lv.{view.level}</span>
                <span className="min-w-0 flex-1 truncate">{nickname}</span>
                <button type="button" onClick={startEditing} className="px-btn px-btn-sm" aria-label={`${nickname} 이름 짓기`} title="이름 짓기">
                  <UiIcon name="pencil" scale={1} />
                </button>
              </div>
              <p className="mt-0.5 text-[var(--ink-soft)]">
                {view.stageName} · STAGE {view.stage}/{view.totalStages}
              </p>
              <div
                className="px-bar mt-1.5"
                role="progressbar"
                aria-label="다음 레벨까지 진행률"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={view.levelPct}
                style={{ "--fill": view.accentColor } as CSSProperties}
              >
                <span style={{ width: `${Math.max(4, view.levelPct)}%` }} />
              </div>
              <p className="mt-1 flex justify-between gap-2 text-[var(--ink-soft)]">
                <span>{view.xp.toLocaleString("ko-KR")} XP</span>
                <span>{view.isMaxLevel ? "MAX" : `다음 레벨까지 ${view.xpToNextLevel.toLocaleString("ko-KR")}`}</span>
              </p>
              {view.nextStageName && (
                <p className="text-[var(--ink-soft)]">
                  다음 모습 <span className="text-[var(--ink)]">{view.nextStageName}</span> · Lv.{view.nextStageLevel}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* 오른쪽 위: 콩알 지갑 */}
      <div className="village-hud right-2 top-2 sm:right-4 sm:top-4">
        <button type="button" onClick={() => openShop("treat")} className="px-btn px-btn-gold flex-col !items-end !gap-0 px-3 py-1.5" aria-label={`${COIN_NAME} ${wallet.balance}개, 상점 열기`}>
          <span className="inline-flex items-center gap-1.5">
            <CoinIcon scale={2} />
            <span className="text-[24px] leading-none">{formatCoins(wallet.balance)}</span>
          </span>
          <span className="text-[var(--ink-soft)]">
            {COIN_NAME}
            {wallet.todayEarned > 0 ? ` · 오늘 +${formatCoins(wallet.todayEarned)}` : ""}
          </span>
        </button>
      </div>

      {/* 간식 고르기 */}
      {feedOpen && (
        <div
          role="dialog"
          aria-label="먹일 간식 고르기"
          className="village-hud px-panel bottom-[5.5rem] left-1/2 w-[min(26rem,calc(100%-1.5rem))] -translate-x-1/2 p-2.5"
        >
          {ownedTreats.length > 0 ? (
            <>
              <p className="mb-1.5">어떤 간식을 줄까요?</p>
              <ul className="flex flex-wrap gap-1">
                {ownedTreats.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => feed(t.id)}
                      className="px-btn px-btn-sm flex-col !gap-0.5"
                      aria-label={`${t.name} 먹이기, ${inventory.treats[t.id]}개 있음, 경험치 ${t.xp}`}
                    >
                      <TreatIcon id={t.id} scale={2} />
                      <span>
                        {t.name} ×{inventory.treats[t.id]}
                      </span>
                      <span className="text-[#2f7a5f]">+{t.xp} XP</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>가진 간식이 없어요. 문제를 풀어 모은 {josa(COIN_NAME, "(으)로")} 상점에서 사 올까요?</p>
          )}
          <div className="mt-1.5 flex justify-end gap-1">
            <button type="button" className="px-btn px-btn-gold px-btn-sm" onClick={() => openShop("treat")}>
              <UiIcon name="bag" scale={1} /> 상점
            </button>
            <button type="button" className="px-btn px-btn-sm" onClick={() => setFeedOpen(false)}>
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 아래: 행동 버튼 */}
      <nav aria-label="마을에서 할 일" className="village-hud bottom-2 left-1/2 flex -translate-x-1/2 items-end gap-0 sm:bottom-4 sm:gap-1">
        <button type="button" onClick={pet} className="px-btn px-btn-pink flex-col !gap-0.5 !px-2 sm:flex-row sm:!gap-1.5 sm:!px-3">
          <UiIcon name="heart" scale={2} />
          <span>{asleep ? "깨우기" : "쓰다듬기"}</span>
        </button>
        <button
          type="button"
          onClick={() => setFeedOpen((o) => !o)}
          aria-expanded={feedOpen}
          className="px-btn px-btn-mint flex-col !gap-0.5 !px-2 sm:flex-row sm:!gap-1.5 sm:!px-3"
        >
          <TreatIcon id="apple" scale={2} />
          <span>간식{treatCount > 0 ? ` ${treatCount}` : ""}</span>
        </button>
        <button type="button" onClick={() => openShop("treat")} className="px-btn px-btn-gold flex-col !gap-0.5 !px-2 sm:flex-row sm:!gap-1.5 sm:!px-3">
          <UiIcon name="bag" scale={2} />
          <span>상점</span>
        </button>
        <button type="button" onClick={() => setAlbumOpen(true)} className="px-btn px-btn-sky flex-col !gap-0.5 !px-2 sm:flex-row sm:!gap-1.5 sm:!px-3">
          <UiIcon name="book" scale={2} />
          <span>앨범</span>
        </button>
        <Link href={study.href} className="px-btn flex-col !gap-0.5 !px-2 sm:flex-row sm:!gap-1.5 sm:!px-3">
          <UiIcon name="pencil" scale={2} />
          <span>{study.label}</span>
        </Link>
      </nav>

      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>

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
      <AlbumDialog
        open={albumOpen}
        onClose={() => setAlbumOpen(false)}
        album={album}
        view={view}
        nickname={nickname}
        todaySnackCount={todaySnackCount}
      />
      {evolution && <EvolutionScene evolution={evolution} onClose={closeEvolution} pixel />}
    </section>
  );
}
