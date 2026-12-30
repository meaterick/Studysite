import { KST_OFFSET_MS } from "./time";

// 콩 마을의 계절과 밤. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다.
// 3D 장면(town3d)이 이 값으로 나무 색과 쌓인 눈, 하늘과 햇빛, 창문 불빛, 주민이 집에 들어가는 때를 정한다.

export type Season = "spring" | "summer" | "autumn" | "winter";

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

/** 한국 시간으로 밤(19시~다음 날 6시 전)이면 주민이 집에 들어가고 창문에 불이 켜진다. */
export function isNightAt(now: number): boolean {
  const hour = kstDate(now).getUTCHours();
  return hour >= 19 || hour < 6;
}
