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
import { josa, type Resource } from "@/lib/companion/rules";
import { SEASONS } from "@/lib/companion/world";
import {
  TOWN_SCALE,
  TOWN_SPRITES,
  VILLAGER_FRAMES,
  VILLAGER_ROWS,
  VILLAGER_Z,
  builtNews,
  critterThing,
  doorLine,
  gatherText,
  itemDef,
  itemParts,
  townHash,
  townOwnerId,
  townThing,
  villagerLine,
  type TownChips,
  type TownCritter,
  type TownPlan,
  type TownPoi,
  type TownPokeMotion,
  type SourceKind,
  type TownProp,
  type TownSource,
  type TownSprite,
  type TownTalkContext,
  type TownThing,
  type TownVillager,
  type VillagerFrame,
} from "@/lib/companion/town";

// 콩 마을: 정보 상자 윗변에 서 있는 배경 없는 도트 마을. 처음엔 야생 숲 한가운데 큰 나무에 콩이 혼자 산다.
// 건물·나무·주민·동물이 모두 바닥선(상자 윗변)을 딛고 서고, 깊이는 겹치는 순서(z)로만 나타낸다.
// 숲의 나무·바위·덤불을 누르면 허브에 알리고(onSource), 허브가 맡기면(api.gather) 콩이(친구가 생기면 손이 빈 친구)가 달려가
// 나무를 베고·바위를 캐고·열매를 딴다. 서버가 받아 준 뒤(api.confirmGather) 일을 마치면 나무가 넘어가고 모은 재료를 머리 위로
// 들어 보이며, onGathered를 알린다. 허브가 그곳을 다시 자라는 중으로 그리면 그루터기·돌 부스러기·열매 없는 덤불이 된다.
// 학습자가 짓기 목록에서 고른 것을 마을에 놓으면(허브가 plan에 공사장으로 넣는다) 손이 빈 주민(처음엔 콩이)이 달려와
// 망치질한다. 망치질 한 번이 끝날 때마다 onBuildStep을 알리고, 허브가 그만큼 올린 공사장을 다시 그린다.
// 높은 건물에는 비계를 세워 올라가 망치질하고, 다 지으면 다 같이 만세를 부른다.
// 놓을 자리를 고를 때(mode "place")는 마우스가 가리키는 곳·누른 곳을 허브에 알리고(onAim·onSpot) 흐린 그림자를 그린다.
// 옮기거나 허물 것을 고를 때(mode "edit")는 누른 것을 허브에 알린다(onPickItem).
// 토끼가 깡충거리고(주민이 다가오면 달아난다), 나무를 심으면 새가 앉고, 꽃을 심으면 나비가 날고, 밤엔 반딧불이 뜬다.
// 기차역이 생기면 가끔 기차가 지나가고, 별빛 로켓을 만들면 가끔 하늘로 날아올랐다가 새 로켓이 선다.
// 콩이(주인공)는 눌러서 쓰다듬을 수 있고, 오래 쉬다 오면 쉼터에서 낮잠을 잔다. 가끔 허브의 다른 곳으로 놀러 간다(KongPet).
// 주민과 동물은 100ms마다 DOM을 직접 움직인다(React 렌더링 없이). 움직임 줄이기 설정에서는 모두 제자리에 멈춰 있고,
// 놓은 것은 곧바로 다 지어진다. 마을이 상자보다 넓으면 옆으로 밀어(끌기·손가락) 둘러본다.

const S = TOWN_SCALE;
const TICK_MS = 100;
const WALK = 0.55;
/** 공사장으로 달려갈 때 */
const RUN = 2.5;
const CLIMB = 0.6;
/** 집으로 들어가는 길(POI key 자리에 쓴다) */
const HOME = "@home";
/** 망치질 한 번(ms) */
const STEP_MS = 1500;
/** 기차·로켓이 다시 오는 간격(ms, 최소·최대) */
const TRAIN_GAP = [30000, 75000] as const;
const ROCKET_GAP = [50000, 110000] as const;
/** 기차가 한 틱에 가는 거리(그림 픽셀) */
const TRAIN_SPEED = 2.6;
/** 로켓이 날아올라 사라지는 시간, 새 로켓이 서기까지(ms) */
const ROCKET_FLY_MS = 4200;
const ROCKET_BACK_MS = 9000;
/** 공사장까지 이만큼(틱) 넘게 걸린 일은 망치질을 마친 것으로 친다(공사가 멈추지 않게) */
const JOB_LEG_TICKS = 400;
/** 무언가를 누르면 소리 글자가 떠오르는 동안 이름표를 이만큼(ms) 쉰다 */
const TAG_QUIET_MS = 1000;
/** 숲에서 한 번 모으는 데 걸리는 시간(ms): 도끼질·곡괭이질·열매 따기 */
const GATHER_MS: Record<SourceKind, number> = { tree: 2400, rock: 2000, boulder: 2600, bush: 1600 };
/** 일을 마친 뒤 나무가 넘어가고·바위가 부서지고·열매가 사라지는 동안(ms). 그다음에 onGathered를 알린다 */
const GATHER_END_MS = 750;
/** 모은 재료를 머리 위로 들어 보이는 시간(ms) */
const SHOW_GOODS_MS = 1500;
/** 모으는 동안 튀는 부스러기와 흔들림, 다 모았을 때의 소리 */
const GATHER_FX: Record<SourceKind, { chips: TownChips; motion: TownPokeMotion; end: string }> = {
  tree: { chips: "wood", motion: "sway", end: "쿵!" },
  rock: { chips: "stone", motion: "jolt", end: "와르르!" },
  boulder: { chips: "stone", motion: "jolt", end: "와르르!" },
  bush: { chips: "berry", motion: "sway", end: "톡톡!" },
};
/** 일하러 가며 하는 말 */
const GATHER_GO: Record<SourceKind, string> = {
  tree: "영차, 나무 베러 가요!",
  rock: "바위 캐러 가요!",
  boulder: "큰 바위도 문제없어요!",
  bush: "열매 따러 가요!",
};

// 사용자 동작·타이머·효과 안에서만 부른다(렌더링 중에는 쓰지 않는다).
const roll = () => Math.random();
const clock = () => performance.now();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** 움직이지 않는 마을(첫 화면 소개, 움직임 줄이기 설정) */
const frozen = (still: boolean) => still || prefersReducedMotion();

/** 허브가 콩이(주인공)와 마을 화면을 다룰 때 쓰는 손잡이 */
export interface TownStripApi {
  /** 콩이가 한가하고 화면에 보인다(공사·낮잠·밤·짓기 중이 아니다): 허브 다른 곳에 놀러 가도 된다 */
  heroFree(): boolean;
  /** 콩이가 그 자리에서 쏙 숨는다(놀러 가기 직전). 다 숨으면 끝난다 */
  heroDuck(): Promise<void>;
  /** 놀러 갔던 콩이가 마을로 돌아와 빼꼼 나타난다(할 말이 있으면 말풍선) */
  heroPop(line?: string): void;
  /** 지금 화면에 보이는 마을 가운데(마을 x). 처음 놓을 자리를 여기에 둔다 */
  viewCenter(): number;
  /** 마을 화면에 키보드 초점을 둔다(←→로 놓을 자리를 옮기거나 고를 수 있게) */
  focus(): void;
  /** 콩이(친구가 있으면 가장 가까운 손이 빈 주민)가 숲의 한 곳(TownSource id)으로 모으러 간다. 맡았으면 true */
  gather(source: string): boolean;
  /** 서버가 받아 주었다: 일을 마치면 나무가 넘어가고 onGathered를 알린다(움직임 줄이기에서는 곧바로) */
  confirmGather(source: string): void;
  /** 서버가 받아 주지 않았다: 하던 일을 그만둔다 */
  cancelGather(source: string): void;
}

export type TownMode = "play" | "place" | "edit";

/** 놓을(옮길) 것의 그림자: 왼쪽 끝 x와 놓을 수 있는지 */
export interface TownGhost {
  kind: string;
  x: number;
  ok: boolean;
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
  /** 맡은 공사 일 */
  job: string | null;
  /** 모으러 가는 곳(TownSource id) */
  task: string | null;
  /** 머리 위로 들어 보이는 재료 */
  goods: Resource | null;
  speakOnLand: boolean;
  frame: VillagerFrame;
  hidden: boolean;
  t: number;
}

/** 망치질 한 번 */
interface Job {
  key: string;
  /** 짓는 것(TownItem id) */
  item: number;
  /** 망치질하는 자리(TownPoi key) */
  spot: string;
  /** go: 공사장으로 달려감 · work: 망치질 */
  stage: "go" | "work";
  bean: number;
  until: number;
  /** 지금 단계를 시작한 틱 */
  since: number;
}

/** 숲에서 한 번 모으기 */
interface Gather {
  source: string;
  /** 맡은 주민(아직 없으면 null) */
  bean: number | null;
  /** go: 가는 중 · work: 일하는 중 · end: 다 모아서 들어 보이는 중 */
  stage: "go" | "work" | "end";
  /** 서버가 받아 주었다(받아 주기 전에는 일을 마치지 않는다) */
  ok: boolean;
  /** 일을 마칠 수 있는 때 · 들어 보이기를 마칠 때 */
  until: number;
  /** 지금 단계를 시작한 틱 */
  since: number;
}

interface Sim {
  beans: Map<number, Bean>;
  jobs: Map<string, Job>;
  gathers: Map<string, Gather>;
  jobSeq: number;
  drag: { id: number; pointer: number; moved: boolean; sx: number; sy: number; napping: boolean } | null;
  /** 말하는 주민과 말풍선 가운데(그림 픽셀). 들판 끝에서는 말풍선이 마을 안쪽으로 비켜 선다 */
  bubble: { id: number; until: number; x?: number } | null;
  ticks: number;
  running: boolean;
  /** 숨기 전에 서 있던 곳(돌아올 자리) */
  heroSpot: number | null;
  /** 콩이가 놀러 가 있는 동안 받은 말 */
  heroLater: string | null;
  critters: Map<string, Critter>;
  /** called: 기차역을 눌러 기차를 부른 곳(역 가운데). 보이는 화면 바로 밖에서 들어온다 */
  train: { x: number; dir: 1 | -1; on: boolean; next: number; called: number | null };
  /** id: 지금 서 있는 로켓 그림(옮기거나 허물면 바뀐다) */
  rocket: { id: string | null; stage: "pad" | "fly" | "gone"; next: number };
}

/** 들판의 동물 한 마리 */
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
  /** 같은 것인지 알아보는 이름(prop:… · critter:… · bean:… · train) */
  key: string;
  kind: "prop" | "critter" | "bean" | "train";
  /** 그림 id(겹쳐 그린 그림이면 주인 그림) · 동물 id · 주민 번호 */
  id: string;
  /** 지은 것(TownItem id): 옮기기·허물기에서 고른다 */
  item?: number;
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

/** 눌렀을 때 움직임(지금 움직이는 중이어도 그 위에 더한다: 망치질 흔들림·로켓 발사와 겹쳐도 된다) */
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

/** 지은 것 하나의 몸통 그림(덧그림이 아닌 것) */
function isOwnerProp(p: TownProp): boolean {
  return p.item !== undefined && townOwnerId(p.id) === p.id;
}

/** 처음 그릴 때(서버·브라우저가 같은 값) 주민이 서 있는 자리 */
function initialBean(
  plan: TownPlan,
  v: TownVillager,
  sleepy: boolean
): { x: number; y: number; hidden: boolean; frame: VillagerFrame; dir: 1 | -1; poi: string | null } {
  const rest = findPoi(plan, "hero-rest");
  const at = (spot: TownPoi, frame: VillagerFrame) => ({
    x: spot.x,
    y: spot.y ?? 0,
    hidden: false,
    frame,
    dir: (spot.face !== undefined && spot.face < spot.x ? -1 : 1) as 1 | -1,
    poi: spot.key,
  });
  if (v.hero && sleepy && rest) return at(rest, "sleep");
  if (plan.night) {
    const ofKind = (kind: string) => plan.pois.filter((p) => p.kind === kind);
    const spot = v.hero ? (ofKind("fire")[0] ?? rest) : v.nightOwl ? (ofKind("log")[0] ?? ofKind("bench")[0] ?? ofKind("fire")[1]) : undefined;
    if (spot) return at(spot, spot.act === "sit" ? "sit" : "idle");
    if (!v.hero) return { x: v.homeX, y: 0, hidden: true, frame: "idle", dir: 1, poi: HOME };
  }
  const job = findPoi(plan, v.job);
  const atJob = !!job && job.x === v.x;
  const raised = atJob && (job.act === "sit" || job.kind === "scaffold");
  const dir: 1 | -1 = job?.face !== undefined && atJob ? (job.face >= v.x ? 1 : -1) : townHash(v.id, 7) < 0.5 ? 1 : -1;
  const working = atJob && job.act === "work";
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
  /** 망치질 한 번을 마쳤다(item = TownItem id). 움직임 줄이기 설정에서는 놓자마자 모두 마친다 */
  onBuildStep?: (item: number) => void;
  /** 다 지은 것을 기억하는 localStorage 이름(사용자마다 다름). 없으면 완공 축하를 하지 않는다 */
  storageKey?: string;
  /** 늘어날 때마다 주민들이 만세를 부른다 */
  cheer?: number;
  /** 완공·이사·새 시대 같은 마을 소식 */
  onNews?: (text: string) => void;
  /** 멈춘 그림: 주민이 움직이지 않고 들어 올릴 수도 없다 */
  still?: boolean;
  /** 처음 화면 가운데에 둘 곳(마을 x). 비우면 콩이가 서 있는 곳 */
  focusX?: number;
  label: string;
  /** 콩이가 하는 말(바뀔 때마다 말풍선) */
  heroLine?: { key: number; text: string } | null;
  /** 콩이를 눌렀다(낮잠 중이었으면 napping=true) */
  onHeroPoke?: (napping: boolean) => void;
  /** 콩이가 쉼터에서 낮잠을 자며 시작한다(누르면 깬다). 처음 값만 쓰므로 바꾸지 않는다 */
  heroSleepy?: boolean;
  /** 콩이 단추 이름(쓰다듬기·깨우기) */
  heroLabel?: string;
  apiRef?: Ref<TownStripApi>;
  /** play: 둘러보기·눌러 보기 · place: 놓을 자리 고르기 · edit: 옮기거나 허물 것 고르기 */
  mode?: TownMode;
  /** place: 놓을(옮길) 것의 그림자 */
  ghost?: TownGhost | null;
  /** 옮기는 중인 것(TownItem id): 흐리게 그린다 */
  moving?: number | null;
  /** edit: 고른 것(TownItem id): 테두리를 그린다 */
  selected?: number | null;
  /** place: 마우스·키보드가 가리키는 곳(그림자 가운데, 마을 x). key=true면 키보드로 옮겼다 */
  onAim?: (x: number, key: boolean) => void;
  /** place: 누른 곳(그림자 가운데, 마을 x). key=true면 키보드로 놓았다 */
  onSpot?: (x: number, key: boolean) => void;
  /** edit: 누른 것(없는 곳을 누르면 null) */
  onPickItem?: (item: number | null) => void;
  /** place·edit: Esc로 그만둔다 */
  onCancel?: () => void;
  /** play: 숲의 나무·바위·덤불(모을 수 있는 곳, 다시 자라는 중인 곳 포함)을 눌렀다 */
  onSource?: (source: string) => void;
  /** 모으기를 마쳤다(나무가 넘어갔다): 허브가 그곳을 다시 자라는 중으로 그린다 */
  onGathered?: (source: string) => void;
  /** 이름표에 덧붙일 말(모을 수 있는 곳: "베면 나무 +3" · 다시 자라는 곳: "다시 자라는 중") */
  sourceTag?: (source: TownSource) => string;
}

export default function TownStrip({
  plan,
  talk,
  onBuildStep,
  storageKey,
  cheer = 0,
  onNews,
  still = false,
  focusX,
  label,
  heroLine = null,
  onHeroPoke,
  heroSleepy = false,
  heroLabel,
  apiRef,
  mode = "play",
  ghost = null,
  moving = null,
  selected = null,
  onAim,
  onSpot,
  onPickItem,
  onCancel,
  onSource,
  onGathered,
  sourceTag,
}: TownStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const beanEls = useRef(new Map<number, HTMLSpanElement>());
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
  const onBuildStepRef = useRef(onBuildStep);
  const onHeroPokeRef = useRef(onHeroPoke);
  const modeRef = useRef<TownMode>(mode);
  const ghostRef = useRef<TownGhost | null>(ghost);
  const selectedRef = useRef<number | null>(selected);
  const onAimRef = useRef(onAim);
  const onSpotRef = useRef(onSpot);
  const onPickRef = useRef(onPickItem);
  const onCancelRef = useRef(onCancel);
  const onSourceRef = useRef(onSource);
  const onGatheredRef = useRef(onGathered);
  const sourceTagRef = useRef(sourceTag);
  /** 넘어간 나무·부서진 바위: 허브가 다시 그려 모습이 바뀌면(그루터기) 표시를 지운다. id → 그때의 그림 */
  const fallen = useRef(new Map<string, string>());
  /** 키보드로 그림자·고른 것을 옮겼다: 화면 밖이면 따라가 보여 준다 */
  const followRef = useRef(false);
  // 낮잠은 처음 그릴 때만 정한다. 서버가 다시 그려 값이 바뀌어도 지금 모습을 되돌리지 않는다
  const [sleepyAtFirst] = useState(heroSleepy);
  const stillRef = useRef(still);
  const cheerRef = useRef<((ms: number) => void) | null>(null);
  const dropJobRef = useRef<((b: Bean) => void) | null>(null);
  const cheerSeen = useRef(cheer);
  const sim = useRef<Sim>({
    beans: new Map(),
    jobs: new Map(),
    gathers: new Map(),
    jobSeq: 0,
    drag: null,
    bubble: null,
    ticks: 0,
    running: false,
    heroSpot: null,
    heroLater: null,
    critters: new Map(),
    train: { x: 0, dir: 1, on: false, next: 0, called: null },
    rocket: { id: null, stage: "pad", next: 0 },
  });
  const pan = useRef<{ x: number; left: number; pointer: number } | null>(null);
  const seq = useRef(0);
  const [bubble, setBubble] = useState<{ key: number; text: string } | null>(null);
  const [effects, setEffects] = useState<Effect[]>([]);

  /** 반짝이는 글자(뚝딱!·소리 글자)나 하트를 잠깐 띄운다 */
  const [addEffect] = useState(() => (x: number, y: number, text: string, big = false, heart = false, dx = 0) => {
    const id = ++seq.current;
    setEffects((list) => [...list.slice(-8), { id, x, y, text, big, heart, dx }]);
    window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), heart ? 1100 : 1700);
  });

  /** 망치질·눌러 보기 때 튀는 부스러기 */
  const [addChips] = useState(() => (x: number, y: number, chips: Chips) => {
    const id = ++seq.current;
    setEffects((list) => [...list.slice(-8), { id, x, y, text: "", big: false, heart: false, dx: 0, chips }]);
    window.setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), 700);
  });

  /** 지금 화면에 보이는 마을 가로 범위(그림 픽셀) */
  const [viewRange] = useState(() => () => {
    const box = scrollRef.current;
    const width = planRef.current.width;
    if (!box) return { lo: -width / 2, hi: width / 2 };
    const lo = (box.scrollLeft - Math.max(box.scrollWidth, width * S) / 2) / S;
    return { lo, hi: lo + box.clientWidth / S };
  });

  /** 주민 머리 위 말풍선(말하는 주민을 따라간다). 움직이지 않는 마을에서는 제자리에 떴다가 사라진다 */
  const [say] = useState(() => (id: number, text: string) => {
    const s = sim.current;
    const ms = Math.min(8000, 2600 + text.length * 80);
    s.bubble = { id, until: clock() + ms };
    setBubble({ key: ++seq.current, text });
    placeBubble(s, bubbleRef.current, clock(), viewRange());
    if (!s.running) window.setTimeout(() => placeBubble(s, bubbleRef.current, clock(), viewRange()), ms + 50);
  });

  // 새 말이 화면에 그려진 뒤(말풍선 너비가 바뀐 뒤) 다시 놓는다: 들판 끝에서 잘리지 않게
  useLayoutEffect(() => {
    if (bubble) placeBubble(sim.current, bubbleRef.current, clock(), viewRange());
  }, [bubble, viewRange]);

  // ─── 눌러 보기: 나무·바위·동물·건물에 마우스를 올리면 테두리가 빛나며 이름표가 뜨고,
  //     누르면 소리 글자와 부스러기가 튀며 살짝 움직인다(새는 날아가고 토끼는 달아나고, 집을 두드리면 주민이 나온다).
  //     손가락으로 누르면 이름표를 잠깐 보여 준다. 그림의 투명한 곳은 누른 것으로 치지 않는다.
  //     놓을 자리를 고를 때는 가리키는 곳·누른 곳을 허브에 알리고, 옮기거나 허물 것을 고를 때는 지은 것만 빛나고 고른다. ───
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
    /** 키보드(←→)로 고른 숲의 나무·바위·덤불 */
    let keyed: string | null = null;
    const poked = new Map<string, number>();

    const worldAt = (clientX: number, clientY: number) => {
      const rect = worldRef.current?.getBoundingClientRect();
      if (!rect) return null;
      return { x: (clientX - (rect.left + rect.width / 2)) / S, y: (rect.bottom - clientY) / S };
    };

    /** (clientX, clientY)에 있는 것 가운데 맨 앞의 것. 주민은 주민 그림을 직접 가리킬 때만. 고르기에서는 지은 것만 */
    const hitAt = (clientX: number, clientY: number, target: Element | null): TownHit | null => {
      const world = worldRef.current;
      const pt = worldAt(clientX, clientY);
      if (!world || !pt) return null;
      const plan = planRef.current;
      const s = sim.current;
      const editing = modeRef.current === "edit";
      const beanEl = editing ? null : (target?.closest<HTMLElement>(".town-bean") ?? null);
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
      // 깊이(z)가 같으면 나중에 그린 것이 앞이므로, 그리는 차례대로 보며 같거나 더 앞인 것으로 바꾼다
      let best: { z: number; kind: TownHit["kind"]; id: string } | null = null;
      const near = (lx: number, ly: number, w: number, h: number) => lx >= -1 && ly >= -1 && lx <= w + 1 && ly <= h + 1;
      for (const p of plan.props) {
        if (best && p.z < best.z) continue;
        if (editing && p.item === undefined) continue;
        if (p.id === plan.rocket && s.rocket.stage !== "pad") continue;
        const sp = TOWN_SPRITES[p.sprite];
        const lx = pt.x - p.x;
        const ly = pt.y - p.y;
        if (near(lx, ly, sp.w, sp.h) && spriteSolid(sp, p.site ? 0 : p.frame, lx, ly)) best = { z: p.z, kind: "prop", id: p.id };
      }
      const train = s.train;
      if (!editing && plan.rails && train.on && (!best || best.z <= VILLAGER_Z - 1)) {
        const sp = TOWN_SPRITES.train;
        if (pt.x >= train.x && pt.x <= train.x + sp.w && pt.y >= 0 && pt.y <= sp.h) best = { z: VILLAGER_Z - 1, kind: "train", id: "train" };
      }
      if (!editing) {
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
      }
      if (!best) return null;

      if (best.kind === "prop") return hitProp(best.id);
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

    /** 그림 하나(겹쳐 그린 그림이면 주인 그림과 함께): 이름표·테두리·흔들림을 만든다 */
    const hitProp = (id: string): TownHit | null => {
      const world = worldRef.current;
      if (!world) return null;
      const plan = planRef.current;
      const s = sim.current;
      const owner = townOwnerId(id);
      const ownerProp = plan.props.find((p) => p.id === owner) ?? plan.props.find((p) => p.id === id);
      const found = ownerProp ? townThing(ownerProp, plan.season) : null;
      if (!found || !ownerProp) return null;
      const rocketOwner = plan.rocket ? townOwnerId(plan.rocket) : null;
      // 로켓이 날아간 동안에는 빈 발사대만 남는다
      const thing = owner === rocketOwner && s.rocket.stage !== "pad" ? { ...found, label: "빈 발사대" } : found;
      // 겹쳐 그린 그림(풍차 날개·로켓·밤 불빛·재료 더미)과 함께 빛나고 함께 움직인다
      const members = plan.props.filter((p) => townOwnerId(p.id) === owner && !(p.id === plan.rocket && s.rocket.stage !== "pad"));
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
      // 숲에서 모을 수 있는 곳은 무엇을 얼마나 얻는지(다시 자라는 중이면 그렇다고) 이름표에 덧붙인다
      const source = modeRef.current === "play" ? plan.sources.find((x) => x.id === owner) : undefined;
      const extra = source ? sourceTagRef.current?.(source) : undefined;
      return {
        key: `prop:${owner}`,
        kind: "prop",
        id: owner,
        item: ownerProp.item,
        thing: extra ? { ...thing, label: `${thing.label} · ${extra}` } : thing,
        cx: (lo + hi) / 2,
        top,
        bottom,
        glow: els.filter((el) => el.dataset.lit === undefined && !el.classList.contains("town-scaffold")),
        move: thing.motion ? els : [],
      };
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
        const bx = s.bubble?.x ?? talker.x;
        const low = talker.y + 14;
        const high = low + bubble.offsetHeight / S + 3;
        const overlaps = (cx: number) => cx - w / 2 < bx + half && cx + w / 2 > bx - half && y < high && y + h > low;
        if (overlaps(x)) x = fit(hit.cx < bx ? bx - half - w / 2 - 2 : bx + half + w / 2 + 2);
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
      // 놓을 자리를 고를 때는 그림자가 가리키는 곳을 보여 주므로 이름표를 띄우지 않는다
      if (panning || sim.current.drag || modeRef.current === "place") {
        show(null);
        return;
      }
      show(hitAt(pointer.x, pointer.y, document.elementFromPoint(pointer.x, pointer.y)));
    };

    /** 놓을 자리를 고를 때: 마우스가 가리키는 곳을 허브에 알린다 */
    const aim = () => {
      if (!pointer || modeRef.current !== "place" || (pan.current && !tap)) return;
      const at = worldAt(pointer.x, pointer.y);
      if (at) onAimRef.current?.(at.x, false);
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
      /** 마을이 다시 그려졌거나 모드가 바뀌었다: 빛나던 그림이 바뀌었을 수 있으므로 다시 본다 */
      reset: () => {
        show(null);
        if (pointer) refresh();
        else if (keyed && modeRef.current === "play") show(hitProp(keyed));
      },
      /** 키보드로 고른 곳(없으면 null): 테두리와 이름표를 띄운다 */
      keyShow: (id: string | null) => {
        keyed = id;
        show(id ? hitProp(id) : null);
      },
      keyed: () => keyed,
      /** 키보드로 고른 곳을 누른다(Enter) */
      keyTap: (id: string) => {
        const hit = hitProp(id);
        if (!hit) return;
        poke(hit, { x: hit.cx, y: hit.top });
        if (planRef.current.sources.some((x) => x.id === hit.id)) onSourceRef.current?.(hit.id);
        window.clearTimeout(tagTimer);
        tagTimer = window.setTimeout(() => {
          if (keyed === id) show(hitProp(id));
        }, TAG_QUIET_MS + 50);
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
        // 둘러볼 때 주민은 주민 그림이 따로 누른다(들어 올리기·쓰다듬기)
        if (modeRef.current === "play" && (e.target as Element).closest?.(".town-bean")) return;
        tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: clock() };
      },
      move: (e: ReactPointerEvent<HTMLDivElement>) => {
        if (tap && tap.id === e.pointerId && Math.abs(e.clientX - tap.x) + Math.abs(e.clientY - tap.y) > 6) tap = null;
        if (e.pointerType === "touch" || stillRef.current) return;
        pointer = { x: e.clientX, y: e.clientY };
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          aim();
          refresh();
        });
      },
      up: (e: ReactPointerEvent<HTMLDivElement>) => {
        const t = tap;
        tap = null;
        if (!t || t.id !== e.pointerId || clock() - t.at > 800) return;
        const at = worldAt(e.clientX, e.clientY);
        if (!at) return;
        const m = modeRef.current;
        if (m === "place") {
          onSpotRef.current?.(at.x, false);
          return;
        }
        const hit = hitAt(e.clientX, e.clientY, null);
        if (m === "edit") {
          onPickRef.current?.(hit?.item ?? null);
          if (e.pointerType === "touch") show(null);
          return;
        }
        if (!hit) return;
        poke(hit, at);
        // 숲의 나무·바위·덤불: 허브가 콩이를 보낼지 정한다(기운이 없거나 다시 자라는 중이면 콩이가 그렇다고 말한다)
        if (hit.kind === "prop" && planRef.current.sources.some((x) => x.id === hit.id)) onSourceRef.current?.(hit.id);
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

  // ─── 허브가 넘긴 손잡이·모드 ───
  useLayoutEffect(() => {
    talkRef.current = talk;
    onNewsRef.current = onNews;
    onBuildStepRef.current = onBuildStep;
    onHeroPokeRef.current = onHeroPoke;
    onAimRef.current = onAim;
    onSpotRef.current = onSpot;
    onPickRef.current = onPickItem;
    onCancelRef.current = onCancel;
    onSourceRef.current = onSource;
    onGatheredRef.current = onGathered;
    sourceTagRef.current = sourceTag;
    ghostRef.current = ghost;
    selectedRef.current = selected;
  }, [talk, onNews, onBuildStep, onHeroPoke, onAim, onSpot, onPickItem, onCancel, onSource, onGathered, sourceTag, ghost, selected]);

  useLayoutEffect(() => {
    if (modeRef.current === mode) return;
    modeRef.current = mode;
    const s = sim.current;
    // 짓기를 시작하면 들고 있던 주민을 내려놓는다
    if (mode !== "play" && s.drag) {
      const b = s.beans.get(s.drag.id);
      s.drag = null;
      if (b) {
        b.mode = "fall";
        b.vy = 0;
      }
    }
    touch.reset();
  }, [mode, touch]);

  // ─── 주민 상태 맞추기(새 집을 다 지으면 새 친구가 들판 끝에서 걸어 들어온다) ───
  useLayoutEffect(() => {
    planRef.current = plan;
    const s = sim.current;
    const now = clock();
    const first = s.beans.size === 0;
    const ids = new Set(plan.villagers.map((v) => v.id));
    for (const id of [...s.beans.keys()]) if (!ids.has(id)) s.beans.delete(id);
    for (const v of plan.villagers) {
      const known = s.beans.get(v.id);
      if (known) {
        known.v = v;
        if (known.mode === "inside") {
          // 집을 옮겼으면 새 집 문에서 나오고, 들어가 있던 건물이 없어졌으면 곧바로 나온다
          if (known.poi === HOME) known.x = v.homeX;
          else if (!findPoi(plan, known.poi)) {
            known.hidden = false;
            known.mode = "act";
            known.act = "idle";
            known.poi = null;
            known.until = now + 1200;
          }
        }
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
        until: init.hidden || napping ? Infinity : now + 1500 + roll() * 6000,
        vy: 0,
        climbTo: 0,
        job: null,
        task: null,
        goods: null,
        speakOnLand: false,
        frame: init.frame,
        hidden: init.hidden,
        // 정수여야 한다: 뛰는 걸음·깜빡임·부스러기가 t % N === 0 으로 박자를 맞춘다
        t: Math.floor(townHash(v.id, 9) * 10),
      };
      if (!first && !frozen(stillRef.current)) {
        // 이사 오는 친구: 가까운 들판 끝에서 걸어 들어온다
        b.x = (v.homeX < 0 ? -1 : 1) * (plan.width / 2 - 6);
        b.y = 0;
        b.mode = "walk";
        b.act = "idle";
        b.target = v.homeX;
        b.poi = null;
        b.hidden = false;
      }
      s.beans.set(v.id, b);
    }
    // 동물: 새로 생긴 동물은 처음 자리에서 시작하고, 사라진 동물(나무·꽃을 허물면 떠난다)은 지운다
    const critterIds = new Set(plan.critters.map((c) => c.id));
    for (const id of [...s.critters.keys()]) if (!critterIds.has(id)) s.critters.delete(id);
    for (const c of plan.critters) {
      const known = s.critters.get(c.id);
      if (known) {
        known.c = c;
        // 앉아 있던 나무가 옮겨졌거나 없어졌으면 다른 나무로 날아간다(움직이기에서 고른다)
        if (known.c.kind === "bird" && known.mode === "perch" && !plan.perches.some((p) => p.id === known.perch && Math.abs(p.x - known.x) < 1)) known.until = 0;
        // 토끼·나비가 놀던 곳이 바뀌었으면 그 안으로 돌아간다
        if (known.c.kind !== "bird") known.x = Math.max(c.lo, Math.min(c.hi, known.x));
      } else s.critters.set(c.id, initialCritter(c));
    }
    // 로켓을 옮기거나 허물거나 새로 만들면 발사 순서를 처음부터
    if (s.rocket.id !== plan.rocket) s.rocket = { id: plan.rocket, stage: "pad", next: 0 };
    // 넘어간 나무·부서진 바위: 허브가 다시 그려 그루터기·돌 부스러기가 되었으면 표시를 지우고 통 튀어나오게 한다
    for (const [id, sprite] of fallen.current) {
      const p = plan.props.find((q) => q.id === id);
      if (p && p.sprite === sprite) continue;
      fallen.current.delete(id);
      for (const el of worldRef.current?.querySelectorAll<HTMLElement>(`[data-prop="${id}"]`) ?? []) {
        delete el.dataset.fell;
        delete el.dataset.crumble;
        el.style.removeProperty("--fall-dir");
        if (!frozen(stillRef.current)) {
          el.dataset.built = "true";
          window.setTimeout(() => delete el.dataset.built, 700);
        }
      }
    }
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
  }, [plan, sleepyAtFirst, touch]);

  // ─── 처음 화면: 콩이가 서 있는 곳(또는 허브가 정한 곳)이 가운데 오도록 ───
  const focusRef = useRef(focusX);
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    const p = planRef.current;
    const heroV = p.villagers[0];
    const center = focusRef.current ?? (heroV ? initialBean(p, heroV, sleepyAtFirst).x : 0);
    box.scrollLeft = Math.max(0, box.scrollWidth / 2 + center * S - box.clientWidth / 2);
    // sleepyAtFirst는 처음 값 그대로라 한 번만 돈다
  }, [sleepyAtFirst]);

  // ─── 키보드로 옮긴 그림자·고른 것이 화면 밖이면 따라가 보여 준다 ───
  useEffect(() => {
    if (!followRef.current) return;
    followRef.current = false;
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    let span: [number, number] | null = null;
    if (mode === "place" && ghost) {
      const def = itemDef(ghost.kind);
      if (def) span = [ghost.x, ghost.x + TOWN_SPRITES[def.sprite].w];
    } else if (mode === "edit" && selected !== null) {
      const p = plan.props.find((q) => q.item === selected && isOwnerProp(q));
      if (p) span = [p.x, p.x + TOWN_SPRITES[p.sprite].w];
    }
    if (!span) return;
    const view = viewRange();
    if (span[0] >= view.lo + 6 && span[1] <= view.hi - 6) return;
    const center = (span[0] + span[1]) / 2;
    box.scrollTo({ left: Math.max(0, box.scrollWidth / 2 + center * S - box.clientWidth / 2), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [mode, ghost, selected, plan, viewRange]);

  // ─── 움직이기 ───
  useEffect(() => {
    if (frozen(stillRef.current)) return;
    const s = sim.current;
    let visible = true;

    const occupied = (b: Bean, key: string) => {
      for (const o of s.beans.values()) if (o !== b && o.poi === key && (o.mode === "act" || o.mode === "walk" || o.mode === "climb")) return true;
      return false;
    };

    const choose = (b: Bean, now: number) => {
      const plan = planRef.current;
      const pois = plan.pois;
      const half = plan.width / 2 - 8;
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
        // 공사장 자리는 공사 일을 맡은 주민만 간다. 콩이의 집과 쉼터는 콩이 자리다
        if (p.kind === "build" || p.kind === "scaffold") return false;
        if ((p.kind === "home" || p.kind === "rest") && !b.v.hero) return false;
        if (!p.enter && p.act !== "idle" && occupied(b, p.key)) return false;
        return true;
      };
      let pick: TownPoi | null = null;
      if (plan.night) {
        const spots = pois.filter((p) => ["fire", "log", "bench", "stargaze", "rest", "home"].includes(p.kind) && ok(p));
        if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
      } else {
        const job = findPoi(plan, b.v.job);
        const r = roll();
        if (r < 0.5 && ok(job)) pick = job;
        else if (r < 0.88) {
          const spots = pois.filter((p) => p.key !== b.v.job && ok(p));
          if (spots.length) pick = spots[Math.floor(roll() * spots.length)];
        }
      }
      if (pick === null) {
        // 산책: 숲 속으로 너무 멀리 가지 않고 가운데 빈터 쪽으로 돌아온다
        const drift = Math.abs(b.x) > 150 ? -Math.sign(b.x) * 30 : 0;
        b.poi = null;
        b.target = Math.max(-half, Math.min(half, b.x + drift + (roll() - 0.5) * 90));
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

    // ─── 들판의 동물 ───
    /** 새가 다른 나무 꼭대기로 날아간다(가까운 나무 몇 그루 가운데 하나. 다른 새가 앉은 나무는 피한다) */
    const flyBird = (c: Critter, avoid?: string) => {
      const spots = planRef.current.perches.filter((p) => p.id !== avoid && !(p.id === c.perch && Math.abs(p.x - c.x) < 1));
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

    /** 새가 앉은 나무가 흔들리면 다른 나무로 날아간다 */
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
          } else if (!plan.perches.some((p) => p.id === c.perch && Math.abs(p.x - c.x) < 1)) {
            // 앉은 나무가 옮겨졌거나 없어졌다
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

    // ─── 공사: 놓인 것마다 손이 빈 주민이 달려와 망치질한다 ───
    const siteOf = (item: number) => planRef.current.sites.find((x) => x.item === item);

    /** 일을 지운다(맡았던 주민은 손이 빈다) */
    const freeJob = (job: Job): Bean | undefined => {
      s.jobs.delete(job.key);
      const b = s.beans.get(job.bean);
      if (b && b.job === job.key) {
        b.job = null;
        return b;
      }
      return undefined;
    };

    /** 망치질 한 번을 마쳤다(또는 너무 오래 걸려서 마친 것으로 친다) */
    const finishStep = (job: Job, b: Bean | null, now: number) => {
      freeJob(job);
      onBuildStepRef.current?.(job.item);
      if (!b) return;
      addEffect(b.x, b.y + 14, "뚝딱!");
      // 다음 망치질을 맡을 때까지 잠깐 그 자리에서 숨을 고른다
      b.mode = "act";
      b.act = "work";
      b.until = now + 900;
    };

    const startHammer = (b: Bean, job: Job, spot: TownPoi, now: number) => {
      job.stage = "work";
      job.until = now + STEP_MS * (0.85 + roll() * 0.3);
      job.since = s.ticks;
      b.mode = "act";
      b.act = "work";
      b.until = Infinity;
      b.poi = spot.key;
      if (spot.y !== undefined) b.y = spot.y;
      const site = siteOf(job.item);
      if (site) b.dir = site.x >= b.x ? 1 : -1;
    };

    /** 맡은 주민을 공사장으로 보낸다(집 안이면 나오고, 비계 위면 폴짝 뛰어내린 뒤 달려간다) */
    const dispatch = (b: Bean, job: Job, now: number) => {
      const spot = findPoi(planRef.current, job.spot);
      if (!spot) return;
      b.job = job.key;
      b.poi = spot.key;
      if (b.mode === "inside") {
        b.hidden = false;
        b.frame = "walk-a";
        b.y = 0;
      }
      if (b.mode === "act" && Math.abs(b.x - spot.x) <= 1 && Math.abs(b.y - (spot.y ?? 0)) <= 1) {
        startHammer(b, job, spot, now);
        return;
      }
      if (b.y > 4) {
        b.mode = "fall";
        b.vy = 0;
        return;
      }
      b.y = 0;
      b.mode = "walk";
      b.target = spot.x;
    };

    /** 손이 빈 주민: 바닥의 주민 → 비계 위 주민 → 집 안의 주민, 그 안에서는 공사장에 가까운 주민 */
    const freeBean = (x: number): Bean | null => {
      let ground: Bean | null = null;
      let perched: Bean | null = null;
      let indoor: Bean | null = null;
      const nearer = (a: Bean | null, b: Bean) => !a || Math.abs(b.x - x) < Math.abs(a.x - x);
      for (const b of s.beans.values()) {
        if (b.job || b.task || b.act === "nap" || b.mode === "held" || b.mode === "fall" || b.mode === "climb" || b.mode === "away") continue;
        if (b.mode === "inside") {
          if (nearer(indoor, b)) indoor = b;
        } else if (b.y > 4) {
          if (b.mode === "act" && nearer(perched, b)) perched = b;
        } else if (nearer(ground, b)) ground = b;
      }
      return ground ?? perched ?? indoor;
    };

    /** 낮잠 자던 콩이가 깨어 일하러 간다(다른 주민이 없을 때) */
    const wakeHero = (now: number) => {
      const hero = s.beans.get(0);
      if (!hero || hero.act !== "nap" || hero.mode !== "act") return;
      hero.act = "cheer";
      hero.poi = null;
      hero.until = now + 1200;
      onHeroPokeRef.current?.(true);
    };

    /** 짓는 것마다 남은 망치질만큼(일하는 자리 수까지) 손이 빈 주민에게 맡긴다. 새로 놓은 것부터 */
    const assign = (now: number) => {
      const plan = planRef.current;
      for (const site of plan.sites) {
        const mine = [...s.jobs.values()].filter((j) => j.item === site.item);
        const room = Math.min(site.steps - site.done, site.spots.length) - mine.length;
        for (let k = 0; k < room; k++) {
          const taken = new Set(mine.map((j) => j.spot));
          const spots = site.spots.map((key) => findPoi(plan, key)).filter((p): p is TownPoi => !!p && !taken.has(p.key));
          if (spots.length === 0) break;
          const b = freeBean(site.x);
          if (!b) {
            if (s.jobs.size === 0) wakeHero(now);
            return;
          }
          const spot = spots.find((p) => p.key === b.poi) ?? [...spots].sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0];
          const job: Job = { key: `job-${++s.jobSeq}`, item: site.item, spot: spot.key, stage: "go", bean: b.v.id, until: 0, since: s.ticks };
          s.jobs.set(job.key, job);
          mine.push(job);
          dispatch(b, job, now);
        }
      }
    };

    /** 망치질하는 동안 올라가는 건물이 들썩인다 */
    const shakeSites = () => {
      for (const site of planRef.current.sites) {
        const el = propEls.current.get(`site-${site.id}`);
        if (!el) continue;
        const on = [...s.jobs.values()].some((j) => j.item === site.item && j.stage === "work");
        if (on && el.dataset.shake !== "true") el.dataset.shake = "true";
        else if (!on && el.dataset.shake) delete el.dataset.shake;
      }
    };

    // ─── 숲에서 모으기: 맡은 주민이 달려가 나무를 베고·바위를 캐고·열매를 딴다 ───
    const sourceOf = (id: string) => planRef.current.sources.find((x) => x.id === id);

    /** 모으기를 끝낸다(맡았던 주민은 손이 빈다) */
    const dropGather = (g: Gather) => {
      s.gathers.delete(g.source);
      const b = g.bean !== null ? s.beans.get(g.bean) : undefined;
      if (b && b.task === g.source) {
        b.task = null;
        b.goods = null;
      }
    };

    /** 맡은 주민을 모을 곳으로 보낸다(집 안이면 나오고, 비계 위면 뛰어내린 뒤 달려간다) */
    const sendGather = (b: Bean, g: Gather, src: TownSource) => {
      g.bean = b.v.id;
      g.stage = "go";
      g.since = s.ticks;
      b.task = g.source;
      b.poi = null;
      if (b.mode === "inside") {
        b.hidden = false;
        b.frame = "walk-a";
        b.y = 0;
      }
      if (b.y > 4) {
        b.mode = "fall";
        b.vy = 0;
        return;
      }
      b.y = 0;
      b.mode = "walk";
      b.target = src.x;
      // 앞장서며 한마디(다른 말풍선이 떠 있지 않을 때만)
      if (!s.bubble) say(b.v.id, GATHER_GO[src.kind]);
    };

    /** 모을 곳에 닿았다: 그쪽을 바라보고 일을 시작한다 */
    const startGather = (b: Bean, g: Gather, src: TownSource, now: number) => {
      g.stage = "work";
      g.since = s.ticks;
      g.until = now + GATHER_MS[src.kind] * (0.9 + roll() * 0.2);
      b.mode = "act";
      b.act = "work";
      b.until = Infinity;
      b.x = src.x;
      b.y = 0;
      b.dir = src.face >= b.x ? 1 : -1;
    };

    /** 다 모았다: 나무가 넘어가고(바위는 부서지고, 열매는 사라지고) 주민이 모은 재료를 머리 위로 들어 보인다 */
    const endGather = (b: Bean, g: Gather, src: TownSource, now: number) => {
      g.stage = "end";
      g.until = now + SHOW_GOODS_MS;
      b.goods = src.res;
      b.act = "cheer";
      const world = worldRef.current;
      const els = [...(world?.querySelectorAll<HTMLElement>(`[data-prop="${src.id}"]`) ?? [])];
      const berries = [...(world?.querySelectorAll<HTMLElement>(`[data-prop="${src.id}-berries"]`) ?? [])];
      const prop = planRef.current.props.find((p) => p.id === src.id);
      const top = prop ? prop.y + TOWN_SPRITES[prop.sprite].h : 12;
      const fx = GATHER_FX[src.kind];
      if (src.kind === "tree") {
        // 주민 반대쪽으로 넘어간다
        for (const el of els) {
          el.style.setProperty("--fall-dir", String(src.face >= b.x ? 1 : -1));
          el.dataset.fell = "true";
        }
      } else if (src.kind === "bush") for (const el of berries) el.dataset.picked = "true";
      else for (const el of els) el.dataset.crumble = "true";
      if (prop && src.kind !== "bush") fallen.current.set(src.id, prop.sprite);
      addChips(src.face, Math.max(3, Math.min(10, top / 2)), fx.chips);
      addEffect(src.face, top + 1, fx.end);
      addEffect(b.x, b.y + 21, gatherText(src.res), true);
      const id = src.id;
      window.setTimeout(() => {
        onGatheredRef.current?.(id);
        // 허브가 다시 그리지 않았으면 원래 모습으로 돌아온다
        window.setTimeout(() => {
          for (const el of worldRef.current?.querySelectorAll<HTMLElement>(`[data-prop="${id}-berries"]`) ?? []) delete el.dataset.picked;
          if (!fallen.current.delete(id)) return;
          for (const el of worldRef.current?.querySelectorAll<HTMLElement>(`[data-prop="${id}"]`) ?? []) {
            delete el.dataset.fell;
            delete el.dataset.crumble;
          }
        }, 3000);
      }, GATHER_END_MS);
    };

    /** 아직 맡은 주민이 없는 모으기를 손이 빈 주민에게 맡긴다(모을 곳에 가까운 주민부터) */
    const assignGathers = (now: number) => {
      for (const g of [...s.gathers.values()]) {
        if (g.bean !== null) continue;
        const src = sourceOf(g.source);
        if (!src) {
          // 모을 곳이 없어졌다(그 자리에 무언가를 놓았다): 서버가 받아 준 일은 마친 것으로 친다
          if (g.ok) {
            s.gathers.delete(g.source);
            onGatheredRef.current?.(g.source);
          }
          continue;
        }
        const b = freeBean(src.x);
        if (!b) {
          if (s.jobs.size === 0) wakeHero(now);
          return;
        }
        sendGather(b, g, src);
      }
    };

    /** 일하는 주민 한 틱: 도끼질·곡괭이질·열매 따기, 다 모으면 들어 보이기 */
    const workGather = (b: Bean, g: Gather, now: number) => {
      if (g.stage === "end") {
        b.frame = "cheer";
        if (now >= g.until) {
          dropGather(g);
          b.act = "idle";
          b.poi = null;
          b.until = now + 1200 + roll() * 1600;
        }
        return;
      }
      const src = sourceOf(g.source);
      if (!src) {
        // 일하던 곳이 없어졌다: 손을 놓는다(서버가 받아 주면 마친 것으로 친다)
        b.task = null;
        g.bean = null;
        g.stage = "go";
        b.act = "idle";
        b.until = now + 1000;
        return;
      }
      b.frame = Math.floor(b.t / 2) % 2 === 0 ? "work-a" : "work-b";
      const fx = GATHER_FX[src.kind];
      if (b.t % 6 === 0) addChips(b.x + b.dir * 5, b.y + (src.kind === "tree" ? 7 : 4), src.kind === "bush" ? "leaf" : fx.chips);
      if (b.t % 9 === 0) {
        const ids = src.kind === "bush" ? [src.id, `${src.id}-berries`] : [src.id];
        for (const id of ids) for (const el of worldRef.current?.querySelectorAll<HTMLElement>(`[data-prop="${id}"]`) ?? []) wiggle(el, fx.motion);
      }
      if (now >= g.until && g.ok) endGather(b, g, src, now);
    };

    /** 들어 올린 주민은 맡은 일을 내려놓는다(다른 주민이 이어서 한다) */
    dropJobRef.current = (b: Bean) => {
      const job = b.job ? s.jobs.get(b.job) : undefined;
      b.job = null;
      if (job) s.jobs.delete(job.key);
      const g = b.task ? s.gathers.get(b.task) : undefined;
      b.task = null;
      b.goods = null;
      if (g?.stage === "end") s.gathers.delete(g.source);
      else if (g) {
        g.bean = null;
        g.stage = "go";
      }
    };

    const arrive = (b: Bean, now: number) => {
      const plan = planRef.current;
      const g = b.task ? s.gathers.get(b.task) : undefined;
      if (g) {
        const src = sourceOf(g.source);
        if (src) startGather(b, g, src, now);
        else {
          b.task = null;
          g.bean = null;
          b.mode = "act";
          b.act = "idle";
          b.until = now + 1000;
        }
        return;
      }
      b.task = null;
      const job = b.job ? s.jobs.get(b.job) : undefined;
      if (job) {
        const spot = findPoi(plan, job.spot);
        if (!spot) {
          freeJob(job);
          choose(b, now);
          return;
        }
        if (spot.y !== undefined && spot.y > b.y + 0.5) {
          // 비계를 타고 올라간다
          b.mode = "climb";
          b.climbTo = spot.y;
          return;
        }
        startHammer(b, job, spot, now);
        return;
      }
      b.job = null;
      if (b.poi === HOME) {
        b.mode = "inside";
        b.hidden = true;
        b.until = Infinity;
        return;
      }
      const p = findPoi(plan, b.poi);
      if (p && Math.abs(p.x - b.x) > 6) {
        // 가는 사이 그곳이 옮겨졌다: 다시 걸어간다
        b.target = p.x;
        return;
      }
      if (p?.enter) {
        b.mode = "inside";
        b.hidden = true;
        b.until = now + 6000 + roll() * 8000;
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

    cheerRef.current = (ms: number) => {
      const now = clock();
      for (const b of s.beans.values()) {
        if (b.hidden || b.job || b.task || b.act === "nap" || b.mode === "held" || b.mode === "fall" || b.mode === "climb" || b.mode === "away") continue;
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
      if (prop.sprite === "tree-round" || prop.sprite === "tree-pine") scareBirds(prop.id);
      // 기차역을 누르면 기차가 곧 들어온다
      if (prop.sprite === "station" && plan.rails && !s.train.on) {
        s.train.next = now;
        s.train.called = prop.x + TOWN_SPRITES.station.w / 2;
      }
      // 별빛 로켓을 누르면 곧바로 날아오른다("3, 2, 1, 슝!"은 날아오를 때 뜬다). 날아간 뒤에는 새 로켓을 기다린다
      if (plan.rocket && townOwnerId(plan.rocket) === hit.id) {
        if (s.rocket.stage !== "pad") return "곧 새 로켓이 서요!";
        s.rocket.next = now;
        return null;
      }
      // 집·가게를 두드리면 안에 있던 주민이 나와 인사한다(밤에는 다들 잔다)
      if (prop.building) {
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
      // 공사 일: 다 지었거나 허문 것의 일은 거두고, 너무 오래 걸린 일은 마친 것으로 친다
      for (const job of [...s.jobs.values()]) {
        if (!siteOf(job.item)) {
          const b = freeJob(job);
          if (b && b.mode === "act") {
            b.act = "idle";
            b.until = now + 600 + roll() * 900;
          } else if (b && b.mode === "walk") choose(b, now);
        } else if (job.stage === "go" && s.ticks - job.since > JOB_LEG_TICKS) finishStep(job, null, now);
      }
      // 모으러 가는 길이 너무 오래 걸리면(막혔다) 그 자리에서 일을 시작한다
      for (const g of s.gathers.values()) {
        if (g.stage !== "go" || g.bean === null || s.ticks - g.since <= JOB_LEG_TICKS) continue;
        const b = s.beans.get(g.bean);
        const src = sourceOf(g.source);
        if (b && src && b.task === g.source && b.mode === "walk") startGather(b, g, src, now);
      }
      for (const b of s.beans.values()) {
        b.t++;
        const job = b.job ? s.jobs.get(b.job) : undefined;
        if (b.job && !job) b.job = null;
        switch (b.mode) {
          case "walk": {
            if (job) {
              // 가는 길에 공사장이 옮겨지면 따라간다
              const spot = findPoi(plan, job.spot);
              if (spot) b.target = spot.x;
            }
            if (b.task) {
              // 심은 나무를 옮겼으면 따라간다
              const src = sourceOf(b.task);
              if (src) b.target = src.x;
            }
            const dx = b.target - b.x;
            // 공사장과 모을 곳으로는 뛰어간다
            const busy = !!job || !!b.task;
            const step = busy ? RUN : WALK;
            if (Math.abs(dx) <= step) {
              b.x = b.target;
              arrive(b, now);
            } else {
              b.x += Math.sign(dx) * step;
              b.dir = dx > 0 ? 1 : -1;
            }
            const stepFrame = busy ? b.t % 2 === 0 : Math.floor(b.t / 2) % 2 === 0;
            if (b.mode === "walk") b.frame = stepFrame ? "walk-a" : "walk-b";
            break;
          }
          case "climb": {
            const dy = b.climbTo - b.y;
            if (Math.abs(dy) <= CLIMB) {
              b.y = b.climbTo;
              if (b.climbTo > 0) {
                const p = findPoi(plan, b.poi);
                if (job && p) startHammer(b, job, p, now);
                else if (p) startWork(b, p, now);
                else leave(b, now);
              } else choose(b, now);
            } else {
              b.y += Math.sign(dy) * CLIMB;
              b.frame = Math.floor(b.t / 2) % 2 === 0 ? "carry-a" : "carry-b";
            }
            break;
          }
          case "act": {
            const g = b.task ? s.gathers.get(b.task) : undefined;
            if (g) {
              workGather(b, g, now);
              break;
            }
            if (b.task) b.task = null;
            if (job?.stage === "work") {
              b.frame = Math.floor(b.t / 2) % 2 === 0 ? "work-a" : "work-b";
              // 망치질마다 나무 부스러기가 튄다
              const site = siteOf(job.item);
              if (site && b.t % 6 === 0) addChips(b.x + b.dir * 5, b.y + 6, "wood");
              if (now >= job.until) finishStep(job, b, now);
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
            if (b.poi && b.poi !== HOME && b.act !== "cheer" && (!here || Math.abs(here.x - b.x) > 6)) {
              // 쉬거나 일하던 곳이 옮겨졌거나 없어졌다
              leave(b, now);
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
              const spot = job ? findPoi(plan, job.spot) : undefined;
              if (job && spot) {
                b.mode = "walk";
                b.target = spot.x;
                b.frame = "walk-a";
                break;
              }
              const src = b.task ? sourceOf(b.task) : undefined;
              if (src) {
                b.mode = "walk";
                b.target = src.x;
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
      if (s.ticks % 2 === 0) {
        assign(now);
        assignGathers(now);
      }
      shakeSites();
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
      if (s.bubble) placeBubble(s, bubbleRef.current, now, viewRange());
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

  // ─── 움직이지 않는 마을: 놓은 것이 곧바로 다 지어진다 ───
  useEffect(() => {
    if (!frozen(stillRef.current)) return;
    for (const site of plan.sites) for (let k = site.done; k < site.steps; k++) onBuildStepRef.current?.(site.item);
  }, [plan]);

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
      // 집 안에 있었으면 얼른 나와서 말한다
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

  // ─── 완공 축하(지난번·방금 전에 없던 것), 이사 온 친구, 새 시대 ───
  // 망치질이 잇달아 끝나 마을이 금세 다시 그려져도 앞선 축하가 사라지지 않도록, 축하 타이머는 화면을 떠날 때만 지운다.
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
      const key = `${storageKey}:built3`;
      const ids = plan.props.filter((p) => p.done && isOwnerProp(p)).map((p) => p.id);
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
        built = plan.props.filter((p) => p.done && isOwnerProp(p) && !known.has(p.id));
      }
    }
    const lines: string[] = [];
    const defs = built.map((p) => (p.kind ? itemDef(p.kind) : undefined)).filter((d): d is NonNullable<typeof d> => !!d);
    if (defs.length > 0 && defs.length <= 2) lines.push(...defs.map((d) => builtNews(d)));
    else if (defs.length > 2) lines.push(`뚝딱뚝딱! ${josa(defs[0].name, "와/과")} ${defs.length - 1}개를 더 지었어요!`);
    const friends = arrivals.filter((v) => !v.hero);
    if (friends.length > 0) lines.push(`새 친구 ${josa(friends.map((v) => v.name).join(", "), "이/가")} 이사 왔어요!`);
    if (grown) lines.push(`${josa(grown.name, "이/가")} 열렸어요! 새로 지을 수 있는 것이 생겼어요.`);
    if (lines.length === 0) return;
    const timer = window.setTimeout(() => {
      celebrations.current.delete(timer);
      for (const p of built) {
        const sp = TOWN_SPRITES[p.sprite];
        const def = p.kind ? itemDef(p.kind) : undefined;
        const word = def?.kind === "campfire" ? "화르르!" : def?.group === "nature" || def?.kind === "deco-flowers" ? "쑥쑥!" : "뚝딱!";
        addEffect(p.x + sp.w / 2, p.y + sp.h + 4, word, true);
        // 다 지은 것이 통 하고 튀어 오른다(덧그림과 함께)
        const els = [...(worldRef.current?.querySelectorAll<HTMLElement>(`[data-prop^="${p.id}"]`) ?? [])].filter(
          (el) => townOwnerId(el.dataset.prop ?? "") === p.id
        );
        for (const el of els) el.dataset.built = "true";
        window.setTimeout(() => {
          for (const el of els) delete el.dataset.built;
        }, 700);
      }
      if (built.length > 0 || arrivals.length > 0) cheerRef.current?.(2600);
      onNewsRef.current?.(lines.join(" "));
    }, 450);
    celebrations.current.add(timer);
  }, [plan, storageKey, addEffect]);

  // ─── 허브가 콩이를 부르는 손잡이 ───
  useImperativeHandle(
    apiRef,
    () => ({
      heroFree: () => {
        const s = sim.current;
        const b = s.beans.get(0);
        const plan = planRef.current;
        if (!s.running || !b || plan.night || plan.sites.length > 0 || s.jobs.size > 0 || s.gathers.size > 0 || s.drag || modeRef.current !== "play") return false;
        if (b.hidden || b.job || b.task || b.act === "nap" || b.y > 0 || (b.mode !== "act" && b.mode !== "walk")) return false;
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
      viewCenter: () => {
        const view = viewRange();
        return (view.lo + view.hi) / 2;
      },
      focus: () => scrollRef.current?.focus({ preventScroll: true }),
      gather: (source) => {
        const s = sim.current;
        if (s.gathers.has(source) || !planRef.current.sources.some((x) => x.id === source)) return false;
        s.gathers.set(source, { source, bean: null, stage: "go", ok: false, until: 0, since: s.ticks });
        // 놀러 갔던 콩이는 돌아와서 일한다
        const hero = s.beans.get(0);
        if (hero?.mode === "away") {
          hero.mode = "act";
          hero.hidden = false;
          hero.act = "idle";
          hero.until = 0;
          const el = beanEls.current.get(0);
          if (el) {
            delete el.dataset.duck;
            paintBean(el, hero);
          }
        }
        return true;
      },
      confirmGather: (source) => {
        const s = sim.current;
        const g = s.gathers.get(source);
        if (g) g.ok = true;
        // 움직이지 않는 마을, 또는 이미 일을 내려놓은 곳: 곧바로 마친 것으로 친다(허브가 그루터기로 다시 그린다)
        if (!g || !s.running) {
          s.gathers.delete(source);
          const src = planRef.current.sources.find((x) => x.id === source);
          const prop = planRef.current.props.find((p) => p.id === source);
          if (src && prop) addEffect(src.face, prop.y + TOWN_SPRITES[prop.sprite].h + 1, gatherText(src.res), true);
          window.setTimeout(() => onGatheredRef.current?.(source), 0);
        }
      },
      cancelGather: (source) => {
        const s = sim.current;
        const g = s.gathers.get(source);
        if (!g) return;
        s.gathers.delete(source);
        const b = g.bean !== null ? s.beans.get(g.bean) : undefined;
        if (!b || b.task !== source) return;
        b.task = null;
        b.goods = null;
        if (b.mode === "walk" || b.mode === "act") {
          b.mode = "act";
          b.act = "idle";
          b.poi = null;
          b.until = clock() + 1500;
        }
      },
    }),
    [say, viewRange, addEffect]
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
    if (modeRef.current !== "play") return;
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
    e.stopPropagation();
    if (modeRef.current !== "play") return;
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

  /** 키보드로 놓을 자리 옮기기(←→, Shift는 크게)·놓기(Enter), 옮기거나 허물 것 고르기(←→), 그만두기(Esc) */
  const regionKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const m = modeRef.current;
    if (e.target !== e.currentTarget) return;
    if (m === "play") {
      // 둘러보기: ←→로 숲의 나무·바위·덤불을 고르고 Enter로 모으러 보낸다
      if (stillRef.current) return;
      const side = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      const srcs = [...planRef.current.sources].sort((a, b) => a.face - b.face);
      if (side !== 0 && srcs.length > 0) {
        e.preventDefault();
        const cur = srcs.findIndex((x) => x.id === touch.keyed());
        let at: number;
        if (cur < 0) {
          const view = viewRange();
          const mid = (view.lo + view.hi) / 2;
          at = side > 0 ? srcs.findIndex((x) => x.face >= mid) : srcs.map((x) => x.face <= mid).lastIndexOf(true);
          if (at < 0) at = side > 0 ? srcs.length - 1 : 0;
        } else at = Math.max(0, Math.min(srcs.length - 1, cur + side));
        const pick = srcs[at];
        const box = scrollRef.current;
        const view = viewRange();
        if (box && box.scrollWidth > box.clientWidth && (pick.face < view.lo + 10 || pick.face > view.hi - 10)) {
          box.scrollTo({ left: Math.max(0, box.scrollWidth / 2 + pick.face * S - box.clientWidth / 2), behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
        touch.keyShow(pick.id);
      } else if ((e.key === "Enter" || e.key === " ") && touch.keyed()) {
        e.preventDefault();
        touch.keyTap(touch.keyed()!);
      } else if (e.key === "Escape" && touch.keyed()) {
        e.preventDefault();
        touch.keyShow(null);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      onCancelRef.current?.();
      return;
    }
    const side = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (m === "place") {
      const g = ghostRef.current;
      const def = g ? itemDef(g.kind) : undefined;
      if (!g || !def) return;
      const center = g.x + TOWN_SPRITES[def.sprite].w / 2;
      if (side !== 0) {
        e.preventDefault();
        followRef.current = true;
        onAimRef.current?.(center + side * (e.shiftKey ? 24 : 4), true);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSpotRef.current?.(center, true);
      }
      return;
    }
    if (side === 0) return;
    e.preventDefault();
    const owners = planRef.current.props.filter(isOwnerProp).sort((a, b) => a.x - b.x);
    if (owners.length === 0) return;
    const at = owners.findIndex((p) => p.item === selectedRef.current);
    const next = at < 0 ? (side > 0 ? 0 : owners.length - 1) : Math.max(0, Math.min(owners.length - 1, at + side));
    followRef.current = true;
    onPickRef.current?.(owners[next].item ?? null);
  };

  // ─── 마우스로 마을 끌어서 둘러보기(상자보다 넓을 때) ───
  const panStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (modeRef.current === "play" && (e.target as HTMLElement).closest(".town-bean")) return;
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    pan.current = { x: e.clientX, left: box.scrollLeft, pointer: e.pointerId };
    box.setPointerCapture?.(e.pointerId);
  };
  const panMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    const box = scrollRef.current;
    if (!p || !box || p.pointer !== e.pointerId) return;
    // 조금이라도 끌어야 둘러보기다(콕 누르면 놓기·고르기·눌러 보기)
    if (Math.abs(e.clientX - p.x) > 6) box.dataset.panning = "true";
    if (box.dataset.panning) box.scrollLeft = p.left - (e.clientX - p.x);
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

  const rocketProp = plan.rocket ? plan.props.find((p) => p.id === plan.rocket) : undefined;
  const seasonFrame = Math.max(0, SEASONS.indexOf(plan.season));
  const ghostDef = mode === "place" && ghost ? itemDef(ghost.kind) : undefined;
  const marks = (p: TownProp) => ({
    "data-selected": p.item !== undefined && p.item === selected ? "true" : undefined,
    "data-moving": p.item !== undefined && p.item === moving ? "true" : undefined,
  });

  return (
    <div className="town" data-still={still ? "true" : undefined} data-mode={mode} style={{ height: plan.height * S }}>
      <div
        ref={scrollRef}
        className="town-scroll"
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={regionKey}
        onBlur={(e) => {
          if (e.target === e.currentTarget && touch.keyed()) touch.keyShow(null);
        }}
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
              // 공사 중: 흐린 설계도 위로 아래에서부터 올라가고, 높은 건물에는 비계를 세운다
              const sp = TOWN_SPRITES[p.sprite];
              return (
                <span key={p.id} aria-hidden="true">
                  <span className="town-s town-ghost" data-prop={p.id} {...marks(p)} style={propStyle(p, 0)} />
                  <span
                    ref={registerProp(`site-${p.id}`)}
                    className="town-s town-rising"
                    data-prop={p.id}
                    {...marks(p)}
                    style={{ ...propStyle(p, 0), clipPath: `inset(${(sp.h - p.site.rows) * S}px 0 0 0)` }}
                  />
                  {p.site.deck > 0 && <span className="town-s town-scaffold" data-prop={p.id} {...marks(p)} style={scaffoldStyle(p, p.site.deck)} />}
                </span>
              );
            }
            const animated = p.anim > 1;
            return (
              <span
                key={p.id}
                ref={animated ? registerAnim(p.id, TOWN_SPRITES[p.sprite], p.anim) : p.id === plan.rocket ? registerProp(p.id) : undefined}
                aria-hidden="true"
                className={p.sprite === "deco-balloon" ? "town-s town-balloon" : "town-s"}
                data-prop={p.id}
                data-town-fire={p.kind === "campfire" ? "" : undefined}
                {...marks(p)}
                style={propStyle(p)}
              />
            );
          })}

          {/* 밤: 창문 불빛, 가로등, 반짝이는 수정 */}
          {plan.night &&
            plan.props
              .filter((p) => p.lit !== null)
              .map((p) => (
                <span
                  key={`lit-${p.id}`}
                  ref={p.id === plan.rocket ? registerProp(`lit-${p.id}`) : undefined}
                  aria-hidden="true"
                  className="town-s town-lit"
                  data-prop={p.id}
                  data-lit=""
                  {...marks(p)}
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
              >
                {/* 숲에서 모은 재료를 머리 위로 들어 보인다 */}
                <span className="town-goods" aria-hidden="true" />
              </span>
            );
          })}

          {/* 들판의 동물(밤에는 토끼·나비가 숨고 반딧불이 뜬다) */}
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

          {/* 놓을 자리 고르기: 흐린 그림자와 바닥에 차지할 자리(초록은 놓을 수 있음, 빨강은 겹침) */}
          {ghostDef && ghost && (
            <span aria-hidden="true" className="town-place" data-ok={ghost.ok ? "true" : "false"}>
              {itemParts(ghostDef, ghost.x).map((part, i) => {
                const sp = TOWN_SPRITES[part.sprite];
                return <span key={i} className="town-s" style={spriteStyle(sp, part.x, part.y, sp.frames === 4 ? seasonFrame : 0)} />;
              })}
              <span
                className="town-footprint"
                style={{ left: `calc(50% + ${ghost.x * S}px)`, width: TOWN_SPRITES[ghostDef.sprite].w * S }}
              />
            </span>
          )}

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

/**
 * 말풍선을 말하는 주민 머리 위에 놓는다. 들판 끝의 주민이 말해도 잘리지 않게 보이는 마을 안쪽으로 비켜 서고,
 * 꼬리는 말하는 주민을 가리킨다. 말할 시간이 지났거나 주민이 안 보이면 숨긴다. view는 보이는 마을 범위(그림 픽셀)
 */
function placeBubble(s: Sim, el: HTMLSpanElement | null, now: number, view: { lo: number; hi: number }) {
  if (!el) return;
  const bub = s.bubble;
  const b = bub ? s.beans.get(bub.id) : undefined;
  if (!bub || !b || now > bub.until || b.hidden) {
    s.bubble = null;
    el.dataset.show = "false";
    return;
  }
  const half = el.offsetWidth / S / 2;
  let x = b.x;
  if (b.x >= view.lo && b.x <= view.hi && view.hi - view.lo > 2 * half + 4) x = Math.max(view.lo + half + 2, Math.min(view.hi - half - 2, b.x));
  bub.x = x;
  const tail = Math.max(-(half - 5), Math.min(half - 5, b.x - x));
  el.dataset.show = "true";
  el.style.transform = `translate3d(calc(${x * S}px - 50%), ${-(b.y + 15) * S}px, 0)`;
  el.style.setProperty("--tail", `${Math.round(tail * S)}px`);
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
  if (b.goods) el.dataset.goods = b.goods;
  else delete el.dataset.goods;
}
