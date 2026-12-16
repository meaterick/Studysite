import type { ThemeId } from "./shop";
import { KST_OFFSET_MS } from "./time";

// 콩룡 마을의 계절과 밤. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다.
// 마을에는 하늘·언덕 같은 배경이 없다. 계절은 나무 색과 지붕의 눈으로, 밤은 창문 불빛과 집에 들어간 주민으로 드러난다.

export type Season = "spring" | "summer" | "autumn" | "winter";

/** 나무 그림 칸 순서와 같다 */
export const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];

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

/** 한국 시간으로 밤(19시~다음 날 6시 전)이면 주민이 집에 들어가고 창문에 불이 켜진다. */
export function isNightAt(now: number): boolean {
  const hour = kstDate(now).getUTCHours();
  return hour >= 19 || hour < 6;
}
