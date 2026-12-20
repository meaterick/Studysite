import "server-only";
import { get, getMeta, run, setMeta } from "../db";
import { audit } from "./audit";
import bundledList from "./geo-kr.json";
import { APNIC_SOURCE, APNIC_URL, buildMatcher, geoListProblem, geoListStats, isGeoRoutable, matchesList, parseDelegated, type GeoList, type GeoMatcher } from "./geoData";
import { normalizeIp } from "./ip";
import { activeIpRule } from "./rules";

// 국외 접속 차단. 한국(KR)에 할당된 IP 대역 밖에서 온 요청을 요청 입구(proxy.ts)에서 거절한다.
// 대역 목록은 저장소의 기본 목록(geo-kr.json, APNIC 할당 통계)으로 시작하고, 운영 서버가 매주 APNIC에서
// 새 목록을 받아 검증한 뒤 바꾼다. 판단은 메모리의 정렬된 대역을 이진 탐색해 하므로 요청마다 DB를 읽지 않는다.
// 통과: 한국 대역의 IP, 나라를 따질 수 없는 예약 주소(사설·루프백·문서용), 운영자가 허용 규칙에 넣은 IP,
// 현재 DB 기준 관리자 세션(proxy.ts가 확인). 나머지 나라의 IP는 모두 거절한다.

export type GeoPolicy = "kr" | "off";
export const GEO_POLICIES: Record<GeoPolicy, { label: string; detail: string }> = {
  kr: { label: "국내만 허용", detail: "한국에 할당된 IP 대역 밖에서 오는 접속을 모두 거절합니다." },
  off: { label: "끔", detail: "나라와 관계없이 접속을 받습니다." },
};
export type GeoVerdict = "domestic" | "foreign" | "unknown";

const POLICY_KEY = "security_geo_block";
const LIST_KEY = "security_geo_list";
const REV_KEY = "security_geo_list_rev";
const REFRESH_KEY = "security_geo_refresh";
const CACHE_MS = 2000;
const LIST_CHECK_MS = 60_000;
/** 목록 기준일이 이만큼 지나면 새 목록을 받는다 */
const REFRESH_AFTER_MS = 7 * 86400_000;
/** 갱신을 시도한 뒤 다음 시도까지 기다리는 시간 */
const RETRY_MS = 6 * 3600_000;
/** 기준일이 이보다 오래되면 보안 점검이 경고한다 */
export const GEO_STALE_DAYS = 45;

const BUNDLED = bundledList as unknown as GeoList;

interface LoadedList { list: GeoList; matcher: GeoMatcher; origin: "bundled" | "refreshed"; stamp: string; checkedAt: number }
const holder = globalThis as unknown as {
  __aegisGeoPolicy?: { value: GeoPolicy; at: number };
  __aegisGeoList?: LoadedList;
  __aegisGeoRefreshing?: boolean;
  __aegisGeoAttemptAt?: number;
};

/** SECURITY_GEO_BLOCK=0: 설정과 관계없이 국외 접속 차단을 멈추는 비상 스위치 */
export function geoKillSwitch(): boolean {
  return process.env.SECURITY_GEO_BLOCK === "0";
}

/** 지금 적용 중인 정책: 비상 스위치가 켜져 있으면 끔, 아니면 운영자 설정. */
export function geoPolicy(): GeoPolicy {
  return geoKillSwitch() ? "off" : geoSetting();
}

/** 운영자가 저장한 설정. 저장한 적이 없으면 켜짐(국내만 허용)이다. */
export function geoSetting(): GeoPolicy {
  const cached = holder.__aegisGeoPolicy;
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  let value: GeoPolicy = cached?.value ?? "kr";
  try {
    value = get<{ value: string }>("SELECT value FROM settings WHERE key = ?", POLICY_KEY)?.value === "off" ? "off" : "kr";
  } catch {
    // 설정을 읽지 못하면 마지막 값(처음이면 켜짐)을 그대로 쓴다.
  }
  holder.__aegisGeoPolicy = { value, at: Date.now() };
  return value;
}

export function setGeoPolicy(policy: GeoPolicy): void {
  if (!Object.hasOwn(GEO_POLICIES, policy)) throw new Error("INVALID_GEO");
  run(`INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, POLICY_KEY, policy, new Date().toISOString());
  holder.__aegisGeoPolicy = { value: policy, at: Date.now() };
}

function loadList(): LoadedList {
  let chosen: { list: GeoList; origin: LoadedList["origin"] } = { list: BUNDLED, origin: "bundled" };
  let stamp = "";
  try {
    stamp = getMeta(REV_KEY) ?? "";
    const raw = stamp ? getMeta(LIST_KEY) : undefined;
    if (raw) {
      const list = JSON.parse(raw) as GeoList;
      // 저장할 때 검증한 목록이지만, 형식이 깨졌거나 기본 목록보다 오래됐으면 기본 목록을 쓴다.
      if (!geoListProblem(list) && list.sourceDate > BUNDLED.sourceDate) chosen = { list, origin: "refreshed" };
    }
  } catch {
    // 저장된 목록을 읽지 못하면 기본 목록으로 판단한다.
  }
  return { ...chosen, matcher: buildMatcher(chosen.list), stamp, checkedAt: Date.now() };
}

/** 지금 쓰는 목록. 1분마다 리비전 한 줄만 확인해, 다른 프로세스가 갱신한 목록도 따라간다. */
function currentList(): LoadedList {
  const now = Date.now();
  const current = holder.__aegisGeoList;
  if (current && now - current.checkedAt < LIST_CHECK_MS) return current;
  if (current) {
    let stamp = current.stamp;
    try { stamp = getMeta(REV_KEY) ?? ""; } catch {}
    if (stamp === current.stamp) {
      current.checkedAt = now;
      return current;
    }
  }
  return (holder.__aegisGeoList = loadList());
}

/** 요청 IP가 한국 대역(domestic)인지, 그 밖(foreign)인지, 나라를 따질 수 없는 주소(unknown)인지. */
export function geoVerdict(raw: string | undefined): GeoVerdict {
  const ip = normalizeIp(raw ?? "");
  if (!ip || !isGeoRoutable(ip)) return "unknown";
  return matchesList(currentList().matcher, ip) ? "domestic" : "foreign";
}

/**
 * 요청 입구에서 거절할 국외 IP인가: 정책이 켜져 있고, 한국 대역 밖이며, 운영자 허용 규칙이 없다.
 * 관리자 세션은 proxy.ts가 따로 통과시킨다. 허용 규칙을 읽지 못하면 막는다(국내 IP는 그 전에 이미 통과했다).
 */
export function isGeoBlocked(raw: string | undefined): boolean {
  if (!raw || geoPolicy() === "off" || geoVerdict(raw) !== "foreign") return false;
  try {
    return activeIpRule(raw)?.mode !== "allow";
  } catch {
    return true;
  }
}

export interface GeoRefreshState { at: string; ok: boolean; message: string }

export function geoRefreshState(): GeoRefreshState | null {
  try {
    const value = JSON.parse(getMeta(REFRESH_KEY) ?? "null");
    return value && typeof value.at === "string" ? { at: value.at, ok: value.ok === true, message: String(value.message ?? "").slice(0, 200) } : null;
  } catch {
    return null;
  }
}

/** 운영 서버(nginx 뒤의 프로덕션)에서만 자동으로 갱신한다. SECURITY_GEO_REFRESH=0이면 끈다. */
export function geoRefreshEnabled(): boolean {
  return process.env.NODE_ENV === "production" && process.env.TRUST_PROXY === "1" && process.env.SECURITY_GEO_REFRESH !== "0";
}

function refreshMessage(err: unknown): string {
  if (err instanceof Error && err.name === "TimeoutError") return "APNIC 응답 시간 초과";
  if (err instanceof Error && /^(APNIC|IPv4|IPv6|기준일)/.test(err.message)) return err.message;
  return "목록을 내려받지 못했습니다";
}

/** APNIC에서 새 목록을 받아 검증한 뒤 바꾼다. 실패하면 지금 목록을 그대로 쓰고 결과만 남긴다. */
export async function refreshGeoList(fetcher: typeof fetch = fetch): Promise<GeoRefreshState> {
  let state: GeoRefreshState;
  try {
    const response = await fetcher(APNIC_URL, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`APNIC 응답 ${response.status}`);
    const list = parseDelegated(await response.text(), "KR", APNIC_SOURCE);
    const current = currentList().list;
    const problem = geoListProblem(list, current);
    if (problem) throw new Error(problem);
    if (list.sourceDate > current.sourceDate) {
      setMeta(LIST_KEY, JSON.stringify(list));
      setMeta(REV_KEY, `${list.sourceDate}.${Date.now().toString(36)}`);
      holder.__aegisGeoList = undefined;
      const stats = geoListStats(list);
      audit("system", "geo_refresh", "", `기준일 ${list.sourceDate} · IPv4 대역 ${stats.ipv4Ranges}개 · IPv6 ${stats.ipv6Prefixes}개`);
    }
    state = { at: new Date().toISOString(), ok: true, message: `기준일 ${list.sourceDate}` };
  } catch (err) {
    state = { at: new Date().toISOString(), ok: false, message: refreshMessage(err) };
  }
  try { setMeta(REFRESH_KEY, JSON.stringify(state)); } catch {}
  return state;
}

/** 자동화 루프가 30초마다 부른다. 기준일이 7일 지났고 마지막 시도가 6시간 전이면 뒤에서 새 목록을 받는다. */
export function maybeRefreshGeo(now = Date.now()): void {
  if (!geoRefreshEnabled() || holder.__aegisGeoRefreshing) return;
  if (now - Date.parse(currentList().list.sourceDate) < REFRESH_AFTER_MS) return;
  const last = Math.max(holder.__aegisGeoAttemptAt ?? 0, Date.parse(geoRefreshState()?.at ?? "") || 0);
  if (now - last < RETRY_MS) return;
  holder.__aegisGeoAttemptAt = now;
  holder.__aegisGeoRefreshing = true;
  void refreshGeoList().finally(() => { holder.__aegisGeoRefreshing = false; });
}

export function geoStatus() {
  const loaded = currentList();
  return {
    policy: geoPolicy(),
    saved: geoSetting(),
    killSwitch: geoKillSwitch(),
    origin: loaded.origin,
    source: loaded.list.source,
    sourceDate: loaded.list.sourceDate,
    ageDays: Math.max(0, Math.floor((Date.now() - Date.parse(loaded.list.sourceDate)) / 86400_000)),
    ...geoListStats(loaded.list),
    refresh: geoRefreshState(),
    autoRefresh: geoRefreshEnabled(),
  };
}

/** 테스트용: 메모리에 든 설정·목록을 비운다. */
export function resetGeoCache(): void {
  holder.__aegisGeoPolicy = undefined;
  holder.__aegisGeoList = undefined;
  holder.__aegisGeoRefreshing = false;
  holder.__aegisGeoAttemptAt = undefined;
}
