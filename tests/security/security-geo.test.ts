import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("overseas block (Korea-only access)", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-geo-"));
  Object.assign(process.env, { DATA_DIR: dir, SESSION_SECRET: "a-test-secret-with-more-than-32-characters", PUBLIC_ORIGIN: "https://study.example", NODE_ENV: "production", TRUST_PROXY: "1", ADMIN_EMAILS: "owner@example.com", SECURITY_GEO_REFRESH: "0" });
  const { get, run } = await import("../../src/lib/db");
  const { buildMatcher, geoListProblem, geoListStats, ipv4ToInt, ipv6High, isGeoRoutable, matchesList, parseDelegated } = await import("../../src/lib/security/geoData");
  const { geoPolicy, geoRefreshEnabled, geoRefreshState, geoStatus, geoVerdict, maybeRefreshGeo, refreshGeoList, resetGeoCache } = await import("../../src/lib/security/geo");
  const { applySecurityChange } = await import("../../src/lib/security/management");
  const { flushSecurityEvents, securitySummary } = await import("../../src/lib/security/events");
  const { invalidateIpRuleCache, saveIpRule } = await import("../../src/lib/security/rules");
  const { actorScore } = await import("../../src/lib/security/engine");
  const { evaluatePosture } = await import("../../src/lib/security/posture");
  const { findOrCreateGoogleUser } = await import("../../src/lib/userStore");
  const { encryptSession } = await import("../../src/lib/session");
  const { proxy } = await import("../../src/proxy");
  const { NextRequest } = await import("next/server");
  const bundled = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/lib/security/geo-kr.json"), "utf8"));
  const admin = await findOrCreateGoogleUser({ email: "owner@example.com", name: "Owner", subject: "owner" });
  const member = await findOrCreateGoogleUser({ email: "member@example.com", name: "Member", subject: "member" });
  const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };
  const req = (ip: string, pathname = "/", cookie = "") => new NextRequest(`https://study.example${pathname}`, { headers: { ...(ip ? { "x-real-ip": ip } : {}), ...(cookie ? { cookie: `aegis_session=${cookie}` } : {}) } });
  const geoCheck = () => evaluatePosture().checks.find((c) => c.id === "geo")!;
  const abroad = "8.8.8.8", korea = "168.126.63.1";

  await t.test("APNIC delegations are parsed, merged and matched by binary search", () => {
    const text = [
      "# comment",
      "2|apnic|20261220|10|19830613|20261219|+1000",
      "apnic|*|ipv4|*|5|summary",
      "apnic|KR|ipv4|1.11.0.0|65536|20100903|allocated",
      "apnic|KR|ipv4|1.12.0.0|262144|20100903|allocated",
      "apnic|KR|ipv4|14.0.0.0|768|20100903|assigned",
      "apnic|JP|ipv4|1.0.16.0|4096|20110412|allocated",
      "apnic|KR|ipv4|27.0.0.0|256|20110101|available",
      "apnic|KR|ipv4|not-an-ip|256|20110101|allocated",
      "apnic|KR|ipv6|2001:e60::|32|20020121|allocated",
      "apnic|KR|ipv6|2001:2d8::|32|20010924|allocated",
      "apnic|KR|ipv6|2401:c600::|48|20111020|assigned",
      "garbage",
    ].join("\n");
    const list = parseDelegated(text, "KR");
    assert.equal(list.sourceDate, "2026-12-20");
    assert.deepEqual(list.ipv4, [[ipv4ToInt("1.11.0.0"), ipv4ToInt("1.15.255.255")], [ipv4ToInt("14.0.0.0"), ipv4ToInt("14.0.2.255")]], "adjacent blocks merge, odd sizes stay exact");
    assert.deepEqual(list.ipv6.map(([p]) => p), ["2001:2d8::", "2001:e60::", "2401:c600::"]);
    const m = buildMatcher(list);
    for (const [ip, expected] of [["1.11.0.1", true], ["1.15.255.255", true], ["1.16.0.0", false], ["14.0.2.255", true], ["14.0.3.0", false], ["1.0.16.1", false], ["27.0.0.1", false],
      ["2001:e60:ffff::1", true], ["2001:e61::1", false], ["2401:c600:0:1::1", true], ["2401:c600:1::1", false], ["::ffff:1.11.0.1", false]] as const) {
      assert.equal(matchesList(m, ip), expected, ip);
    }
    assert.equal(ipv6High("2001:db8::1"), "20010db800000000");
    assert.equal(ipv6High("1.2.3.4"), null);
    for (const ip of ["10.0.0.1", "172.16.0.1", "192.168.1.1", "100.64.0.1", "127.0.0.1", "169.254.1.1", "192.0.2.1", "198.51.100.1", "203.0.113.5", "224.0.0.1", "255.255.255.255", "::1", "fe80::1", "fc00::1", "2001:db8::1"]) {
      assert.equal(isGeoRoutable(ip), false, `${ip} has no country`);
    }
    for (const ip of ["8.8.8.8", "168.126.63.1", "2404:6800::1", "2001:e60::1"]) assert.equal(isGeoRoutable(ip), true, ip);
    assert.match(geoListProblem(list), /IPv4 대역이 너무 적습니다/);
    assert.equal(geoListProblem({ ...list, sourceDate: "" }), "기준일이 없습니다");
  });

  await t.test("the bundled Korea list is sane and covers the Korean carriers", () => {
    assert.equal(bundled.country, "KR");
    assert.equal(geoListProblem(bundled), "");
    const stats = geoListStats(bundled);
    assert.ok(stats.ipv4Addresses > 90_000_000 && stats.ipv4Addresses < 140_000_000, `${stats.ipv4Addresses} Korean IPv4 addresses`);
    assert.ok(stats.ipv6Prefixes >= 100);
    const m = buildMatcher(bundled);
    for (const ip of [korea, "211.234.10.1", "1.11.0.1", "2001:2d8::1", "2001:e60::1", "2001:4430::1"]) assert.equal(matchesList(m, ip), true, `${ip} is Korean`);
    for (const ip of [abroad, "1.1.1.1", "161.33.143.189", "2404:6800::1"]) assert.equal(matchesList(m, ip), false, `${ip} is not Korean`);
    const half = { ...bundled, ipv4: bundled.ipv4.slice(0, Math.floor(bundled.ipv4.length / 2)) };
    assert.match(geoListProblem(half, bundled), /크게 다릅니다|너무 적습니다/);
  });

  await t.test("foreign IPs are refused on every path; Korean, reserved and allow-listed IPs and verified admins pass", async () => {
    assert.equal(geoPolicy(), "kr", "on by default");
    for (const p of ["/", "/login", "/api/health", "/_next/static/a.js", "/.env", "/api/auth/google"]) {
      const r = await proxy(req(abroad, p));
      assert.equal(r.status, 403, p);
      assert.match(r.headers.get("cache-control")!, /no-store/);
      assert.match(await r.text(), /한국에서만 이용할 수 있는 사이트입니다/);
    }
    assert.equal((await proxy(req("2404:6800:4004::1"))).status, 403, "foreign IPv6");
    assert.equal((await proxy(req(`::ffff:${abroad}`))).status, 403, "IPv4-mapped foreign address");
    assert.equal((await proxy(req(korea))).status, 200);
    assert.equal((await proxy(req("2001:e60::5"))).status, 200, "Korean IPv6");
    assert.equal((await proxy(req("203.0.113.5"))).status, 200, "documentation addresses have no country");
    assert.equal((await proxy(req(""))).status, 200, "requests that did not come through nginx");

    const adminToken = await encryptSession({ uid: admin.id, role: "admin" });
    const memberToken = await encryptSession({ uid: member.id, role: "member" });
    const staleAdmin = await encryptSession({ uid: member.id, role: "admin" });
    assert.equal((await proxy(req(abroad, "/operator/security", adminToken))).status, 200, "a verified admin abroad is not locked out");
    assert.equal((await proxy(req(abroad, "/", memberToken))).status, 403);
    assert.equal((await proxy(req(abroad, "/", staleAdmin))).status, 403, "the admin bypass checks the role in the DB");

    saveIpRule({ ip: "8.8.4.4", mode: "allow", source: "manual", reason: "Partner abroad", actorId: admin.id, minutes: 60 });
    saveIpRule({ ip: "168.126.63.2", mode: "deny", source: "manual", reason: "Korean but banned", actorId: admin.id, minutes: 60 });
    invalidateIpRuleCache();
    assert.equal((await proxy(req("8.8.4.4"))).status, 200, "an operator allow rule passes the overseas block");
    const banned = await proxy(req("168.126.63.2"));
    assert.equal(banned.status, 403);
    assert.ok(Number(banned.headers.get("retry-after")) > 0, "IP rules still apply to Korean IPs");

    flushSecurityEvents();
    const row = get<{ n: number; path: string; detail: string }>("SELECT SUM(count) AS n, MAX(path) AS path, MAX(detail) AS detail FROM security_events WHERE kind = 'geo_blocked' AND ip = ?", abroad)!;
    assert.ok(row.n >= 7);
    assert.equal(row.path, "/geo-blocked");
    assert.match(row.detail, /요청 경로/);
    assert.equal(actorScore(abroad), 0, "refused overseas requests are not scored");
    const summary = securitySummary();
    assert.ok(summary.geo >= 8 && summary.geoIps >= 2);
    // 기본 목록이 45일을 넘으면(운영 서버는 매주 갱신한다) 보안 점검이 목록 갱신을 권한다.
    const stale = Date.now() - Date.parse(bundled.sourceDate) > 45 * 86400_000;
    assert.deepEqual([geoCheck().status, /오래됐습니다/.test(geoCheck().title)], stale ? ["warn", true] : ["pass", false]);
  });

  await t.test("operators switch it from the security center; the emergency switch overrides; members cannot", async () => {
    assert.throws(() => applySecurityChange(member.id, korea, form({ operation: "geo", mode: "off" })), /FORBIDDEN/);
    assert.equal(applySecurityChange(admin.id, korea, form({ operation: "geo", mode: "us" })).ok, false);
    const off = applySecurityChange(admin.id, korea, form({ operation: "geo", mode: "off" }));
    assert.equal(off.ok, true);
    assert.equal((await proxy(req(abroad))).status, 200);
    assert.equal(geoCheck().status, "warn");
    assert.ok(get("SELECT 1 FROM security_audit WHERE action = 'geo' AND actor = ?", admin.id));
    const on = applySecurityChange(admin.id, abroad, form({ operation: "geo", mode: "kr" }));
    assert.match(on.message, /이 관리자 세션으로만/, "an admin turning it on from abroad is told how they stay in");
    assert.equal((await proxy(req(abroad))).status, 403);

    process.env.SECURITY_GEO_BLOCK = "0";
    assert.equal((await proxy(req(abroad))).status, 200);
    assert.equal(geoStatus().killSwitch, true);
    assert.equal(geoStatus().saved, "kr");
    assert.match(geoCheck().title, /비상 스위치/);
    assert.match(applySecurityChange(admin.id, korea, form({ operation: "geo", mode: "kr" })).message, /SECURITY_GEO_BLOCK=0/);
    delete process.env.SECURITY_GEO_BLOCK;
    assert.equal((await proxy(req(abroad))).status, 403);
  });

  await t.test("validated APNIC lists replace the bundled one; broken downloads keep the current list", async () => {
    const intToIp = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
    const next = new Date(Date.parse(bundled.sourceDate) + 86400_000).toISOString().slice(0, 10).replaceAll("-", "");
    const delegated = (date: string, extra: string[] = []) => [`2|apnic|${date}|1|19830613|${date}|+1000`,
      ...bundled.ipv4.map(([s, e]: [number, number]) => `apnic|KR|ipv4|${intToIp(s)}|${e - s + 1}|20000101|allocated`),
      ...bundled.ipv6.map(([p, l]: [string, number]) => `apnic|KR|ipv6|${p}|${l}|20000101|allocated`), ...extra].join("\n");
    const serve = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;

    const ok = await refreshGeoList(serve(delegated(next, ["apnic|KR|ipv4|8.8.8.0|256|20261221|assigned"])));
    assert.deepEqual([ok.ok, geoStatus().origin, geoStatus().sourceDate], [true, "refreshed", `${next.slice(0, 4)}-${next.slice(4, 6)}-${next.slice(6)}`]);
    assert.equal(geoVerdict(abroad), "domestic", "the new list is used at once");
    assert.ok(get("SELECT 1 FROM security_audit WHERE action = 'geo_refresh'"));
    resetGeoCache();
    assert.equal(geoVerdict(abroad), "domestic", "the refreshed list survives a restart");

    const truncated = await refreshGeoList(serve(delegated(next).split("\n").slice(0, 120).join("\n").replace(next, "20991231")));
    assert.equal(truncated.ok, false);
    assert.match(truncated.message, /너무 적습니다/);
    assert.equal((await refreshGeoList(serve("", 503))).message, "APNIC 응답 503");
    assert.equal((await refreshGeoList((async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch)).message, "목록을 내려받지 못했습니다");
    assert.equal(geoRefreshState()!.ok, false);
    assert.equal(geoVerdict(abroad), "domestic", "a broken download keeps the current list");
    const older = await refreshGeoList(serve(delegated("20200101")));
    assert.equal(older.ok, true);
    assert.equal(geoVerdict(abroad), "domestic", "an older list never replaces a newer one");

    // 자동 갱신: 운영 서버에서만, 기준일 7일 뒤부터, 실패하면 6시간 뒤 다시.
    assert.equal(geoRefreshEnabled(), false, "off in tests (SECURITY_GEO_REFRESH=0)");
    const calls: string[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string) => { calls.push(String(url)); return new Response("broken", { status: 200 }); }) as unknown as typeof fetch;
    try {
      delete process.env.SECURITY_GEO_REFRESH;
      assert.equal(geoRefreshEnabled(), true);
      const soon = Date.parse(geoStatus().sourceDate) + 86400_000;
      maybeRefreshGeo(soon);
      assert.equal(calls.length, 0, "a fresh list is not downloaded again");
      const later = Date.parse(geoStatus().sourceDate) + 30 * 86400_000;
      maybeRefreshGeo(later);
      await new Promise((r) => setTimeout(r, 20));
      assert.deepEqual(calls, ["https://ftp.apnic.net/stats/apnic/delegated-apnic-latest"]);
      maybeRefreshGeo(later + 3600_000);
      await new Promise((r) => setTimeout(r, 20));
      assert.equal(calls.length, 1, "no retry within 6 hours");
      maybeRefreshGeo(later + 7 * 3600_000);
      await new Promise((r) => setTimeout(r, 20));
      assert.equal(calls.length, 2);
    } finally {
      globalThis.fetch = realFetch;
      process.env.SECURITY_GEO_REFRESH = "0";
    }
    run("DELETE FROM settings WHERE key = 'security_geo_block'");
  });
});
