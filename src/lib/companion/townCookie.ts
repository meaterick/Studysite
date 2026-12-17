// 허브의 콩 마을에서 "여기까지 받은 보상의 자원은 이미 공사장에 닿았다"를 기억하는 쿠키(서버·브라우저 공용).
// 서버는 이 시각 뒤에 받은 보상만 콩이와 친구들이 숲에서 모아 올 자원으로 보고, 그만큼 덜 지어진 마을을 먼저 그린다.
// 값은 "<마을 열쇠>.<밀리초>"이다. 마을 열쇠는 사용자마다 달라서, 같은 브라우저를 다른 사람이 쓰면 맞지 않아 무시된다.

export const TOWN_SEEN_COOKIE = "kong_town_seen";

const VALUE = /^([0-9a-f]{8,32})\.(\d{1,15})$/;

/** 쿠키 값에서 본 시각(ms)을 읽는다. 열쇠가 다르거나 형식이 틀리면 null */
export function parseTownSeen(raw: string | undefined, key: string): number | null {
  if (!raw) return null;
  const m = VALUE.exec(raw);
  if (!m || m[1] !== key) return null;
  const ms = Number(m[2]);
  return Number.isSafeInteger(ms) ? ms : null;
}

/** 브라우저가 document.cookie에 그대로 쓰는 문자열(1년 동안 기억) */
export function townSeenCookie(key: string, ms: number): string {
  return `${TOWN_SEEN_COOKIE}=${key}.${Math.max(0, Math.floor(ms))}; path=/; max-age=31536000; samesite=lax`;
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
