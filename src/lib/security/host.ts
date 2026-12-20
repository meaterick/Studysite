import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "../dataDir";
import { getMeta, run, setMeta, tx } from "../db";
import { audit } from "./audit";
import { familyScore } from "./engine";
import { upsertIncident } from "./incidents";
import { normalizeIp } from "./ip";
import { recordSecurityEvent } from "./signals";

// 서버(호스트) 쪽 신호. root 수집기(scripts/deploy/security-collector.py)가 1분마다 쓰는 telemetry.json과
// 배포·매일 점검(security-inventory.py)이 쓰는 host-security.json을 읽기만 한다. HTTP 요청이 명령을 실행하지 않는다.

// ── 작은 JSON 스냅숏 읽기(파일이 바뀌었을 때만 다시 해석) ─────────────────────────────
const snapshots = globalThis as unknown as { __aegisSecuritySnapshots?: Map<string, { signature: string; value: unknown }> };
export function readSecuritySnapshot<T>(file: string, validate: (value: unknown) => value is T): T | null {
  try {
    const stat = fs.statSync(file, { bigint: true });
    if (!stat.isFile() || stat.size > BigInt(128 * 1024)) return null;
    const signature = `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}`;
    const cache = (snapshots.__aegisSecuritySnapshots ??= new Map());
    const old = cache.get(file);
    if (old?.signature === signature) return old.value as T | null;
    let value: T | null = null;
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
      if (validate(parsed)) value = parsed;
    } catch {}
    if (cache.size >= 4 && !cache.has(file)) cache.delete(cache.keys().next().value!);
    cache.set(file, { signature, value });
    return value;
  } catch {
    return null;
  }
}

// ── 실시간 수집(SSH 인증, 방화벽 INPUT) ──────────────────────────────────────────────
export interface HostSshEvent { id: string; at: string; ip: string; outcome: "failed" | "accepted"; method: "password" | "publickey"; root: boolean }
export interface HostFirewall { family: "ipv4" | "ipv6"; checked: boolean; policy: string; publicTcpPorts: number[]; truncated: boolean;
  blockedIps: { ip: string; position: number; coverage: "unreachable" | "partial" | "first" | "review"; earlierAllowedPorts: number[] }[] }
export interface HostTelemetry { version: 1; checkedAt: string; sshChecked: boolean; sshTruncated: boolean; sshEvents: HostSshEvent[]; firewalls: HostFirewall[] }

const monitor = globalThis as unknown as { __aegisHostIngestion?: { checkedAt: string; failed: boolean } };
export function hostIngestionStatus() {
  return monitor.__aegisHostIngestion;
}
const ports = (v: unknown): v is number[] => Array.isArray(v) && v.length <= 64 && v.every((p) => Number.isInteger(p) && p > 0 && p <= 65535);

export function hostTelemetry(): { state: "disabled" | "unavailable" | "stale" | "ready"; data: HostTelemetry | null } {
  const file = process.env.SECURITY_HOST_TELEMETRY;
  if (!file) return { state: "disabled", data: null };
  const v = readSecuritySnapshot(file, (value): value is HostTelemetry => {
    const v = value as HostTelemetry;
    if (!v) return false;
    return v.version === 1 && typeof v.checkedAt === "string" && Number.isFinite(Date.parse(v.checkedAt))
      && typeof v.sshChecked === "boolean" && typeof v.sshTruncated === "boolean" && Array.isArray(v.sshEvents) && v.sshEvents.length <= 200
      && v.sshEvents.every((e) => e && /^[a-f0-9]{32}$/.test(e.id) && typeof e.at === "string" && Number.isFinite(Date.parse(e.at)) && !!normalizeIp(e.ip)
        && ["failed", "accepted"].includes(e.outcome) && ["password", "publickey"].includes(e.method) && typeof e.root === "boolean")
      && Array.isArray(v.firewalls) && v.firewalls.length <= 2 && v.firewalls.every((f) => f && ["ipv4", "ipv6"].includes(f.family) && typeof f.checked === "boolean"
        && ["ACCEPT", "DROP", "REJECT", "unknown"].includes(f.policy) && typeof f.truncated === "boolean" && ports(f.publicTcpPorts)
        && Array.isArray(f.blockedIps) && f.blockedIps.length <= 200 && f.blockedIps.every((r) => r && !!normalizeIp(r.ip) && Number.isInteger(r.position) && r.position > 0
          && ["unreachable", "partial", "first", "review"].includes(r.coverage) && ports(r.earlierAllowedPorts)));
  });
  if (!v) return { state: "unavailable", data: null };
  const age = Date.now() - Date.parse(v.checkedAt);
  return { state: age > 180_000 || age < -60_000 ? "stale" : "ready", data: v };
}

const KNOWN_KEY = "security_ssh_known";
function knownSshIps(): Record<string, string> {
  try {
    const v = JSON.parse(getMeta(KNOWN_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/**
 * SSH 로그인 판단(운영자 개입 최소화):
 * - 90일 안에 로그인한 적 있는 IP의 로그인은 기록만 한다.
 * - 처음 보는 IP의 로그인은 확인 요청(root면 높음).
 * - 실패가 쌓인 IP에서 성공하면 긴급(무차별 대입 성공 가능성).
 */
function judgeSshLogin(e: HostSshEvent, detail: string): void {
  const known = knownSshIps();
  const seen = known[e.ip] && Date.now() - Date.parse(known[e.ip]) < 90 * 86400_000;
  const failures = familyScore(e.ip, "ssh");
  if (failures >= 30) {
    upsertIncident({ subject: `ssh-login:${e.ip}`, ip: e.ip, family: "ssh", title: "실패가 반복된 IP에서 SSH 로그인 성공", severity: "critical",
      score: failures, signals: 1, evidence: { families: { ssh: Math.round(failures) }, paths: [], hits: 1 }, needsReview: true, suggestion: "check_host",
      reviewReason: `${detail}. 직전에 같은 IP의 인증 실패가 반복됐습니다. 본인 접속이 아니면 즉시 키·비밀번호를 바꾸고 서버를 점검하십시오.` });
    audit("system", "auto_review", e.ip, "SSH 무차별 대입 뒤 로그인 성공");
  } else if (!seen) {
    upsertIncident({ subject: `ssh-login:${e.ip}`, ip: e.ip, family: "ssh", title: e.root ? "처음 보는 IP의 root SSH 로그인" : "처음 보는 IP의 SSH 로그인",
      severity: e.root ? "high" : "warning", score: 0, signals: 1, evidence: { families: {}, paths: [], hits: 1 }, needsReview: true, suggestion: "check_host",
      reviewReason: `${detail}. 본인(또는 승인된 관리자)의 접속이면 '확인'을 누르십시오. 다음부터 이 IP의 로그인은 기록만 합니다.` });
  } else {
    // 운영자가 확인한(이미 아는) IP만 마지막 로그인 시각을 갱신한다. 처음 보는 IP·무차별 대입 뒤 로그인은
    // 운영자가 사건에서 '확인'을 눌러야 신뢰 목록에 들어간다(trustSshIp).
    saveKnownSshIp(known, e.ip, e.at);
  }
}

function saveKnownSshIp(known: Record<string, string>, ip: string, at: string): void {
  known[ip] = at;
  const trimmed = Object.entries(known).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 32);
  setMeta(KNOWN_KEY, JSON.stringify(Object.fromEntries(trimmed)));
}

/** 운영자가 SSH 로그인 사건을 '확인'하면 그 IP의 다음 로그인은 기록만 한다. */
export function trustSshIp(ip: string): void {
  saveKnownSshIp(knownSshIps(), ip, new Date().toISOString());
}

function ingestHostTelemetry(): number {
  const snapshot = hostTelemetry();
  if (snapshot.state !== "ready" || !snapshot.data) return 0;
  const data = snapshot.data;
  // 바뀌지 않은 스냅숏은 쓰기 잠금을 잡지 않는다.
  if (getMeta("security_host_generation") === data.checkedAt) return 0;
  return tx(() => {
    if (getMeta("security_host_generation") === data.checkedAt) return 0;
    let processed = 0;
    for (const e of [...data.sshEvents].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
      const at = Date.parse(e.at);
      if (Date.now() - at > 15 * 60_000 || at > Date.now() + 60_000) continue;
      if (!run("INSERT INTO security_host_seen (id, at) VALUES (?, ?) ON CONFLICT DO NOTHING", e.id, e.at).changes) continue;
      const kind = e.outcome === "failed" ? "ssh_failure" : e.root ? "ssh_root_login" : "ssh_login";
      const detail = `SSH ${e.method} · ${e.root ? "root" : "일반 계정"} · 서버 발생 ${e.at}`;
      if (e.outcome === "accepted") judgeSshLogin(e, detail);
      recordSecurityEvent(kind, { ip: e.ip, method: "SSH", path: "/host/ssh", detail, signalAt: at });
      processed++;
    }
    setMeta("security_host_generation", data.checkedAt);
    setMeta("security_host_ingested", new Date().toISOString());
    return processed;
  });
}

export function pollHostTelemetry(): number {
  try {
    const count = ingestHostTelemetry();
    monitor.__aegisHostIngestion = { checkedAt: new Date().toISOString(), failed: false };
    return count;
  } catch (error) {
    monitor.__aegisHostIngestion = { checkedAt: new Date().toISOString(), failed: true };
    throw error;
  }
}

export function startHostMonitor(): void {
  if (!process.env.SECURITY_HOST_TELEMETRY) return;
  const poll = () => {
    try { pollHostTelemetry(); } catch { /* 상태 화면이 실패를 보여 준다 */ }
  };
  poll();
  const timer = setInterval(poll, 15_000);
  timer.unref();
}

export function pruneHostSeen(): void {
  run("DELETE FROM security_host_seen WHERE at < ?", new Date(Date.now() - 30 * 60_000).toISOString());
}

// ── 서버 설정 점검(배포 때와 매일) ──────────────────────────────────────────────────
export interface HostSecurity {
  version: 1; checkedAt: string; os: Record<string, string>; kernel: string;
  packages: Record<string, string>;
  listeners: { protocol: "tcp" | "udp"; port: number; scope: "loopback" | "all" | "interface"; process: string }[];
  tcpChecked: boolean; udpChecked: boolean; ssh: Record<string, string>; sshChecked: boolean;
  runnerIsRoot: boolean; runnerPasswordlessSudoAll: boolean | null;
}
const dictionary = (v: unknown): v is Record<string, string> => !!v && typeof v === "object" && !Array.isArray(v)
  && Object.entries(v).length <= 12 && Object.values(v).every((s) => typeof s === "string" && s.length <= 160);

export function hostSecuritySnapshot(): HostSecurity | null {
  return readSecuritySnapshot(path.join(DATA_DIR, "host-security.json"), (value): value is HostSecurity => {
    const v = value as HostSecurity;
    if (!v) return false;
    return v.version === 1 && typeof v.checkedAt === "string" && Number.isFinite(Date.parse(v.checkedAt))
      && typeof v.kernel === "string" && v.kernel.length <= 100 && dictionary(v.os) && dictionary(v.packages) && dictionary(v.ssh)
      && [v.tcpChecked, v.udpChecked, v.sshChecked, v.runnerIsRoot].every((b) => typeof b === "boolean")
      && [true, false, null].includes(v.runnerPasswordlessSudoAll)
      && Array.isArray(v.listeners) && v.listeners.length <= 1024 && v.listeners.every((r) => r && ["tcp", "udp"].includes(r.protocol)
        && Number.isInteger(r.port) && r.port > 0 && r.port <= 65535 && ["loopback", "all", "interface"].includes(r.scope)
        && typeof r.process === "string" && r.process.length <= 240);
  });
}
