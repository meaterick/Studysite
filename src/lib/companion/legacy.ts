import { TILE_MAX } from "./land";

// 옆에서 본 도트 마을(들판 한 줄, x는 그림 픽셀)을 섬으로 한 번 옮길 때만 쓰는 값.
// 종류마다 예전 그림의 너비와, 섬에서 어느 줄에 놓기 시작할지(뒤 → 앞)를 적는다. 자리는 town.ts의 settleLegacy가 정한다.

const FAR = -9;
const TREE = -6;
const BACK = -3;
const FRONT = 3;

const LEGACY: Record<string, readonly [width: number, row: number]> = {
  tent: [18, BACK],
  "hut-a": [20, BACK],
  "hut-b": [20, BACK],
  "cottage-a": [22, BACK],
  "cottage-b": [22, BACK],
  "house-a": [24, BACK],
  "house-b": [24, BACK],
  inn: [30, BACK],
  castle: [60, FAR],
  campfire: [14, FRONT],
  woodpile: [15, BACK],
  beanfield: [22, BACK],
  well: [12, BACK],
  noticeboard: [10, BACK],
  bakery: [24, BACK],
  "stall-a": [18, BACK],
  "stall-b": [18, BACK],
  bridge: [40, BACK],
  windmill: [22, BACK],
  postoffice: [26, BACK],
  clocktower: [16, BACK],
  forge: [28, BACK],
  workshop: [26, BACK],
  greenhouse: [30, BACK],
  gate: [26, BACK],
  wall: [24, FAR],
  school: [26, BACK],
  library: [30, BACK],
  observatory: [22, BACK],
  archive: [30, BACK],
  pagoda: [22, BACK],
  station: [38, BACK],
  tower: [16, BACK],
  lab: [34, BACK],
  rocket: [30, BACK],
  log: [12, FRONT],
  signpost: [9, FRONT],
  "deco-flowers": [14, FRONT],
  "deco-fence": [16, FRONT],
  "deco-bench": [12, FRONT],
  "deco-lamp": [5, FRONT],
  "deco-swing": [16, FRONT],
  "deco-pond": [28, FRONT],
  "deco-telescope": [12, FRONT],
  "deco-balloon": [16, TREE],
  "tree-round": [16, TREE],
  "tree-pine": [13, TREE],
  sapling: [7, FRONT],
  bush: [11, FRONT],
  grass: [9, FRONT],
  wildflowers: [11, FRONT],
  "deco-mushroom": [14, FRONT],
  rock: [12, FRONT],
  boulder: [20, FRONT],
  crystal: [16, FRONT],
};

/** 예전 들판의 반폭(그림 픽셀) */
export const LEGACY_HALF = 270;

/** 예전 자리(왼쪽 끝 x)가 섬에서 놓이고 싶은 가운데 자리 */
export function legacySpot(kind: string, x: number): { x: number; z: number } {
  const [width, row] = LEGACY[kind] ?? [16, FRONT];
  return { x: ((x + width / 2) / LEGACY_HALF) * (TILE_MAX - 2), z: row };
}

/** 새 자리를 예전 x로 적는 값(무중단 배포 중 잠깐 함께 도는 이전 버전이 읽는다) */
export function legacyX(centerX: number): number {
  return Math.max(-LEGACY_HALF, Math.min(LEGACY_HALF - 60, Math.round((centerX / (TILE_MAX - 2)) * LEGACY_HALF)));
}
