// 한국 시간 계산(서버와 브라우저 공용). 한국은 일광 절약 시간이 없어 UTC+9로 고정해 계산한다.

export const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘 0시(한국 시간)를 UTC ISO 문자열로 */
export function startOfTodayKst(now: number): string {
  return new Date(kstDayNumber(now) * DAY_MS - KST_OFFSET_MS).toISOString();
}

/** 한국 시간 기준 날짜 번호(1970-01-01이 0) */
export function kstDayNumber(now: number): number {
  return Math.floor((now + KST_OFFSET_MS) / DAY_MS);
}
