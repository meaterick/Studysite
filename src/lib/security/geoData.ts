import { isIP } from "node:net";

// 나라별 IP 대역을 다루는 순수 함수. 지역 인터넷 등록 기관(RIR)이 매일 공개하는 할당 통계
// (APNIC delegated-apnic-latest: "apnic|KR|ipv4|1.11.0.0|65536|20100903|allocated")에서 한 나라의 대역을
// 뽑아 병합하고, 요청 IP가 그 안에 있는지 이진 탐색으로 확인한다. 서버(geo.ts)와 목록 갱신 스크립트
// (scripts/security/geo-update.mjs)가 같이 쓴다.

export interface GeoList {
  /** 자료 출처 */
  source: string;
  /** ISO 3166 국가 코드 */
  country: string;
  /** 출처 파일의 기준일(YYYY-MM-DD) */
  sourceDate: string;
  /** 병합한 IPv4 범위 [시작, 끝](양 끝 포함, 32비트 정수), 시작 순 */
  ipv4: [number, number][];
  /** IPv6 할당 [접두사, 길이], 접두사 순 */
  ipv6: [string, number][];
}

export const APNIC_SOURCE = "APNIC delegated-apnic-latest";
export const APNIC_URL = "https://ftp.apnic.net/stats/apnic/delegated-apnic-latest";

export function ipv4ToInt(ip: string): number | null {
  if (isIP(ip) !== 4) return null;
  return ip.split(".").reduce((n, octet) => n * 256 + Number(octet), 0);
}

/**
 * IPv6 주소의 앞 64비트(라우팅 접두사)를 16자리 16진수로. 길이가 같아 문자열 비교가 곧 크기 비교다.
 * 나라별 할당은 /64 이하이므로 이것만으로 판단한다.
 */
export function ipv6High(ip: string): string | null {
  if (isIP(ip) !== 6 || ip.includes("%")) return null;
  let text = ip.toLowerCase();
  // 끝에 붙은 IPv4 표기(::ffff:1.2.3.4 등)는 16비트 그룹 두 개로 바꾼다.
  const dotted = /(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted) {
    const v4 = ipv4ToInt(dotted[1]);
    if (v4 === null) return null;
    text = `${text.slice(0, -dotted[1].length)}${(v4 >>> 16).toString(16)}:${(v4 & 0xffff).toString(16)}`;
  }
  const [head, tail] = text.split("::");
  const h = head ? head.split(":") : [];
  const t = tail === undefined ? [] : tail ? tail.split(":") : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.slice(0, 4).map((g) => g.padStart(4, "0")).join("");
}

function isoDate(yyyymmdd: string): string {
  return /^\d{8}$/.test(yyyymmdd) ? `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}` : "";
}

export function mergeRanges(ranges: [number, number][]): [number, number][] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: [number, number][] = [];
  for (const [start, end] of sorted) {
    const last = out[out.length - 1];
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}

/** RIR 할당 통계에서 한 나라의 할당(allocated·assigned) 대역만 뽑는다. 형식에 맞지 않는 줄은 건너뛴다. */
export function parseDelegated(text: string, country: string, source = APNIC_SOURCE): GeoList {
  let sourceDate = "";
  const v4: [number, number][] = [];
  const v6 = new Map<string, number>();
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const f = line.split("|");
    // 버전 줄: 2|apnic|20261220|레코드 수|시작일|종료일|UTC 차이
    if (f[0] === "2" && f.length >= 7) {
      sourceDate ||= isoDate(f[2]);
      continue;
    }
    if (f.length < 7 || f[1] !== country || (f[6] !== "allocated" && f[6] !== "assigned")) continue;
    if (f[2] === "ipv4") {
      const start = ipv4ToInt(f[3]);
      const count = Number(f[4]);
      if (start === null || !Number.isInteger(count) || count < 1 || start + count > 2 ** 32) continue;
      v4.push([start, start + count - 1]);
    } else if (f[2] === "ipv6") {
      const length = Number(f[4]);
      if (ipv6High(f[3]) === null || !Number.isInteger(length) || length < 1 || length > 128) continue;
      v6.set(f[3].toLowerCase(), length);
    }
  }
  const ipv6 = [...v6.entries()].sort((a, b) => {
    const x = ipv6High(a[0])!, y = ipv6High(b[0])!;
    return x < y ? -1 : x > y ? 1 : a[1] - b[1];
  });
  return { source, country, sourceDate, ipv4: mergeRanges(v4), ipv6 };
}

export function geoListStats(list: GeoList) {
  return {
    ipv4Ranges: list.ipv4.length,
    ipv4Addresses: list.ipv4.reduce((n, [s, e]) => n + (e - s + 1), 0),
    ipv6Prefixes: list.ipv6.length,
  };
}

/**
 * 받은 목록을 써도 되는지 본다(잘린 파일·다른 형식·엉뚱한 나라를 막는다). 문제가 없으면 빈 문자열.
 * reference(지금 쓰는 목록)가 있으면 IPv4 주소 수가 그 80~125% 안이어야 한다.
 */
export function geoListProblem(list: GeoList, reference?: GeoList): string {
  if (!list.sourceDate || Number.isNaN(Date.parse(list.sourceDate))) return "기준일이 없습니다";
  const stats = geoListStats(list);
  if (stats.ipv4Ranges < 500 || stats.ipv4Addresses < 50_000_000) return `IPv4 대역이 너무 적습니다(${stats.ipv4Ranges}개)`;
  if (stats.ipv6Prefixes < 50) return `IPv6 대역이 너무 적습니다(${stats.ipv6Prefixes}개)`;
  if (reference) {
    const ratio = stats.ipv4Addresses / Math.max(1, geoListStats(reference).ipv4Addresses);
    if (ratio < 0.8 || ratio > 1.25) return `IPv4 주소 수가 지금 목록과 크게 다릅니다(${Math.round(ratio * 100)}%)`;
  }
  return "";
}

export interface GeoMatcher {
  v4Start: Uint32Array;
  v4End: Uint32Array;
  /** 앞 64비트 범위(16자리 16진수), 시작 순·겹침 없음 */
  v6Start: string[];
  v6End: string[];
}

/** 접두사의 앞 64비트 범위: 접두사 비트 뒤를 0으로 채운 값부터 1로 채운 값까지. */
function v6Range(high: string, length: number): [string, string] {
  const bits = [...high].map((h) => parseInt(h, 16).toString(2).padStart(4, "0")).join("").slice(0, Math.min(64, length));
  const hex = (b: string) => b.match(/.{4}/g)!.map((x) => parseInt(x, 2).toString(16)).join("");
  return [hex(bits.padEnd(64, "0")), hex(bits.padEnd(64, "1"))];
}

export function buildMatcher(list: GeoList): GeoMatcher {
  const v4 = mergeRanges(list.ipv4);
  const v6: [string, string][] = [];
  for (const [prefix, length] of list.ipv6) {
    const high = ipv6High(prefix);
    if (high !== null) v6.push(v6Range(high, length));
  }
  v6.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const merged: [string, string][] = [];
  for (const [start, end] of v6) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) { if (end > last[1]) last[1] = end; }
    else merged.push([start, end]);
  }
  return {
    v4Start: Uint32Array.from(v4.map((r) => r[0])),
    v4End: Uint32Array.from(v4.map((r) => r[1])),
    v6Start: merged.map((r) => r[0]),
    v6End: merged.map((r) => r[1]),
  };
}

function inV4(m: GeoMatcher, x: number): boolean {
  let lo = 0, hi = m.v4Start.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (m.v4Start[mid] <= x) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found >= 0 && x <= m.v4End[found];
}

function inV6(m: GeoMatcher, x: string): boolean {
  let lo = 0, hi = m.v6Start.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (m.v6Start[mid] <= x) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found >= 0 && x <= m.v6End[found];
}

/** 정규화한 IP(ip.ts normalizeIp)가 목록의 대역 안에 있는가. */
export function matchesList(m: GeoMatcher, ip: string): boolean {
  const v4 = ipv4ToInt(ip);
  if (v4 !== null) return inV4(m, v4);
  const v6 = ipv6High(ip);
  return v6 !== null && inV6(m, v6);
}

// 인터넷에서 출발지로 나타날 수 없는 IPv4 대역(사설·루프백·링크 로컬·CGNAT·문서용·벤치마크·멀티캐스트·예약).
const RESERVED_V4: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];
const RESERVED_V4_RANGES = RESERVED_V4.map(([ip, bits]) => {
  const start = ipv4ToInt(ip)!;
  return [start, start + 2 ** (32 - bits) - 1] as const;
});

/**
 * 나라를 따질 수 있는 공인 주소인가. 사설·루프백·문서용 같은 예약 주소는 인터넷에서 출발지로 올 수 없으므로
 * 나라를 알 수 없는 주소로 다룬다(nginx를 거치지 않은 내부 요청, 테스트 주소).
 */
export function isGeoRoutable(ip: string): boolean {
  const v4 = ipv4ToInt(ip);
  if (v4 !== null) return !RESERVED_V4_RANGES.some(([s, e]) => v4 >= s && v4 <= e);
  const v6 = ipv6High(ip);
  // 전역 유니캐스트(2000::/3, 첫 16진수 자리 2·3)만, 문서용 2001:db8::/32는 뺀다.
  return v6 !== null && (v6[0] === "2" || v6[0] === "3") && !v6.startsWith("20010db8");
}
