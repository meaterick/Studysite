// 콩이 그림(public/sprites/hero/era-N.webp)의 칸 차례. scripts/town/render.mjs가 이 차례로 찍고, HeroSprite가 이 차례로 읽는다.

export const HERO_FRAMES = ["idle", "blink", "walk-1", "walk-2", "walk-3", "walk-4", "read-1", "read-2", "cheer-1", "cheer-2", "sleep-1", "sleep-2"] as const;

export type HeroFrame = (typeof HERO_FRAMES)[number];

/** 한 칸의 너비와 높이 비율 */
export const HERO_RATIO = 5 / 6;
