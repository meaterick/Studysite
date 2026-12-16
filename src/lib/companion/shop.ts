import type { RewardSourceKind } from "./rules";

// 콩알(가상 화폐)과 콩알 상점 목록(주민 간식·마을 꾸미기·마을 풍경). 서버와 브라우저가 함께 쓰는 값과 순수 함수만 둔다.
//
// - 콩알은 자동 채점 문항을 "처음" 맞힐 때 경험치와 함께 받는다(다시 풀어도 두 번 받지 않는다).
// - 받은 콩알은 사라지지 않는다. 줄어드는 때는 사용자가 상점에서 직접 무언가를 살 때뿐이다(무처벌 원칙).
// - 간식은 사서 콩 주민들에게 돌리면 힘이 나서 공사가 그만큼(경험치) 더 진행된다. 꾸미기 소품과 테마는 한 번 사면 계속 쓴다.

export const COIN_NAME = "콩알";

/** 보상 종류별 콩알. 문제를 풀수록 쌓이고, 모듈·분야를 끝까지 마치면 한꺼번에 많이 받는다. */
export const COIN_REWARD: Record<RewardSourceKind, number> = {
  check_pass: 5,
  predict_pass: 8,
  lab_pass: 20,
  project_pass: 40,
  module_milestone: 50,
  field_milestone: 200,
};

export const COIN_SPRITE = { url: "/sprites/coin.png", size: 12 } as const;
export const TREAT_SPRITE = { url: "/sprites/treats.png", size: 16, count: 6 } as const;

export type TreatId = "apple" | "milk" | "donut" | "pudding" | "icecream" | "starcandy";
export type DecorationId = "flowers" | "mushrooms" | "fence" | "bench" | "lamp" | "pond" | "swing" | "telescope" | "balloon";
export type ThemeId = "meadow" | "sakura" | "snow";
export type ShopItemId = TreatId | DecorationId | ThemeId;

export interface TreatItem {
  kind: "treat";
  id: TreatId;
  name: string;
  price: number;
  /** 주민들에게 돌렸을 때 더 진행되는 공사(경험치) */
  xp: number;
  /** public/sprites/treats.png 안의 순서(generate-world.py의 TREATS와 같다) */
  icon: number;
  blurb: string;
}

export interface DecorationItem {
  kind: "decoration";
  id: DecorationId;
  name: string;
  price: number;
  blurb: string;
}

export interface ThemeItem {
  kind: "theme";
  id: ThemeId;
  name: string;
  price: number;
  blurb: string;
}

export type ShopItem = TreatItem | DecorationItem | ThemeItem;

/** 비쌀수록 콩알 하나당 경험치가 조금 더 많다(모아서 사는 재미). */
export const TREATS: TreatItem[] = [
  { kind: "treat", id: "apple", name: "사과", price: 10, xp: 6, icon: 0, blurb: "아삭아삭 새콤한 사과" },
  { kind: "treat", id: "milk", name: "우유", price: 20, xp: 12, icon: 1, blurb: "고소한 우유 한 팩" },
  { kind: "treat", id: "donut", name: "도넛", price: 40, xp: 25, icon: 2, blurb: "딸기 크림을 바른 도넛" },
  { kind: "treat", id: "pudding", name: "푸딩", price: 70, xp: 45, icon: 3, blurb: "말랑말랑 캐러멜 푸딩" },
  { kind: "treat", id: "icecream", name: "아이스크림", price: 120, xp: 80, icon: 4, blurb: "민트·딸기 두 덩이" },
  { kind: "treat", id: "starcandy", name: "별사탕", price: 250, xp: 170, icon: 5, blurb: "반짝반짝 별사탕 한 병" },
];

export const DECORATIONS: DecorationItem[] = [
  { kind: "decoration", id: "flowers", name: "꽃밭", price: 30, blurb: "집 앞에 알록달록 꽃이 피어요" },
  { kind: "decoration", id: "mushrooms", name: "버섯 친구", price: 50, blurb: "숲 어귀에 동글동글 버섯이 돋아요" },
  { kind: "decoration", id: "fence", name: "나무 울타리", price: 80, blurb: "집 앞을 아늑하게" },
  { kind: "decoration", id: "bench", name: "벤치", price: 120, blurb: "광장에서 주민이 앉아 쉬어 가요" },
  { kind: "decoration", id: "lamp", name: "가로등", price: 180, blurb: "광장 양쪽, 밤이 되면 불이 켜져요" },
  { kind: "decoration", id: "pond", name: "작은 연못", price: 260, blurb: "마을 끝 연못에서 주민이 낚시해요" },
  { kind: "decoration", id: "swing", name: "그네", price: 400, blurb: "광장 옆에서 주민이 그네를 타요" },
  { kind: "decoration", id: "telescope", name: "망원경", price: 600, blurb: "밤이면 주민이 별을 보러 와요" },
  { kind: "decoration", id: "balloon", name: "열기구", price: 1000, blurb: "마을 위에 둥실둥실 떠 있어요" },
];

export const THEMES: ThemeItem[] = [
  { kind: "theme", id: "meadow", name: "사계절 들판", price: 0, blurb: "진짜 계절을 따라 봄·여름·가을·겨울이 바뀌어요" },
  { kind: "theme", id: "sakura", name: "벚꽃 동산", price: 500, blurb: "언제나 벚꽃이 핀 봄 마을" },
  { kind: "theme", id: "snow", name: "눈꽃 동산", price: 800, blurb: "언제나 소복소복 눈 쌓인 겨울 마을" },
];

export const DEFAULT_THEME: ThemeId = "meadow";

/** 간식은 종류마다 이만큼까지 쌓아 둘 수 있다. */
export const MAX_TREAT_STACK = 99;
/** 한 번에 살 수 있는 간식 수 */
export const MAX_TREAT_BUY = 10;

const ITEMS = new Map<string, ShopItem>([...TREATS, ...DECORATIONS, ...THEMES].map((item) => [item.id, item]));

export function getShopItem(id: unknown): ShopItem | undefined {
  return typeof id === "string" ? ITEMS.get(id) : undefined;
}

export function getTreat(id: unknown): TreatItem | undefined {
  const item = getShopItem(id);
  return item?.kind === "treat" ? item : undefined;
}

export function getTheme(id: unknown): ThemeItem | undefined {
  const item = getShopItem(id);
  return item?.kind === "theme" ? item : undefined;
}

export function isThemeId(id: unknown): id is ThemeId {
  return getTheme(id) !== undefined;
}

/** 지갑: 받은 콩알과 쓴 콩알, 남은 콩알 */
export interface WalletState {
  balance: number;
  earned: number;
  spent: number;
  /** 오늘(한국 시간) 받은 콩알 */
  todayEarned: number;
}

/** 가진 것: 간식 수, 산 소품(마을에 놓았는지), 가진 풍경과 지금 풍경 */
export interface InventoryState {
  treats: Record<TreatId, number>;
  decorations: Record<DecorationId, { owned: boolean; placed: boolean }>;
  themes: ThemeId[];
  theme: ThemeId;
}

export function emptyInventory(): InventoryState {
  return {
    treats: Object.fromEntries(TREATS.map((t) => [t.id, 0])) as Record<TreatId, number>,
    decorations: Object.fromEntries(DECORATIONS.map((d) => [d.id, { owned: false, placed: false }])) as Record<
      DecorationId,
      { owned: boolean; placed: boolean }
    >,
    themes: [DEFAULT_THEME],
    theme: DEFAULT_THEME,
  };
}

/** 1234 → "1,234" */
export function formatCoins(n: number): string {
  return Math.max(0, Math.floor(Number.isFinite(n) ? n : 0)).toLocaleString("ko-KR");
}

/** 주민들이 간식을 나눠 먹고 하는 말. roll은 0 이상 1 미만. */
export function eatLine(treat: TreatItem, roll: number): string {
  const lines = [
    `${treat.name} 냠냠! 다들 고마워해요`,
    `${treat.name} 먹고 힘이 쑥쑥! 영차영차!`,
    `와, ${treat.name}! 망치질이 빨라졌어요`,
    "배가 든든해졌어요. 공사 계속할게요!",
  ];
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}
