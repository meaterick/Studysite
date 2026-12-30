// 콩 마을 화면에서 "여기까지 받은 기운은 이미 알렸다"를 기억하는 쿠키(서버·브라우저 공용).
// 서버는 지금까지 받은 기운(처음 선물 + 맞힌 문제만큼)과 이 값을 견주어, 그 뒤에 새로 생긴 기운을 콩이가 알리게 한다.
// 값은 "<마을 열쇠>.<받은 기운>"이다. 마을 열쇠는 사용자마다 달라서, 같은 브라우저를 다른 사람이 쓰면 맞지 않아 무시된다.

export const TOWN_INCOME_COOKIE = "kong_town_income";

const VALUE = /^([0-9a-f]{8,32})\.(\d{1,15})$/;

/** 쿠키 값에서 지난번까지 받은 기운을 읽는다. 열쇠가 다르거나 형식이 틀리면 null */
export function parseTownIncome(raw: string | undefined, key: string): number | null {
  if (!raw) return null;
  const m = VALUE.exec(raw);
  if (!m || m[1] !== key) return null;
  const n = Number(m[2]);
  return Number.isSafeInteger(n) ? n : null;
}

/** 브라우저가 document.cookie에 그대로 쓰는 문자열(1년 동안 기억) */
export function townIncomeCookie(key: string, income: number): string {
  return `${TOWN_INCOME_COOKIE}=${key}.${Math.max(0, Math.floor(income))}; path=/; max-age=31536000; samesite=lax`;
}

// 짓기 목록에서 고른 목표(짓는 것의 종류)를 기억하는 쿠키. 문제를 풀고 돌아와도 그 재료를 이어서 모은다.
// 값은 "<마을 열쇠>.<종류>"이다. 지을 수 있는 것인지는 화면이 다시 확인한다.
export const TOWN_GOAL_COOKIE = "kong_town_goal";

/** 쿠키 값에서 고른 목표를 읽는다. 다른 사람의 것이거나 형식이 틀리면 null */
export function parseTownGoal(raw: string | undefined, key: string): string | null {
  const m = /^([0-9a-f]{8,32})\.([a-z0-9-]{1,32})$/.exec(raw ?? "");
  return m && m[1] === key ? m[2] : null;
}

/** 브라우저가 document.cookie에 그대로 쓰는 문자열(1년 동안 기억). kind가 null이면 지운다 */
export function townGoalCookie(key: string, kind: string | null): string {
  return `${TOWN_GOAL_COOKIE}=${kind ? `${key}.${kind}` : ""}; path=/; max-age=${kind ? 31536000 : 0}; samesite=lax`;
}
