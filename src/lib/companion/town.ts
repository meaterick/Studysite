import type { FieldSlug } from "@/content/catalog";
import { josa, MAX_LEVEL, xpForLevel } from "./rules";
import type { DecorationId, ThemeId } from "./shop";
import {
  SEASONS,
  SEASON_LABEL,
  WEATHER_LABEL,
  dayPhaseAt,
  isMarketDay,
  seasonForTheme,
  weatherAt,
  type DayPhase,
  type Season,
  type Weather,
} from "./world";

// 콩룡 마을: 내 학습 허브 카드 위쪽에 가로로 길게 펼쳐지는 도트 마을. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다.
//
// - 콩룡이 자라면(레벨) 마을도 자란다. 모닥불 야영지에서 시작해 콩룡의 여섯 모습과 같은 레벨마다 한 단계씩 커지고,
//   그 사이 레벨마다 집·우물·빵집 같은 건물이 하나씩 늘어난다.
// - 한 분야를 60 XP 넘게 공부하면 그 분야 건물(파이썬 학당, 수학 시계탑 …)이 세워지고, 공부하는 주민이 생긴다.
// - 마을은 한국 시간의 진짜 계절·날씨·낮과 밤을 따른다(벚꽃 동산은 늘 봄, 눈꽃 동산은 늘 겨울).
// - 나쁜 일은 일어나지 않는다. 쉬어도 마을은 줄어들지 않는다(무처벌 원칙).
//
// 좌표는 "그림 픽셀"이고 1그림 픽셀은 화면 2px(TOWN_SCALE)이다. x는 마을 가운데(모닥불)가 0, 왼쪽이 음수다.
// feet는 그림 아래쪽이 마을 바닥에서 얼마나 위에 있는지다(작을수록 화면 앞쪽). 길 띠는 바닥 12줄이다:
// 맨 위 2줄은 뒤쪽 풀(건물이 서는 자리), 가운데 7줄은 흙길(주민이 걷는 자리), 아래 3줄은 앞쪽 풀.

export const TOWN_SCALE = 2;
export const TOWN_HEIGHT = 96;
export const TOWN_MIN_WIDTH = 600;
export const ROAD_HEIGHT = 12;
/** 건물이 서는 높이(뒤쪽 풀) */
export const BUILDING_FEET = 10;
/** 주민이 걷는 높이(흙길) */
export const LANE_MIN = 3;
export const LANE_MAX = 8;
export const MAX_VILLAGERS = 24;
/** 한 분야를 이만큼 공부하면 그 분야 건물이 세워진다. */
export const FIELD_BUILDING_XP = 60;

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
 * 건물·소품은 세 칸: 0 기본, 1 눈 덮임(겨울), 2 창문 불빛(노을·밤에 겹쳐 그림).
 * 나무·덤불은 네 칸: 봄·여름·가을·겨울. 길 띠와 하늘은 가로로 이어 붙여 쓰므로 계절·때마다 따로 둔다.
 */
export const TOWN_SPRITES = {
  villagers: ts("villagers", 9, 12, 10),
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
  "road-spring": ts("road-spring", 32, 12, 1),
  "road-summer": ts("road-summer", 32, 12, 1),
  "road-autumn": ts("road-autumn", 32, 12, 1),
  "road-winter": ts("road-winter", 32, 12, 1),
  "sky-dawn": ts("sky-dawn", 2, 96, 1),
  "sky-day": ts("sky-day", 2, 96, 1),
  "sky-sunset": ts("sky-sunset", 2, 96, 1),
  "sky-night": ts("sky-night", 2, 96, 1),
  parcels: ts("parcels", 7, 7, 6),
  parachute: ts("parachute", 11, 8, 1),
  bunting: ts("bunting", 64, 10, 1),
  glow: ts("glow", 24, 24, 1),
  sparkle: ts("sparkle", 5, 5, 2),
} as const satisfies Record<string, TownSprite>;

export type TownSpriteId = keyof typeof TOWN_SPRITES;

export const ROAD_SPRITES: Record<Season, TownSprite> = {
  spring: TOWN_SPRITES["road-spring"],
  summer: TOWN_SPRITES["road-summer"],
  autumn: TOWN_SPRITES["road-autumn"],
  winter: TOWN_SPRITES["road-winter"],
};

export const SKY_STRIPS: Record<DayPhase, TownSprite> = {
  dawn: TOWN_SPRITES["sky-dawn"],
  day: TOWN_SPRITES["sky-day"],
  sunset: TOWN_SPRITES["sky-sunset"],
  night: TOWN_SPRITES["sky-night"],
};

/** 주민 그림 시트: 가로는 동작 칸, 세로는 콩 다섯 종류(완두·노란콩·팥·서리태·호랑이콩) */
export const VILLAGER_FRAMES = ["idle", "blink", "walk-a", "walk-b", "carry-a", "carry-b", "work-a", "work-b", "held", "sit"] as const;
export type VillagerFrame = (typeof VILLAGER_FRAMES)[number];
export const BEAN_KINDS = 5;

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
  /** 콩룡의 모습이 바뀌는 레벨과 같다(tests/companion에서 확인) */
  minLevel: number;
  blurb: string;
}

export const TOWN_TIERS: TownTier[] = [
  { tier: 1, name: "모닥불 야영지", minLevel: 1, blurb: "숲속 모닥불 곁에 천막 하나, 콩 주민 둘이 살아요." },
  { tier: 2, name: "새싹 마을", minLevel: 3, blurb: "초가 오두막과 우물, 콩밭이 생겼어요." },
  { tier: 3, name: "오순도순 마을", minLevel: 7, blurb: "빵집과 장터가 열리고 게시판에 소식이 붙어요." },
  { tier: 4, name: "배움 읍내", minLevel: 13, blurb: "이층집이 늘어선 북적북적한 읍내예요." },
  { tier: 5, name: "반짝 도시", minLevel: 21, blurb: "여관과 돌다리, 시냇물이 흐르는 도시예요." },
  { tier: 6, name: "별빛 성채 도시", minLevel: 36, blurb: "성벽과 별빛 성이 마을을 포근히 지켜 줘요." },
];

export function tierForLevel(level: number): TownTier {
  let found = TOWN_TIERS[0];
  for (const t of TOWN_TIERS) if (level >= t.minLevel) found = t;
  return found;
}

// ─── 건물 ────────────────────────────────────────────────────────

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
  | "home";

interface RowItemDef {
  key: string;
  sprite: TownSpriteId;
  minLevel: number;
  name: string;
  /** 사는 주민 수 */
  residents: number;
  poi?: PoiKind;
  feet?: number;
}

/** 레벨이 오를 때마다 광장 양옆으로 하나씩 늘어나는 건물(이 순서대로 왼쪽·오른쪽에 번갈아 선다) */
export const TOWN_BUILDINGS: RowItemDef[] = [
  { key: "woodpile", sprite: "woodpile", minLevel: 2, name: "장작더미", residents: 0, poi: "chop" },
  { key: "hut-1", sprite: "hut-a", minLevel: 3, name: "초가 오두막", residents: 1 },
  { key: "well", sprite: "well", minLevel: 4, name: "우물", residents: 0, poi: "well" },
  { key: "beanfield", sprite: "beanfield", minLevel: 5, name: "콩밭", residents: 0, poi: "farm", feet: 9 },
  { key: "hut-2", sprite: "hut-b", minLevel: 6, name: "초가 오두막", residents: 1 },
  { key: "cottage-1", sprite: "cottage-a", minLevel: 7, name: "분홍 지붕 집", residents: 2 },
  { key: "bakery", sprite: "bakery", minLevel: 8, name: "콩빵집", residents: 0, poi: "bakery" },
  { key: "stall-1", sprite: "stall-a", minLevel: 9, name: "과일 가판대", residents: 0, poi: "shop" },
  { key: "cottage-2", sprite: "cottage-b", minLevel: 11, name: "하늘 지붕 집", residents: 2 },
  { key: "house-1", sprite: "house-a", minLevel: 13, name: "이층집", residents: 2 },
  { key: "stall-2", sprite: "stall-b", minLevel: 15, name: "채소 가판대", residents: 0, poi: "shop" },
  { key: "house-2", sprite: "house-b", minLevel: 17, name: "다락방 이층집", residents: 2 },
  { key: "cottage-3", sprite: "cottage-a", minLevel: 19, name: "분홍 지붕 집", residents: 2 },
  { key: "inn", sprite: "inn", minLevel: 21, name: "달빛 여관", residents: 2, poi: "inn" },
  { key: "bridge", sprite: "bridge", minLevel: 25, name: "시냇물 돌다리", residents: 0, feet: 0 },
  { key: "house-3", sprite: "house-b", minLevel: 29, name: "다락방 이층집", residents: 2 },
  { key: "hut-3", sprite: "hut-a", minLevel: 32, name: "초가 오두막", residents: 1 },
  { key: "house-4", sprite: "house-a", minLevel: 45, name: "이층집", residents: 2 },
  { key: "cottage-4", sprite: "cottage-b", minLevel: 60, name: "하늘 지붕 집", residents: 2 },
  { key: "house-5", sprite: "house-b", minLevel: 80, name: "다락방 이층집", residents: 2 },
];

/** 광장에 생기는 것(레벨 순) */
const SQUARE_UNLOCKS = [
  { level: 7, name: "마을 게시판" },
  { level: 36, name: "별빛 성" },
];

/** 분야 건물: 한 분야를 FIELD_BUILDING_XP 넘게 공부하면 세워진다. 순서는 분야 목록과 같다. */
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

export function isFieldSlug(slug: string): slug is FieldSlug {
  return Object.prototype.hasOwnProperty.call(FIELD_BUILDINGS, slug);
}

/** 다음에 생기는 것(레벨과 이름들). 다 지었으면 null */
export function nextUnlock(level: number): { level: number; names: string[] } | null {
  const all = [...TOWN_BUILDINGS.map((b) => ({ level: b.minLevel, name: b.name })), ...SQUARE_UNLOCKS];
  const upcoming = all.filter((u) => u.level > level && u.level <= MAX_LEVEL);
  if (upcoming.length === 0) return null;
  const at = Math.min(...upcoming.map((u) => u.level));
  return { level: at, names: [...new Set(upcoming.filter((u) => u.level === at).map((u) => u.name))] };
}

/** 지난번에 무언가 생긴 레벨부터 다음에 생기는 레벨까지 얼마나 왔는지(경험치 기준). 다 지었으면 null */
export function unlockProgress(level: number, xp: number): { pct: number; left: number } | null {
  const next = nextUnlock(level);
  if (!next) return null;
  const levels = [1, ...TOWN_BUILDINGS.map((b) => b.minLevel), ...SQUARE_UNLOCKS.map((u) => u.level)].filter((l) => l <= level);
  const from = xpForLevel(Math.max(...levels));
  const to = xpForLevel(next.level);
  const pct = to > from ? Math.round(((xp - from) / (to - from)) * 100) : 0;
  return { pct: Math.max(0, Math.min(100, pct)), left: Math.max(0, to - xp) };
}

// ─── 마을 설계 ────────────────────────────────────────────────────

/** 마을에 놓이는 그림 하나 */
export interface TownProp {
  /** 레벨이 올라도 바뀌지 않는 이름(새로 생긴 건물을 알아보는 데 쓴다) */
  id: string;
  sprite: TownSpriteId;
  /** 왼쪽 끝 x(그림 픽셀, 마을 가운데가 0) */
  x: number;
  feet: number;
  /** 같은 층 안에서 겹치는 순서(클수록 앞) */
  z: number;
  /** 그릴 칸 */
  frame: number;
  /** "land"는 한 덩어리로 그리는 배경, "actor"는 주민과 함께 깊이 순서대로 그리는 것(움직이는 그림 포함) */
  layer: "land" | "actor";
  /** 노을·밤에 겹쳐 그릴 불빛 칸이 있다 */
  lit: boolean;
  /** 움직이는 칸 수(1이면 멈춘 그림) */
  anim: number;
  /** 굴뚝 연기가 오르는 곳(마을 x, feet) */
  smoke?: { x: number; feet: number };
  /** 건물 이름(새 건물 축하·마을 소식에 쓴다) */
  name?: string;
  /** 건물 수에 넣는다 */
  building?: boolean;
}

/** 주민이 들르는 곳 */
export interface TownPoi {
  kind: PoiKind;
  /** 서는 자리(마을 x) */
  x: number;
  /** 서는 높이. 비우면 자기 걸음 줄 */
  feet?: number;
  /** 문으로 들어가 잠시 안 보인다 */
  enter: boolean;
  act: "idle" | "work" | "sit";
  /** 낮에만·밤에만 */
  when?: "day" | "night";
  field?: FieldSlug;
  label: string;
}

export interface TownVillager {
  id: number;
  name: string;
  /** 콩 종류(그림 시트의 줄) */
  bean: number;
  /** 처음 자리 */
  x: number;
  lane: number;
  /** 밤에 돌아가는 집 문(마을 x) */
  homeX: number;
  /** 가장 좋아하는 일(pois 번호) */
  job: number;
  /** 밤에도 모닥불 곁에 남는다 */
  nightOwl: boolean;
}

export interface TownFieldStatus {
  field: FieldSlug;
  name: string;
  sprite: TownSpriteId;
  xp: number;
  built: boolean;
  /** 세워졌으면 문 자리(마을 x) */
  door: number | null;
}

export interface TownPlan {
  level: number;
  tier: TownTier;
  nextTier: TownTier | null;
  next: { level: number; names: string[] } | null;
  /** 마을 전체 너비(그림 픽셀, 짝수) */
  width: number;
  season: Season;
  weather: Weather;
  phase: DayPhase;
  marketDay: boolean;
  festival: boolean;
  props: TownProp[];
  kong: { x: number; feet: number };
  campfireX: number;
  villagers: TownVillager[];
  pois: TownPoi[];
  fields: TownFieldStatus[];
  population: number;
  buildings: number;
  balloon: boolean;
}

export interface TownInput {
  level: number;
  /** 분야별로 모은 XP */
  affinity: Partial<Record<string, number>>;
  /** 상점에서 사서 놓은 꾸미기 소품 */
  placed: Partial<Record<DecorationId, boolean>>;
  theme: ThemeId;
  now: number;
  /** 최근 사흘 안에 모듈·분야를 끝까지 마쳤다(축제) */
  festival: boolean;
  /** 사용자마다 조금씩 다른 마을(주민 이름·색)을 만드는 수 */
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

export function planTown(input: TownInput): TownPlan {
  const level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number.isFinite(input.level) ? input.level : 1)));
  const seed = Math.abs(Math.floor(input.seed)) || 1;
  const tier = tierForLevel(level);
  const nextTier = TOWN_TIERS.find((t) => t.tier === tier.tier + 1) ?? null;
  const season = seasonForTheme(input.theme, input.now);
  const weather = weatherAt(input.now, season);
  const phase = dayPhaseAt(input.now);
  const marketDay = isMarketDay(input.now);
  const seasonFrame = SEASONS.indexOf(season);
  const snowy = season === "winter";
  const placed = (id: DecorationId) => input.placed[id] === true;

  const props: TownProp[] = [];
  const pois: TownPoi[] = [];
  const homes: { x: number; residents: number }[] = [];

  const put = (
    id: string,
    sprite: TownSpriteId,
    x: number,
    feet: number,
    opts: Partial<Pick<TownProp, "z" | "layer" | "frame" | "name" | "building" | "anim">> = {}
  ): TownProp => {
    const sp = TOWN_SPRITES[sprite];
    const chimney = CHIMNEYS[sprite];
    const prop: TownProp = {
      id,
      sprite,
      x: Math.round(x),
      feet,
      z: opts.z ?? 100 - feet * 4,
      frame: opts.frame ?? (sp.frames === 3 && snowy ? 1 : 0),
      layer: opts.layer ?? "land",
      lit: LIT.has(sprite),
      anim: opts.anim ?? 1,
      name: opts.name,
      building: opts.building,
    };
    if (chimney) prop.smoke = { x: prop.x + chimney[0], feet: feet + sp.h - chimney[1] };
    props.push(prop);
    return prop;
  };
  const doorOf = (p: TownProp) => p.x + (DOORS[p.sprite] ?? TOWN_SPRITES[p.sprite].w / 2);
  const centerOf = (p: TownProp) => p.x + TOWN_SPRITES[p.sprite].w / 2;

  // 광장: 모닥불, 통나무 의자, 천막(오순도순 마을부터는 게시판), 표지판
  const campfire = put("campfire", "campfire", -7, 5, { layer: "actor", anim: 3, frame: 0 });
  put("log", "log", -26, 7, { layer: "actor" });
  pois.push({ kind: "fire", x: -11, enter: false, act: "idle", label: "모닥불" });
  pois.push({ kind: "fire", x: 11, enter: false, act: "idle", label: "모닥불" });
  pois.push({ kind: "log", x: -23, feet: 8, enter: false, act: "sit", label: "통나무 의자" });
  pois.push({ kind: "log", x: -17, feet: 8, enter: false, act: "sit", label: "통나무 의자" });
  if (level < 7) {
    const tent = put("tent", "tent", -43, BUILDING_FEET, { name: "천막", building: true });
    homes.push({ x: doorOf(tent), residents: 2 });
  } else {
    const board = put("noticeboard", "noticeboard", -39, BUILDING_FEET, { name: "마을 게시판", building: true });
    pois.push({ kind: "board", x: centerOf(board), enter: false, act: "idle", label: "마을 게시판" });
  }
  put("signpost", "signpost", -18, BUILDING_FEET + 1);

  // 광장 꾸미기 소품
  if (placed("lamp")) {
    put("lamp-l", "deco-lamp", -70, BUILDING_FEET, { name: "가로등" });
    put("lamp-r", "deco-lamp", 66, BUILDING_FEET, { name: "가로등" });
  }
  if (placed("swing")) put("swing", "deco-swing", -64, BUILDING_FEET, { layer: "actor", anim: 2, frame: 0, name: "그네" });
  if (placed("bench")) {
    put("bench", "deco-bench", 50, 1, { layer: "actor", name: "벤치" });
    pois.push({ kind: "bench", x: 56, feet: 3, enter: false, act: "sit", label: "벤치" });
  }

  // 광장 양옆으로 늘어서는 건물: 레벨 순서 건물 앞쪽 다섯 개, 그다음 분야 건물, 그다음 나머지
  type RowEntry = { id: string; sprite: TownSpriteId; name: string; residents: number; poi?: PoiKind; feet?: number; field?: FieldSlug };
  const unlocked = TOWN_BUILDINGS.filter((b) => b.minLevel <= level);
  const fieldsBuilt = FIELD_ORDER.filter((f) => (input.affinity[f] ?? 0) >= FIELD_BUILDING_XP);
  const row: RowEntry[] = [
    ...unlocked.slice(0, 5).map((b) => ({ id: b.key, ...b })),
    ...fieldsBuilt.map((f) => ({ id: `field-${f}`, sprite: FIELD_BUILDINGS[f].sprite, name: FIELD_BUILDINGS[f].name, residents: 0, field: f })),
    ...unlocked.slice(5).map((b) => ({ id: b.key, ...b })),
  ];
  if (placed("telescope")) row.push({ id: "telescope", sprite: "deco-telescope", name: "망원경", residents: 0, poi: "stargaze" });
  if (placed("pond")) row.push({ id: "pond", sprite: "deco-pond", name: "작은 연못", residents: 0, poi: "fish", feet: 9 });

  let left = -SQUARE_HALF;
  let right = SQUARE_HALF;
  const rowProps: TownProp[] = [];
  const fieldDoors = new Map<FieldSlug, number>();
  row.forEach((item, i) => {
    const sp = TOWN_SPRITES[item.sprite];
    const gap = 3 + Math.floor(townHash(i, seed, 11) * 4);
    // 정해진 자리가 있는 소품: 망원경은 왼쪽 끝, 연못은 오른쪽 끝
    const toLeft = item.id === "telescope" ? true : item.id === "pond" ? false : -left <= right;
    const x = toLeft ? left - gap - sp.w : right + gap;
    if (toLeft) left = x;
    else right = x + sp.w;
    const isBuilding = !["woodpile", "beanfield", "bridge", "telescope", "pond"].includes(item.id);
    const p = put(item.id, item.sprite, x, item.feet ?? BUILDING_FEET, { name: item.name, building: isBuilding, z: 60 });
    rowProps.push(p);
    if (item.residents > 0) homes.push({ x: doorOf(p), residents: item.residents });
    const c = centerOf(p);
    switch (item.poi) {
      case "chop":
        pois.push({ kind: "chop", x: c + 1, enter: false, act: "work", label: item.name });
        break;
      case "well":
        pois.push({ kind: "well", x: c + 8, enter: false, act: "work", label: item.name });
        break;
      case "farm":
        pois.push({ kind: "farm", x: c - 5, enter: false, act: "work", label: item.name });
        pois.push({ kind: "farm", x: c + 5, enter: false, act: "work", label: item.name });
        break;
      case "shop":
        pois.push({ kind: "shop", x: c, enter: false, act: "idle", label: item.name });
        break;
      case "bakery":
        pois.push({ kind: "bakery", x: doorOf(p), enter: true, act: "idle", label: item.name });
        break;
      case "inn":
        pois.push({ kind: "inn", x: doorOf(p), enter: true, act: "idle", label: item.name });
        break;
      case "stargaze":
        pois.push({ kind: "stargaze", x: c + 7, enter: false, act: "idle", when: "night", label: item.name });
        break;
      case "fish":
        pois.push({ kind: "fish", x: p.x - 2, enter: false, act: "work", when: "day", label: item.name });
        break;
    }
    if (item.field) {
      fieldDoors.set(item.field, doorOf(p));
      if (item.sprite === "forge") pois.push({ kind: "study", x: p.x + 24, enter: false, act: "work", field: item.field, label: item.name });
      pois.push({ kind: "study", x: doorOf(p), enter: true, act: "idle", field: item.field, label: item.name });
      if (item.sprite === "windmill") {
        put(`${item.id}-blades`, "windmill-blades", p.x + WINDMILL_BLADES_OFFSET.x, p.feet + TOWN_SPRITES.windmill.h - WINDMILL_BLADES_OFFSET.y - 30, {
          layer: "actor",
          anim: 2,
          frame: 0,
          z: 0,
        });
      }
    }
  });

  // 성채(Lv.36): 마을 뒤 성벽, 양 끝 성문, 광장 뒤 별빛 성
  if (level >= 36) {
    put("castle", "castle", -30, 14, { z: 2, name: "별빛 성", building: true });
    const gw = TOWN_SPRITES.gate.w;
    put("gate-l", "gate", left - 4 - gw, BUILDING_FEET, { z: 62, name: "성문", building: true });
    put("gate-r", "gate", right + 4, BUILDING_FEET, { z: 62, name: "성문", building: true });
    left -= 4 + gw;
    right += 4 + gw;
    for (let x = left + 8; x < right - 8; x += TOWN_SPRITES.wall.w) {
      if (x > -40 && x < 16) continue; // 성 앞은 비운다
      put(`wall-${x}`, "wall", x, 13, { z: 3 });
    }
  }

  // 마을 너비: 양 끝 숲을 넉넉히 남긴다
  const half = Math.max(TOWN_MIN_WIDTH / 2, Math.ceil(Math.max(-left, right) + 44));
  const width = half * 2;

  // 건물 사이 뒤쪽 나무
  const tree = (id: string, x: number, feet: number, i: number, z: number) => {
    const pine = townHash(i, seed, 21) < 0.5;
    const sprite: TownSpriteId = pine ? "tree-pine" : "tree-round";
    put(id, sprite, x - TOWN_SPRITES[sprite].w / 2, feet, { frame: seasonFrame, z });
  };
  rowProps.forEach((p, i) => {
    if (townHash(i, seed, 31) < 0.55) return;
    const edge = p.x < 0 ? p.x - 1 : p.x + TOWN_SPRITES[p.sprite].w + 1;
    tree(`back-tree-${i}`, edge, 13 + Math.floor(townHash(i, seed, 32) * 3), i + 100, 10);
  });
  if (level < 36) {
    tree("square-tree-l", -54, 14, 7, 9);
    tree("square-tree-r", 34, 15, 8, 9);
  }

  // 양 끝 숲(마을이 커질수록 물러난다)
  const forest = (dir: -1 | 1) => {
    const start = dir < 0 ? left - 3 : right + 3;
    let x = start;
    let i = 0;
    while (dir < 0 ? x > -half + 4 : x < half - 4) {
      const feet = 10 + ((i * 3 + (dir < 0 ? 0 : 1)) % 4);
      tree(`forest-${dir < 0 ? "l" : "r"}-${i}`, x, feet, i * 2 + (dir < 0 ? 0 : 1) + 300, 50 - (feet - 10) * 2);
      if (townHash(i, seed, 41 + dir) < 0.35) {
        put(`bush-${dir < 0 ? "l" : "r"}-${i}`, "bush", x - 5 + dir * 3, 9, { frame: seasonFrame, z: 95 });
      }
      x += dir * (7 + Math.floor(townHash(i, seed, 42) * 6));
      i++;
    }
  };
  forest(-1);
  forest(1);

  // 꽃밭·울타리: 집 앞 길 건너 앞쪽 풀에 / 버섯: 숲 어귀에
  const homeProps = rowProps.filter((p) => /^(hut|cottage|house)-/.test(p.id)).sort((a, b) => Math.abs(centerOf(a)) - Math.abs(centerOf(b)));
  if (placed("flowers")) {
    const spots = homeProps.length > 0 ? homeProps.slice(0, 3).map((p) => centerOf(p) - 7) : [-60];
    spots.forEach((x, i) => put(`flowers-${i}`, "deco-flowers", x, 1, { layer: "actor", name: "꽃밭" }));
  }
  if (placed("fence")) {
    const spots = homeProps.length > 0 ? homeProps.slice(0, 2).map((p) => centerOf(p) + (centerOf(p) < 0 ? -25 : 9)) : [-80];
    spots.forEach((x, i) => put(`fence-${i}`, "deco-fence", x, 1, { layer: "actor", name: "나무 울타리" }));
  }
  if (placed("mushrooms")) {
    put("mushroom-l", "deco-mushroom", left - 20, 9, { z: 96, name: "버섯 친구" });
    put("mushroom-r", "deco-mushroom", right + 6, 9, { z: 96, name: "버섯 친구" });
  }

  // 장날(토·일): 광장 왼쪽 앞에 반짝 가판대 둘
  if (marketDay) {
    put("market-1", "stall-a", -70, 1, { layer: "actor", name: "장날 가판대" });
    put("market-2", "stall-b", -96, 1, { layer: "actor", name: "장날 가판대" });
    pois.push({ kind: "shop", x: -61, feet: 4, enter: false, act: "idle", when: "day", label: "장날 가판대" });
    pois.push({ kind: "shop", x: -87, feet: 4, enter: false, act: "idle", when: "day", label: "장날 가판대" });
  }

  // 주민: 집마다 정해진 수만큼, 분야 건물마다 공부하는 주민 한 명씩
  const residents = homes.reduce((n, h) => n + h.residents, 0);
  const population = Math.min(MAX_VILLAGERS, residents + fieldsBuilt.length + (level >= 36 ? 2 : 0));
  const homeSlots: number[] = [];
  homes.forEach((h) => {
    for (let k = 0; k < h.residents; k++) homeSlots.push(h.x);
  });
  const workPois = pois.map((p, i) => ({ p, i })).filter(({ p }) => !["fire", "log", "bench", "stargaze", "inn"].includes(p.kind) && p.when !== "night");
  const fireIndex = pois.findIndex((p) => p.kind === "fire");
  const logIndex = pois.findIndex((p) => p.kind === "log");
  const villagers: TownVillager[] = [];
  const usedNames = new Set<string>();
  for (let i = 0; i < population; i++) {
    const bean = (i + seed) % BEAN_KINDS;
    const pool = BEAN_NAMES[bean];
    let name = pool[(Math.floor(i / BEAN_KINDS) + seed) % pool.length];
    for (let k = 1; usedNames.has(name) && k < pool.length; k++) name = pool[(Math.floor(i / BEAN_KINDS) + seed + k) % pool.length];
    usedNames.add(name);
    const scholar = i >= homeSlots.length ? fieldsBuilt[i - homeSlots.length] : undefined;
    let job: number;
    if (scholar) {
      job = pois.findIndex((p) => p.kind === "study" && p.field === scholar && p.enter);
    } else if (workPois.length > 0) {
      job = workPois[(i + seed) % workPois.length].i;
    } else {
      job = i % 2 === 0 ? fireIndex : logIndex;
    }
    const homeX = scholar ? (fieldDoors.get(scholar) ?? 0) : (homeSlots[i] ?? homeSlots[0] ?? 0);
    const at = pois[job];
    const lane = LANE_MIN + ((i * 7 + seed) % (LANE_MAX - LANE_MIN + 1));
    const jitter = Math.round((townHash(i, seed, 51) - 0.5) * 16);
    villagers.push({
      id: i,
      name,
      bean,
      x: Math.round(at ? at.x + (at.act === "sit" ? 0 : jitter) : jitter),
      lane,
      homeX,
      job: Math.max(0, job),
      nightOwl: i < 2,
    });
  }

  const fields: TownFieldStatus[] = FIELD_ORDER.map((f) => ({
    field: f,
    name: FIELD_BUILDINGS[f].name,
    sprite: FIELD_BUILDINGS[f].sprite,
    xp: Math.max(0, Math.floor(input.affinity[f] ?? 0)),
    built: fieldDoors.has(f),
    door: fieldDoors.get(f) ?? null,
  }));

  props.sort((a, b) => a.z - b.z);

  return {
    level,
    tier,
    nextTier,
    next: nextUnlock(level),
    width,
    season,
    weather,
    phase,
    marketDay,
    festival: input.festival,
    props,
    kong: { x: 28, feet: 2 },
    campfireX: campfire.x + TOWN_SPRITES.campfire.w / 2,
    villagers,
    pois,
    fields,
    population,
    buildings: props.filter((p) => p.building).length,
    balloon: placed("balloon"),
  };
}

// ─── 주민의 말과 마을 소식 ─────────────────────────────────────────

export interface TownTalkContext {
  plan: TownPlan;
  nickname: string;
  townName: string;
  /** 분야 이름(분야 건물 이름 대신 "파이썬" 같은 짧은 이름을 쓰고 싶을 때) */
  fieldTitles: Partial<Record<string, string>>;
}

const WEATHER_LINES: Record<Weather, string[]> = {
  clear: ["햇살이 좋아서 산책하기 딱이에요", "오늘은 하늘이 참 맑아요"],
  cloudy: ["구름이 몽실몽실 솜사탕 같아요", "구름 낀 날엔 공부가 잘돼요"],
  rain: ["비가 톡톡, 공부하기 좋은 날이에요", "우산 쓰고 콩밭에 다녀왔어요"],
  snow: ["눈사람 만들 사람 여기 붙어라!", "눈이 소복소복 쌓였어요"],
  fog: ["안개가 자욱해서 길을 잃을 뻔했어요", "안개 속에서 숨바꼭질해요"],
};

const SEASON_LINES: Record<Season, string> = {
  spring: "꽃잎이 날려서 코가 간질간질해요",
  summer: "더워요… 시원한 수박 먹고 싶다",
  autumn: "낙엽 밟는 소리가 바삭바삭 좋아요",
  winter: "모닥불 곁이 제일 따뜻해요",
};

const PHASE_LINES: Record<DayPhase, string> = {
  dawn: "일찍 일어난 콩이 공부를 잘한대요",
  day: "오늘도 열심히 일하는 중이에요",
  sunset: "노을이 예뻐요. 곧 저녁 먹을 시간!",
  night: "하암… 졸려요. 이제 집에 갈래요",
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
  const { plan, nickname } = ctx;
  const job = plan.pois[villager.job];
  const lines: string[] = [
    "우와, 하늘을 날았어요!",
    "어질어질… 살살 내려 주세요",
    `${josa(nickname, "이/가")} 공부할수록 마을이 커져요`,
    "문제를 맞히면 하늘에서 간식 꾸러미가 내려와요",
    `저는 ${villager.name}예요. 반가워요!`,
    ...WEATHER_LINES[plan.weather],
    SEASON_LINES[plan.season],
    PHASE_LINES[plan.phase],
  ];
  if (job?.kind === "study" && job.field) {
    const title = ctx.fieldTitles[job.field];
    lines.push(`${job.label}에서 ${title ? `${title} ` : ""}공부하던 중이었어요`, `${job.label}은 제가 제일 좋아하는 곳이에요`);
  } else if (job && JOB_LINES[job.kind]) {
    lines.push(JOB_LINES[job.kind]!);
  }
  if (plan.next) lines.push(`${josa(`Lv.${plan.next.level}`, "이/가")} 되면 ${josa(plan.next.names[0], "이/가")} 생긴대요!`);
  else lines.push("우리 마을이 다 지어졌어요. 정말 멋져요!");
  if (plan.marketDay) lines.push("오늘은 장날! 구경하러 가요");
  if (plan.festival) lines.push("축제다! 밤엔 불꽃놀이를 한대요");
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}

/** 마을 소식(소식 듣기 버튼). 늘 같은 순서로, 지금 마을에 맞는 것만 */
export function townNews(ctx: TownTalkContext & { xp: number; deliveredToday: number }): string[] {
  const { plan, townName } = ctx;
  const news: string[] = [
    `${townName} 소식이에요! 지금은 ${plan.tier.name}, 주민 ${plan.population}명과 건물 ${plan.buildings}채가 있어요.`,
  ];
  if (ctx.deliveredToday > 0) news.push(`오늘 하늘에서 간식 꾸러미 ${ctx.deliveredToday}개가 배달됐어요. 주민들이 신났어요!`);
  if (plan.next) {
    const left = Math.max(0, xpForLevel(plan.next.level) - ctx.xp);
    news.push(`${josa(`Lv.${plan.next.level}`, "이/가")} 되면 ${josa(plan.next.names.join(", "), "이/가")} 생겨요. ${left.toLocaleString("ko-KR")} XP 남았어요.`);
  }
  if (plan.nextTier) news.push(`${josa(`Lv.${plan.nextTier.minLevel}`, "이/가")} 되면 마을이 ${josa(plan.nextTier.name, "(으)로")} 커져요.`);
  const coming = plan.fields
    .filter((f) => !f.built && f.xp > 0)
    .sort((a, b) => b.xp - a.xp)[0];
  if (coming) {
    const title = ctx.fieldTitles[coming.field] ?? coming.name;
    news.push(`${title} 공부를 ${FIELD_BUILDING_XP - coming.xp} XP 더 하면 ${josa(coming.name, "이/가")} 세워져요.`);
  } else if (!plan.fields.some((f) => f.built)) {
    news.push(`한 분야를 ${FIELD_BUILDING_XP} XP 넘게 공부하면 그 분야 건물이 마을에 세워져요.`);
  }
  news.push(`오늘 날씨는 ${WEATHER_LABEL[plan.weather]}, 계절은 ${SEASON_LABEL[plan.season]}이에요.`);
  if (plan.marketDay) news.push("주말 장날이에요! 광장에 가판대가 섰어요.");
  if (plan.festival) news.push("모듈을 끝까지 마친 기념 축제가 열렸어요! 밤하늘에 불꽃이 터져요.");
  return news;
}
