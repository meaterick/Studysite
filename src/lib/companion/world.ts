import type { ThemeId } from "./shop";
import { KST_OFFSET_MS, kstDayNumber } from "./time";

// 콩룡 마을의 하늘·계절·날씨. 서버와 브라우저가 함께 쓰는 값과 순수 함수만 둔다.
//
// 그림 크기는 "그림 픽셀(wp)" 단위다. 마을은 1wp를 화면 2px로 그린다(town.ts의 TOWN_SCALE).
// 그림 파일은 scripts/sprites/generate-world.py가 만들며, 크기가 이 표와 같은지 tests/companion에서
// PNG 머리글로 확인한다.

export interface WorldSprite {
  url: string;
  w: number;
  h: number;
}

const sprite = (url: string, w: number, h: number): WorldSprite => ({ url, w, h });

export const SKY_SPRITES = {
  sun: sprite("/sprites/world/sun.png", 24, 24),
  moon: sprite("/sprites/world/moon.png", 20, 20),
  cloudBig: sprite("/sprites/world/cloud-1.png", 44, 18),
  cloudSmall: sprite("/sprites/world/cloud-2.png", 30, 13),
} as const;

// ─── 계절 ────────────────────────────────────────────────────────

export type Season = "spring" | "summer" | "autumn" | "winter";

export const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];

export const SEASON_LABEL: Record<Season, string> = {
  spring: "봄",
  summer: "여름",
  autumn: "가을",
  winter: "겨울",
};

/** 계절마다 마을 뒤에 깔리는 먼 언덕·가까운 언덕(가로로 이어 붙이는 띠) */
export const SEASON_HILLS: Record<Season, { far: WorldSprite; near: WorldSprite }> = {
  spring: { far: sprite("/sprites/world/sakura/far.png", 192, 40), near: sprite("/sprites/world/sakura/near.png", 128, 32) },
  summer: { far: sprite("/sprites/world/meadow/far.png", 192, 40), near: sprite("/sprites/world/meadow/near.png", 128, 32) },
  autumn: { far: sprite("/sprites/world/autumn/far.png", 192, 40), near: sprite("/sprites/world/autumn/near.png", 128, 32) },
  winter: { far: sprite("/sprites/world/snow/far.png", 192, 40), near: sprite("/sprites/world/snow/near.png", 128, 32) },
};

function kstDate(now: number): Date {
  return new Date((Number.isFinite(now) ? now : 0) + KST_OFFSET_MS);
}

/** 한국 시간 기준 진짜 계절: 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울 */
export function seasonAt(now: number): Season {
  const month = kstDate(now).getUTCMonth() + 1;
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

/** 마을 풍경 테마에 따른 계절: 벚꽃 동산은 늘 봄, 눈꽃 동산은 늘 겨울, 사계절 들판은 진짜 계절을 따른다. */
export function seasonForTheme(theme: ThemeId, now: number): Season {
  if (theme === "sakura") return "spring";
  if (theme === "snow") return "winter";
  return seasonAt(now);
}

// ─── 날씨 ────────────────────────────────────────────────────────

export type Weather = "clear" | "cloudy" | "rain" | "snow" | "fog";

export const WEATHER_LABEL: Record<Weather, string> = {
  clear: "맑음",
  cloudy: "구름",
  rain: "비",
  snow: "눈",
  fog: "안개",
};

function dayHash(day: number, salt: number): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (const v of [day & 0xffff, day >>> 16]) {
    h ^= v;
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995) >>> 0;
  h ^= h >>> 15;
  return h / 4294967296;
}

/** 그날(한국 시간)의 날씨. 날짜마다 정해져 있어 하루 동안은 바뀌지 않는다. 겨울엔 비 대신 눈이 온다. */
export function weatherAt(now: number, season: Season): Weather {
  const r = dayHash(kstDayNumber(now), 7);
  if (season === "winter") {
    if (r < 0.42) return "clear";
    if (r < 0.58) return "cloudy";
    if (r < 0.9) return "snow";
    return "fog";
  }
  if (r < 0.52) return "clear";
  if (r < 0.72) return "cloudy";
  if (r < 0.88) return "rain";
  return "fog";
}

/** 토·일요일(한국 시간)은 장날 */
export function isMarketDay(now: number): boolean {
  const day = kstDate(now).getUTCDay();
  return day === 0 || day === 6;
}

// ─── 하루의 빛 ───────────────────────────────────────────────────

export type DayPhase = "dawn" | "day" | "sunset" | "night";

/** 한국 시간으로 새벽(5~7시), 낮(7~17시), 노을(17~19시), 밤(19~5시) */
export function dayPhaseAt(now: number): DayPhase {
  const hour = kstDate(now).getUTCHours();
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
