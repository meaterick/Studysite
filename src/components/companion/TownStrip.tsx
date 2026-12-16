"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { REWARD_KINDS, josa, type RewardSourceKind } from "@/lib/companion/rules";
import type { DecorationId } from "@/lib/companion/shop";
import {
  TOWN_SCALE,
  TOWN_SPRITES,
  VILLAGER_FRAMES,
  VILLAGER_ROWS,
  VILLAGER_Z,
  townHash,
  villagerLine,
  type TownPlan,
  type TownPoi,
  type TownProp,
  type TownSprite,
  type TownTalkContext,
  type TownVillager,
  type VillagerFrame,
} from "@/lib/companion/town";

// 콩 마을: 정보 상자 윗변에 서 있는 배경 없는 도트 마을. 콩 주민들이 공부로 모은 자재로 건물을 하나씩 짓는다.
// 건물·나무·주민이 모두 바닥선(상자 윗변)을 딛고 서고, 깊이는 겹치는 순서(z)로만 나타낸다.
// 공사 중인 건물은 흐린 설계도 위로 아래에서부터 올라가고, 높은 건물에는 비계를 세워 주민이 올라가 망치질한다.
// 문제를 풀어 받은 자재는 낙하산을 타고 내려오고, 가까운 주민이 주워 공사장으로 나르면 그만큼 건물이 올라간다.
// 주민은 100ms마다 DOM을 직접 움직인다(React 렌더링 없이). 움직임 줄이기 설정에서는 모두 제자리에 멈춰 있다.
// 마을이 상자보다 넓으면 옆으로 밀어(끌기·손가락) 둘러본다.

const S = TOWN_SCALE;
const TICK_MS = 100;
const WALK = 0.55;
const CLIMB = 0.6;
/** 집으로 들어가는 길(POI key 자리에 쓴다) */
const HOME = "@home";
/** 이만큼(틱) 지나도 공사장에 닿지 못한 자재는 곧바로 닿은 것으로 친다 */
const CRATE_TIMEOUT_TICKS = 450;

// 사용자 동작·타이머·효과 안에서만 부른다(렌더링 중에는 쓰지 않는다).
const roll = () => Math.random();
const clock = () => performance.now();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** 움직이지 않는 마을(첫 화면 소개, 움직임 줄이기 설정) */
const frozen = (still: boolean) => still || prefersReducedMotion();

/** 하늘에서 내려와 공사장으로 가는 자재(문제를 처음 맞혀 받은 보상 하나) */
export interface TownCrate {
  id: string;
  kind: RewardSourceKind;
  field: string;
  xp: number;
}

interface Bean {
  v: TownVillager;
  x: number;
  /** 바닥선에서 발까지(서 있으면 0) */
  y: number;
  dir: 1 | -1;
  mode: "walk" | "act" | "inside" | "held" | "fall" | "climb";
  target: number;
  /** 가는 곳·머무는 곳(POI key, HOME은 집, null은 산책) */
  poi: string | null;
  act: "idle" | "work" | "sit" | "cheer";
  until: number;
  vy: number;
  /** 비계를 오르내릴 때 닿을 높이 */
  climbTo: number;
  /** 들고 있는 자재 / 주우러 가는 자재 */
  carry: string | null;
  fetch: string | null;
  /** 자재를 내려놓을 공사장 자리(POI key) */
  dropKey: string | null;
  speakOnLand: boolean;
  frame: VillagerFrame;
  hidden: boolean;
  t: number;
}

interface Crate {
  c: TownCrate;
  /** 그림 칸(보상 종류 순서) */
  kind: number;
  x: number;
  y: number;
  mode: "fall" | "ground" | "carried";
  carrier: number | null;
  sway: number;
  /** 내려오기 시작한 틱 */
  born: number;
}

interface Sim {
  beans: Map<number, Bean>;
  crates: Map<string, Crate>;
  drag: { id: number; pointer: number; moved: boolean; sx: number; sy: number } | null;
  bubble: { id: number; until: number } | null;
  ticks: number;
  running: boolean;
}

type Effect = { id: number; x: number; y: number; text: string; big: boolean };

function beanTransform(x: number, y: number, dir: number): string {
  return `translate3d(${(x - 4.5) * S}px, ${-y * S}px, 0) scaleX(${dir})`;
}

function beanBackground(frame: VillagerFrame, bean: number): string {
  const sp = TOWN_SPRITES.villagers;
  return `${-VILLAGER_FRAMES.indexOf(frame) * sp.w * S}px ${-bean * sp.h * S}px`;
}

const BEAN_SHEET = `${TOWN_SPRITES.villagers.w * TOWN_SPRITES.villagers.frames * S}px ${TOWN_SPRITES.villagers.h * VILLAGER_ROWS * S}px`;

/** 그림 하나를 마을 가운데 기준으로 놓는 스타일 */
function spriteStyle(sp: TownSprite, x: number, y: number, frame = 0, z?: number): CSSProperties {
  return {
    left: `calc(50% + ${x * S}px)`,
    bottom: y * S,
    width: sp.w * S,
    height: sp.h * S,
    zIndex: z,
    backgroundImage: `url(${sp.url})`,
    backgroundSize: `${sp.w * sp.frames * S}px ${sp.h * S}px`,
    backgroundPosition: `${-frame * sp.w * S}px 0`,
  };
}

function propStyle(p: TownProp, frame = p.frame): CSSProperties {
  return spriteStyle(TOWN_SPRITES[p.sprite], p.x, p.y, frame, p.z);
}

/** 비계: 건물 가운데에 맞춰 기둥(8px마다)이 양 끝에 오도록 폭을 잡고, 맨 윗발판이 지금 올린 높이에 오게 한다 */
function scaffoldStyle(p: TownProp, deck: number): CSSProperties {
  const sp = TOWN_SPRITES[p.sprite];
  const tile = TOWN_SPRITES.scaffold;
  const w = Math.ceil((sp.w + 2) / tile.w) * tile.w + 1;
  return {
    left: `calc(50% + ${(p.x + sp.w / 2 - w / 2) * S}px)`,
    bottom: p.y * S,
    width: w * S,
    height: deck * S,
    zIndex: p.z + 1,
    backgroundImage: `url(${tile.url})`,
    backgroundSize: `${tile.w * S}px ${tile.h * S}px`,
  };
}

function findPoi(plan: TownPlan, key: string | null): TownPoi | undefined {
  return key ? plan.pois.find((p) => p.key === key) : undefined;
}

/** 처음 그릴 때(서버·브라우저가 같은 값) 주민이 서 있는 자리 */
function initialBean(plan: TownPlan, v: TownVillager): { x: number; y: number; hidden: boolean; frame: VillagerFrame; dir: 1 | -1 } {
  if (plan.night && !v.nightOwl) return { x: v.homeX, y: 0, hidden: true, frame: "idle", dir: 1 };
  if (plan.night) {
    const spot = plan.pois.find((p) => p.kind === (v.id === 0 ? "log" : "fire"));
    if (spot) return { x: spot.x, y: spot.y ?? 0, hidden: false, frame: spot.act === "sit" ? "sit" : "idle", dir: spot.x < plan.campfireX ? 1 : -1 };
  }
  const job = findPoi(plan, v.job);
  const atJob = !!job && job.x === v.x;
  const raised = atJob && (job.act === "sit" || job.kind === "scaffold");
  const dir: 1 | -1 = job?.face !== undefined && atJob ? (job.face >= v.x ? 1 : -1) : townHash(v.id, 7) < 0.5 ? 1 : -1;
  return {
    x: v.x,
    y: raised ? (job.y ?? 0) : 0,
    hidden: false,
    frame: raised && job.act === "sit" ? "sit" : job?.act === "work" ? "work-a" : "idle",
    dir,
  };
}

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
  /** 하늘에서 내려와 공사장으로 갈 자재. 처음 그릴 때 한 번만 읽는다 */
  crates?: TownCrate[];
  /** 자재 하나가 공사장에 닿았다(움직임 줄이기 설정에서는 처음에 모두 곧바로 닿는다) */
  onDeliver?: (crate: TownCrate) => void;
  /** 다 지은 건물을 기억하는 localStorage 이름(사용자마다 다름). 없으면 완공 축하를 하지 않는다 */
  storageKey?: string;
  /** 방금 상점에서 놓은 소품 */
  fresh?: DecorationId | null;
  /** 늘어날 때마다 주민들이 만세를 부른다(간식을 돌렸을 때) */
  cheer?: number;
  /** 완공·배달 같은 마을 소식 */
  onNews?: (text: string) => void;
  /** 멈춘 그림: 주민이 움직이지 않고 들어 올릴 수도 없다 */
  still?: boolean;
  /** 처음 화면 가운데에 둘 곳: 광장(모닥불) 또는 지금 짓는 건물. 내려올 자재가 있으면 늘 그 자재가 갈 공사장을 보여 준다 */
  focus?: "square" | "site";
  label: string;
}

export default function TownStrip({ plan, talk, crates, onDeliver, storageKey, fresh, cheer = 0, onNews, still = false, focus = "square", label }: TownStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const beanEls = useRef(new Map<number, HTMLSpanElement>());
  const crateEls = useRef(new Map<string, HTMLSpanElement>());
  const animEls = useRef(new Map<string, { el: HTMLSpanElement; sp: TownSprite; frames: number }>());
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const planRef = useRef(plan);
  const talkRef = useRef(talk);
  const onNewsRef = useRef(onNews);
  const onDeliverRef = useRef(onDeliver);
  const firstCrates = useRef(crates ?? []);
  const stillRef = useRef(still);
  const cheerRef = useRef<((ms: number) => void) | null>(null);
  const cheerSeen = useRef(cheer);
  const sim = useRef<Sim>({ beans: new Map(), crates: new Map(), drag: null, bubble: null, ticks: 0, running: false });
  const pan = useRef<{ x: number; left: number; pointer: number } | null>(null);
  const seq = useRef(0);
  const tierSeen = useRef(0);
  const [bubble, setBubble] = useState<{ key: number; text: string } | null>(null);
  const [liveCrates, setLiveCrates] = useState<{ id: string; kind: number }[]>([]);
  const [effects, setEffects] = useState<Effect[]>([]);

  /** 반짝이는 글자(+XP·뚝딱!)를 잠깐 띄운다 */
  const [addEffect] = useState(() => (x: number, y: number, text: string, big = false) => {
    const id = ++seq.current;
    setEffects((list) => [...list.slice(-6), { id, x, y, text, big }]);
    window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), 1700);
  });

  // ─── 주민 상태 맞추기(새 집이 완공되면 새 주민이 숲에서 걸어 들어온다) ───
  useLayoutEffect(() => {
    planRef.current = plan;
    talkRef.current = talk;
    onNewsRef.current = onNews;
    onDeliverRef.current = onDeliver;
    const s = sim.current;
    const first = s.beans.size === 0;
    const ids = new Set(plan.villagers.map((v) => v.id));
    for (const id of [...s.beans.keys()]) if (!ids.has(id)) s.beans.delete(id);
    for (const v of plan.villagers) {
      const known = s.beans.get(v.id);
      if (known) {
        known.v = v;
        // 비계 위에서 일하던 주민은 비계가 높아지면 함께 올라선다
        if (known.mode === "act" && known.poi) {
          const p = findPoi(plan, known.poi);
          if (p?.kind === "scaffold" && p.y !== undefined) known.y = p.y;
        }
        continue;
      }
      const init = initialBean(plan, v);
      const b: Bean = {
        v,
        x: init.x,
        y: init.y,
        dir: init.dir,
        mode: init.hidden ? "inside" : "act",
        target: init.x,
        poi: init.hidden ? HOME : init.y > 0 || init.frame === "work-a" ? v.job : null,
        act: init.frame === "sit" ? "sit" : init.frame === "work-a" ? "work" : "idle",
        until: init.hidden ? Infinity : clock() + 1500 + roll() * 6000,
        vy: 0,
        climbTo: 0,
        carry: null,
        fetch: null,
        dropKey: null,
        speakOnLand: false,
        frame: init.frame,
        hidden: init.hidden,
        t: townHash(v.id, 9) * 10,
      };
      if (!first && !frozen(stillRef.current)) {
        // 이사 오는 주민: 가까운 숲 끝에서 걸어 들어온다
        b.x = (v.x < 0 ? -1 : 1) * (plan.width / 2 - 6);
        b.y = 0;
        b.mode = "walk";
        b.target = v.x;
        b.poi = v.job;
        b.hidden = false;
      }
      s.beans.set(v.id, b);
      const el = beanEls.current.get(v.id);
      if (el) paintBean(el, b);
    }
  }, [plan, talk, onNews, onDeliver]);

  // ─── 처음 화면: 광장(모닥불)이 가운데 오도록. 내려올 자재가 있으면 그 자재가 갈 공사장을 가운데에 ───
  const focusRef = useRef(focus);
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    const p = planRef.current;
    const first = firstCrates.current[0];
    const site = first
      ? (p.sites.find((x) => x.field === first.field) ?? p.sites.find((x) => x.main))
      : focusRef.current === "site"
        ? p.sites.find((x) => x.main)
        : undefined;
    const center = site ? site.x : p.campfireX;
    box.scrollLeft = Math.max(0, box.scrollWidth / 2 + center * S - box.clientWidth / 2);
  }, []);

  // ─── 움직이기 ───
  useEffect(() => {
    if (frozen(stillRef.current)) return;
    const s = sim.current;
    let visible = true;
    const say = (b: Bean, text: string) => {
      s.bubble = { id: b.v.id, until: clock() + 3400 };
      setBubble({ key: ++seq.current, text });
    };

    const occupied = (b: Bean, key: string) => {
      for (const o of s.beans.values()) if (o !== b && o.poi === key && (o.mode === "act" || o.mode === "walk" || o.mode === "climb")) return true;
      return false;
    };

    const choose = (b: Bean, now: number) => {
      const plan = planRef.current;
      const pois = plan.pois;
      b.fetch = null;
      if (plan.night && !b.v.nightOwl) {
        b.poi = HOME;
        b.target = b.v.homeX;
        b.mode = "walk";
        return;
      }
      const ok = (p: TownPoi | undefined): p is TownPoi => {
        if (!p) return false;
        if (p.when === "night" && !plan.night) return false;
        if (p.when === "day" && plan.night) return false;
        if (!p.enter && p.act !== "idle" && occupied(b, p.key)) return false;
        return true;
      };
      let pick: TownPoi | null = null;
      if (plan.night) {
        const spots = pois.filter((p) => ["fire", "log", "stargaze"].includes(p.kind) && ok(p));
        if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
      } else {
        const job = findPoi(plan, b.v.job);
        const building = !!job && (job.kind === "build" || job.kind === "scaffold");
        const r = roll();
        // 공사를 맡은 주민은 거의 공사장에 붙어 있고, 가끔 쉬러 간다
        if (r < (building ? 0.8 : 0.55) && ok(job)) pick = job;
        else if (r < 0.88) {
          const spots = pois.filter((p) => p.key !== b.v.job && ok(p));
          if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
        }
      }
      const half = plan.width / 2 - 8;
      if (pick === null) {
        b.poi = null;
        b.target = Math.max(-half, Math.min(half, b.x + (roll() - 0.5) * 90));
      } else {
        b.poi = pick.key;
        b.target = pick.x + (pick.act === "idle" && !pick.enter ? Math.round((roll() - 0.5) * 10) : 0);
      }
      b.mode = "walk";
      b.until = now;
    };

    /** 쉬던 자리를 떠난다: 비계 위면 내려온 뒤에 고른다 */
    const leave = (b: Bean, now: number) => {
      if (b.y > 4) {
        b.mode = "climb";
        b.climbTo = 0;
        b.poi = null;
        return;
      }
      b.y = 0;
      choose(b, now);
    };

    const startWork = (b: Bean, p: TownPoi, now: number) => {
      b.poi = p.key;
      b.mode = "act";
      b.act = p.act;
      if (p.face !== undefined) b.dir = p.face >= b.x ? 1 : -1;
      b.until = now + (b.act === "sit" ? 7000 + roll() * 9000 : b.act === "work" ? 5000 + roll() * 7000 : 2500 + roll() * 5000);
    };

    /** 자재 하나를 공사장(없으면 분야 건물 문이나 모닥불)에 내려놓는다 */
    const deliver = (cr: Crate) => {
      s.crates.delete(cr.c.id);
      crateEls.current.delete(cr.c.id);
      setLiveCrates((list) => list.filter((x) => x.id !== cr.c.id));
      onDeliverRef.current?.(cr.c);
    };

    /** 들고 갈 곳: 그 분야 공사장 → 마을 공사장 → 다 지은 분야 건물 문 → 모닥불 */
    const dropPoint = (cr: Crate, fromX: number): { x: number; key: string | null } => {
      const plan = planRef.current;
      const site = plan.sites.find((x) => x.field === cr.c.field) ?? plan.sites.find((x) => x.main) ?? plan.sites[0];
      if (site) {
        const spots = site.spots.map((k) => findPoi(plan, k)).filter((p): p is TownPoi => !!p && p.kind === "build");
        spots.sort((a, b) => Math.abs(a.x - fromX) - Math.abs(b.x - fromX));
        if (spots[0]) return { x: spots[0].x, key: spots[0].key };
      }
      const field = plan.fields.find((f) => f.field === cr.c.field && f.built);
      if (field?.door != null) return { x: field.door, key: null };
      return { x: plan.campfireX + (fromX < plan.campfireX ? -12 : 12), key: null };
    };

    const arrive = (b: Bean, now: number) => {
      const plan = planRef.current;
      if (b.fetch) {
        const cr = s.crates.get(b.fetch);
        b.fetch = null;
        if (cr && cr.mode === "ground") {
          cr.mode = "carried";
          cr.carrier = b.v.id;
          b.carry = cr.c.id;
          const drop = dropPoint(cr, b.x);
          b.target = drop.x;
          b.dropKey = drop.key;
          b.poi = null;
          b.mode = "walk";
          return;
        }
      }
      if (b.carry) {
        const cr = s.crates.get(b.carry);
        b.carry = null;
        const key = b.dropKey;
        b.dropKey = null;
        if (cr) {
          deliver(cr);
          addEffect(b.x, b.y + 15, `+${cr.c.xp} XP`, cr.kind >= 4);
        }
        // 내려놓은 공사장에서 곧바로 망치질
        const spot = findPoi(plan, key);
        if (spot) {
          startWork(b, spot, now);
          b.until = now + 3000 + roll() * 3000;
          return;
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
      const p = findPoi(plan, b.poi);
      if (p?.enter) {
        b.mode = "inside";
        b.hidden = true;
        b.until = now + 6000 + roll() * 8000;
        return;
      }
      if (p?.kind === "scaffold" && p.y !== undefined && p.y > b.y) {
        // 비계를 타고 올라간다
        b.mode = "climb";
        b.climbTo = p.y;
        return;
      }
      if (!p) {
        b.mode = "act";
        b.act = "idle";
        b.until = now + 2500 + roll() * 5000;
        return;
      }
      if (p.y !== undefined) b.y = p.y;
      startWork(b, p, now);
    };

    const assignCarriers = () => {
      const catchBelow = planRef.current.height * 0.6;
      for (const cr of s.crates.values()) {
        // 바닥에 놓인 자재뿐 아니라, 낙하산이 절반쯤 내려온 자재도 미리 받으러 달려간다
        if (cr.carrier !== null || cr.mode === "carried" || (cr.mode === "fall" && cr.y > catchBelow)) continue;
        let best: Bean | null = null;
        let perched: Bean | null = null;
        let indoor: Bean | null = null;
        for (const b of s.beans.values()) {
          if (b.carry || b.fetch || b.mode === "held" || b.mode === "fall" || b.mode === "climb") continue;
          if (b.mode === "inside") {
            if (!indoor || Math.abs(b.x - cr.x) < Math.abs(indoor.x - cr.x)) indoor = b;
            continue;
          }
          if (b.y > 4) {
            if (b.mode === "act" && (!perched || Math.abs(b.x - cr.x) < Math.abs(perched.x - cr.x))) perched = b;
            continue;
          }
          if (!best || Math.abs(b.x - cr.x) < Math.abs(best.x - cr.x)) best = b;
        }
        if (best) {
          cr.carrier = best.v.id;
          best.fetch = cr.c.id;
          best.poi = null;
          best.mode = "walk";
          best.target = cr.x;
          best.y = 0;
        } else if (perched) {
          // 바닥에 손이 빈 주민이 없으면 비계 위 주민이 폴짝 뛰어내려 주우러 간다
          cr.carrier = perched.v.id;
          perched.fetch = cr.c.id;
          perched.poi = null;
          perched.mode = "fall";
          perched.vy = 0;
        } else if (indoor) {
          // 모두 바쁘면 집 안에 있던 주민이 문을 열고 나와 주우러 간다
          cr.carrier = indoor.v.id;
          indoor.fetch = cr.c.id;
          indoor.hidden = false;
          indoor.poi = null;
          indoor.mode = "walk";
          indoor.target = cr.x;
          indoor.y = 0;
          indoor.frame = "walk-a";
        }
      }
    };

    cheerRef.current = (ms: number) => {
      const now = clock();
      for (const b of s.beans.values()) {
        if (b.hidden || b.mode === "held" || b.mode === "fall" || b.mode === "climb" || b.carry || b.fetch) continue;
        b.mode = "act";
        b.act = "cheer";
        b.until = now + ms + roll() * 600;
      }
    };

    const tick = () => {
      if (!visible || document.hidden) return;
      const now = clock();
      const plan = planRef.current;
      s.ticks++;
      for (const b of s.beans.values()) {
        b.t++;
        switch (b.mode) {
          case "walk": {
            const wanted = b.fetch ? s.crates.get(b.fetch) : undefined;
            if (wanted) b.target = wanted.x;
            const dx = b.target - b.x;
            // 자재를 주우러 갈 때는 뛰어가고, 들고 갈 때도 조금 서두른다
            const hurry = b.fetch !== null;
            const step = hurry ? WALK * 2.4 : b.carry ? WALK * 1.5 : WALK;
            if (Math.abs(dx) <= step) {
              b.x = b.target;
              if (wanted && wanted.mode === "fall") {
                // 낙하산이 아직 내려오는 중: 밑에서 두 팔을 들고 기다린다
                b.frame = "cheer";
                break;
              }
              arrive(b, now);
            } else {
              b.x += Math.sign(dx) * step;
              b.dir = dx > 0 ? 1 : -1;
            }
            const stepFrame = hurry ? b.t % 2 === 0 : Math.floor(b.t / 2) % 2 === 0;
            if (b.mode === "walk") b.frame = b.carry ? (stepFrame ? "carry-a" : "carry-b") : stepFrame ? "walk-a" : "walk-b";
            break;
          }
          case "climb": {
            const dy = b.climbTo - b.y;
            if (Math.abs(dy) <= CLIMB) {
              b.y = b.climbTo;
              if (b.climbTo > 0) {
                const p = findPoi(plan, b.poi);
                if (p) startWork(b, p, now);
                else leave(b, now);
              } else choose(b, now);
            } else {
              b.y += Math.sign(dy) * CLIMB;
              b.frame = Math.floor(b.t / 2) % 2 === 0 ? "carry-a" : "carry-b";
            }
            break;
          }
          case "act": {
            const here = findPoi(plan, b.poi);
            if (b.y > 4 && b.poi && !here && b.act !== "cheer") {
              // 서 있던 비계가 사라졌다(완공): 폴짝 뛰어내린다
              b.mode = "fall";
              b.vy = 0;
              b.poi = null;
              break;
            }
            if (b.act === "work") b.frame = Math.floor(b.t / 3) % 2 === 0 ? "work-a" : "work-b";
            else if (b.act === "sit") b.frame = plan.night && Math.floor(b.t / 40) % 3 !== 0 ? "sleep" : "sit";
            else if (b.act === "cheer") b.frame = Math.floor(b.t / 3) % 2 === 0 ? "cheer" : "idle";
            else b.frame = b.t % 38 === 0 ? "blink" : "idle";
            if (now >= b.until || (plan.night && !b.v.nightOwl)) {
              if (b.act === "cheer" && here && b.poi) {
                startWork(b, here, now);
                break;
              }
              leave(b, now);
            }
            break;
          }
          case "inside": {
            if (b.until === Infinity && !plan.night) b.until = now + roll() * 8000;
            if (now >= b.until) {
              b.hidden = false;
              b.frame = "idle";
              choose(b, now);
            }
            break;
          }
          case "fall": {
            b.vy += 0.32;
            b.y -= b.vy;
            b.frame = "held";
            if (b.y <= 0) {
              b.y = 0;
              b.vy = 0;
              const fetching = b.fetch ? s.crates.get(b.fetch) : undefined;
              if (fetching && fetching.mode !== "carried") {
                b.mode = "walk";
                b.target = fetching.x;
                b.frame = "walk-a";
                break;
              }
              b.fetch = null;
              b.mode = "act";
              b.act = "idle";
              b.poi = null;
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

      // 자재: 낙하산으로 천천히 내려와 바닥에 놓이면 가까운 주민이 주워 공사장으로 나른다
      for (const cr of s.crates.values()) {
        if (cr.mode === "fall") {
          cr.y -= 1.8;
          cr.x += Math.sin(now / 420 + cr.sway) * 0.18;
          if (cr.y <= 0) {
            cr.y = 0;
            cr.mode = "ground";
          }
        } else if (cr.mode === "carried") {
          const c = cr.carrier === null ? undefined : s.beans.get(cr.carrier);
          if (c) {
            cr.x = c.x;
            cr.y = c.y + 11;
          } else {
            cr.mode = "ground";
            cr.carrier = null;
            cr.y = 0;
          }
        }
        if (s.ticks - cr.born > CRATE_TIMEOUT_TICKS && cr.mode !== "carried") {
          deliver(cr);
          continue;
        }
        const el = crateEls.current.get(cr.c.id);
        if (el) {
          el.style.transform = `translate3d(${(cr.x - 3.5) * S}px, ${-cr.y * S}px, 0)`;
          el.dataset.mode = cr.mode;
        }
      }
      if (s.ticks % 2 === 0) assignCarriers();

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
          bubEl.style.transform = `translate3d(calc(${b.x * S}px - 50%), ${-(b.y + 15) * S}px, 0)`;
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
      cheerRef.current = null;
    };
  }, [addEffect]);

  // ─── 자재 배달(지난번 뒤로 받은 보상) ───
  useEffect(() => {
    const list = firstCrates.current;
    if (list.length === 0) return;
    if (frozen(stillRef.current)) {
      // 움직이지 않는 마을: 자재가 곧바로 공사장에 닿는다
      for (const c of list) onDeliverRef.current?.(c);
      firstCrates.current = [];
      return;
    }
    const timers = list.map((c, i) =>
      window.setTimeout(() => {
        const s = sim.current;
        if (s.crates.has(c.id)) return;
        const plan = planRef.current;
        const half = plan.width / 2 - 20;
        const site = plan.sites.find((x) => x.field === c.field) ?? plan.sites.find((x) => x.main);
        const near = site ? site.x : plan.campfireX;
        const x = Math.max(-half, Math.min(half, near + (roll() - 0.5) * 56));
        s.crates.set(c.id, {
          c,
          kind: Math.max(0, REWARD_KINDS.indexOf(c.kind)) % TOWN_SPRITES.crates.frames,
          x,
          y: plan.height,
          mode: "fall",
          carrier: null,
          sway: roll() * 6,
          born: s.ticks,
        });
        setLiveCrates((live) => [...live, { id: c.id, kind: s.crates.get(c.id)!.kind }]);
        if (i === 0) onNewsRef.current?.(`자재 ${list.length}개가 하늘에서 내려와요! 주민들이 공사장으로 날라요.`);
      }, 700 + i * 1000)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  // ─── 간식을 돌리면 주민들이 만세 ───
  useEffect(() => {
    if (cheer === cheerSeen.current) return;
    cheerSeen.current = cheer;
    cheerRef.current?.(2200);
  }, [cheer]);

  // ─── 완공 축하(지난번·방금 전에 없던 건물)와 마을 단계 ───
  // 자재가 잇달아 닿아 마을이 금세 다시 그려져도 앞선 축하가 사라지지 않도록, 축하 타이머는 화면을 떠날 때만 지운다.
  const celebrations = useRef(new Set<number>());
  useEffect(() => {
    const timers = celebrations.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);
  useEffect(() => {
    if (stillRef.current) return;
    const prevTier = tierSeen.current;
    tierSeen.current = plan.tier.tier;
    const grown = prevTier > 0 && plan.tier.tier > prevTier ? plan.tier : null;
    let built: TownProp[] = [];
    if (storageKey) {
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
      if (prev) {
        const known = new Set(prev);
        built = plan.props.filter((p) => p.building && !known.has(p.id));
      }
    }
    if (built.length === 0) {
      if (grown) onNewsRef.current?.(`마을이 ${josa(grown.name, "(으)로")} 커졌어요! ${grown.blurb}`);
      return;
    }
    const timer = window.setTimeout(() => {
      celebrations.current.delete(timer);
      for (const p of built) {
        const sp = TOWN_SPRITES[p.sprite];
        addEffect(p.x + sp.w / 2, p.y + sp.h + 4, "뚝딱!", true);
      }
      cheerRef.current?.(2600);
      const names = josa([...new Set(built.map((p) => p.name).filter((n): n is string => !!n))].join(", "), "이/가");
      if (grown) onNewsRef.current?.(`뚝딱뚝딱! ${names} 완공되고 마을이 ${josa(grown.name, "(으)로")} 커졌어요!`);
      else onNewsRef.current?.(`뚝딱뚝딱! ${names} 완공됐어요!`);
    }, 500);
    celebrations.current.add(timer);
  }, [plan, storageKey, addEffect]);

  // ─── 주민 들었다 놓기 ───
  const worldPoint = (clientX: number, clientY: number) => {
    const rect = worldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: (clientX - (rect.left + rect.width / 2)) / S, y: (rect.bottom - clientY) / S };
  };

  const grab = (e: ReactPointerEvent<HTMLSpanElement>, id: number) => {
    if (frozen(stillRef.current) || !sim.current.running) return;
    const s = sim.current;
    const b = s.beans.get(id);
    if (!b || b.hidden || s.drag) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (b.carry) {
      const cr = s.crates.get(b.carry);
      if (cr) {
        cr.mode = "ground";
        cr.carrier = null;
        cr.y = 0;
      }
      b.carry = null;
      b.dropKey = null;
    }
    if (b.fetch) {
      const cr = s.crates.get(b.fetch);
      if (cr) cr.carrier = null;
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
    b.y = Math.max(0, Math.min(planRef.current.height - 14, pt.y - 6));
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
    if (!d.moved) b.y += 7; // 콕 누르면 폴짝 뛰어오른다
    b.mode = "fall";
    b.vy = 0;
    b.poi = null;
    b.speakOnLand = true;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  // ─── 마우스로 마을 끌어서 둘러보기(상자보다 넓을 때) ───
  const panStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".town-bean")) return;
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

  const registerAnim = (key: string, sp: TownSprite, frames: number) => (el: HTMLSpanElement | null) => {
    if (el) animEls.current.set(key, { el, sp, frames });
    else animEls.current.delete(key);
  };

  const freshTest = fresh ? DECOR_PROPS[fresh] : null;

  return (
    <div className="town" data-still={still ? "true" : undefined} style={{ height: plan.height * S }}>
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
      >
        <div ref={worldRef} className="town-world" style={{ width: plan.width * S }}>
          {plan.props.map((p) => {
            if (p.site) {
              // 공사 중: 흐린 설계도 위로 아래에서부터 올라가고, 높은 건물에는 비계를 세운다
              const sp = TOWN_SPRITES[p.sprite];
              return (
                <span key={p.id} aria-hidden="true">
                  <span className="town-s town-ghost" style={propStyle(p, 0)} />
                  <span
                    className="town-s town-rising"
                    style={{ ...propStyle(p, 0), clipPath: `inset(${(sp.h - p.site.rows) * S}px 0 0 0)` }}
                  />
                  {p.site.deck > 0 && <span className="town-s town-scaffold" style={scaffoldStyle(p, p.site.deck)} />}
                </span>
              );
            }
            return (
              <span
                key={p.id}
                ref={p.anim > 1 ? registerAnim(p.id, TOWN_SPRITES[p.sprite], p.anim) : undefined}
                aria-hidden="true"
                className="town-s"
                data-fresh={freshTest?.(p.id) ? "true" : undefined}
                data-town-fire={p.id === "campfire" ? "" : undefined}
                style={propStyle(p)}
              />
            );
          })}

          {/* 밤: 창문 불빛 */}
          {plan.night &&
            plan.props
              .filter((p) => p.lit)
              .map((p) => <span key={`lit-${p.id}`} aria-hidden="true" className="town-s town-lit" style={propStyle(p, 2)} />)}

          {/* 굴뚝 연기 */}
          {plan.props
            .filter((p) => p.smoke)
            .map((p) => (
              <span
                key={`smoke-${p.id}`}
                aria-hidden="true"
                className="town-smoke"
                style={{ left: `calc(50% + ${p.smoke!.x * S}px)`, bottom: p.smoke!.y * S, zIndex: p.z }}
              >
                <i />
                <i />
                <i />
              </span>
            ))}

          {plan.balloon && (
            <span aria-hidden="true" className="town-s town-balloon" style={spriteStyle(TOWN_SPRITES["deco-balloon"], 54, plan.height - 26, 0, 5)} />
          )}

          {/* 주민 */}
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
                  transform: beanTransform(init.x, init.y, init.dir),
                  backgroundSize: BEAN_SHEET,
                  backgroundPosition: beanBackground(init.frame, v.bean),
                  zIndex: VILLAGER_Z,
                }}
                onPointerDown={(e) => grab(e, v.id)}
                onPointerMove={(e) => drag(e, v.id)}
                onPointerUp={(e) => drop(e, v.id)}
                onPointerCancel={(e) => drop(e, v.id)}
              />
            );
          })}

          {/* 내려오는 자재 */}
          {liveCrates.map((c) => (
            <span
              key={c.id}
              ref={(el) => {
                if (el) crateEls.current.set(c.id, el);
                else crateEls.current.delete(c.id);
              }}
              aria-hidden="true"
              className="town-crate"
              data-mode="fall"
            >
              <span className="town-s town-parachute" style={spriteStyle(TOWN_SPRITES.parachute, -2, 6)} />
              <span className="town-s" style={spriteStyle(TOWN_SPRITES.crates, 0, 0, c.kind)} />
            </span>
          ))}

          {effects.map((fx) => (
            <span
              key={fx.id}
              aria-hidden="true"
              className="town-effect"
              data-big={fx.big}
              style={{ left: `calc(50% + ${fx.x * S}px)`, bottom: fx.y * S }}
            >
              <span className="town-s town-sparkle" style={spriteStyle(TOWN_SPRITES.sparkle, -9, 2)} />
              {fx.text}
            </span>
          ))}

          <span ref={bubbleRef} aria-hidden="true" className="town-bubble" data-show="false">
            {bubble && <span key={bubble.key}>{bubble.text}</span>}
          </span>
        </div>
      </div>
    </div>
  );
}

function paintBean(el: HTMLSpanElement, b: Bean) {
  el.style.transform = beanTransform(b.x, b.y, b.dir);
  el.style.backgroundPosition = beanBackground(b.frame, b.v.bean);
  el.style.zIndex = String(b.mode === "held" ? 400 : VILLAGER_Z);
  el.dataset.hidden = String(b.hidden);
  el.dataset.held = String(b.mode === "held" || b.mode === "fall");
}
