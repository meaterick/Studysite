import type { DecorationId, ThemeId } from "./shop";
import { KST_OFFSET_MS } from "./time";

// 콩룡 마을(내 학습 허브의 도트 월드) 배치표. 서버와 브라우저가 함께 쓰는 값과 순수 함수만 둔다.
//
// 그림 크기와 위치는 모두 "월드 픽셀(wp)" 단위다. 화면에서는 CSS 변수 --px(3~5px)를 곱해 정수 배로 키우므로
// 도트가 번지지 않는다. 그림 파일은 scripts/sprites/generate-world.py가 만들며, 크기가 이 표와 같은지
// tests/companion에서 PNG 머리글을 읽어 확인한다.

export interface WorldSprite {
  url: string;
  w: number;
  h: number;
}

const sprite = (url: string, w: number, h: number): WorldSprite => ({ url, w, h });

export interface ThemeSprites {
  far: WorldSprite;
  near: WorldSprite;
  ground: WorldSprite;
  edge: WorldSprite;
  tree: WorldSprite;
  bush: WorldSprite;
  /** 마을 땅이 아래 흙 단면(퀘스트 게시판)으로 넘어가는 띠 */
  soilTop: WorldSprite;
}

function themeSprites(theme: ThemeId): ThemeSprites {
  const base = `/sprites/world/${theme}`;
  return {
    far: sprite(`${base}/far.png`, 192, 40),
    near: sprite(`${base}/near.png`, 128, 32),
    ground: sprite(`${base}/ground.png`, 32, 32),
    edge: sprite(`${base}/edge.png`, 32, 6),
    tree: sprite(`${base}/tree.png`, 44, 60),
    bush: sprite(`${base}/bush.png`, 24, 14),
    soilTop: sprite(`${base}/soil-top.png`, 32, 12),
  };
}

export const THEME_SPRITES: Record<ThemeId, ThemeSprites> = {
  meadow: themeSprites("meadow"),
  sakura: themeSprites("sakura"),
  snow: themeSprites("snow"),
};

export const WORLD_SPRITES = {
  house: sprite("/sprites/world/house.png", 60, 58),
  houseLight: sprite("/sprites/world/house-light.png", 60, 58),
  board: sprite("/sprites/world/board.png", 40, 40),
  sun: sprite("/sprites/world/sun.png", 24, 24),
  moon: sprite("/sprites/world/moon.png", 20, 20),
  cloudBig: sprite("/sprites/world/cloud-1.png", 44, 18),
  cloudSmall: sprite("/sprites/world/cloud-2.png", 30, 13),
  lampGlow: sprite("/sprites/world/deco/lamp-glow.png", 32, 32),
  soil: sprite("/sprites/world/soil.png", 32, 32),
} as const;

export const DECORATION_SPRITES: Record<DecorationId, WorldSprite> = {
  flowers: sprite("/sprites/world/deco/flowers.png", 28, 14),
  mushrooms: sprite("/sprites/world/deco/mushrooms.png", 22, 18),
  fence: sprite("/sprites/world/deco/fence.png", 44, 18),
  bench: sprite("/sprites/world/deco/bench.png", 34, 20),
  lamp: sprite("/sprites/world/deco/lamp.png", 14, 44),
  pond: sprite("/sprites/world/deco/pond.png", 48, 16),
  swing: sprite("/sprites/world/deco/swing.png", 36, 38),
  telescope: sprite("/sprites/world/deco/telescope.png", 26, 30),
  balloon: sprite("/sprites/world/deco/balloon.png", 28, 40),
};

/** 버튼 아이콘 띠(12×12). 순서는 generate-world.py의 UI_ICONS와 같다. */
export const UI_ICON_SPRITE = { url: "/sprites/ui-icons.png", size: 12, count: 6 } as const;
export const UI_ICONS = { heart: 0, book: 1, pencil: 2, bag: 3, brush: 4, sparkle: 5 } as const;
export type UiIconName = keyof typeof UI_ICONS;

/** 마을 무대의 너비(wp). 화면이 더 넓으면 언덕과 땅이 양옆으로 이어지고, 좁으면 옆으로 밀어서 둘러본다. */
export const STAGE_WIDTH = 256;
/** 땅 띠의 높이(wp) */
export const GROUND_HEIGHT = 64;

/** 앞뒤 줄: 발끝이 땅 아래에서 몇 wp 위에 닿는지와 겹치는 순서 */
export const ROWS = {
  back: { feet: 60, z: 10 },
  middle: { feet: 49, z: 20 },
  walk: { feet: 36, z: 30 },
  front: { feet: 21, z: 40 },
} as const;
export type RowName = keyof typeof ROWS;

export interface Placement {
  /** 무대 왼쪽에서 그림 가운데까지(wp) */
  x: number;
  row: RowName;
}

/** 늘 있는 소품 자리 */
export const FIXED_PLACEMENTS = {
  treeLeft: { x: 22, row: "back" },
  house: { x: 78, row: "back" },
  bush: { x: 134, row: "back" },
  board: { x: 178, row: "back" },
  treeRight: { x: 236, row: "back" },
} as const satisfies Record<string, Placement>;

/** 꾸미기 소품 자리(열기구는 하늘에 뜬다) */
export const DECORATION_PLACEMENTS: Record<DecorationId, Placement | { x: number; row: "sky" }> = {
  flowers: { x: 30, row: "front" },
  mushrooms: { x: 98, row: "front" },
  fence: { x: 36, row: "middle" },
  bench: { x: 160, row: "middle" },
  lamp: { x: 115, row: "middle" },
  pond: { x: 178, row: "front" },
  swing: { x: 214, row: "middle" },
  telescope: { x: 238, row: "front" },
  balloon: { x: 50, row: "sky" },
};

/** 콩룡이 산책하는 범위(무대 wp, 그림 가운데 기준) */
export const WALK_RANGE = { min: 44, max: 212 } as const;

// ─── 하루의 때(한국 시간) ─────────────────────────────────────────

export type DayPhase = "dawn" | "day" | "sunset" | "night";

/** 한국 시간으로 새벽(5~7시), 낮(7~17시), 노을(17~19시), 밤(19~5시) */
export function dayPhaseAt(now: number): DayPhase {
  const hour = new Date((Number.isFinite(now) ? now : 0) + KST_OFFSET_MS).getUTCHours();
  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "sunset";
  return "night";
}

export const DAY_PHASE_LABEL: Record<DayPhase, string> = {
  dawn: "새벽",
  day: "낮",
  sunset: "노을",
  night: "밤",
};
