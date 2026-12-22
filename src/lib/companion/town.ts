import { DEFAULT_HERO_NAME, RESOURCES, RESOURCE_INFO, XP_PER_UNIT, josa, sanitizeHeroName, type Resource } from "./rules";
import { SEASONS, isNightAt, seasonAt, type Season } from "./world";

// 콩 마을: 야생 숲 한가운데 빈터에서 콩이 혼자 시작해, 숲에서 모은 재료로 학습자가 고른 것을 고른 자리에 지어 가는 도트 마을.
// 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지).
//
// - 처음엔 야생 숲이다. 빈터에 콩이의 큰 나무(콩이의 집)가 있고, 둘레는 나무·바위·열매 덤불·풀·들꽃과 동물들이다.
//   숲의 모양은 사용자마다 조금 다르지만 늘 같다(planWild: seed로만 정해진다).
// - 자동 채점 문제를 처음 맞히면 콩이에게 기운이 생긴다(5 XP마다 기운 1, 처음 선물 STARTER_ENERGY). 어느 분야의 어떤 문제인지는 상관없다.
// - 숲에서 모으기: 나무를 누르면 콩이가 베어 나무를, 바위를 누르면 캐어 돌을, 열매 덤불을 누르면 따서 열매를 GATHER_YIELD개씩 모아 온다.
//   한 번에 기운 1이 든다. 벤 나무는 그루터기 → 어린나무 → 다시 나무로 자라고, 캔 바위와 딴 덤불도 시간이 지나면 돌아온다(REGROW_MS).
//   숲은 줄어들지 않는다. 학습자가 심은 나무·덤불·바위도 똑같이 모을 수 있다.
// - 모은 재료(나무·돌·열매)로 짓기 목록(BUILD_ITEMS)에서 무엇이든 골라 원하는 자리에 놓으면, 콩이와 친구들이 달려와 뚝딱뚝딱 짓는다.
//   지은 것은 언제든 옮기거나 허물 수 있고, 허물면 든 재료를 모두 돌려받는다.
// - 놓은 자리의 덤불·바위·풀은 치워지고(허물면 다시 나타난다), 숲의 나무는 집 뒤에 그대로 남는다.
//   같은 층(TownLayer)끼리는 겹쳐 놓을 수 없고, 콩이의 큰 나무 자리에는 집·나무를 놓을 수 없다.
// - 지은 것들에 든 재료(마을 규모)가 커지면 새 시대가 열리고 새 건물을 지을 수 있다. 시대는 가장 크게 지었던 규모로 정하므로
//   허물어도 닫히지 않는다.
// - 집을 지으면 새 친구가 이사 온다. 나무를 심으면 새가, 꽃을 심으면 나비가 더 찾아온다.
// - 배경은 없다. 건물·나무·주민·동물이 모두 정보 상자의 윗변(바닥선)을 딛고 선다.
// - 계절은 한국 시간의 진짜 계절을 따른다. 밤에는 친구들이 집에 들어가고, 콩이는 큰 나무 집으로 들어간다.
// - 나쁜 일은 일어나지 않는다(무처벌 원칙). 기운과 재료는 저절로 줄지 않고, 지은 것은 학습자가 허물 때만 사라진다.
//
// 좌표는 "그림 픽셀"이고 1그림 픽셀은 화면 2px(TOWN_SCALE)이다. x는 들판 가운데가 0, 왼쪽이 음수다.
// y는 그림 아래쪽이 바닥선에서 얼마나 위에 있는지다(서 있으면 0).

export const TOWN_SCALE = 2;
export const MAX_VILLAGERS = 24;
/** 마을에 놓을 수 있는 것의 수 */
export const MAX_ITEMS = 160;
/** 처음 선물로 주는 기운(첫 정답 전에도 나무를 베어 모닥불과 천막을 지을 만큼) */
export const STARTER_ENERGY = 6;
/** 한 번 모을 때 얻는 재료(나무·돌·열매). 기운 1이 든다 */
export const GATHER_YIELD = 3;
/** 들판(지을 수 있는 땅)의 반폭(그림 픽셀). 넓은 화면에서 들판 전체가 한눈에 들어온다 */
export const LAND_HALF = 270;
/** 들판 양 끝 바깥 여유(주민이 걸어 들어오는 자리) */
const EDGE = 6;
/** 놓을 자리가 겹치면 이 거리 안에서 가장 가까운 빈자리로 붙인다 */
export const SNAP = 40;
/** 이만큼 높은 건물은 비계를 세우고 짓는다(그림 픽셀) */
const SCAFFOLD_MIN_H = 16;
/** 마을 위 여유(말풍선·열기구·비계 위 주민 자리) */
const HEADROOM = 18;
/** 아무것도 없어도 이만큼은 높다(말풍선 자리) */
const MIN_TALL = 30;
/** 열기구가 떠 있는 높이 */
export const SKY_Y = 34;

// ─── 그림 ────────────────────────────────────────────────────────

export interface TownSprite {
  url: string;
  /** 한 칸의 크기(그림 픽셀) */
  w: number;
  h: number;
  /** 가로로 이어 붙인 칸 수 */
  frames: number;
  /** 세로로 이어 붙인 줄 수(동물 색깔). 비우면 한 줄 */
  rows?: number;
}

const ts = (name: string, w: number, h: number, frames = 3, rows?: number): TownSprite => ({
  url: `/sprites/town/${name}.png`,
  w,
  h,
  frames,
  ...(rows ? { rows } : {}),
});

/**
 * scripts/sprites/generate-town.py가 만드는 그림. 크기는 tests/companion에서 PNG 머리글로 확인한다.
 * 건물·소품·바위는 세 칸: 0 기본, 1 눈 덮임(겨울), 2 불빛(밤에 겹쳐 그림).
 * 나무·덤불·풀·들꽃·어린나무는 네 칸: 봄·여름·가을·겨울.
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
  library: ts("library", 30, 28),
  observatory: ts("observatory", 22, 36),
  station: ts("station", 38, 26),
  tower: ts("tower", 16, 46),
  lab: ts("lab", 34, 24),
  launchpad: ts("launchpad", 30, 10),
  /** 발사대 위 별빛 로켓(가끔 하늘로 날아올랐다 돌아온다) */
  rocket: ts("rocket", 14, 38),
  /** 로켓 불꽃 두 칸 */
  flame: ts("flame", 8, 9, 2),
  /** 기차역이 생기면 들판 끝에서 끝까지 이어 까는 철길 무늬 */
  rails: ts("rails", 8, 3, 1),
  /** 가끔 지나가는 기차 두 칸(바퀴가 돈다) */
  train: ts("train", 46, 14, 2),
  "tree-round": ts("tree-round", 16, 22, 4),
  "tree-pine": ts("tree-pine", 13, 24, 4),
  bush: ts("bush", 11, 7, 4),
  grass: ts("grass", 9, 5, 4),
  wildflowers: ts("wildflowers", 11, 7, 4),
  rock: ts("rock", 12, 7),
  boulder: ts("boulder", 20, 13),
  crystal: ts("crystal", 16, 16),
  sapling: ts("sapling", 7, 10, 4),
  /** 콩이의 큰 나무: 봄·여름·가을·겨울, 다섯째 칸은 밤에 빛나는 나무 구멍 집 */
  bigtree: ts("bigtree", 34, 42, 5),
  /** 벤 나무의 그루터기(기본·눈 덮임·빈 불빛 칸) */
  stump: ts("stump", 10, 6),
  /** 캔 바위 자리의 돌 부스러기 */
  rubble: ts("rubble", 12, 5),
  /** 덤불에 열린 열매(덤불 위에 겹쳐 그린다. 따면 한동안 없다) */
  berries: ts("berries", 11, 7, 1),
  /** 모아서 나르는 재료(나무·돌·열매) */
  goods: ts("goods", 7, 7, 3),
  /** 동물: 토끼(앉기·깜빡·깡충 두 칸·오물오물), 새(앉기·콕콕·날갯짓 두 칸), 나비(날갯짓 두 칸). 줄마다 색이 다르다 */
  rabbit: ts("rabbit", 10, 9, 5, 2),
  bird: ts("bird", 7, 6, 4, 2),
  butterfly: ts("butterfly", 5, 4, 2, 2),
  /** 공사장 비계 무늬(가로·세로로 이어 붙인다) */
  scaffold: ts("scaffold", 8, 8, 1),
  /** 공사장 옆에 쌓아 둔 재료(나무·돌·식량) */
  "site-piles": ts("site-piles", 12, 7, 3),
  sparkle: ts("sparkle", 5, 5, 2),
} as const satisfies Record<string, TownSprite>;

export type TownSpriteId = keyof typeof TOWN_SPRITES;

/** 주민 그림 시트: 가로는 동작 칸, 세로는 콩 다섯 종류(완두·노란콩·팥·서리태·호랑이콩)와 주인공 콩이(빨간 목도리) */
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
/** 주인공 콩이(빨간 목도리)의 줄 */
export const HERO_ROW = 5;
/** 주민 그림 시트의 줄 수 */
export const VILLAGER_ROWS = 6;

/** 밤에 불빛 칸(셋째 칸)이 있는 그림 */
const LIT = new Set<TownSpriteId>([
  "bigtree",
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
  "crystal",
  "library",
  "observatory",
  "station",
  "tower",
  "lab",
  "launchpad",
  "rocket",
]);

/** 계절마다 칸이 바뀌는 그림 */
const SEASONAL = new Set<TownSpriteId>(["bigtree", "tree-round", "tree-pine", "bush", "grass", "wildflowers", "sapling"]);

/** 문(가운데 x)과 굴뚝(가운데 x, 맨 위 y). 그림 왼쪽 위 기준이며 generate-town.py --meta 값이다. */
const DOORS: Partial<Record<TownSpriteId, number>> = {
  bigtree: 17,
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
  library: 15,
  observatory: 11,
  station: 19,
  lab: 17,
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
/** 로켓이 서는 발사대 윗면 높이 */
export const LAUNCH_DECK = 6;

// ─── 시대 ────────────────────────────────────────────────────────

export interface TownTier {
  tier: number;
  name: string;
  /** 가장 크게 지었던 마을 규모(지은 것들에 든 재료 수)가 이만큼이면 이 시대가 열린다 */
  at: number;
  blurb: string;
}

/** 시대: 야생 숲에서 우주 시대까지. 지은 만큼 열린다 */
export const TOWN_TIERS: TownTier[] = [
  { tier: 1, name: "야생 숲", at: 0, blurb: "나무와 바위, 열매 덤불뿐인 숲이에요. 숲에서 재료를 모아 무엇이든 지어요." },
  { tier: 2, name: "원시 시대", at: 6, blurb: "모닥불을 피웠어요. 장작더미를 쌓고 콩밭을 일굴 수 있어요." },
  { tier: 3, name: "농경 시대", at: 36, blurb: "오두막과 우물, 마을 게시판을 지을 수 있어요." },
  { tier: 4, name: "마을 시대", at: 120, blurb: "빵집과 가판대, 예쁜 지붕 집이 들어서요." },
  { tier: 5, name: "읍내 시대", at: 300, blurb: "이층집과 여관, 풍차와 시계탑이 서는 읍내예요." },
  { tier: 6, name: "왕국 시대", at: 660, blurb: "별빛 성과 성벽, 대장간과 온실을 지을 수 있어요." },
  { tier: 7, name: "문화 시대", at: 1350, blurb: "도서관과 천문대, 학교와 층층탑이 생겨요." },
  { tier: 8, name: "기계 시대", at: 2400, blurb: "기차역과 전파탑이 서고, 하늘에 열기구를 띄워요." },
  { tier: 9, name: "우주 시대", at: 3900, blurb: "별빛 연구소에서 로켓을 쏘아 올려요!" },
];

function safeInt(v: unknown): number {
  return Math.max(0, Math.floor(typeof v === "number" && Number.isFinite(v) ? v : 0));
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

/** 가장 크게 지었던 마을 규모로 정한 시대 */
export function tierOf(peak: number): TownTier {
  let t = TOWN_TIERS[0];
  for (const tier of TOWN_TIERS) if (safeInt(peak) >= tier.at) t = tier;
  return t;
}

// ─── 짓기 목록 ────────────────────────────────────────────────────

/** 같은 층끼리는 겹쳐 놓을 수 없다: 성·성벽(맨 뒤) · 나무 · 건물 · 앞쪽 꾸미기 · 하늘 */
export type TownLayer = "far" | "tree" | "back" | "front" | "sky";
/** 짓기 목록의 묶음 */
export type BuildGroup = "home" | "village" | "deco" | "nature";

export const BUILD_GROUPS: { key: BuildGroup; name: string }[] = [
  { key: "home", name: "집" },
  { key: "village", name: "마을" },
  { key: "deco", name: "꾸미기" },
  { key: "nature", name: "자연" },
];

export type PoiKind =
  | "home"
  | "rest"
  | "flowers"
  | "fire"
  | "log"
  | "chop"
  | "farm"
  | "well"
  | "shop"
  | "bakery"
  | "visit"
  | "board"
  | "bench"
  | "fish"
  | "stargaze"
  | "inn"
  | "read"
  | "station"
  | "lab"
  | "rocket"
  | "build"
  | "scaffold";

/** "지어요"·"지었어요"·"짓는" 대신 쓰는 말(나무는 "심어요", 모닥불은 "피워요") */
export interface BuildWords {
  verb: string;
  done: string;
  doing: string;
}

const BUILD: BuildWords = { verb: "지어요", done: "지었어요", doing: "짓는" };
const PLANT: BuildWords = { verb: "심어요", done: "심었어요", doing: "심는" };
const PUT: BuildWords = { verb: "놓아요", done: "놓았어요", doing: "놓는" };
const RAISE: BuildWords = { verb: "세워요", done: "세웠어요", doing: "세우는" };
const MAKE: BuildWords = { verb: "만들어요", done: "만들었어요", doing: "만드는" };
const STACK: BuildWords = { verb: "쌓아요", done: "쌓았어요", doing: "쌓는" };
const DIG: BuildWords = { verb: "파요", done: "팠어요", doing: "파는" };

export interface TownItemDef {
  /** DB에 적는 이름(바꾸지 않는다) */
  kind: string;
  name: string;
  sprite: TownSpriteId;
  /** 드는 재료(나무·돌·열매) */
  recipe: Recipe;
  /** 이 시대부터 지을 수 있다 */
  era: number;
  group: BuildGroup;
  layer: TownLayer;
  /** 겹치는 순서(클수록 앞). 주민은 VILLAGER_Z에 선다 */
  z: number;
  /** 다 지으면 사는 주민 수(첫 집에는 콩이가 이사한다) */
  residents?: number;
  poi?: PoiKind;
  /** 마을에 하나만 */
  unique?: boolean;
  words?: BuildWords;
  /** 움직이는 칸 수(모닥불·그네) */
  anim?: number;
}

/** 재료 수(나무·돌·열매) */
export type Recipe = Record<Resource, number>;

/** 짓기 목록 한 줄: r은 [나무, 돌, 열매] */
type Def = Omit<TownItemDef, "z" | "sprite" | "recipe"> & { sprite?: TownSpriteId; z?: number; r: [number, number, number] };

const LAYER_Z: Record<TownLayer, number> = { far: 2, tree: 44, back: 58, front: 90, sky: 5 };

/** 짓기 목록(묶음 안에서는 이 차례로 보인다) */
const DEFS: Def[] = [
  // 집
  { kind: "tent", name: "천막", r: [9, 0, 3], era: 1, group: "home", layer: "back", residents: 1, words: { verb: "쳐요", done: "쳤어요", doing: "치는" } },
  { kind: "hut-a", name: "초가 오두막", r: [21, 3, 6], era: 3, group: "home", layer: "back", residents: 1 },
  { kind: "hut-b", name: "둥근 초가집", r: [21, 3, 6], era: 3, group: "home", layer: "back", residents: 1 },
  { kind: "cottage-a", name: "분홍 지붕 집", r: [27, 12, 9], era: 4, group: "home", layer: "back", residents: 2 },
  { kind: "cottage-b", name: "하늘 지붕 집", r: [27, 12, 9], era: 4, group: "home", layer: "back", residents: 2 },
  { kind: "house-a", name: "이층집", r: [45, 30, 15], era: 5, group: "home", layer: "back", residents: 2 },
  { kind: "house-b", name: "다락방 이층집", r: [45, 30, 15], era: 5, group: "home", layer: "back", residents: 2 },
  { kind: "inn", name: "달빛 여관", r: [54, 36, 30], era: 5, group: "home", layer: "back", residents: 2, poi: "inn" },
  { kind: "castle", name: "별빛 성", r: [150, 390, 60], era: 6, group: "home", layer: "far", residents: 2, unique: true },
  // 마을 건물
  { kind: "campfire", name: "모닥불", r: [6, 0, 0], era: 1, group: "village", layer: "front", z: 72, poi: "fire", anim: 3, words: { verb: "피워요", done: "피웠어요", doing: "피우는" } },
  { kind: "woodpile", name: "장작더미", r: [12, 0, 0], era: 2, group: "village", layer: "back", poi: "chop", words: STACK },
  { kind: "beanfield", name: "콩밭", r: [3, 0, 15], era: 2, group: "village", layer: "back", poi: "farm", words: { verb: "일궈요", done: "일궜어요", doing: "일구는" } },
  { kind: "well", name: "우물", r: [6, 18, 0], era: 3, group: "village", layer: "back", poi: "well", words: DIG },
  { kind: "noticeboard", name: "마을 게시판", r: [15, 3, 0], era: 3, group: "village", layer: "back", poi: "board", words: RAISE },
  { kind: "bakery", name: "콩빵집", r: [27, 21, 24], era: 4, group: "village", layer: "back", poi: "bakery" },
  { kind: "stall-a", name: "과일 가판대", r: [24, 0, 18], era: 4, group: "village", layer: "back", poi: "shop", words: RAISE },
  { kind: "stall-b", name: "채소 가판대", r: [24, 0, 18], era: 4, group: "village", layer: "back", poi: "shop", words: RAISE },
  { kind: "bridge", name: "돌다리", r: [12, 48, 0], era: 5, group: "village", layer: "back", words: PUT },
  { kind: "windmill", name: "풍차", r: [54, 27, 9], era: 5, group: "village", layer: "back", poi: "visit" },
  { kind: "postoffice", name: "우체국", r: [45, 39, 6], era: 5, group: "village", layer: "back", poi: "visit" },
  { kind: "clocktower", name: "시계탑", r: [36, 72, 0], era: 5, group: "village", layer: "back", poi: "visit", words: RAISE },
  { kind: "forge", name: "대장간", r: [36, 78, 6], era: 6, group: "village", layer: "back", poi: "visit" },
  { kind: "workshop", name: "공방", r: [72, 42, 6], era: 6, group: "village", layer: "back", poi: "visit" },
  { kind: "greenhouse", name: "온실", r: [45, 30, 45], era: 6, group: "village", layer: "back", poi: "visit" },
  { kind: "gate", name: "성문", r: [18, 42, 0], era: 6, group: "village", layer: "back", z: 62, words: RAISE },
  { kind: "wall", name: "성벽", r: [0, 30, 0], era: 6, group: "village", layer: "far", z: 3, words: STACK },
  { kind: "school", name: "학교", r: [90, 78, 12], era: 7, group: "village", layer: "back", poi: "visit" },
  { kind: "library", name: "책숲 도서관", r: [135, 90, 15], era: 7, group: "village", layer: "back", residents: 1, poi: "read" },
  { kind: "observatory", name: "별 보는 천문대", r: [72, 156, 12], era: 7, group: "village", layer: "back", residents: 1, poi: "stargaze" },
  { kind: "archive", name: "기록관", r: [105, 99, 6], era: 7, group: "village", layer: "back", poi: "visit" },
  { kind: "pagoda", name: "층층탑", r: [126, 78, 6], era: 7, group: "village", layer: "back", poi: "visit", words: RAISE },
  { kind: "station", name: "칙칙폭폭 기차역", r: [150, 186, 24], era: 8, group: "village", layer: "back", poi: "station", unique: true },
  { kind: "tower", name: "반짝 전파탑", r: [36, 144, 0], era: 8, group: "village", layer: "back", words: RAISE },
  { kind: "lab", name: "별빛 연구소", r: [165, 255, 30], era: 9, group: "village", layer: "back", residents: 2, poi: "lab" },
  { kind: "rocket", sprite: "launchpad", name: "별빛 로켓", r: [270, 570, 60], era: 9, group: "village", layer: "back", poi: "rocket", unique: true, words: MAKE },
  // 꾸미기
  { kind: "log", name: "통나무 의자", r: [3, 0, 0], era: 1, group: "deco", layer: "front", z: 70, poi: "log", words: MAKE },
  { kind: "signpost", name: "표지판", r: [3, 0, 0], era: 1, group: "deco", layer: "front", z: 64, words: RAISE },
  { kind: "deco-flowers", name: "꽃밭", r: [0, 0, 3], era: 2, group: "deco", layer: "front", z: 92, poi: "flowers", words: PLANT },
  { kind: "deco-fence", name: "나무 울타리", r: [3, 0, 0], era: 2, group: "deco", layer: "front", z: 92, words: RAISE },
  { kind: "deco-bench", name: "벤치", r: [6, 0, 0], era: 3, group: "deco", layer: "front", z: 88, poi: "bench", words: MAKE },
  { kind: "deco-lamp", name: "가로등", r: [3, 6, 0], era: 4, group: "deco", layer: "front", z: 64, words: RAISE },
  { kind: "deco-swing", name: "그네", r: [15, 0, 0], era: 4, group: "deco", layer: "front", z: 64, anim: 2, words: MAKE },
  { kind: "deco-pond", name: "작은 연못", r: [0, 18, 6], era: 5, group: "deco", layer: "front", z: 90, poi: "fish", words: DIG },
  { kind: "deco-telescope", name: "망원경", r: [12, 18, 0], era: 6, group: "deco", layer: "front", z: 66, poi: "stargaze", words: PUT },
  { kind: "deco-balloon", name: "열기구", r: [45, 0, 45], era: 8, group: "deco", layer: "sky", words: { verb: "띄워요", done: "띄웠어요", doing: "띄우는" } },
  // 자연
  { kind: "tree-round", name: "참나무", r: [0, 0, 6], era: 1, group: "nature", layer: "tree", words: PLANT },
  { kind: "tree-pine", name: "소나무", r: [0, 0, 6], era: 1, group: "nature", layer: "tree", words: PLANT },
  { kind: "sapling", name: "어린나무", r: [0, 0, 3], era: 1, group: "nature", layer: "front", z: 93, words: PLANT },
  { kind: "bush", name: "덤불", r: [0, 0, 3], era: 1, group: "nature", layer: "front", z: 94, words: PLANT },
  { kind: "grass", name: "풀숲", r: [0, 0, 3], era: 1, group: "nature", layer: "front", z: 96, words: PLANT },
  { kind: "wildflowers", name: "들꽃", r: [0, 0, 3], era: 1, group: "nature", layer: "front", z: 95, poi: "flowers", words: PLANT },
  { kind: "deco-mushroom", name: "버섯", r: [0, 0, 3], era: 1, group: "nature", layer: "front", z: 92, words: PLANT },
  { kind: "rock", name: "바위", r: [0, 3, 0], era: 1, group: "nature", layer: "front", z: 90, words: PUT },
  { kind: "boulder", name: "큰 바위", r: [0, 6, 0], era: 1, group: "nature", layer: "front", z: 90, words: PUT },
  { kind: "crystal", name: "반짝 수정", r: [0, 24, 0], era: 5, group: "nature", layer: "front", z: 90, words: PUT },
];

export const BUILD_ITEMS: TownItemDef[] = DEFS.map(({ r, ...d }) => ({
  ...d,
  sprite: d.sprite ?? (d.kind as TownSpriteId),
  z: d.z ?? LAYER_Z[d.layer],
  recipe: { wood: r[0], stone: r[1], food: r[2] },
}));

const ITEM_BY_KIND = new Map(BUILD_ITEMS.map((d) => [d.kind, d]));

export function itemDef(kind: string): TownItemDef | undefined {
  return ITEM_BY_KIND.get(kind);
}

export function wordsOf(def: TownItemDef): BuildWords {
  return def.words ?? BUILD;
}

/** 지은 것 하나의 너비(그림 픽셀) */
export function itemWidth(def: TownItemDef): number {
  return TOWN_SPRITES[def.sprite].w;
}

/**
 * 지은 것 하나를 이루는 그림(몸통과 덧그림: 발사대 위 로켓·풍차 날개)과 자리. x는 왼쪽 끝, y는 바닥선에서 그림 아래쪽까지.
 * 놓을 자리의 그림자와 짓기 목록의 작은 그림이 쓴다(마을에 그릴 때는 planTown이 같은 자리에 놓는다).
 */
export function itemParts(def: TownItemDef, x: number): { sprite: TownSpriteId; x: number; y: number }[] {
  const sp = TOWN_SPRITES[def.sprite];
  const parts: { sprite: TownSpriteId; x: number; y: number }[] = [{ sprite: def.sprite, x, y: def.layer === "sky" ? SKY_Y : 0 }];
  if (def.kind === "rocket") parts.push({ sprite: "rocket", x: x + Math.round((sp.w - TOWN_SPRITES.rocket.w) / 2), y: LAUNCH_DECK });
  if (def.kind === "windmill") {
    const blades = TOWN_SPRITES["windmill-blades"];
    parts.push({ sprite: "windmill-blades", x: x + WINDMILL_BLADES_OFFSET.x, y: sp.h - WINDMILL_BLADES_OFFSET.y - blades.h });
  }
  return parts;
}

/** 드는 재료를 모두 더한 수(마을 규모에 더해진다) */
export function recipeTotal(def: Pick<TownItemDef, "recipe">): number {
  return RESOURCES.reduce((n, r) => n + def.recipe[r], 0);
}

/** 드는 재료 가운데 0이 아닌 것만, 나무·돌·열매 차례로 */
export function recipeParts(def: Pick<TownItemDef, "recipe">): { res: Resource; n: number }[] {
  return RESOURCES.filter((r) => def.recipe[r] > 0).map((r) => ({ res: r, n: def.recipe[r] }));
}

/** 드는 재료를 읽기 좋게: "나무 9 · 열매 3" */
export function recipeText(def: Pick<TownItemDef, "recipe">): string {
  return recipeParts(def)
    .map((p) => `${RESOURCE_INFO[p.res].name} ${p.n}`)
    .join(" · ");
}

/** 다 짓기까지 망치질 몇 번(작은 것은 한 번, 큰 것은 여섯 번) */
export function buildSteps(def: TownItemDef): number {
  return Math.max(1, Math.min(6, Math.round(Math.sqrt(recipeTotal(def) / GATHER_YIELD))));
}

// ─── 기운·재료와 마을 상태 ──────────────────────────────────────────

/** 마을에 놓인 것 하나 */
export interface TownItem {
  id: number;
  kind: string;
  /** 왼쪽 끝 x(그림 픽셀, 들판 가운데가 0) */
  x: number;
}

/** 서버가 적어 둔 값: 맞힌 문제로 쌓인 XP, 숲에서 모은 재료와 그러느라 쓴 기운, 가장 크게 지었던 마을 규모 */
export interface TownLedger {
  xp: number;
  gathered: Recipe;
  energyUsed: number;
  peak: number;
}

/** 마을의 지금 상태(서버가 계산해 허브·레슨 위젯에 넘긴다) */
export interface TownState {
  items: TownItem[];
  /** 지금까지 받은 기운(처음 선물 + 문제를 맞혀 생긴 것) */
  income: number;
  /** 쓸 수 있는 기운(숲에서 한 번 모을 때 1씩 든다) */
  energy: number;
  /** 쓸 수 있는 재료(숲에서 모은 것 − 지금 서 있는 것들에 든 것) */
  materials: Recipe;
  /** 지금 서 있는 것들에 든 재료 수(마을 규모) */
  value: number;
  /** 가장 크게 지었던 마을 규모(허물어도 줄지 않는다) */
  peak: number;
  /** 열린 시대 번호(1 야생 숲 ~ 9 우주 시대) */
  era: number;
  /** 다시 자라는 중인 곳: 모은 곳(TownSource id) → 모은 시각(ms) */
  taken: Record<string, number>;
}

export function emptyRecipe(): Recipe {
  return { wood: 0, stone: 0, food: 0 };
}

/** 문제를 맞혀 모은 XP로 지금까지 받은 기운 */
export function townIncome(xp: number): number {
  return STARTER_ENERGY + Math.floor(safeInt(xp) / XP_PER_UNIT);
}

/** XP가 prev에서 next로 늘 때 새로 생긴 기운 */
export function energyGained(prevXp: number, nextXp: number): number {
  return Math.max(0, townIncome(nextXp) - townIncome(prevXp));
}

/** 놓인 것들에 든 재료(목록에 없는 것은 0) */
export function townCost(items: readonly Pick<TownItem, "kind">[]): Recipe {
  const out = emptyRecipe();
  for (const it of items) {
    const def = itemDef(it.kind);
    if (!def) continue;
    for (const r of RESOURCES) out[r] += def.recipe[r];
  }
  return out;
}

/** 놓인 것들에 든 재료 수(마을 규모) */
export function townValue(items: readonly Pick<TownItem, "kind">[]): number {
  const cost = townCost(items);
  return RESOURCES.reduce((n, r) => n + cost[r], 0);
}

export function townState(ledger: TownLedger, items: readonly TownItem[], taken: Readonly<Record<string, number>> = {}): TownState {
  const clean = items.filter((it) => itemDef(it.kind)).map((it) => ({ id: it.id, kind: it.kind, x: it.x }));
  const income = townIncome(ledger.xp);
  const cost = townCost(clean);
  const materials = emptyRecipe();
  for (const r of RESOURCES) materials[r] = Math.max(0, safeInt(ledger.gathered[r]) - cost[r]);
  const value = RESOURCES.reduce((n, r) => n + cost[r], 0);
  const peak = Math.max(safeInt(ledger.peak), value);
  const rest: Record<string, number> = {};
  for (const [id, at] of Object.entries(taken)) if (typeof at === "number" && Number.isFinite(at)) rest[id] = at;
  return {
    items: clean,
    income,
    energy: Math.max(0, income - safeInt(ledger.energyUsed)),
    materials,
    value,
    peak,
    era: tierOf(peak).tier,
    taken: rest,
  };
}

/** 다음 시대와 거기까지 더 지어야 할 규모(다 열었으면 null) */
export function nextTierOf(peak: number): { tier: TownTier; left: number } | null {
  const now = tierOf(peak);
  const next = TOWN_TIERS[now.tier] ?? null;
  return next ? { tier: next, left: Math.max(0, next.at - safeInt(peak)) } : null;
}

/** 지으려면 더 모아야 하는 재료(다 있으면 모두 0) */
export function shortOf(state: Pick<TownState, "materials">, def: Pick<TownItemDef, "recipe">): Recipe {
  const out = emptyRecipe();
  for (const r of RESOURCES) out[r] = Math.max(0, def.recipe[r] - state.materials[r]);
  return out;
}

/** 모자란 재료를 읽기 좋게: "나무 3 · 열매 1"(다 있으면 빈 문자열) */
export function shortText(short: Recipe): string {
  return RESOURCES.filter((r) => short[r] > 0)
    .map((r) => `${RESOURCE_INFO[r].name} ${short[r]}`)
    .join(" · ");
}

// ─── 야생 숲 ─────────────────────────────────────────────────────

const HOUR = 60 * 60 * 1000;

/** 콩이의 큰 나무(왼쪽 끝 x): 빈터 왼쪽에 처음부터 서 있는 콩이의 집. 옮기거나 허물 수 없다 */
export const BIGTREE_X = -72;
/** 처음부터 비어 있는 빈터(이 안에는 숲이 없다) */
export const CLEARING = { lo: -86, hi: 58 } as const;

/** 모을 수 있는 것: 나무(베어 넘긴다) · 바위·큰 바위(캔다) · 덤불(열매를 딴다) */
export type SourceKind = "tree" | "rock" | "boulder" | "bush";

/** 모아 오는 재료 */
export const SOURCE_RES: Record<SourceKind, Resource> = { tree: "wood", rock: "stone", boulder: "stone", bush: "food" };

/** 모은 뒤 다시 모을 수 있게 되기까지. 나무는 앞 절반은 그루터기, 뒤 절반은 어린나무다 */
export const REGROW_MS: Record<SourceKind, number> = { tree: 4 * HOUR, rock: 2 * HOUR, boulder: 2 * HOUR, bush: 1 * HOUR };
/** 가장 오래 걸리는 다시 자라기(이보다 오래된 기록은 볼 필요가 없다) */
export const MAX_REGROW_MS = Math.max(...Object.values(REGROW_MS));

/** 모으는 말: 베면·캐면·따면 */
export const GATHER_WORDS: Record<SourceKind, { when: string; doing: string; done: string }> = {
  tree: { when: "베면", doing: "베는", done: "베었어요" },
  rock: { when: "캐면", doing: "캐는", done: "캤어요" },
  boulder: { when: "캐면", doing: "캐는", done: "캤어요" },
  bush: { when: "따면", doing: "따는", done: "땄어요" },
};

/** 모을 수 있는 짓기 목록의 것(심은 나무·덤불, 놓은 바위) */
const SOURCE_OF: Partial<Record<string, SourceKind>> = { "tree-round": "tree", "tree-pine": "tree", bush: "bush", rock: "rock", boulder: "boulder" };

export function sourceOfKind(kind: string): SourceKind | undefined {
  return SOURCE_OF[kind];
}

/** 숲에 처음부터 있는 것 */
export type WildKind = "tree-round" | "tree-pine" | "bush" | "rock" | "boulder" | "grass" | "wildflowers" | "deco-mushroom" | "crystal";

export interface WildThing {
  /** 늘 같은 이름(모은 기록이 이 이름으로 남는다): "wild-l-tree-3", "wild-r-bush-2" */
  id: string;
  kind: WildKind;
  /** 왼쪽 끝 x */
  x: number;
  z: number;
  layer: "tree" | "front";
  name: string;
  source?: SourceKind;
}

const WILD_NAMES: Record<WildKind, string> = {
  "tree-round": "참나무",
  "tree-pine": "소나무",
  bush: "열매 덤불",
  rock: "바위",
  boulder: "큰 바위",
  grass: "풀숲",
  wildflowers: "들꽃",
  "deco-mushroom": "버섯",
  crystal: "반짝 수정",
};

/** 숲 앞쪽(주민보다 앞)에 놓이는 것: 정해진 차례로 되풀이된다 */
const WILD_FRONT: WildKind[] = ["bush", "rock", "grass", "boulder", "bush", "wildflowers", "rock", "bush", "deco-mushroom", "boulder", "grass", "bush", "rock", "crystal"];

const wildCache = new Map<number, WildThing[]>();

/**
 * 사용자의 숲(seed로만 정해지므로 서버와 브라우저가 같은 숲을 그린다). 빈터(CLEARING) 바깥부터 들판 끝까지
 * 뒤쪽에는 나무가 촘촘히, 앞쪽에는 덤불·바위·풀·들꽃이 띄엄띄엄 있다.
 */
export function planWild(seed: number): WildThing[] {
  const key = Math.abs(Math.floor(seed)) || 1;
  const cached = wildCache.get(key);
  if (cached) return cached;
  const out: WildThing[] = [];
  for (const dir of [-1, 1] as const) {
    const side = dir < 0 ? "l" : "r";
    const edge = dir < 0 ? -CLEARING.lo : CLEARING.hi;
    let pos = edge + 2;
    for (let i = 0; ; i++) {
      const kind: WildKind = townHash(i * 2 + (dir < 0 ? 0 : 1), key, 21) < 0.5 ? "tree-pine" : "tree-round";
      const w = TOWN_SPRITES[kind].w;
      if (pos + w > LAND_HALF) break;
      out.push({ id: `wild-${side}-tree-${i}`, kind, x: dir < 0 ? -pos - w : pos, z: 40 + (i % 3) * 2, layer: "tree", name: WILD_NAMES[kind], source: "tree" });
      pos += 8 + Math.floor(townHash(i, key, 42 + dir) * 6);
    }
    pos = edge + 4;
    for (let i = 0; ; i++) {
      const kind = WILD_FRONT[(i + (dir < 0 ? 0 : 7) + key) % WILD_FRONT.length];
      const w = TOWN_SPRITES[kind].w;
      if (pos + w > LAND_HALF) break;
      const source = SOURCE_OF[kind];
      out.push({ id: `wild-${side}-${kind}-${i}`, kind, x: dir < 0 ? -pos - w : pos, z: 90 + (i % 4) * 2, layer: "front", name: WILD_NAMES[kind], ...(source ? { source } : {}) });
      pos += w + 6 + Math.floor(townHash(i, key, 52 + dir) * 9);
    }
  }
  if (wildCache.size > 200) wildCache.clear();
  wildCache.set(key, out);
  return out;
}

/** 놓인 것에 가려 치워진 숲의 것: 놓인 것과 겹치고, 같은 층이거나 그보다 앞에 서 있던 것(하늘의 것은 가리지 않는다) */
export function wildHidden(w: WildThing, items: readonly TownItem[]): boolean {
  const lo = w.x;
  const hi = w.x + TOWN_SPRITES[w.kind].w;
  for (const it of items) {
    const def = itemDef(it.kind);
    if (!def || def.layer === "sky") continue;
    const [a, b] = spanOf(def, it.x);
    if (lo < b && a < hi && (def.layer === w.layer || w.z > def.z)) return true;
  }
  return false;
}

/** 모을 수 있는 곳 하나 */
export interface TownSource {
  /** 마을 그림 id: 숲의 것은 "wild-l-tree-3", 심은 것은 "item-12" */
  id: string;
  kind: SourceKind;
  res: Resource;
  name: string;
  /** 서서 일하는 자리(마을 x, 마을 가운데 쪽)와 바라보는 곳(가운데) */
  x: number;
  face: number;
  /** 다시 모을 수 있는 시각(ms). now보다 이르면 지금 모을 수 있다 */
  readyAt: number;
  /** 모은 시각(다시 자라는 중일 때) */
  takenAt: number | null;
}

/** 모은 뒤 지난 시간으로 본 모습: ready 다 자람 · stump 그루터기 · sapling 어린나무 · bare 열매 없는 덤불 · rubble 돌 부스러기 */
export type SourceLook = "ready" | "stump" | "sapling" | "bare" | "rubble";

export function sourceLook(kind: SourceKind, takenAt: number | null, now: number): SourceLook {
  if (takenAt === null) return "ready";
  const t = now - takenAt;
  if (!(t < REGROW_MS[kind])) return "ready";
  if (kind === "tree") return t < REGROW_MS.tree / 2 ? "stump" : "sapling";
  return kind === "bush" ? "bare" : "rubble";
}

/**
 * 마을에서 모을 수 있는 곳 전부: 가려지지 않은 숲의 나무·바위·덤불과, 심은 나무·덤불·놓은 바위.
 * 짓는 중인 것(skip)은 뺀다. 서버는 모으기를 받기 전에 이 목록으로 다시 확인한다.
 */
export function townSources(input: {
  seed: number;
  items: readonly TownItem[];
  taken: Readonly<Record<string, number>>;
  skip?: ReadonlySet<number>;
}): TownSource[] {
  const out: TownSource[] = [];
  const add = (id: string, kind: SourceKind, name: string, x: number, w: number) => {
    const c = x + w / 2;
    const at = input.taken[id];
    const takenAt = typeof at === "number" && Number.isFinite(at) ? at : null;
    // 마을 가운데 쪽에 서서 일한다(나무는 밑동 곁, 바위·덤불은 바로 옆)
    const toward = c < 0 ? 1 : -1;
    const stand = kind === "tree" ? c + toward * 5 : toward > 0 ? x + w + 2 : x - 2;
    out.push({ id, kind, res: SOURCE_RES[kind], name, x: Math.round(stand), face: Math.round(c), readyAt: takenAt === null ? 0 : takenAt + REGROW_MS[kind], takenAt });
  };
  for (const w of planWild(input.seed)) {
    if (!w.source || wildHidden(w, input.items)) continue;
    add(w.id, w.source, w.name, w.x, TOWN_SPRITES[w.kind].w);
  }
  for (const it of input.items) {
    const kind = SOURCE_OF[it.kind];
    const def = itemDef(it.kind);
    if (!kind || !def || input.skip?.has(it.id)) continue;
    add(itemPropId(it.id), kind, def.name, it.x, itemWidth(def));
  }
  return out;
}

/** 모을 수 없는 까닭 */
export type GatherProblem = "missing" | "resting" | "energy";

export const GATHER_PROBLEM_TEXT: Record<GatherProblem, string> = {
  missing: "거기에는 이제 모을 것이 없어요.",
  resting: "아직 다시 자라는 중이에요. 조금 뒤에 다시 와요!",
  energy: "기운이 없어요. 문제를 맞히면 기운이 생겨요!",
};

/** 이 곳(id)에서 지금 모을 수 있는가: 모을 수 있으면 그곳을, 아니면 까닭을 돌려준다(서버와 허브가 같은 규칙으로 본다) */
export function checkGather(
  state: Pick<TownState, "items" | "taken" | "energy">,
  seed: number,
  id: string,
  now: number
): { ok: true; source: TownSource } | { ok: false; problem: GatherProblem } {
  const source = townSources({ seed, items: state.items, taken: state.taken }).find((x) => x.id === id);
  if (!source) return { ok: false, problem: "missing" };
  if (source.readyAt > now) return { ok: false, problem: "resting" };
  if (state.energy < 1) return { ok: false, problem: "energy" };
  return { ok: true, source };
}

/** 모을 곳 id 꼴: 숲의 것("wild-l-tree-3")이나 심은 것("item-12") */
export const SOURCE_ID_RE = /^(wild-[lr]-[a-z-]{3,16}-\d{1,3}|item-\d{1,9})$/;

/** 한 번 모은 것을 읽기 좋게: "나무 +3" */
export function gatherText(res: Resource): string {
  return `${RESOURCE_INFO[res].name} +${GATHER_YIELD}`;
}

// ─── 놓을 자리 ────────────────────────────────────────────────────

/** 놓을 수 없는 까닭 */
export type PlaceProblem = "unknown" | "locked" | "unique" | "full" | "bounds" | "overlap" | "cost";

export const PLACE_PROBLEM_TEXT: Record<PlaceProblem, string> = {
  unknown: "지을 수 없는 것이에요.",
  locked: "아직 열리지 않은 시대의 것이에요.",
  unique: "마을에 하나만 지을 수 있어요.",
  full: `마을에는 ${MAX_ITEMS}개까지 놓을 수 있어요. 무언가를 허물고 놓아 주세요.`,
  bounds: "마을 끝 바깥에는 놓을 수 없어요.",
  overlap: "다른 것과 겹쳐요. 빈자리에 놓아 주세요.",
  cost: "재료가 모자라요. 숲에서 나무·돌·열매를 모아 와요.",
};

function spanOf(def: TownItemDef, x: number): [number, number] {
  return [x, x + itemWidth(def)];
}

/** 콩이의 큰 나무가 막는 층(성·성벽, 나무, 건물). 앞쪽 소품·하늘의 것은 큰 나무 앞에 놓을 수 있다 */
const BIGTREE_BLOCKS = new Set<TownLayer>(["far", "tree", "back"]);
const BIGTREE_SPAN: [number, number] = [BIGTREE_X, BIGTREE_X + 34];

/** 들판 안이고 같은 층의 다른 것·콩이의 큰 나무와 겹치지 않는가(옮길 때는 옮기는 것 자신을 뺀다) */
export function fitProblem(items: readonly TownItem[], kind: string, x: number, ignore?: number): "unknown" | "bounds" | "overlap" | null {
  const def = itemDef(kind);
  if (!def) return "unknown";
  if (!Number.isInteger(x)) return "bounds";
  const [lo, hi] = spanOf(def, x);
  if (lo < -LAND_HALF || hi > LAND_HALF) return "bounds";
  if (BIGTREE_BLOCKS.has(def.layer) && lo < BIGTREE_SPAN[1] && BIGTREE_SPAN[0] < hi) return "overlap";
  for (const it of items) {
    if (it.id === ignore) continue;
    const other = itemDef(it.kind);
    if (!other || other.layer !== def.layer) continue;
    const [a, b] = spanOf(other, it.x);
    if (lo < b && a < hi) return "overlap";
  }
  return null;
}

/** 새로 놓을 수 있는가 */
export function placeProblem(state: TownState, kind: string, x: number): PlaceProblem | null {
  const def = itemDef(kind);
  if (!def) return "unknown";
  if (def.era > state.era) return "locked";
  if (def.unique && state.items.some((it) => it.kind === kind)) return "unique";
  if (state.items.length >= MAX_ITEMS) return "full";
  const fit = fitProblem(state.items, kind, x);
  if (fit) return fit;
  if (RESOURCES.some((r) => def.recipe[r] > state.materials[r])) return "cost";
  return null;
}

/**
 * x(왼쪽 끝)에 놓을 수 없으면 SNAP 안에서 가장 가까운 빈자리(왼쪽 끝 x)를 찾는다. 없으면 null.
 * 빈자리 후보는 x 자신, 들판 양 끝, 같은 층 다른 것들과 콩이의 큰 나무 바로 옆이다.
 */
export function snapX(items: readonly TownItem[], kind: string, x: number, ignore?: number): number | null {
  const def = itemDef(kind);
  if (!def) return null;
  const w = itemWidth(def);
  const want = Math.round(x);
  const cands = new Set<number>([want, -LAND_HALF, LAND_HALF - w]);
  if (BIGTREE_BLOCKS.has(def.layer)) {
    cands.add(BIGTREE_SPAN[1]);
    cands.add(BIGTREE_SPAN[0] - w);
  }
  for (const it of items) {
    if (it.id === ignore) continue;
    const other = itemDef(it.kind);
    if (!other || other.layer !== def.layer) continue;
    cands.add(it.x + itemWidth(other));
    cands.add(it.x - w);
  }
  let best: number | null = null;
  for (const c of cands) {
    if (Math.abs(c - want) > SNAP) continue;
    if (fitProblem(items, kind, c, ignore)) continue;
    if (best === null || Math.abs(c - want) < Math.abs(best - want)) best = c;
  }
  return best;
}

// ─── 마을 그리기 ──────────────────────────────────────────────────

/** 마을에 놓이는 그림 하나 */
export interface TownProp {
  /** 그림 id(지은 것은 "item-12", 덧그림은 "item-12-blades" 처럼 붙인다) */
  id: string;
  sprite: TownSpriteId;
  /** 왼쪽 끝 x(그림 픽셀, 들판 가운데가 0) */
  x: number;
  /** 바닥선에서 그림 아래쪽까지(서 있으면 0) */
  y: number;
  /** 겹치는 순서(클수록 앞). 주민은 VILLAGER_Z에 선다 */
  z: number;
  /** 그릴 칸 */
  frame: number;
  /** 밤에 겹쳐 그릴 불빛 칸(없으면 null) */
  lit: number | null;
  /** 움직이는 칸 수(1이면 멈춘 그림) */
  anim: number;
  /** 굴뚝 연기가 오르는 곳(마을 x, y) */
  smoke?: { x: number; y: number };
  /** 이름(이름표·완공 축하에 쓴다) */
  name?: string;
  /** 이 그림이 속한 지은 것(TownItem id). 옮기기·허물기에서 고른다 */
  item?: number;
  /** 지은 것의 종류(TownItemDef kind). 덧그림(풍차 날개·로켓·재료 더미)에는 없다 */
  kind?: string;
  /** 다 지은 것(새로 생기면 완공 축하를 한다) */
  done?: boolean;
  /** 집·가게처럼 건물 수에 넣는다 */
  building?: boolean;
  /**
   * 짓는 중: 진행(0~1), 아래에서부터 올린 줄 수, 비계 발판 높이(0이면 비계 없음).
   * 낮은 것(SCAFFOLD_MIN_H 미만)은 비계 없이 바닥에서만 짓는다.
   */
  site?: { pct: number; rows: number; deck: number };
}

/** 주민이 서는 깊이: 건물(58~62)보다 앞, 꽃·울타리·바위(88~)보다 뒤 */
export const VILLAGER_Z = 80;

/** 주민이 들르는 곳 */
export interface TownPoi {
  /** 마을이 바뀌어도 바뀌지 않는 이름 */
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
  label: string;
}

/** 짓는 중인 것 하나 */
export interface TownSite {
  /** 짓는 그림(TownProp id) */
  id: string;
  item: number;
  name: string;
  /** 보이는 진행(0~1) */
  pct: number;
  /** 다 짓기까지 망치질 수와 이미 한 수 */
  steps: number;
  done: number;
  /** 공사장 가운데(마을 x) */
  x: number;
  /** 일하는 자리(TownPoi key) */
  spots: string[];
}

export interface TownVillager {
  id: number;
  name: string;
  /** 콩 종류(그림 시트의 줄). 주인공 콩이는 HERO_ROW */
  bean: number;
  /** 주인공 콩이(처음부터 들판에 있던 주민) */
  hero: boolean;
  /** 처음 자리 */
  x: number;
  /** 밤에 돌아가는 집 문(마을 x). 집 없는 콩이는 쉼터 */
  homeX: number;
  /** 가장 좋아하는 일(TownPoi key, 없으면 빈 문자열) */
  job: string;
  /** 밤에도 모닥불 곁에 남는다 */
  nightOwl: boolean;
}

/** 들판의 동물 */
export type CritterKind = "rabbit" | "bird" | "butterfly" | "firefly";

export interface TownCritter {
  id: string;
  kind: CritterKind;
  /** 그림 줄(색) */
  variant: number;
  /** 처음 자리(마을 x) */
  x: number;
  /** 바닥선에서 높이(새는 나무 꼭대기, 나비·반딧불은 공중) */
  y: number;
  /** 돌아다니는 범위(마을 x) */
  lo: number;
  hi: number;
  /** 새가 앉은 나무(TownPerch id) */
  perch?: string;
}

/** 새가 앉는 나무 꼭대기 */
export interface TownPerch {
  id: string;
  x: number;
  y: number;
}

export interface TownPlan {
  tier: TownTier;
  nextTier: TownTier | null;
  /** 아직 아무것도 짓지 않은 야생 숲 */
  empty: boolean;
  /** 지을 수 있는 땅(그림 픽셀) */
  land: { lo: number; hi: number };
  /** 마을 전체 너비(그림 픽셀, 짝수) */
  width: number;
  /** 가장 높은 그림 위로 여유를 둔 마을 높이(그림 픽셀) */
  height: number;
  season: Season;
  night: boolean;
  props: TownProp[];
  /** 친구들이 모이는 곳: 첫 모닥불 가운데(없으면 들판 가운데) */
  campfireX: number;
  /** 콩이의 집(큰 나무) 문 */
  heroHome: number;
  villagers: TownVillager[];
  pois: TownPoi[];
  sites: TownSite[];
  critters: TownCritter[];
  perches: TownPerch[];
  /** 모을 수 있는 곳(숲과 심은 것). 다시 자라는 중인 곳도 들어 있다(readyAt) */
  sources: TownSource[];
  population: number;
  buildings: number;
  /** 기차역이 있으면 들판 끝에서 끝까지 철길이 깔리고 가끔 기차가 지나간다 */
  rails: boolean;
  /** 다 만든 별빛 로켓(TownProp id). 가끔 하늘로 날아올랐다 새 로켓이 선다 */
  rocket: string | null;
}

/** 마을을 그리는 데 필요한 것 */
export interface TownInput {
  items: readonly TownItem[];
  /** 이번에 놓아서 짓는 중인 것: TownItem id → 한 망치질 수(buildSteps에 닿으면 다 지은 것) */
  building?: Readonly<Record<number, number>>;
  /** 열린 시대 번호 */
  era: number;
  now: number;
  /** 사용자마다 조금씩 다른 마을(친구 이름·색)을 만드는 수 */
  seed: number;
  /** 주인공 이름(비우면 "콩이") */
  heroName?: string;
  /** 다시 자라는 중인 곳: 모은 곳(TownSource id) → 모은 시각(ms). 지금 모으는 중인 곳은 빼고 넘긴다(아직 서 있다) */
  taken?: Readonly<Record<string, number>>;
}

/** 다시 자라는 중인 모습을 그릴 그림(그루터기·어린나무·돌 부스러기). 원래 그림 가운데에 놓는다 */
const LOOK_SPRITE: Partial<Record<SourceLook, TownSpriteId>> = { stump: "stump", sapling: "sapling", rubble: "rubble" };

function lookPlacement(sprite: TownSpriteId, x: number, look: SourceLook): { sprite: TownSpriteId; x: number } {
  const to = LOOK_SPRITE[look];
  if (!to) return { sprite, x };
  return { sprite: to, x: Math.round(x + (TOWN_SPRITES[sprite].w - TOWN_SPRITES[to].w) / 2) };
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

/** 집·가게가 아닌 것(건물 수에 넣지 않는다) */
const NOT_BUILDINGS = new Set<string>(["campfire", "woodpile", "beanfield", "bridge", "tower", "rocket", "wall", "gate"]);

/** 지은 것 하나의 그림 id */
export const itemPropId = (id: number) => `item-${id}`;

export function planTown(input: TownInput): TownPlan {
  const seed = Math.abs(Math.floor(input.seed)) || 1;
  const season = seasonAt(input.now);
  const night = isNightAt(input.now);
  const seasonFrame = SEASONS.indexOf(season);
  const snowy = season === "winter";
  const tier = TOWN_TIERS[Math.max(1, Math.min(TOWN_TIERS.length, Math.floor(input.era) || 1)) - 1];
  const heroName = sanitizeHeroName(input.heroName ?? "") || DEFAULT_HERO_NAME;
  const items = [...input.items].filter((it) => itemDef(it.kind)).sort((a, b) => a.id - b.id);

  const props: TownProp[] = [];
  const pois: TownPoi[] = [];
  const sites: TownSite[] = [];
  const homes: { id: number; name: string; door: number; residents: number }[] = [];
  const perches: TownPerch[] = [];
  const bushes: number[] = [];
  const flowers: number[] = [];
  let campfireX: number | null = null;
  let rails = false;
  let rocket: string | null = null;

  const put = (
    id: string,
    sprite: TownSpriteId,
    x: number,
    opts: Partial<Pick<TownProp, "y" | "z" | "frame" | "name" | "building" | "anim" | "done" | "item" | "kind">> & { site?: number } = {}
  ): TownProp => {
    const sp = TOWN_SPRITES[sprite];
    const finished = opts.site === undefined || opts.site >= 1;
    const y = opts.y ?? 0;
    const frame = SEASONAL.has(sprite) ? seasonFrame : (opts.frame ?? (sp.frames === 3 && snowy ? 1 : 0));
    const prop: TownProp = {
      id,
      sprite,
      x: Math.round(x),
      y,
      z: opts.z ?? 60,
      frame: finished ? frame : 0,
      lit: finished && LIT.has(sprite) ? (sprite === "bigtree" ? 4 : 2) : null,
      anim: finished ? (opts.anim ?? 1) : 1,
      name: opts.name,
      item: opts.item,
      kind: opts.kind,
      done: finished ? opts.done : false,
      building: finished ? opts.building : false,
    };
    if (!finished) {
      const pct = clamp01(opts.site!);
      const rows = pct > 0 ? Math.max(1, Math.floor(pct * sp.h)) : 0;
      prop.site = { pct, rows, deck: sp.h >= SCAFFOLD_MIN_H ? Math.min(sp.h - 2, rows) : 0 };
    }
    const chimney = CHIMNEYS[sprite];
    if (chimney && finished) prop.smoke = { x: prop.x + chimney[0], y: y + sp.h - chimney[1] };
    props.push(prop);
    return prop;
  };
  const widthOf = (p: TownProp) => TOWN_SPRITES[p.sprite].w;
  const doorOf = (p: TownProp) => p.x + (DOORS[p.sprite] ?? widthOf(p) / 2);
  const centerOf = (p: TownProp) => p.x + widthOf(p) / 2;

  const taken = input.taken ?? {};
  const takenAt = (id: string): number | null => {
    const at = taken[id];
    return typeof at === "number" && Number.isFinite(at) ? at : null;
  };
  const siteItems = new Set<number>();

  for (const it of items) {
    const def = itemDef(it.kind)!;
    const id = itemPropId(it.id);
    const steps = buildSteps(def);
    const doneSteps = input.building?.[it.id];
    const site = doneSteps === undefined || doneSteps >= steps ? undefined : Math.max(0, doneSteps) / steps;
    if (site !== undefined) siteItems.add(it.id);
    const sky = def.layer === "sky";
    // 심은 나무·덤불, 놓은 바위도 숲처럼 모을 수 있다: 모은 뒤에는 그루터기·어린나무·돌 부스러기·열매 없는 덤불로 보인다
    const srcKind = sourceOfKind(def.kind);
    const look: SourceLook = srcKind && site === undefined ? sourceLook(srcKind, takenAt(id), input.now) : "ready";
    const at = lookPlacement(def.sprite, it.x, look);
    const p = put(id, at.sprite, at.x, {
      y: sky ? SKY_Y : 0,
      z: def.z,
      // 다시 자라는 중에는 그림 이름(그루터기·어린나무·돌 부스러기·덤불)으로 부른다
      name: look === "ready" ? def.name : undefined,
      item: it.id,
      kind: def.kind,
      done: true,
      building: !NOT_BUILDINGS.has(def.kind) && def.group !== "deco" && def.group !== "nature",
      anim: def.anim,
      frame: def.anim ? 0 : undefined,
      site,
    });
    if (def.kind === "rocket") {
      // 발사대 위에 로켓이 선다(짓는 중이면 로켓도 함께 올라간다)
      const rw = TOWN_SPRITES.rocket.w;
      const ship = put(`${id}-ship`, "rocket", p.x + Math.round((widthOf(p) - rw) / 2), {
        y: LAUNCH_DECK,
        z: p.z + 1,
        name: def.name,
        item: it.id,
        site,
      });
      if (!ship.site) rocket = ship.id;
    }
    if (def.kind === "windmill" && !p.site) {
      put(`${id}-blades`, "windmill-blades", p.x + WINDMILL_BLADES_OFFSET.x, {
        y: TOWN_SPRITES.windmill.h - WINDMILL_BLADES_OFFSET.y - TOWN_SPRITES["windmill-blades"].h,
        z: p.z + 1,
        anim: 2,
        frame: 0,
        item: it.id,
      });
    }
    if (p.site) {
      // 공사장: 양옆 바닥에서 망치질하는 자리, 비계가 있으면 지금 올린 줄 위에 올라서는 자리, 옆에 쌓아 둔 재료
      const mid = centerOf(p);
      const spots: string[] = [];
      const spot = (suffix: string, x: number, kind: PoiKind, y?: number) => {
        const key = `${id}:site-${suffix}`;
        pois.push({ key, kind, x: Math.round(x), y, face: mid, enter: false, act: "work", label: def.name });
        spots.push(key);
      };
      spot("l", p.x - 2, "build");
      spot("r", p.x + widthOf(p) + 2, "build");
      if (p.site.deck > 0) spot("top", mid, "scaffold", p.site.deck);
      if (!sky) {
        // 옆에 쌓아 둔 재료: 가장 많이 드는 것은 오른쪽, 그다음 것은 왼쪽(재료 더미 칸은 나무·돌·열매 차례)
        const pileW = TOWN_SPRITES["site-piles"].w;
        const kinds = recipeParts(def).sort((a, b) => b.n - a.n);
        if (kinds[0]) put(`${id}-pile`, "site-piles", p.x + widthOf(p) - 3, { z: 74, frame: RESOURCES.indexOf(kinds[0].res), item: it.id });
        if (kinds[1] && recipeTotal(def) >= 30) put(`${id}-pile2`, "site-piles", p.x - pileW + 3, { z: 74, frame: RESOURCES.indexOf(kinds[1].res), item: it.id });
      }
      sites.push({ id, item: it.id, name: def.name, pct: p.site.pct, steps, done: Math.max(0, doneSteps ?? 0), x: Math.round(mid), spots });
      continue;
    }
    if (srcKind === "bush" && look === "ready") put(`${id}-berries`, "berries", it.x, { z: def.z + 1, item: it.id });
    if (def.residents) homes.push({ id: it.id, name: def.name, door: doorOf(p), residents: def.residents });
    if (def.layer === "tree" && look === "ready") perches.push({ id, x: Math.round(centerOf(p)), y: TOWN_SPRITES[def.sprite].h - 1 });
    if (def.kind === "bush" || def.kind === "grass") bushes.push(Math.round(centerOf(p)));
    const c = centerOf(p);
    const key = (suffix: string) => `${id}:${suffix}`;
    switch (def.poi) {
      case "fire":
        if (campfireX === null) campfireX = c;
        pois.push({ key: key("fire-l"), kind: "fire", x: c - 11, face: c, enter: false, act: "idle", label: def.name });
        pois.push({ key: key("fire-r"), kind: "fire", x: c + 11, face: c, enter: false, act: "idle", label: def.name });
        break;
      case "log":
        pois.push({ key: key("log-1"), kind: "log", x: p.x + 3, y: 3, face: c, enter: false, act: "sit", label: def.name });
        pois.push({ key: key("log-2"), kind: "log", x: p.x + 9, y: 3, face: c, enter: false, act: "sit", label: def.name });
        break;
      case "bench":
        pois.push({ key: key("bench"), kind: "bench", x: p.x + 6, y: 3, enter: false, act: "sit", label: def.name });
        break;
      case "board":
        pois.push({ key: key("board"), kind: "board", x: c, enter: false, act: "idle", label: def.name });
        break;
      case "chop":
        pois.push({ key: key("chop"), kind: "chop", x: c + 1, enter: false, act: "work", label: def.name });
        break;
      case "well":
        pois.push({ key: key("well"), kind: "well", x: c + 8, enter: false, act: "work", label: def.name });
        break;
      case "farm":
        pois.push({ key: key("farm-l"), kind: "farm", x: c - 5, enter: false, act: "work", label: def.name });
        pois.push({ key: key("farm-r"), kind: "farm", x: c + 5, enter: false, act: "work", label: def.name });
        break;
      case "shop":
        pois.push({ key: key("shop"), kind: "shop", x: c, enter: false, act: "idle", label: def.name });
        break;
      case "flowers":
        flowers.push(Math.round(c));
        pois.push({ key: key("flowers"), kind: "flowers", x: Math.round(c), enter: false, act: "idle", when: "day", label: def.name });
        break;
      case "bakery":
      case "inn":
      case "read":
      case "lab":
      case "visit":
        pois.push({ key: key(def.poi), kind: def.poi, x: doorOf(p), enter: true, act: "idle", label: def.name });
        if (def.kind === "forge") pois.push({ key: key("anvil"), kind: "chop", x: p.x + 24, enter: false, act: "work", label: def.name });
        break;
      case "station":
        rails = true;
        pois.push({ key: key("station"), kind: "station", x: doorOf(p) + 8, enter: false, act: "idle", label: def.name });
        break;
      case "rocket":
        pois.push({ key: key("rocket"), kind: "rocket", x: p.x - 3, face: c, enter: false, act: "idle", when: "day", label: def.name });
        break;
      case "stargaze":
        pois.push({ key: key("stargaze"), kind: "stargaze", x: c + 7, enter: false, act: "idle", when: "night", label: def.name });
        if (def.kind === "observatory") pois.push({ key: key("read"), kind: "read", x: doorOf(p), enter: true, act: "idle", when: "day", label: def.name });
        break;
      case "fish":
        pois.push({ key: key("fish"), kind: "fish", x: p.x - 2, enter: false, act: "work", when: "day", label: def.name });
        break;
    }
  }

  // 콩이의 큰 나무(처음부터 있다): 나무 구멍이 콩이의 집이고, 모닥불이 생기기 전에는 큰 나무 그늘에서 쉰다
  const bigtree = put("bigtree", "bigtree", BIGTREE_X, { z: 56, name: `${heroName}의 큰 나무` });
  const heroHome = Math.round(doorOf(bigtree));
  pois.push({ key: "hero-home", kind: "home", x: heroHome, enter: true, act: "idle", label: bigtree.name! });
  const restX = campfireX !== null ? Math.round(campfireX) - 16 : heroHome + 22;
  pois.push({ key: "hero-rest", kind: "rest", x: restX, face: campfireX ?? undefined, enter: false, act: "sit", label: campfireX !== null ? "모닥불 곁" : "큰 나무 그늘" });

  // 야생 숲: 놓은 것에 가린 곳만 치워지고 나머지는 늘 제자리다. 모은 곳은 다시 자라는 동안 그루터기·어린나무·돌 부스러기가 된다
  for (const w of planWild(seed)) {
    if (wildHidden(w, items)) continue;
    const look: SourceLook = w.source ? sourceLook(w.source, takenAt(w.id), input.now) : "ready";
    const at = lookPlacement(w.kind, w.x, look);
    const p = put(w.id, at.sprite, at.x, { z: w.z, name: look === "ready" ? w.name : undefined });
    const c = Math.round(centerOf(p));
    if (w.source === "bush" && look === "ready") put(`${w.id}-berries`, "berries", w.x, { z: w.z + 1 });
    if (w.layer === "tree" && look === "ready") perches.push({ id: w.id, x: c, y: TOWN_SPRITES[w.kind].h - 1 });
    if (w.kind === "bush" || w.kind === "grass") bushes.push(c);
    if (w.kind === "wildflowers") {
      flowers.push(c);
      pois.push({ key: w.id, kind: "flowers", x: c, enter: false, act: "idle", when: "day", label: w.name });
    }
  }
  const sources = townSources({ seed, items, taken, skip: siteItems });

  const width = (LAND_HALF + EDGE) * 2;
  const half = width / 2;

  // 동물: 숲의 덤불·풀숲 곁에서 토끼가 놀고(덤불·풀숲을 심으면 늘어난다), 나무 꼭대기에 새가, 들꽃 둘레에 나비가 찾아온다.
  // 밤에는 토끼·나비가 숨고, 나무·꽃 둘레에 반딧불이 뜬다(겨울엔 나비·반딧불이 없다)
  const critters: TownCritter[] = [];
  const lim = (x: number) => Math.max(-half + 8, Math.min(half - 8, x));
  const rabbitHomes = [Math.round((townHash(1, seed, 91) - 0.5) * 60), ...[...bushes].sort((a, b) => Math.abs(a) - Math.abs(b))];
  const rabbits = Math.min(3, 1 + Math.floor(bushes.length / 3));
  for (let i = 0; i < rabbits; i++) {
    const home = rabbitHomes[i === 0 ? 0 : Math.min(rabbitHomes.length - 1, i * 3)];
    critters.push({ id: `rabbit-${i}`, kind: "rabbit", variant: townHash(i, seed, 91) < 0.5 ? 0 : 1, x: lim(home), y: 0, lo: lim(home - 26), hi: lim(home + 26) });
  }
  const birdTrees = [...perches].sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  const birds = Math.min(3, birdTrees.length);
  for (let i = 0; i < birds; i++) {
    const t = birdTrees[Math.floor((i * birdTrees.length) / birds)];
    critters.push({ id: `bird-${i}`, kind: "bird", variant: i % 2, x: t.x, y: t.y, lo: -half + 4, hi: half - 4, perch: t.id });
  }
  if (season !== "winter") {
    const anchors = [...flowers].sort((a, b) => Math.abs(a) - Math.abs(b));
    const flies = Math.min(3, anchors.length);
    for (let i = 0; i < flies; i++) {
      const a = anchors[i];
      critters.push({ id: `butterfly-${i}`, kind: "butterfly", variant: i % 2, x: lim(a), y: 10 + i * 3, lo: lim(a - 18), hi: lim(a + 18) });
    }
    if (night) {
      const glow = [...flowers, ...perches.map((p) => p.x)].sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, 4);
      glow.forEach((x, i) => {
        critters.push({ id: `firefly-${i}`, kind: "firefly", variant: 0, x: lim(x), y: 6 + Math.round(townHash(i, seed, 95) * 16), lo: lim(x - 12), hi: lim(x + 12) });
      });
    }
  }

  // 주민: 콩이 하나에서 시작해(콩이는 큰 나무에 산다), 다 지은 집마다 정해진 수만큼 새 친구가 이사 온다.
  // 앞쪽 주민부터 공사장 일자리를 맡고, 나머지는 마을 일을 하거나 쉰다.
  const residents = homes.reduce((n, h) => n + h.residents, 0);
  const population = Math.min(MAX_VILLAGERS, 1 + residents);
  const homeSlots: number[] = [];
  homes.forEach((h) => {
    for (let k = 0; k < h.residents; k++) homeSlots.push(Math.round(h.door));
  });
  // 새로 놓은 것부터 짓는다
  sites.sort((a, b) => b.item - a.item);
  const builderJobs = sites.flatMap((s) => s.spots);
  const workPois = pois.filter(
    (p) => !["home", "rest", "flowers", "fire", "log", "bench", "stargaze", "inn", "build", "scaffold"].includes(p.kind) && p.when !== "night"
  );
  const restPois = pois.filter((p) => ["fire", "log", "bench"].includes(p.kind));
  const villagers: TownVillager[] = [];
  const usedNames = new Set<string>([heroName]);
  for (let i = 0; i < population; i++) {
    const hero = i === 0;
    const bean = hero ? HERO_ROW : (i - 1 + seed) % BEAN_KINDS;
    let name = heroName;
    if (!hero) {
      const pool = BEAN_NAMES[bean];
      const k0 = Math.floor((i - 1) / BEAN_KINDS) + seed;
      name = pool[k0 % pool.length];
      for (let k = 1; usedNames.has(name) && k <= pool.length; k++) name = pool[(k0 + k) % pool.length];
      if (usedNames.has(name)) name = `${pool[k0 % pool.length]}${i}`;
      usedNames.add(name);
    }
    let job = "";
    if (i < builderJobs.length) job = builderJobs[i];
    else if (workPois.length > 0) job = workPois[(i + seed) % workPois.length].key;
    else if (restPois.length > 0) job = restPois[i % restPois.length].key;
    else if (hero) job = "hero-rest";
    const homeX = hero ? heroHome : (homeSlots[i - 1] ?? restX);
    const at = pois.find((p) => p.key === job);
    const steady = at && (at.act === "sit" || at.kind === "build" || at.kind === "scaffold");
    const jitter = Math.round((townHash(i, seed, 51) - 0.5) * 16);
    villagers.push({
      id: i,
      name,
      bean,
      hero,
      x: Math.round(Math.max(-half + 6, Math.min(half - 6, at ? at.x + (steady ? 0 : jitter) : restX + jitter))),
      homeX: Math.round(homeX),
      job,
      nightOwl: i < 2,
    });
  }

  props.sort((a, b) => a.z - b.z);
  const tallest = props.reduce((m, p) => Math.max(m, p.y + TOWN_SPRITES[p.sprite].h), MIN_TALL);

  return {
    tier,
    nextTier: TOWN_TIERS[tier.tier] ?? null,
    empty: items.length === 0,
    land: { lo: -LAND_HALF, hi: LAND_HALF },
    width,
    height: tallest + HEADROOM,
    season,
    night,
    props,
    campfireX: Math.round(campfireX ?? 0),
    heroHome,
    villagers,
    pois,
    sites,
    critters,
    perches,
    sources,
    population,
    buildings: props.filter((p) => p.building).length,
    rails,
    rocket,
  };
}

// ─── 주민의 말 ────────────────────────────────────────────────────

export interface TownTalkContext {
  plan: TownPlan;
  /** 마을 이름(예: "콩이네 마을") */
  villageName: string;
  /** 주인공 이름(예: "콩이") */
  heroName: string;
}

const SEASON_LINES: Record<Season, string> = {
  spring: "꽃잎이 날려서 코가 간질간질해요",
  summer: "더워요… 나무를 심으면 그늘이 생길 거예요",
  autumn: "낙엽 밟는 소리가 바삭바삭 좋아요",
  winter: "눈 덮인 지붕이 꼭 솜사탕 같아요!",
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
  read: "도서관에서 그림책 읽는 게 제일 좋아요",
  station: "다음 기차는 언제 오려나요? 칙칙폭폭!",
  lab: "별빛 연구소에서 실험하던 중이에요!",
  rocket: "로켓이 날아오를 때 정말 멋져요!",
  visit: "여기 구경하는 게 제일 재밌어요",
};

/** 주민을 들었다 놓았을 때 하는 말. roll은 0 이상 1 미만. */
export function villagerLine(ctx: TownTalkContext, villager: TownVillager, roll: number): string {
  const { plan, villageName, heroName } = ctx;
  const job = plan.pois.find((p) => p.key === villager.job);
  const lines: string[] = [
    "우와, 하늘을 날았어요!",
    "어질어질… 살살 내려 주세요",
    "무엇을 어디에 지을지는 마음대로예요!",
    "숲에서 나무를 베어 오면 뭐든 지을 수 있어요",
    `${josa(villageName, "이/가")} 점점 예뻐져요`,
    SEASON_LINES[plan.season],
    plan.night ? "하암… 오늘은 이만 쉴래요" : "오늘은 또 뭘 지어 볼까요?",
  ];
  if (villager.hero) {
    lines.push(
      plan.population > 1 ? `친구가 ${plan.population - 1}명이나 생겼어요. 처음엔 저 혼자였는데!` : "숲에서 혼자 지내지만 토끼가 있어서 안 심심해요",
      "큰 나무 구멍 집은 아늑하고 따뜻해요!"
    );
  } else {
    lines.push(`저는 ${josa(villager.name, "이에요/예요")}. ${josa(heroName, "이/가")} 반겨 줘서 이사 왔어요!`);
  }
  if (job && (job.kind === "build" || job.kind === "scaffold")) {
    // 공사장 자리 key는 "item-3:site-l" 꼴이다. 모닥불은 "피우는", 나무는 "심는" 중이다
    const kind = plan.props.find((p) => p.id === job.key.split(":")[0])?.kind;
    const def = kind ? itemDef(kind) : undefined;
    lines.push(`${josa(job.label, "을/를")} ${def ? wordsOf(def).doing : "짓는"} 중이었어요!`, "망치질은 제가 제일 잘해요. 뚝딱뚝딱!");
  } else if (job && JOB_LINES[job.kind]) {
    lines.push(JOB_LINES[job.kind]!);
  }
  if (plan.empty) lines.push("나무를 두 번 베어 오면 첫 모닥불을 피울 수 있어요!");
  else if (plan.rocket) lines.push("우리 마을이 별까지 닿았어요. 정말 멋져요!");
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}

// ─── 눌러 보기 ────────────────────────────────────────────────────
// 마을의 나무·바위·풀·건물·동물에 마우스를 올리면 이름표가 뜨고, 누르면 소리 글자와 부스러기가 튀며 살짝 움직인다.
// 여기서는 무엇인지(이름·소리·부스러기·움직임)만 정한다. 새가 날아가고 토끼가 달아나고, 집을 두드리면 주민이 나오는 일은
// TownStrip이 한다. 놀잇거리일 뿐이라 기운·재료는 바뀌지 않는다(숲에서 모으기는 허브가 따로 맡긴다).

/** 눌렀을 때 튀는 부스러기: 나무·돌·풀잎·단풍잎·눈·열매·꽃잎·불티·물방울 */
export type TownChips = "wood" | "stone" | "leaf" | "fall" | "snow" | "berry" | "petal" | "spark" | "water";
/** 눌렀을 때 움직임: sway 살랑(나무·풀) · bounce 통통(건물·소품) · jolt 덜컹(바위·울타리) */
export type TownPokeMotion = "sway" | "bounce" | "jolt";

export interface TownThing {
  /** 이름표(마우스를 올리거나 손가락으로 누르면 뜬다) */
  label: string;
  /** 눌렀을 때 뜨는 소리 글자 */
  sound: string;
  chips: TownChips | null;
  motion: TownPokeMotion | null;
}

interface ThingRow {
  /** 이름이 없는 그림의 이름(지은 것은 TownProp.name을 쓴다) */
  label?: string;
  sound: string;
  chips?: TownChips;
  motion?: TownPokeMotion;
  /** 잎이 달린 나무·풀: 가을엔 단풍잎이, 겨울엔 눈이 떨어진다 */
  leafy?: boolean;
}

const KNOCK: ThingRow = { sound: "똑똑!", motion: "bounce" };

const THING_ROWS: Partial<Record<TownSpriteId, ThingRow>> = {
  // 자연
  "tree-round": { label: "참나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  "tree-pine": { label: "소나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  sapling: { label: "어린나무", sound: "쑥쑥!", chips: "leaf", motion: "sway", leafy: true },
  bush: { label: "덤불", sound: "부스럭!", chips: "berry", motion: "sway" },
  grass: { label: "풀숲", sound: "사락사락", chips: "leaf", motion: "sway", leafy: true },
  wildflowers: { label: "들꽃", sound: "살랑살랑", chips: "petal", motion: "sway" },
  "deco-mushroom": { label: "버섯", sound: "뽀잉!", motion: "bounce" },
  rock: { label: "바위", sound: "딱!", chips: "stone", motion: "jolt" },
  boulder: { label: "큰 바위", sound: "쿵!", chips: "stone", motion: "jolt" },
  crystal: { label: "반짝 수정", sound: "반짝!", chips: "spark", motion: "bounce" },
  bigtree: { label: "콩이의 큰 나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  stump: { label: "그루터기", sound: "똑똑!", motion: "bounce" },
  rubble: { label: "돌 부스러기", sound: "달그락!", chips: "stone", motion: "jolt" },
  berries: { label: "열매", sound: "말랑!", chips: "berry", motion: "sway" },
  // 집
  tent: KNOCK,
  "hut-a": KNOCK,
  "hut-b": KNOCK,
  "cottage-a": KNOCK,
  "cottage-b": KNOCK,
  "house-a": KNOCK,
  "house-b": KNOCK,
  inn: KNOCK,
  castle: { sound: "빰빠밤!", motion: "bounce" },
  // 마을
  campfire: { sound: "타닥타닥!", chips: "spark", motion: "bounce" },
  woodpile: { sound: "탁!", chips: "wood", motion: "jolt" },
  beanfield: { sound: "쑥쑥!", chips: "leaf", motion: "sway", leafy: true },
  well: { sound: "퐁당!", chips: "water", motion: "bounce" },
  noticeboard: { sound: "팔랑!", motion: "bounce" },
  bakery: { sound: "고소한 냄새~", motion: "bounce" },
  "stall-a": { sound: "어서 오세요!", motion: "bounce" },
  "stall-b": { sound: "어서 오세요!", motion: "bounce" },
  bridge: { sound: "졸졸졸", chips: "water", motion: "bounce" },
  windmill: { sound: "빙글빙글!", motion: "bounce" },
  postoffice: { sound: "편지 왔어요!", motion: "bounce" },
  clocktower: { sound: "댕~ 댕~", motion: "bounce" },
  forge: { sound: "깡! 깡!", chips: "spark", motion: "bounce" },
  workshop: { sound: "뚝딱!", chips: "wood", motion: "bounce" },
  greenhouse: { sound: "쑥쑥!", chips: "leaf", motion: "bounce" },
  gate: { sound: "끼이익!", motion: "bounce" },
  wall: { sound: "탄탄!", motion: "jolt" },
  school: { sound: "딩동댕!", motion: "bounce" },
  library: { sound: "쉿!", motion: "bounce" },
  observatory: { sound: "반짝반짝!", chips: "spark", motion: "bounce" },
  archive: { sound: "사각사각", motion: "bounce" },
  pagoda: { sound: "딩~", motion: "bounce" },
  station: { sound: "칙칙폭폭!", motion: "bounce" },
  tower: { sound: "삐삐삐!", chips: "spark", motion: "bounce" },
  lab: { sound: "삐빅!", chips: "spark", motion: "bounce" },
  launchpad: { sound: "출발 준비 완료!" },
  rocket: { sound: "출발 준비 완료!" },
  // 꾸미기
  log: { sound: "통통!", motion: "bounce" },
  signpost: { sound: "삐걱!", motion: "sway" },
  "deco-flowers": { sound: "향긋!", chips: "petal", motion: "sway" },
  "deco-fence": { sound: "탁탁!", motion: "jolt" },
  "deco-bench": { sound: "쉬어 가요~", motion: "bounce" },
  "deco-lamp": { sound: "깜빡!", motion: "sway" },
  "deco-swing": { sound: "흔들흔들!", motion: "sway" },
  "deco-pond": { sound: "퐁당!", chips: "water" },
  "deco-telescope": { sound: "반짝반짝!", chips: "spark", motion: "bounce" },
  "deco-balloon": { sound: "둥실둥실!", motion: "sway" },
  "site-piles": { label: "쌓아 둔 재료", sound: "차곡차곡", motion: "bounce" },
  train: { label: "기차", sound: "칙칙폭폭!" },
};

/**
 * 겹쳐 그린 그림이 속한 그림 id: 풍차 날개 → 풍차, 발사대 위 로켓 → 발사대, 공사장 재료 더미 → 공사장, 덤불 열매 → 덤불.
 * 마우스를 올리거나 누르면 함께 빛나고 함께 움직인다.
 */
export function townOwnerId(id: string): string {
  return id.replace(/-(blades|ship|pile2?|berries)$/, "");
}

/** 마을 그림 하나가 무엇인지(이름표·소리·부스러기·움직임). 눌러 볼 것이 아니면 null */
export function townThing(p: Pick<TownProp, "sprite" | "name" | "frame" | "site" | "kind">, season: Season): TownThing | null {
  const row = THING_ROWS[p.sprite];
  if (!row) return null;
  const label = p.sprite === "site-piles" ? row.label : (p.name ?? row.label);
  if (!label) return null;
  // 짓는 중인 것은 망치 소리가 난다(아직 흔들 것이 없다). 모닥불은 "피우는 중", 나무는 "심는 중"
  if (p.site) {
    const def = p.kind ? itemDef(p.kind) : undefined;
    return { label: `${label} · ${def ? wordsOf(def).doing : "짓는"} 중`, sound: "뚝딱뚝딱!", chips: "wood", motion: null };
  }
  let sound = row.sound;
  let chips = row.chips ?? null;
  if (row.leafy && season === "autumn") chips = "fall";
  if ((row.leafy || p.sprite === "bush") && season === "winter") {
    sound = "사르륵!";
    chips = "snow";
  }
  return { label, sound, chips, motion: row.motion ?? null };
}

const CRITTER_THINGS: Record<CritterKind, { labels: readonly [string, string]; sound: string }> = {
  rabbit: { labels: ["흰 토끼", "갈색 토끼"], sound: "깡충!" },
  bird: { labels: ["파랑새", "울새"], sound: "짹짹!" },
  butterfly: { labels: ["노랑나비", "분홍나비"], sound: "팔랑팔랑" },
  firefly: { labels: ["반딧불이", "반딧불이"], sound: "반짝!" },
};

/** 들판의 동물(그림 줄마다 색이 달라 이름도 다르다) */
export function critterThing(c: Pick<TownCritter, "kind" | "variant">): TownThing {
  const row = CRITTER_THINGS[c.kind];
  return { label: row.labels[c.variant === 1 ? 1 : 0], sound: row.sound, chips: null, motion: null };
}

/** 문을 두드렸을 때 안에서 나온 주민이 하는 말. roll은 0 이상 1 미만 */
export function doorLine(hero: boolean, roll: number): string {
  const lines = hero ? ["불렀어요?", "네~ 나가요!", "누가 왔나 했어요!"] : ["누구세요?", "네~ 나가요!", "놀러 왔어요?", "안녕하세요!"];
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}

/** 다 지었을 때 소식: "오두막을 지었어요!", 나무는 "참나무를 심었어요!", 모닥불은 "모닥불을 피웠어요!" */
export function builtNews(def: TownItemDef): string {
  return `${josa(def.name, "을/를")} ${wordsOf(def).done}!`;
}
