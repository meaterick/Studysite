// 콩 마을의 섬. 땅은 한 변이 1인 칸으로 나뉘고, 칸 (x, z)는 [x, x+1) × [z, z+1)을 덮는다. x는 오른쪽, z는 앞(처음 보는 사람 쪽)으로 커진다.
// 서버(자리·모을 곳 확인)와 브라우저(그리기)가 같은 답을 내야 하므로 여기서는 더하기·곱하기·비교만 쓴다.
// (삼각함수는 브라우저마다 마지막 자리가 다를 수 있다. 해안선 같은 겉모습은 town3d/terrain.ts가 따로 정한다.)

/** 짓거나 놓을 수 있는 풀밭의 반지름 */
export const MEADOW_R = 16;
/** 처음에 나무가 없는 빈터의 반지름 */
export const CLEARING_R = 5;
/** 숲이 자라는 곳의 바깥 반지름. 풀밭(MEADOW_R) 바깥의 숲은 무엇을 지어도 그대로 남는다 */
export const WOODS_R = 18.7;
/** 칸 번호의 한계: -TILE_MAX ~ TILE_MAX - 1 */
export const TILE_MAX = 16;

/** 섬 북서쪽 언덕(폭포가 있다): 짓지 못하고 나무도 따로 심는다 */
export const HILL = { x: -13.4, z: -14.6, r: 7.4 } as const;
/** 폭포에서 바다로 흐르는 시내가 지나는 곳 */
export const BROOK = { x: -19.5, z: -5.5, r: 4.2 } as const;

const within = (x: number, z: number, c: { x: number; z: number; r: number }) => (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < c.r * c.r;

/** 이 점이 언덕이나 시내에 걸리는가 */
export function blockedLand(x: number, z: number): boolean {
  return within(x, z, HILL) || within(x, z, BROOK);
}

/** 칸 하나에 지을 수 있는가 */
export function meadowTile(tx: number, tz: number): boolean {
  const x = tx + 0.5;
  const z = tz + 0.5;
  return x * x + z * z <= MEADOW_R * MEADOW_R && !blockedLand(x, z);
}

/** 네모난 자리 하나(왼쪽 뒤 칸 x, z에서 w × d칸) */
export interface TileRect {
  x: number;
  z: number;
  w: number;
  d: number;
}

/** 네모난 자리가 모두 풀밭인가 */
export function meadowRect(r: TileRect): boolean {
  for (let i = 0; i < r.w; i++) for (let j = 0; j < r.d; j++) if (!meadowTile(r.x + i, r.z + j)) return false;
  return true;
}

export function rectsMeet(a: TileRect, b: TileRect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;
}

/** 같은 입력에 늘 같은 [0, 1) 값 */
export function townHash(a: number, b: number, c = 0): number {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// ─── 야생 숲 ─────────────────────────────────────────────────────

/** 숲에 처음부터 있는 것 */
export type WildKind = "tree-round" | "tree-pine" | "bush" | "rock" | "boulder" | "grass" | "wildflowers" | "deco-mushroom" | "crystal";

export interface WildThing {
  /** 늘 같은 이름(모은 기록이 이 이름으로 남는다): "wild-137". 섬을 2칸씩 나눈 구획의 번호다 */
  id: string;
  kind: WildKind;
  name: string;
  /** 차지하는 칸 */
  rect: TileRect;
  /** 서 있는 곳(가운데) */
  x: number;
  z: number;
  /** 돌아선 정도(0~1)와 크기, 모양(0~2) */
  turn: number;
  size: number;
  look: number;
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

/** 구획 하나의 한 변(칸)과, 한 줄에 놓이는 구획 수 */
const PATCH = 2;
const PATCHES = 20;

/**
 * 섬을 세 띠(빈터 둘레 · 숲 · 아무것도 지을 수 없는 바깥 숲)로 나누고, 띠마다 무엇이 얼마나 자라는지(비율)를 정한다.
 * 사용자마다 자리는 달라도 나무·바위·덤불의 수는 같다. 바깥 숲이 늘 남으므로 풀밭을 모두 채워도 모을 것이 있다.
 */
const BANDS: { until: number; grow: [WildKind, number][] }[] = [
  { until: 100, grow: [["tree-round", 0.17], ["tree-pine", 0.11], ["bush", 0.16], ["rock", 0.12], ["boulder", 0.05], ["grass", 0.16], ["wildflowers", 0.12], ["deco-mushroom", 0.05]] },
  { until: 285, grow: [["tree-round", 0.27], ["tree-pine", 0.24], ["bush", 0.09], ["rock", 0.07], ["boulder", 0.05], ["grass", 0.11], ["wildflowers", 0.05], ["deco-mushroom", 0.02], ["crystal", 0.015]] },
  { until: Infinity, grow: [["tree-pine", 0.34], ["tree-round", 0.26], ["bush", 0.14], ["rock", 0.13], ["grass", 0.08], ["crystal", 0.02]] },
];

const wildCache = new Map<number, WildThing[]>();

/** 사용자의 숲(seed로만 정해지므로 서버와 브라우저가 같은 숲을 그린다). 빈터 바깥부터 숲 끝까지, 구획마다 하나씩 자란다. */
export function planWild(seed: number): WildThing[] {
  const key = Math.abs(Math.floor(seed)) || 1;
  const cached = wildCache.get(key);
  if (cached) return cached;
  const bands: { n: number; order: number }[][] = BANDS.map(() => []);
  const spots = new Map<number, { small: [number, number, number, number]; big: [number, number, number, number] }>();
  const free = (x: number, z: number) => x * x + z * z >= (CLEARING_R + 0.6) * (CLEARING_R + 0.6) && x * x + z * z <= WOODS_R * WOODS_R && !blockedLand(x, z);
  for (let n = 0; n < PATCHES * PATCHES; n++) {
    const roll = (salt: number) => townHash(n, key, salt);
    const left = ((n % PATCHES) - PATCHES / 2) * PATCH;
    const back = (Math.floor(n / PATCHES) - PATCHES / 2) * PATCH;
    const tx = left + Math.floor(roll(23) * PATCH);
    const tz = back + Math.floor(roll(24) * PATCH);
    const [ox, oz] = [roll(25) - 0.5, roll(26) - 0.5];
    const small: [number, number, number, number] = [tx, tz, tx + 0.5 + ox * 0.36, tz + 0.5 + oz * 0.36];
    const big: [number, number, number, number] = [left, back, left + 1 + ox * 0.5, back + 1 + oz * 0.5];
    if (!free(small[2], small[3]) || !free(big[2], big[3])) continue;
    spots.set(n, { small, big });
    const at = small[2] * small[2] + small[3] * small[3];
    bands[BANDS.findIndex((b) => at < b.until)].push({ n, order: roll(21) });
  }
  const out: WildThing[] = [];
  bands.forEach((band, b) => {
    band.sort((p, q) => p.order - q.order || p.n - q.n);
    let i = 0;
    let sum = 0;
    for (const [kind, share] of BANDS[b].grow) {
      sum += share;
      for (const end = Math.round(sum * band.length); i < end; i++) {
        const { n } = band[i];
        const roll = (salt: number) => townHash(n, key, salt);
        const w = kind === "boulder" ? PATCH : 1;
        const [tx, tz, x, z] = spots.get(n)![w === 1 ? "small" : "big"];
        out.push({ id: `wild-${n}`, kind, name: WILD_NAMES[kind], rect: { x: tx, z: tz, w, d: w }, x, z, turn: roll(27), size: 0.86 + roll(28) * 0.32, look: Math.floor(roll(29) * 3) });
      }
    }
  });
  if (wildCache.size > 200) wildCache.clear();
  wildCache.set(key, out);
  return out;
}
