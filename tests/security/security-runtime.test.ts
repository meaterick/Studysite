import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";

test("security runtime cost and source correctness", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-runtime-"));
  const edge = path.join(dir, "edge.log"), file = path.join(dir, "host.json");
  Object.assign(process.env, { DATA_DIR: dir, NODE_ENV: "production", SECURITY_GEO_REFRESH: "0", SESSION_SECRET: "runtime-test-secret-more-than-32-characters", PUBLIC_ORIGIN: "https://study.example", TRUST_PROXY: "1", SECURITY_NGINX_LOG: edge, SECURITY_HOST_TELEMETRY: file });
  fs.writeFileSync(edge, "");
  const snapshot = { version: 1, checkedAt: new Date().toISOString(), sshChecked: true, sshTruncated: false, sshEvents: [], firewalls: [] };
  fs.writeFileSync(file, JSON.stringify(snapshot));
  const { pollEdgeLog, edgeHealth, edgeCursor } = await import("../../src/lib/security/edge");
  const { pollHostTelemetry, hostTelemetry } = await import("../../src/lib/security/host");
  const { all, get } = await import("../../src/lib/db");
  const { logSecurityEvent, flushSecurityEvents } = await import("../../src/lib/security/events");
  const { recordSecurityEvent } = await import("../../src/lib/security/signals");
  const { blockingRule } = await import("../../src/lib/security/gate");
  const { activeIpRule } = await import("../../src/lib/security/rules");
  const { saveDefenseState } = await import("../../src/lib/security/policy");
  saveDefenseState({ level: "normal", since: new Date().toISOString(), reason: "test", pinnedUntil: new Date(Date.now() + 3600_000).toISOString(), pinnedBy: "test" });
  pollEdgeLog(); pollHostTelemetry(); hostTelemetry();
  const memory = new DatabaseSync(":memory:");
  const statement = Object.getPrototypeOf(memory.prepare("SELECT 1"));
  const begins = (calls: { arguments: unknown[] }[]) => calls.filter((c) => /^BEGIN IMMEDIATE/.test(String(c.arguments[0]))).length;

  await t.test("unchanged sources acquire no writer lock, perform no writes and reuse validated snapshots", (t) => {
    const exec = t.mock.method(DatabaseSync.prototype, "exec");
    const reads = t.mock.method(fs, "readFileSync");
    const runs = t.mock.method(statement, "run");
    for (let i = 0; i < 20; i++) { pollEdgeLog(); pollHostTelemetry(); hostTelemetry(); }
    assert.equal(begins(exec.mock.calls), 0);
    assert.equal(runs.mock.callCount(), 0);
    assert.equal(reads.mock.calls.filter((c) => c.arguments[0] === file).length, 0);
    assert.equal(edgeHealth().state, "ready", "idle does not mean stale");
  });

  await t.test("signals are coalesced in memory: 1,000 events cost one write transaction", (t) => {
    const exec = t.mock.method(DatabaseSync.prototype, "exec");
    for (let i = 0; i < 1000; i++) logSecurityEvent("auth_required", { ip: "203.0.113.70", path: "/operator", status: 307 });
    assert.equal(begins(exec.mock.calls), 0, "nothing is written on the request path");
    flushSecurityEvents();
    assert.equal(begins(exec.mock.calls), 1);
    const row = get<{ count: number }>("SELECT count FROM security_events WHERE ip = '203.0.113.70'")!;
    assert.equal(row.count, 1000);
  });

  await t.test("a scanner costs a handful of writes, then blocked requests are answered from memory", (t) => {
    const exec = t.mock.method(DatabaseSync.prototype, "exec");
    for (let i = 0; i < 1000; i++) recordSecurityEvent("probe", { ip: "203.0.113.71", path: ["/.env", "/.git/config", "/wp-login.php"][i % 3], status: 404 });
    flushSecurityEvents();
    assert.equal(activeIpRule("203.0.113.71")?.source, "auto");
    assert.ok(begins(exec.mock.calls) <= 5, `write transactions: ${begins(exec.mock.calls)}`);
    const reads = t.mock.method(statement, "get");
    const lists = t.mock.method(statement, "all");
    for (let i = 0; i < 1000; i++) assert.ok(blockingRule("203.0.113.71"));
    assert.ok(reads.mock.callCount() + lists.mock.callCount() <= 2, "rule lookups use the in-memory snapshot");
  });

  await t.test("cached results still expire, atomic replacements are revalidated, source failure is explicit", (t) => {
    const now = Date.now();
    const clock = t.mock.method(Date, "now", () => now + 181_000);
    assert.equal(hostTelemetry().state, "stale");
    clock.mock.restore();
    const replacement = path.join(dir, "replacement");
    fs.writeFileSync(replacement, JSON.stringify({ ...snapshot, sshEvents: [{ ip: "invalid" }] }));
    fs.renameSync(replacement, file);
    assert.equal(hostTelemetry().state, "unavailable");
    fs.writeFileSync(file, JSON.stringify(snapshot));
    assert.equal(hostTelemetry().state, "ready");
    fs.renameSync(edge, edge + ".old");
    assert.throws(() => pollEdgeLog());
    assert.equal(edgeHealth().state, "unavailable");
    fs.writeFileSync(edge, ""); pollEdgeLog();
    assert.equal(edgeHealth().state, "ready");
  });

  await t.test("overlapping processes consume each new nginx line only once", async () => {
    const before = edgeCursor()?.processed ?? 0;
    fs.appendFileSync(edge, Array.from({ length: 40 }, (_, i) => JSON.stringify({ at: new Date().toISOString(), ip: "203.0.113.52", path: "/missing/" + i, method: "GET", status: 404 }) + "\n").join(""));
    const poll = () => new Promise<number>((resolve, reject) => {
      const child = spawn(process.execPath, ["--conditions=react-server", "--import", "tsx", "--input-type=module", "-e", "const m=await import('./src/lib/security/edge.ts'); console.log(m.pollEdgeLog())"], { env: process.env, stdio: ["ignore", "pipe", "pipe"] });
      let output = "", error = "";
      child.stdout.on("data", (d) => (output += d)); child.stderr.on("data", (d) => (error += d));
      child.on("error", reject); child.on("close", (code) => (code ? reject(new Error(error)) : resolve(Number(output.trim()))));
    });
    assert.equal((await Promise.all([poll(), poll()])).reduce((a, b) => a + b, 0), 40);
    assert.equal(edgeCursor()!.processed - before, 40);
    assert.equal(pollEdgeLog(), 0);
  });

  await t.test("lookups the dashboard and engine depend on use bounded index searches", () => {
    const plan = (sql: string, ...params: (string | number)[]) => all<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, ...params).map((p) => p.detail).join(" | ");
    assert.match(plan("SELECT * FROM security_events WHERE ip = ? AND last_at >= ? ORDER BY last_at DESC, id DESC LIMIT 50", "203.0.113.53", "2020"), /SEARCH .*ip=\?/);
    assert.match(plan("SELECT * FROM security_incidents WHERE subject = ? AND status IN ('active', 'contained') ORDER BY last_at DESC LIMIT 1", "ip:1"), /SEARCH .*subject=\?/);
    assert.match(plan("SELECT * FROM security_incidents WHERE needs_review = 1 ORDER BY last_at DESC LIMIT 10"), /SEARCH .*needs_review=\?/);
    assert.match(plan("SELECT * FROM security_ip_history WHERE ip = ? ORDER BY id DESC LIMIT 50", "203.0.113.53"), /SEARCH .*ip=\?/);
    assert.match(plan("SELECT * FROM auth_sessions WHERE user_id = ? AND revoked_at = '' ORDER BY last_seen_at DESC LIMIT 20", "u"), /SEARCH .*user_id=\?/);
    assert.match(plan("SELECT * FROM security_audit WHERE at >= ? ORDER BY at DESC, id DESC LIMIT 30", "2020"), /SEARCH .*at>\?|SCAN .*security_audit_time/);
  });

  memory.close();
});
