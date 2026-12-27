import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

test("IP defense and risk engine", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-defense-"));
  Object.assign(process.env, { DATA_DIR: dir, SESSION_SECRET: "a-test-secret-with-more-than-32-characters", PUBLIC_ORIGIN: "https://study.example", NODE_ENV: "production", TRUST_PROXY: "1", ADMIN_EMAILS: "owner@example.com" });
  const { all, get, run, tx } = await import("../../src/lib/db");
  const { normalizeIp, isBannableIp, maskIp } = await import("../../src/lib/security/ip");
  const { activeIpRule, saveIpRule, removeIpRule, MAX_IP_RULES, listIpRules, ipRuleHistory, invalidateIpRuleCache, expireIpRules } = await import("../../src/lib/security/rules");
  const { applySecurityChange } = await import("../../src/lib/security/management");
  const { flushSecurityEvents, securitySummary } = await import("../../src/lib/security/events");
  const { recordSecurityEvent } = await import("../../src/lib/security/signals");
  const { actorScore, familyScore, engineSnapshot, persistEngine, resetEngine, observeEdge } = await import("../../src/lib/security/engine");
  const { findOpenIncident } = await import("../../src/lib/security/incidents");
  const { policyConfig, setPolicyMode, saveDefenseState } = await import("../../src/lib/security/policy");
  const { createSession } = await import("../../src/lib/security/sessions");
  const { runAutomationTick } = await import("../../src/lib/security/automation");
  const { findOrCreateGoogleUser } = await import("../../src/lib/userStore");
  const { encryptSession } = await import("../../src/lib/session");
  const { proxy } = await import("../../src/proxy");
  const { NextRequest } = await import("next/server");
  const admin = await findOrCreateGoogleUser({ email: "owner@example.com", name: "Owner", subject: "owner" });
  const member = await findOrCreateGoogleUser({ email: "member@example.com", name: "Member", subject: "member" });
  const ownIp = "203.0.113.200";
  const probes = ["/.env", "/.git/config", "/wp-login.php"];
  const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };
  const req = (ip: string, pathname = "/", cookie = "") => new NextRequest(`https://study.example${pathname}`, { headers: { "x-real-ip": ip, ...(cookie ? { cookie: `aegis_session=${cookie}` } : {}) } });
  // 방어 단계가 테스트 도중 자동으로 바뀌지 않게 평상 단계로 고정한다(자동 조정은 monitoring 테스트가 확인한다).
  const calm = () => saveDefenseState({ level: "normal", since: new Date().toISOString(), reason: "test", pinnedUntil: new Date(Date.now() + 3600_000).toISOString(), pinnedBy: "test" });
  const clear = () => {
    run("DELETE FROM security_ip_rules"); run("DELETE FROM security_events"); run("DELETE FROM security_incidents"); run("DELETE FROM security_audit");
    invalidateIpRuleCache(); resetEngine(); setPolicyMode("balanced"); calm(); delete process.env.SECURITY_IP_ENFORCEMENT;
  };
  const expire = (ip: string) => { run("UPDATE security_ip_rules SET expires_at = ? WHERE ip = ?", new Date(Date.now() - 1000).toISOString(), ip); invalidateIpRuleCache(); };
  calm();

  await t.test("canonical addresses collapse IPv6 aliases and mapped IPv4; infrastructure cannot be banned", () => {
    assert.equal(normalizeIp("2001:0DB8:0000:0000:0000:0000:0000:0001"), "2001:db8::1");
    assert.equal(normalizeIp("::ffff:203.0.113.9"), "203.0.113.9");
    assert.equal(normalizeIp("0:0:0:0:0:ffff:cb00:7109"), "203.0.113.9");
    for (const bad of ["example.com", "1.2.3.4:80", "1.2.3.4/24", "1.2.3.4,2.3.4.5", "fe80::1%eth0", "999.1.1.1"]) assert.equal(normalizeIp(bad), "");
    for (const ip of ["0.0.0.0", "127.0.0.1", "::1", "10.0.0.1", "192.168.1.2", "172.16.0.1", "169.254.1.1", "100.64.0.1", "224.0.0.1", "fc00::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1"]) assert.equal(isBannableIp(ip), false, ip);
    assert.equal(isBannableIp("203.0.113.9"), true);
    assert.equal(isBannableIp("2001:db8::1"), true);
    assert.equal(maskIp("203.0.113.9"), "203.0.113.x");
    assert.equal(maskIp("2001:db8:1:2::9"), "2001:db8:1::/48");
    assert.equal(maskIp("2001:db8::1"), "2001:db8:0::/48");
    assert.equal(maskIp("nonsense"), "");
  });

  await t.test("only DB administrators can manage rules; self-ban, unknown IP, invalid duration and input fail", () => {
    const values = { operation: "block", ip: "203.0.113.9", minutes: "60", reason: "Repeated scan" };
    assert.throws(() => applySecurityChange(member.id, ownIp, form({ ...values, role: "admin", actorId: admin.id })), /FORBIDDEN/);
    assert.equal(applySecurityChange(admin.id, "::ffff:203.0.113.9", form(values)).message, "지금 접속한 본인 IP는 차단할 수 없습니다.");
    assert.equal(applySecurityChange(admin.id, "", form(values)).ok, false);
    for (const override of [{ ip: "10.0.0.1" }, { ip: "1.2.3.0/24" }, { minutes: "-1" }, { minutes: "NaN" }, { minutes: "7" }, { reason: "" }, { operation: "deny" }]) {
      assert.equal(applySecurityChange(admin.id, ownIp, form({ ...values, ...override })).ok, false, JSON.stringify(override));
    }
    assert.equal(activeIpRule(values.ip), undefined);
    assert.equal(applySecurityChange(admin.id, ownIp, form(values)).ok, true);
    assert.equal(activeIpRule(values.ip)?.source, "manual");
    assert.equal(Object.getPrototypeOf(listIpRules()[0]), Object.prototype, "rules passed to Client Components must be plain objects");
    flushSecurityEvents();
    assert.match(get<{ detail: string }>("SELECT detail FROM security_events WHERE kind = 'ip_banned'")!.detail, /Repeated scan/);
    const entry = get<{ actor: string; action: string; target: string }>("SELECT actor, action, target FROM security_audit WHERE action = 'block'")!;
    assert.deepEqual({ ...entry }, { actor: admin.id, action: "block", target: "203.0.113.9" });
  });

  await t.test("blocks cover all routes/assets; stale admin JWT cannot bypass DB role; current admins can recover", async () => {
    const ip = "203.0.113.9";
    const staleAdmin = await encryptSession({ uid: member.id, role: "admin" });
    for (const p of ["/", "/login", "/operator/security", "/api/health", "/_next/static/a.js", "/sprites/town/a.png", "/images/week1/a.png", "/.env"]) {
      const r = await proxy(req(ip, p)); assert.equal(r.status, 403, p); assert.match(r.headers.get("cache-control")!, /no-store/); assert.ok(Number(r.headers.get("retry-after")) > 0);
    }
    assert.equal((await proxy(req("::ffff:203.0.113.9", "/", staleAdmin))).status, 403);
    const adminToken = await encryptSession({ uid: admin.id, role: "admin" });
    assert.equal((await proxy(req(ip, "/operator/security", adminToken))).status, 200);
    assert.equal((await proxy(req(ip, "/_next/static/a.js", adminToken))).status, 200);
    const expiry = activeIpRule(ip)!.expires_at;
    await proxy(req(ip));
    assert.equal(activeIpRule(ip)?.expires_at, expiry, "refused requests never extend a block");
    assert.ok(securitySummary().refused >= 9);
    process.env.TRUST_PROXY = "0";
    assert.equal((await proxy(req(ip))).status, 200);
    process.env.TRUST_PROXY = "1";
    process.env.SECURITY_IP_ENFORCEMENT = "0";
    assert.equal((await proxy(req(ip))).status, 200);
    delete process.env.SECURITY_IP_ENFORCEMENT;
  });

  await t.test("allowlist, unblock and expiry take effect immediately; expiry is released by the automation loop", async () => {
    const ip = "203.0.113.9";
    assert.equal(applySecurityChange(admin.id, ownIp, form({ operation: "allow", ip, minutes: "60", reason: "Trusted shared NAT" })).ok, true);
    assert.equal((await proxy(req(ip))).status, 200);
    assert.equal(activeIpRule(ip)?.mode, "allow");
    assert.equal(applySecurityChange(admin.id, ownIp, form({ operation: "unblock", ip })).ok, true);
    assert.equal(activeIpRule(ip), undefined);
    saveIpRule({ ip, mode: "deny", source: "auto", actorId: "system", reason: "Expired test", minutes: 15 });
    expire(ip);
    assert.equal(activeIpRule(ip), undefined);
    assert.equal((await proxy(req(ip))).status, 200);
    runAutomationTick();
    assert.equal(get("SELECT 1 FROM security_ip_rules WHERE ip = ?", ip), undefined);
    assert.ok(get("SELECT 1 FROM security_audit WHERE actor = 'system' AND action = 'auto_release' AND target = ?", ip));
  });

  await t.test("rule history keeps saves, removals and automatic expiry with independent pagination", () => {
    const history = ipRuleHistory("203.0.113.9", 1);
    assert.ok(history.entries.some((r) => r.action === "saved" && r.mode === "deny" && r.actor_id === admin.id));
    assert.ok(history.entries.some((r) => r.action === "saved" && r.mode === "allow"));
    assert.ok(history.entries.some((r) => r.action === "removed" && r.actor_id === admin.id));
    assert.equal(history.entries.filter((r) => r.action === "expired").length, 1);
    assert.deepEqual(expireIpRules(), []);
    assert.equal(ipRuleHistory("203.0.113.9", 1).entries.filter((r) => r.action === "expired").length, 1);
    assert.equal(ipRuleHistory("203.0.113.99", 1).total, 0);
    assert.equal(ipRuleHistory("203.0.113.9", 9999).page, 1);
    assert.ok(ipRuleHistory("", 1).total >= history.total);
  });

  await t.test("permanent deny rules emit numeric Retry-After and content reports store safely", async () => {
    clear();
    const ip = "203.0.113.71";
    saveIpRule({ ip, mode: "deny", source: "manual", actorId: admin.id, reason: "Permanent rule test", minutes: 60 });
    run("UPDATE security_ip_rules SET expires_at = NULL WHERE ip = ?", ip);
    invalidateIpRuleCache();
    const blocked = await proxy(req(ip, "/"));
    assert.equal(blocked.status, 403);
    assert.ok(Number.isFinite(Number(blocked.headers.get("retry-after"))) && Number(blocked.headers.get("retry-after")) > 0);
    const { createContentReport, countOpenContentReports, updateContentReportStatus } = await import("../../src/lib/reportStore");
    const reportId = createContentReport({ userId: member.id, fieldSlug: "python", lessonId: "python-basics", category: "typo", message: "테스트 오류 제보입니다." });
    assert.ok(reportId > 0);
    assert.equal(countOpenContentReports(), 1);
    assert.equal(updateContentReportStatus(reportId, "resolved"), true);
    assert.equal(countOpenContentReports(), 0);
  });

  await t.test("scanners are watched, then contained automatically; the incident records the response; admins are exempt", async () => {
    clear(); const ip = "203.0.113.30";
    // 처음 보는 민감 경로 25점, 같은 경로 반복 10점: 2번째에 감시(40), 6번째에 차단(100).
    for (let i = 0; i < 5; i++) assert.equal((await proxy(req(ip, probes[i % 3]))).status, 404);
    assert.equal(activeIpRule(ip), undefined);
    assert.equal(findOpenIncident(`ip:${ip}`)?.status, "active");
    assert.equal((await proxy(req(ip, probes[5 % 3]))).status, 404);
    const rule = activeIpRule(ip)!;
    assert.equal(rule.source, "auto");
    const minutes = (Date.parse(rule.expires_at!) - Date.now()) / 60_000;
    assert.ok(minutes > 14.8 && minutes <= 15, `first block is 15 minutes (${minutes})`);
    assert.equal((await proxy(req(ip, "/"))).status, 403);
    const incident = findOpenIncident(`ip:${ip}`)!;
    assert.equal(incident.status, "contained");
    assert.equal(incident.needs_review, 0, "automation handled it");
    assert.match(incident.response, /자동 차단 15분/);
    assert.deepEqual(JSON.parse(incident.evidence).paths, probes);
    flushSecurityEvents();
    assert.equal(all("SELECT id FROM security_events WHERE kind = 'threat_contained' AND ip = ?", ip).length, 1);
    assert.equal(all("SELECT id FROM security_events WHERE kind = 'threat_detected' AND ip = ?", ip).length, 1);
    assert.ok(get("SELECT 1 FROM security_audit WHERE actor = 'system' AND action = 'auto_block' AND target = ?", ip));

    // 운영자 본인의 점검(검증된 관리자 세션)은 점수에 넣지 않는다.
    const token = await encryptSession({ uid: admin.id, role: "admin" });
    for (let i = 0; i < 35; i++) await proxy(req(ownIp, probes[i % 3], token));
    assert.equal(activeIpRule(ownIp), undefined);
    assert.equal(actorScore(ownIp), 0);
  });

  await t.test("repeat offenders are blocked longer each time (recidivism ladder)", async () => {
    const ip = "203.0.113.30";
    expire(ip); runAutomationTick(); calm();
    assert.equal((await proxy(req(ip, "/"))).status, 200);
    // 점수가 아직 남아 있어 한 번의 탐색만으로 다시 차단되고, 두 번째라 1시간이다.
    await proxy(req(ip, "/.env"));
    const minutes = (Date.parse(activeIpRule(ip)!.expires_at!) - Date.now()) / 60_000;
    assert.ok(minutes > 59 && minutes <= 60, `second block is 1 hour (${minutes})`);
    assert.ok(get("SELECT 1 FROM security_audit WHERE action = 'auto_escalate' AND target = ?", ip));
    assert.match(findOpenIncident(`ip:${ip}`)!.response, /재범 2회째/);
  });

  await t.test("balanced policy never blocks on signals a shared school/office IP can produce; tool signals tip it over", () => {
    clear();
    for (let i = 0; i < 40; i++) observeEdge("not_found", { ip: "203.0.113.41", path: `/unknown/${i}` });
    assert.equal(activeIpRule("203.0.113.41"), undefined);
    assert.equal(findOpenIncident("ip:203.0.113.41")?.status, "active", "watched");
    for (let i = 0; i < 80; i++) observeEdge("rate_limited", { ip: "203.0.113.41", path: "/" });
    for (let i = 0; i < 30; i++) recordSecurityEvent("invalid_session", { ip: "203.0.113.41", path: "/" });
    for (let i = 0; i < 30; i++) recordSecurityEvent("auth_required", { ip: "203.0.113.41", path: "/operator" });
    assert.equal(activeIpRule("203.0.113.41"), undefined, "404s, 429s, stale cookies and curiosity alone never block a shared IP");
    assert.ok(actorScore("203.0.113.41") <= policyConfig().softCap);
    // 공격 도구만 만드는 신호(민감 경로 탐색)가 더해지면 차단한다.
    recordSecurityEvent("probe", { ip: "203.0.113.41", path: "/.env" });
    assert.equal(activeIpRule("203.0.113.41"), undefined);
    recordSecurityEvent("probe", { ip: "203.0.113.41", path: "/.git/config" });
    assert.equal(activeIpRule("203.0.113.41")?.source, "auto");
    // 공격 대응 단계에서도 soft 상한이 차단 기준보다 낮다.
    for (const level of ["normal", "elevated", "high"] as const) {
      const config = policyConfig("balanced", level);
      assert.ok(config.softCap < config.block, level);
    }
    // 엄격 정책은 상한이 없어 404 훑기만으로도 차단한다.
    setPolicyMode("strict");
    for (let i = 0; i < 20; i++) observeEdge("not_found", { ip: "203.0.113.45", path: `/unknown/${i}` });
    assert.equal(activeIpRule("203.0.113.45")?.source, "auto");
    setPolicyMode("balanced");
  });

  await t.test("requests another site makes a visitor's browser send are refused, logged and counted as induced, which balanced never blocks on alone", async () => {
    clear();
    const victim = "203.0.113.36";
    const induced = (pathname: string, method = "GET", site = "cross-site") => new NextRequest(`https://study.example${pathname}`, { method, headers: { "x-real-ip": victim, "sec-fetch-site": site, ...(method === "POST" ? { origin: "https://evil.example" } : {}) } });
    for (let i = 0; i < 30; i++) assert.equal((await proxy(induced(probes[i % 3]))).status, 404);
    for (let i = 0; i < 30; i++) assert.equal((await proxy(induced("/logout", "POST"))).status, 403);
    for (let i = 0; i < 10; i++) assert.equal((await proxy(induced("/operator/security", "GET", "same-site"))).status, 307);
    assert.equal(activeIpRule(victim), undefined, "a malicious page cannot get its visitors blocked");
    const score = actorScore(victim);
    assert.ok(score >= policyConfig().watch && score < policyConfig().block, `induced requests are watched, not blocked (${score})`);
    const incident = findOpenIncident(`ip:${victim}`)!;
    assert.deepEqual([incident.family, incident.needs_review, incident.status], ["induced", 0, "active"]);
    flushSecurityEvents();
    assert.match(get<{ detail: string }>("SELECT detail FROM security_events WHERE kind = 'probe' AND ip = ?", victim)!.detail, /다른 사이트가 유도/);
    assert.ok(get("SELECT 1 FROM security_events WHERE kind = 'csrf_rejected' AND ip = ?", victim));

    // 헤더를 꾸민 도구: 다른 출처의 페이지는 preflight 없이 PUT·DELETE를 보낼 수 없으니 그대로 센다.
    clear();
    const forger = (pathname: string, method = "GET") => new NextRequest(`https://study.example${pathname}`, { method, headers: { "x-real-ip": "203.0.113.38", "sec-fetch-site": "cross-site" } });
    for (let i = 0; i < 12 && !activeIpRule("203.0.113.38"); i++) {
      await proxy(forger(probes[i % 3]));
      await proxy(forger(`/api/x${i}`, i % 2 ? "PUT" : "DELETE"));
    }
    assert.equal(activeIpRule("203.0.113.38")?.source, "auto", "forging Sec-Fetch-Site does not switch scoring off");
    // 엄격 정책은 공유 IP 상한이 없어 유도 요청(또는 이 헤더를 꾸민 GET 탐색)만으로도 차단한다.
    clear();
    setPolicyMode("strict");
    for (let i = 0; i < 12 && !activeIpRule("203.0.113.38"); i++) await proxy(forger(probes[i % 3]));
    assert.equal(activeIpRule("203.0.113.38")?.source, "auto", "strict still blocks on induced requests alone");
    setPolicyMode("balanced");
    // 주소창에 직접 친 요청(none)이나 헤더가 없는 도구 요청은 원래 계열로 센다.
    clear();
    await proxy(induced("/.env", "GET", "none"));
    // 점수는 1밀리초만 지나도 조금 줄어드므로 반올림해 견준다.
    assert.equal(Math.round(familyScore(victim, "probe")), 25, "a typed-in request counts as a probe, not as induced");

    // nginx 로그도 같은 규칙: site가 cross-site인 줄은 유도 요청으로 세고 그것만으로는 차단하지 않는다.
    const file = path.join(dir, "nginx.log");
    process.env.SECURITY_NGINX_LOG = file;
    const { pollEdgeLog } = await import("../../src/lib/security/edge");
    fs.writeFileSync(file, "");
    pollEdgeLog();
    const line = (n: number, site: string) => JSON.stringify({ at: new Date().toISOString(), ip: "203.0.113.37", method: "GET", path: `/x/${n}`, status: 404, site }) + "\n";
    fs.appendFileSync(file, Array.from({ length: 60 }, (_, i) => line(i, "cross-site")).join(""));
    assert.equal(pollEdgeLog(), 60);
    assert.ok(actorScore("203.0.113.37") > 0 && actorScore("203.0.113.37") < policyConfig().block);
    assert.equal(findOpenIncident("ip:203.0.113.37")?.family, "induced");
    assert.equal(activeIpRule("203.0.113.37"), undefined);
    delete process.env.SECURITY_NGINX_LOG;
  });

  await t.test("monitor policy, allowlisted IPs, disabled enforcement and the operator's own network ask for review instead", async () => {
    clear();
    setPolicyMode("monitor");
    for (let i = 0; i < 8; i++) recordSecurityEvent("probe", { ip: "203.0.113.31", path: probes[i % 3] });
    assert.equal(activeIpRule("203.0.113.31"), undefined);
    const review = findOpenIncident("ip:203.0.113.31")!;
    assert.equal(review.needs_review, 1);
    assert.equal(review.suggestion, "block");
    assert.match(review.review_reason, /감시만/);
    // 운영자가 '확인'하면 같은 이유로는 다시 묻지 않는다.
    const actors = () => (globalThis as unknown as { __aegisEngine: { actors: Map<string, { reviewedAt?: number }> } }).__aegisEngine.actors;
    assert.equal(applySecurityChange(admin.id, "", form({ operation: "incident", id: review.id, decision: "confirm" })).ok, true);
    actors().get("ip:203.0.113.31")!.reviewedAt = 0;
    for (let i = 0; i < 3; i++) recordSecurityEvent("probe", { ip: "203.0.113.31", path: `/.env.${i}` });
    assert.equal(findOpenIncident("ip:203.0.113.31")!.needs_review, 0, "same cause, no repeated review");
    assert.equal(activeIpRule("203.0.113.31"), undefined);
    // 자동 차단을 막던 이유(감시만 정책)가 사라지면 30초를 기다리지 않고 다음 신호에서 정책대로 차단한다.
    assert.equal(applySecurityChange(admin.id, "", form({ operation: "policy", mode: "balanced" })).ok, true);
    recordSecurityEvent("probe", { ip: "203.0.113.31", path: "/.git/HEAD" });
    assert.equal(activeIpRule("203.0.113.31")?.source, "auto", "switching monitor → balanced contains an actor that was waiting for review");
    assert.equal(findOpenIncident("ip:203.0.113.31")!.status, "contained");

    setPolicyMode("balanced");
    saveIpRule({ ip: "203.0.113.32", mode: "allow", source: "manual", actorId: admin.id, reason: "Partner", minutes: 60 });
    for (let i = 0; i < 8; i++) recordSecurityEvent("probe", { ip: "203.0.113.32", path: probes[i % 3] });
    assert.equal(activeIpRule("203.0.113.32")?.mode, "allow", "automation never overrides an operator rule");
    assert.match(findOpenIncident("ip:203.0.113.32")!.review_reason, /허용 목록/);

    process.env.SECURITY_IP_ENFORCEMENT = "0";
    for (let i = 0; i < 8; i++) recordSecurityEvent("probe", { ip: "203.0.113.33", path: probes[i % 3] });
    assert.equal(get("SELECT 1 FROM security_ip_rules WHERE ip = '203.0.113.33'"), undefined);
    assert.match(findOpenIncident("ip:203.0.113.33")!.review_reason, /SECURITY_IP_ENFORCEMENT=0/);
    delete process.env.SECURITY_IP_ENFORCEMENT;
    actors().get("ip:203.0.113.33")!.reviewedAt = 0;
    recordSecurityEvent("probe", { ip: "203.0.113.33", path: "/.git/index" });
    assert.equal(activeIpRule("203.0.113.33")?.source, "auto", "restoring enforcement contains it too");

    // 관리자 세션이 최근 쓴 IP(사무실 NAT 등)는 운영자가 갇히지 않게 자동 차단하지 않는다.
    createSession(admin.id, { ip: "203.0.113.34", agent: "Chrome · macOS" });
    for (let i = 0; i < 8; i++) recordSecurityEvent("probe", { ip: "203.0.113.34", path: probes[i % 3] });
    assert.equal(activeIpRule("203.0.113.34"), undefined);
    assert.match(findOpenIncident("ip:203.0.113.34")!.review_reason, /관리자 세션/);
    // '종료'하면 확인 대기를 풀어, 같은 이유라도 다음 신호에서 새 사건으로 다시 묻는다.
    const adminNet = findOpenIncident("ip:203.0.113.34")!;
    assert.equal(applySecurityChange(admin.id, "", form({ operation: "incident", id: adminNet.id, decision: "resolve" })).ok, true);
    recordSecurityEvent("probe", { ip: "203.0.113.34", path: "/.git/ORIG_HEAD" });
    const reopened = findOpenIncident("ip:203.0.113.34")!;
    assert.notEqual(reopened.id, adminNet.id);
    assert.deepEqual([reopened.needs_review, activeIpRule("203.0.113.34")], [1, undefined]);
    assert.ok(get("SELECT 1 FROM security_audit WHERE action = 'auto_review'"));
  });

  await t.test("strict policy blocks sooner and longer; account-level abuse asks to revoke sessions", () => {
    clear();
    setPolicyMode("strict");
    for (let i = 0; i < 4; i++) recordSecurityEvent("probe", { ip: "203.0.113.35", path: probes[i % 3] });
    const minutes = (Date.parse(activeIpRule("203.0.113.35")!.expires_at!) - Date.now()) / 60_000;
    assert.ok(minutes > 59 && minutes <= 60, `strict first block is 1 hour (${minutes})`);
    setPolicyMode("balanced");

    // IP를 모르는 계정 신호(권한 위반 반복)는 계정 단위로 세고, IP 차단 대신 세션 종료를 제안한다.
    for (let i = 0; i < 7; i++) recordSecurityEvent("forbidden", { userId: member.id, path: "/operator/members", status: 403 });
    const incident = findOpenIncident(`user:${member.id}`)!;
    assert.equal(incident.needs_review, 1);
    assert.equal(incident.suggestion, "revoke_sessions");
    assert.equal(incident.user_id, member.id);
    // 오탐 처리하면 계정 점수도 지워, 다음 신호 하나로 곧바로 다시 확인 요청이 뜨지 않는다.
    assert.equal(applySecurityChange(admin.id, "", form({ operation: "incident", id: incident.id, decision: "dismiss" })).ok, true);
    recordSecurityEvent("forbidden", { userId: member.id, path: "/operator/members", status: 403 });
    assert.equal(findOpenIncident(`user:${member.id}`), undefined);
  });

  await t.test("engine state survives a restart and rules are shared with another process", () => {
    clear();
    for (let i = 0; i < 3; i++) recordSecurityEvent("probe", { ip: "203.0.113.51", path: probes[i] });
    const score = actorScore("203.0.113.51");
    assert.ok(score >= 74 && score < 100);
    persistEngine();
    (globalThis as unknown as { __aegisEngine?: unknown }).__aegisEngine = undefined;
    assert.ok(Math.abs(actorScore("203.0.113.51") - score) < 1, "restored after restart");
    assert.equal(engineSnapshot().top[0].ip, "203.0.113.51");

    const ip = "203.0.113.50";
    saveIpRule({ ip, mode: "deny", source: "manual", reason: "Persisted rule", actorId: admin.id, minutes: 60 });
    const child = spawnSync(process.execPath, ["--conditions=react-server", "--import", "tsx", "-e",
      `const {activeIpRule}=require('./src/lib/security/rules.ts');if(activeIpRule('${ip}')?.source!=='manual')process.exit(1)`], { cwd: process.cwd(), env: process.env, encoding: "utf8" });
    assert.equal(child.status, 0, child.stderr);
  });

  await t.test("bounded rule store evicts the soonest automatic block, never operator rules", () => {
    clear();
    tx(() => {
      for (let i = 1; i < MAX_IP_RULES; i++) saveIpRule({ ip: `198.18.${Math.floor(i / 256)}.${i % 256}`, mode: "allow", source: "manual", actorId: admin.id, reason: "Capacity test", minutes: 60 });
    });
    saveIpRule({ ip: "203.0.113.60", mode: "deny", source: "auto", actorId: "system", reason: "Scan", minutes: 15 });
    // 가득 찼을 때 새 자동 차단은 가장 먼저 끝나는 자동 차단을 비우고 들어간다.
    const result = saveIpRule({ ip: "203.0.113.61", mode: "deny", source: "auto", actorId: "system", reason: "Scan", minutes: 60 });
    assert.equal(result.evicted, "203.0.113.60");
    assert.equal(listIpRules().length, MAX_IP_RULES);
    // 운영자 규칙만 남았으면 자동 차단 대신 확인 요청을 남긴다.
    run("DELETE FROM security_ip_rules WHERE source = 'auto'");
    saveIpRule({ ip: "203.0.113.62", mode: "allow", source: "manual", actorId: admin.id, reason: "Fill", minutes: 60 });
    invalidateIpRuleCache();
    assert.throws(() => saveIpRule({ ip: "203.0.113.63", mode: "deny", source: "auto", actorId: "system", reason: "Scan", minutes: 15 }), /RULE_LIMIT/);
    for (let i = 0; i < 8; i++) recordSecurityEvent("probe", { ip: "203.0.113.63", path: probes[i % 3] });
    assert.equal(activeIpRule("203.0.113.63"), undefined);
    assert.match(findOpenIncident("ip:203.0.113.63")!.review_reason, /가득/);
    assert.equal(all<{ source: string }>("SELECT source FROM security_ip_rules").every((r) => r.source === "manual"), true);
    assert.equal(removeIpRule("203.0.113.62", admin.id)?.mode, "allow");
  });
});
