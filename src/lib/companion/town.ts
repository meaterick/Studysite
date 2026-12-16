import type { FieldSlug } from "@/content/catalog";
import { josa } from "./rules";
import type { DecorationId, ThemeId } from "./shop";
import { SEASONS, isNightAt, seasonForTheme, type Season } from "./world";

// 콩 마을: 공부할수록 콩 주민들이 지어 가는 작은 도트 마을. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다.
//
// - 자동 채점 문제를 처음 맞히면 건설 자재(XP)가 마을에 도착한다. 주민들이 자재를 날라 공사 중인 건물을 짓는다.
// - 건물은 BUILD_ORDER 순서대로 하나씩 지어진다. 짓는 건물은 아래에서부터 한 줄씩 올라가고(비계·자재 더미),
//   다 지으면 집에는 새 주민이 이사 오고 곧바로 다음 공사가 시작된다. 몇몇 건물이 완공되면 마을 단계가 커진다.
// - 분야 건물(파이썬 학당 …)은 그 분야를 처음 공부한 순간 공사가 시작되어 FIELD_BUILDING_XP를 모으면 완공된다.
// - 배경은 없다. 건물·나무·주민이 모두 정보 상자의 윗변(바닥선)을 딛고 선다.
// - 계절은 한국 시간의 진짜 계절을 따른다(벚꽃 동산은 늘 봄, 눈꽃 동산은 늘 겨울). 밤에는 주민이 집에 들어간다.
// - 나쁜 일은 일어나지 않는다. XP는 줄지 않으므로 한 번 지은 건물은 사라지지 않는다(무처벌 원칙).
//
// 좌표는 "그림 픽셀"이고 1그림 픽셀은 화면 2px(TOWN_SCALE)이다. x는 마을 가운데(모닥불)가 0, 왼쪽이 음수다.
// y는 그림 아래쪽이 바닥선에서 얼마나 위에 있는지다(서 있으면 0).

export const TOWN_SCALE = 2;
export const MAX_VILLAGERS = 24;
/** 한 분야를 이만큼 공부하면 그 분야 건물이 완공된다. */
export const FIELD_BUILDING_XP = 60;
/** 이만큼 높은 건물은 비계를 세우고 짓는다(그림 픽셀) */
const SCAFFOLD_MIN_H = 16;
/** 마을 양 끝 숲의 너비 */
const FOREST_BAND = 36;
/** 마을 위 여유(떨어지는 자재 꾸러미·열기구·비계 위 주민 자리) */
const HEADROOM = 18;

// ─── 그림 ────────────────────────────────────────────────────────

export interface TownSprite {
  url: string;
  /** 한 칸의 크기(그림 픽셀) */
  w: number;
  h: number;
  /** 가로로 이어 붙인 칸 수 */
  frames: number;
}

const ts = (name: string, w: number, h: number, frames = 3): TownSprite => ({ url: `/sprites/town/${name}.png`, w, h, frames });

/**
 * scripts/sprites/generate-town.py가 만드는 그림. 크기는 tests/companion에서 PNG 머리글로 확인한다.
 * 건물·소품은 세 칸: 0 기본, 1 눈 덮임(겨울), 2 창문 불빛(밤에 겹쳐 그림).
 * 나무·덤불은 네 칸: 봄·여름·가을·겨울.
 */
export const TOWN_SPRITES = {
  villagers: ts("villagers", 9, 12, 12),
  campfire: ts("campfire", 14, 14),
  tent: ts("tent", 18, 13),
  log: ts("log", 12, 5),
  signpost: ts("signpost", 9, 12),
  "hut-a": ts("hut-a", 20, 18),
  "hut-b": ts("hut-b", 20, 18),
  well: ts("well", 12, 15),
  beanfield: ts("beanfield", 22, 7),
  woodpile: ts("woodpile", 15, 9),
  "cottage-a": ts("cottage-a", 22, 24),
  "cottage-b": ts("cottage-b", 22, 24),
  bakery: ts("bakery", 24, 24),
  noticeboard: ts("noticeboard", 10, 13),
  "stall-a": ts("stall-a", 18, 15),
  "stall-b": ts("stall-b", 18, 15),
  "house-a": ts("house-a", 24, 30),
  "house-b": ts("house-b", 24, 30),
  inn: ts("inn", 30, 28),
  bridge: ts("bridge", 40, 18),
  wall: ts("wall", 24, 18),
  gate: ts("gate", 26, 36),
  castle: ts("castle", 60, 60),
  school: ts("school", 26, 32),
  clocktower: ts("clocktower", 16, 40),
  forge: ts("forge", 28, 22),
  archive: ts("archive", 30, 28),
  greenhouse: ts("greenhouse", 30, 20),
  pagoda: ts("pagoda", 22, 40),
  postoffice: ts("postoffice", 26, 26),
  windmill: ts("windmill", 22, 34),
  workshop: ts("workshop", 26, 26),
  "windmill-blades": ts("windmill-blades", 30, 30, 2),
  "deco-flowers": ts("deco-flowers", 14, 6),
  "deco-mushroom": ts("deco-mushroom", 14, 13),
  "deco-fence": ts("deco-fence", 16, 7),
  "deco-bench": ts("deco-bench", 12, 7),
  "deco-lamp": ts("deco-lamp", 5, 17),
  "deco-pond": ts("deco-pond", 28, 8),
  "deco-telescope": ts("deco-telescope", 12, 13),
  "deco-swing": ts("deco-swing", 16, 18, 2),
  "deco-balloon": ts("deco-balloon", 16, 24, 1),
  "tree-round": ts("tree-round", 16, 22, 4),
  "tree-pine": ts("tree-pine", 13, 24, 4),
  bush: ts("bush", 11, 7, 4),
  /** 공사장 비계 무늬(가로·세로로 이어 붙인다) */
  scaffold: ts("scaffold", 8, 8, 1),
  /** 공사장 옆 벽돌·판자 더미 */
  "site-pile": ts("site-pile", 14, 7, 1),
  /** 하늘에서 내려오는 건설 자재(보상 종류 순서: 벽돌·나무 판자·돌 블록·유리창·자재 수레·황금 망치) */
  crates: ts("crates", 7, 7, 6),
  parachute: ts("parachute", 11, 8, 1),
  sparkle: ts("sparkle", 5, 5, 2),
} as const satisfies Record<string, TownSprite>;

export type TownSpriteId = keyof typeof TOWN_SPRITES;

/** 주민 그림 시트: 가로는 동작 칸, 세로는 콩 다섯 종류(완두·노란콩·팥·서리태·호랑이콩)와 심부름꾼(빨간 모자) */
export const VILLAGER_FRAMES = [
  "idle",
  "blink",
  "walk-a",
  "walk-b",
  "carry-a",
  "carry-b",
  "work-a",
  "work-b",
  "held",
  "sit",
  "cheer",
  "sleep",
] as const;
export type VillagerFrame = (typeof VILLAGER_FRAMES)[number];
export const BEAN_KINDS = 5;
/** 허브를 돌아다니는 심부름꾼 콩(빨간 모자)의 줄 */
export const COURIER_ROW = 5;
/** 주민 그림 시트의 줄 수 */
export const VILLAGER_ROWS = 6;

/** 밤에 창문 불빛 칸이 있는 그림 */
const LIT = new Set<TownSpriteId>([
  "hut-a",
  "hut-b",
  "cottage-a",
  "cottage-b",
  "bakery",
  "house-a",
  "house-b",
  "inn",
  "castle",
  "school",
  "forge",
  "archive",
  "greenhouse",
  "pagoda",
  "postoffice",
  "windmill",
  "workshop",
  "deco-lamp",
]);

/** 문(가운데 x)과 굴뚝(가운데 x, 맨 위 y). 그림 왼쪽 위 기준이며 generate-town.py --meta 값이다. */
const DOORS: Partial<Record<TownSpriteId, number>> = {
  tent: 9.5,
  "hut-a": 10,
  "hut-b": 7,
  "cottage-a": 11,
  "cottage-b": 6,
  bakery: 17.5,
  "house-a": 16.5,
  "house-b": 16.5,
  inn: 15,
  school: 13,
  clocktower: 8,
  forge: 8,
  archive: 15,
  greenhouse: 15,
  pagoda: 11,
  postoffice: 12.5,
  windmill: 11,
  workshop: 13,
  castle: 30,
  gate: 13,
};

const CHIMNEYS: Partial<Record<TownSpriteId, [number, number]>> = {
  "cottage-a": [16.5, 3],
  "cottage-b": [5.5, 4],
  bakery: [18.5, 2],
  "house-a": [17.5, 1],
  "house-b": [17.5, 1],
  inn: [6.5, 2],
  forge: [17, 0],
};

/** 풍차 날개를 몸통 왼쪽 위에서 얼마나 옮겨 그리는지(날개 가운데가 몸통의 축을 덮도록, 정수 칸) */
export const WINDMILL_BLADES_OFFSET = { x: -4, y: -5 } as const;

// ─── 마을 단계 ────────────────────────────────────────────────────

export interface TownTier {
  tier: number;
  name: string;
  blurb: string;
}

export const TOWN_TIERS: TownTier[] = [
  { tier: 1, name: "모닥불 야영지", blurb: "모닥불 곁 천막 하나에서 주민 둘이 첫 공사를 시작해요." },
  { tier: 2, name: "새싹 마을", blurb: "첫 오두막이 섰어요. 우물을 파고 콩밭을 일궈요." },
  { tier: 3, name: "오순도순 마을", blurb: "빵집과 가판대가 들어서며 북적이기 시작해요." },
  { tier: 4, name: "배움 읍내", blurb: "이층집이 늘어선 읍내가 되었어요." },
  { tier: 5, name: "반짝 도시", blurb: "여관과 돌다리가 생긴 반짝이는 도시예요." },
  { tier: 6, name: "별빛 성채 도시", blurb: "성벽과 별빛 성이 마을을 포근히 지켜 줘요." },
];

// ─── 건설 순서 ────────────────────────────────────────────────────

export type PoiKind =
  | "fire"
  | "log"
  | "chop"
  | "farm"
  | "well"
  | "shop"
  | "bakery"
  | "study"
  | "board"
  | "bench"
  | "fish"
  | "stargaze"
  | "inn"
  | "build"
  | "scaffold";

/** 어디에 짓는지: 광장 양옆 줄(번갈아 바깥으로), 광장, 광장 뒤 성, 마을 양 끝 성문과 성벽 */
export type ProjectPlace = "row" | "square" | "castle" | "walls";

export interface BuildProject {
  /** 바뀌지 않는 이름(지은 건물을 알아보는 데 쓴다) */
  key: string;
  name: string;
  sprite: TownSpriteId;
  /** 이 건물이 완공되는 누적 XP(앞 건물이 완공된 뒤부터 이 값까지 짓는다) */
  at: number;
  /** 완공되면 이사 오는 주민 수 */
  residents: number;
  place: ProjectPlace;
  poi?: PoiKind;
  /** 완공되면 마을이 이 단계로 커진다 */
  tier?: number;
}

/**
 * 마을을 짓는 순서. 첫 정답에 장작더미가 완공되고, 처음에는 문제 몇 개마다, 나중에는 공부 한두 번마다 한 채씩 선다.
 * 커리큘럼 전체(약 2.8만 XP)를 마칠 즈음 마지막 집이 완공된다. 완공 XP는 예전 레벨 문턱보다 늦지 않다
 * (그래서 예전에 지어졌던 건물이 사라지지 않는다. tests/companion에서 확인).
 */
export const BUILD_ORDER: BuildProject[] = [
  { key: "woodpile", sprite: "woodpile", name: "장작더미", at: 10, residents: 0, place: "row", poi: "chop" },
  { key: "hut-1", sprite: "hut-a", name: "초가 오두막", at: 40, residents: 1, place: "row", tier: 2 },
  { key: "well", sprite: "well", name: "우물", at: 90, residents: 0, place: "row", poi: "well" },
  { key: "beanfield", sprite: "beanfield", name: "콩밭", at: 160, residents: 0, place: "row", poi: "farm" },
  { key: "hut-2", sprite: "hut-b", name: "초가 오두막", at: 250, residents: 1, place: "row" },
  { key: "board", sprite: "noticeboard", name: "마을 게시판", at: 300, residents: 0, place: "square", poi: "board" },
  { key: "cottage-1", sprite: "cottage-a", name: "분홍 지붕 집", at: 360, residents: 2, place: "row", tier: 3 },
  { key: "bakery", sprite: "bakery", name: "콩빵집", at: 490, residents: 0, place: "row", poi: "bakery" },
  { key: "stall-1", sprite: "stall-a", name: "과일 가판대", at: 640, residents: 0, place: "row", poi: "shop" },
  { key: "cottage-2", sprite: "cottage-b", name: "하늘 지붕 집", at: 820, residents: 2, place: "row" },
  { key: "house-1", sprite: "house-a", name: "이층집", at: 1000, residents: 2, place: "row", tier: 4 },
  { key: "stall-2", sprite: "stall-b", name: "채소 가판대", at: 1250, residents: 0, place: "row", poi: "shop" },
  { key: "house-2", sprite: "house-b", name: "다락방 이층집", at: 1550, residents: 2, place: "row" },
  { key: "cottage-3", sprite: "cottage-a", name: "분홍 지붕 집", at: 1900, residents: 2, place: "row" },
  { key: "inn", sprite: "inn", name: "달빛 여관", at: 2300, residents: 2, place: "row", poi: "inn", tier: 5 },
  { key: "bridge", sprite: "bridge", name: "시냇물 돌다리", at: 2750, residents: 0, place: "row" },
  { key: "house-3", sprite: "house-b", name: "다락방 이층집", at: 3250, residents: 2, place: "row" },
  { key: "hut-3", sprite: "hut-a", name: "초가 오두막", at: 3800, residents: 1, place: "row" },
  { key: "house-4", sprite: "house-a", name: "이층집", at: 4400, residents: 2, place: "row" },
  { key: "cottage-4", sprite: "cottage-b", name: "하늘 지붕 집", at: 5050, residents: 2, place: "row" },
  { key: "walls", sprite: "gate", name: "성벽과 성문", at: 5800, residents: 0, place: "walls" },
  { key: "castle", sprite: "castle", name: "별빛 성", at: 7000, residents: 2, place: "castle", tier: 6 },
  // 성채 도시가 된 뒤에도 마을은 계속 커진다
  { key: "house-5", sprite: "house-b", name: "다락방 이층집", at: 8400, residents: 2, place: "row" },
  { key: "cottage-5", sprite: "cottage-a", name: "분홍 지붕 집", at: 9900, residents: 2, place: "row" },
  { key: "house-6", sprite: "house-a", name: "이층집", at: 11500, residents: 2, place: "row" },
  { key: "hut-4", sprite: "hut-b", name: "초가 오두막", at: 13200, residents: 1, place: "row" },
  { key: "cottage-6", sprite: "cottage-b", name: "하늘 지붕 집", at: 15000, residents: 2, place: "row" },
  { key: "house-7", sprite: "house-b", name: "다락방 이층집", at: 17000, residents: 2, place: "row" },
  { key: "house-8", sprite: "house-a", name: "이층집", at: 19200, residents: 2, place: "row" },
  { key: "cottage-7", sprite: "cottage-a", name: "분홍 지붕 집", at: 21600, residents: 2, place: "row" },
  { key: "house-9", sprite: "house-b", name: "다락방 이층집", at: 24200, residents: 2, place: "row" },
  { key: "house-10", sprite: "house-a", name: "이층집", at: 27000, residents: 2, place: "row" },
];

/** 분야 건물: 그 분야를 처음 공부하면 공사가 시작되고 FIELD_BUILDING_XP에서 완공된다. 순서는 분야 목록과 같다. */
export const FIELD_BUILDINGS: Record<FieldSlug, { name: string; sprite: TownSpriteId }> = {
  python: { name: "파이썬 학당", sprite: "school" },
  math: { name: "수학 시계탑", sprite: "clocktower" },
  devtools: { name: "도구 대장간", sprite: "forge" },
  data: { name: "데이터 기록관", sprite: "archive" },
  ml: { name: "머신러닝 온실", sprite: "greenhouse" },
  dl: { name: "딥러닝 층층탑", sprite: "pagoda" },
  llm: { name: "말씨 우체국", sprite: "postoffice" },
  electromagnetism: { name: "번개 풍차", sprite: "windmill" },
  embedded: { name: "톱니 공방", sprite: "workshop" },
};

export const FIELD_ORDER = Object.keys(FIELD_BUILDINGS) as FieldSlug[];

const safeXp = (xp: unknown) => Math.max(0, Math.floor(typeof xp === "number" && Number.isFinite(xp) ? xp : 0));
const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

/** 이 분야 XP로 분야 건물이 완공되었나 */
export function fieldBuilt(xp: number | undefined): boolean {
  return safeXp(xp) >= FIELD_BUILDING_XP;
}

/** 지금 마을이 어디까지 지어졌나 */
export interface TownProgress {
  xp: number;
  /** 완공한 건물 수(BUILD_ORDER 앞에서부터) */
  built: number;
  /** 지금 짓는 건물(다 지었으면 null) */
  current: BuildProject | null;
  /** 지금 공사가 시작된 누적 XP */
  startXp: number;
  /** 지금 공사를 채운 비율(0~99, 다 지었으면 100) */
  pct: number;
  /** 지금 공사 완공까지 남은 XP */
  xpLeft: number;
  tier: TownTier;
  nextTier: TownTier | null;
}

export function townProgress(rawXp: number): TownProgress {
  const xp = safeXp(rawXp);
  let built = 0;
  while (built < BUILD_ORDER.length && BUILD_ORDER[built].at <= xp) built++;
  const current = BUILD_ORDER[built] ?? null;
  const startXp = built > 0 ? BUILD_ORDER[built - 1].at : 0;
  const pct = current ? Math.min(99, Math.floor(((xp - startXp) / (current.at - startXp)) * 100)) : 100;
  let tierNo = 1;
  for (let i = 0; i < built; i++) tierNo = Math.max(tierNo, BUILD_ORDER[i].tier ?? 1);
  return {
    xp,
    built,
    current,
    startXp,
    pct,
    xpLeft: current ? current.at - xp : 0,
    tier: TOWN_TIERS[tierNo - 1],
    nextTier: TOWN_TIERS[tierNo] ?? null,
  };
}

/** XP가 늘었을 때 마을에 생긴 일(완공한 건물·커진 단계). 문제 보상과 간식 돌리기가 함께 쓴다. */
export interface TownChange {
  previousXp: number;
  totalXp: number;
  gainedXp: number;
  /** 이번에 완공된 건물 이름(지은 순서대로) */
  completed: string[];
  /** 이번에 커진 마을 단계(없으면 null) */
  tierUp: TownTier | null;
  progress: TownProgress;
}

export function townChange(previousXp: number, totalXp: number): TownChange {
  const before = townProgress(previousXp);
  const after = townProgress(Math.max(before.xp, safeXp(totalXp)));
  return {
    previousXp: before.xp,
    totalXp: after.xp,
    gainedXp: after.xp - before.xp,
    completed: BUILD_ORDER.slice(before.built, after.built).map((p) => p.name),
    tierUp: after.tier.tier > before.tier.tier ? after.tier : null,
    progress: after,
  };
}

/** 정보 상자·레슨 위젯에 쓰는 지금 공사 이름 */
export function buildLabel(p: TownProgress): string {
  return p.current ? `${p.current.name} 짓는 중` : "마을을 다 지었어요!";
}

// ─── 마을 설계 ────────────────────────────────────────────────────

/** 마을에 놓이는 그림 하나 */
export interface TownProp {
  /** XP가 늘어도 바뀌지 않는 이름(새로 생긴 건물을 알아보는 데 쓴다) */
  id: string;
  sprite: TownSpriteId;
  /** 왼쪽 끝 x(그림 픽셀, 마을 가운데가 0) */
  x: number;
  /** 바닥선에서 그림 아래쪽까지(서 있으면 0) */
  y: number;
  /** 겹치는 순서(클수록 앞). 주민은 VILLAGER_Z에 선다 */
  z: number;
  /** 그릴 칸 */
  frame: number;
  /** 밤에 겹쳐 그릴 불빛 칸이 있다 */
  lit: boolean;
  /** 움직이는 칸 수(1이면 멈춘 그림) */
  anim: number;
  /** 굴뚝 연기가 오르는 곳(마을 x, y) */
  smoke?: { x: number; y: number };
  /** 건물 이름(완공 축하에 쓴다) */
  name?: string;
  /** 다 지은 건물(건물 수에 넣는다) */
  building?: boolean;
  /**
   * 공사 중: 진행(0~1), 아래에서부터 올린 줄 수, 비계 발판 높이(0이면 비계 없음).
   * 낮은 건물(SCAFFOLD_MIN_H 미만)은 비계 없이 바닥에서만 짓는다.
   */
  site?: { pct: number; rows: number; deck: number };
}

/** 주민이 서는 깊이: 건물(60)보다 앞, 울타리·꽃밭·덤불(90~)보다 뒤 */
export const VILLAGER_Z = 80;

/** 주민이 들르는 곳 */
export interface TownPoi {
  /** 마을이 커져도 바뀌지 않는 이름 */
  key: string;
  kind: PoiKind;
  /** 서는 자리(마을 x) */
  x: number;
  /** 앉거나 올라서는 높이(통나무·벤치·비계). 비우면 바닥 */
  y?: number;
  /** 바라보는 곳(마을 x) */
  face?: number;
  /** 문으로 들어가 잠시 안 보인다 */
  enter: boolean;
  act: "idle" | "work" | "sit";
  /** 낮에만·밤에만 */
  when?: "day" | "night";
  field?: FieldSlug;
  label: string;
}

/** 공사장 하나 */
export interface TownSite {
  /** 짓는 그림(TownProp id) */
  id: string;
  name: string;
  /** 보이는 진행(0~1) */
  pct: number;
  /** 공사장 가운데(마을 x) */
  x: number;
  /** 일하는 자리(TownPoi key) */
  spots: string[];
  /** 분야 건물이면 그 분야 */
  field?: FieldSlug;
  /** 마을 건설 순서의 공사(분야 건물이 아니다) */
  main: boolean;
}

export interface TownVillager {
  id: number;
  name: string;
  /** 콩 종류(그림 시트의 줄) */
  bean: number;
  /** 처음 자리 */
  x: number;
  /** 밤에 돌아가는 집 문(마을 x) */
  homeX: number;
  /** 가장 좋아하는 일(TownPoi key) */
  job: string;
  /** 밤에도 모닥불 곁에 남는다 */
  nightOwl: boolean;
}

export interface TownFieldStatus {
  field: FieldSlug;
  name: string;
  sprite: TownSpriteId;
  xp: number;
  built: boolean;
  /** 공사 중이다(공부를 시작했지만 아직 완공 전) */
  building: boolean;
  /** 완공했으면 문 자리(마을 x) */
  door: number | null;
}

export interface TownPlan {
  progress: TownProgress;
  tier: TownTier;
  nextTier: TownTier | null;
  /** 마을 전체 너비(그림 픽셀, 짝수) */
  width: number;
  /** 가장 높은 그림 위로 여유를 둔 마을 높이(그림 픽셀) */
  height: number;
  season: Season;
  night: boolean;
  props: TownProp[];
  campfireX: number;
  villagers: TownVillager[];
  pois: TownPoi[];
  sites: TownSite[];
  fields: TownFieldStatus[];
  population: number;
  buildings: number;
  balloon: boolean;
}

/**
 * 마을을 그리는 데 필요한 것. 하늘에서 내려오는 자재가 아직 공사장에 닿지 않았으면
 * 허브는 그만큼 뺀 XP로 마을을 그리고, 자재가 닿을 때마다 다시 그린다(그래서 건물이 눈앞에서 올라간다).
 */
export interface TownInput {
  /** 지금까지 모은 XP(건설 자재) */
  xp: number;
  /** 분야별로 모은 XP */
  affinity: Partial<Record<string, number>>;
  /** 상점에서 사서 놓은 꾸미기 소품 */
  placed: Partial<Record<DecorationId, boolean>>;
  theme: ThemeId;
  now: number;
  /** 사용자마다 조금씩 다른 마을(주민 이름·색·간격)을 만드는 수 */
  seed: number;
}

/** 같은 입력에 늘 같은 [0, 1) 값 */
export function townHash(a: number, b: number, c = 0): number {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** 문자열(사용자 id 등)을 마을 seed로 */
export function townSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

const BEAN_NAMES: string[][] = [
  ["완두", "녹두", "풋콩", "콩콩", "새싹", "강두"],
  ["메주", "두부", "콩순", "노랑", "콩떡", "인절미"],
  ["팥돌", "팥순", "단팥", "팥떡", "팥죽", "홍두"],
  ["서리태", "쥐눈이", "까망", "검정", "흑임자", "까미"],
  ["강낭", "얼룩이", "호랑", "분홍", "몽글", "꽃콩"],
];

const SQUARE_HALF = 74;
/** 집·가게가 아닌 것(건물 수에 넣지 않는다) */
const NOT_BUILDINGS = new Set(["woodpile", "beanfield", "bridge", "telescope", "pond"]);

export function planTown(input: TownInput): TownPlan {
  const progress = townProgress(input.xp);
  const seed = Math.abs(Math.floor(input.seed)) || 1;
  const season = seasonForTheme(input.theme, input.now);
  const night = isNightAt(input.now);
  const seasonFrame = SEASONS.indexOf(season);
  const snowy = season === "winter";
  const placed = (id: DecorationId) => input.placed[id] === true;
  const current = progress.current;
  const done = (p: BuildProject) => p.at <= progress.xp;
  const shows = (p: BuildProject) => done(p) || p === current;
  /** 지금 공사의 진행 */
  const mainPct = current ? clamp01((progress.xp - progress.startXp) / (current.at - progress.startXp)) : 1;
  const fieldXp = (f: FieldSlug) => safeXp(input.affinity[f]);
  const fieldPct = (f: FieldSlug) => clamp01(fieldXp(f) / FIELD_BUILDING_XP);

  const props: TownProp[] = [];
  const pois: TownPoi[] = [];
  const sites: TownSite[] = [];
  const homes: { x: number; residents: number }[] = [];

  const put = (
    id: string,
    sprite: TownSpriteId,
    x: number,
    opts: Partial<Pick<TownProp, "y" | "z" | "frame" | "name" | "building" | "anim">> & { site?: number } = {}
  ): TownProp => {
    const sp = TOWN_SPRITES[sprite];
    const finished = opts.site === undefined || opts.site >= 1;
    const y = opts.y ?? 0;
    const prop: TownProp = {
      id,
      sprite,
      x: Math.round(x),
      y,
      z: opts.z ?? 60,
      frame: finished ? (opts.frame ?? (sp.frames === 3 && snowy ? 1 : 0)) : 0,
      lit: finished && LIT.has(sprite),
      anim: opts.anim ?? 1,
      name: opts.name,
      building: finished ? opts.building : false,
    };
    if (!finished) {
      const pct = opts.site!;
      const rows = pct > 0 ? Math.max(1, Math.floor(pct * sp.h)) : 0;
      prop.site = { pct, rows, deck: sp.h >= SCAFFOLD_MIN_H ? Math.min(sp.h - 2, rows) : 0 };
    }
    const chimney = CHIMNEYS[sprite];
    if (chimney && finished) prop.smoke = { x: prop.x + chimney[0], y: y + sp.h - chimney[1] };
    props.push(prop);
    return prop;
  };
  const doorOf = (p: TownProp) => p.x + (DOORS[p.sprite] ?? TOWN_SPRITES[p.sprite].w / 2);
  const centerOf = (p: TownProp) => p.x + TOWN_SPRITES[p.sprite].w / 2;

  /** 공사장: 양옆 바닥에서 망치질하는 자리, 비계가 있으면 지금 올린 줄 위에 올라서는 자리, 바깥쪽에 자재 더미 */
  const addSite = (p: TownProp, name: string, opts: { main: boolean; field?: FieldSlug; pile: -1 | 1 }) => {
    const sp = TOWN_SPRITES[p.sprite];
    const site = p.site!;
    const mid = centerOf(p);
    const spots: string[] = [];
    const spot = (suffix: string, x: number, kind: PoiKind, y?: number) => {
      const key = `site:${p.id}:${suffix}`;
      pois.push({ key, kind, x: Math.round(x), y, face: mid, enter: false, act: "work", label: name });
      spots.push(key);
    };
    if (site.deck > 0) spot("top", mid, "scaffold", site.deck);
    spot("l", p.x - 2, "build");
    spot("r", p.x + sp.w + 2, "build");
    const pileW = TOWN_SPRITES["site-pile"].w;
    put(`${p.id}-pile`, "site-pile", opts.pile < 0 ? p.x - pileW + 3 : p.x + sp.w - 3, { z: 74 });
    sites.push({ id: p.id, name, pct: site.pct, x: mid, spots, field: opts.field, main: opts.main });
  };

  // 광장: 모닥불, 통나무 의자, 천막(처음 두 주민의 집), 표지판
  const campfire = put("campfire", "campfire", -7, { z: 72, anim: 3, frame: 0 });
  put("log", "log", -26, { z: 70 });
  pois.push({ key: "fire-l", kind: "fire", x: -11, face: 0, enter: false, act: "idle", label: "모닥불" });
  pois.push({ key: "fire-r", kind: "fire", x: 11, face: 0, enter: false, act: "idle", label: "모닥불" });
  pois.push({ key: "log-1", kind: "log", x: -23, y: 3, face: 0, enter: false, act: "sit", label: "통나무 의자" });
  pois.push({ key: "log-2", kind: "log", x: -17, y: 3, face: 0, enter: false, act: "sit", label: "통나무 의자" });
  const tent = put("tent", "tent", -45, { z: 58, name: "천막", building: true });
  homes.push({ x: doorOf(tent), residents: 2 });
  put("signpost", "signpost", 17, { z: 64 });

  // 광장의 공사: 마을 게시판
  for (const p of BUILD_ORDER.filter((b) => b.place === "square" && shows(b))) {
    const prop = put(p.key, p.sprite, 28, { z: 58, name: p.name, building: true, site: done(p) ? undefined : mainPct });
    if (prop.site) addSite(prop, p.name, { main: true, pile: 1 });
    else if (p.poi === "board") pois.push({ key: "board", kind: "board", x: centerOf(prop), enter: false, act: "idle", label: p.name });
  }

  // 광장 꾸미기 소품
  if (placed("lamp")) {
    put("lamp-l", "deco-lamp", -70, { z: 64, name: "가로등" });
    put("lamp-r", "deco-lamp", 66, { z: 64, name: "가로등" });
  }
  if (placed("swing")) put("swing", "deco-swing", -64, { z: 64, anim: 2, frame: 0, name: "그네" });
  if (placed("bench")) {
    put("bench", "deco-bench", 44, { z: 88, name: "벤치" });
    pois.push({ key: "bench", kind: "bench", x: 50, y: 3, enter: false, act: "sit", label: "벤치" });
  }

  // 광장 양옆으로 늘어서는 건물: 건설 순서 앞쪽 다섯 채, 그다음 분야 건물, 그다음 나머지.
  // 공사 중인 건물도 제자리를 미리 차지한다(완공되어도 옆 건물이 움직이지 않는다).
  type RowEntry = {
    id: string;
    sprite: TownSpriteId;
    name: string;
    residents: number;
    poi?: PoiKind;
    field?: FieldSlug;
    /** 공사 중이면 보이는 진행(0~1) */
    site?: number;
    /** 줄에 서는 건설 순서 건물 가운데 몇 번째인지(쪽을 정한다) */
    order?: number;
  };
  const rowProjects = BUILD_ORDER.filter((p) => p.place === "row");
  const rowShown = rowProjects.filter(shows);
  const entry = (p: BuildProject): RowEntry => ({
    id: p.key,
    sprite: p.sprite,
    name: p.name,
    residents: p.residents,
    poi: p.poi,
    site: done(p) ? undefined : mainPct,
    order: rowProjects.indexOf(p),
  });
  const fieldsStarted = FIELD_ORDER.filter((f) => fieldXp(f) > 0);
  const row: RowEntry[] = [
    ...rowShown.slice(0, 5).map(entry),
    ...fieldsStarted.map((f) => ({
      id: `field-${f}`,
      sprite: FIELD_BUILDINGS[f].sprite,
      name: FIELD_BUILDINGS[f].name,
      residents: 0,
      field: f,
      site: fieldBuilt(fieldXp(f)) ? undefined : fieldPct(f),
    })),
    ...rowShown.slice(5).map(entry),
  ];
  if (placed("telescope")) row.push({ id: "telescope", sprite: "deco-telescope", name: "망원경", residents: 0, poi: "stargaze" });
  if (placed("pond")) row.push({ id: "pond", sprite: "deco-pond", name: "작은 연못", residents: 0, poi: "fish" });

  // 건물마다 서는 쪽(광장 왼쪽·오른쪽)과 옆 건물과의 간격이 정해져 있다. 그래서 새 건물이 생겨도 마을은 넓어지기만 한다.
  // 건설 순서 건물은 짓는 순서대로 왼쪽·오른쪽 번갈아, 분야 건물은 분야 순서대로 오른쪽·왼쪽 번갈아, 망원경은 왼쪽 끝, 연못은 오른쪽 끝.
  const sideOf = (item: RowEntry): -1 | 1 => {
    if (item.id === "telescope") return -1;
    if (item.id === "pond") return 1;
    if (item.field) return FIELD_ORDER.indexOf(item.field) % 2 === 0 ? 1 : -1;
    return (item.order ?? 0) % 2 === 0 ? -1 : 1;
  };
  let left = -SQUARE_HALF;
  let right = SQUARE_HALF;
  const rowProps: TownProp[] = [];
  const fieldDoors = new Map<FieldSlug, number>();
  const fieldSites = new Set<FieldSlug>();
  for (const item of row) {
    const sp = TOWN_SPRITES[item.sprite];
    const gap = 3 + Math.floor(townHash(townSeed(item.id), seed, 11) * 4);
    const side = sideOf(item);
    const x = side < 0 ? left - gap - sp.w : right + gap;
    if (side < 0) left = x;
    else right = x + sp.w;
    const p = put(item.id, item.sprite, x, { name: item.name, building: !NOT_BUILDINGS.has(item.id), site: item.site });
    rowProps.push(p);
    if (p.site) {
      addSite(p, item.name, { main: !item.field, field: item.field, pile: side });
      if (item.field) fieldSites.add(item.field);
      continue;
    }
    if (item.residents > 0) homes.push({ x: doorOf(p), residents: item.residents });
    const c = centerOf(p);
    const key = (suffix: string) => `${item.id}:${suffix}`;
    switch (item.poi) {
      case "chop":
        pois.push({ key: key("chop"), kind: "chop", x: c + 1, enter: false, act: "work", label: item.name });
        break;
      case "well":
        pois.push({ key: key("well"), kind: "well", x: c + 8, enter: false, act: "work", label: item.name });
        break;
      case "farm":
        pois.push({ key: key("farm-l"), kind: "farm", x: c - 5, enter: false, act: "work", label: item.name });
        pois.push({ key: key("farm-r"), kind: "farm", x: c + 5, enter: false, act: "work", label: item.name });
        break;
      case "shop":
        pois.push({ key: key("shop"), kind: "shop", x: c, enter: false, act: "idle", label: item.name });
        break;
      case "bakery":
        pois.push({ key: key("bakery"), kind: "bakery", x: doorOf(p), enter: true, act: "idle", label: item.name });
        break;
      case "inn":
        pois.push({ key: key("inn"), kind: "inn", x: doorOf(p), enter: true, act: "idle", label: item.name });
        break;
      case "stargaze":
        pois.push({ key: key("stargaze"), kind: "stargaze", x: c + 7, enter: false, act: "idle", when: "night", label: item.name });
        break;
      case "fish":
        pois.push({ key: key("fish"), kind: "fish", x: p.x - 2, enter: false, act: "work", when: "day", label: item.name });
        break;
    }
    if (item.field) {
      fieldDoors.set(item.field, doorOf(p));
      if (item.sprite === "forge") pois.push({ key: key("forge"), kind: "study", x: p.x + 24, enter: false, act: "work", field: item.field, label: item.name });
      pois.push({ key: key("study"), kind: "study", x: doorOf(p), enter: true, act: "idle", field: item.field, label: item.name });
      if (item.sprite === "windmill") {
        put(`${item.id}-blades`, "windmill-blades", p.x + WINDMILL_BLADES_OFFSET.x, {
          y: TOWN_SPRITES.windmill.h - WINDMILL_BLADES_OFFSET.y - TOWN_SPRITES["windmill-blades"].h,
          z: 61,
          anim: 2,
          frame: 0,
        });
      }
    }
  }

  // 성채: 광장 뒤 별빛 성, 마을 양 끝 성문과 그 사이 성벽(성 자리는 비운다)
  const castleProject = BUILD_ORDER.find((p) => p.place === "castle");
  const castleShown = !!castleProject && shows(castleProject);
  if (castleProject && castleShown) {
    const castle = put("castle", castleProject.sprite, -30, {
      z: 2,
      name: castleProject.name,
      building: true,
      site: done(castleProject) ? undefined : mainPct,
    });
    if (castle.site) addSite(castle, castleProject.name, { main: true, pile: 1 });
    else homes.push({ x: doorOf(castle), residents: castleProject.residents });
  }
  const wallsProject = BUILD_ORDER.find((p) => p.place === "walls");
  if (wallsProject && shows(wallsProject)) {
    const site = done(wallsProject) ? undefined : mainPct;
    const gw = TOWN_SPRITES.gate.w;
    const gateL = put("gate-l", "gate", left - 4 - gw, { z: 62, name: "성문", building: true, site });
    const gateR = put("gate-r", "gate", right + 4, { z: 62, name: "성문", building: true, site });
    left -= 4 + gw;
    right += 4 + gw;
    for (let x = left + 8; x < right - 8; x += TOWN_SPRITES.wall.w) {
      if (x > -40 && x < 16) continue; // 성 자리는 비운다
      put(`wall-${x}`, "wall", x, { z: 3, site });
    }
    if (gateL.site) addSite(gateL, wallsProject.name, { main: true, pile: -1 });
    if (gateR.site) addSite(gateR, wallsProject.name, { main: true, pile: 1 });
  }

  // 마을 너비: 양 끝에 작은 숲을 남긴다
  const half = Math.ceil(Math.max(-left, right) + FOREST_BAND);
  const width = half * 2;

  // 건물 사이 뒤쪽 나무(건물마다 정해져 있다)
  const tree = (id: string, x: number, i: number, z: number) => {
    const pine = townHash(i, seed, 21) < 0.5;
    const sprite: TownSpriteId = pine ? "tree-pine" : "tree-round";
    put(id, sprite, x - TOWN_SPRITES[sprite].w / 2, { frame: seasonFrame, z });
  };
  for (const p of rowProps) {
    const h = townSeed(p.id);
    if (townHash(h, seed, 31) < 0.55) continue;
    const edgeX = p.x < 0 ? p.x - 1 : p.x + TOWN_SPRITES[p.sprite].w + 1;
    tree(`back-tree-${p.id}`, edgeX, h + 100, 10);
  }
  if (!castleShown) {
    tree("square-tree-l", -56, 7, 9);
    tree("square-tree-r", 36, 8, 9);
  }

  // 양 끝 숲(마을이 커질수록 물러난다)
  const forest = (dir: -1 | 1) => {
    let x = dir < 0 ? left - 3 : right + 3;
    let i = 0;
    // 나무(폭 16까지)와 덤불이 마을 끝을 넘지 않게
    while (dir < 0 ? x > -half + 9 : x < half - 9) {
      tree(`forest-${dir < 0 ? "l" : "r"}-${i}`, x, i * 2 + (dir < 0 ? 0 : 1) + 300, 50 - (i % 3));
      if (townHash(i, seed, 41 + dir) < 0.35) put(`bush-${dir < 0 ? "l" : "r"}-${i}`, "bush", x - 5 + dir * 3, { frame: seasonFrame, z: 95 });
      x += dir * (7 + Math.floor(townHash(i, seed, 42) * 6));
      i++;
    }
  };
  forest(-1);
  forest(1);

  // 꽃밭·울타리: 다 지은 집 앞에 / 버섯: 숲 어귀에
  const homeProps = rowProps
    .filter((p) => !p.site && /^(hut|cottage|house)-/.test(p.id))
    .sort((a, b) => Math.abs(centerOf(a)) - Math.abs(centerOf(b)));
  if (placed("flowers")) {
    const spots = homeProps.length > 0 ? homeProps.slice(0, 3).map((p) => centerOf(p) - 7) : [-60];
    spots.forEach((x, i) => put(`flowers-${i}`, "deco-flowers", x, { z: 92, name: "꽃밭" }));
  }
  if (placed("fence")) {
    const spots = homeProps.length > 0 ? homeProps.slice(0, 2).map((p) => centerOf(p) + (centerOf(p) < 0 ? -25 : 9)) : [-80];
    spots.forEach((x, i) => put(`fence-${i}`, "deco-fence", x, { z: 92, name: "나무 울타리" }));
  }
  if (placed("mushrooms")) {
    put("mushroom-l", "deco-mushroom", left - 20, { z: 96, name: "버섯 친구" });
    put("mushroom-r", "deco-mushroom", right + 6, { z: 96, name: "버섯 친구" });
  }

  // 주민: 다 지은 집마다 정해진 수만큼, 다 지은 분야 건물마다 공부하는 주민 한 명씩.
  // 앞쪽 주민부터 공사장 일자리(마을 공사 먼저)를 맡고, 나머지는 공부하거나 마을 일을 한다.
  const fieldsBuilt = FIELD_ORDER.filter((f) => fieldDoors.has(f));
  const residents = homes.reduce((n, h) => n + h.residents, 0);
  const population = Math.min(MAX_VILLAGERS, residents + fieldsBuilt.length);
  const homeSlots: number[] = [];
  homes.forEach((h) => {
    for (let k = 0; k < h.residents; k++) homeSlots.push(h.x);
  });
  sites.sort((a, b) => Number(b.main) - Number(a.main));
  const builderJobs = sites.flatMap((s) => s.spots);
  const workPois = pois.filter((p) => !["fire", "log", "bench", "stargaze", "inn", "build", "scaffold"].includes(p.kind) && p.when !== "night");
  const villagers: TownVillager[] = [];
  const usedNames = new Set<string>();
  for (let i = 0; i < population; i++) {
    const bean = (i + seed) % BEAN_KINDS;
    const pool = BEAN_NAMES[bean];
    let name = pool[(Math.floor(i / BEAN_KINDS) + seed) % pool.length];
    for (let k = 1; usedNames.has(name) && k < pool.length; k++) name = pool[(Math.floor(i / BEAN_KINDS) + seed + k) % pool.length];
    usedNames.add(name);
    const scholar = i >= homeSlots.length ? fieldsBuilt[i - homeSlots.length] : undefined;
    let job: string;
    if (i < builderJobs.length) job = builderJobs[i];
    else if (scholar) job = `field-${scholar}:study`;
    else if (workPois.length > 0) job = workPois[(i + seed) % workPois.length].key;
    else job = i % 2 === 0 ? "fire-l" : "log-1";
    const homeX = scholar ? (fieldDoors.get(scholar) ?? 0) : (homeSlots[i] ?? homeSlots[0] ?? 0);
    const at = pois.find((p) => p.key === job);
    const steady = at && (at.act === "sit" || at.kind === "build" || at.kind === "scaffold");
    const jitter = Math.round((townHash(i, seed, 51) - 0.5) * 16);
    villagers.push({
      id: i,
      name,
      bean,
      x: Math.round(at ? at.x + (steady ? 0 : jitter) : jitter),
      homeX,
      job,
      nightOwl: i < 2,
    });
  }

  const fields: TownFieldStatus[] = FIELD_ORDER.map((f) => ({
    field: f,
    name: FIELD_BUILDINGS[f].name,
    sprite: FIELD_BUILDINGS[f].sprite,
    xp: fieldXp(f),
    built: fieldDoors.has(f),
    building: fieldSites.has(f),
    door: fieldDoors.get(f) ?? null,
  }));

  props.sort((a, b) => a.z - b.z);
  const tallest = props.reduce((m, p) => Math.max(m, p.y + TOWN_SPRITES[p.sprite].h), 0);

  return {
    progress,
    tier: progress.tier,
    nextTier: progress.nextTier,
    width,
    height: tallest + HEADROOM,
    season,
    night,
    props,
    campfireX: campfire.x + TOWN_SPRITES.campfire.w / 2,
    villagers,
    pois,
    sites,
    fields,
    population,
    buildings: props.filter((p) => p.building).length,
    balloon: placed("balloon"),
  };
}

// ─── 주민의 말 ────────────────────────────────────────────────────

export interface TownTalkContext {
  plan: TownPlan;
  /** 마을 이름(예: "콩 마을") */
  villageName: string;
  /** 분야 이름(분야 건물 이름 대신 "파이썬" 같은 짧은 이름을 쓰고 싶을 때) */
  fieldTitles: Partial<Record<string, string>>;
}

const SEASON_LINES: Record<Season, string> = {
  spring: "꽃잎이 날려서 코가 간질간질해요",
  summer: "더워요… 공사 끝나면 시원한 수박 먹을래요",
  autumn: "낙엽 밟는 소리가 바삭바삭 좋아요",
  winter: "손이 시려도 망치질은 계속해요!",
};

const JOB_LINES: Partial<Record<PoiKind, string>> = {
  chop: "장작 패던 중이었는데!",
  farm: "콩밭이 쑥쑥 자라고 있어요",
  well: "우물물이 아주 시원해요",
  shop: "싱싱한 과일 사 가세요~",
  bakery: "갓 구운 콩빵 냄새 나죠?",
  board: "게시판에 새 소식이 붙었어요",
  fish: "월척을 낚을 뻔했어요!",
  stargaze: "저기 저 별이 제일 반짝여요",
};

/** 주민을 들었다 놓았을 때 하는 말. roll은 0 이상 1 미만. */
export function villagerLine(ctx: TownTalkContext, villager: TownVillager, roll: number): string {
  const { plan, villageName } = ctx;
  const job = plan.pois.find((p) => p.key === villager.job);
  const building = plan.progress.current;
  const lines: string[] = [
    "우와, 하늘을 날았어요!",
    "어질어질… 살살 내려 주세요",
    "문제를 맞히면 하늘에서 자재가 내려와요",
    `${josa(villageName, "은/는")} 공부할수록 커져요`,
    `저는 ${josa(villager.name, "이에요/예요")}. 반가워요!`,
    SEASON_LINES[plan.season],
    plan.night ? "하암… 오늘 공사는 끝! 이제 집에 갈래요" : "오늘도 영차영차 짓는 중이에요",
  ];
  if (job && (job.kind === "build" || job.kind === "scaffold")) {
    lines.push(`${josa(job.label, "을/를")} 짓던 중이었어요!`, "망치질은 제가 제일 잘해요. 뚝딱뚝딱!");
  } else if (job?.kind === "study" && job.field) {
    const title = ctx.fieldTitles[job.field];
    lines.push(`${job.label}에서 ${title ? `${title} ` : ""}공부하던 중이었어요`, `${josa(job.label, "은/는")} 제가 제일 좋아하는 곳이에요`);
  } else if (job && JOB_LINES[job.kind]) {
    lines.push(JOB_LINES[job.kind]!);
  }
  if (building) {
    lines.push(
      `${josa(building.name, "이/가")} 다 지어지면 정말 멋질 거예요!`,
      `${building.name} 완공까지 ${plan.progress.xpLeft.toLocaleString("ko-KR")} XP 남았대요!`
    );
  } else lines.push("우리 마을을 다 지었어요. 정말 멋져요!");
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}
