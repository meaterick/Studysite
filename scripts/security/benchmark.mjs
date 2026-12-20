// Reproducible, isolated resource measurements. No production data or requests.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { performance } from "node:perf_hooks";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-security-cost-"));
const edge = path.join(dir, "edge.log"), host = path.join(dir, "host.json");
Object.assign(process.env, { DATA_DIR: dir, NODE_ENV: "production", SECURITY_GEO_REFRESH: "0", SESSION_SECRET: "isolated-security-cost-test-secret-32-characters", PUBLIC_ORIGIN: "https://study.example", TRUST_PROXY: "1", SECURITY_NGINX_LOG: edge, SECURITY_HOST_TELEMETRY: host });
fs.writeFileSync(edge, "");
fs.writeFileSync(host, JSON.stringify({ version: 1, checkedAt: new Date().toISOString(), sshChecked: true, sshTruncated: false, sshEvents: [], firewalls: [] }));
const { pollEdgeLog } = await import("../../src/lib/security/edge.ts");
const { pollHostTelemetry, hostTelemetry } = await import("../../src/lib/security/host.ts");
const { recordSecurityEvent } = await import("../../src/lib/security/signals.ts");
const { flushSecurityEvents } = await import("../../src/lib/security/events.ts");
const { blockingRule, geoBlocked } = await import("../../src/lib/security/gate.ts");
const { saveDefenseState } = await import("../../src/lib/security/policy.ts");
const { run, all, tx, exec } = await import("../../src/lib/db.ts");
saveDefenseState({ level: "normal", since: new Date().toISOString(), reason: "benchmark", pinnedUntil: new Date(Date.now() + 3600_000).toISOString(), pinnedBy: "benchmark" });
pollEdgeLog(); pollHostTelemetry(); hostTelemetry();

const counters = { transactions: 0, writes: 0, reads: 0, snapshotReads: 0 };
const originalExec = DatabaseSync.prototype.exec, originalRead = fs.readFileSync;
const scratch = new DatabaseSync(":memory:");
const prototype = Object.getPrototypeOf(scratch.prepare("SELECT 1"));
const originalRun = prototype.run, originalGet = prototype.get, originalAll = prototype.all;
const instrument = () => {
  DatabaseSync.prototype.exec = function (sql) { if (/^BEGIN IMMEDIATE/.test(sql)) counters.transactions++; return originalExec.call(this, sql); };
  prototype.run = function (...values) { counters.writes++; return originalRun.apply(this, values); };
  prototype.get = function (...values) { counters.reads++; return originalGet.apply(this, values); };
  prototype.all = function (...values) { counters.reads++; return originalAll.apply(this, values); };
  fs.readFileSync = function (file, ...args) { if (file === host) counters.snapshotReads++; return originalRead.call(this, file, ...args); };
};
const restore = () => {
  DatabaseSync.prototype.exec = originalExec; prototype.run = originalRun; prototype.get = originalGet; prototype.all = originalAll; fs.readFileSync = originalRead;
};
const measure = (label, fn) => {
  Object.assign(counters, { transactions: 0, writes: 0, reads: 0, snapshotReads: 0 });
  instrument();
  const started = performance.now();
  const extra = fn() ?? {};
  const milliseconds = +(performance.now() - started).toFixed(2);
  restore();
  return { label, ...counters, milliseconds, ...extra };
};

// 1) 바뀐 것이 없을 때 수집 루프의 비용(쓰기 잠금·쓰기·스냅숏 재해석 없음이 목표).
const idle = measure("idle polling ×100", () => { for (let i = 0; i < 100; i++) { pollEdgeLog(); pollHostTelemetry(); hostTelemetry(); } });
// 2) 스캐너 1,000건: 점수·사건·차단까지 포함한 요청 경로 비용(기록은 메모리에서 묶었다가 한 번에 쓴다).
const scanner = measure("1,000 probes from one IP", () => {
  for (let i = 0; i < 1000; i++) recordSecurityEvent("probe", { ip: "203.0.113.90", path: ["/.env", "/.git/config", "/wp-login.php"][i % 3], status: 404 });
  flushSecurityEvents();
});
// 3) 차단된 IP의 요청 10,000건: 메모리 스냅숏에서 판단(DB 조회 없음이 목표).
const gate = measure("10,000 gate checks for a blocked IP", () => {
  let blocked = 0;
  for (let i = 0; i < 10000; i++) if (blockingRule("203.0.113.90")) blocked++;
  return { blocked };
});
// 4) 국외 접속 판단 10,000건(한국·해외, IPv4·IPv6): 메모리의 한국 대역을 이진 탐색(DB 조회 없음이 목표).
geoBlocked("8.8.8.8");
const geo = measure("10,000 overseas checks (Korean/foreign, IPv4/IPv6)", () => {
  const ips = ["168.126.63.1", "8.8.8.8", "2001:e60::1", "2404:6800::1"];
  let refused = 0;
  for (let i = 0; i < 10000; i++) if (geoBlocked(ips[i % 4])) refused++;
  return { refused };
});
scratch.close();

const now = new Date().toISOString();
tx(() => {
  for (let i = 0; i < 10000; i++) run("INSERT INTO security_events (bucket,first_at,last_at,kind,severity,ip,user_id,method,path,status) VALUES (?,?,?,?,?,?,?,?,?,?)", now, now, now, "probe", "high", `203.0.${Math.floor(i / 250)}.${i % 250 + 1}`, "", "GET", `/${i}`, 404);
});
const query = "SELECT * FROM security_events WHERE last_at >= ? AND ip = ? ORDER BY last_at DESC, id DESC LIMIT 50";
const params = [new Date(Date.now() - 86400_000).toISOString(), "203.0.1.1"];
const before = performance.now();
for (let i = 0; i < 100; i++) all(query, ...params);
const filteredQuery = { rowsStored: 10000, repetitions: 100, milliseconds: +(performance.now() - before).toFixed(2), plan: all("EXPLAIN QUERY PLAN " + query, ...params).map((p) => p.detail) };
exec("PRAGMA wal_checkpoint(TRUNCATE)");
console.log(JSON.stringify({ node: process.version, idle, scanner, gate, geo, filteredQuery }, null, 2));
