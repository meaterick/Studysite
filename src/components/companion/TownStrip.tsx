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
import { RESOURCE_INFO, RESOURCES, josa, noResources, resourceList, resourceWords } from "@/lib/companion/rules";
import { SEASONS } from "@/lib/companion/world";
import {
  FIELD_BUILDING_XP,
  SOURCE_KINDS,
  TOWN_SCALE,
  TOWN_SPRITES,
  VILLAGER_FRAMES,
  VILLAGER_ROWS,
  VILLAGER_Z,
  critterThing,
  doorLine,
  townHash,
  townOwnerId,
  townThing,
  villagerLine,
  type TownChips,
  type TownCritter,
  type TownPlan,
  type TownPoi,
  type TownPokeMotion,
  type TownProp,
  type TownSource,
  type TownSprite,
  type TownTalkContext,
  type TownThing,
  type TownTrip,
  type TownVillager,
  type VillagerFrame,
} from "@/lib/companion/town";

// 콩 마을: 정보 상자 윗변에 서 있는 배경 없는 도트 마을. 처음엔 숲과 동물뿐인 야생에 콩이 혼자 산다.
// 건물·나무·주민·동물이 모두 바닥선(상자 윗변)을 딛고 서고, 깊이는 겹치는 순서(z)로만 나타낸다.
// 문제를 풀어 받은 보상은 "숲에 다녀올 일"이 된다(나무·돌·식량 가운데 한 가지): 손이 빈 주민(처음엔 콩이)이
// 나무를 베어 넘기고, 바위를 캐고, 덤불 열매(콩밭이 생기면 콩)를 따서 머리에 이고 공사장으로 나른다.
// 자원이 닿을 때마다 건물이 아래에서부터 올라가고, 높은 건물에는 비계를 세워 올라가 망치질한다.
// 베어 낸 자리엔 그루터기가 남았다가 어린나무를 거쳐 다시 나무가 되고, 딴 열매도 한참 뒤에 다시 열린다.
// 토끼가 깡충거리고(주민이 다가오면 달아난다), 새가 나무 꼭대기를 옮겨 다니고, 나비가 들꽃 둘레를 날고, 밤엔 반딧불이 뜬다.
// 기차역이 생기면 가끔 기차가 지나가고, 별빛 로켓을 만들면 가끔 하늘로 날아올랐다가 새 로켓이 선다.
// 콩이(주인공)는 눌러서 쓰다듬을 수 있고, 오래 쉬다 오면 큰 나무 그늘에서 낮잠을 잔다. 가끔 허브의 다른 곳으로 놀러 간다(KongPet).
// 주민과 동물은 100ms마다 DOM을 직접 움직인다(React 렌더링 없이). 움직임 줄이기 설정에서는 모두 제자리에 멈춰 있다.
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
/** 자원을 모으는 시간(ms): 나무를 베어 넘기는 일이 가장 오래 걸린다 */
const GATHER_MS: Record<TownSource["kind"], number> = { tree: 2200, rock: 1700, boulder: 1900, bush: 1200, farm: 1300 };
/** 베어 넘긴 나무는 그루터기로 이만큼(ms) 있다가 어린나무가 되고, 다시 이만큼 지나면 다 자란다 */
const STUMP_MS = 40000;
const SAPLING_MS = 40000;
/** 딴 덤불 열매가 다시 열리는 시간(ms) */
const BERRY_MS = 45000;
/** 기차·로켓이 다시 오는 간격(ms, 최소·최대) */
const TRAIN_GAP = [30000, 75000] as const;
const ROCKET_GAP = [50000, 110000] as const;
/** 기차가 한 틱에 가는 거리(그림 픽셀) */
const TRAIN_SPEED = 2.6;
/** 로켓이 날아올라 사라지는 시간, 새 로켓이 서기까지(ms) */
const ROCKET_FLY_MS = 4200;
const ROCKET_BACK_MS = 9000;
/** 자원 일이 하나씩 생기는 간격(ms) */
const SPAWN_MS = 900;
/** 맡을 주민을 이만큼(틱) 기다린 일, 한 단계에 이만큼 걸린 일은 곧바로 공사장에 닿은 것으로 친다 */
const JOB_WAIT_TICKS = 900;
const JOB_LEG_TICKS = 450;
/** 낮잠 자는 콩이를 깨우지 않고 이만큼(ms) 두면, 모을 자원이 있을 때 스스로 깬다 */
const NAP_GRACE_MS = 15000;
/** 무언가를 누르면 소리 글자가 떠오르는 동안 이름표를 이만큼(ms) 쉰다 */
const TAG_QUIET_MS = 1000;

// 사용자 동작·타이머·효과 안에서만 부른다(렌더링 중에는 쓰지 않는다).
const roll = () => Math.random();
const clock = () => performance.now();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** 움직이지 않는 마을(첫 화면 소개, 움직임 줄이기 설정) */
const frozen = (still: boolean) => still || prefersReducedMotion();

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
  j: TownTrip;
  /** goods.png 칸(나무·돌·식량) */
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
  /** 아직 생기지 않은 숲 일과 다음 일이 생기는 시각 */
  pending: TownTrip[];
  spawnAt: number;
  /** 처음 맡을 때 한 번 "숲으로 가요" 소식을 전한다 */
  announced: boolean;
  /** 낮잠 자기 시작한 시각 */
  napSince: number;
  /** 숨기 전에 서 있던 곳(돌아올 자리) */
  heroSpot: number | null;
  /** 콩이가 놀러 가 있는 동안 받은 말 */
  heroLater: string | null;
  /** 베어 넘긴 나무(그루터기 → 어린나무 → 다시 나무) */
  felled: Map<string, Felled>;
  /** 열매를 딴 덤불과 다시 열리는 시각 */
  picked: Map<string, number>;
  critters: Map<string, Critter>;
  /** called: 기차역을 눌러 기차를 부른 곳(역 가운데). 보이는 화면 바로 밖에서 들어온다 */
  train: { x: number; dir: 1 | -1; on: boolean; next: number; called: number | null };
  rocket: { stage: "pad" | "fly" | "gone"; next: number };
}

/** 베어 넘긴 나무 한 그루 */
interface Felled {
  id: string;
  /** 밑동 가운데(마을 x) */
  x: number;
  z: number;
  at: number;
  stage: "stump" | "sapling";
}

/** 숲의 동물 한 마리 */
interface Critter {
  c: TownCritter;
  x: number;
  /** 바닥선에서 발까지 */
  y: number;
  dir: 1 | -1;
  /** 토끼: sit(앉아 쉼)·hop(깡충) / 새: perch(앉음)·fly(날아감) / 나비·반딧불: fly */
  mode: "sit" | "hop" | "perch" | "fly";
  frame: number;
  until: number;
  /** 가는 곳(토끼·새·나비) */
  tx: number;
  ty: number;
  /** 날기 시작한 곳과 진행(0~1, 새) */
  fx: number;
  fy: number;
  p: number;
  /** 토끼가 풀을 뜯는 중 */
  eat: boolean;
  /** 새가 앉은 나무 */
  perch: string | null;
  t: number;
}

type Chips = TownChips;
type Effect = { id: number; x: number; y: number; text: string; big: boolean; heart: boolean; dx: number; chips?: Chips };

/** 마우스를 올리거나 누른 것 */
interface TownHit {
  /** 같은 것인지 알아보는 이름(prop:… · felled:… · critter:… · bean:… · train · balloon) */
  key: string;
  kind: "prop" | "felled" | "critter" | "bean" | "train" | "balloon";
  /** 그림 id(겹쳐 그린 그림이면 주인 그림) · 동물 id · 주민 번호 */
  id: string;
  thing: TownThing;
  /** 가운데 x, 윗변·아랫변 높이(그림 픽셀): 이름표와 소리 글자를 띄울 곳 */
  cx: number;
  top: number;
  bottom: number;
  /** 테두리가 빛나는 그림 */
  glow: HTMLElement[];
  /** 누르면 흔들리는 그림 */
  move: HTMLElement[];
}

/** 눌렀을 때 움직임(지금 움직이는 중이어도 그 위에 더한다: 도끼질 흔들림·자라나기·로켓 발사와 겹쳐도 된다) */
const POKES: Record<TownPokeMotion, { frames: Keyframe[]; ms: number }> = {
  sway: { frames: [{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "3deg" }, { rotate: "-1.5deg" }, { rotate: "0deg" }], ms: 600 },
  bounce: { frames: [{ translate: "0 0" }, { translate: "0 -4px" }, { translate: "0 0" }, { translate: "0 -1.5px" }, { translate: "0 0" }], ms: 420 },
  jolt: { frames: [{ translate: "0 0" }, { translate: "-2px 0" }, { translate: "2px 0" }, { translate: "-1px 0" }, { translate: "0 0" }], ms: 280 },
};

function wiggle(el: HTMLElement, motion: TownPokeMotion) {
  const m = POKES[motion];
  try {
    el.animate(m.frames, { duration: m.ms, easing: "ease-out", composite: "add" });
  } catch {
    // 움직임을 더하지 못하는 브라우저에서는 소리 글자와 부스러기만 뜬다
  }
}

/** 그림 시트의 불투명한 칸(한 번만 읽는다). 읽지 못했으면 "none": 네모 칸 전체를 그림으로 친다 */
type SpriteMask = { w: number; h: number; alpha: Uint8Array };
const spriteMasks = new Map<string, SpriteMask | "loading" | "none">();

function spriteMask(url: string): SpriteMask | null {
  const known = spriteMasks.get(url);
  if (known !== undefined) return typeof known === "string" ? null : known;
  spriteMasks.set(url, "loading");
  const img = new Image();
  img.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("no 2d canvas");
      ctx.drawImage(img, 0, 0);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const alpha = new Uint8Array(canvas.width * canvas.height);
      for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
      spriteMasks.set(url, { w: canvas.width, h: canvas.height, alpha });
    } catch {
      spriteMasks.set(url, "none");
    }
  };
  img.onerror = () => spriteMasks.set(url, "none");
  img.src = url;
  return null;
}

/**
 * 그림 칸(frame)의 (lx, ly) 자리(그림 왼쪽 아래가 0, 그림 픽셀)에 색이 있는지. 투명한 곳은 누른 것으로 치지 않는다.
 * 가로등처럼 가는 것도 누르기 쉽게 둘레 한 칸까지 본다. 그림을 아직 못 읽었으면 네모 칸 전체를 그림으로 친다.
 */
function spriteSolid(sp: TownSprite, frame: number, lx: number, ly: number): boolean {
  const m = spriteMask(sp.url);
  if (!m) return true;
  const cx = Math.floor(lx);
  const cy = sp.h - 1 - Math.floor(ly);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || py < 0 || px >= sp.w || py >= sp.h) continue;
      const sx = frame * sp.w + px;
      if (sx < m.w && py < m.h && m.alpha[py * m.w + sx] > 24) return true;
    }
  }
  return false;
}

/** 토끼·새 그림 칸 */
const RABBIT = { sit: 0, blink: 1, hopA: 2, hopB: 3, eat: 4 } as const;
const BIRD = { perch: 0, peck: 1, flyA: 2, flyB: 3 } as const;

function critterSprite(kind: TownCritter["kind"]): TownSprite | null {
  if (kind === "rabbit") return TOWN_SPRITES.rabbit;
  if (kind === "bird") return TOWN_SPRITES.bird;
  if (kind === "butterfly") return TOWN_SPRITES.butterfly;
  return null;
}

/** 처음 그릴 때(서버·브라우저가 같은 값) 동물이 있는 자리. 새는 나무 꼭대기에 발을 살짝 묻고 앉는다 */
function initialCritter(c: TownCritter): Critter {
  const bird = c.kind === "bird";
  const y = bird ? Math.max(0, c.y - 2) : c.y;
  return {
    c,
    x: c.x,
    y,
    dir: townHash(Math.round(c.x), Math.round(c.y), 17) < 0.5 ? 1 : -1,
    mode: c.kind === "rabbit" ? "sit" : bird ? "perch" : "fly",
    frame: 0,
    until: 0,
    tx: c.x,
    ty: y,
    fx: c.x,
    fy: y,
    p: 1,
    eat: false,
    perch: c.perch ?? null,
    t: Math.floor(townHash(Math.round(c.x), 3, 5) * 40),
  };
}

function critterTransform(c: Critter): string {
  const w = critterSprite(c.c.kind)?.w ?? 2;
  return `translate3d(${(c.x - w / 2) * S}px, ${-c.y * S}px, 0) scaleX(${c.dir})`;
}

function critterBackground(c: Critter): string | undefined {
  const sp = critterSprite(c.c.kind);
  return sp ? `${-c.frame * sp.w * S}px ${-c.c.variant * sp.h * S}px` : undefined;
}

/** 동물이 서는 깊이: 토끼는 주민 바로 앞(덤불 뒤), 새는 앉은 나무 앞, 날 때는 모든 것 앞 */
function critterZ(c: Critter): number {
  if (c.c.kind === "bird") return c.mode === "fly" ? 130 : 47;
  if (c.c.kind === "rabbit") return VILLAGER_Z + 6;
  return 98;
}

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
  /** 숲에 다녀올 일(보상 하나로 모은 자원 한 가지씩). 처음 그릴 때 한 번만 읽는다 */
  jobs?: TownTrip[];
  /** 일 하나가 공사장에 닿았다(움직임 줄이기 설정에서는 처음에 모두 곧바로 닿는다) */
  onDeliver?: (trip: TownTrip) => void;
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
  const critterEls = useRef(new Map<string, HTMLSpanElement>());
  const trainRef = useRef<HTMLSpanElement>(null);
  const flameRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  /** 누른 것에 마을이 반응한다(새·토끼·기차·로켓·집 안 주민). 소리 글자를 바꾸려면 글자를, 띄우지 않으려면 null을 돌려준다 */
  const reactRef = useRef<((hit: TownHit, at: { x: number; y: number }) => string | null | undefined) | null>(null);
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
    felled: new Map(),
    picked: new Map(),
    critters: new Map(),
    train: { x: 0, dir: 1, on: false, next: 0, called: null },
    rocket: { stage: "pad", next: 0 },
  });
  const pan = useRef<{ x: number; left: number; pointer: number } | null>(null);
  const seq = useRef(0);
  const [bubble, setBubble] = useState<{ key: number; text: string } | null>(null);
  const [liveJobs, setLiveJobs] = useState<{ id: string; kind: number }[]>([]);
  const [effects, setEffects] = useState<Effect[]>([]);
  /** 베어 넘긴 나무 자리에 남은 그루터기·어린나무 */
  const [stumps, setStumps] = useState<Felled[]>([]);

  /** 반짝이는 글자(+XP·뚝딱!)나 하트를 잠깐 띄운다 */
  const [addEffect] = useState(() => (x: number, y: number, text: string, big = false, heart = false, dx = 0) => {
    const id = ++seq.current;
    setEffects((list) => [...list.slice(-8), { id, x, y, text, big, heart, dx }]);
    window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), heart ? 1100 : 1700);
  });

  /** 도끼질·곡괭이질·열매 따기 때 튀는 부스러기 */
  const [addChips] = useState(() => (x: number, y: number, chips: Chips) => {
    const id = ++seq.current;
    setEffects((list) => [...list.slice(-8), { id, x, y, text: "", big: false, heart: false, dx: 0, chips }]);
    window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), 700);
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

  // ─── 눌러 보기: 나무·바위·동물·건물에 마우스를 올리면 테두리가 빛나며 이름표가 뜨고,
  //     누르면 소리 글자와 부스러기가 튀며 살짝 움직인다(새는 날아가고 토끼는 달아나고, 집을 두드리면 주민이 나온다).
  //     손가락으로 누르면 이름표를 잠깐 보여 준다. 그림의 투명한 곳은 누른 것으로 치지 않는다. ───
  const [touch] = useState(() => {
    let hover: TownHit | null = null;
    /** 마우스가 마을 위에 있는 곳(화면 좌표) */
    let pointer: { x: number; y: number } | null = null;
    /** 누르기 시작한 곳(조금이라도 끌면 누르기가 아니라 둘러보기다) */
    let tap: { id: number; x: number; y: number; at: number } | null = null;
    let frame = 0;
    let tagTimer = 0;
    /** 누른 뒤 소리 글자가 떠오르는 동안은 이름표를 쉰다(같은 자리에 겹친다) */
    let quietUntil = 0;
    const poked = new Map<string, number>();

    const worldAt = (clientX: number, clientY: number) => {
      const rect = worldRef.current?.getBoundingClientRect();
      if (!rect) return null;
      return { x: (clientX - (rect.left + rect.width / 2)) / S, y: (rect.bottom - clientY) / S };
    };

    /** (clientX, clientY)에 있는 것 가운데 맨 앞의 것. 주민은 주민 그림을 직접 가리킬 때만 */
    const hitAt = (clientX: number, clientY: number, target: Element | null): TownHit | null => {
      const world = worldRef.current;
      const pt = worldAt(clientX, clientY);
      if (!world || !pt) return null;
      const plan = planRef.current;
      const s = sim.current;
      const beanEl = target?.closest<HTMLElement>(".town-bean") ?? null;
      if (beanEl && world.contains(beanEl)) {
        const b = s.beans.get(Number(beanEl.dataset.bean));
        if (!b || b.hidden) return null;
        const label = b.v.hero && b.act === "nap" ? `${b.v.name} · 쿨쿨` : b.v.name;
        return {
          key: `bean:${b.v.id}`,
          kind: "bean",
          id: String(b.v.id),
          thing: { label, sound: "", chips: null, motion: null },
          cx: b.x,
          top: b.y + 12,
          bottom: b.y,
          glow: [beanEl],
          move: [],
        };
      }
      const now = clock();
      const seasonFrame = Math.max(0, SEASONS.indexOf(plan.season));
      // 깊이(z)가 같으면 나중에 그린 것이 앞이므로, 그리는 차례대로 보며 같거나 더 앞인 것으로 바꾼다
      let best: { z: number; kind: TownHit["kind"]; id: string } | null = null;
      const near = (lx: number, ly: number, w: number, h: number) => lx >= -1 && ly >= -1 && lx <= w + 1 && ly <= h + 1;
      for (const p of plan.props) {
        if (best && p.z < best.z) continue;
        if ((p.site && plan.wild) || s.felled.has(p.id)) continue;
        if (p.id === "rocket-ship" && s.rocket.stage !== "pad") continue;
        if (p.sprite === "berries" && (s.picked.get(townOwnerId(p.id)) ?? 0) > now) continue;
        const sp = TOWN_SPRITES[p.sprite];
        const lx = pt.x - p.x;
        const ly = pt.y - p.y;
        if (near(lx, ly, sp.w, sp.h) && spriteSolid(sp, p.site ? 0 : p.frame, lx, ly)) best = { z: p.z, kind: "prop", id: p.id };
      }
      for (const f of s.felled.values()) {
        if (best && f.z + 1 < best.z) continue;
        const sp = f.stage === "stump" ? TOWN_SPRITES.stump : TOWN_SPRITES.sapling;
        const frameNo = f.stage === "stump" ? (plan.season === "winter" ? 1 : 0) : seasonFrame;
        const lx = pt.x - Math.round(f.x - sp.w / 2);
        if (near(lx, pt.y, sp.w, sp.h) && spriteSolid(sp, frameNo, lx, pt.y)) best = { z: f.z + 1, kind: "felled", id: f.id };
      }
      if (plan.balloon && (!best || best.z <= 5)) {
        const sp = TOWN_SPRITES["deco-balloon"];
        const lx = pt.x - 54;
        const ly = pt.y - (plan.height - 26);
        // 둥실둥실 떠 있으므로 위쪽을 조금 넉넉히 본다
        if (lx >= 0 && lx <= sp.w && ly >= -1 && ly <= sp.h + 4) best = { z: 5, kind: "balloon", id: "balloon" };
      }
      const train = s.train;
      if (plan.rails && train.on && (!best || best.z <= VILLAGER_Z - 1)) {
        const sp = TOWN_SPRITES.train;
        if (pt.x >= train.x && pt.x <= train.x + sp.w && pt.y >= 0 && pt.y <= sp.h) best = { z: VILLAGER_Z - 1, kind: "train", id: "train" };
      }
      for (const c of s.critters.values()) {
        if (plan.night && (c.c.kind === "rabbit" || c.c.kind === "butterfly")) continue;
        // 동물은 풀포기·덤불 뒤에 숨어 있어도 동물을 가리킨 것으로 친다(작고 살아 있어서 노리고 누르는 것이다)
        const z = critterZ(c) + 20;
        if (best && z < best.z) continue;
        const sp = critterSprite(c.c.kind);
        const w = sp?.w ?? 2;
        const h = sp?.h ?? 2;
        // 작은 것(새·나비·반딧불)일수록 둘레를 넉넉히 잡는다
        const pad = c.c.kind === "rabbit" ? 1 : 3;
        if (pt.x >= c.x - w / 2 - pad && pt.x <= c.x + w / 2 + pad && pt.y >= c.y - 1 && pt.y <= c.y + h + pad) best = { z, kind: "critter", id: c.c.id };
      }
      if (!best) return null;

      if (best.kind === "prop") {
        const owner = townOwnerId(best.id);
        const ownerProp = plan.props.find((p) => p.id === owner) ?? plan.props.find((p) => p.id === best.id);
        const found = ownerProp ? townThing(ownerProp, plan.season) : null;
        if (!found) return null;
        // 로켓이 날아간 동안에는 빈 발사대만 남는다
        const thing = owner === "rocket" && s.rocket.stage !== "pad" ? { ...found, label: "빈 발사대" } : found;
        // 겹쳐 그린 그림(열매·풍차 날개·로켓·밤 불빛)과 함께 빛나고 함께 움직인다
        const members = plan.props.filter((p) => townOwnerId(p.id) === owner && !(p.id === "rocket-ship" && s.rocket.stage !== "pad"));
        let lo = Infinity;
        let hi = -Infinity;
        let top = 0;
        let bottom = Infinity;
        for (const p of members) {
          const sp = TOWN_SPRITES[p.sprite];
          lo = Math.min(lo, p.x);
          hi = Math.max(hi, p.x + sp.w);
          top = Math.max(top, p.y + sp.h);
          bottom = Math.min(bottom, p.y);
        }
        const els = members.flatMap((p) => [...world.querySelectorAll<HTMLElement>(`[data-prop="${p.id}"]`)]);
        return {
          key: `prop:${owner}`,
          kind: "prop",
          id: owner,
          thing,
          cx: (lo + hi) / 2,
          top,
          bottom,
          glow: els.filter((el) => el.dataset.lit === undefined && !el.classList.contains("town-scaffold")),
          move: thing.motion ? els : [],
        };
      }
      if (best.kind === "felled") {
        const f = s.felled.get(best.id);
        if (!f) return null;
        const sprite = f.stage === "stump" ? "stump" : "sapling";
        const thing = townThing({ sprite, name: undefined, frame: 0, site: undefined }, plan.season);
        if (!thing) return null;
        const els = [...world.querySelectorAll<HTMLElement>(`[data-felled="${f.id}"]`)];
        return { key: `felled:${f.id}`, kind: "felled", id: f.id, thing, cx: f.x, top: TOWN_SPRITES[sprite].h, bottom: 0, glow: els, move: els };
      }
      if (best.kind === "balloon") {
        const thing = townThing({ sprite: "deco-balloon", name: undefined, frame: 0, site: undefined }, plan.season);
        const el = world.querySelector<HTMLElement>(".town-balloon");
        if (!thing) return null;
        return { key: "balloon", kind: "balloon", id: "balloon", thing, cx: 62, top: plan.height - 2, bottom: plan.height - 26, glow: el ? [el] : [], move: [] };
      }
      if (best.kind === "train") {
        const thing = townThing({ sprite: "train", name: undefined, frame: 0, site: undefined }, plan.season);
        const el = trainRef.current;
        if (!thing) return null;
        const sp = TOWN_SPRITES.train;
        return { key: "train", kind: "train", id: "train", thing, cx: train.x + sp.w / 2, top: sp.h, bottom: 0, glow: el ? [el] : [], move: [] };
      }
      const c = s.critters.get(best.id);
      const el = critterEls.current.get(best.id);
      if (!c) return null;
      const h = critterSprite(c.c.kind)?.h ?? 2;
      return { key: `critter:${c.c.id}`, kind: "critter", id: c.c.id, thing: critterThing(c.c), cx: c.x, top: c.y + h, bottom: c.y, glow: el ? [el] : [], move: [] };
    };

    /** 이름표를 가리킨 것 위에 띄운다(위에 자리가 없으면 아래에). 말하는 주민에게는 이미 말풍선이 있다 */
    const placeTag = (hit: TownHit | null) => {
      const el = tagRef.current;
      if (!el) return;
      const s = sim.current;
      const talking = hit?.kind === "bean" && s.bubble?.id === Number(hit.id) && clock() < s.bubble.until;
      if (!hit || talking || clock() < quietUntil) {
        el.dataset.show = "false";
        return;
      }
      // 움직이는 것은 지금 있는 곳을 따라간다(손가락으로 누른 뒤 잠깐 보여 줄 때)
      if (hit.kind === "critter") {
        const c = s.critters.get(hit.id);
        if (c) {
          hit.cx = c.x;
          hit.bottom = c.y;
          hit.top = c.y + (critterSprite(c.c.kind)?.h ?? 2);
        }
      } else if (hit.kind === "bean") {
        const b = s.beans.get(Number(hit.id));
        if (b) {
          hit.cx = b.x;
          hit.bottom = b.y;
          hit.top = b.y + 12;
        }
      } else if (hit.kind === "train") hit.cx = s.train.x + TOWN_SPRITES.train.w / 2;
      if (el.textContent !== hit.thing.label) el.textContent = hit.thing.label;
      const w = el.offsetWidth / S;
      const h = el.offsetHeight / S;
      const view = viewRange();
      const fit = (v: number) => Math.max(view.lo + w / 2 + 2, Math.min(view.hi - w / 2 - 2, v));
      let x = fit(hit.cx);
      const y = hit.top + 3 + h <= planRef.current.height ? hit.top + 3 : Math.max(0, hit.bottom - h - 3);
      // 말풍선과 겹치면 그 옆으로 비켜서고, 비킬 자리가 없으면 말이 끝날 때까지 숨는다
      const bubble = bubbleRef.current;
      const talker = s.bubble ? s.beans.get(s.bubble.id) : undefined;
      if (talker && bubble?.dataset.show === "true") {
        const half = bubble.offsetWidth / S / 2 + 2;
        const low = talker.y + 14;
        const high = low + bubble.offsetHeight / S + 3;
        const overlaps = (cx: number) => cx - w / 2 < talker.x + half && cx + w / 2 > talker.x - half && y < high && y + h > low;
        if (overlaps(x)) x = fit(hit.cx < talker.x ? talker.x - half - w / 2 - 2 : talker.x + half + w / 2 + 2);
        if (overlaps(x)) {
          el.dataset.show = "false";
          return;
        }
      }
      el.style.transform = `translate3d(calc(${x * S}px - 50%), ${-y * S}px, 0)`;
      el.dataset.show = "true";
    };

    const show = (hit: TownHit | null) => {
      if (hover?.key !== hit?.key) {
        if (hover) for (const el of hover.glow) delete el.dataset.hover;
        if (hit) for (const el of hit.glow) el.dataset.hover = "true";
      }
      hover = hit;
      const box = scrollRef.current;
      if (box) box.style.cursor = hit ? "pointer" : "";
      placeTag(hit);
    };

    /** 마우스가 가리키는 것을 다시 본다(마우스가 멈춰 있어도 동물·기차가 지나가고, 마을을 밀어 둘러본다) */
    const refresh = () => {
      if (!pointer) return;
      const panning = !!pan.current && !tap;
      if (panning || sim.current.drag) {
        show(null);
        return;
      }
      show(hitAt(pointer.x, pointer.y, document.elementFromPoint(pointer.x, pointer.y)));
    };

    const poke = (hit: TownHit, at: { x: number; y: number }) => {
      const now = clock();
      if (now - (poked.get(hit.key) ?? -Infinity) < 600) return;
      if (poked.size > 64) poked.clear();
      poked.set(hit.key, now);
      const said = reactRef.current?.(hit, at);
      const text = said === undefined ? hit.thing.sound : said;
      if (hit.thing.motion && !prefersReducedMotion()) for (const el of hit.move) wiggle(el, hit.thing.motion);
      if (hit.thing.chips) addChips(hit.cx, Math.max(2, hit.top - Math.min(6, (hit.top - hit.bottom) / 3)), hit.thing.chips);
      if (text) {
        addEffect(hit.cx, hit.top + 1, text);
        quietUntil = now + TAG_QUIET_MS;
      }
    };

    return {
      /** 마을이 다시 그려졌다: 빛나던 그림이 바뀌었을 수 있으므로 다시 본다 */
      reset: () => {
        show(null);
        refresh();
      },
      refresh,
      /** 마을이 한 틱 움직였다: 움직이는 것(동물·주민·기차)을 가리키거나 누가 말하는 중이면 틱마다, 아니면 가끔 다시 본다 */
      tick: (n: number) => {
        const moving = hover?.kind === "critter" || hover?.kind === "bean" || hover?.kind === "train";
        const talking = !!sim.current.bubble;
        if (!pointer) {
          // 손가락으로 띄운 이름표는 누른 것을 따라가며 말풍선을 피한다
          if (hover && (moving || talking)) placeTag(hover);
          return;
        }
        if (moving || talking || n % 3 === 0) refresh();
      },
      down: (e: ReactPointerEvent<HTMLDivElement>) => {
        tap = null;
        if (stillRef.current || (e.pointerType === "mouse" && e.button !== 0)) return;
        // 주민은 주민 그림이 따로 누른다(들어 올리기·쓰다듬기)
        if ((e.target as Element).closest?.(".town-bean")) return;
        tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: clock() };
      },
      move: (e: ReactPointerEvent<HTMLDivElement>) => {
        if (tap && tap.id === e.pointerId && Math.abs(e.clientX - tap.x) + Math.abs(e.clientY - tap.y) > 6) tap = null;
        if (e.pointerType === "touch" || stillRef.current) return;
        pointer = { x: e.clientX, y: e.clientY };
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          refresh();
        });
      },
      up: (e: ReactPointerEvent<HTMLDivElement>) => {
        const t = tap;
        tap = null;
        if (!t || t.id !== e.pointerId || clock() - t.at > 800) return;
        const hit = hitAt(e.clientX, e.clientY, null);
        const at = worldAt(e.clientX, e.clientY);
        if (!hit || !at) return;
        poke(hit, at);
        window.clearTimeout(tagTimer);
        if (e.pointerType !== "touch") {
          // 소리 글자가 떠오른 뒤 이름표가 다시 뜬다(마을이 멈춰 있어도)
          refresh();
          tagTimer = window.setTimeout(refresh, TAG_QUIET_MS + 50);
          return;
        }
        // 손가락으로는 올려 볼 수 없으므로, 소리 글자가 떠오른 뒤 누른 것의 이름표를 잠깐 보여 준다
        show(hit);
        tagTimer = window.setTimeout(() => {
          show(hit);
          tagTimer = window.setTimeout(() => {
            if (!pointer) show(null);
          }, 1600);
        }, TAG_QUIET_MS + 50);
      },
      cancel: () => {
        tap = null;
      },
      leave: (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "touch") return;
        pointer = null;
        show(null);
      },
    };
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
        // 정수여야 한다: 뛰는 걸음·깜빡임·부스러기가 t % N === 0 으로 박자를 맞춘다
        t: Math.floor(townHash(v.id, 9) * 10),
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
    // 동물: 새로 생긴 동물은 처음 자리에서 시작하고, 사라진 동물(마을이 커지면 숲 동물이 줄어든다)은 지운다
    const critterIds = new Set(plan.critters.map((c) => c.id));
    for (const id of [...s.critters.keys()]) if (!critterIds.has(id)) s.critters.delete(id);
    for (const c of plan.critters) {
      const known = s.critters.get(c.id);
      if (known) known.c = c;
      else s.critters.set(c.id, initialCritter(c));
    }
    // 숲이 개간되어 없어진 나무·덤불은 베어 넘긴 기록에서도 지운다
    const sourceIds = new Set(plan.sources.map((x) => x.id));
    for (const id of [...s.felled.keys()]) if (!sourceIds.has(id)) s.felled.delete(id);
    for (const id of [...s.picked.keys()]) if (!sourceIds.has(id)) s.picked.delete(id);
    // 마을이 다시 그려지면 React가 처음 자리를 다시 적을 수 있으므로, 화면에 그리기 전에 지금 자리로 되돌린다
    for (const b of s.beans.values()) {
      const el = beanEls.current.get(b.v.id);
      if (el) paintBean(el, b);
    }
    for (const c of s.critters.values()) {
      const el = critterEls.current.get(c.c.id);
      if (el) paintCritter(el, c);
    }
    // 그림이 바뀌었을 수 있으므로 마우스가 가리키는 것을 다시 본다
    touch.reset();
  }, [plan, talk, onNews, onDeliver, onHeroPoke, sleepyAtFirst, touch]);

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
      // 콩이가 실제로 서 있는 자리(낮잠이면 큰 나무 그늘, 밤이면 모닥불 곁)를 본다. 그래야 "눌러 깨워 주세요"를 따라 할 수 있다
      const heroV = p.villagers[0];
      const heroX = heroV ? initialBean(p, heroV, sleepyAtFirst).x : p.heroHome;
      const main = focusRef.current === "site" ? p.sites.find((x) => x.main) : undefined;
      const room = box.clientWidth / S - 60;
      // 문명을 다 이뤘으면 발사대의 별빛 로켓이 보이게 한다(콩이도 함께 들어오면 둘 다)
      const rocket = focusRef.current === "site" && !main && p.rocket ? p.props.find((x) => x.id === p.rocket) : undefined;
      if (rocket) {
        const rx = rocket.x + TOWN_SPRITES.rocket.w / 2;
        center = Math.abs(rx - heroX) <= room ? (rx + heroX) / 2 : rx;
      } else center = main && Math.abs(main.x - heroX) <= room ? (main.x + heroX) / 2 : heroX;
    }
    box.scrollLeft = Math.max(0, box.scrollWidth / 2 + center * S - box.clientWidth / 2);
    // sleepyAtFirst는 처음 값 그대로라 한 번만 돈다
  }, [sleepyAtFirst]);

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

    // ─── 숲의 동물 ───
    const perchSpots = () => planRef.current.perches.filter((p) => !s.felled.has(p.id));

    /** 새가 다른 나무 꼭대기로 날아간다(가까운 나무 몇 그루 가운데 하나. 다른 새가 앉은 나무는 피한다) */
    const flyBird = (c: Critter, avoid?: string) => {
      const spots = perchSpots().filter((p) => p.id !== c.perch && p.id !== avoid);
      const taken = new Set<string | null>();
      for (const o of s.critters.values()) if (o !== c && o.c.kind === "bird") taken.add(o.perch);
      const free = spots.filter((p) => !taken.has(p.id));
      const list = (free.length > 0 ? free : spots).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x));
      if (list.length === 0) return;
      const to = list[Math.floor(roll() * Math.min(4, list.length))];
      c.mode = "fly";
      c.fx = c.x;
      c.fy = c.y;
      c.tx = to.x;
      c.ty = Math.max(0, to.y - 2);
      c.p = 0;
      c.perch = to.id;
      c.dir = to.x >= c.x ? 1 : -1;
    };

    /** 새가 앉은 나무가 흔들리거나 넘어가면 다른 나무로 날아간다 */
    const scareBirds = (treeId: string) => {
      for (const c of s.critters.values()) if (c.c.kind === "bird" && c.perch === treeId && c.mode === "perch") flyBird(c, treeId);
    };

    /** 가장 가까이 있는(보이는) 주민 */
    const nearestBean = (x: number): Bean | null => {
      let best: Bean | null = null;
      for (const b of s.beans.values()) {
        if (b.hidden || b.mode === "away" || b.mode === "inside") continue;
        if (!best || Math.abs(b.x - x) < Math.abs(best.x - x)) best = b;
      }
      return best;
    };

    const moveCritters = (now: number) => {
      const plan = planRef.current;
      for (const c of s.critters.values()) {
        c.t++;
        const { lo, hi } = c.c;
        if (c.c.kind === "rabbit" && !plan.night) {
          if (c.mode === "sit") {
            // 주민이 다가오면 반대쪽으로 깡충깡충 달아난다
            const near = nearestBean(c.x);
            const scared = !!near && Math.abs(near.x - c.x) < 14 && near.y < 8;
            if (scared || now >= c.until) {
              const away = near && scared ? Math.sign(c.x - near.x) || 1 : roll() < 0.5 ? 1 : -1;
              let tx = c.x + away * (scared ? 18 + roll() * 10 : 6 + roll() * 14);
              if (tx < lo || tx > hi) tx = Math.max(lo, Math.min(hi, c.x - away * (6 + roll() * 10)));
              c.tx = tx;
              c.mode = "hop";
              c.eat = false;
              // 토끼는 p를 뛰는 빠르기로 쓴다(놀라면 빨리)
              c.p = scared ? 1.7 : 1;
              c.dir = c.tx >= c.x ? 1 : -1;
            } else {
              c.frame = c.eat ? (Math.floor(c.t / 4) % 2 === 0 ? RABBIT.eat : RABBIT.sit) : c.t % 37 === 0 ? RABBIT.blink : RABBIT.sit;
            }
          }
          if (c.mode === "hop") {
            const dx = c.tx - c.x;
            c.y = Math.sin(((c.t % 5) / 5) * Math.PI) * 3;
            c.frame = c.y > 1.2 ? RABBIT.hopB : RABBIT.hopA;
            if (Math.abs(dx) <= c.p) {
              c.x = c.tx;
              c.y = 0;
              c.mode = "sit";
              c.frame = RABBIT.sit;
              c.eat = roll() < 0.45;
              c.until = now + 2500 + roll() * 6500;
            } else c.x += Math.sign(dx) * c.p;
          }
        } else if (c.c.kind === "bird") {
          if (c.mode === "fly") {
            const d = Math.abs(c.tx - c.fx) + Math.abs(c.ty - c.fy);
            c.p = Math.min(1, c.p + 2.8 / Math.max(8, d));
            c.x = c.fx + (c.tx - c.fx) * c.p;
            c.y = c.fy + (c.ty - c.fy) * c.p + Math.sin(c.p * Math.PI) * Math.min(16, 4 + d * 0.2);
            c.frame = c.t % 2 === 0 ? BIRD.flyA : BIRD.flyB;
            if (c.p >= 1) {
              c.mode = "perch";
              c.frame = BIRD.perch;
              c.until = now + 4000 + roll() * 9000;
            }
          } else if (c.perch && s.felled.has(c.perch)) {
            // 앉은 나무가 베여 넘어갔다
            flyBird(c);
          } else {
            if (c.frame === BIRD.peck && c.t % 4 === 0) c.frame = BIRD.perch;
            if (now >= c.until) {
              if (!plan.night && roll() < 0.5) flyBird(c);
              else {
                c.frame = BIRD.peck;
                c.until = now + 2000 + roll() * 5000;
                if (roll() < 0.3) c.dir = c.dir === 1 ? -1 : 1;
              }
            }
          }
        } else if (c.c.kind === "butterfly" && !plan.night) {
          // 팔랑팔랑: 정한 곳을 향해 날며 오르락내리락
          if (now >= c.until || Math.abs(c.tx - c.x) < 1) {
            c.tx = lo + roll() * (hi - lo);
            c.until = now + 2000 + roll() * 4000;
          }
          const dx = c.tx - c.x;
          c.x += Math.max(-0.7, Math.min(0.7, dx));
          if (Math.abs(dx) > 0.3) c.dir = dx > 0 ? 1 : -1;
          c.y = Math.max(4, c.c.y + Math.sin(c.t / 6) * 4 + Math.sin(c.t / 2.3) * 1.2);
          c.frame = Math.floor(c.t / 2) % 2;
        } else if (c.c.kind === "firefly") {
          c.x = Math.max(lo, Math.min(hi, c.c.x + Math.sin(c.t / 23 + c.c.x) * 10));
          c.y = Math.max(2, c.c.y + Math.sin(c.t / 13 + c.c.x * 0.7) * 4);
        }
        const el = critterEls.current.get(c.c.id);
        if (el) paintCritter(el, c);
      }
    };

    /** 기차역이 생기면 가끔 기차가 철길을 따라 마을을 가로지른다 */
    const moveTrain = (now: number) => {
      const plan = planRef.current;
      const el = trainRef.current;
      const t = s.train;
      if (!plan.rails || !el) return;
      const w = TOWN_SPRITES.train.w;
      const half = plan.width / 2;
      if (!t.on) {
        if (t.next === 0) t.next = now + 8000 + roll() * 12000;
        if (now < t.next) return;
        t.on = true;
        t.dir = roll() < 0.5 ? 1 : -1;
        t.x = t.dir > 0 ? -half - w : half;
        // 기차역을 눌러 부른 기차는 마을 끝이 아니라, 역에서 가까운 쪽 화면 끝 바로 밖에서 들어와 곧 역 앞을 지난다
        if (t.called !== null) {
          const view = viewRange();
          t.dir = t.called < (view.lo + view.hi) / 2 ? 1 : -1;
          t.x = t.dir > 0 ? Math.max(-half - w, view.lo - w - 2) : Math.min(half, view.hi + 2);
          t.called = null;
        }
        el.dataset.on = "true";
      }
      t.x += t.dir * TRAIN_SPEED;
      el.style.transform = `translate3d(${t.x * S}px, 0, 0) scaleX(${t.dir})`;
      el.style.backgroundPosition = `${-(Math.floor(s.ticks / 2) % 2) * w * S}px 0`;
      if ((t.dir > 0 && t.x > half) || (t.dir < 0 && t.x < -half - w)) {
        t.on = false;
        t.next = now + TRAIN_GAP[0] + roll() * (TRAIN_GAP[1] - TRAIN_GAP[0]);
        delete el.dataset.on;
      }
    };

    /** 별빛 로켓을 다 만들었으면 가끔 하늘로 날아오르고, 한참 뒤 발사대에 새 로켓이 선다 */
    const moveRocket = (now: number) => {
      const id = planRef.current.rocket;
      const r = s.rocket;
      if (!id) return;
      const flame = flameRef.current;
      const ship = [propEls.current.get(id), propEls.current.get(`lit-${id}`)].filter((e): e is HTMLSpanElement => !!e);
      if (ship.length === 0) return;
      if (r.next === 0) {
        r.next = now + 12000 + roll() * 20000;
        return;
      }
      if (now < r.next) return;
      if (r.stage === "pad") {
        r.stage = "fly";
        r.next = now + ROCKET_FLY_MS;
        for (const el of ship) el.dataset.launch = "fly";
        if (flame) flame.dataset.launch = "fly";
        const prop = planRef.current.props.find((p) => p.id === id);
        if (prop) addEffect(prop.x + TOWN_SPRITES.rocket.w / 2, prop.y + 12, "3, 2, 1, 슝!", true);
      } else if (r.stage === "fly") {
        r.stage = "gone";
        r.next = now + ROCKET_BACK_MS;
        for (const el of ship) el.dataset.launch = "gone";
        if (flame) delete flame.dataset.launch;
      } else {
        r.stage = "pad";
        r.next = now + ROCKET_GAP[0] + roll() * (ROCKET_GAP[1] - ROCKET_GAP[0]);
        for (const el of ship) el.dataset.launch = "back";
        window.setTimeout(() => {
          for (const el of ship) if (el.dataset.launch === "back") delete el.dataset.launch;
        }, 1100);
      }
    };

    /** 자원을 모으는 동안 나무·바위·덤불을 흔든다(밤에는 불빛 그림도 함께). 콩밭은 흔들지 않는다 */
    const shake = (job: Job, on: boolean) => {
      const src = job.source;
      if (!src || src.kind === "farm") return;
      for (const key of [src.id, `lit-${src.id}`, ...(src.overlay ? [src.overlay] : [])]) {
        const el = propEls.current.get(key);
        if (!el) continue;
        if (on) el.dataset.shake = "true";
        else delete el.dataset.shake;
      }
      if (on && src.kind === "tree") scareBirds(src.id);
    };

    /** 다 모았다: 나무는 베는 쪽 반대로 넘어가 그루터기가 남고, 덤불은 열매가 사라진다 */
    const harvest = (src: TownSource, b: Bean, now: number) => {
      if (src.kind === "tree") {
        if (!src.id || s.felled.has(src.id)) return;
        const prop = planRef.current.props.find((p) => p.id === src.id);
        if (!prop) return;
        const fall = b.x <= src.face ? 1 : -1;
        for (const key of [src.id, `lit-${src.id}`]) {
          const el = propEls.current.get(key);
          if (!el) continue;
          el.style.setProperty("--fall-dir", String(fall));
          delete el.dataset.grow;
          el.dataset.fell = "true";
        }
        scareBirds(src.id);
        s.felled.set(src.id, { id: src.id, x: src.face, z: prop.z, at: now, stage: "stump" });
        setStumps([...s.felled.values()]);
        addChips(src.face + fall * 8, 3, "leaf");
        return;
      }
      if (src.overlay) {
        s.picked.set(src.id, now + BERRY_MS);
        const el = propEls.current.get(src.overlay);
        if (el) el.dataset.picked = "true";
        addChips(src.face, 4, "leaf");
      }
    };

    /** 그루터기는 어린나무를 거쳐 다시 나무가 되고, 딴 열매는 다시 열린다 */
    const regrow = (now: number) => {
      let changed = false;
      for (const f of [...s.felled.values()]) {
        if (f.stage === "stump" && now - f.at > STUMP_MS) {
          s.felled.set(f.id, { ...f, stage: "sapling" });
          changed = true;
        } else if (f.stage === "sapling" && now - f.at > STUMP_MS + SAPLING_MS) {
          s.felled.delete(f.id);
          changed = true;
          for (const key of [f.id, `lit-${f.id}`]) {
            const el = propEls.current.get(key);
            if (!el) continue;
            delete el.dataset.fell;
            el.dataset.grow = "true";
            window.setTimeout(() => delete el.dataset.grow, 1300);
          }
        }
      }
      if (changed) setStumps([...s.felled.values()]);
      for (const [id, until] of [...s.picked]) {
        if (now < until) continue;
        s.picked.delete(id);
        const overlay = planRef.current.sources.find((x) => x.id === id)?.overlay;
        const el = overlay ? propEls.current.get(overlay) : undefined;
        if (el) delete el.dataset.picked;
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
     * 자원을 모을 곳: 그 자원을 얻는 곳(나무 → 나무, 돌 → 바위·큰 바위, 식량 → 콩밭·덤불) 가운데 오가는 길이 가장 짧은 곳.
     * fromX(맡은 주민이 선 곳)를 알면 그곳 → 숲 → 공사장 길이로 잰다. 다른 주민이 가 있는 곳, 베어 넘긴 나무,
     * 열매를 딴 덤불은 되도록 피한다.
     */
    const pickSource = (job: Job, fromX?: number): TownSource => {
      const plan = planRef.current;
      const prefs = SOURCE_KINDS[job.j.res];
      const drop = dropPoint(job, fromX ?? plan.campfireX);
      const taken = new Set<string>();
      for (const other of s.jobs.values()) if (other !== job && other.source && (other.stage === "go" || other.stage === "gather")) taken.add(other.source.id);
      const now = clock();
      let best: TownSource | null = null;
      let bestCost = Infinity;
      for (const src of plan.sources) {
        const rank = prefs.indexOf(src.kind);
        if (rank < 0) continue;
        const resting = s.felled.has(src.id) || (src.overlay !== undefined && (s.picked.get(src.id) ?? 0) > now);
        const cost =
          Math.abs(src.x - drop.x) + (fromX === undefined ? 0 : Math.abs(src.x - fromX)) + rank * 60 + (taken.has(src.id) ? 50 : 0) + (resting ? 600 : 0);
        if (cost < bestCost) {
          best = src;
          bestCost = cost;
        }
      }
      if (best) return best;
      const side = drop.x < 0 ? -1 : 1;
      return { id: "", kind: prefs[prefs.length - 1], res: job.j.res, x: drop.x + side * 40, face: drop.x + side * 50 };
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
      if (at) {
        const big = job.j.kind === "module_milestone" || job.j.kind === "field_milestone";
        addEffect(at.x, at.y + 15, job.j.units > 0 ? `${RESOURCE_INFO[job.j.res].name} +${job.j.units}` : `+${job.j.xp} XP`, big);
      }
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
          job.until = now + GATHER_MS[job.source?.kind ?? "tree"];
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
          // 콩이가 하는 말이다: 학습자가 맞힌 문제 덕분에 무엇을 모으러 가는지 말한다.
          // 콩이가 직접 가면 "다녀올게요", 친구가 가면 친구 이름을 부른다
          s.announced = true;
          const total = firstJobs.current.length;
          const farm = job.source?.kind === "farm";
          const errand = resourceWords(job.j.res, farm).errand;
          const where = farm ? "콩밭" : "숲";
          const got = noResources();
          for (const t of firstJobs.current) got[t.res] += t.units;
          const list = resourceList(got);
          let text: string;
          if (total > 1 && list)
            text = plan.population === 1 ? `맞힌 문제만큼 ${josa(list, "을/를")} 하나씩 모아 올게요!` : `맞힌 문제만큼 ${josa(list, "을/를")} 다 같이 모으러 가요!`;
          else if (total > 1) text = plan.population === 1 ? `숲에 ${total}번 다녀올게요! 하나씩 모아 올게요.` : "다 같이 숲으로 일하러 가요!";
          else text = b.v.hero ? `맞힌 문제만큼 ${errand} ${where}에 다녀올게요!` : `${josa(b.v.name, "이/가")} ${errand} ${josa(where, "(으)로")} 가요!`;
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
      const kind = Math.max(0, RESOURCES.indexOf(j.res)) % TOWN_SPRITES.goods.frames;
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

    // ─── 누른 것에 마을이 반응한다 ───
    reactRef.current = (hit, at) => {
      const now = clock();
      const plan = planRef.current;
      if (hit.kind === "critter") {
        const c = s.critters.get(hit.id);
        if (!c) return undefined;
        if (c.c.kind === "rabbit" && c.mode === "sit") {
          // 깜짝 놀라 누른 곳 반대쪽으로 깡충깡충 달아난다
          const away = Math.sign(c.x - at.x) || (roll() < 0.5 ? 1 : -1);
          let tx = c.x + away * (18 + roll() * 10);
          if (tx < c.c.lo || tx > c.c.hi) tx = Math.max(c.c.lo, Math.min(c.c.hi, c.x - away * (12 + roll() * 10)));
          c.tx = tx;
          c.mode = "hop";
          c.eat = false;
          c.p = 1.7;
          c.dir = tx >= c.x ? 1 : -1;
        } else if (c.c.kind === "bird" && c.mode === "perch") flyBird(c);
        else if (c.c.kind === "butterfly") {
          // 팔랑팔랑 먼 쪽으로 날아간다
          c.tx = c.x - c.c.lo > c.c.hi - c.x ? c.c.lo : c.c.hi;
          c.until = now + 3500;
        }
        return undefined;
      }
      if (hit.kind !== "prop") return undefined;
      const prop = plan.props.find((p) => p.id === hit.id);
      if (!prop || prop.site) return undefined;
      // 나무를 흔들면 꼭대기에 앉아 있던 새가 날아간다
      if (prop.sprite === "bigtree" || prop.sprite === "tree-round" || prop.sprite === "tree-pine") scareBirds(prop.id);
      // 기차역을 누르면 기차가 곧 들어온다
      if (prop.sprite === "station" && plan.rails && !s.train.on) {
        s.train.next = now;
        s.train.called = prop.x + TOWN_SPRITES.station.w / 2;
      }
      // 별빛 로켓을 누르면 곧바로 날아오른다("3, 2, 1, 슝!"은 날아오를 때 뜬다). 날아간 뒤에는 새 로켓을 기다린다
      if (prop.id === "rocket" && plan.rocket) {
        if (s.rocket.stage !== "pad") return "곧 새 로켓이 서요!";
        s.rocket.next = now;
        return null;
      }
      // 집·가게를 두드리면 안에 있던 주민이 나와 인사한다(밤에는 다들 잔다)
      if (prop.building || prop.sprite === "bigtree") {
        const w = TOWN_SPRITES[prop.sprite].w;
        const inside = [...s.beans.values()].filter((b) => b.mode === "inside" && b.x >= prop.x - 3 && b.x <= prop.x + w + 3);
        if (inside.length > 0) {
          if (plan.night) return "쿨쿨…";
          const b = inside[Math.floor(roll() * inside.length)];
          b.hidden = false;
          b.mode = "act";
          b.act = "idle";
          b.poi = null;
          b.y = 0;
          b.frame = "idle";
          b.until = now + 3200;
          const el = beanEls.current.get(b.v.id);
          if (el) paintBean(el, b);
          say(b.v.id, doorLine(b.v.hero, roll()));
        }
      }
      return undefined;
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
              const src = job.source;
              // 도끼질·곡괭이질마다 부스러기가 튄다
              if (src && b.t % 6 === 0 && src.kind !== "bush" && src.kind !== "farm") {
                addChips(src.face, src.kind === "tree" ? 7 : 3, src.kind === "tree" ? "wood" : "stone");
              }
              if (now >= job.until) {
                // 다 모았다: 나무는 넘어가고 열매는 사라진다. 머리에 이고 공사장으로
                shake(job, false);
                if (src) harvest(src, b, now);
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
      if (s.ticks % 10 === 0) regrow(now);
      moveCritters(now);
      moveTrain(now);
      moveRocket(now);

      // 모닥불·그네·풍차처럼 칸이 여러 개인 그림
      if (s.ticks % 2 === 0) {
        for (const a of animEls.current.values()) {
          const f = Math.floor(s.ticks / (a.frames === 3 ? 2 : 5)) % a.frames;
          a.el.style.backgroundPosition = `${-f * a.sp.w * S}px 0`;
        }
      }

      // 말풍선은 말하는 주민을 따라간다
      if (s.bubble) placeBubble(s, bubbleRef.current, now);
      // 마우스가 가리키는 것: 동물·주민·기차가 지나가도 이름표가 따라간다
      touch.tick(s.ticks);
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
      reactRef.current = null;
    };
  }, [addEffect, addChips, say, touch, viewRange]);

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
      if (names.length > 0) lines.push(`뚝딱뚝딱! ${josa(names.join(", "), "이/가")} 생겼어요!`);
    }
    if (arrivals.length > 0) lines.push(`새 친구 ${josa(arrivals.map((v) => v.name).join(", "), "이/가")} 이사 왔어요!`);
    if (grown) lines.push(`${josa(grown.name, "이/가")} 열렸어요!`);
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
  // 흔들고·넘어뜨리고·열매를 따고·날려 보내는 그림(나무·바위·덤불·열매·로켓)
  const tracked = new Set<string>(sourceIds);
  for (const x of plan.sources) if (x.overlay) tracked.add(x.overlay);
  if (plan.rocket) tracked.add(plan.rocket);
  const rocketProp = plan.rocket ? plan.props.find((p) => p.id === plan.rocket) : undefined;
  const seasonFrame = Math.max(0, SEASONS.indexOf(plan.season));

  return (
    <div className="town" data-still={still ? "true" : undefined} style={{ height: plan.height * S }}>
      <div
        ref={scrollRef}
        className="town-scroll"
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={(e) => {
          touch.down(e);
          panStart(e);
        }}
        onPointerMove={(e) => {
          panMove(e);
          touch.move(e);
        }}
        onPointerUp={(e) => {
          panEnd(e);
          touch.up(e);
        }}
        onPointerCancel={(e) => {
          panEnd(e);
          touch.cancel();
        }}
        onPointerLeave={touch.leave}
        onScroll={touch.refresh}
      >
        <div ref={worldRef} className="town-world" style={{ width: plan.width * S }}>
          {plan.props.map((p) => {
            if (p.site) {
              // 아직 아무것도 짓지 않은 야생 숲에는 설계도도 그리지 않는다
              if (plan.wild) return null;
              // 공사 중: 흐린 설계도 위로 아래에서부터 올라가고, 높은 건물에는 비계를 세운다
              const sp = TOWN_SPRITES[p.sprite];
              return (
                <span key={p.id} aria-hidden="true">
                  <span className="town-s town-ghost" data-prop={p.id} style={propStyle(p, 0)} />
                  <span
                    className="town-s town-rising"
                    data-prop={p.id}
                    style={{ ...propStyle(p, 0), clipPath: `inset(${(sp.h - p.site.rows) * S}px 0 0 0)` }}
                  />
                  {p.site.deck > 0 && <span className="town-s town-scaffold" data-prop={p.id} style={scaffoldStyle(p, p.site.deck)} />}
                </span>
              );
            }
            const animated = p.anim > 1;
            return (
              <span
                key={p.id}
                ref={animated ? registerAnim(p.id, TOWN_SPRITES[p.sprite], p.anim) : tracked.has(p.id) ? registerProp(p.id) : undefined}
                aria-hidden="true"
                className="town-s"
                data-prop={p.id}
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
                  ref={tracked.has(p.id) ? registerProp(`lit-${p.id}`) : undefined}
                  aria-hidden="true"
                  className="town-s town-lit"
                  data-prop={p.id}
                  data-lit=""
                  style={propStyle(p, p.lit!)}
                />
              ))}

          {/* 베어 넘긴 나무 자리: 그루터기 → 어린나무 → (다시 나무) */}
          {stumps
            .filter((f) => sourceIds.has(f.id))
            .map((f) => {
              const sp = f.stage === "stump" ? TOWN_SPRITES.stump : TOWN_SPRITES.sapling;
              const frame = f.stage === "stump" ? (plan.season === "winter" ? 1 : 0) : seasonFrame;
              return (
                <span
                  key={`felled-${f.id}-${f.stage}`}
                  aria-hidden="true"
                  className="town-s town-regrow"
                  data-felled={f.id}
                  style={spriteStyle(sp, Math.round(f.x - sp.w / 2), 0, frame, f.z + 1)}
                />
              );
            })}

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

          {/* 기차역이 생기면 마을을 가로지르는 철길과 가끔 지나가는 기차 */}
          {plan.rails && (
            <span aria-hidden="true" className="town-railway" style={{ height: TOWN_SPRITES.train.h * S, zIndex: VILLAGER_Z - 1 }}>
              <span
                className="town-rails"
                style={{
                  height: TOWN_SPRITES.rails.h * S,
                  backgroundImage: `url(${TOWN_SPRITES.rails.url})`,
                  backgroundSize: `${TOWN_SPRITES.rails.w * S}px ${TOWN_SPRITES.rails.h * S}px`,
                }}
              />
              <span ref={trainRef} className="town-s town-train" style={spriteStyle(TOWN_SPRITES.train, 0, 0)} />
            </span>
          )}

          {/* 별빛 로켓이 날아오를 때 뿜는 불꽃 */}
          {rocketProp && (
            <span
              ref={(el) => {
                flameRef.current = el;
                registerAnim("rocket-flame", TOWN_SPRITES.flame, TOWN_SPRITES.flame.frames)(el);
              }}
              aria-hidden="true"
              className="town-s town-flame"
              style={spriteStyle(
                TOWN_SPRITES.flame,
                rocketProp.x + (TOWN_SPRITES.rocket.w - TOWN_SPRITES.flame.w) / 2,
                Math.max(0, rocketProp.y - 7),
                0,
                rocketProp.z - 1
              )}
            />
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
                data-bean={v.id}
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

          {/* 숲의 동물(밤에는 토끼·나비가 숲으로 들어가고 반딧불이 뜬다) */}
          {plan.critters.map((c) => {
            if (plan.night && (c.kind === "rabbit" || c.kind === "butterfly")) return null;
            const init = initialCritter(c);
            const sp = critterSprite(c.kind);
            return (
              <span
                key={c.id}
                ref={(el) => {
                  if (el) critterEls.current.set(c.id, el);
                  else critterEls.current.delete(c.id);
                }}
                aria-hidden="true"
                className="town-critter"
                data-kind={c.kind}
                style={{
                  transform: critterTransform(init),
                  zIndex: critterZ(init),
                  ...(sp
                    ? {
                        width: sp.w * S,
                        height: sp.h * S,
                        backgroundImage: `url(${sp.url})`,
                        backgroundSize: `${sp.w * sp.frames * S}px ${sp.h * (sp.rows ?? 1) * S}px`,
                        backgroundPosition: critterBackground(init),
                      }
                    : {}),
                }}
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

          {effects.map((fx) =>
            fx.chips ? (
              <span
                key={fx.id}
                aria-hidden="true"
                className="town-chips"
                data-kind={fx.chips}
                style={{ left: `calc(50% + ${fx.x * S}px)`, bottom: fx.y * S }}
              >
                <i />
                <i />
                <i />
              </span>
            ) : (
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
            )
          )}

          <span ref={bubbleRef} aria-hidden="true" className="town-bubble" data-show="false">
            {bubble && <span key={bubble.key}>{bubble.text}</span>}
          </span>
          {/* 마우스를 올린 것의 이름표(글자는 스크립트가 바꾼다) */}
          <span ref={tagRef} aria-hidden="true" className="town-tag" data-show="false" />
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

function paintCritter(el: HTMLSpanElement, c: Critter) {
  el.style.transform = critterTransform(c);
  const bg = critterBackground(c);
  if (bg) el.style.backgroundPosition = bg;
  el.style.zIndex = String(critterZ(c));
}

function paintBean(el: HTMLSpanElement, b: Bean) {
  el.style.transform = beanTransform(b.x, b.y, b.dir);
  el.style.backgroundPosition = beanBackground(b.frame, b.v.bean);
  el.style.zIndex = String(b.mode === "held" ? 400 : VILLAGER_Z + (b.v.hero ? 1 : 0));
  el.dataset.hidden = String(b.hidden);
  el.dataset.held = String(b.mode === "held" || b.mode === "fall");
}
