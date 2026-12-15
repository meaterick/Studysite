import type { DecorationId, ThemeId } from "./shop";
import { KST_OFFSET_MS } from "./time";

// 콩룡의 마당: 내 학습 허브의 콩룡 방(카드 왼쪽 칸)을 채우는 작은 도트 풍경. 서버와 브라우저가 함께 쓰는 값만 둔다.
//
// 그림 크기와 위치는 "그림 픽셀(wp)" 단위다. 마당은 1wp를 화면 2px(YARD_SCALE)로, 콩룡은 3px로 그려
// 주인공이 또렷하게 보이게 한다. 정수 배로만 키우므로 도트가 번지지 않는다. 그림 파일은
// scripts/sprites/generate-world.py가 만들며, 크기가 이 표와 같은지 tests/companion에서 PNG 머리글로 확인한다.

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
  sun: sprite("/sprites/world/sun.png", 24, 24),
  moon: sprite("/sprites/world/moon.png", 20, 20),
  cloudBig: sprite("/sprites/world/cloud-1.png", 44, 18),
  cloudSmall: sprite("/sprites/world/cloud-2.png", 30, 13),
  lampGlow: sprite("/sprites/world/deco/lamp-glow.png", 32, 32),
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

/** 마당 그림 1wp가 화면에서 차지하는 px */
export const YARD_SCALE = 2;
/** 콩룡을 그리는 배율(마당보다 조금 크게 그려 표정이 잘 보이게 한다) */
export const YARD_CHARACTER_SCALE = 3;
/** 땅 띠의 높이(wp) */
export const YARD_GROUND = 40;

/**
 * 마당 속 자리. x는 마당 가운데에서 그림 가운데까지(wp, 오른쪽이 +), feet는 마당 아래쪽에서 발끝까지(wp),
 * z는 겹치는 순서다. 방 너비(데스크톱 280px = 140wp)에 맞춰 가운데에 모아 두고, 방이 넓으면 양옆 나무가 더 보인다.
 */
export interface YardSpot {
  x: number;
  feet: number;
  z: number;
}

export const YARD_FIXED = {
  treeFarLeft: { x: -118, feet: 38, z: 9 },
  treeLeft: { x: -66, feet: 36, z: 10 },
  house: { x: -30, feet: 36, z: 11 },
  bush: { x: 26, feet: 36, z: 12 },
  treeRight: { x: 64, feet: 36, z: 10 },
  treeFarRight: { x: 120, feet: 38, z: 9 },
} as const satisfies Record<string, YardSpot>;

/** 꾸미기 소품 자리(열기구는 하늘에 뜬다) */
export const YARD_DECORATIONS: Record<DecorationId, YardSpot> = {
  balloon: { x: 46, feet: 80, z: 5 },
  swing: { x: 49, feet: 29, z: 21 },
  fence: { x: 48, feet: 35, z: 13 },
  lamp: { x: 22, feet: 25, z: 23 },
  bench: { x: -50, feet: 24, z: 22 },
  pond: { x: -12, feet: -4, z: 39 },
  flowers: { x: -48, feet: 2, z: 40 },
  mushrooms: { x: 34, feet: 1, z: 41 },
  telescope: { x: 56, feet: 4, z: 42 },
};

/** 콩룡이 서는 자리 */
export const YARD_CHARACTER: YardSpot = { x: 0, feet: 10, z: 30 };

// ─── 하루의 빛 ───────────────────────────────────────────────────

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
