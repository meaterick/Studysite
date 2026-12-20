// 허브의 콩 마을에서 "여기까지 받은 자원은 이미 알렸다"를 기억하는 쿠키(서버·브라우저 공용).
// 서버는 지금까지 모은 자원(처음 선물 + 맞힌 문제만큼)과 이 값을 견주어, 그 뒤에 새로 생긴 자원을 콩이가 알리게 한다.
// 값은 "<마을 열쇠>.<모은 자원>"이다. 마을 열쇠는 사용자마다 달라서, 같은 브라우저를 다른 사람이 쓰면 맞지 않아 무시된다.

export const TOWN_INCOME_COOKIE = "kong_town_income";

const VALUE = /^([0-9a-f]{8,32})\.(\d{1,15})$/;

/** 쿠키 값에서 지난번까지 모은 자원을 읽는다. 열쇠가 다르거나 형식이 틀리면 null */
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

// "마을 키우는 법" 안내를 이미 본 사람(마을 열쇠)을 기억하는 쿠키. 안내는 처음 온 날(과 아직 아무것도 짓지 않았을 때)에만
// 펼쳐 두고, 그다음부터는 접어 둔다(상자의 "키우는 법" 버튼으로 언제든 다시 연다).
export const TOWN_GUIDE_COOKIE = "kong_town_guide";

/** 이 마을 열쇠의 주인이 안내를 이미 봤나 */
export function townGuideSeen(raw: string | undefined, key: string): boolean {
  return !!raw && raw === key;
}

/** 브라우저가 document.cookie에 그대로 쓰는 문자열(1년 동안 기억) */
export function townGuideCookie(key: string): string {
  return `${TOWN_GUIDE_COOKIE}=${key}; path=/; max-age=31536000; samesite=lax`;
}
