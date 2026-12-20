import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("security monitoring, incidents and automation", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-monitoring-"));
  Object.assign(process.env, { DATA_DIR: dir, SESSION_SECRET: "monitoring-test-secret-with-more-than-32-characters", PUBLIC_ORIGIN: "https://study.example", NODE_ENV: "production", SECURITY_GEO_REFRESH: "0", TRUST_PROXY: "1", ADMIN_EMAILS: "owner@example.com" });
  const { get, all, run } = await import("../../src/lib/db");
  const { inspectRequestPath } = await import("../../src/lib/security/catalog");
  const { consumeAuthRequest, claimOAuthNonce } = await import("../../src/lib/security/guard");
  const { applySecurityChange } = await import("../../src/lib/security/management");
  const { findOpenIncident, findIncident, upsertIncident, listIncidents, incidentSummary } = await import("../../src/lib/security/incidents");
  const { recordSecurityEvent } = await import("../../src/lib/security/signals");
  const { resetEngine, actorScore } = await import("../../src/lib/security/engine");
  const { activeIpRule, invalidateIpRuleCache, saveIpRule } = await import("../../src/lib/security/rules");
  const { setPolicyMode, defenseState, saveDefenseState, policyConfig } = await import("../../src/lib/security/policy");
  const { adjustDefenseLevel, runAutomationTick, automationHealth } = await import("../../src/lib/security/automation");
  const { createSession, listUserSessions } = await import("../../src/lib/security/sessions");
  const { hostTelemetry, pollHostTelemetry } = await import("../../src/lib/security/host");
  const { evaluatePosture } = await import("../../src/lib/security/posture");
  const { securityOverview, securityHeadline } = await import("../../src/lib/security/dashboard");
  const { findOrCreateGoogleUser, findUserById } = await import("../../src/lib/userStore");
  const { proxy } = await import("../../src/proxy");
  const { NextRequest } = await import("next/server");
  const owner = await findOrCreateGoogleUser({ email: "owner@example.com", name: "Owner", subject: "owner" });
  const member = await findOrCreateGoogleUser({ email: "member@example.com", name: "Member", subject: "member" });
  const ownIp = "203.0.113.200";
  const probes = ["/.env", "/.git/config", "/wp-login.php"];
  const form = (values: Record<string, string>) => { const f = new FormData(); Object.entries(values).forEach(([k, v]) => f.set(k, v)); return f; };
  const pin = (level: "normal" | "elevated" | "high") => saveDefenseState({ level, since: new Date().toISOString(), reason: "test", pinnedUntil: new Date(Date.now() + 3600_000).toISOString(), pinnedBy: "test" });
  pin("normal");

  await t.test("encoded sensitive files and traversal are rejected without treating query/student content as a path", async () => {
    for (const target of ["/%252eenv", "/%25252eenv", "/safe/%252e%252e%252fsecret", "/.ssh/id_rsa", "/database.sqlite3", "/.aws/credentials", "/cgi-bin/sh", "/safe/%00file", "/safe/..%5csecret"]) assert.ok(inspectRequestPath(target), target);
    for (const target of ["/weeks/week1", "/api/submissions/a/notebooks/1", "/images/week1/pic.png", "/search?q=../../.env", "/.well-known/acme-challenge/abc"]) assert.equal(inspectRequestPath(target), null, target);
    const response = await proxy(new NextRequest("https://study.example/%252eenv?code=not-stored", { headers: { "x-real-ip": "203.0.113.10" } }));
    assert.equal(response.status, 404);
    runAutomationTick();
    assert.equal(JSON.stringify(all("SELECT path, detail FROM security_events")).includes("not-stored"), false);
    const denied = await proxy(new NextRequest("https://study.example/", { method: "DELETE", headers: { "x-real-ip": "203.0.113.10" } }));
    assert.equal(denied.status, 405);
  });

  await t.test("login quotas persist in SQLite, expire, isolate routes/IPs and halve under attack; nonce claims are one-use", () => {
    for (let i = 0; i < 30; i++) assert.equal(consumeAuthRequest("203.0.113.11", "start").allowed, true);
    assert.equal(consumeAuthRequest("203.0.113.11", "start").allowed, false);
    assert.ok(consumeAuthRequest("203.0.113.11", "start").retryAfter > 0);
    assert.equal(consumeAuthRequest("203.0.113.11", "callback").allowed, true);
    assert.equal(consumeAuthRequest("203.0.113.12", "start").allowed, true);
    run("UPDATE security_request_limits SET expires_at = 0");
    assert.equal(consumeAuthRequest("203.0.113.11", "start").allowed, true);
    pin("high");
    for (let i = 0; i < 15; i++) assert.equal(consumeAuthRequest("203.0.113.13", "start").allowed, true);
    assert.equal(consumeAuthRequest("203.0.113.13", "start").allowed, false, "attack response halves the login quota");
    pin("normal");
    const nonce = "a".repeat(43);
    assert.equal(claimOAuthNonce(nonce), true);
    assert.equal(claimOAuthNonce(nonce), false);
    assert.equal(claimOAuthNonce("short"), false);
    assert.equal(JSON.stringify(all("SELECT * FROM security_oauth_used")).includes(nonce), false);
    run("UPDATE security_oauth_used SET expires_at = 0");
    assert.equal(claimOAuthNonce(nonce), true);
  });

  await t.test("operators only see what automation cannot finish, and every decision is applied and audited", () => {
    setPolicyMode("monitor");
    for (let i = 0; i < 8; i++) recordSecurityEvent("probe", { ip: "203.0.113.15", path: probes[i % 3] });
    const incident = findOpenIncident("ip:203.0.113.15")!;
    assert.equal(incident.needs_review, 1);
    assert.equal(listIncidents("review").total, 1);
    const data = { operation: "incident", id: incident.id, decision: "block", note: "Reviewed" };
    assert.throws(() => applySecurityChange(member.id, ownIp, form(data)), /FORBIDDEN/);
    assert.equal(applySecurityChange(owner.id, ownIp, form({ ...data, id: "not-an-id" })).ok, false);
    assert.equal(applySecurityChange(owner.id, ownIp, form({ ...data, decision: "explode" })).ok, false);
    assert.equal(applySecurityChange(owner.id, "203.0.113.15", form(data)).ok, false, "never blocks the operator's own IP");
    assert.equal(applySecurityChange(owner.id, ownIp, form(data)).ok, true);
    assert.equal(activeIpRule("203.0.113.15")?.source, "manual");
    const blocked = findIncident(incident.id)!;
    assert.equal(blocked.needs_review, 0);
    assert.equal(blocked.status, "contained");
    assert.match(blocked.response, /운영자 차단 1일/);
    assert.equal(listIncidents("review").total, 0);
    assert.ok(get("SELECT 1 FROM security_audit WHERE actor = ? AND action = 'incident' AND target = '203.0.113.15'", owner.id));
    setPolicyMode("balanced");

    // 확인(정상): 확인 요청만 내리고 사건은 자동 종료 규칙에 맡긴다.
    const ack = upsertIncident({ subject: "ip:203.0.113.16", ip: "203.0.113.16", family: "auth", title: "Test", severity: "warning", score: 50, signals: 5,
      evidence: { families: { auth: 50 }, paths: [], hits: 5 }, needsReview: true, reviewReason: "check", suggestion: "block" });
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "incident", id: ack.id, decision: "confirm" })).ok, true);
    assert.deepEqual([findIncident(ack.id)!.needs_review, findIncident(ack.id)!.status], [0, "active"]);
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "incident", id: ack.id, decision: "resolve", note: "done" })).ok, true);
    assert.deepEqual([findIncident(ack.id)!.status, findIncident(ack.id)!.closed_by], ["resolved", owner.id]);

    // 오탐: 자동 차단을 풀고 점수를 지워 바로 다시 차단되지 않게 한다.
    for (let i = 0; i < 6; i++) recordSecurityEvent("probe", { ip: "203.0.113.17", path: probes[i % 3] });
    assert.equal(activeIpRule("203.0.113.17")?.source, "auto");
    const auto = findOpenIncident("ip:203.0.113.17")!;
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "incident", id: auto.id, decision: "dismiss" })).ok, true);
    assert.equal(activeIpRule("203.0.113.17"), undefined);
    assert.equal(actorScore("203.0.113.17"), 0);
    assert.equal(findIncident(auto.id)!.status, "dismissed");

    // 계정 단위 사건: 그 계정의 모든 세션을 끊는다(본인 계정은 끊지 않는다).
    createSession(member.id, { agent: "Chrome · Windows" });
    for (let i = 0; i < 7; i++) recordSecurityEvent("forbidden", { userId: member.id, path: "/operator", status: 403 });
    const account = findOpenIncident(`user:${member.id}`)!;
    const version = findUserById(member.id)!.sessionVersion;
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "incident", id: account.id, decision: "revoke" })).ok, true);
    assert.equal(findUserById(member.id)!.sessionVersion, version + 1);
    assert.equal(listUserSessions(member.id).length, 0);
    assert.equal(findIncident(account.id)!.needs_review, 0);
    const self = upsertIncident({ subject: `user:${owner.id}`, userId: owner.id, family: "abuse", title: "Self", severity: "warning", score: 1, signals: 1, evidence: { families: {}, paths: [], hits: 1 }, needsReview: true });
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "incident", id: self.id, decision: "revoke" })).ok, false);
  });

  await t.test("policy and defense level changes are validated, pinned for a period and audited", () => {
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "policy", mode: "__proto__" })).ok, false);
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "policy", mode: "strict" })).ok, true);
    assert.equal(policyConfig().mode, "strict");
    assert.equal(get<{ value: string }>("SELECT value FROM settings WHERE key = 'security_auto_ban'")?.value, "1", "older versions keep the same meaning");
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "policy", mode: "monitor" })).ok, true);
    assert.equal(get<{ value: string }>("SELECT value FROM settings WHERE key = 'security_auto_ban'")?.value, "0");
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "policy", mode: "balanced" })).ok, true);
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "defense", level: "high", hours: "5" })).ok, false);
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "defense", level: "high", hours: "1" })).ok, true);
    assert.equal(defenseState().level, "high");
    assert.equal(adjustDefenseLevel(), "high", "a pinned level is not changed by automation");
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "defense", level: "auto" })).ok, true);
    assert.equal(defenseState().pinnedUntil, undefined);
    assert.ok(all("SELECT 1 FROM security_audit WHERE actor = ? AND action IN ('policy', 'defense_level')", owner.id).length >= 5);
  });

  await t.test("defense level rises with attack size and steps down only after 20 quiet minutes", () => {
    resetEngine();
    saveDefenseState({ level: "normal", since: new Date().toISOString(), reason: "test" });
    // 위험 점수가 감시 기준을 넘은 IP 5개 → 경계.
    for (let n = 0; n < 5; n++) for (let i = 0; i < 2; i++) recordSecurityEvent("probe", { ip: `203.0.113.${100 + n}`, path: probes[i] });
    const now = Date.now();
    assert.equal(adjustDefenseLevel(now), "elevated");
    assert.equal(policyConfig().block, 80);
    resetEngine();
    run("DELETE FROM security_audit WHERE action IN ('auto_block', 'auto_escalate')");
    assert.equal(adjustDefenseLevel(now + 60_000), "elevated", "does not drop immediately");
    assert.equal(adjustDefenseLevel(now + 21 * 60_000), "normal");
    assert.ok(get("SELECT 1 FROM security_audit WHERE actor = 'system' AND action = 'defense_level'"));
    pin("normal");
  });

  await t.test("SSH telemetry: failures raise the score and block the web IP; unknown logins ask once; brute-force success is critical", () => {
    resetEngine();
    const file = path.join(dir, "telemetry.json");
    process.env.SECURITY_HOST_TELEMETRY = file;
    assert.equal(hostTelemetry().state, "unavailable");
    const at = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();
    const id = (n: number) => n.toString(16).padStart(32, "0");
    // 실패 12건(30~40초 전): 늦게 읽은 신호는 생긴 시각부터 감쇠해 더하므로 11번째쯤 차단 기준(100)을 넘는다.
    const events = Array.from({ length: 12 }, (_, i) => ({ id: id(i), at: at(40_000 - i * 1000), ip: "203.0.113.20", outcome: "failed", method: "password", root: false }));
    events.push({ id: id(100), at: at(20_000), ip: "203.0.113.20", outcome: "accepted", method: "password", root: false });
    events.push({ id: id(101), at: at(10_000), ip: "203.0.113.21", outcome: "accepted", method: "publickey", root: true });
    const snapshot = { version: 1, checkedAt: new Date().toISOString(), sshChecked: true, sshTruncated: false, sshEvents: events, firewalls: [] };
    fs.writeFileSync(file, JSON.stringify(snapshot));
    assert.equal(hostTelemetry().state, "ready");
    assert.equal(pollHostTelemetry(), 14);
    assert.equal(pollHostTelemetry(), 0);
    fs.writeFileSync(file, JSON.stringify({ ...snapshot, checkedAt: new Date(Date.now() + 1000).toISOString() }));
    assert.equal(pollHostTelemetry(), 0, "new generation with duplicate events");

    assert.equal(activeIpRule("203.0.113.20")?.source, "auto", "SSH brute force also loses web access");
    const brute = findOpenIncident("ssh-login:203.0.113.20")!;
    assert.deepEqual([brute.severity, brute.needs_review, brute.suggestion], ["critical", 1, "check_host"]);
    const root = findOpenIncident("ssh-login:203.0.113.21")!;
    assert.deepEqual([root.severity, root.needs_review], ["high", 1]);
    // 확인하지 않은 IP는 두 번째 로그인에도 신뢰하지 않는다(무차별 대입 뒤 성공 IP 포함).
    const again = { ...snapshot, checkedAt: new Date(Date.now() + 1500).toISOString(), sshEvents: [
      { id: id(110), at: at(5000), ip: "203.0.113.20", outcome: "accepted", method: "password", root: false },
      { id: id(111), at: at(4000), ip: "203.0.113.22", outcome: "accepted", method: "publickey", root: false }] };
    fs.writeFileSync(file, JSON.stringify(again));
    assert.equal(pollHostTelemetry(), 2);
    assert.equal(findIncident(brute.id)!.needs_review, 1);
    run("UPDATE security_incidents SET needs_review = 0 WHERE subject = 'ssh-login:203.0.113.22'");
    fs.writeFileSync(file, JSON.stringify({ ...again, checkedAt: new Date(Date.now() + 1700).toISOString(), sshEvents: [{ id: id(112), at: at(3000), ip: "203.0.113.22", outcome: "accepted", method: "publickey", root: false }] }));
    assert.equal(pollHostTelemetry(), 1);
    assert.equal(findOpenIncident("ssh-login:203.0.113.22")!.needs_review, 1, "an unconfirmed IP is not trusted by its second login");
    assert.equal(applySecurityChange(owner.id, ownIp, form({ operation: "incident", id: root.id, decision: "confirm" })).ok, true);

    // 확인한 IP의 다음 로그인은 기록만 한다.
    const later = { ...snapshot, checkedAt: new Date(Date.now() + 2000).toISOString(), sshEvents: [{ id: id(102), at: at(1000), ip: "203.0.113.21", outcome: "accepted", method: "publickey", root: true }] };
    fs.writeFileSync(file, JSON.stringify(later));
    assert.equal(pollHostTelemetry(), 1);
    assert.equal(findIncident(root.id)!.needs_review, 0);

    fs.writeFileSync(file, JSON.stringify({ ...snapshot, checkedAt: "2020-01-01T00:00:00Z" }));
    assert.equal(hostTelemetry().state, "stale");
    assert.equal(pollHostTelemetry(), 0);
    fs.writeFileSync(file, JSON.stringify({ ...snapshot, sshEvents: [{ ...events[0], ip: "not-an-ip" }] }));
    assert.equal(hostTelemetry().state, "unavailable");
    delete process.env.SECURITY_HOST_TELEMETRY;
  });

  await t.test("automation closes quiet incidents, keeps contained ones while blocked and reports its own health", () => {
    run("DELETE FROM security_incidents");
    const quiet = upsertIncident({ subject: "ip:203.0.113.40", ip: "203.0.113.40", family: "scan", title: "Quiet", severity: "warning", score: 50, signals: 3, evidence: { families: {}, paths: [], hits: 3 } });
    const held = upsertIncident({ subject: "ip:203.0.113.43", ip: "203.0.113.43", family: "probe", title: "Held", severity: "high", score: 120, signals: 9, evidence: { families: {}, paths: [], hits: 9 }, status: "contained" });
    const review = upsertIncident({ subject: "ip:203.0.113.44", ip: "203.0.113.44", family: "auth", title: "Review", severity: "high", score: 120, signals: 9, evidence: { families: {}, paths: [], hits: 9 }, needsReview: true });
    saveIpRule({ ip: "203.0.113.43", mode: "deny", source: "auto", actorId: "system", reason: "test", minutes: 60 });
    invalidateIpRuleCache();
    run("UPDATE security_incidents SET last_at = ?", new Date(Date.now() - 3 * 3600_000).toISOString());
    runAutomationTick();
    assert.equal(findIncident(quiet.id)!.status, "resolved");
    assert.equal(findIncident(quiet.id)!.closed_by, "system");
    assert.equal(findIncident(held.id)!.status, "contained", "still blocked");
    assert.equal(findIncident(review.id)!.status, "active", "waits for the operator");
    assert.ok(get("SELECT 1 FROM security_audit WHERE actor = 'system' AND action = 'auto_resolve'"));
    assert.equal(incidentSummary().review, 1);
    assert.equal(automationHealth().state, "ready");
    run("UPDATE meta SET value = ? WHERE key = 'security_automation_tick'", new Date(Date.now() - 10 * 60_000).toISOString());
    assert.equal(automationHealth().state, "stale");
    runAutomationTick();
  });

  await t.test("posture and the dashboard summarize what needs a human", () => {
    const posture = evaluatePosture();
    assert.match(posture.grade, /^(A\+|A|B|C|D)$/);
    assert.equal(posture.checks.find((c) => c.id === "client-ip")?.status, "pass");
    assert.equal(posture.checks.find((c) => c.id === "admins")?.status, "pass");
    for (const c of posture.checks) if (c.status === "fail" || c.status === "warn") assert.ok(c.fix, `${c.id} tells the operator what to do`);
    const overview = securityOverview();
    assert.equal(overview.status, "attention");
    assert.equal(overview.review.length, 1);
    assert.equal(overview.timeline.length, 24);
    const headline = securityHeadline();
    assert.equal(headline.stopped, false);
    assert.ok(headline.attention >= 1);
    process.env.SECURITY_IP_ENFORCEMENT = "0";
    assert.equal(securityOverview().status, "stopped");
    delete process.env.SECURITY_IP_ENFORCEMENT;
  });
});
