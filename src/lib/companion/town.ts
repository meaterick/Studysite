import { RESOURCES, RESOURCE_INFO, XP_PER_UNIT, type Resource } from "./rules";
import { TILE_MAX, meadowRect, planWild, rectsMeet, type TileRect } from "./land";
import { legacySpot } from "./legacy";

// 콩 마을: 바다 위 섬의 야생 숲 빈터에서 맨몸 콩이 하나로 시작해, 숲에서 모은 재료로 문명을 한 시대씩 일으키는 3D 마을.
// 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지). 땅과 숲은 land.ts, 주민과 일하는 자리는 life.ts,
// 그리는 일은 components/companion/town3d가 맡는다.
//
// - 처음엔 콩이 혼자다. 집도 친구도 없고, 빈터 둘레에 나무·바위·열매 덤불·풀·들꽃만 있다.
//   숲의 모양은 사용자마다 조금 다르지만 늘 같다(planWild: seed로만 정해진다).
// - 자동 채점 문제를 처음 맞히면 콩이에게 기운이 생긴다(5 XP마다 기운 1, 처음 선물 STARTER_ENERGY). 어느 분야의 어떤 문제인지는 상관없다.
// - 숲에서 모으기: 나무를 누르면 콩이가 베어 나무를, 바위를 누르면 캐어 돌을, 열매 덤불을 누르면 따서 열매를 GATHER_YIELD개씩 모아 온다.
//   한 번에 기운 1이 든다. 벤 나무는 그루터기 → 어린나무 → 다시 나무로 자라고, 캔 바위와 딴 덤불도 시간이 지나면 돌아온다(REGROW_MS).
//   숲은 줄어들지 않는다. 학습자가 심은 나무·덤불·바위도 똑같이 모을 수 있다.
// - 모은 재료(나무·돌·열매)로 짓기 목록(BUILD_ITEMS)에서 고른 것을 원하는 자리에 원하는 방향으로 놓으면, 콩이와 친구들이 달려와 짓는다.
//   지은 것은 언제든 옮기거나 돌리거나 허물 수 있고, 허물면 든 재료를 모두 돌려받는다.
// - 놓은 자리의 나무·덤불·바위는 치워지고(허물면 다시 나타난다), 섬 바깥쪽 숲은 무엇을 지어도 그대로 남는다. 서로 겹쳐 놓을 수 없다.
// - 시대마다 과제(ERA_QUESTS)가 있고, 모두 지으면 다음 시대가 열린다(불 → 집·농사 → 마을 → 왕국 → 로켓). 새 시대에는 새 건물을
//   지을 수 있고 콩이의 옷차림이 바뀐다. 열린 시대는 저장하므로 허물어도 닫히지 않는다.
// - 나쁜 일은 일어나지 않는다(무처벌 원칙). 기운과 재료는 저절로 줄지 않고, 지은 것은 학습자가 허물 때만 사라진다.

export const MAX_VILLAGERS = 24;
/** 마을에 놓을 수 있는 것의 수 */
export const MAX_ITEMS = 160;
/** 처음 선물로 주는 기운(첫 정답 전에도 나무를 베어 모닥불과 천막을 지을 만큼) */
export const STARTER_ENERGY = 6;
/** 한 번 모을 때 얻는 재료(나무·돌·열매). 기운 1이 든다 */
export const GATHER_YIELD = 3;
/** 놓을 자리가 겹치면 이 거리(칸) 안에서 가장 가까운 빈자리로 붙인다 */
export const SNAP = 3.5;

// ─── 시대 ────────────────────────────────────────────────────────

export interface TownTier {
  tier: number;
  name: string;
  /** 이 시대의 콩이 옷차림 */
  look: string;
  /** 이 시대가 열리면 콩이에게 일어나는 일(소식) */
  dress: string;
  blurb: string;
}

/** 시대: 야생 숲에서 우주 시대까지. 앞 시대의 과제(ERA_QUESTS)를 모두 지으면 열린다 */
export const TOWN_TIERS: TownTier[] = [
  { tier: 1, name: "야생 숲", look: "맨몸", dress: "", blurb: "숲에 콩이 혼자예요. 먼저 모닥불을 피워요." },
  { tier: 2, name: "원시 시대", look: "가죽옷", dress: "가죽옷을 지어 입었어요", blurb: "불을 피웠어요. 천막을 치고 콩밭을 일궈요." },
  { tier: 3, name: "농경 시대", look: "밀짚모자", dress: "밀짚모자를 썼어요", blurb: "농사를 시작했어요. 우물과 오두막, 게시판을 세워요." },
  { tier: 4, name: "마을 시대", look: "빨간 목도리", dress: "빨간 목도리를 둘렀어요", blurb: "친구들이 모여요. 콩빵집과 가판대, 지붕 집을 지어요." },
  { tier: 5, name: "읍내 시대", look: "멋쟁이 모자", dress: "멋쟁이 모자를 썼어요", blurb: "읍내가 됐어요. 이층집과 풍차, 시계탑을 세워요." },
  { tier: 6, name: "왕국 시대", look: "금관과 망토", dress: "금관을 쓰고 망토를 둘렀어요", blurb: "왕국이 열렸어요. 별빛 성과 성문을 지어요." },
  { tier: 7, name: "문화 시대", look: "학사모와 안경", dress: "학사모와 안경을 썼어요", blurb: "배움의 시대예요. 도서관과 천문대, 학교를 지어요." },
  { tier: 8, name: "기계 시대", look: "작업복과 고글", dress: "작업복을 입고 고글을 썼어요", blurb: "기계의 시대예요. 기차역과 전파탑을 세워요." },
  { tier: 9, name: "우주 시대", look: "우주복", dress: "우주복을 입었어요", blurb: "마지막 시대예요. 연구소를 짓고 로켓을 쏘아 올려요!" },
];

export function safeInt(v: unknown): number {
  return Math.max(0, Math.floor(typeof v === "number" && Number.isFinite(v) ? v : 0));
}

/** 시대 번호(1~9, 벗어나면 가까운 끝)의 시대 */
export function tierAt(era: number): TownTier {
  return TOWN_TIERS[Math.max(1, Math.min(TOWN_TIERS.length, safeInt(era))) - 1];
}

/** 과제가 생기기 전에는 가장 크게 지었던 규모(든 재료 수)로 시대를 열었다. 그때 연 시대는 그대로 이어 받는다 */
const LEGACY_ERA_AT = [0, 6, 36, 120, 300, 660, 1350, 2400, 3900];

export function legacyEraOf(peak: number): number {
  return LEGACY_ERA_AT.reduce((era, at, i) => (safeInt(peak) >= at ? i + 1 : era), 1);
}

/** 시대의 과제 하나: 이 가운데 하나를 지으면 끝난다(첫 번째가 과제를 눌렀을 때 고르는 것) */
export interface EraQuest {
  name: string;
  kinds: readonly string[];
}

const quest = (name: string, ...kinds: string[]): EraQuest => ({ name, kinds });

/** 시대별 과제(TOWN_TIERS 차례). 모두 지으면 다음 시대가 열린다. 마지막 시대의 과제를 다 지으면 문명이 완성된다 */
export const ERA_QUESTS: readonly (readonly EraQuest[])[] = [
  [quest("모닥불", "campfire")],
  [quest("천막", "tent"), quest("콩밭", "beanfield")],
  [quest("우물", "well"), quest("오두막", "hut-a", "hut-b"), quest("게시판", "noticeboard")],
  [quest("콩빵집", "bakery"), quest("가판대", "stall-a", "stall-b"), quest("지붕 집", "cottage-a", "cottage-b")],
  [quest("이층집", "house-a", "house-b"), quest("풍차", "windmill"), quest("시계탑", "clocktower")],
  [quest("별빛 성", "castle"), quest("성문", "gate")],
  [quest("도서관", "library"), quest("천문대", "observatory"), quest("학교", "school")],
  [quest("기차역", "station"), quest("전파탑", "tower")],
  [quest("연구소", "lab"), quest("로켓", "rocket")],
];

export function questsOf(era: number): readonly EraQuest[] {
  return ERA_QUESTS[tierAt(era).tier - 1];
}

export function questDone(items: readonly Pick<TownItem, "kind">[], q: EraQuest): boolean {
  return items.some((it) => q.kinds.includes(it.kind));
}

/** era에서 시작해, 과제를 모두 지은 시대를 지나 다다른 시대(내려가지 않는다) */
export function eraAfter(items: readonly Pick<TownItem, "kind">[], era: number): number {
  let e = tierAt(era).tier;
  while (e < TOWN_TIERS.length && questsOf(e).every((q) => questDone(items, q))) e++;
  return e;
}

/** 마지막 시대의 과제까지 모두 지었는가(문명 완성) */
export function civComplete(items: readonly Pick<TownItem, "kind">[], era: number): boolean {
  return tierAt(era).tier === TOWN_TIERS.length && questsOf(era).every((q) => questDone(items, q));
}

// ─── 짓기 목록 ────────────────────────────────────────────────────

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
  | "swing"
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
  /** 뒤에 "볼게요"·"보려면"을 붙이는 꼴 */
  stem: string;
  done: string;
  doing: string;
}

const BUILD: BuildWords = { verb: "지어요", stem: "지어", done: "지었어요", doing: "짓는" };
const PLANT: BuildWords = { verb: "심어요", stem: "심어", done: "심었어요", doing: "심는" };
const PUT: BuildWords = { verb: "놓아요", stem: "놓아", done: "놓았어요", doing: "놓는" };
const RAISE: BuildWords = { verb: "세워요", stem: "세워", done: "세웠어요", doing: "세우는" };
const MAKE: BuildWords = { verb: "만들어요", stem: "만들어", done: "만들었어요", doing: "만드는" };
const STACK: BuildWords = { verb: "쌓아요", stem: "쌓아", done: "쌓았어요", doing: "쌓는" };
const DIG: BuildWords = { verb: "파요", stem: "파", done: "팠어요", doing: "파는" };

export interface TownItemDef {
  /** DB에 적는 이름(바꾸지 않는다) */
  kind: string;
  name: string;
  /** 차지하는 칸: 앞에서 본 너비와 깊이 */
  size: readonly [w: number, d: number];
  /** 드는 재료(나무·돌·열매) */
  recipe: Recipe;
  /** 이 시대부터 지을 수 있다 */
  era: number;
  group: BuildGroup;
  /** 다 지으면 사는 주민 수(첫 집에는 콩이가 이사한다) */
  residents?: number;
  poi?: PoiKind;
  /** 마을에 하나만 */
  unique?: boolean;
  words?: BuildWords;
}

/** 재료 수(나무·돌·열매) */
export type Recipe = Record<Resource, number>;

/** 짓기 목록 한 줄: r은 [나무, 돌, 열매] */
type Def = Omit<TownItemDef, "recipe"> & { r: [number, number, number] };

/** 짓기 목록(묶음 안에서는 이 차례로 보인다) */
const DEFS: Def[] = [
  // 집
  { kind: "tent", name: "천막", size: [2, 2], r: [9, 0, 3], era: 1, group: "home", residents: 1, words: { verb: "쳐요", stem: "쳐", done: "쳤어요", doing: "치는" } },
  { kind: "hut-a", name: "초가 오두막", size: [2, 2], r: [21, 3, 6], era: 3, group: "home", residents: 1 },
  { kind: "hut-b", name: "둥근 초가집", size: [2, 2], r: [21, 3, 6], era: 3, group: "home", residents: 1 },
  { kind: "cottage-a", name: "분홍 지붕 집", size: [3, 3], r: [27, 12, 9], era: 4, group: "home", residents: 2 },
  { kind: "cottage-b", name: "하늘 지붕 집", size: [3, 3], r: [27, 12, 9], era: 4, group: "home", residents: 2 },
  { kind: "house-a", name: "이층집", size: [3, 3], r: [45, 30, 15], era: 5, group: "home", residents: 2 },
  { kind: "house-b", name: "다락방 이층집", size: [3, 3], r: [45, 30, 15], era: 5, group: "home", residents: 2 },
  { kind: "inn", name: "달빛 여관", size: [4, 4], r: [54, 36, 30], era: 5, group: "home", residents: 2, poi: "inn" },
  { kind: "castle", name: "별빛 성", size: [7, 7], r: [90, 240, 30], era: 6, group: "home", residents: 2, unique: true },
  // 마을 건물
  { kind: "campfire", name: "모닥불", size: [1, 1], r: [6, 0, 0], era: 1, group: "village", poi: "fire", words: { verb: "피워요", stem: "피워", done: "피웠어요", doing: "피우는" } },
  { kind: "woodpile", name: "장작더미", size: [2, 1], r: [12, 0, 0], era: 2, group: "village", poi: "chop", words: STACK },
  { kind: "beanfield", name: "콩밭", size: [3, 3], r: [3, 0, 15], era: 2, group: "village", poi: "farm", words: { verb: "일궈요", stem: "일궈", done: "일궜어요", doing: "일구는" } },
  { kind: "well", name: "우물", size: [2, 2], r: [6, 18, 0], era: 3, group: "village", poi: "well", words: DIG },
  { kind: "noticeboard", name: "마을 게시판", size: [2, 1], r: [15, 3, 0], era: 3, group: "village", poi: "board", words: RAISE },
  { kind: "bakery", name: "콩빵집", size: [3, 3], r: [27, 21, 24], era: 4, group: "village", poi: "bakery" },
  { kind: "stall-a", name: "과일 가판대", size: [2, 2], r: [24, 0, 18], era: 4, group: "village", poi: "shop", words: RAISE },
  { kind: "stall-b", name: "채소 가판대", size: [2, 2], r: [24, 0, 18], era: 4, group: "village", poi: "shop", words: RAISE },
  { kind: "bridge", name: "돌다리", size: [4, 2], r: [12, 48, 0], era: 5, group: "village", words: PUT },
  { kind: "windmill", name: "풍차", size: [3, 3], r: [54, 27, 9], era: 5, group: "village", poi: "visit" },
  { kind: "postoffice", name: "우체국", size: [3, 3], r: [45, 39, 6], era: 5, group: "village", poi: "visit" },
  { kind: "clocktower", name: "시계탑", size: [3, 3], r: [36, 72, 0], era: 5, group: "village", poi: "visit", words: RAISE },
  { kind: "forge", name: "대장간", size: [3, 3], r: [36, 78, 6], era: 6, group: "village", poi: "visit" },
  { kind: "workshop", name: "공방", size: [3, 3], r: [72, 42, 6], era: 6, group: "village", poi: "visit" },
  { kind: "greenhouse", name: "온실", size: [3, 4], r: [45, 30, 45], era: 6, group: "village", poi: "visit" },
  { kind: "gate", name: "성문", size: [3, 1], r: [18, 42, 0], era: 6, group: "village", words: RAISE },
  { kind: "wall", name: "성벽", size: [3, 1], r: [0, 30, 0], era: 6, group: "village", words: STACK },
  { kind: "school", name: "학교", size: [5, 4], r: [90, 78, 12], era: 7, group: "village", poi: "visit" },
  { kind: "library", name: "책숲 도서관", size: [4, 4], r: [135, 90, 15], era: 7, group: "village", residents: 1, poi: "read" },
  { kind: "observatory", name: "별 보는 천문대", size: [4, 4], r: [72, 156, 12], era: 7, group: "village", residents: 1, poi: "stargaze" },
  { kind: "archive", name: "기록관", size: [4, 4], r: [105, 99, 6], era: 7, group: "village", poi: "visit" },
  { kind: "pagoda", name: "층층탑", size: [3, 3], r: [126, 78, 6], era: 7, group: "village", poi: "visit", words: RAISE },
  { kind: "station", name: "칙칙폭폭 기차역", size: [6, 4], r: [150, 186, 24], era: 8, group: "village", poi: "station", unique: true },
  { kind: "tower", name: "반짝 전파탑", size: [3, 3], r: [36, 144, 0], era: 8, group: "village", words: RAISE },
  { kind: "lab", name: "별빛 연구소", size: [4, 4], r: [165, 255, 30], era: 9, group: "village", residents: 2, poi: "lab" },
  { kind: "rocket", name: "별빛 로켓", size: [4, 4], r: [270, 570, 60], era: 9, group: "village", poi: "rocket", unique: true, words: MAKE },
  // 꾸미기
  { kind: "log", name: "통나무 의자", size: [2, 1], r: [3, 0, 0], era: 1, group: "deco", poi: "log", words: MAKE },
  { kind: "signpost", name: "표지판", size: [1, 1], r: [3, 0, 0], era: 1, group: "deco", words: RAISE },
  { kind: "deco-flowers", name: "꽃밭", size: [1, 1], r: [0, 0, 3], era: 2, group: "deco", poi: "flowers", words: PLANT },
  { kind: "deco-fence", name: "나무 울타리", size: [2, 1], r: [3, 0, 0], era: 2, group: "deco", words: RAISE },
  { kind: "deco-bench", name: "벤치", size: [2, 1], r: [6, 0, 0], era: 3, group: "deco", poi: "bench", words: MAKE },
  { kind: "deco-lamp", name: "가로등", size: [1, 1], r: [3, 6, 0], era: 4, group: "deco", words: RAISE },
  { kind: "deco-swing", name: "그네", size: [2, 2], r: [15, 0, 0], era: 4, group: "deco", poi: "swing", words: MAKE },
  { kind: "deco-pond", name: "작은 연못", size: [3, 3], r: [0, 18, 6], era: 5, group: "deco", poi: "fish", words: DIG },
  { kind: "deco-telescope", name: "망원경", size: [1, 1], r: [12, 18, 0], era: 6, group: "deco", poi: "stargaze", words: PUT },
  { kind: "deco-balloon", name: "열기구", size: [2, 2], r: [45, 0, 45], era: 8, group: "deco", words: { verb: "띄워요", stem: "띄워", done: "띄웠어요", doing: "띄우는" } },
  // 자연
  { kind: "tree-round", name: "참나무", size: [1, 1], r: [0, 0, 6], era: 1, group: "nature", words: PLANT },
  { kind: "tree-pine", name: "소나무", size: [1, 1], r: [0, 0, 6], era: 1, group: "nature", words: PLANT },
  { kind: "sapling", name: "어린나무", size: [1, 1], r: [0, 0, 3], era: 1, group: "nature", words: PLANT },
  { kind: "bush", name: "덤불", size: [1, 1], r: [0, 0, 3], era: 1, group: "nature", words: PLANT },
  { kind: "grass", name: "풀숲", size: [1, 1], r: [0, 0, 3], era: 1, group: "nature", words: PLANT },
  { kind: "wildflowers", name: "들꽃", size: [1, 1], r: [0, 0, 3], era: 1, group: "nature", poi: "flowers", words: PLANT },
  { kind: "deco-mushroom", name: "버섯", size: [1, 1], r: [0, 0, 3], era: 1, group: "nature", words: PLANT },
  { kind: "rock", name: "바위", size: [1, 1], r: [0, 3, 0], era: 1, group: "nature", words: PUT },
  { kind: "boulder", name: "큰 바위", size: [2, 2], r: [0, 6, 0], era: 1, group: "nature", words: PUT },
  { kind: "crystal", name: "반짝 수정", size: [1, 1], r: [0, 24, 0], era: 5, group: "nature", words: PUT },
];

export const BUILD_ITEMS: TownItemDef[] = DEFS.map(({ r, ...d }) => ({ ...d, recipe: { wood: r[0], stone: r[1], food: r[2] } }));

const ITEM_BY_KIND = new Map(BUILD_ITEMS.map((d) => [d.kind, d]));

export function itemDef(kind: string): TownItemDef | undefined {
  return ITEM_BY_KIND.get(kind);
}

export function wordsOf(def: TownItemDef): BuildWords {
  return def.words ?? BUILD;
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

/** 놓인 자리: 왼쪽 뒤 칸(x, z)과 돌린 횟수(0 앞 · 1 오른쪽 · 2 뒤 · 3 왼쪽을 본다) */
export interface TownSpot {
  x: number;
  z: number;
  r: number;
}

/** 마을에 놓인 것 하나 */
export interface TownItem extends TownSpot {
  id: number;
  kind: string;
}

/** 서버가 적어 둔 값: 맞힌 문제로 쌓인 XP, 숲에서 모은 재료와 그러느라 쓴 기운, 지금까지 다다른 시대 */
export interface TownLedger {
  xp: number;
  gathered: Recipe;
  energyUsed: number;
  era: number;
}

/** 마을의 지금 상태(서버가 계산해 마을 화면·레슨 위젯에 넘긴다) */
export interface TownState {
  items: TownItem[];
  /** 지금까지 받은 기운(처음 선물 + 문제를 맞혀 생긴 것) */
  income: number;
  /** 쓸 수 있는 기운(숲에서 한 번 모을 때 1씩 든다) */
  energy: number;
  /** 쓸 수 있는 재료(숲에서 모은 것 − 지금 서 있는 것들에 든 것) */
  materials: Recipe;
  /** 열린 시대 번호(1 야생 숲 ~ 9 우주 시대). 과제를 모두 지으면 올라가고 내려가지 않는다 */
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
  const clean = items.filter((it) => itemDef(it.kind)).map((it) => ({ id: it.id, kind: it.kind, x: it.x, z: it.z, r: it.r }));
  const income = townIncome(ledger.xp);
  const cost = townCost(clean);
  const materials = emptyRecipe();
  for (const r of RESOURCES) materials[r] = Math.max(0, safeInt(ledger.gathered[r]) - cost[r]);
  const rest: Record<string, number> = {};
  for (const [id, at] of Object.entries(taken)) if (typeof at === "number" && Number.isFinite(at)) rest[id] = at;
  return {
    items: clean,
    income,
    energy: Math.max(0, income - safeInt(ledger.energyUsed)),
    materials,
    era: eraAfter(clean, ledger.era),
    taken: rest,
  };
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

// ─── 숲에서 모으기 ─────────────────────────────────────────────────────

const HOUR = 60 * 60 * 1000;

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

/** 모을 수 있는 곳 하나 */
export interface TownSource {
  /** 숲의 것은 "wild-137", 심거나 놓은 것은 "item-12" */
  id: string;
  kind: SourceKind;
  res: Resource;
  name: string;
  /** 가운데 */
  x: number;
  z: number;
  /** 가운데에서 이만큼 떨어져 서서 일한다 */
  reach: number;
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

const REACH: Record<SourceKind, number> = { tree: 0.62, rock: 0.68, boulder: 1.12, bush: 0.7 };

/** 지은 것 하나의 id */
export const itemPropId = (id: number) => `item-${id}`;

/** 놓인 것에 가려 치워진 숲의 것인가(허물면 다시 나타난다) */
export function wildHidden(rect: TileRect, items: readonly TownItem[]): boolean {
  return items.some((it) => {
    const def = itemDef(it.kind);
    return def !== undefined && rectsMeet(rect, footprint(def, it));
  });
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
  const add = (id: string, kind: SourceKind, name: string, x: number, z: number) => {
    const at = input.taken[id];
    const takenAt = typeof at === "number" && Number.isFinite(at) ? at : null;
    out.push({ id, kind, res: SOURCE_RES[kind], name, x, z, reach: REACH[kind], readyAt: takenAt === null ? 0 : takenAt + REGROW_MS[kind], takenAt });
  };
  for (const w of planWild(input.seed)) {
    const kind = SOURCE_OF[w.kind];
    if (kind && !wildHidden(w.rect, input.items)) add(w.id, kind, w.name, w.x, w.z);
  }
  for (const it of input.items) {
    const kind = SOURCE_OF[it.kind];
    const def = itemDef(it.kind);
    if (!kind || !def || input.skip?.has(it.id)) continue;
    const c = centerOf(footprint(def, it));
    add(itemPropId(it.id), kind, def.name, c.x, c.z);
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

/** 이 곳(id)에서 지금 모을 수 있는가: 모을 수 있으면 그곳을, 아니면 까닭을 돌려준다(서버와 마을 화면이 같은 규칙으로 본다) */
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

/** 모을 곳 id 꼴: 숲의 것("wild-137")이나 심은 것("item-12") */
export const SOURCE_ID_RE = /^(wild-\d{1,4}|item-\d{1,9})$/;

/** 한 번 모은 것을 읽기 좋게: "나무 +3" */
export function gatherText(res: Resource): string {
  return `${RESOURCE_INFO[res].name} +${GATHER_YIELD}`;
}

// ─── 놓을 자리 ────────────────────────────────────────────────────

/** 놓인 것이 덮는 칸(옆으로 돌리면 너비와 깊이가 바뀐다) */
export function footprint(def: Pick<TownItemDef, "size">, at: TownSpot): TileRect {
  const [w, d] = def.size;
  return at.r % 2 === 1 ? { x: at.x, z: at.z, w: d, d: w } : { x: at.x, z: at.z, w, d };
}

export function centerOf(r: TileRect): { x: number; z: number } {
  return { x: r.x + r.w / 2, z: r.z + r.d / 2 };
}

/** 놓을 수 없는 까닭 */
export type PlaceProblem = "unknown" | "locked" | "unique" | "full" | "bounds" | "overlap" | "cost";

export const PLACE_PROBLEM_TEXT: Record<PlaceProblem, string> = {
  unknown: "지을 수 없는 것이에요.",
  locked: "아직 열리지 않은 시대의 것이에요.",
  unique: "마을에 하나만 지을 수 있어요.",
  full: `마을에는 ${MAX_ITEMS}개까지 놓을 수 있어요. 무언가를 허물고 놓아 주세요.`,
  bounds: "풀밭 위에만 놓을 수 있어요.",
  overlap: "다른 것과 겹쳐요. 빈자리에 놓아 주세요.",
  cost: "재료가 모자라요. 숲에서 나무·돌·열매를 모아 와요.",
};

const isTile = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= -TILE_MAX && v < TILE_MAX;

/** 놓인 자리 값이 맞는 꼴인가(브라우저에서 온 값을 볼 때) */
export function isSpot(at: { x: unknown; z: unknown; r: unknown }): at is TownSpot {
  return isTile(at.x) && isTile(at.z) && (at.r === 0 || at.r === 1 || at.r === 2 || at.r === 3);
}

/** 풀밭 안이고 다른 것과 겹치지 않는가(옮길 때는 옮기는 것 자신을 뺀다) */
export function fitProblem(items: readonly TownItem[], kind: string, at: TownSpot, ignore?: number): "unknown" | "bounds" | "overlap" | null {
  const def = itemDef(kind);
  if (!def) return "unknown";
  if (!isSpot(at)) return "bounds";
  const rect = footprint(def, at);
  if (!meadowRect(rect)) return "bounds";
  for (const it of items) {
    if (it.id === ignore) continue;
    const other = itemDef(it.kind);
    if (other && rectsMeet(rect, footprint(other, it))) return "overlap";
  }
  return null;
}

/** 새로 놓을 수 있는가 */
export function placeProblem(state: TownState, kind: string, at: TownSpot): PlaceProblem | null {
  const def = itemDef(kind);
  if (!def) return "unknown";
  if (def.era > state.era) return "locked";
  if (def.unique && state.items.some((it) => it.kind === kind)) return "unique";
  if (state.items.length >= MAX_ITEMS) return "full";
  const fit = fitProblem(state.items, kind, at);
  if (fit) return fit;
  if (RESOURCES.some((r) => def.recipe[r] > state.materials[r])) return "cost";
  return null;
}

/** 가운데가 (x, z)에 가장 가깝게 오는 칸 자리 */
export function spotAround(def: Pick<TownItemDef, "size">, x: number, z: number, r: number): TownSpot {
  const f = footprint(def, { x: 0, z: 0, r });
  // 0을 더하면 반올림에서 나온 -0이 0이 된다
  return { x: Math.round(x - f.w / 2) + 0, z: Math.round(z - f.d / 2) + 0, r };
}

/**
 * 가운데가 (x, z)에 가장 가까운 빈자리. reach(칸, 기본 SNAP) 안에 없으면 null.
 * reach를 Infinity로 주면 풀밭 어디든 찾는다.
 */
export function nearestSpot(items: readonly TownItem[], kind: string, x: number, z: number, r: number, ignore?: number, reach = SNAP): TownSpot | null {
  const def = itemDef(kind);
  if (!def) return null;
  const want = spotAround(def, x, z, r);
  if (!fitProblem(items, kind, want, ignore)) return want;
  const f = footprint(def, want);
  const span = Math.min(TILE_MAX * 2, Math.ceil(reach) + 1);
  let best: TownSpot | null = null;
  let bestD = reach * reach;
  for (let dz = -span; dz <= span; dz++) {
    for (let dx = -span; dx <= span; dx++) {
      const at = { x: want.x + dx, z: want.z + dz, r };
      const ox = at.x + f.w / 2 - x;
      const oz = at.z + f.d / 2 - z;
      const d = ox * ox + oz * oz;
      if (d > bestD || (best && d === bestD) || fitProblem(items, kind, at, ignore)) continue;
      best = at;
      bestD = d;
    }
  }
  return best;
}

/**
 * 옆에서 본 마을(한 줄 들판) 때 놓은 것들을 섬에 옮겨 놓는다. 이미 섬에 있는 것(placed)은 건드리지 않는다.
 * 큰 것부터 예전 자리와 비슷한 곳에서 가장 가까운 빈자리를 고르므로 같은 마을은 언제나 똑같이 옮겨진다.
 * 놓을 자리가 끝내 없는 것은 lost에 담는다(부르는 쪽이 허문 것으로 처리하면 재료가 그대로 돌아온다).
 */
export function settleLegacy(placed: readonly TownItem[], old: readonly { id: number; kind: string; x: number }[]): { items: TownItem[]; lost: number[] } {
  const area = (kind: string) => (itemDef(kind)?.size ?? [0, 0]).reduce((a, b) => a * b, 1);
  const order = [...old].filter((it) => itemDef(it.kind)).sort((a, b) => area(b.kind) - area(a.kind) || a.id - b.id);
  const attempt = (find: (items: TownItem[], o: (typeof order)[number]) => TownSpot | null) => {
    const items = [...placed];
    const added: TownItem[] = [];
    const lost: number[] = [];
    for (const o of order) {
      const at = find(items, o);
      if (!at) lost.push(o.id);
      else {
        const it = { id: o.id, kind: o.kind, ...at };
        items.push(it);
        added.push(it);
      }
    }
    return { items: added, lost };
  };
  const near = attempt((items, o) => {
    const want = legacySpot(o.kind, o.x);
    return nearestSpot(items, o.kind, want.x, want.z, 0, undefined, 9) ?? nearestSpot(items, o.kind, want.x, want.z, 0, undefined, Infinity);
  });
  if (near.lost.length === 0) return near;
  // 너무 빽빽한 마을은 뒤에서부터 줄을 맞춰 빈틈없이 놓는다
  const tight = attempt((items, o) => {
    for (const r of [0, 1]) for (let z = -TILE_MAX; z < TILE_MAX; z++) for (let x = -TILE_MAX; x < TILE_MAX; x++) if (!fitProblem(items, o.kind, { x, z, r })) return { x, z, r };
    return null;
  });
  return tight.lost.length < near.lost.length ? tight : near;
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
