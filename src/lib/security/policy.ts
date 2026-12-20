import "server-only";
import { formatDateTime } from "../datetime";
import { get, getMeta, run, setMeta } from "../db";
import { DEFENSE_LEVELS, POLICY_MODES, type DefenseLevel, type PolicyMode, type ThreatFamily } from "./catalog";

// 자동 방어 정책. 운영자는 세 가지 모드 중 하나만 고른다(세부 숫자를 고칠 필요가 없게).
// 방어 단계(평상·경계·공격 대응)는 자동화 루프가 공격 규모를 보고 스스로 올리고 내린다.

export interface PolicyConfig {
  mode: PolicyMode;
  level: DefenseLevel;
  /** 이 점수를 넘으면 사건을 열고 감시한다 */
  watch: number;
  /** 이 점수를 넘으면 자동 차단한다(monitor 모드는 운영자 확인 요청) */
  block: number;
  /** 점수 반감기 */
  halfLifeMs: number;
  /** 재범 단계별 자동 차단 기간(분) */
  ladder: readonly number[];
  /** 계열별 점수 상한(없으면 무제한) */
  caps: Partial<Record<ThreatFamily, number>>;
  /** IP 점수에서 soft 계열(catalog.ts) 합의 상한. 차단 기준보다 낮으면 soft 신호만으로는 차단하지 않는다. */
  softCap: number;
  /** 자동 차단 여부 */
  autoBlock: boolean;
}

const LADDERS = {
  balanced: [15, 60, 360, 1440, 10080],
  strict: [60, 360, 1440, 10080, 43200],
} as const;
const LEVEL_FACTOR: Record<DefenseLevel, number> = { normal: 1, elevated: 0.8, high: 0.6 };

interface Cached<T> { value: T; at: number }
const holder = globalThis as unknown as { __aegisPolicyMode?: Cached<PolicyMode>; __aegisDefense?: Cached<DefenseState> };
const CACHE_MS = 2000;

export function policyMode(): PolicyMode {
  const cached = holder.__aegisPolicyMode;
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  let value: PolicyMode = "balanced";
  const raw = get<{ value: string }>("SELECT value FROM settings WHERE key = 'security_policy'")?.value;
  if (raw && Object.hasOwn(POLICY_MODES, raw)) value = raw as PolicyMode;
  // 이전 버전의 "자동 차단 끄기"는 감시만 모드로 이어 간다.
  else if (!raw && get<{ value: string }>("SELECT value FROM settings WHERE key = 'security_auto_ban'")?.value === "0") value = "monitor";
  holder.__aegisPolicyMode = { value, at: Date.now() };
  return value;
}

export function setPolicyMode(mode: PolicyMode): void {
  if (!Object.hasOwn(POLICY_MODES, mode)) throw new Error("INVALID_POLICY");
  const now = new Date().toISOString();
  run(`INSERT INTO settings (key, value, updated_at) VALUES ('security_policy', ?, ?)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, mode, now);
  // 이전 버전이 겹쳐 도는 동안에도 같은 뜻이 되도록 예전 설정도 맞춘다.
  run(`INSERT INTO settings (key, value, updated_at) VALUES ('security_auto_ban', ?, ?)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, mode === "monitor" ? "0" : "1", now);
  holder.__aegisPolicyMode = { value: mode, at: Date.now() };
}

export interface DefenseState {
  level: DefenseLevel;
  since: string;
  /** 운영자가 고정한 단계와 끝나는 시각(없으면 자동) */
  pinnedUntil?: string;
  pinnedBy?: string;
  reason: string;
}

const DEFENSE_KEY = "security_defense";

export function defenseState(): DefenseState {
  const cached = holder.__aegisDefense;
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  let value: DefenseState = { level: "normal", since: "", reason: "" };
  try {
    const parsed = JSON.parse(getMeta(DEFENSE_KEY) ?? "null");
    if (parsed && Object.hasOwn(DEFENSE_LEVELS, parsed.level) && typeof parsed.since === "string") {
      value = { level: parsed.level, since: parsed.since, reason: typeof parsed.reason === "string" ? parsed.reason : "",
        ...(typeof parsed.pinnedUntil === "string" ? { pinnedUntil: parsed.pinnedUntil, pinnedBy: String(parsed.pinnedBy ?? "") } : {}) };
    }
  } catch {}
  // 고정 기간이 끝났으면 자동으로 돌아간다(루프가 다음 틱에 다시 계산).
  if (value.pinnedUntil && Date.parse(value.pinnedUntil) <= Date.now()) value = { level: value.level, since: value.since, reason: "고정 기간 종료" };
  holder.__aegisDefense = { value, at: Date.now() };
  return value;
}

export function saveDefenseState(state: DefenseState): void {
  setMeta(DEFENSE_KEY, JSON.stringify(state));
  holder.__aegisDefense = { value: state, at: Date.now() };
}

export function defenseLevel(): DefenseLevel {
  return defenseState().level;
}

export function policyConfig(mode: PolicyMode = policyMode(), level: DefenseLevel = defenseLevel()): PolicyConfig {
  const factor = LEVEL_FACTOR[level];
  const strict = mode === "strict";
  const baseBlock = strict ? 70 : 100;
  return {
    mode,
    level,
    watch: Math.round((strict ? 30 : 40) * factor),
    block: Math.round(baseBlock * factor),
    halfLifeMs: 10 * 60_000,
    ladder: strict ? LADDERS.strict : LADDERS.balanced,
    // 계정 남용(서버 액션 한도 초과)은 IP 점수에 조금만 반영한다(공유 IP 보호).
    // 유도 요청은 어느 정책에서도 그것만으로 차단 기준에 닿지 않는다(악성 페이지가 방문자 IP를 차단시키지 못하게).
    caps: { abuse: Math.round((strict ? 40 : 30) * factor), induced: Math.round((strict ? 60 : 70) * factor) },
    // 균형 정책: soft 신호(404·429·로그인 실패·권한 위반)의 합은 차단 기준의 70%까지만 센다. 그래서 그것만으로는
    // 감시까지만 하고, 민감 경로 탐색 같은 도구 신호가 더해져야 차단한다. 방어 단계에 맞춰 같이 줄여
    // 공격 대응 단계에서도 이 성질이 지켜진다. 엄격 정책은 상한이 없다.
    softCap: strict ? Number.POSITIVE_INFINITY : Math.round(70 * factor),
    autoBlock: mode !== "monitor",
  };
}

export function blockMinutes(config: PolicyConfig, priorStrikes: number): number {
  return config.ladder[Math.min(config.ladder.length - 1, Math.max(0, priorStrikes))];
}

export function formatMinutes(minutes: number): string {
  if (minutes % 1440 === 0) return `${minutes / 1440}일`;
  if (minutes % 60 === 0) return `${minutes / 60}시간`;
  return `${minutes}분`;
}

/** 차단이 끝나는 시각을 화면의 다른 날짜와 같은 한국 시간 형식으로 쓴다(사건의 자동 대응 문구에 저장된다). */
export function formatExpiry(iso: string | null | undefined): string {
  return iso ? `만료 ${formatDateTime(iso)}` : "기한 없음";
}
