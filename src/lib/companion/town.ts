import type { FieldSlug } from "@/content/catalog";
import {
  DEFAULT_HERO_NAME,
  RESOURCES,
  RESOURCE_INFO,
  REWARD_XP,
  XP_PER_UNIT,
  josa,
  noResources,
  resourceTotal,
  sanitizeHeroName,
  type Resource,
  type ResourceCount,
  type RewardSourceKind,
} from "./rules";
import { SEASONS, isNightAt, seasonAt, type Season } from "./world";

// 콩 마을: 공부할수록 콩이와 친구들이 숲을 일궈 마을과 문명을 짓는 도트 마을. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다.
//
// - 처음엔 나무와 풀, 바위, 덤불, 토끼·새·나비뿐인 숲이다. 큰 나무 구멍 집에 사는 콩이 혼자 있다.
// - 자동 채점 문제를 처음 맞히면 5 XP마다 일손 한 번이 생긴다. 콩이(와 친구들)는 나무를 베고, 돌을 캐고, 열매를 따서
//   지금 짓는 건물에 모자란 자원(나무·돌·식량)을 하나씩 채운다(자원 장부: 가장 많이 모자란 것부터).
// - 건물마다 필요한 자원이 정해져 있고(BUILD_ORDER의 cost), 다 모이면 완공된다:
//   모닥불 → 천막(첫 친구가 이사 온다) → 콩밭 → 오두막 → … → 별빛 성 → 도서관 → 기차역 → 별빛 로켓.
//   그사이 마을은 아홉 문명 단계(야생 숲 → 원시 → 농경 → 마을 → 읍내 → 왕국 → 학문 → 기계 → 우주)를 지난다.
// - 짓기 시작한 건물(자원이 하나라도 닿은 것)만 흐린 설계도 위로 아래에서부터 올라간다. 아직 아무 자원도 없으면 터만 비워 둔다.
// - 분야 건물(파이썬 학당 …)은 그 분야를 처음 공부한 순간 공사가 시작되어 FIELD_BUILDING_XP를 모으면 완공된다.
// - 숲의 나무·바위는 제자리에 있고, 마을이 커지며 차지한 곳만 개간된다(그래서 숲이 조금씩 물러나고, 가장자리에 그루터기가 남는다).
// - 배경은 없다. 건물·나무·주민·동물이 모두 정보 상자의 윗변(바닥선)을 딛고 선다.
// - 계절은 한국 시간의 진짜 계절을 따른다. 밤에는 친구들이 집에 들어가고, 콩이는 모닥불(없으면 큰 나무) 곁에 앉는다.
// - 나쁜 일은 일어나지 않는다. XP는 줄지 않으므로 한 번 지은 건물은 사라지지 않는다(무처벌 원칙).
//
// 좌표는 "그림 픽셀"이고 1그림 픽셀은 화면 2px(TOWN_SCALE)이다. x는 마을 가운데(모닥불 자리)가 0, 왼쪽이 음수다.
// y는 그림 아래쪽이 바닥선에서 얼마나 위에 있는지다(서 있으면 0).

export const TOWN_SCALE = 2;
export const MAX_VILLAGERS = 24;
/** 한 분야를 이만큼 공부하면 그 분야 건물이 완공된다. */
export const FIELD_BUILDING_XP = 60;
/** 이만큼 높은 건물은 비계를 세우고 짓는다(그림 픽셀) */
const SCAFFOLD_MIN_H = 16;
/** 마을이 작아도 숲까지 합친 마을의 반폭(그림 픽셀). 넓은 화면도 숲으로 채운다 */
const WILD_MIN_HALF = 290;
/** 마을 양 끝에 늘 남는 숲의 너비 */
const WILD_BAND = 120;
/** 원시 시대부터 마을과 숲 사이에 남는 베어 낸 땅(그루터기 자리)의 너비 */
const LOGGED_BAND = 20;
/** 처음부터 개간된 빈터: 콩이의 큰 나무 왼쪽부터 모닥불 자리 오른쪽까지 */
const CLEARING = { left: -78, right: 46 } as const;
/** 광장의 반폭: 이 바깥으로 집·가게가 늘어선다 */
const SQUARE_HALF = 94;
/** 마을 위 여유(말풍선·열기구·비계 위 주민 자리) */
const HEADROOM = 18;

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
 * 나무·덤불·풀·들꽃은 네 칸: 봄·여름·가을·겨울. 콩이의 큰 나무는 네 계절 칸 + 밤 불빛 칸.
 */
export const TOWN_SPRITES = {
  villagers: ts("villagers", 9, 12, 12),
  bigtree: ts("bigtree", 34, 42, 5),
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
  // 학문·기계·우주 시대의 건물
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
  /** 기차역이 생기면 마을 끝에서 끝까지 이어 까는 철길 무늬 */
  rails: ts("rails", 8, 3, 1),
  /** 가끔 지나가는 기차 두 칸(바퀴가 돈다) */
  train: ts("train", 46, 14, 2),
  "tree-round": ts("tree-round", 16, 22, 4),
  "tree-pine": ts("tree-pine", 13, 24, 4),
  bush: ts("bush", 11, 7, 4),
  /** 식량을 따는 덤불에 달린 열매(덤불 위에 겹쳐 그리고, 따면 한동안 사라진다) */
  berries: ts("berries", 11, 7, 1),
  grass: ts("grass", 9, 5, 4),
  wildflowers: ts("wildflowers", 11, 7, 4),
  rock: ts("rock", 12, 7),
  boulder: ts("boulder", 20, 13),
  crystal: ts("crystal", 16, 16),
  /** 베어 낸 나무의 그루터기와 다시 자라는 어린나무 */
  stump: ts("stump", 10, 6),
  sapling: ts("sapling", 7, 10, 4),
  /** 숲의 동물: 토끼(앉기·깜빡·깡충 두 칸·오물오물), 새(앉기·콕콕·날갯짓 두 칸), 나비(날갯짓 두 칸). 줄마다 색이 다르다 */
  rabbit: ts("rabbit", 10, 9, 5, 2),
  bird: ts("bird", 7, 6, 4, 2),
  butterfly: ts("butterfly", 5, 4, 2, 2),
  /** 주민이 머리에 이고 나르는 자원(나무·돌·식량) */
  goods: ts("goods", 7, 7, 3),
  /** 공사장 비계 무늬(가로·세로로 이어 붙인다) */
  scaffold: ts("scaffold", 8, 8, 1),
  /** 공사장 옆에 쌓이는 자원 더미(나무·돌·식량) */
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

/** 밤에 불빛 칸이 있는 그림(콩이의 큰 나무는 다섯째 칸, 나머지는 셋째 칸) */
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

// ─── 숲 자원 ──────────────────────────────────────────────────────

/** 자원을 모으는 곳: 나무(베어 넘긴다), 바위·큰 바위(캔다), 덤불(열매를 딴다), 콩밭(콩을 거둔다) */
export type SourceKind = "tree" | "rock" | "boulder" | "bush" | "farm";

/** 자원마다 찾아가는 곳(앞에 있을수록 먼저 찾는다) */
export const SOURCE_KINDS: Record<Resource, SourceKind[]> = {
  wood: ["tree"],
  stone: ["rock", "boulder"],
  food: ["farm", "bush"],
};

export interface TownSource {
  /** 그림 id(일하는 동안 흔들린다. 나무는 베어 넘어간다) */
  id: string;
  kind: SourceKind;
  res: Resource;
  /** 서서 일하는 자리(마을 x) */
  x: number;
  /** 바라보는 곳(마을 x) */
  face: number;
  /** 따면 한동안 사라지는 열매 그림 id(덤불) */
  overlay?: string;
}

// ─── 마을 단계 ────────────────────────────────────────────────────

export interface TownTier {
  tier: number;
  name: string;
  blurb: string;
}

/** 문명 단계: 야생 숲에서 우주 시대까지 */
export const TOWN_TIERS: TownTier[] = [
  { tier: 1, name: "야생 숲", blurb: "나무와 풀, 동물들뿐인 숲이에요. 문제를 맞히면 콩이가 나무를 베어 첫 모닥불을 피워요." },
  { tier: 2, name: "원시 시대", blurb: "모닥불을 피우고 나무를 베기 시작했어요. 천막을 치면 첫 친구가 찾아와요." },
  { tier: 3, name: "농경 시대", blurb: "콩밭을 일구고 오두막을 지어 터를 잡았어요." },
  { tier: 4, name: "마을 시대", blurb: "이웃이 모여 빵집과 가판대가 생겼어요." },
  { tier: 5, name: "읍내 시대", blurb: "이층집과 여관, 돌다리가 들어선 읍내예요." },
  { tier: 6, name: "왕국 시대", blurb: "성벽과 별빛 성이 선 왕국이 되었어요." },
  { tier: 7, name: "학문 시대", blurb: "도서관과 천문대에서 책과 별을 연구해요." },
  { tier: 8, name: "기계 시대", blurb: "기차가 달리고 전파탑이 소식을 전해요." },
  { tier: 9, name: "우주 시대", blurb: "별빛 연구소에서 로켓을 쏘아 올리는 문명이에요!" },
];

// ─── 건설 순서와 자원 장부 ─────────────────────────────────────────

export type PoiKind =
  | "home"
  | "shade"
  | "flowers"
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
  | "read"
  | "station"
  | "lab"
  | "rocket"
  | "build"
  | "scaffold";

/** 어디에 짓는지: 광장, 광장 양옆 줄(번갈아 바깥으로), 광장 뒤 성, 마을 양 끝 성문과 성벽 */
export type ProjectPlace = "row" | "square" | "castle" | "walls";

/** "지어요"·"짓는 중"·"짓던 중" 대신 쓰는 말(모닥불은 "피워요"·"피우는"·"피우던") */
export interface BuildWords {
  verb: string;
  doing: string;
  did: string;
}

const BUILD_WORDS: BuildWords = { verb: "지어요", doing: "짓는", did: "짓던" };

export interface BuildProject {
  /** 바뀌지 않는 이름(지은 건물을 알아보는 데 쓴다) */
  key: string;
  name: string;
  sprite: TownSpriteId;
  /** 이 건물이 완공되는 누적 XP(앞 건물이 완공된 뒤부터 이 값까지 짓는다) */
  at: number;
  /** 완공에 드는 자원. 합은 (at - 앞 건물 at) / XP_PER_UNIT 이다 */
  cost: ResourceCount;
  /** 완공되면 이사 오는 친구 수 */
  residents: number;
  place: ProjectPlace;
  poi?: PoiKind;
  /** 완공되면 마을이 이 문명 단계로 커진다 */
  tier?: number;
  words?: BuildWords;
  /** 완공 소식에 "완공" 대신 쓰는 말(콩밭은 "완성") */
  finish?: string;
}

/** 자원 비율 [나무, 돌, 식량] */
type Mix = readonly [number, number, number];

const MIX = {
  fire: [1, 0, 0],
  camp: [3, 0, 1],
  timber: [1, 0, 0],
  farm: [2, 0, 3],
  hut: [5, 1, 2],
  well: [1, 4, 0],
  board: [4, 1, 0],
  cottage: [3, 2, 1],
  bakery: [3, 4, 3],
  stall: [3, 0, 2],
  house: [4, 4, 2],
  inn: [4, 4, 3],
  bridge: [1, 2, 0],
  wall: [1, 4, 0],
  castle: [2, 5, 1],
  library: [5, 3, 1],
  observatory: [1, 4, 1],
  station: [3, 5, 1],
  tower: [1, 3, 0],
  lab: [2, 4, 2],
  rocket: [2, 5, 3],
} as const satisfies Record<string, Mix>;

/**
 * 일손 units번을 자원 비율대로 나눈다. 쓰이는 자원은 적어도 하나씩 갖고,
 * 나머지는 비율대로(나머지가 큰 것부터, 같으면 나무 → 돌 → 식량) 나눈다.
 */
function apportion(units: number, mix: Mix): ResourceCount {
  const out = noResources();
  const total = mix[0] + mix[1] + mix[2];
  let left = units;
  RESOURCES.forEach((r, i) => {
    if (mix[i] > 0 && left > 0) {
      out[r] = 1;
      left--;
    }
  });
  const share = RESOURCES.map((_, i) => (left * mix[i]) / total);
  let rest = left;
  RESOURCES.forEach((r, i) => {
    const n = Math.floor(share[i]);
    out[r] += n;
    rest -= n;
  });
  const order = RESOURCES.map((r, i) => ({ r, i, frac: share[i] - Math.floor(share[i]) }))
    .filter((o) => mix[o.i] > 0)
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; rest > 0 && order.length > 0; k++, rest--) out[order[k % order.length].r]++;
  return out;
}

type RawProject = Omit<BuildProject, "cost"> & { mix: Mix };

const FIRE_WORDS: BuildWords = { verb: "피워요", doing: "피우는", did: "피우던" };
const STACK_WORDS: BuildWords = { verb: "쌓아요", doing: "쌓는", did: "쌓던" };
const MAKE_WORDS: BuildWords = { verb: "만들어요", doing: "만드는", did: "만들던" };

/**
 * 마을을 짓는 순서. 첫 정답에 모닥불이 타오르고, 처음에는 문제 몇 개마다, 나중에는 공부 한두 번마다 한 채씩 선다.
 * 커리큘럼 전체(약 2.8만 XP)를 마칠 즈음 마지막 별빛 로켓이 완성된다.
 */
const RAW_ORDER: RawProject[] = [
  // 원시 시대
  { key: "campfire", sprite: "campfire", name: "모닥불", words: FIRE_WORDS, at: 10, residents: 0, place: "square", poi: "fire", tier: 2, mix: MIX.fire },
  { key: "tent", sprite: "tent", name: "천막", words: { verb: "쳐요", doing: "치는", did: "치던" }, at: 30, residents: 1, place: "square", mix: MIX.camp },
  { key: "log", sprite: "log", name: "통나무 의자", words: MAKE_WORDS, finish: "완성", at: 50, residents: 0, place: "square", poi: "log", mix: MIX.timber },
  { key: "woodpile", sprite: "woodpile", name: "장작더미", words: STACK_WORDS, finish: "완성", at: 75, residents: 0, place: "row", poi: "chop", mix: MIX.timber },
  // 농경 시대
  { key: "beanfield", sprite: "beanfield", name: "콩밭", words: { verb: "일궈요", doing: "일구는", did: "일구던" }, finish: "완성", at: 110, residents: 0, place: "row", poi: "farm", tier: 3, mix: MIX.farm },
  { key: "hut-1", sprite: "hut-a", name: "초가 오두막", at: 150, residents: 1, place: "row", mix: MIX.hut },
  { key: "well", sprite: "well", name: "우물", words: { verb: "파요", doing: "파는", did: "파던" }, at: 200, residents: 0, place: "row", poi: "well", mix: MIX.well },
  { key: "hut-2", sprite: "hut-b", name: "초가 오두막", at: 250, residents: 1, place: "row", mix: MIX.hut },
  { key: "board", sprite: "noticeboard", name: "마을 게시판", words: { verb: "세워요", doing: "세우는", did: "세우던" }, at: 300, residents: 0, place: "square", poi: "board", mix: MIX.board },
  // 마을 시대
  { key: "cottage-1", sprite: "cottage-a", name: "분홍 지붕 집", at: 360, residents: 2, place: "row", tier: 4, mix: MIX.cottage },
  { key: "bakery", sprite: "bakery", name: "콩빵집", at: 490, residents: 0, place: "row", poi: "bakery", mix: MIX.bakery },
  { key: "stall-1", sprite: "stall-a", name: "과일 가판대", at: 640, residents: 0, place: "row", poi: "shop", mix: MIX.stall },
  { key: "cottage-2", sprite: "cottage-b", name: "하늘 지붕 집", at: 820, residents: 2, place: "row", mix: MIX.cottage },
  // 읍내 시대
  { key: "house-1", sprite: "house-a", name: "이층집", at: 1000, residents: 2, place: "row", tier: 5, mix: MIX.house },
  { key: "stall-2", sprite: "stall-b", name: "채소 가판대", at: 1250, residents: 0, place: "row", poi: "shop", mix: MIX.stall },
  { key: "house-2", sprite: "house-b", name: "다락방 이층집", at: 1550, residents: 2, place: "row", mix: MIX.house },
  { key: "cottage-3", sprite: "cottage-a", name: "분홍 지붕 집", at: 1900, residents: 2, place: "row", mix: MIX.cottage },
  { key: "inn", sprite: "inn", name: "달빛 여관", at: 2300, residents: 2, place: "row", poi: "inn", mix: MIX.inn },
  { key: "bridge", sprite: "bridge", name: "시냇물 돌다리", words: { verb: "놓아요", doing: "놓는", did: "놓던" }, at: 2750, residents: 0, place: "row", mix: MIX.bridge },
  { key: "house-3", sprite: "house-b", name: "다락방 이층집", at: 3250, residents: 2, place: "row", mix: MIX.house },
  { key: "hut-3", sprite: "hut-a", name: "초가 오두막", at: 3800, residents: 1, place: "row", mix: MIX.hut },
  { key: "house-4", sprite: "house-a", name: "이층집", at: 4400, residents: 2, place: "row", mix: MIX.house },
  { key: "cottage-4", sprite: "cottage-b", name: "하늘 지붕 집", at: 5050, residents: 2, place: "row", mix: MIX.cottage },
  // 왕국 시대
  { key: "walls", sprite: "gate", name: "성벽과 성문", words: STACK_WORDS, at: 5800, residents: 0, place: "walls", mix: MIX.wall },
  { key: "castle", sprite: "castle", name: "별빛 성", at: 7000, residents: 2, place: "castle", tier: 6, mix: MIX.castle },
  // 학문 시대
  { key: "library", sprite: "library", name: "책숲 도서관", at: 8400, residents: 1, place: "row", poi: "read", tier: 7, mix: MIX.library },
  { key: "house-5", sprite: "house-b", name: "다락방 이층집", at: 9900, residents: 2, place: "row", mix: MIX.house },
  { key: "observatory", sprite: "observatory", name: "별 보는 천문대", at: 11500, residents: 1, place: "row", poi: "stargaze", mix: MIX.observatory },
  { key: "cottage-5", sprite: "cottage-a", name: "분홍 지붕 집", at: 13200, residents: 2, place: "row", mix: MIX.cottage },
  // 기계 시대
  { key: "station", sprite: "station", name: "칙칙폭폭 기차역", at: 15000, residents: 1, place: "row", poi: "station", tier: 8, mix: MIX.station },
  { key: "house-6", sprite: "house-a", name: "이층집", at: 17000, residents: 2, place: "row", mix: MIX.house },
  { key: "tower", sprite: "tower", name: "반짝 전파탑", words: { verb: "세워요", doing: "세우는", did: "세우던" }, at: 19200, residents: 0, place: "row", mix: MIX.tower },
  { key: "house-7", sprite: "house-b", name: "다락방 이층집", at: 21600, residents: 2, place: "row", mix: MIX.house },
  // 우주 시대
  { key: "lab", sprite: "lab", name: "별빛 연구소", at: 24200, residents: 2, place: "row", poi: "lab", tier: 9, mix: MIX.lab },
  { key: "rocket", sprite: "launchpad", name: "별빛 로켓", words: MAKE_WORDS, finish: "완성", at: 27000, residents: 0, place: "row", poi: "rocket", mix: MIX.rocket },
];

export const BUILD_ORDER: BuildProject[] = RAW_ORDER.map(({ mix, ...p }, i) => ({
  ...p,
  cost: apportion((p.at - (RAW_ORDER[i - 1]?.at ?? 0)) / XP_PER_UNIT, mix),
}));

/** 광장에 짓는 것의 왼쪽 끝 x */
const SQUARE_X: Record<string, number> = { campfire: -7, tent: 14, log: -27, board: 48 };
/** 콩이의 큰 나무 왼쪽 끝 x(처음부터 있다) */
const BIGTREE_X = -70;
/** 광장 뒤 별빛 성의 왼쪽 끝 x */
const CASTLE_X = -30;
/** 로켓이 서는 발사대 윗면 높이 */
const LAUNCH_DECK = 6;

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

export function wordsOf(p: BuildProject): BuildWords {
  return p.words ?? BUILD_WORDS;
}

/**
 * 한 건물에 일손 k번이 닿았을 때 모인 자원. 일손은 하나씩 "가장 많이 모자란(남은 몫이 큰) 자원"에 쓰인다
 * (같으면 나무 → 돌 → 식량). 그래서 천막(나무 3·식량 1)은 나무 → 식량 → 나무 → 나무 순서로 모인다.
 */
export function allocate(cost: ResourceCount, k: number): ResourceCount {
  const have = noResources();
  const n = Math.max(0, Math.min(Math.floor(k), resourceTotal(cost)));
  for (let i = 0; i < n; i++) {
    let best: Resource | null = null;
    let bestLeft = 0;
    for (const r of RESOURCES) {
      if (cost[r] <= 0) continue;
      const left = (cost[r] - have[r]) / cost[r];
      if (left > bestLeft + 1e-9) {
        best = r;
        bestLeft = left;
      }
    }
    if (!best) break;
    have[best]++;
  }
  return have;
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
  /** 지금 공사에 모인 자원(다 지었으면 0) */
  have: ResourceCount;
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
    have: current ? allocate(current.cost, Math.floor((xp - startXp) / XP_PER_UNIT)) : noResources(),
    tier: TOWN_TIERS[tierNo - 1],
    nextTier: TOWN_TIERS[tierNo] ?? null,
  };
}

/** 지금 공사에 드는 자원과 모인 자원(드는 것만, 나무 → 돌 → 식량 순서) */
export function resourceNeeds(p: TownProgress): { res: Resource; name: string; have: number; need: number }[] {
  if (!p.current) return [];
  const cost = p.current.cost;
  return RESOURCES.filter((r) => cost[r] > 0).map((r) => ({ res: r, name: RESOURCE_INFO[r].name, have: p.have[r], need: cost[r] }));
}

/** 아직 모자란 자원 한 줄: "나무 2 · 식량 1"(다 모였으면 빈 문자열) */
export function missingText(p: TownProgress): string {
  return resourceNeeds(p)
    .filter((n) => n.have < n.need)
    .map((n) => `${n.name} ${(n.need - n.have).toLocaleString("ko-KR")}`)
    .join(" · ");
}

/** 콩밭을 다 지었나(그 뒤로는 식량을 열매 대신 콩밭에서 거둔다) */
export function hasFarm(xp: number): boolean {
  const farm = BUILD_ORDER.find((p) => p.key === "beanfield");
  return !!farm && safeXp(xp) >= farm.at;
}

/** 마지막 건물까지 다 지은 뒤의 일손은 나무 → 돌 → 식량을 돌아가며 모은다(마을 창고에 쌓인다) */
const AFTER_ALL = (u: number): Resource => RESOURCES[u % RESOURCES.length];

/** 누적 XP가 prevXp에서 xp로 늘 때 모인 자원(지은 건물의 자원 장부를 따라 센다) */
export function gatherBetween(prevXp: number, xp: number): ResourceCount {
  const out = noResources();
  const u0 = Math.floor(safeXp(prevXp) / XP_PER_UNIT);
  const u1 = Math.floor(safeXp(xp) / XP_PER_UNIT);
  if (u1 <= u0) return out;
  let start = 0;
  for (const p of BUILD_ORDER) {
    const end = p.at / XP_PER_UNIT;
    const a = Math.max(u0, start);
    const b = Math.min(u1, end);
    if (a < b) {
      const before = allocate(p.cost, a - start);
      const after = allocate(p.cost, b - start);
      for (const r of RESOURCES) out[r] += after[r] - before[r];
    }
    start = end;
    if (start >= u1) return out;
  }
  for (let u = Math.max(u0, start); u < u1; u++) out[AFTER_ALL(u - start)]++;
  return out;
}

/** 문제를 처음 맞혀 받은 보상 하나 */
export interface RewardJob {
  id: string;
  kind: RewardSourceKind;
  field: string;
  xp: number;
}

/** 허브에서 콩이와 친구들이 숲에 다녀오는 일 하나: 보상 하나로 모은 자원 한 가지 */
export interface TownTrip extends RewardJob {
  res: Resource;
  /** 모은 자원 수 */
  units: number;
}

/**
 * 아직 공사장에 닿지 않은 보상(받은 순서대로)을 숲에 다녀올 일로 나눈다. 보상 하나로 나무와 돌을 함께 모았으면
 * 나무 일과 돌 일 둘이 된다. 일마다 그 자원만큼의 XP를 나눠 가지므로, 일이 하나씩 닿을 때마다 마을이 그만큼 지어진다.
 */
export function tripsFor(rewards: RewardJob[], totalXp: number): TownTrip[] {
  const lag = rewards.reduce((n, r) => n + safeXp(r.xp), 0);
  let prev = Math.max(0, safeXp(totalXp) - lag);
  const trips: TownTrip[] = [];
  for (const r of rewards) {
    const xp = safeXp(r.xp);
    const got = gatherBetween(prev, prev + xp);
    const kinds = RESOURCES.filter((k) => got[k] > 0);
    if (kinds.length === 0) trips.push({ ...r, xp, res: "wood", units: 0 });
    let left = xp;
    kinds.forEach((k, i) => {
      const share = i === kinds.length - 1 ? left : Math.min(left, got[k] * XP_PER_UNIT);
      left -= share;
      trips.push({ ...r, id: `${r.id}:${k}`, xp: share, res: k, units: got[k] });
    });
    prev += xp;
  }
  return trips;
}

/** XP가 늘었을 때 마을에 생긴 일(모은 자원·완공한 건물·커진 문명 단계) */
export interface TownChange {
  previousXp: number;
  totalXp: number;
  gainedXp: number;
  /** 이번에 모은 자원 */
  got: ResourceCount;
  /** 이번에 완공된 건물 이름(지은 순서대로) */
  completed: string[];
  /** 이번에 커진 문명 단계(없으면 null) */
  tierUp: TownTier | null;
  /** 이번에 완공된 집으로 이사 오는 친구 수 */
  friends: number;
  progress: TownProgress;
}

export function townChange(previousXp: number, totalXp: number): TownChange {
  const before = townProgress(previousXp);
  const after = townProgress(Math.max(before.xp, safeXp(totalXp)));
  const done = BUILD_ORDER.slice(before.built, after.built);
  return {
    previousXp: before.xp,
    totalXp: after.xp,
    gainedXp: after.xp - before.xp,
    got: gatherBetween(before.xp, after.xp),
    completed: done.map((p) => p.name),
    tierUp: after.tier.tier > before.tier.tier ? after.tier : null,
    friends: done.reduce((n, p) => n + p.residents, 0),
    progress: after,
  };
}

/** 완공 소식 한 줄(레슨 위젯): "뚝딱! 천막 완공", 콩밭은 "뚝딱! 콩밭 완성", 모닥불은 "화르르! 모닥불이 타올랐어요" */
export function completeNews(name: string): string {
  const p = BUILD_ORDER.find((b) => b.name === name);
  if (p?.key === "campfire") return `화르르! ${josa(name, "이/가")} 타올랐어요`;
  return `뚝딱! ${name} ${p?.finish ?? "완공"}`;
}

/**
 * 정보 상자·레슨 위젯에 쓰는 지금 공사 이름(예: "천막 치는 중", 모닥불은 "모닥불 피우는 중").
 * busy면 이미 자원을 모으러 갔으므로 아직 0 XP여도 공사 중으로 쓴다.
 */
export function buildLabel(p: TownProgress, busy = false): string {
  if (!p.current) return "문명을 다 이뤘어요!";
  const w = wordsOf(p.current);
  if (p.xp === 0 && !busy) return `문제를 맞히면 ${josa(p.current.name, "을/를")} ${w.verb}`;
  return `${p.current.name} ${w.doing} 중`;
}

/** 지금 공사를 마치기까지 맞힐 문제 수(가장 흔한 확인 문제 기준이라 실습이면 더 적게 든다). 다 지었으면 0 */
export function problemsLeft(p: TownProgress): number {
  return p.current ? Math.max(1, Math.ceil(p.xpLeft / REWARD_XP.check_pass)) : 0;
}

/**
 * 정보 상자의 "다음 할 일" 한 문장: 문제를 몇 개쯤 더 맞히면 무엇이 생기는지.
 * "문제 1개만 맞히면 모닥불을 피워요!", "문제 3개쯤 더 맞히면 콩빵집을 지어요".
 * busy면 맞힌 문제의 자원을 아직 나르는 중이다.
 */
export function nextStepLine(p: TownProgress, busy = false): string {
  if (!p.current) return "별빛 로켓까지 다 지었어요! 남은 레슨도 이어서 공부해 봐요.";
  if (busy) return "맞힌 문제만큼 자원을 모으는 중이에요.";
  const n = problemsLeft(p);
  const what = `${josa(p.current.name, "을/를")} ${wordsOf(p.current).verb}`;
  if (n === 1) return `문제 1개만 ${p.xp === 0 ? "" : "더 "}맞히면 ${what}!`;
  return `문제 ${n.toLocaleString("ko-KR")}개쯤 더 맞히면 ${what}`;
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
  /** 밤에 겹쳐 그릴 불빛 칸(없으면 null) */
  lit: number | null;
  /** 움직이는 칸 수(1이면 멈춘 그림) */
  anim: number;
  /** 굴뚝 연기가 오르는 곳(마을 x, y) */
  smoke?: { x: number; y: number };
  /** 이름(완공 축하에 쓴다) */
  name?: string;
  /** 다 지은 공사(건설 순서·분야 건물). 새로 생기면 완공 축하를 한다 */
  done?: boolean;
  /** 집·가게처럼 건물 수에 넣는다 */
  building?: boolean;
  /**
   * 공사 중: 진행(0~1), 아래에서부터 올린 줄 수, 비계 발판 높이(0이면 비계 없음).
   * 낮은 건물(SCAFFOLD_MIN_H 미만)은 비계 없이 바닥에서만 짓는다.
   */
  site?: { pct: number; rows: number; deck: number };
}

/** 주민이 서는 깊이: 건물(60)보다 앞, 울타리·꽃밭·덤불·바위(88~)보다 뒤 */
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
  /** 콩 종류(그림 시트의 줄). 주인공 콩이는 HERO_ROW */
  bean: number;
  /** 주인공 콩이(처음부터 숲에 살던 주민) */
  hero: boolean;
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

/** 숲의 동물 */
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
  progress: TownProgress;
  tier: TownTier;
  nextTier: TownTier | null;
  /** 아직 아무것도 짓지 않은 야생 숲(사람이 만든 것이 하나도 없다) */
  wild: boolean;
  /** 마을 전체 너비(그림 픽셀, 짝수) */
  width: number;
  /** 가장 높은 그림 위로 여유를 둔 마을 높이(그림 픽셀) */
  height: number;
  season: Season;
  night: boolean;
  props: TownProp[];
  /** 모닥불(자리) 가운데 */
  campfireX: number;
  /** 콩이의 큰 나무 구멍 집 문 */
  heroHome: number;
  villagers: TownVillager[];
  pois: TownPoi[];
  sites: TownSite[];
  /** 숲에서 자원을 모으는 곳 */
  sources: TownSource[];
  critters: TownCritter[];
  perches: TownPerch[];
  fields: TownFieldStatus[];
  population: number;
  buildings: number;
  balloon: boolean;
  /** 기차역이 생기면 마을 끝에서 끝까지 철길이 깔리고 가끔 기차가 지나간다 */
  rails: boolean;
  /** 다 만든 별빛 로켓(TownProp id). 가끔 하늘로 날아올랐다 새 로켓이 선다 */
  rocket: string | null;
}

/**
 * 마을을 그리는 데 필요한 것. 숲에서 모아 오는 자원이 아직 공사장에 닿지 않았으면
 * 허브는 그만큼 뺀 XP로 마을을 그리고, 자원이 닿을 때마다 다시 그린다(그래서 건물이 눈앞에서 올라간다).
 */
export interface TownInput {
  /** 지금까지 모은 XP(자원) */
  xp: number;
  /** 분야별로 모은 XP */
  affinity: Partial<Record<string, number>>;
  now: number;
  /** 사용자마다 조금씩 다른 마을(친구 이름·색·숲 모양)을 만드는 수 */
  seed: number;
  /** 주인공 이름(비우면 "콩이") */
  heroName?: string;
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
const NOT_BUILDINGS = new Set(["campfire", "log", "woodpile", "beanfield", "bridge", "telescope", "pond", "tower", "rocket"]);

/** 숲 앞쪽(주민보다 앞)에 놓이는 것: 바위·덤불·풀이 정해진 차례로 되풀이된다 */
type WildThing = "bush" | "rock" | "grass" | "boulder" | "flowers" | "mushroom" | "crystal";
const WILD_FRONT: WildThing[] = ["bush", "rock", "grass", "boulder", "flowers", "rock", "bush", "mushroom", "grass", "bush", "boulder", "crystal"];
const WILD_SPRITE: Record<WildThing, TownSpriteId> = {
  bush: "bush",
  rock: "rock",
  grass: "grass",
  boulder: "boulder",
  flowers: "wildflowers",
  mushroom: "deco-mushroom",
  crystal: "crystal",
};
const WILD_SOURCE: Partial<Record<WildThing, SourceKind>> = { bush: "bush", rock: "rock", boulder: "boulder" };
const SOURCE_RES: Record<SourceKind, Resource> = { tree: "wood", rock: "stone", boulder: "stone", bush: "food", farm: "food" };

export function planTown(input: TownInput): TownPlan {
  const progress = townProgress(input.xp);
  const seed = Math.abs(Math.floor(input.seed)) || 1;
  const season = seasonAt(input.now);
  const night = isNightAt(input.now);
  const seasonFrame = SEASONS.indexOf(season);
  const snowy = season === "winter";
  const tierNo = progress.tier.tier;
  const heroName = sanitizeHeroName(input.heroName ?? "") || DEFAULT_HERO_NAME;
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
  const sources: TownSource[] = [];
  const homes: { x: number; residents: number }[] = [];

  const put = (
    id: string,
    sprite: TownSpriteId,
    x: number,
    opts: Partial<Pick<TownProp, "y" | "z" | "frame" | "name" | "building" | "anim" | "done">> & { site?: number } = {}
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
      anim: opts.anim ?? 1,
      name: opts.name,
      done: finished ? opts.done : false,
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
  const widthOf = (p: TownProp) => TOWN_SPRITES[p.sprite].w;
  const doorOf = (p: TownProp) => p.x + (DOORS[p.sprite] ?? widthOf(p) / 2);
  const centerOf = (p: TownProp) => p.x + widthOf(p) / 2;

  /**
   * 공사장: 양옆 바닥에서 망치질하는 자리, 비계가 있으면 지금 올린 줄 위에 올라서는 자리.
   * 자원이 닿았으면 바깥쪽에 모인 자원 더미(나무·돌·식량)를 쌓는다. 아직 아무것도 닿지 않았으면 터만 있다(그림은 그리지 않는다).
   */
  const addSite = (p: TownProp, name: string, opts: { main: boolean; field?: FieldSlug; pile: -1 | 1; have?: ResourceCount }) => {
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
    if (site.pct > 0) {
      const pileW = TOWN_SPRITES["site-piles"].w;
      const kinds = opts.have ? RESOURCES.filter((r) => opts.have![r] > 0) : (["wood"] as Resource[]);
      kinds.forEach((r, i) => {
        const x = opts.pile < 0 ? p.x - (pileW - 3) * (i + 1) : p.x + sp.w - 3 + (pileW - 3) * i;
        put(`${p.id}-pile-${r}`, "site-piles", x, { z: 74 + i, frame: RESOURCES.indexOf(r) });
      });
    }
    sites.push({ id: p.id, name, pct: site.pct, x: mid, spots, field: opts.field, main: opts.main });
  };

  // 콩이의 큰 나무(처음부터 있다): 나무 구멍이 콩이의 집이고, 그늘에 앉아 쉰다
  const bigtree = put("bigtree", "bigtree", BIGTREE_X, { z: 56, name: `${heroName}의 큰 나무` });
  const heroHome = doorOf(bigtree);
  pois.push({ key: "bigtree-door", kind: "home", x: heroHome, enter: true, act: "idle", label: `${heroName}의 큰 나무` });
  pois.push({ key: "bigtree-shade", kind: "shade", x: heroHome + 10, face: 0, enter: false, act: "sit", label: "큰 나무 그늘" });

  // 광장의 공사: 모닥불·천막·통나무 의자·마을 게시판
  let campfireX = SQUARE_X.campfire + TOWN_SPRITES.campfire.w / 2;
  for (const p of BUILD_ORDER.filter((b) => b.place === "square" && shows(b))) {
    const finished = done(p);
    const prop = put(p.key, p.sprite, SQUARE_X[p.key] ?? 0, {
      z: p.key === "campfire" ? 72 : p.key === "log" ? 70 : 58,
      name: p.name,
      done: true,
      building: !NOT_BUILDINGS.has(p.key),
      anim: p.key === "campfire" ? 3 : 1,
      frame: p.key === "campfire" ? 0 : undefined,
      site: finished ? undefined : mainPct,
    });
    if (prop.site) {
      addSite(prop, p.name, { main: true, pile: prop.x < 0 ? -1 : 1, have: progress.have });
      continue;
    }
    if (p.residents > 0) homes.push({ x: doorOf(prop), residents: p.residents });
    if (p.key === "campfire") {
      campfireX = centerOf(prop);
      pois.push({ key: "fire-l", kind: "fire", x: campfireX - 11, face: campfireX, enter: false, act: "idle", label: "모닥불" });
      pois.push({ key: "fire-r", kind: "fire", x: campfireX + 11, face: campfireX, enter: false, act: "idle", label: "모닥불" });
    } else if (p.key === "log") {
      pois.push({ key: "log-1", kind: "log", x: prop.x + 3, y: 3, face: campfireX, enter: false, act: "sit", label: "통나무 의자" });
      pois.push({ key: "log-2", kind: "log", x: prop.x + 9, y: 3, face: campfireX, enter: false, act: "sit", label: "통나무 의자" });
    } else if (p.poi === "board") {
      pois.push({ key: "board", kind: "board", x: centerOf(prop), enter: false, act: "idle", label: p.name });
    }
  }

  // 마을이 커지면 저절로 생기는 광장 소품
  if (tierNo >= 3) put("signpost", "signpost", 36, { z: 64, name: "마을 표지판" });
  if (tierNo >= 4) {
    put("lamp-l", "deco-lamp", -33, { z: 64, name: "가로등" });
    put("lamp-r", "deco-lamp", 76, { z: 64, name: "가로등" });
    put("bench", "deco-bench", 61, { z: 88, name: "벤치" });
    pois.push({ key: "bench", kind: "bench", x: 67, y: 3, enter: false, act: "sit", label: "벤치" });
  }
  if (tierNo >= 5) put("swing", "deco-swing", -92, { z: 64, anim: 2, frame: 0, name: "그네" });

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
    /** 건설 순서·분야 건물(소품이 아니다) */
    project: boolean;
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
    project: true,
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
      project: true,
    })),
    ...rowShown.slice(5).map(entry),
  ];
  if (tierNo >= 6) row.push({ id: "telescope", sprite: "deco-telescope", name: "망원경", residents: 0, poi: "stargaze", project: false });
  if (tierNo >= 5) row.push({ id: "pond", sprite: "deco-pond", name: "작은 연못", residents: 0, poi: "fish", project: false });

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
  let rocket: string | null = null;
  let stationBuilt = false;
  for (const item of row) {
    const sp = TOWN_SPRITES[item.sprite];
    const gap = 3 + Math.floor(townHash(townSeed(item.id), seed, 11) * 4);
    const side = sideOf(item);
    const x = side < 0 ? left - gap - sp.w : right + gap;
    if (side < 0) left = x;
    else right = x + sp.w;
    const p = put(item.id, item.sprite, x, {
      name: item.name,
      done: item.project,
      building: item.project && !NOT_BUILDINGS.has(item.id),
      site: item.site,
    });
    rowProps.push(p);
    if (item.id === "rocket") {
      // 발사대 위에 로켓이 선다(공사 중이면 로켓도 함께 올라간다)
      const rw = TOWN_SPRITES.rocket.w;
      const ship = put("rocket-ship", "rocket", p.x + Math.round((sp.w - rw) / 2), { y: LAUNCH_DECK, z: p.z + 1, name: item.name, site: item.site });
      if (!ship.site) rocket = ship.id;
    }
    if (p.site) {
      addSite(p, item.name, { main: !item.field, field: item.field, pile: side, have: item.field ? undefined : progress.have });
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
        // 콩밭이 생기면 식량은 열매 대신 콩밭에서 거둔다
        sources.push({ id: item.id, kind: "farm", res: "food", x: Math.round(c - 5), face: Math.round(c) });
        sources.push({ id: item.id, kind: "farm", res: "food", x: Math.round(c + 5), face: Math.round(c) });
        break;
      case "shop":
        pois.push({ key: key("shop"), kind: "shop", x: c, enter: false, act: "idle", label: item.name });
        break;
      case "bakery":
      case "inn":
      case "read":
      case "lab":
        pois.push({ key: key(item.poi), kind: item.poi, x: doorOf(p), enter: true, act: "idle", label: item.name });
        break;
      case "station":
        stationBuilt = true;
        pois.push({ key: key("station"), kind: "station", x: doorOf(p) + 8, enter: false, act: "idle", label: item.name });
        break;
      case "rocket":
        pois.push({ key: key("rocket"), kind: "rocket", x: p.x - 3, face: c, enter: false, act: "idle", when: "day", label: item.name });
        break;
      case "stargaze":
        pois.push({ key: key("stargaze"), kind: "stargaze", x: c + 7, enter: false, act: "idle", when: "night", label: item.name });
        if (item.id === "observatory") pois.push({ key: key("read"), kind: "read", x: doorOf(p), enter: true, act: "idle", when: "day", label: item.name });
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
  if (castleProject && shows(castleProject)) {
    const castle = put("castle", castleProject.sprite, CASTLE_X, {
      z: 2,
      name: castleProject.name,
      done: true,
      building: true,
      site: done(castleProject) ? undefined : mainPct,
    });
    if (castle.site) addSite(castle, castleProject.name, { main: true, pile: 1, have: progress.have });
    else homes.push({ x: doorOf(castle), residents: castleProject.residents });
  }
  const wallsProject = BUILD_ORDER.find((p) => p.place === "walls");
  if (wallsProject && shows(wallsProject)) {
    const site = done(wallsProject) ? undefined : mainPct;
    const gw = TOWN_SPRITES.gate.w;
    const gateL = put("gate-l", "gate", left - 4 - gw, { z: 62, name: "성문", done: true, building: true, site });
    const gateR = put("gate-r", "gate", right + 4, { z: 62, name: "성문", done: true, building: true, site });
    left -= 4 + gw;
    right += 4 + gw;
    // 성벽: 성 자리 양옆에서 바깥으로 성문 뒤까지 이어 쌓는다. 벽 자리가 성에 맞춰 정해져 있어서
    // 마을이 넓어져도 쌓은 벽이 움직이지 않고, 끝 벽이 성문 바깥으로 삐져나오지 않는다.
    const ww = TOWN_SPRITES.wall.w;
    for (let x = CASTLE_X - ww; x + ww > gateL.x + gw; x -= ww) put(`wall-${x}`, "wall", x, { z: 3, site });
    for (let x = CASTLE_X + TOWN_SPRITES.castle.w; x < gateR.x; x += ww) put(`wall-${x}`, "wall", x, { z: 3, site });
    if (gateL.site) addSite(gateL, wallsProject.name, { main: true, pile: -1, have: progress.have });
    if (gateR.site) addSite(gateR, wallsProject.name, { main: true, pile: 1 });
  }

  // 꽃밭·울타리: 마을이 커지면 다 지은 집 앞에 저절로 생긴다
  const homeProps = rowProps
    .filter((p) => !p.site && /^(hut|cottage|house)-/.test(p.id))
    .sort((a, b) => Math.abs(centerOf(a)) - Math.abs(centerOf(b)));
  if (tierNo >= 3) homeProps.slice(0, 3).forEach((p, i) => put(`flowers-${i}`, "deco-flowers", centerOf(p) - 7, { z: 92, name: "꽃밭" }));
  if (tierNo >= 4) {
    homeProps.slice(0, 2).forEach((p, i) => put(`fence-${i}`, "deco-fence", centerOf(p) + (centerOf(p) < 0 ? -25 : 9), { z: 92, name: "나무 울타리" }));
  }

  // 마을이 차지한 곳(개간된 빈터). 이 바깥은 숲이다.
  // 공사장 옆 자원 더미는 완공되면 치우므로 넣지 않는다(넣으면 완공 순간 숲이 다시 밀려와 마을이 좁아진다).
  let extentL: number = CLEARING.left;
  let extentR: number = CLEARING.right;
  for (const p of props) {
    if (p.sprite === "site-piles") continue;
    extentL = Math.min(extentL, p.x);
    extentR = Math.max(extentR, p.x + widthOf(p));
  }
  // 원시 시대부터는 마을과 숲 사이에 나무를 베어 낸 좁은 땅(그루터기·어린나무 자리)이 생긴다
  const logged = tierNo >= 2 ? LOGGED_BAND : 0;
  const half = Math.max(WILD_MIN_HALF, Math.ceil(Math.max(-extentL, extentR) + logged + WILD_BAND));
  const width = half * 2;

  // 건물 사이 뒤쪽 나무(건물마다 정해져 있다). 주민이 베어 가기도 한다.
  const treeSprite = (i: number): TownSpriteId => (townHash(i, seed, 21) < 0.5 ? "tree-pine" : "tree-round");
  const perches: TownPerch[] = [];
  const addTree = (id: string, sprite: TownSpriteId, x: number, z: number) => {
    const p = put(id, sprite, x, { z });
    const c = Math.round(centerOf(p));
    sources.push({ id, kind: "tree", res: "wood", x: c, face: c });
    if (z >= 40) perches.push({ id, x: c, y: TOWN_SPRITES[sprite].h - 1 });
  };
  for (const p of rowProps) {
    const h = townSeed(p.id);
    if (townHash(h, seed, 31) < 0.55) continue;
    const sprite = treeSprite(h + 100);
    const edgeX = p.x < 0 ? p.x - 1 : p.x + widthOf(p) + 1;
    addTree(`back-tree-${p.id}`, sprite, edgeX - TOWN_SPRITES[sprite].w / 2, 10);
  }

  // 빈터 군데군데 풀포기·들꽃(건물과 겹치지 않는 곳에만)
  const occupied = (x0: number, x1: number) => props.some((p) => p.z >= 50 && p.x < x1 && p.x + widthOf(p) > x0);
  for (let x = Math.ceil(extentL) + 4, i = 0; x < extentR - 12; x += 13, i++) {
    if (occupied(x - 2, x + 13)) continue;
    const r = townHash(i, seed, 71);
    if (r < 0.4) continue;
    const flowers = r > 0.72;
    put(`tuft-${i}`, flowers ? "wildflowers" : "grass", x, { z: 96 });
    if (flowers) pois.push({ key: `tuft-${i}`, kind: "flowers", x: x + 5, enter: false, act: "idle", when: "day", label: "들꽃" });
  }

  // 개간한 흔적: 마을과 숲 사이 베어 낸 땅에 그루터기가 남고, 농경 시대부터는 그 곁에 어린나무가 다시 자란다(야생 숲에는 없다)
  if (logged > 0) {
    const stumpW = TOWN_SPRITES.stump.w;
    const sapW = TOWN_SPRITES.sapling.w;
    for (const dir of [-1, 1] as const) {
      const side = dir < 0 ? "l" : "r";
      const inner = dir < 0 ? extentL - 3 : extentR + 3;
      const off = 1 + Math.floor(townHash(dir + 2, seed, 81) * 3);
      const x = dir < 0 ? inner - off - stumpW : inner + off;
      put(`stump-${side}`, "stump", x, { z: 94, name: "그루터기" });
      if (tierNo >= 3) put(`sapling-${side}`, "sapling", dir < 0 ? x - sapW - 1 : x + stumpW + 1, { z: 93, name: "어린나무" });
    }
  }

  // 숲: 가운데에서 바깥으로 정해진 자리마다 나무와 바위·덤불·풀이 있다(사용자마다 조금 다르다).
  // 마을이 차지한 곳만 비어 있고 나머지는 늘 제자리라서, 마을이 커지면 숲이 개간되며 물러나는 것처럼 보인다.
  const outside = (x0: number, x1: number) => (x1 <= extentL - 3 - logged || x0 >= extentR + 3 + logged) && x0 >= -half + 2 && x1 <= half - 2;
  const flowerSpots: number[] = [];
  for (const dir of [-1, 1] as const) {
    const side = dir < 0 ? "l" : "r";
    let pos = 18;
    for (let i = 0; pos < half; i++) {
      const sprite = treeSprite(i * 2 + (dir < 0 ? 0 : 1) + 300);
      const w = TOWN_SPRITES[sprite].w;
      const x = dir < 0 ? -pos - w : pos;
      if (outside(x, x + w)) addTree(`wild-${side}-tree-${i}`, sprite, x, 40 + (i % 3) * 3);
      pos += 7 + Math.floor(townHash(i, seed, 42 + dir) * 6);
    }
    pos = 16;
    for (let i = 0; pos < half; i++) {
      const thing = WILD_FRONT[(i + (dir < 0 ? 0 : 6) + seed) % WILD_FRONT.length];
      const sprite = WILD_SPRITE[thing];
      const w = TOWN_SPRITES[sprite].w;
      const x = dir < 0 ? -pos - w : pos;
      if (outside(x, x + w)) {
        const id = `wild-${side}-${thing}-${i}`;
        const z = 90 + (i % 4) * 2;
        const p = put(id, sprite, x, { z });
        const kind = WILD_SOURCE[thing];
        // 바위·덤불 옆(마을 쪽)에 서서 일한다. 덤불에는 딸 수 있는 열매가 달려 있다
        if (kind) {
          const overlay = kind === "bush" ? `${id}-berries` : undefined;
          if (overlay) put(overlay, "berries", x, { z: z + 1 });
          sources.push({ id, kind, res: SOURCE_RES[kind], x: Math.round(dir < 0 ? p.x + w + 3 : p.x - 3), face: Math.round(centerOf(p)), overlay });
        }
        if (thing === "flowers") {
          pois.push({ key: id, kind: "flowers", x: Math.round(centerOf(p)), enter: false, act: "idle", when: "day", label: "들꽃" });
          flowerSpots.push(Math.round(centerOf(p)));
        }
      }
      pos += w + 5 + Math.floor(townHash(i, seed, 52 + dir) * 9);
    }
  }

  // 숲의 동물: 야생일수록 많다. 토끼는 숲 가장자리 풀밭에서 깡충깡충, 새는 나무 꼭대기, 나비는 들꽃 둘레(겨울엔 없다),
  // 밤에는 토끼·나비가 숲으로 들어가고 반딧불이 뜬다(겨울엔 없다)
  const critters: TownCritter[] = [];
  const lim = (x: number) => Math.max(-half + 8, Math.min(half - 8, x));
  const rabbits = tierNo <= 2 ? 3 : tierNo <= 5 ? 2 : 1;
  for (let i = 0; i < rabbits; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    // 야생에서는 첫 토끼가 빈터 한가운데에서 논다
    const home = tierNo === 1 && i === 0 ? 18 : dir > 0 ? extentR + 10 + logged / 2 + i * 18 : extentL - 10 - logged / 2 - i * 18;
    critters.push({ id: `rabbit-${i}`, kind: "rabbit", variant: townHash(i, seed, 91) < 0.5 ? 0 : 1, x: lim(home), y: 0, lo: lim(home - 24), hi: lim(home + 24) });
  }
  const birdTrees = [...perches].sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  const birds = Math.min(birdTrees.length, tierNo <= 5 ? 3 : 2);
  for (let i = 0; i < birds; i++) {
    const t = birdTrees[Math.min(birdTrees.length - 1, i * 3 + Math.floor(townHash(i, seed, 93) * 3))];
    critters.push({ id: `bird-${i}`, kind: "bird", variant: i % 2, x: t.x, y: t.y, lo: -half + 4, hi: half - 4, perch: t.id });
  }
  if (season !== "winter") {
    const anchors = flowerSpots.length > 0 ? [...flowerSpots].sort((a, b) => Math.abs(a) - Math.abs(b)) : [extentL - 20, extentR + 20];
    const flies = tierNo <= 2 ? 3 : 2;
    for (let i = 0; i < flies; i++) {
      const a = anchors[i % anchors.length];
      critters.push({ id: `butterfly-${i}`, kind: "butterfly", variant: i % 2, x: lim(a), y: 10 + i * 3, lo: lim(a - 18), hi: lim(a + 18) });
    }
    if (night) {
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const x = lim(dir < 0 ? extentL - 8 - Math.floor(i / 2) * 26 : extentR + 8 + Math.floor(i / 2) * 26);
        critters.push({ id: `firefly-${i}`, kind: "firefly", variant: 0, x, y: 6 + Math.round(townHash(i, seed, 95) * 16), lo: lim(x - 12), hi: lim(x + 12) });
      }
    }
  }

  // 주민: 콩이 하나에서 시작해, 다 지은 집마다 정해진 수만큼, 다 지은 분야 건물마다 공부하는 친구 한 명씩 늘어난다.
  // 앞쪽 주민부터 공사장 일자리(마을 공사 먼저)를 맡고, 나머지는 공부하거나 마을 일을 한다.
  const fieldsBuilt = FIELD_ORDER.filter((f) => fieldDoors.has(f));
  const residents = homes.reduce((n, h) => n + h.residents, 0);
  const population = Math.min(MAX_VILLAGERS, 1 + residents + fieldsBuilt.length);
  const homeSlots: number[] = [heroHome];
  homes.forEach((h) => {
    for (let k = 0; k < h.residents; k++) homeSlots.push(h.x);
  });
  sites.sort((a, b) => Number(b.main) - Number(a.main));
  // 아직 자원이 하나도 닿지 않은 공사장(터만 있는 곳)은 일자리가 아니다
  const builderJobs = sites.filter((s) => s.pct > 0).flatMap((s) => s.spots);
  const workPois = pois.filter(
    (p) => !["home", "shade", "flowers", "fire", "log", "bench", "stargaze", "inn", "build", "scaffold"].includes(p.kind) && p.when !== "night"
  );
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
    const scholar = i >= homeSlots.length ? fieldsBuilt[i - homeSlots.length] : undefined;
    let job: string;
    if (i < builderJobs.length) job = builderJobs[i];
    else if (scholar) job = `field-${scholar}:study`;
    else if (workPois.length > 0) job = workPois[(i + seed) % workPois.length].key;
    else {
      // 일거리가 없으면 쉰다: 콩이는 큰 나무 그늘, 친구들은 모닥불·통나무 의자 곁(있는 곳만)
      const rest = (hero ? ["bigtree-shade"] : ["fire-l", "fire-r", "log-1", "log-2", "bigtree-shade"]).filter((k) => pois.some((p) => p.key === k));
      job = rest[i % rest.length] ?? "bigtree-shade";
    }
    const homeX = scholar ? (fieldDoors.get(scholar) ?? heroHome) : (homeSlots[i] ?? heroHome);
    const at = pois.find((p) => p.key === job);
    const steady = at && (at.act === "sit" || at.kind === "build" || at.kind === "scaffold");
    const jitter = Math.round((townHash(i, seed, 51) - 0.5) * 16);
    villagers.push({
      id: i,
      name,
      bean,
      hero,
      x: Math.round(at ? at.x + (steady ? 0 : jitter) : jitter),
      homeX: Math.round(homeX),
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
  // 사람이 만든 것이 보이는가(터만 잡은 공사장은 보이지 않는다)
  const manMade = props.some((p) => p.done || p.sprite === "stump" || p.sprite === "site-piles" || (!!p.site && p.site.rows > 0));

  return {
    progress,
    tier: progress.tier,
    nextTier: progress.nextTier,
    wild: tierNo === 1 && !manMade,
    width,
    height: tallest + HEADROOM,
    season,
    night,
    props,
    campfireX,
    heroHome,
    villagers,
    pois,
    sites,
    sources,
    critters,
    perches,
    fields,
    population,
    buildings: props.filter((p) => p.building).length,
    balloon: tierNo >= 8,
    rails: stationBuilt,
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
  /** 분야 이름(분야 건물 이름 대신 "파이썬" 같은 짧은 이름을 쓰고 싶을 때) */
  fieldTitles: Partial<Record<string, string>>;
}

const SEASON_LINES: Record<Season, string> = {
  spring: "꽃잎이 날려서 코가 간질간질해요",
  summer: "더워요… 일 끝나면 시냇물에 발 담글래요",
  autumn: "낙엽 밟는 소리가 바삭바삭 좋아요",
  winter: "손이 시려도 나무 베기는 계속해요!",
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
  read: "책숲 도서관에서 책 읽는 게 제일 좋아요",
  station: "다음 기차는 언제 오려나요? 칙칙폭폭!",
  lab: "별빛 연구소에서 실험하던 중이에요!",
  rocket: "로켓이 날아오를 때 정말 멋져요!",
};

/** 주민을 들었다 놓았을 때 하는 말. roll은 0 이상 1 미만. */
export function villagerLine(ctx: TownTalkContext, villager: TownVillager, roll: number): string {
  const { plan, villageName, heroName } = ctx;
  const job = plan.pois.find((p) => p.key === villager.job);
  const building = plan.progress.current;
  const lines: string[] = [
    "우와, 하늘을 날았어요!",
    "어질어질… 살살 내려 주세요",
    "문제를 맞히면 나무를 베고 돌을 캐 와요",
    `${josa(villageName, "은/는")} 공부할수록 커져요`,
    SEASON_LINES[plan.season],
    plan.night ? "하암… 오늘 일은 끝! 이제 쉴래요" : "오늘도 영차영차 짓는 중이에요",
  ];
  if (villager.hero) {
    lines.push(
      plan.population > 1 ? `친구가 ${plan.population - 1}명이나 생겼어요. 처음엔 저 혼자였는데!` : "숲에서 혼자 지내지만 토끼랑 새가 있어서 안 심심해요",
      "큰 나무 구멍이 제 집이에요. 아늑해요!"
    );
  } else {
    lines.push(`저는 ${josa(villager.name, "이에요/예요")}. ${josa(heroName, "이/가")} 반겨 줘서 이사 왔어요!`);
  }
  if (job && (job.kind === "build" || job.kind === "scaffold")) {
    const project = BUILD_ORDER.find((p) => job.key.startsWith(`site:${p.key}:`));
    lines.push(
      `${josa(job.label, "을/를")} ${project ? wordsOf(project).did : "짓던"} 중이었어요!`,
      project?.key === "campfire" ? "장작을 차곡차곡 쌓는 중이에요!" : "망치질은 제가 제일 잘해요. 뚝딱뚝딱!"
    );
  } else if (job?.kind === "study" && job.field) {
    const title = ctx.fieldTitles[job.field];
    lines.push(`${job.label}에서 ${title ? `${title} ` : ""}공부하던 중이었어요`, `${josa(job.label, "은/는")} 제가 제일 좋아하는 곳이에요`);
  } else if (job && JOB_LINES[job.kind]) {
    lines.push(JOB_LINES[job.kind]!);
  }
  if (building) {
    const missing = missingText(plan.progress);
    const fire = building.key === "campfire";
    lines.push(
      fire ? `${josa(building.name, "이/가")} 타오르면 정말 따뜻할 거예요!` : `${josa(building.name, "이/가")} 다 지어지면 정말 멋질 거예요!`,
      // "식량 1만 더"는 1만(10,000)으로 읽히므로 "식량 1이 더 필요해요"라고 쓴다
      missing ? `${building.name}까지 ${josa(missing, "이/가")} 더 필요해요!` : `${josa(building.name, "이/가")} 거의 다 됐어요!`
    );
  } else lines.push("우리 마을이 별까지 닿았어요. 정말 멋져요!");
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}

// ─── 눌러 보기 ────────────────────────────────────────────────────
// 마을의 나무·바위·풀·건물·동물에 마우스를 올리면 이름표가 뜨고, 누르면 소리 글자와 부스러기가 튀며 살짝 움직인다.
// 여기서는 무엇인지(이름·소리·부스러기·움직임)만 정한다. 새가 날아가고 토끼가 달아나고, 집을 두드리면 주민이 나오는 일은
// TownStrip이 한다. 놀잇거리일 뿐이라 자원·XP는 바뀌지 않는다.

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
  /** 이름이 없는 그림의 이름(건물·소품은 TownProp.name을 쓴다) */
  label?: string;
  sound: string;
  chips?: TownChips;
  motion?: TownPokeMotion;
  /** 잎이 달린 나무·풀: 가을엔 단풍잎이, 겨울엔 눈이 떨어진다 */
  leafy?: boolean;
}

const KNOCK: ThingRow = { sound: "똑똑!", motion: "bounce" };

const THING_ROWS: Partial<Record<TownSpriteId, ThingRow>> = {
  // 숲
  bigtree: { sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  "tree-round": { label: "참나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  "tree-pine": { label: "소나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  sapling: { label: "어린나무", sound: "쑥쑥!", chips: "leaf", motion: "sway", leafy: true },
  stump: { label: "그루터기", sound: "똑똑!", motion: "bounce" },
  bush: { label: "열매 덤불", sound: "부스럭!", chips: "berry", motion: "sway" },
  grass: { label: "풀숲", sound: "사락사락", chips: "leaf", motion: "sway", leafy: true },
  wildflowers: { label: "들꽃", sound: "살랑살랑", chips: "petal", motion: "sway" },
  "deco-mushroom": { label: "버섯", sound: "뽀잉!", motion: "bounce" },
  rock: { label: "바위", sound: "딱!", chips: "stone", motion: "jolt" },
  boulder: { label: "큰 바위", sound: "쿵!", chips: "stone", motion: "jolt" },
  crystal: { label: "반짝 수정", sound: "반짝!", chips: "spark", motion: "bounce" },
  // 원시·농경 시대
  campfire: { sound: "타닥타닥!", chips: "spark", motion: "bounce" },
  tent: KNOCK,
  log: { sound: "통통!", motion: "bounce" },
  woodpile: { sound: "탁!", chips: "wood", motion: "jolt" },
  beanfield: { sound: "쑥쑥!", chips: "leaf", motion: "sway", leafy: true },
  "hut-a": KNOCK,
  "hut-b": KNOCK,
  well: { sound: "퐁당!", chips: "water", motion: "bounce" },
  noticeboard: { sound: "팔랑!", motion: "bounce" },
  "site-piles": { sound: "차곡차곡", motion: "bounce" },
  // 마을·읍내 시대
  "cottage-a": KNOCK,
  "cottage-b": KNOCK,
  "house-a": KNOCK,
  "house-b": KNOCK,
  inn: KNOCK,
  bakery: { sound: "고소한 냄새~", motion: "bounce" },
  "stall-a": { sound: "어서 오세요!", motion: "bounce" },
  "stall-b": { sound: "어서 오세요!", motion: "bounce" },
  bridge: { sound: "졸졸졸", chips: "water", motion: "bounce" },
  signpost: { sound: "삐걱!", motion: "sway" },
  "deco-lamp": { sound: "깜빡!", motion: "sway" },
  "deco-bench": { sound: "쉬어 가요~", motion: "bounce" },
  "deco-flowers": { sound: "향긋!", chips: "petal", motion: "sway" },
  "deco-fence": { sound: "탁탁!", motion: "jolt" },
  "deco-swing": { sound: "흔들흔들!", motion: "sway" },
  "deco-pond": { sound: "퐁당!", chips: "water" },
  "deco-telescope": { sound: "반짝반짝!", chips: "spark", motion: "bounce" },
  "deco-balloon": { label: "열기구", sound: "둥실둥실!" },
  // 왕국 시대
  wall: { label: "성벽", sound: "탄탄!", motion: "jolt" },
  gate: { sound: "끼이익!", motion: "bounce" },
  castle: { sound: "빰빠밤!", motion: "bounce" },
  // 분야 건물
  school: { sound: "딩동댕!", motion: "bounce" },
  clocktower: { sound: "댕~ 댕~", motion: "bounce" },
  forge: { sound: "깡! 깡!", chips: "spark", motion: "bounce" },
  archive: { sound: "사각사각", motion: "bounce" },
  greenhouse: { sound: "쑥쑥!", chips: "leaf", motion: "bounce" },
  pagoda: { sound: "딩~", motion: "bounce" },
  postoffice: { sound: "편지 왔어요!", motion: "bounce" },
  windmill: { sound: "빙글빙글!", motion: "bounce" },
  workshop: { sound: "뚝딱!", chips: "wood", motion: "bounce" },
  // 학문·기계·우주 시대
  library: { sound: "쉿!", motion: "bounce" },
  observatory: { sound: "반짝반짝!", chips: "spark", motion: "bounce" },
  station: { sound: "칙칙폭폭!", motion: "bounce" },
  tower: { sound: "삐삐삐!", chips: "spark", motion: "bounce" },
  lab: { sound: "삐빅!", chips: "spark", motion: "bounce" },
  launchpad: { sound: "출발 준비 완료!" },
  rocket: { sound: "출발 준비 완료!" },
  train: { label: "기차", sound: "칙칙폭폭!" },
};

/**
 * 겹쳐 그린 그림이 속한 그림 id: 덤불 열매 → 덤불, 풍차 날개 → 풍차, 발사대 위 로켓 → 발사대.
 * 마우스를 올리거나 누르면 함께 빛나고 함께 움직인다.
 */
export function townOwnerId(id: string): string {
  if (id === "rocket-ship") return "rocket";
  return id.replace(/-(berries|blades)$/, "");
}

/** 마을 그림 하나가 무엇인지(이름표·소리·부스러기·움직임). 눌러 볼 것이 아니면 null */
export function townThing(p: Pick<TownProp, "sprite" | "name" | "frame" | "site">, season: Season): TownThing | null {
  const row = THING_ROWS[p.sprite];
  if (!row) return null;
  const pile = p.sprite === "site-piles" ? RESOURCES[p.frame] : undefined;
  const label = pile ? `모아 둔 ${RESOURCE_INFO[pile].name}` : (p.name ?? row.label);
  if (!label) return null;
  // 공사 중인 건물은 망치 소리가 난다(아직 흔들 것이 없다)
  if (p.site) return { label: `${label} · 짓는 중`, sound: "뚝딱뚝딱!", chips: "wood", motion: null };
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

/** 숲의 동물(그림 줄마다 색이 달라 이름도 다르다) */
export function critterThing(c: Pick<TownCritter, "kind" | "variant">): TownThing {
  const row = CRITTER_THINGS[c.kind];
  return { label: row.labels[c.variant === 1 ? 1 : 0], sound: row.sound, chips: null, motion: null };
}

/** 문을 두드렸을 때 안에서 나온 주민이 하는 말. roll은 0 이상 1 미만 */
export function doorLine(hero: boolean, roll: number): string {
  const lines = hero ? ["불렀어요?", "네~ 나가요!", "누가 왔나 했어요!"] : ["누구세요?", "네~ 나가요!", "놀러 왔어요?", "안녕하세요!"];
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}
