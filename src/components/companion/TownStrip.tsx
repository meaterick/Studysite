"use client";

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import { PixelHeart } from "./PixelIcons";
import { REWARD_KINDS, REWARD_RESOURCE, josa, type RewardSourceKind } from "@/lib/companion/rules";
import {
  FIELD_BUILDING_XP,
  RESOURCE_SOURCES,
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
  type TownSource,
  type TownSprite,
  type TownTalkContext,
  type TownVillager,
  type VillagerFrame,
} from "@/lib/companion/town";

// 콩 마을: 정보 상자 윗변에 서 있는 배경 없는 도트 마을. 처음엔 야생 숲에 콩이 혼자 산다.
// 건물·나무·주민이 모두 바닥선(상자 윗변)을 딛고 서고, 깊이는 겹치는 순서(z)로만 나타낸다.
// 문제를 풀어 받은 보상은 "자원 일"이 된다: 손이 빈 주민(처음엔 콩이)이 숲의 나무·바위로 뛰어가 자원을 모으고,
// 머리에 이고 공사장으로 날라 오면 그만큼 건물이 아래에서부터 올라간다. 높은 건물에는 비계를 세워 올라가 망치질한다.
// 콩이(주인공)는 눌러서 쓰다듬을 수 있고, 오래 쉬다 오면 큰 나무 그늘에서 낮잠을 잔다. 가끔 허브의 다른 곳으로 놀러 간다(KongPet).
// 주민은 100ms마다 DOM을 직접 움직인다(React 렌더링 없이). 움직임 줄이기 설정에서는 모두 제자리에 멈춰 있다.
// 마을이 상자보다 넓으면 옆으로 밀어(끌기·손가락) 둘러본다.

const S = TOWN_SCALE;
const TICK_MS = 100;
const WALK = 0.55;
/** 자원을 가지러 뛰어갈 때 */
const RUN = 2.5;
/** 자원을 이고 공사장으로 갈 때 */
const HAUL = 2;
const CLIMB = 0.6;
/** 집으로 들어가는 길(POI key 자리에 쓴다) */
const HOME = "@home";
/** 숲에서 자원을 모으는 시간(ms) */
const GATHER_MS = 1400;
/** 자원 일이 하나씩 생기는 간격(ms) */
const SPAWN_MS = 900;
/** 맡을 주민을 이만큼(틱) 기다린 일, 한 단계에 이만큼 걸린 일은 곧바로 공사장에 닿은 것으로 친다 */
const JOB_WAIT_TICKS = 900;
const JOB_LEG_TICKS = 450;
/** 낮잠 자는 콩이를 깨우지 않고 이만큼(ms) 두면, 모을 자원이 있을 때 스스로 깬다 */
const NAP_GRACE_MS = 15000;

// 사용자 동작·타이머·효과 안에서만 부른다(렌더링 중에는 쓰지 않는다).
const roll = () => Math.random();
const clock = () => performance.now();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** 움직이지 않는 마을(첫 화면 소개, 움직임 줄이기 설정) */
const frozen = (still: boolean) => still || prefersReducedMotion();

/** 숲에서 모아 공사장으로 가져갈 자원(문제를 처음 맞혀 받은 보상 하나) */
export interface TownJob {
  id: string;
  kind: RewardSourceKind;
  field: string;
  xp: number;
}

/** 허브가 콩이(주인공)를 다룰 때 쓰는 손잡이 */
export interface TownStripApi {
  /** 콩이가 한가하고 화면에 보인다(자원 일·낮잠·밤이 아니다): 허브 다른 곳에 놀러 가도 된다 */
  heroFree(): boolean;
  /** 콩이가 그 자리에서 쏙 숨는다(놀러 가기 직전). 다 숨으면 끝난다 */
  heroDuck(): Promise<void>;
  /** 놀러 갔던 콩이가 마을로 돌아와 빼꼼 나타난다(할 말이 있으면 말풍선) */
  heroPop(line?: string): void;
}

interface Bean {
  v: TownVillager;
  x: number;
  /** 바닥선에서 발까지(서 있으면 0) */
  y: number;
  dir: 1 | -1;
  mode: "walk" | "act" | "inside" | "held" | "fall" | "climb" | "away";
  target: number;
  /** 가는 곳·머무는 곳(POI key, HOME은 집, null은 산책) */
  poi: string | null;
  act: "idle" | "work" | "sit" | "cheer" | "nap";
  until: number;
  vy: number;
  /** 비계를 오르내릴 때 닿을 높이 */
  climbTo: number;
  /** 맡은 자원 일 */
  job: string | null;
  speakOnLand: boolean;
  frame: VillagerFrame;
  hidden: boolean;
  t: number;
}

interface Job {
  j: TownJob;
  /** goods.png 칸(보상 종류 순서) */
  kind: number;
  /** wait: 맡을 주민을 기다림 · go: 숲으로 뛰어감 · gather: 모으는 중 · carry: 이고 나름 · ground: 바닥에 떨어짐 */
  stage: "wait" | "go" | "gather" | "carry" | "ground";
  bean: number | null;
  source: TownSource | null;
  /** 내려놓을 곳(공사장 자리) */
  drop: { x: number; key: string | null } | null;
  /** 바닥에 떨어진 자리 */
  x: number;
  /** 다 모으는 시각 */
  until: number;
  /** 지금 단계를 시작한 틱 */
  since: number;
}

interface Sim {
  beans: Map<number, Bean>;
  jobs: Map<string, Job>;
  drag: { id: number; pointer: number; moved: boolean; sx: number; sy: number; napping: boolean } | null;
  bubble: { id: number; until: number } | null;
  ticks: number;
  running: boolean;
  /** 아직 생기지 않은 자원 일과 다음 일이 생기는 시각 */
  pending: TownJob[];
  spawnAt: number;
  /** 처음 맡을 때 한 번 "숲으로 가요" 소식을 전한다 */
  announced: boolean;
  /** 낮잠 자기 시작한 시각 */
  napSince: number;
  /** 숨기 전에 서 있던 곳(돌아올 자리) */
  heroSpot: number | null;
  /** 콩이가 놀러 가 있는 동안 받은 말 */
  heroLater: string | null;
}

type Effect = { id: number; x: number; y: number; text: string; big: boolean; heart: boolean; dx: number };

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

/** 아직 자원이 하나도 닿지 않은 공사장의 일자리(망치질할 것이 없다) */
function emptySite(plan: TownPlan, key: string): boolean {
  return plan.sites.some((s) => s.pct <= 0 && s.spots.includes(key));
}

/** 처음 그릴 때(서버·브라우저가 같은 값) 주민이 서 있는 자리 */
function initialBean(
  plan: TownPlan,
  v: TownVillager,
  sleepy: boolean
): { x: number; y: number; hidden: boolean; frame: VillagerFrame; dir: 1 | -1; poi: string | null } {
  if (v.hero && sleepy) {
    const shade = findPoi(plan, "bigtree-shade");
    if (shade) return { x: shade.x, y: 0, hidden: false, frame: "sleep", dir: 1, poi: shade.key };
  }
  if (plan.night && !v.nightOwl) return { x: v.homeX, y: 0, hidden: true, frame: "idle", dir: 1, poi: HOME };
  if (plan.night) {
    const keys = v.hero ? ["fire-l", "bigtree-shade"] : ["log-1", "fire-r", "fire-l", "bigtree-shade"];
    const spot = keys.map((k) => findPoi(plan, k)).find((p): p is TownPoi => !!p);
    if (spot) {
      return {
        x: spot.x,
        y: spot.y ?? 0,
        hidden: false,
        frame: spot.act === "sit" ? "sit" : "idle",
        dir: spot.face !== undefined && spot.face < spot.x ? -1 : 1,
        poi: spot.key,
      };
    }
  }
  const job = findPoi(plan, v.job);
  const atJob = !!job && job.x === v.x;
  const idleSite = !!job && emptySite(plan, job.key);
  const raised = atJob && (job.act === "sit" || job.kind === "scaffold");
  const dir: 1 | -1 = job?.face !== undefined && atJob ? (job.face >= v.x ? 1 : -1) : townHash(v.id, 7) < 0.5 ? 1 : -1;
  const working = atJob && job.act === "work" && !idleSite;
  return {
    x: v.x,
    y: raised ? (job.y ?? 0) : 0,
    hidden: false,
    frame: raised && job.act === "sit" ? "sit" : working ? "work-a" : "idle",
    dir,
    poi: raised || working ? v.job : null,
  };
}

export interface TownStripProps {
  plan: TownPlan;
  talk: TownTalkContext;
  /** 숲에서 모아 공사장으로 가져갈 자원. 처음 그릴 때 한 번만 읽는다 */
  jobs?: TownJob[];
  /** 자원 하나가 공사장에 닿았다(움직임 줄이기 설정에서는 처음에 모두 곧바로 닿는다) */
  onDeliver?: (job: TownJob) => void;
  /** 다 지은 건물을 기억하는 localStorage 이름(사용자마다 다름). 없으면 완공 축하를 하지 않는다 */
  storageKey?: string;
  /** 늘어날 때마다 주민들이 만세를 부른다 */
  cheer?: number;
  /** 완공·이사·자원 모으기 같은 마을 소식 */
  onNews?: (text: string) => void;
  /** 멈춘 그림: 주민이 움직이지 않고 들어 올릴 수도 없다 */
  still?: boolean;
  /** 처음 화면 가운데에 둘 곳: 광장(모닥불) 또는 지금 짓는 건물 */
  focus?: "square" | "site";
  label: string;
  /** 콩이가 하는 말(바뀔 때마다 말풍선) */
  heroLine?: { key: number; text: string } | null;
  /** 콩이를 눌렀다(낮잠 중이었으면 napping=true) */
  onHeroPoke?: (napping: boolean) => void;
  /** 콩이가 큰 나무 그늘에서 낮잠을 자며 시작한다(누르면 깬다). 처음 값만 쓰므로 바꾸지 않는다 */
  heroSleepy?: boolean;
  /** 콩이 단추 이름(쓰다듬기·깨우기) */
  heroLabel?: string;
  apiRef?: Ref<TownStripApi>;
}

export default function TownStrip({
  plan,
  talk,
  jobs,
  onDeliver,
  storageKey,
  cheer = 0,
  onNews,
  still = false,
  focus = "square",
  label,
  heroLine = null,
  onHeroPoke,
  heroSleepy = false,
  heroLabel,
  apiRef,
}: TownStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const beanEls = useRef(new Map<number, HTMLSpanElement>());
  const goodsEls = useRef(new Map<string, HTMLSpanElement>());
  const propEls = useRef(new Map<string, HTMLSpanElement>());
  const animEls = useRef(new Map<string, { el: HTMLSpanElement; sp: TownSprite; frames: number }>());
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const planRef = useRef(plan);
  const talkRef = useRef(talk);
  const onNewsRef = useRef(onNews);
  const onDeliverRef = useRef(onDeliver);
  const onHeroPokeRef = useRef(onHeroPoke);
  const firstJobs = useRef(jobs ?? []);
  // 낮잠은 처음 그릴 때만 정한다. 서버가 다시 그려 값이 바뀌어도 지금 모습을 되돌리지 않는다
  const [sleepyAtFirst] = useState(heroSleepy);
  const stillRef = useRef(still);
  const cheerRef = useRef<((ms: number) => void) | null>(null);
  const dropJobRef = useRef<((b: Bean) => void) | null>(null);
  const cheerSeen = useRef(cheer);
  const sim = useRef<Sim>({
    beans: new Map(),
    jobs: new Map(),
    drag: null,
    bubble: null,
    ticks: 0,
    running: false,
    pending: [],
    spawnAt: 0,
    announced: false,
    napSince: 0,
    heroSpot: null,
    heroLater: null,
  });
  const pan = useRef<{ x: number; left: number; pointer: number } | null>(null);
  const seq = useRef(0);
  const [bubble, setBubble] = useState<{ key: number; text: string } | null>(null);
  const [liveJobs, setLiveJobs] = useState<{ id: string; kind: number }[]>([]);
  const [effects, setEffects] = useState<Effect[]>([]);

  /** 반짝이는 글자(+XP·뚝딱!)나 하트를 잠깐 띄운다 */
  const [addEffect] = useState(() => (x: number, y: number, text: string, big = false, heart = false, dx = 0) => {
    const id = ++seq.current;
    setEffects((list) => [...list.slice(-8), { id, x, y, text, big, heart, dx }]);
    window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), heart ? 1100 : 1700);
  });

  /** 주민 머리 위 말풍선(말하는 주민을 따라간다). 움직이지 않는 마을에서는 제자리에 떴다가 사라진다 */
  const [say] = useState(() => (id: number, text: string) => {
    const s = sim.current;
    const ms = Math.min(8000, 2600 + text.length * 80);
    s.bubble = { id, until: clock() + ms };
    setBubble({ key: ++seq.current, text });
    placeBubble(s, bubbleRef.current, clock());
    if (!s.running) window.setTimeout(() => placeBubble(s, bubbleRef.current, clock()), ms + 50);
  });

  /** 지금 화면에 보이는 마을 가로 범위(그림 픽셀) */
  const [viewRange] = useState(() => () => {
    const box = scrollRef.current;
    const width = planRef.current.width;
    if (!box) return { lo: -width / 2, hi: width / 2 };
    const lo = (box.scrollLeft - Math.max(box.scrollWidth, width * S) / 2) / S;
    return { lo, hi: lo + box.clientWidth / S };
  });

  // ─── 주민 상태 맞추기(새 집이 완공되면 새 친구가 숲에서 걸어 들어온다) ───
  useLayoutEffect(() => {
    planRef.current = plan;
    talkRef.current = talk;
    onNewsRef.current = onNews;
    onDeliverRef.current = onDeliver;
    onHeroPokeRef.current = onHeroPoke;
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
      const init = initialBean(plan, v, first && sleepyAtFirst);
      const napping = v.hero && init.frame === "sleep";
      const b: Bean = {
        v,
        x: init.x,
        y: init.y,
        dir: init.dir,
        mode: init.hidden ? "inside" : "act",
        target: init.x,
        poi: init.poi,
        act: napping ? "nap" : init.frame === "sit" ? "sit" : init.frame === "work-a" ? "work" : "idle",
        until: init.hidden || napping ? Infinity : clock() + 1500 + roll() * 6000,
        vy: 0,
        climbTo: 0,
        job: null,
        speakOnLand: false,
        frame: init.frame,
        hidden: init.hidden,
        t: townHash(v.id, 9) * 10,
      };
      if (napping) s.napSince = clock();
      if (!first && !frozen(stillRef.current)) {
        // 이사 오는 친구: 가까운 숲 끝에서 걸어 들어온다
        b.x = (v.x < 0 ? -1 : 1) * (plan.width / 2 - 6);
        b.y = 0;
        b.mode = "walk";
        b.act = "idle";
        b.target = v.x;
        b.poi = v.job;
        b.hidden = false;
      }
      s.beans.set(v.id, b);
    }
    // 마을이 다시 그려지면 React가 처음 자리를 다시 적을 수 있으므로, 화면에 그리기 전에 지금 자리로 되돌린다
    for (const b of s.beans.values()) {
      const el = beanEls.current.get(b.v.id);
      if (el) paintBean(el, b);
    }
  }, [plan, talk, onNews, onDeliver, onHeroPoke, sleepyAtFirst]);

  // ─── 처음 화면: 자원을 가져갈 공사장이 가운데 오도록. 모을 자원이 없으면 콩이가 보이게 하고,
  //     지금 짓는 건물도 한 화면에 들어오면 둘 다 보이게 한다 ───
  const focusRef = useRef(focus);
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    const p = planRef.current;
    const first = firstJobs.current[0];
    let center: number;
    if (first) {
      const site = p.sites.find((x) => x.field === first.field) ?? p.sites.find((x) => x.main);
      center = site ? site.x : p.campfireX;
    } else {
      const heroX = p.villagers[0]?.x ?? p.heroHome;
      const main = focusRef.current === "site" ? p.sites.find((x) => x.main) : undefined;
      const room = box.clientWidth / S - 60;
      center = main && Math.abs(main.x - heroX) <= room ? (main.x + heroX) / 2 : heroX;
    }
    box.scrollLeft = Math.max(0, box.scrollWidth / 2 + center * S - box.clientWidth / 2);
  }, []);

  // ─── 움직이기 ───
  useEffect(() => {
    if (frozen(stillRef.current)) return;
    const s = sim.current;
    let visible = true;
    s.pending = [...firstJobs.current];
    s.spawnAt = clock() + 700;

    const occupied = (b: Bean, key: string) => {
      for (const o of s.beans.values()) if (o !== b && o.poi === key && (o.mode === "act" || o.mode === "walk" || o.mode === "climb")) return true;
      return false;
    };

    const choose = (b: Bean, now: number) => {
      const plan = planRef.current;
      const pois = plan.pois;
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
        // 큰 나무 구멍은 콩이의 집이다
        if (p.kind === "home" && !b.v.hero) return false;
        if ((p.kind === "build" || p.kind === "scaffold") && emptySite(plan, p.key)) return false;
        if (!p.enter && p.act !== "idle" && occupied(b, p.key)) return false;
        return true;
      };
      let pick: TownPoi | null = null;
      if (plan.night) {
        const spots = pois.filter((p) => ["fire", "log", "stargaze", ...(b.v.hero ? ["shade"] : [])].includes(p.kind) && ok(p));
        if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
      } else {
        const job = findPoi(plan, b.v.job);
        const building = !!job && (job.kind === "build" || job.kind === "scaffold");
        const r = roll();
        // 공사를 맡은 주민은 거의 공사장에 붙어 있고, 가끔 쉬러 간다
        if (r < (building ? 0.8 : 0.5) && ok(job)) pick = job;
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

    /** 자원을 모으는 동안 나무·바위를 흔든다(밤에는 불빛 그림도 함께) */
    const shake = (job: Job, on: boolean) => {
      if (!job.source) return;
      for (const key of [job.source.id, `lit-${job.source.id}`]) {
        const el = propEls.current.get(key);
        if (!el) continue;
        if (on) el.dataset.shake = "true";
        else delete el.dataset.shake;
      }
    };

    /** 내려놓을 곳: 지금 짓는 마을 공사장(이 자원으로 분야 건물이 완공되면 그 분야 공사장) → 분야 공사장 → 다 지은 분야 건물 문 → 모닥불 */
    const dropPoint = (job: Job, fromX: number): { x: number; key: string | null } => {
      const plan = planRef.current;
      // 자원은 지금 짓는 건물로 나른다. 이 자원으로 분야 건물이 완공될 때만 그 분야 공사장으로 가서, 완공 소식이 나르는 자리에서 뜬다
      const main = plan.sites.find((x) => x.main);
      const own = plan.sites.find((x) => x.field === job.j.field);
      const finishesOwn = !!own && own.pct * FIELD_BUILDING_XP + job.j.xp >= FIELD_BUILDING_XP;
      const site = (finishesOwn ? own : main) ?? own ?? plan.sites[0];
      if (site) {
        const spots = site.spots.map((k) => findPoi(plan, k)).filter((p): p is TownPoi => !!p && p.kind === "build");
        spots.sort((a, b) => Math.abs(a.x - fromX) - Math.abs(b.x - fromX));
        if (spots[0]) return { x: spots[0].x, key: spots[0].key };
      }
      const field = plan.fields.find((f) => f.field === job.j.field && f.built);
      if (field?.door != null) return { x: field.door, key: null };
      return { x: plan.campfireX + (fromX < plan.campfireX ? -12 : 12), key: null };
    };

    /**
     * 자원을 모을 곳: 보상 종류에 맞는 곳(나무·바위·덤불·수정) 가운데 오가는 길이 가장 짧은 곳.
     * fromX(맡은 주민이 선 곳)를 알면 그곳 → 숲 → 공사장 길이로 잰다. 다른 주민이 가 있는 곳은 되도록 피한다.
     */
    const pickSource = (job: Job, fromX?: number): TownSource => {
      const plan = planRef.current;
      const prefs = RESOURCE_SOURCES[job.j.kind];
      const drop = dropPoint(job, fromX ?? plan.campfireX);
      const taken = new Set<string>();
      for (const other of s.jobs.values()) if (other !== job && other.source && (other.stage === "go" || other.stage === "gather")) taken.add(other.source.id);
      let best: TownSource | null = null;
      let bestCost = Infinity;
      for (const src of plan.sources) {
        const rank = prefs.indexOf(src.kind);
        const cost = Math.abs(src.x - drop.x) + (fromX === undefined ? 0 : Math.abs(src.x - fromX)) + (rank < 0 ? 400 : rank * 60) + (taken.has(src.id) ? 50 : 0);
        if (cost < bestCost) {
          best = src;
          bestCost = cost;
        }
      }
      if (best) return best;
      const side = drop.x < 0 ? -1 : 1;
      return { id: "", kind: "tree", x: drop.x + side * 40, face: drop.x + side * 50 };
    };

    const goalOf = (job: Job) => (job.stage === "ground" ? job.x : job.stage === "carry" ? (job.drop?.x ?? planRef.current.campfireX) : (job.source?.x ?? 0));

    /** 자원 하나가 공사장에 닿았다(또는 너무 오래 걸려서 닿은 것으로 친다) */
    const deliver = (job: Job, at: Bean | null) => {
      shake(job, false);
      s.jobs.delete(job.j.id);
      goodsEls.current.delete(job.j.id);
      setLiveJobs((list) => list.filter((x) => x.id !== job.j.id));
      if (job.bean !== null) {
        const b = s.beans.get(job.bean);
        if (b && b.job === job.j.id) {
          b.job = null;
          if (b !== at && b.mode === "act") b.until = 0;
        }
      }
      onDeliverRef.current?.(job.j);
      if (at) addEffect(at.x, at.y + 15, `+${job.j.xp} XP`, job.kind >= 4);
    };

    /** 맡은 일을 내려놓는다(주민을 들어 올렸을 때): 이고 있던 자원은 그 자리에 떨어진다 */
    const dropJob = (b: Bean) => {
      const job = b.job ? s.jobs.get(b.job) : undefined;
      b.job = null;
      if (!job) return;
      shake(job, false);
      job.bean = null;
      job.since = s.ticks;
      if (job.stage === "carry" || job.stage === "ground") {
        job.stage = "ground";
        job.x = b.x;
      } else job.stage = "wait";
    };
    dropJobRef.current = dropJob;

    const arrive = (b: Bean, now: number) => {
      const plan = planRef.current;
      const job = b.job ? s.jobs.get(b.job) : undefined;
      if (job) {
        if (job.stage === "go") {
          // 숲에 닿았다: 나무를 흔들고 바위를 두드려 자원을 모은다
          job.stage = "gather";
          job.until = now + GATHER_MS;
          job.since = s.ticks;
          b.mode = "act";
          b.act = "work";
          b.until = Infinity;
          if (job.source) b.dir = job.source.face >= b.x ? 1 : -1;
          shake(job, true);
          return;
        }
        if (job.stage === "ground") {
          job.stage = "carry";
          job.since = s.ticks;
          job.drop = dropPoint(job, b.x);
          b.target = job.drop.x;
          return;
        }
        if (job.stage === "carry") {
          const key = job.drop?.key ?? null;
          deliver(job, b);
          // 내려놓은 공사장에서 곧바로 망치질
          const spot = findPoi(planRef.current, key);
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
      }
      b.job = null;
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

    /** 맡을 주민이 없는 자원 일에 손이 빈 주민을 보낸다: 바닥의 주민 → 비계 위 주민 → 집 안의 주민 */
    const assignJobs = () => {
      const plan = planRef.current;
      for (const job of s.jobs.values()) {
        if (job.bean !== null || (job.stage !== "wait" && job.stage !== "ground")) continue;
        if (job.stage === "wait" && (!job.source || !plan.sources.some((x) => x.id === job.source!.id))) job.source = pickSource(job);
        const goal = goalOf(job);
        let best: Bean | null = null;
        let perched: Bean | null = null;
        let indoor: Bean | null = null;
        const nearer = (a: Bean | null, b: Bean) => !a || Math.abs(b.x - goal) < Math.abs(a.x - goal);
        for (const b of s.beans.values()) {
          if (b.job || b.act === "nap" || b.mode === "held" || b.mode === "fall" || b.mode === "climb" || b.mode === "away") continue;
          if (b.mode === "inside") {
            if (nearer(indoor, b)) indoor = b;
            continue;
          }
          if (b.y > 4) {
            if (b.mode === "act" && nearer(perched, b)) perched = b;
            continue;
          }
          if (nearer(best, b)) best = b;
        }
        const b = best ?? perched ?? indoor;
        if (!b) continue;
        job.bean = b.v.id;
        job.since = s.ticks;
        if (job.stage === "wait") {
          // 맡은 주민이 선 곳에서 오가는 길이 가장 짧은 곳으로 간다
          job.source = pickSource(job, b.x);
          job.stage = "go";
        }
        b.job = job.j.id;
        b.poi = null;
        if (b === perched) {
          // 비계 위 주민은 폴짝 뛰어내려 간다
          b.mode = "fall";
          b.vy = 0;
        } else {
          if (b.mode === "inside") b.frame = "walk-a";
          b.hidden = false;
          b.mode = "walk";
          b.y = 0;
          b.target = goalOf(job);
        }
        if (!s.announced) {
          // 콩이가 하는 말이다: 콩이가 직접 가면 "다녀올게요", 친구가 가면 친구 이름을 부른다
          s.announced = true;
          const total = firstJobs.current.length;
          const errand = REWARD_RESOURCE[job.j.kind].errand;
          let text: string;
          if (total > 1) text = plan.population === 1 ? `자원 ${total}개를 하나씩 모아 올게요!` : `자원 ${total}개를 모으러 다 같이 숲으로 가요!`;
          else text = b.v.hero ? `${errand} 숲에 다녀올게요!` : `${josa(b.v.name, "이/가")} ${errand} 숲으로 가요!`;
          onNewsRef.current?.(text);
        }
      }
    };

    /** 아직 생기지 않은 자원 일을 하나씩 만든다(콩이가 깨어 있을 때만) */
    const spawn = (now: number) => {
      if (s.pending.length === 0 || now < s.spawnAt) return;
      const hero = s.beans.get(0);
      if (!hero) return;
      if (hero.act === "nap") {
        // 깨우지 않고 오래 두면 스스로 깨서 자원을 모으러 간다
        if (now - s.napSince < NAP_GRACE_MS || hero.mode !== "act") return;
        hero.act = "cheer";
        hero.until = now + 1400;
        onHeroPokeRef.current?.(true);
      }
      const j = s.pending.shift()!;
      const kind = Math.max(0, REWARD_KINDS.indexOf(j.kind)) % TOWN_SPRITES.goods.frames;
      s.jobs.set(j.id, {
        j,
        kind,
        stage: "wait",
        bean: null,
        source: null,
        drop: null,
        x: 0,
        until: 0,
        since: s.ticks,
      });
      setLiveJobs((list) => [...list, { id: j.id, kind }]);
      s.spawnAt = now + SPAWN_MS;
    };

    cheerRef.current = (ms: number) => {
      const now = clock();
      for (const b of s.beans.values()) {
        if (b.hidden || b.job || b.act === "nap" || b.mode === "held" || b.mode === "fall" || b.mode === "climb" || b.mode === "away") continue;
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
      spawn(now);
      for (const b of s.beans.values()) {
        b.t++;
        const job = b.job ? s.jobs.get(b.job) : undefined;
        if (b.job && !job) b.job = null;
        switch (b.mode) {
          case "walk": {
            if (job) {
              // 가는 길에 마을이 바뀌면(완공·개간) 자원 모을 곳과 공사장을 다시 고른다
              if (job.stage === "go" && job.source && !plan.sources.some((x) => x.id === job.source!.id)) job.source = pickSource(job, b.x);
              if (job.stage === "carry" && (!job.drop || (job.drop.key && !findPoi(plan, job.drop.key)))) job.drop = dropPoint(job, b.x);
              b.target = goalOf(job);
            }
            const dx = b.target - b.x;
            // 자원을 가지러 갈 때는 뛰어가고, 이고 갈 때도 서두른다
            const hurry = !!job && job.stage !== "carry";
            const carrying = job?.stage === "carry";
            const step = hurry ? RUN : carrying ? HAUL : WALK;
            if (Math.abs(dx) <= step) {
              b.x = b.target;
              arrive(b, now);
            } else {
              b.x += Math.sign(dx) * step;
              b.dir = dx > 0 ? 1 : -1;
            }
            const stepFrame = hurry || carrying ? b.t % 2 === 0 : Math.floor(b.t / 2) % 2 === 0;
            if (b.mode === "walk") b.frame = carrying ? (stepFrame ? "carry-a" : "carry-b") : stepFrame ? "walk-a" : "walk-b";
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
            if (job?.stage === "gather") {
              b.frame = Math.floor(b.t / 2) % 2 === 0 ? "work-a" : "work-b";
              if (now >= job.until) {
                // 다 모았다: 머리에 이고 공사장으로
                shake(job, false);
                job.stage = "carry";
                job.since = s.ticks;
                job.drop = dropPoint(job, b.x);
                b.mode = "walk";
                b.target = job.drop.x;
              }
              break;
            }
            if (b.act === "nap") {
              b.frame = "sleep";
              break;
            }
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
              if (job) {
                b.mode = "walk";
                b.target = goalOf(job);
                b.frame = "walk-a";
                break;
              }
              b.mode = "act";
              b.act = "idle";
              b.poi = null;
              b.frame = "idle";
              b.until = now + 3200;
              if (b.speakOnLand) {
                b.speakOnLand = false;
                say(b.v.id, villagerLine(talkRef.current, b.v, roll()));
              }
            }
            break;
          }
          case "held":
          case "away":
            break;
        }
        const el = beanEls.current.get(b.v.id);
        if (el) paintBean(el, b);
      }

      // 자원: 이고 가는 동안 머리 위에, 떨어뜨리면 그 자리 바닥에 있다
      for (const job of s.jobs.values()) {
        const waited = s.ticks - job.since;
        if ((job.stage === "wait" && waited > JOB_WAIT_TICKS) || (job.stage !== "wait" && waited > JOB_LEG_TICKS)) {
          deliver(job, null);
          continue;
        }
        const el = goodsEls.current.get(job.j.id);
        if (!el) continue;
        const carrier = job.bean === null ? undefined : s.beans.get(job.bean);
        if (job.stage === "carry" && carrier) {
          el.dataset.mode = "carry";
          el.style.transform = `translate3d(${(carrier.x - 3.5) * S}px, ${-(carrier.y + 11) * S}px, 0)`;
        } else if (job.stage === "ground") {
          el.dataset.mode = "ground";
          el.style.transform = `translate3d(${(job.x - 3.5) * S}px, 0, 0)`;
        } else el.dataset.mode = "hidden";
      }
      if (s.ticks % 2 === 0) assignJobs();

      // 모닥불·그네·풍차처럼 칸이 여러 개인 그림
      if (s.ticks % 2 === 0) {
        for (const a of animEls.current.values()) {
          const f = Math.floor(s.ticks / (a.frames === 3 ? 2 : 5)) % a.frames;
          a.el.style.backgroundPosition = `${-f * a.sp.w * S}px 0`;
        }
      }

      // 말풍선은 말하는 주민을 따라간다
      if (s.bubble) placeBubble(s, bubbleRef.current, now);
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
      dropJobRef.current = null;
    };
  }, [addEffect, say]);

  // ─── 움직이지 않는 마을: 자원이 곧바로 공사장에 닿는다 ───
  useEffect(() => {
    const list = firstJobs.current;
    if (list.length === 0 || !frozen(stillRef.current)) return;
    for (const j of list) onDeliverRef.current?.(j);
    firstJobs.current = [];
  }, []);

  // ─── 이름을 지어 주거나 많이 쓰다듬으면 주민들이 만세 ───
  useEffect(() => {
    if (cheer === cheerSeen.current) return;
    cheerSeen.current = cheer;
    cheerRef.current?.(2200);
  }, [cheer]);

  // ─── 콩이의 말 ───
  useEffect(() => {
    if (!heroLine) return;
    const s = sim.current;
    const b = s.beans.get(0);
    if (!b) return;
    if (b.mode === "away") {
      s.heroLater = heroLine.text;
      return;
    }
    if (b.mode === "inside") {
      // 큰 나무 구멍 안에 있었으면 얼른 나와서 말한다
      b.hidden = false;
      b.mode = "act";
      b.act = "idle";
      b.poi = null;
      b.until = clock() + 3500;
      const el = beanEls.current.get(0);
      if (el) paintBean(el, b);
    }
    say(0, heroLine.text);
  }, [heroLine, say]);

  // ─── 완공 축하(지난번·방금 전에 없던 건물), 이사 온 친구, 마을 단계 ───
  // 자원이 잇달아 닿아 마을이 금세 다시 그려져도 앞선 축하가 사라지지 않도록, 축하 타이머는 화면을 떠날 때만 지운다.
  const celebrations = useRef(new Set<number>());
  const tierSeen = useRef(0);
  const popSeen = useRef(0);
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
    const prevPop = popSeen.current;
    popSeen.current = plan.villagers.length;
    const grown = prevTier > 0 && plan.tier.tier > prevTier ? plan.tier : null;
    const arrivals = prevPop > 0 ? plan.villagers.slice(prevPop) : [];
    let built: TownProp[] = [];
    if (storageKey) {
      const key = `${storageKey}:built2`;
      const ids = plan.props.filter((p) => p.done).map((p) => p.id);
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
        built = plan.props.filter((p) => p.done && !known.has(p.id));
      }
    }
    const lines: string[] = [];
    if (built.length > 0) {
      const fire = built.some((p) => p.id === "campfire");
      const names = [...new Set(built.filter((p) => p.id !== "campfire").map((p) => p.name).filter((n): n is string => !!n))];
      if (fire) lines.push("화르르! 모닥불이 타올랐어요!");
      if (names.length > 0) lines.push(`뚝딱뚝딱! ${josa(names.join(", "), "이/가")} 완공됐어요!`);
    }
    if (arrivals.length > 0) lines.push(`새 친구 ${josa(arrivals.map((v) => v.name).join(", "), "이/가")} 이사 왔어요!`);
    if (grown) lines.push(`마을이 ${josa(grown.name, "(으)로")} 커졌어요!`);
    if (lines.length === 0) return;
    const timer = window.setTimeout(() => {
      celebrations.current.delete(timer);
      for (const p of built) {
        const sp = TOWN_SPRITES[p.sprite];
        addEffect(p.x + sp.w / 2, p.y + sp.h + 4, p.id === "campfire" ? "화르르!" : "뚝딱!", true);
      }
      if (built.length > 0 || arrivals.length > 0) cheerRef.current?.(2600);
      onNewsRef.current?.(lines.join(" "));
    }, 500);
    celebrations.current.add(timer);
  }, [plan, storageKey, addEffect]);

  // ─── 허브가 콩이를 부르는 손잡이 ───
  useImperativeHandle(
    apiRef,
    () => ({
      heroFree: () => {
        const s = sim.current;
        const b = s.beans.get(0);
        if (!s.running || !b || planRef.current.night || s.pending.length > 0 || s.jobs.size > 0 || s.drag) return false;
        if (b.hidden || b.job || b.act === "nap" || b.y > 0 || (b.mode !== "act" && b.mode !== "walk")) return false;
        const view = viewRange();
        return b.x > view.lo + 8 && b.x < view.hi - 8;
      },
      heroDuck: () =>
        new Promise<void>((resolve) => {
          const s = sim.current;
          const b = s.beans.get(0);
          const el = beanEls.current.get(0);
          if (!b || !el) {
            resolve();
            return;
          }
          s.heroSpot = b.x;
          b.mode = "away";
          b.poi = null;
          b.frame = "idle";
          paintBean(el, b);
          el.dataset.duck = "true";
          window.setTimeout(() => {
            delete el.dataset.duck;
            // 그사이 돌아왔으면(heroPop) 숨기지 않는다
            if (b.mode === "away") b.hidden = true;
            paintBean(el, b);
            resolve();
          }, 320);
        }),
      heroPop: (line) => {
        const s = sim.current;
        const b = s.beans.get(0);
        const el = beanEls.current.get(0);
        if (!b || !el) return;
        const view = viewRange();
        const spot = s.heroSpot;
        b.x = spot !== null && spot > view.lo + 8 && spot < view.hi - 8 ? spot : Math.round((view.lo + view.hi) / 2);
        b.y = 0;
        b.hidden = false;
        b.mode = "act";
        b.act = "cheer";
        b.poi = null;
        b.until = clock() + 1400;
        delete el.dataset.duck;
        paintBean(el, b);
        el.dataset.pop = "true";
        window.setTimeout(() => delete el.dataset.pop, 520);
        const text = line ?? s.heroLater;
        s.heroLater = null;
        if (text) say(0, text);
      },
    }),
    [say, viewRange]
  );

  // ─── 주민 들었다 놓기, 콩이 쓰다듬기 ───
  const hearts = (b: Bean, count: number) => {
    for (let i = 0; i < count; i++) addEffect(b.x, b.y + 13, "", false, true, Math.round((roll() - 0.5) * 14) + (i - (count - 1) / 2) * 6);
  };

  const worldPoint = (clientX: number, clientY: number) => {
    const rect = worldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: (clientX - (rect.left + rect.width / 2)) / S, y: (rect.bottom - clientY) / S };
  };

  const grab = (e: ReactPointerEvent<HTMLSpanElement>, id: number) => {
    const s = sim.current;
    if (frozen(stillRef.current) || !s.running) {
      // 움직이지 않는 마을에서도 콩이는 쓰다듬고 깨울 수 있다(제자리에서)
      const hero = id === 0 && !stillRef.current ? s.beans.get(0) : undefined;
      if (!hero || hero.hidden) return;
      const napping = hero.act === "nap";
      if (napping) {
        hero.act = "idle";
        hero.frame = "idle";
        const el = beanEls.current.get(0);
        if (el) paintBean(el, hero);
      }
      onHeroPokeRef.current?.(napping);
      return;
    }
    const b = s.beans.get(id);
    if (!b || b.hidden || s.drag || b.mode === "away") return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const napping = b.act === "nap";
    dropJobRef.current?.(b);
    b.act = "idle";
    b.mode = "held";
    b.frame = "held";
    s.drag = { id, pointer: e.pointerId, moved: false, sx: e.clientX, sy: e.clientY, napping };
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
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (b.v.hero && (!d.moved || d.napping)) {
      // 콩이를 콕 누르면 쓰다듬기(말은 허브가 정한다)
      hearts(b, d.napping ? 1 : 2);
      onHeroPokeRef.current?.(d.napping);
      return;
    }
    b.speakOnLand = true;
  };

  /** 키보드로 콩이 쓰다듬기 */
  const pokeKey = (e: ReactKeyboardEvent<HTMLSpanElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const s = sim.current;
    const b = s.beans.get(0);
    if (!b || b.hidden || b.mode === "away") return;
    const napping = b.act === "nap";
    if (!s.running) {
      if (napping) {
        b.act = "idle";
        b.frame = "idle";
        const el = beanEls.current.get(0);
        if (el) paintBean(el, b);
      }
    } else if (napping || (!b.job && (b.mode === "act" || b.mode === "walk") && b.y === 0)) {
      b.act = "idle";
      b.y += 7;
      b.mode = "fall";
      b.vy = 0;
      b.poi = null;
    }
    hearts(b, napping ? 1 : 2);
    onHeroPokeRef.current?.(napping);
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
  const registerProp = (key: string) => (el: HTMLSpanElement | null) => {
    if (el) propEls.current.set(key, el);
    else propEls.current.delete(key);
  };

  const sourceIds = new Set(plan.sources.map((x) => x.id));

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
                  <span className="town-s town-rising" style={{ ...propStyle(p, 0), clipPath: `inset(${(sp.h - p.site.rows) * S}px 0 0 0)` }} />
                  {p.site.deck > 0 && <span className="town-s town-scaffold" style={scaffoldStyle(p, p.site.deck)} />}
                </span>
              );
            }
            const animated = p.anim > 1;
            const source = sourceIds.has(p.id);
            return (
              <span
                key={p.id}
                ref={animated ? registerAnim(p.id, TOWN_SPRITES[p.sprite], p.anim) : source ? registerProp(p.id) : undefined}
                aria-hidden="true"
                className="town-s"
                data-town-fire={p.id === "campfire" ? "" : undefined}
                style={propStyle(p)}
              />
            );
          })}

          {/* 밤: 창문 불빛, 큰 나무 구멍의 불빛, 반짝이는 수정 */}
          {plan.night &&
            plan.props
              .filter((p) => p.lit !== null)
              .map((p) => (
                <span
                  key={`lit-${p.id}`}
                  ref={sourceIds.has(p.id) ? registerProp(`lit-${p.id}`) : undefined}
                  aria-hidden="true"
                  className="town-s town-lit"
                  style={propStyle(p, p.lit!)}
                />
              ))}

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

          {/* 주민(맨 앞은 콩이) */}
          {plan.villagers.map((v) => {
            const init = initialBean(plan, v, sleepyAtFirst);
            const hero = v.hero && !still;
            return (
              <span
                key={v.id}
                ref={(el) => {
                  if (el) beanEls.current.set(v.id, el);
                  else beanEls.current.delete(v.id);
                }}
                aria-hidden={hero ? undefined : true}
                role={hero ? "button" : undefined}
                tabIndex={hero ? 0 : undefined}
                aria-label={hero ? (heroLabel ?? `${v.name} 쓰다듬기`) : undefined}
                className="town-bean"
                data-hero={v.hero ? "true" : undefined}
                data-hidden={init.hidden}
                style={{
                  transform: beanTransform(init.x, init.y, init.dir),
                  backgroundSize: BEAN_SHEET,
                  backgroundPosition: beanBackground(init.frame, v.bean),
                  zIndex: VILLAGER_Z + (v.hero ? 1 : 0),
                }}
                onPointerDown={(e) => grab(e, v.id)}
                onPointerMove={(e) => drag(e, v.id)}
                onPointerUp={(e) => drop(e, v.id)}
                onPointerCancel={(e) => drop(e, v.id)}
                onKeyDown={hero ? pokeKey : undefined}
              />
            );
          })}

          {/* 주민이 이고 나르는 자원 */}
          {liveJobs.map((g) => (
            <span
              key={g.id}
              ref={(el) => {
                if (el) goodsEls.current.set(g.id, el);
                else goodsEls.current.delete(g.id);
              }}
              aria-hidden="true"
              className="town-goods"
              data-mode="hidden"
            >
              <span className="town-s" style={spriteStyle(TOWN_SPRITES.goods, 0, 0, g.kind)} />
            </span>
          ))}

          {effects.map((fx) => (
            <span
              key={fx.id}
              aria-hidden="true"
              className={fx.heart ? "town-heart" : "town-effect"}
              data-big={fx.big}
              style={{ left: `calc(50% + ${fx.x * S}px)`, bottom: fx.y * S, "--heart-dx": `${fx.dx}px` } as CSSProperties}
            >
              {fx.heart ? (
                <PixelHeart size={12} />
              ) : (
                <>
                  <span className="town-s town-sparkle" style={spriteStyle(TOWN_SPRITES.sparkle, -9, 2)} />
                  {fx.text}
                </>
              )}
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

/** 말풍선을 말하는 주민 머리 위에 놓는다. 말할 시간이 지났거나 주민이 안 보이면 숨긴다 */
function placeBubble(s: Sim, el: HTMLSpanElement | null, now: number) {
  if (!el) return;
  const bub = s.bubble;
  const b = bub ? s.beans.get(bub.id) : undefined;
  if (!bub || !b || now > bub.until || b.hidden) {
    s.bubble = null;
    el.dataset.show = "false";
    return;
  }
  el.dataset.show = "true";
  el.style.transform = `translate3d(calc(${b.x * S}px - 50%), ${-(b.y + 15) * S}px, 0)`;
}

function paintBean(el: HTMLSpanElement, b: Bean) {
  el.style.transform = beanTransform(b.x, b.y, b.dir);
  el.style.backgroundPosition = beanBackground(b.frame, b.v.bean);
  el.style.zIndex = String(b.mode === "held" ? 400 : VILLAGER_Z + (b.v.hero ? 1 : 0));
  el.dataset.hidden = String(b.hidden);
  el.dataset.held = String(b.mode === "held" || b.mode === "fall");
}
