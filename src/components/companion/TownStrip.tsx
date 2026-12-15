"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { REWARD_KINDS, josa, type RewardSourceKind } from "@/lib/companion/rules";
import type { DecorationId } from "@/lib/companion/shop";
import { SEASON_HILLS, SKY_SPRITES } from "@/lib/companion/world";
import {
  LANE_MAX,
  LANE_MIN,
  ROAD_SPRITES,
  SKY_STRIPS,
  TOWN_HEIGHT,
  TOWN_SCALE,
  TOWN_SPRITES,
  VILLAGER_FRAMES,
  townHash,
  villagerLine,
  type TownPlan,
  type TownProp,
  type TownSprite,
  type TownTalkContext,
  type TownVillager,
  type VillagerFrame,
} from "@/lib/companion/town";

// 콩룡 마을(내 학습 허브 카드 위쪽의 가로로 긴 도트 마을).
//
// 겹치는 순서: 하늘(화면에 고정) · 마을(가로로 밀어 보는 곳: 언덕·길·건물 → 불빛 → 주민·콩룡·꾸러미) · 날씨(화면에 고정).
// 배경(언덕·길·건물·나무)은 한 덩어리로 그리고 새벽·노을·밤에는 SVG 색 필터로 함께 물들인다. 창문 불빛은 그 위에 밝게.
// 주민은 100ms마다 DOM을 직접 움직인다(React 렌더링 없이). 움직임 줄이기 설정에서는 모두 제자리에 멈춰 있다.

const S = TOWN_SCALE;
const TICK_MS = 100;
const WALK = 0.55;
const HOME = -1;

// 사용자 동작·타이머·효과 안에서만 부른다(렌더링 중에는 쓰지 않는다).
const roll = () => Math.random();
const clock = () => performance.now();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** 하늘에서 내려오는 간식 꾸러미(문제를 처음 맞혀 받은 보상 하나) */
export interface TownParcel {
  id: string;
  kind: RewardSourceKind;
  field: string;
  xp: number;
  /** 받은 시각(ISO) */
  at: string;
  /** 오늘(한국 시간) 받았다 */
  today: boolean;
}

interface Bean {
  v: TownVillager;
  x: number;
  feet: number;
  lane: number;
  dir: 1 | -1;
  mode: "walk" | "act" | "inside" | "held" | "fall";
  target: number;
  /** 가는 곳·머무는 곳(pois 번호, HOME은 집, null은 산책) */
  poi: number | null;
  act: "idle" | "work" | "sit";
  until: number;
  vy: number;
  /** 들고 있는 꾸러미 / 주우러 가는 꾸러미 */
  carry: string | null;
  fetch: string | null;
  speakOnLand: boolean;
  frame: VillagerFrame;
  hidden: boolean;
  t: number;
}

interface Parcel {
  id: string;
  kind: number;
  xp: number;
  field: string;
  x: number;
  feet: number;
  mode: "fall" | "ground" | "carried";
  carrier: number | null;
  sway: number;
}

interface Sim {
  beans: Map<number, Bean>;
  parcels: Map<string, Parcel>;
  drag: { id: number; pointer: number; moved: boolean; sx: number; sy: number } | null;
  bubble: { id: number; until: number } | null;
  ticks: number;
  running: boolean;
}

type Effect = { id: number; x: number; feet: number; text: string; big: boolean };

function frameIndex(frame: VillagerFrame): number {
  return VILLAGER_FRAMES.indexOf(frame);
}

function beanTransform(x: number, feet: number, dir: number): string {
  return `translate3d(${(x - 4.5) * S}px, ${-feet * S}px, 0) scaleX(${dir})`;
}

function beanBackground(frame: VillagerFrame, bean: number): string {
  const sp = TOWN_SPRITES.villagers;
  return `${-frameIndex(frame) * sp.w * S}px ${-bean * sp.h * S}px`;
}

function beanZ(feet: number, held = false): number {
  return held ? 400 : Math.round(100 - feet * 4) + 1;
}

/** 그림 하나를 마을 가운데 기준으로 놓는 스타일 */
function spriteStyle(sp: TownSprite, x: number, feet: number, frame = 0, z?: number): CSSProperties {
  return {
    left: `calc(50% + ${x * S}px)`,
    bottom: feet * S,
    width: sp.w * S,
    height: sp.h * S,
    zIndex: z,
    backgroundImage: `url(${sp.url})`,
    backgroundSize: `${sp.w * sp.frames * S}px ${sp.h * S}px`,
    backgroundPosition: `${-frame * sp.w * S}px 0`,
  };
}

function propStyle(p: TownProp, frame = p.frame): CSSProperties {
  return spriteStyle(TOWN_SPRITES[p.sprite], p.x, p.feet, frame, p.z);
}

function stripStyle(sp: { url: string; w: number; h: number }, bottom: number): CSSProperties {
  return {
    bottom: bottom * S,
    height: sp.h * S,
    backgroundImage: `url(${sp.url})`,
    backgroundSize: `${sp.w * S}px ${sp.h * S}px`,
  };
}

/** 처음 그릴 때(서버·브라우저가 같은 값) 주민이 서 있는 자리 */
function initialBean(plan: TownPlan, v: TownVillager): { x: number; feet: number; hidden: boolean; frame: VillagerFrame; dir: 1 | -1 } {
  const night = plan.phase === "night";
  if (night && !v.nightOwl) return { x: v.homeX, feet: v.lane, hidden: true, frame: "idle", dir: 1 };
  if (night) {
    const spot = plan.pois.filter((p) => p.kind === (v.id === 0 ? "log" : "fire"))[0];
    if (spot) return { x: spot.x, feet: spot.feet ?? v.lane, hidden: false, frame: spot.act === "sit" ? "sit" : "idle", dir: spot.x < plan.campfireX ? 1 : -1 };
  }
  const job = plan.pois[v.job];
  const frame: VillagerFrame = job?.act === "sit" && job.x === v.x ? "sit" : job?.act === "work" ? "work-a" : "idle";
  const feet = job?.act === "sit" && job.x === v.x ? (job.feet ?? v.lane) : v.lane;
  return { x: v.x, feet, hidden: false, frame, dir: townHash(v.id, 7) < 0.5 ? 1 : -1 };
}

const STARS = Array.from({ length: 26 }, (_, i) => ({
  left: `${(2 + townHash(i, 1) * 96).toFixed(1)}%`,
  top: `${(4 + townHash(i, 2) * 46).toFixed(1)}%`,
  big: i % 6 === 0,
  delay: `${(-townHash(i, 3) * 3).toFixed(2)}s`,
}));

const CLOUDS = Array.from({ length: 5 }, (_, i) => ({
  big: i % 2 === 0,
  top: `${(6 + townHash(i, 11) * 26).toFixed(1)}%`,
  x0: `${(4 + townHash(i, 14) * 84).toFixed(1)}%`,
  dur: `${(70 + townHash(i, 12) * 50).toFixed(0)}s`,
  delay: `${(-townHash(i, 13) * 110).toFixed(1)}s`,
}));

const DROPS = Array.from({ length: 44 }, (_, i) => ({
  left: `${(townHash(i, 21) * 100).toFixed(1)}%`,
  dur: `${(0.55 + townHash(i, 22) * 0.35).toFixed(2)}s`,
  delay: `${(-townHash(i, 23) * 2).toFixed(2)}s`,
  slow: `${(5 + townHash(i, 24) * 5).toFixed(2)}s`,
  slowDelay: `${(-townHash(i, 25) * 10).toFixed(2)}s`,
}));

const FIREWORKS = [
  { left: "22%", top: "18%", color: "#ffd36e", delay: "0s" },
  { left: "54%", top: "10%", color: "#ff9ec7", delay: "-1.3s" },
  { left: "80%", top: "22%", color: "#9fe0ff", delay: "-2.4s" },
];

/** 해·달 자리(좁은 화면에서도 오른쪽 위 이름표에 가리지 않게) */
const SUN_POS = {
  dawn: { left: "10%", top: "48%" },
  day: { left: "min(72%, calc(100% - 172px))", top: "9%" },
  sunset: { left: "86%", top: "40%" },
  night: { left: "min(80%, calc(100% - 164px))", top: "9%" },
} as const;

type Edges = { any: boolean; left: boolean; right: boolean };
const NO_EDGES: Edges = { any: false, left: false, right: false };

/** 마을을 더 밀어 볼 수 있는 쪽 */
function readEdges(box: HTMLElement): Edges {
  const any = box.scrollWidth > box.clientWidth + 4;
  return {
    any,
    left: any && box.scrollLeft > 4,
    right: any && box.scrollLeft + box.clientWidth < box.scrollWidth - 4,
  };
}

/** 픽셀 화살표(왼쪽을 가리킨다. 오른쪽은 뒤집어서 쓴다) */
const PAN_ARROW = "M3 0h1v1h-1zM2 1h2v1h-2zM1 2h3v1h-3zM0 3h4v1h-4zM1 4h3v1h-3zM2 5h2v1h-2zM3 6h1v1h-1z";

/** 상점 소품마다 마을에 놓이는 그림 이름(새로 놓으면 톡 튀어나온다) */
const DECOR_PROPS: Record<DecorationId, (id: string) => boolean> = {
  flowers: (id) => id.startsWith("flowers-"),
  mushrooms: (id) => id.startsWith("mushroom-"),
  fence: (id) => id.startsWith("fence-"),
  bench: (id) => id === "bench",
  lamp: (id) => id.startsWith("lamp-"),
  pond: (id) => id === "pond",
  swing: (id) => id === "swing",
  telescope: (id) => id === "telescope",
  balloon: () => false,
};

export interface TownStripProps {
  plan: TownPlan;
  talk: TownTalkContext;
  parcels: TownParcel[];
  /** 사용자마다 다른 localStorage 이름(본 꾸러미·지은 건물) */
  storageKey: string;
  /** 마을 광장에 서는 콩룡(누르면 쓰다듬기) */
  kong: ReactNode;
  /** 방금 상점에서 놓은 소품 */
  fresh: DecorationId | null;
  /** 새 건물·배달 같은 소식(화면 읽기 프로그램에 알린다) */
  onNews?: (text: string) => void;
  label: string;
  /** 위쪽 모서리에 겹쳐 보여 줄 배지 */
  badges?: ReactNode;
}

export default function TownStrip({ plan, talk, parcels, storageKey, kong, fresh, onNews, label, badges }: TownStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const beanEls = useRef(new Map<number, HTMLSpanElement>());
  const parcelEls = useRef(new Map<string, HTMLSpanElement>());
  const animEls = useRef(new Map<string, { el: HTMLSpanElement; sp: TownSprite; frames: number }>());
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const planRef = useRef(plan);
  const talkRef = useRef(talk);
  const onNewsRef = useRef(onNews);
  const sim = useRef<Sim>({ beans: new Map(), parcels: new Map(), drag: null, bubble: null, ticks: 0, running: false });
  const pan = useRef<{ x: number; left: number; pointer: number } | null>(null);
  const seq = useRef(0);
  const [bubble, setBubble] = useState<{ key: number; text: string } | null>(null);
  const [liveParcels, setLiveParcels] = useState<{ id: string; kind: number }[]>([]);
  const [effects, setEffects] = useState<Effect[]>([]);
  const [edges, setEdges] = useState<Edges>(NO_EDGES);
  const syncEdges = () => {
    const box = scrollRef.current;
    if (!box) return;
    const next = readEdges(box);
    setEdges((prev) => (prev.any === next.any && prev.left === next.left && prev.right === next.right ? prev : next));
  };

  // ─── 주민 상태 맞추기(마을이 자라면 새 주민이 숲에서 걸어 들어온다) ───
  useLayoutEffect(() => {
    planRef.current = plan;
    talkRef.current = talk;
    onNewsRef.current = onNews;
    const s = sim.current;
    const first = s.beans.size === 0;
    const ids = new Set(plan.villagers.map((v) => v.id));
    for (const id of [...s.beans.keys()]) if (!ids.has(id)) s.beans.delete(id);
    for (const v of plan.villagers) {
      const known = s.beans.get(v.id);
      if (known) {
        known.v = v;
        continue;
      }
      const init = initialBean(plan, v);
      const b: Bean = {
        v,
        x: init.x,
        feet: init.feet,
        lane: v.lane,
        dir: init.dir,
        mode: init.hidden ? "inside" : "act",
        target: init.x,
        poi: init.hidden ? HOME : null,
        act: init.frame === "sit" ? "sit" : init.frame === "work-a" ? "work" : "idle",
        until: init.hidden ? Infinity : clock() + 1500 + roll() * 6000,
        vy: 0,
        carry: null,
        fetch: null,
        speakOnLand: false,
        frame: init.frame,
        hidden: init.hidden,
        t: townHash(v.id, 9) * 10,
      };
      if (!first && !prefersReducedMotion()) {
        // 이사 오는 주민: 가까운 숲 끝에서 걸어 들어온다
        const edge = (v.x < 0 ? -1 : 1) * (plan.width / 2 - 6);
        b.x = edge;
        b.mode = "walk";
        b.target = v.x;
        b.poi = v.job;
        b.hidden = false;
      }
      s.beans.set(v.id, b);
      const el = beanEls.current.get(v.id);
      if (el) paintBean(el, b);
    }
  }, [plan, talk, onNews]);

  // ─── 처음 화면: 콩룡이 보이도록 가운데로 ───
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const center = box.scrollWidth / 2 + ((planRef.current.kong.x + planRef.current.campfireX) / 2) * S;
    box.scrollLeft = Math.max(0, center - box.clientWidth / 2);
  }, []);

  // ─── 화면 너비나 마을 크기가 바뀌면 양쪽 화살표를 다시 맞춘다 ───
  useEffect(() => {
    const box = scrollRef.current;
    const world = worldRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const next = readEdges(box);
      setEdges((prev) => (prev.any === next.any && prev.left === next.left && prev.right === next.right ? prev : next));
    });
    ro.observe(box);
    if (world) ro.observe(world);
    return () => ro.disconnect();
  }, []);

  // ─── 움직이기 ───
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const s = sim.current;
    let visible = true;
    const say = (b: Bean, text: string) => {
      s.bubble = { id: b.v.id, until: clock() + 3400 };
      setBubble({ key: ++seq.current, text });
    };
    const addEffect = (x: number, feet: number, text: string, big = false) => {
      const id = ++seq.current;
      setEffects((list) => [...list.slice(-6), { id, x, feet, text, big }]);
      window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), 1700);
    };

    const occupied = (b: Bean, poi: number) => {
      for (const o of s.beans.values()) if (o !== b && o.poi === poi && (o.mode === "act" || o.mode === "walk")) return true;
      return false;
    };

    const choose = (b: Bean, now: number) => {
      const plan = planRef.current;
      const night = plan.phase === "night";
      const pois = plan.pois;
      b.fetch = null;
      if (night && !b.v.nightOwl) {
        b.poi = HOME;
        b.target = b.v.homeX;
        b.mode = "walk";
        return;
      }
      const ok = (i: number) => {
        const p = pois[i];
        if (!p) return false;
        if (p.when === "night" && !night) return false;
        if (p.when === "day" && night) return false;
        if (!p.enter && p.act !== "idle" && occupied(b, i)) return false;
        return true;
      };
      let pick: number | null = null;
      if (night) {
        const spots = pois.map((_, i) => i).filter((i) => ["fire", "log", "stargaze"].includes(pois[i].kind) && ok(i));
        if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
      } else {
        const r = roll();
        if (r < 0.55 && ok(b.v.job)) pick = b.v.job;
        else if (r < 0.85) {
          const spots = pois.map((_, i) => i).filter((i) => i !== b.v.job && ok(i));
          if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
        }
      }
      const half = plan.width / 2 - 8;
      if (pick === null) {
        b.poi = null;
        b.target = Math.max(-half, Math.min(half, b.x + (roll() - 0.5) * 90));
      } else {
        const p = pois[pick];
        b.poi = pick;
        b.target = p.x + (p.act === "idle" && !p.enter ? Math.round((roll() - 0.5) * 10) : 0);
      }
      b.mode = "walk";
      b.until = now;
    };

    const arrive = (b: Bean, now: number) => {
      const plan = planRef.current;
      if (b.fetch) {
        const p = s.parcels.get(b.fetch);
        b.fetch = null;
        if (p && p.mode === "ground") {
          p.mode = "carried";
          p.carrier = b.v.id;
          b.carry = p.id;
          const field = plan.fields.find((f) => f.field === p.field && f.built);
          b.target = field?.door ?? plan.campfireX + (roll() < 0.5 ? -12 : 12);
          b.poi = null;
          b.mode = "walk";
          return;
        }
      }
      if (b.carry) {
        const p = s.parcels.get(b.carry);
        b.carry = null;
        if (p) {
          s.parcels.delete(p.id);
          parcelEls.current.delete(p.id);
          setLiveParcels((list) => list.filter((x) => x.id !== p.id));
          addEffect(b.x, b.feet + 14, `+${p.xp} XP`, p.kind >= 4);
          const field = plan.fields.find((f) => f.field === p.field && f.built);
          if (field) {
            b.mode = "inside";
            b.hidden = true;
            b.poi = null;
            b.until = now + 2500 + roll() * 2500;
            return;
          }
        }
        b.mode = "act";
        b.act = "idle";
        b.until = now + 1500 + roll() * 1500;
        return;
      }
      if (b.poi === HOME) {
        b.mode = "inside";
        b.hidden = true;
        b.until = Infinity;
        return;
      }
      const p = b.poi === null ? null : plan.pois[b.poi];
      if (p?.enter) {
        b.mode = "inside";
        b.hidden = true;
        b.until = now + 6000 + roll() * 8000;
        return;
      }
      b.mode = "act";
      b.act = p?.act ?? "idle";
      if (p?.feet !== undefined) b.feet = p.feet;
      if (p && (p.kind === "fire" || p.kind === "log")) b.dir = plan.campfireX >= b.x ? 1 : -1;
      b.until = now + (b.act === "sit" ? 7000 + roll() * 9000 : b.act === "work" ? 5000 + roll() * 7000 : 2500 + roll() * 5000);
    };

    const assignCarriers = () => {
      for (const p of s.parcels.values()) {
        if (p.mode !== "ground" || p.carrier !== null) continue;
        let best: Bean | null = null;
        for (const b of s.beans.values()) {
          if (b.carry || b.fetch || b.mode === "held" || b.mode === "fall" || b.mode === "inside") continue;
          if (!best || Math.abs(b.x - p.x) < Math.abs(best.x - p.x)) best = b;
        }
        if (!best) continue;
        p.carrier = best.v.id;
        best.fetch = p.id;
        best.poi = null;
        best.mode = "walk";
        best.target = p.x;
        if (best.feet !== best.lane) best.feet = best.lane;
      }
    };

    const tick = () => {
      if (!visible || document.hidden) return;
      const now = clock();
      const plan = planRef.current;
      const night = plan.phase === "night";
      s.ticks++;
      for (const b of s.beans.values()) {
        b.t++;
        switch (b.mode) {
          case "walk": {
            const dx = b.target - b.x;
            // 꾸러미를 주우러 갈 때는 종종걸음, 들고 갈 때도 조금 서두른다
            const hurry = b.fetch !== null;
            const step = hurry ? WALK * 1.8 : b.carry ? WALK * 1.25 : WALK;
            if (b.feet !== b.lane && Math.abs(b.feet - b.lane) > 0.01) b.feet += Math.sign(b.lane - b.feet) * Math.min(0.25, Math.abs(b.lane - b.feet));
            if (Math.abs(dx) <= step) {
              b.x = b.target;
              arrive(b, now);
            } else {
              b.x += Math.sign(dx) * step;
              b.dir = dx > 0 ? 1 : -1;
            }
            const stepFrame = hurry ? b.t % 2 === 0 : Math.floor(b.t / 2) % 2 === 0;
            if (b.mode === "walk") b.frame = b.carry ? (stepFrame ? "carry-a" : "carry-b") : stepFrame ? "walk-a" : "walk-b";
            break;
          }
          case "act": {
            if (b.act === "work") b.frame = Math.floor(b.t / 3) % 2 === 0 ? "work-a" : "work-b";
            else if (b.act === "sit") b.frame = "sit";
            else b.frame = b.t % 38 === 0 ? "blink" : "idle";
            if (now >= b.until || (night && !b.v.nightOwl)) {
              if (b.act === "sit") b.feet = b.lane;
              choose(b, now);
            }
            break;
          }
          case "inside": {
            if (b.until === Infinity && !night) b.until = now + roll() * 8000;
            if (now >= b.until) {
              b.hidden = false;
              b.frame = "idle";
              choose(b, now);
            }
            break;
          }
          case "fall": {
            b.vy += 0.32;
            b.feet -= b.vy;
            b.frame = "held";
            if (b.feet <= b.lane) {
              b.feet = b.lane;
              b.vy = 0;
              b.mode = "act";
              b.act = "idle";
              b.frame = "idle";
              b.until = now + 3200;
              if (b.speakOnLand) {
                b.speakOnLand = false;
                say(b, villagerLine(talkRef.current, b.v, roll()));
              }
            }
            break;
          }
          case "held":
            break;
        }
        const el = beanEls.current.get(b.v.id);
        if (el) paintBean(el, b);
      }

      // 꾸러미: 낙하산으로 천천히 내려와 길에 놓이면 가까운 주민이 주워 건물로 나른다
      for (const p of s.parcels.values()) {
        if (p.mode === "fall") {
          p.feet -= 1.5;
          p.x += Math.sin(now / 420 + p.sway) * 0.18;
          if (p.feet <= LANE_MIN + 1) {
            p.feet = LANE_MIN + 1;
            p.mode = "ground";
          }
        } else if (p.mode === "carried") {
          const c = p.carrier === null ? undefined : s.beans.get(p.carrier);
          if (c) {
            p.x = c.x;
            p.feet = c.feet + 11;
          } else {
            p.mode = "ground";
            p.carrier = null;
          }
        }
        const el = parcelEls.current.get(p.id);
        if (el) {
          el.style.transform = `translate3d(${(p.x - 3.5) * S}px, ${-p.feet * S}px, 0)`;
          el.dataset.mode = p.mode;
        }
      }
      if (s.ticks % 5 === 0) assignCarriers();

      // 모닥불·그네·풍차처럼 칸이 여러 개인 그림
      if (s.ticks % 2 === 0) {
        for (const a of animEls.current.values()) {
          const f = Math.floor(s.ticks / (a.frames === 3 ? 2 : 5)) % a.frames;
          a.el.style.backgroundPosition = `${-f * a.sp.w * S}px 0`;
        }
      }

      // 말풍선은 말하는 주민을 따라간다
      const bub = s.bubble;
      const bubEl = bubbleRef.current;
      if (bub && bubEl) {
        const b = s.beans.get(bub.id);
        if (!b || now > bub.until || b.hidden) {
          s.bubble = null;
          bubEl.dataset.show = "false";
        } else {
          bubEl.dataset.show = "true";
          bubEl.style.transform = `translate3d(calc(${b.x * S}px - 50%), ${-(b.feet + 15) * S}px, 0)`;
        }
      }
    };

    const timer = window.setInterval(tick, TICK_MS);
    const world = worldRef.current;
    const io =
      world && "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            visible = entries.some((e) => e.isIntersecting);
          })
        : null;
    if (io && world) io.observe(world);
    s.running = true;
    return () => {
      window.clearInterval(timer);
      io?.disconnect();
      s.running = false;
    };
  }, []);

  // ─── 간식 꾸러미 배달(지난번 뒤로 받은 보상. 처음이면 오늘 받은 것) ───
  useEffect(() => {
    const seenKey = `${storageKey}:seen`;
    let seen: string | null = null;
    try {
      seen = window.localStorage.getItem(seenKey);
    } catch {
      seen = null;
    }
    const queue = (seen ? parcels.filter((p) => p.at > seen) : parcels.filter((p) => p.today)).sort((a, b) => a.at.localeCompare(b.at)).slice(-6);
    const newest = parcels.reduce((m, p) => (p.at > m ? p.at : m), seen ?? "");
    try {
      if (newest) window.localStorage.setItem(seenKey, newest);
    } catch {
      // 저장할 수 없으면 다음에 한 번 더 배달될 뿐이다
    }
    if (queue.length === 0 || prefersReducedMotion()) return;
    const timers = queue.map((q, i) =>
      window.setTimeout(() => {
        const plan = planRef.current;
        const half = plan.width / 2 - 20;
        const x = Math.max(-half, Math.min(half, plan.campfireX + (roll() - 0.5) * 150));
        const parcel: Parcel = {
          id: q.id,
          kind: Math.max(0, REWARD_KINDS.indexOf(q.kind)),
          xp: q.xp,
          field: q.field,
          x,
          feet: TOWN_HEIGHT + 6,
          mode: "fall",
          carrier: null,
          sway: roll() * 6,
        };
        sim.current.parcels.set(q.id, parcel);
        setLiveParcels((list) => [...list, { id: q.id, kind: parcel.kind }]);
        if (i === 0) onNewsRef.current?.(`하늘에서 간식 꾸러미 ${queue.length}개가 내려와요! 주민들이 받으러 가요.`);
      }, 1200 + i * 1500)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [parcels, storageKey]);

  // ─── 새 건물 축하(지난번에 없던 건물) ───
  useEffect(() => {
    const key = `${storageKey}:built`;
    const ids = plan.props.filter((p) => p.building).map((p) => p.id);
    let prev: string[] | null = null;
    try {
      const raw = window.localStorage.getItem(key);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      prev = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : null;
      window.localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      prev = null;
    }
    if (!prev) return;
    const known = new Set(prev);
    const built = plan.props.filter((p) => p.building && !known.has(p.id));
    if (built.length === 0) return;
    const timer = window.setTimeout(() => {
      for (const p of built) {
        const sp = TOWN_SPRITES[p.sprite];
        const id = ++seq.current;
        setEffects((list) => [...list.slice(-6), { id, x: p.x + sp.w / 2, feet: p.feet + sp.h + 4, text: "뚝딱!", big: true }]);
        window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), 1700);
      }
      const names = [...new Set(built.map((p) => p.name).filter((n): n is string => !!n))];
      if (names.length > 0) onNewsRef.current?.(`뚝딱뚝딱! 마을에 ${josa(names.join(", "), "이/가")} 새로 생겼어요.`);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [plan, storageKey]);

  // ─── 주민 들었다 놓기 ───
  const worldPoint = (clientX: number, clientY: number) => {
    const rect = worldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: (clientX - (rect.left + rect.width / 2)) / S, feet: (rect.bottom - clientY) / S };
  };

  const grab = (e: ReactPointerEvent<HTMLSpanElement>, id: number) => {
    if (prefersReducedMotion() || !sim.current.running) return;
    const s = sim.current;
    const b = s.beans.get(id);
    if (!b || b.hidden || s.drag) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (b.carry) {
      const p = s.parcels.get(b.carry);
      if (p) {
        p.mode = "ground";
        p.carrier = null;
        p.feet = LANE_MIN + 1;
      }
      b.carry = null;
    }
    if (b.fetch) {
      const p = s.parcels.get(b.fetch);
      if (p) p.carrier = null;
      b.fetch = null;
    }
    b.mode = "held";
    b.frame = "held";
    s.drag = { id, pointer: e.pointerId, moved: false, sx: e.clientX, sy: e.clientY };
    const el = beanEls.current.get(id);
    if (el) paintBean(el, b);
  };

  const drag = (e: ReactPointerEvent<HTMLSpanElement>, id: number) => {
    const s = sim.current;
    const d = s.drag;
    if (!d || d.id !== id || d.pointer !== e.pointerId) return;
    const b = s.beans.get(id);
    const pt = worldPoint(e.clientX, e.clientY);
    if (!b || !pt) return;
    if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) > 4) d.moved = true;
    const half = planRef.current.width / 2 - 5;
    b.x = Math.max(-half, Math.min(half, pt.x));
    b.feet = Math.max(LANE_MIN, Math.min(TOWN_HEIGHT - 14, pt.feet - 6));
    const el = beanEls.current.get(id);
    if (el) paintBean(el, b);
  };

  const drop = (e: ReactPointerEvent<HTMLSpanElement>, id: number) => {
    const s = sim.current;
    const d = s.drag;
    if (!d || d.id !== id) return;
    s.drag = null;
    const b = s.beans.get(id);
    if (!b) return;
    if (!d.moved) b.feet += 7; // 콕 누르면 폴짝 뛰어오른다
    b.lane = b.feet <= LANE_MAX ? Math.max(LANE_MIN, Math.round(b.feet)) : LANE_MIN + Math.floor(roll() * (LANE_MAX - LANE_MIN + 1));
    b.mode = "fall";
    b.vy = 0;
    b.poi = null;
    b.speakOnLand = true;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  // ─── 마우스로 마을 끌어서 둘러보기 ───
  const panStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a, .town-bean")) return;
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    pan.current = { x: e.clientX, left: box.scrollLeft, pointer: e.pointerId };
    box.setPointerCapture?.(e.pointerId);
    box.dataset.panning = "true";
  };
  const panMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    const box = scrollRef.current;
    if (!p || !box || p.pointer !== e.pointerId) return;
    box.scrollLeft = p.left - (e.clientX - p.x);
  };
  const panEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = scrollRef.current;
    if (!pan.current || !box) return;
    pan.current = null;
    box.releasePointerCapture?.(e.pointerId);
    delete box.dataset.panning;
  };

  // 양쪽 화살표: 마우스로 끌기 어려울 때 마을을 반 화면씩 넘겨 본다
  const panClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    const box = scrollRef.current;
    if (!box) return;
    const dir = e.currentTarget.dataset.side === "left" ? -1 : 1;
    box.scrollBy({ left: dir * Math.max(120, Math.round(box.clientWidth * 0.6)), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const registerAnim = (key: string, sp: TownSprite, frames: number) => (el: HTMLSpanElement | null) => {
    if (el) animEls.current.set(key, { el, sp, frames });
    else animEls.current.delete(key);
  };

  const hills = SEASON_HILLS[plan.season];
  const road = ROAD_SPRITES[plan.season];
  const night = plan.phase === "night";
  const dark = plan.phase !== "day";
  const sun = night ? SKY_SPRITES.moon : SKY_SPRITES.sun;
  const wet = plan.weather === "rain" || plan.weather === "snow";
  const cloudCount = plan.weather === "clear" ? 2 : plan.weather === "fog" ? 3 : 5;
  const landProps = plan.props.filter((p) => p.layer === "land");
  const actorProps = plan.props.filter((p) => p.layer === "actor");
  const litProps = dark ? plan.props.filter((p) => p.lit) : [];
  const smokes = plan.props.filter((p) => p.smoke);
  const freshTest = fresh ? DECOR_PROPS[fresh] : null;
  const particle =
    plan.weather === "rain"
      ? "rain"
      : plan.weather === "snow"
        ? "snow"
        : plan.season === "spring" && plan.weather !== "fog"
          ? "petal"
          : plan.season === "autumn" && plan.weather !== "fog"
            ? "leaf"
            : plan.season === "summer" && night
              ? "firefly"
              : null;
  const particleCount = particle === "rain" ? 44 : particle === "snow" ? 34 : particle === "firefly" ? 12 : 14;
  const decorated = plan.festival || plan.marketDay;

  return (
    <div className="town" data-phase={plan.phase} data-season={plan.season} data-weather={plan.weather}>
      {/* 새벽·노을·밤에 배경을 물들이는 색 필터 */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <filter id="town-tint-dawn" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.93 0 0 0 0  0 0.88 0 0 0  0 0 1 0 0  0 0 0 1 0" />
        </filter>
        <filter id="town-tint-sunset" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 0.84 0 0 0  0 0 0.76 0 0  0 0 0 1 0" />
        </filter>
        <filter id="town-tint-night" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.46 0 0 0 0  0 0.5 0 0 0  0 0 0.8 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      {/* 하늘(마을을 밀어도 그대로) */}
      <div aria-hidden="true" className="town-sky" style={{ backgroundImage: `url(${SKY_STRIPS[plan.phase].url})` }}>
        {(night || plan.phase === "dawn") &&
          !wet &&
          STARS.map((st, i) => (
            <span key={i} className="town-star" data-big={st.big} style={{ left: st.left, top: st.top, opacity: night ? 1 : 0.4, animationDelay: st.delay }} />
          ))}
        {!wet && (
          <span
            className="town-s"
            style={{ ...SUN_POS[plan.phase], width: sun.w * S, height: sun.h * S, backgroundImage: `url(${sun.url})`, backgroundSize: "100% 100%" }}
          />
        )}
        {CLOUDS.slice(0, cloudCount).map((c, i) => {
          const sp = c.big ? SKY_SPRITES.cloudBig : SKY_SPRITES.cloudSmall;
          return (
            <span
              key={i}
              className="town-s town-cloud"
              style={
                {
                  top: c.top,
                  width: sp.w * S,
                  height: sp.h * S,
                  backgroundImage: `url(${sp.url})`,
                  backgroundSize: "100% 100%",
                  opacity: night ? 0.45 : wet ? 0.85 : 0.95,
                  "--x0": c.x0,
                  "--dur": c.dur,
                  "--delay": c.delay,
                } as CSSProperties
              }
            />
          );
        })}
        {plan.balloon && (
          <span
            className={`town-s town-balloon ${fresh === "balloon" ? "town-pop" : ""}`}
            style={{ width: 16 * S, height: 24 * S, backgroundImage: `url(${TOWN_SPRITES["deco-balloon"].url})`, backgroundSize: "100% 100%" }}
          />
        )}
        {plan.festival &&
          dark &&
          FIREWORKS.map((f, i) => <span key={i} className="town-firework" style={{ left: f.left, top: f.top, color: f.color, animationDelay: f.delay }} />)}
      </div>

      <div
        ref={scrollRef}
        className="town-scroll"
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={panStart}
        onPointerMove={panMove}
        onPointerUp={panEnd}
        onPointerCancel={panEnd}
        onScroll={syncEdges}
      >
        <div ref={worldRef} className="town-world" style={{ width: plan.width * S }}>
          {/* 배경: 언덕·길·건물·나무(함께 물든다) */}
          <div aria-hidden="true" className="town-land">
            <span className="town-strip" style={stripStyle(hills.far, 26)} />
            <span className="town-strip" style={stripStyle(hills.near, 11)} />
            <span className="town-strip" style={stripStyle(road, 0)} />
            {landProps.map((p) => (
              <span key={p.id} className={`town-s ${freshTest?.(p.id) ? "town-pop" : ""}`} style={propStyle(p)} />
            ))}
            {decorated && (
              <>
                <span className="town-pole" style={{ left: `calc(50% + ${-34 * S}px)`, bottom: 10 * S, height: 46 * S }} />
                <span className="town-pole" style={{ left: `calc(50% + ${33 * S}px)`, bottom: 10 * S, height: 46 * S }} />
                <span className="town-s" style={spriteStyle(TOWN_SPRITES.bunting, -32, 46)} />
              </>
            )}
          </div>

          {/* 불빛(노을·밤): 물들인 배경 위에 밝게 */}
          {dark && (
            <div aria-hidden="true" className="town-lights">
              {litProps.map((p) => (
                <span key={p.id} className="town-s town-lit" style={propStyle(p, 2)} />
              ))}
              {litProps
                .filter((p) => p.sprite === "deco-lamp")
                .map((p) => (
                  <span key={`${p.id}-glow`} className="town-s town-glow" style={spriteStyle(TOWN_SPRITES.glow, p.x - 9.5, p.feet + 4)} />
                ))}
              <span
                className="town-s town-glow town-fireglow"
                style={{ ...spriteStyle(TOWN_SPRITES.glow, plan.campfireX - 24, -12), width: 48 * S, height: 48 * S, backgroundSize: "100% 100%" }}
              />
            </div>
          )}

          {/* 굴뚝 연기 */}
          {smokes.map((p) =>
            p.smoke ? (
              <span key={`${p.id}-smoke`} aria-hidden="true" className="town-smoke" style={{ left: `calc(50% + ${p.smoke.x * S}px)`, bottom: p.smoke.feet * S }}>
                <i />
                <i />
                <i />
              </span>
            ) : null
          )}

          {/* 주민과 함께 깊이 순서로 그리는 것(모닥불·통나무 의자·벤치·그네·풍차 날개 …) */}
          {actorProps.map((p) => (
            <span
              key={p.id}
              ref={p.anim > 1 ? registerAnim(p.id, TOWN_SPRITES[p.sprite], p.anim) : undefined}
              aria-hidden="true"
              className={`town-s ${p.sprite === "campfire" ? "" : "town-tint"} ${freshTest?.(p.id) ? "town-pop" : ""}`}
              style={propStyle(p)}
            />
          ))}

          {/* 콩 주민 */}
          {plan.villagers.map((v) => {
            const init = initialBean(plan, v);
            return (
              <span
                key={v.id}
                ref={(el) => {
                  if (el) beanEls.current.set(v.id, el);
                  else beanEls.current.delete(v.id);
                }}
                aria-hidden="true"
                className="town-bean"
                data-hidden={init.hidden}
                style={{
                  transform: beanTransform(init.x, init.feet, init.dir),
                  backgroundPosition: beanBackground(init.frame, v.bean),
                  zIndex: beanZ(init.feet),
                }}
                onPointerDown={(e) => grab(e, v.id)}
                onPointerMove={(e) => drag(e, v.id)}
                onPointerUp={(e) => drop(e, v.id)}
                onPointerCancel={(e) => drop(e, v.id)}
              />
            );
          })}

          {/* 하늘에서 내려오는 간식 꾸러미 */}
          {liveParcels.map((p) => (
            <span
              key={p.id}
              ref={(el) => {
                if (el) parcelEls.current.set(p.id, el);
                else parcelEls.current.delete(p.id);
              }}
              aria-hidden="true"
              className="town-parcel"
              data-mode="fall"
              style={{ transform: `translate3d(0, ${-(TOWN_HEIGHT + 6) * S}px, 0)` }}
            >
              <span className="town-s town-chute" style={spriteStyle(TOWN_SPRITES.parachute, -2, 6)} />
              <span className="town-s" style={spriteStyle(TOWN_SPRITES.parcels, 0, 0, p.kind)} />
            </span>
          ))}

          {/* 콩룡 */}
          <div className="town-kong" style={{ left: `calc(50% + ${(plan.kong.x - 16) * S}px)`, bottom: plan.kong.feet * S, zIndex: beanZ(plan.kong.feet) + 1 }}>
            {kong}
          </div>

          {/* 반짝임·경험치 */}
          {effects.map((fx) => (
            <span
              key={fx.id}
              aria-hidden="true"
              className="town-effect"
              data-big={fx.big}
              style={{ left: `calc(50% + ${fx.x * S}px)`, bottom: fx.feet * S }}
            >
              <span className="town-s town-sparkle" style={spriteStyle(TOWN_SPRITES.sparkle, -2.5, 0)} />
              {fx.text}
            </span>
          ))}

          <span ref={bubbleRef} aria-hidden="true" className="town-bubble" data-show="false">
            {bubble && <span key={bubble.key}>{bubble.text}</span>}
          </span>
        </div>
      </div>

      {/* 날씨(화면에 고정) */}
      <div aria-hidden="true" className="town-weather">
        {plan.weather === "fog" && (
          <>
            <span className="town-fog" />
            <span className="town-fog" data-slow="true" />
          </>
        )}
        {particle &&
          DROPS.slice(0, particleCount).map((d, i) => (
            <span
              key={i}
              className="town-drop"
              data-kind={particle}
              style={{
                left: d.left,
                animationDuration: particle === "rain" ? d.dur : d.slow,
                animationDelay: particle === "rain" ? d.delay : d.slowDelay,
              }}
            />
          ))}
      </div>

      {badges}

      {edges.any &&
        ([-1, 1] as const).map((dir) => {
          const open = dir < 0 ? edges.left : edges.right;
          return (
            <button
              key={dir}
              type="button"
              className="town-pan bg-[var(--surface-page)]/85 text-ink ring-1 ring-[var(--border-hairline)] backdrop-blur-sm"
              data-side={dir < 0 ? "left" : "right"}
              data-off={!open}
              aria-label={dir < 0 ? "마을 왼쪽 둘러보기" : "마을 오른쪽 둘러보기"}
              onClick={panClick}
            >
              <svg aria-hidden="true" viewBox="0 0 4 7" width="8" height="14" shapeRendering="crispEdges" style={dir > 0 ? { transform: "scaleX(-1)" } : undefined}>
                <path d={PAN_ARROW} fill="currentColor" />
              </svg>
            </button>
          );
        })}
    </div>
  );
}

function paintBean(el: HTMLSpanElement, b: Bean) {
  el.style.transform = beanTransform(b.x, b.feet, b.dir);
  el.style.backgroundPosition = beanBackground(b.frame, b.v.bean);
  el.style.zIndex = String(beanZ(b.feet, b.mode === "held"));
  el.dataset.hidden = String(b.hidden);
  el.dataset.held = String(b.mode === "held" || b.mode === "fall");
}
