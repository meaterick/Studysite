import { isIP } from "node:net";

/** 정확한 IP 하나만 정규형으로 받는다: 포트·대역·zone id·호스트 이름·목록은 빈 문자열. */
export function normalizeIp(raw: unknown): string {
  if (typeof raw !== "string" || raw.includes("%") || raw.length > 64) return "";
  const value = raw.trim();
  const family = isIP(value);
  if (family === 4) return value;
  if (family !== 6) return "";
  const ip = new URL(`http://[${value}]`).hostname.slice(1, -1).toLowerCase();
  const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(ip);
  if (!mapped) return ip;
  const high = parseInt(mapped[1], 16), low = parseInt(mapped[2], 16);
  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
}

/** 내부·루프백·링크 로컬·멀티캐스트·CGNAT 주소는 차단 대상이 아니다(공유 인프라를 막지 않는다). */
export function isBannableIp(raw: unknown): boolean {
  const ip = normalizeIp(raw);
  if (!ip) return false;
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
  }
  // 전역 유니캐스트(2000::/3)만. IPv4 매핑 주소는 위에서 IPv4로 바뀌었다.
  const first = parseInt(ip.split(":")[0], 16);
  return first >= 0x2000 && first <= 0x3fff;
}

/** 본인에게 보여 줄 때 쓰는 부분 가림(203.0.113.x · 2001:db8:1::/48 수준). */
export function maskIp(raw: unknown): string {
  const ip = normalizeIp(raw);
  if (!ip) return "";
  if (isIP(ip) === 4) return ip.replace(/\.\d+$/, ".x");
  const [head, tail] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = tail === undefined ? [] : tail ? tail.split(":") : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return `${groups.slice(0, 3).join(":")}::/48`;
}
