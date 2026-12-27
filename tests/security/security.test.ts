import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// 격리된 디스크와 DB에서만 실행한다(실제 사용자·배포 데이터를 건드리지 않는다).
test("security regression", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-security-"));
  process.env.DATA_DIR = dir;
  process.env.SESSION_SECRET = "a-secure-test-secret-with-over-32-characters";
  process.env.PUBLIC_ORIGIN = "https://study.example";
  Object.assign(process.env, { NODE_ENV: "production" });
  const { NextRequest } = await import("next/server");
  const { signingKey, configuredOrigin } = await import("../../src/lib/securityConfig");
  const { encryptSession, decryptSession } = await import("../../src/lib/session");
  const { SignJWT } = await import("jose");
  const { all, get, run, tx, SCHEMA_VERSION } = await import("../../src/lib/db");
  const { findOrCreateGoogleUser } = await import("../../src/lib/userStore");
  const { securityRequest } = await import("../../src/lib/security/context");
  const { logSecurityEvent, flushSecurityEvents, securityFilters, querySecurityEvents, pruneSecurityEvents } = await import("../../src/lib/security/events");
  const { isProbePath, logPath } = await import("../../src/lib/security/catalog");
  const { recentEdgeEvents } = await import("../../src/lib/security/edge");
  const { createSession, hashSessionId, revokeSessionBySid, listUserSessions } = await import("../../src/lib/security/sessions");
  const { proxy } = await import("../../src/proxy");
  const request = (url: string, cookie?: string, init: { method?: string; headers?: Record<string, string> } = {}) => new NextRequest(`https://study.example${url}`, {
    ...init, headers: { ...(cookie ? { cookie: `aegis_session=${cookie}` } : {}), ...init.headers },
  });
  const sessionCookie = (response: Response) => /aegis_session=([^;]*)/.exec(response.headers.get("set-cookie") ?? "")?.[1];

  await t.test("production rejects missing/default/short signing keys and unpinned origins", async () => {
    for (const secret of ["", "short", "aegis-dev-session-secret-change-me", "change-me-before-deploying-1234567890"]) {
      process.env.SESSION_SECRET = secret;
      assert.throws(signingKey);
    }
    process.env.SESSION_SECRET = "a-secure-test-secret-with-over-32-characters";
    for (const origin of ["", "https://user:pass@evil.example", "http://study.example", "https://study.example/path"]) {
      process.env.PUBLIC_ORIGIN = origin;
      assert.throws(configuredOrigin);
    }
    process.env.PUBLIC_ORIGIN = "https://study.example";
    const token = await encryptSession({ uid: "member", role: "member" });
    assert.equal((await decryptSession(token))?.uid, "member");
    assert.equal(await decryptSession(token + "tampered"), null);
    const invalid = await new SignJWT({ uid: "member", role: "root" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(signingKey());
    assert.equal(await decryptSession(invalid), null);
    // 형식이 틀린 세션 id는 이전 버전 쿠키처럼 받아 주지 않는다.
    assert.equal(await decryptSession(await encryptSession({ uid: "member", role: "member", sid: "short" })), null);
    assert.equal(await decryptSession(await encryptSession({ uid: "member", role: "member", sid: 7 as unknown as string })), null);
  });

  await t.test("fresh production database does not grant first visitor admin; allowlist does", async () => {
    process.env.ADMIN_EMAILS = "owner@example.com";
    const first = await findOrCreateGoogleUser({ email: "visitor@example.com", subject: "visitor", name: "Visitor" });
    assert.equal(first.role, "member");
    const owner = await findOrCreateGoogleUser({ email: "owner@example.com", subject: "owner", name: "Owner" });
    assert.equal(owner.role, "admin");
    assert.equal((await findOrCreateGoogleUser({ email: "changed@example.com", subject: "visitor", name: "Changed" })).id, first.id);
  });

  await t.test("only the explicitly trusted nginx IP header is used", () => {
    const req = request("/operator?token=secret", undefined, { headers: { "x-real-ip": "203.0.113.5", "x-forwarded-for": "1.2.3.4" } });
    delete process.env.TRUST_PROXY;
    assert.equal(securityRequest(req).ip, "");
    process.env.TRUST_PROXY = "1";
    assert.equal(securityRequest(req).ip, "203.0.113.5");
    assert.equal(securityRequest(request("/", undefined, { headers: { "x-real-ip": "fake" } })).ip, "");
    assert.equal(securityRequest(req).path, "/operator");
  });

  await t.test("probes and cross-site mutations are denied, including forged forwarding headers", async () => {
    for (const probe of ["/.env", "/.env.local", "/.git/config", "/wp-login.php", "/%2eenv"]) assert.equal(isProbePath(probe), true);
    assert.equal(isProbePath("/modules/neural-networks/lessons/backprop"), false);
    assert.equal((await proxy(request("/.env?token=secret"))).status, 404);
    assert.equal((await proxy(request("/logout", undefined, { method: "POST", headers: { origin: "https://evil.example", "x-forwarded-host": "evil.example" } }))).status, 403);
    assert.equal((await proxy(request("/operator/security"))).status, 307);
    const member = get<{ id: string }>("SELECT id FROM users WHERE google_subject = 'visitor'")!;
    const cookie = await encryptSession({ uid: member.id, role: "member" });
    assert.equal((await proxy(request("/operator/security", cookie))).status, 307);
    assert.equal(logPath("/x?code=secret#fragment"), "/x");
  });

  await t.test("P0 hardening: non-weekN image auth, CSRF fail-closed, JWT typ/aud isolation, session_version revocation, last-admin tx guard", async () => {
    const member = get<{ id: string }>("SELECT id FROM users WHERE google_subject = 'visitor'")!;
    const owner = get<{ id: string }>("SELECT id FROM users WHERE google_subject = 'owner'")!;
    const { createGoogleOAuthState, verifyGoogleOAuthState } = await import("../../src/lib/googleOAuth");
    const { bumpSessionVersion, deleteUser } = await import("../../src/lib/userStore");

    assert.equal((await proxy(request("/images/electromagnetism/charge-forces.png"))).status, 401);
    assert.equal((await proxy(request("/images/aegis-mark.svg"))).status, 200);
    // 탭과 휴대폰 홈 화면의 아이콘은 로그인하기 전에도 받을 수 있어야 한다.
    const { default: manifest } = await import("../../src/app/manifest");
    for (const path of ["/manifest.webmanifest", "/favicon.ico", "/icon.svg", "/apple-icon.png", ...manifest().icons!.map((icon) => icon.src)]) {
      assert.equal((await proxy(request(path))).status, 200, path);
    }
    const validMemberToken = await encryptSession({ uid: member.id, role: "member", sv: 1 });
    assert.equal((await proxy(request("/images/electromagnetism/charge-forces.png", validMemberToken))).status, 200);

    assert.equal((await proxy(request("/logout", undefined, { method: "POST" }))).status, 403);
    assert.equal((await proxy(request("/logout", undefined, { method: "POST", headers: { "sec-fetch-site": "same-origin" } }))).status, 200);

    const oauthState = await createGoogleOAuthState("/account");
    assert.equal(await decryptSession(oauthState), null);
    assert.equal(await verifyGoogleOAuthState(validMemberToken), null);

    const nextSv = bumpSessionVersion(member.id);
    assert.equal(nextSv, 2);
    assert.equal((await proxy(request("/images/electromagnetism/charge-forces.png", validMemberToken))).status, 401);
    const freshToken = await encryptSession({ uid: member.id, role: "member", sv: nextSv });
    assert.equal((await proxy(request("/images/electromagnetism/charge-forces.png", freshToken))).status, 200);

    await assert.rejects(() => deleteUser(owner.id), /LAST_ADMIN/);
  });

  await t.test("session registry: per-device revocation, idle expiry, cookie clearing and legacy upgrade", async () => {
    const member = get<{ id: string; session_version: number }>("SELECT id, session_version FROM users WHERE google_subject = 'visitor'")!;
    const image = "/images/electromagnetism/charge-forces.png";
    const sid = createSession(member.id, { ip: "203.0.113.60", agent: "Firefox · Linux" });
    assert.match(sid, /^[A-Za-z0-9_-]{32}$/);
    // DB에는 원래 sid가 아니라 해시만 있다.
    assert.equal(JSON.stringify(all("SELECT * FROM auth_sessions")).includes(sid), false);
    assert.ok(get("SELECT 1 FROM auth_sessions WHERE id = ?", hashSessionId(sid)));
    const token = await encryptSession({ uid: member.id, role: "member", sv: member.session_version, sid });
    assert.equal((await proxy(request(image, token))).status, 200);

    // 한 기기만 로그아웃: 그 쿠키는 거절되고 응답이 쿠키를 지운다(기록은 남기지 않는다).
    const other = createSession(member.id, { agent: "Chrome · Android" });
    const otherToken = await encryptSession({ uid: member.id, role: "member", sv: member.session_version, sid: other });
    assert.equal(revokeSessionBySid(other, "user"), true);
    const revoked = await proxy(request(image, otherToken));
    assert.equal(revoked.status, 401);
    assert.match(revoked.headers.get("set-cookie") ?? "", /aegis_session=;.*Max-Age=0/i);
    assert.equal((await proxy(request(image, token))).status, 200, "other devices stay signed in");
    assert.equal(listUserSessions(member.id).some((s) => s.id === hashSessionId(other)), false);

    // 학습자는 14일 동안 쓰지 않으면 자동 로그아웃된다.
    run("UPDATE auth_sessions SET last_seen_at = ? WHERE id = ?", new Date(Date.now() - 15 * 86400_000).toISOString(), hashSessionId(sid));
    assert.equal((await proxy(request(image, token))).status, 401);

    // 위조된 쿠키는 기록하고 지운다.
    flushSecurityEvents();
    const forged = await proxy(request("/", "eyJhbGciOiJIUzI1NiJ9.eyJ1aWQiOiJ4In0.forged-signature"));
    assert.match(forged.headers.get("set-cookie") ?? "", /aegis_session=;/);
    flushSecurityEvents();
    assert.ok(get("SELECT 1 FROM security_events WHERE kind = 'invalid_session'"));

    // 이전 버전 쿠키(sid 없음)는 첫 페이지 이동에서 등록된 세션으로 바뀐다. 이미지·RSC 요청에서는 바꾸지 않는다.
    const legacy = await encryptSession({ uid: member.id, role: "member", sv: member.session_version });
    const before = get<{ n: number }>("SELECT COUNT(*) AS n FROM auth_sessions WHERE user_id = ?", member.id)!.n;
    assert.equal(sessionCookie(await proxy(request(image, legacy))), undefined);
    assert.equal(sessionCookie(await proxy(request("/", legacy, { headers: { rsc: "1", "sec-fetch-dest": "empty" } }))), undefined);
    const upgraded = await proxy(request("/", legacy, { headers: { "sec-fetch-dest": "document" } }));
    const renewed = sessionCookie(upgraded);
    assert.ok(renewed, "legacy cookie is replaced");
    const payload = await decryptSession(renewed);
    assert.ok(payload?.sid);
    assert.equal(get<{ n: number }>("SELECT COUNT(*) AS n FROM auth_sessions WHERE user_id = ?", member.id)!.n, before + 1);
    assert.equal((await proxy(request(image, renewed))).status, 200);
  });

  await t.test("OAuth: PKCE verifier/challenge and ID token claims are bound to the one-time state", async () => {
    const { startGoogleOAuthState, verifyGoogleOAuthState, pkceVerifier, pkceChallenge, oidcNonce, idTokenMatches } = await import("../../src/lib/googleOAuth");
    const { state, nonce } = await startGoogleOAuthState("/account");
    assert.equal((await verifyGoogleOAuthState(state))?.nonce, nonce);
    const verifier = pkceVerifier(nonce);
    assert.match(verifier, /^[A-Za-z0-9_-]{43,128}$/, "RFC 7636 verifier");
    assert.equal(pkceChallenge(nonce), crypto.createHash("sha256").update(verifier).digest("base64url"));
    assert.notEqual(pkceVerifier(nonce), pkceVerifier(nonce + "x"));
    assert.notEqual(oidcNonce(nonce), verifier);

    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: "https://accounts.google.com", aud: "client-id", sub: "google-subject", nonce: oidcNonce(nonce), iat: now, exp: now + 600 };
    const unsigned = (c: Record<string, unknown>) => [{ alg: "RS256", typ: "JWT" }, c].map((p) => Buffer.from(JSON.stringify(p)).toString("base64url")).join(".") + ".sig";
    const expected = { clientId: "client-id", nonce: oidcNonce(nonce), subject: "google-subject" };
    assert.equal(idTokenMatches(unsigned(claims), expected), true);
    assert.equal(idTokenMatches(unsigned({ ...claims, iss: "accounts.google.com" }), expected), true);
    for (const bad of [
      { iss: "https://evil.example" }, { aud: "other-client" }, { aud: ["client-id", "other-client"] }, { exp: now - 600 },
      { nonce: oidcNonce(nonce + "x") }, { nonce: undefined }, { sub: "someone-else" }, { iat: now + 3600 },
    ]) assert.equal(idTokenMatches(unsigned({ ...claims, ...bad }), expected), false, JSON.stringify(bad));
    assert.equal(idTokenMatches(undefined, expected), false);
    assert.equal(idTokenMatches("not-a-jwt", expected), false);
  });

  await t.test("logs aggregate in memory, exclude query secrets and safely filter untrusted search values", () => {
    logSecurityEvent("probe", { ip: "203.0.113.8", path: "/.git/config?token=must-not-persist", status: 404 });
    logSecurityEvent("probe", { ip: "203.0.113.8", path: "/.git/config?other=value", status: 404 });
    const filters = securityFilters({ ip: "203.0.113.8", kind: "probe", hours: "24" });
    const result = querySecurityEvents(filters);
    assert.equal(result.total, 1);
    assert.equal(result.events[0].count, 2);
    assert.equal(result.events[0].path, "/.git/config");
    assert.equal(JSON.stringify(all("SELECT * FROM security_events")).includes("must-not-persist"), false);
    assert.equal(querySecurityEvents(securityFilters({ ip: "' OR 1=1--" })).total, querySecurityEvents(securityFilters({})).total);
    assert.equal(securityFilters({ ip: "' OR 1=1--" }).ip, "");
    assert.equal(securityFilters({ kind: "__proto__", page: "Infinity", hours: "NaN" }).kind, "");
    assert.equal(securityFilters({ kind: ["probe"], page: "-2" }).page, 1);
    assert.equal(securityFilters({ group: "changes" }).group, "changes");
    assert.equal(securityFilters({ group: "constructor" }).group, "");
  });

  await t.test("retention, migration and storage cap work with existing schema data", () => {
    const usersBefore = get<{ n: number }>("SELECT COUNT(*) AS n FROM users")?.n;
    assert.equal(get<{ n: number }>("SELECT COUNT(*) AS n FROM schema_migrations")?.n, SCHEMA_VERSION);
    for (const table of ["security_incidents", "security_audit", "auth_sessions"]) assert.ok(get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", table), table);
    tx(() => {
      const old = new Date(Date.now() - 31 * 86400_000).toISOString();
      run("INSERT INTO security_events (bucket, first_at, last_at, kind, severity) VALUES (?, ?, ?, 'probe', 'high')", old, old, old);
    });
    pruneSecurityEvents();
    assert.equal(get("SELECT id FROM security_events WHERE last_at < ?", new Date(Date.now() - 30 * 86400_000).toISOString()), undefined);
    tx(() => {
      run(`WITH RECURSIVE nums(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM nums WHERE x<10005)
        INSERT INTO security_events (bucket, first_at, last_at, kind, severity, path)
        SELECT 'cap', ?, ?, 'probe', 'high', '/cap/' || x FROM nums`, new Date().toISOString(), new Date().toISOString());
    });
    pruneSecurityEvents();
    assert.equal(get<{ n: number }>("SELECT COUNT(*) AS n FROM security_events")?.n, 10000);
    assert.equal(get("SELECT id FROM security_events WHERE bucket = 'cap' AND path = '/cap/1'"), undefined);
    assert.ok(get("SELECT id FROM security_events WHERE path = '/cap/10005'"));
    assert.equal(get<{ n: number }>("SELECT COUNT(*) AS n FROM users")?.n, usersBefore);
  });

  await t.test("edge reader tolerates missing, malformed, large and rotated log files", () => {
    delete process.env.SECURITY_NGINX_LOG;
    assert.equal(recentEdgeEvents().state, "disabled");
    const file = path.join(dir, "edge.log");
    process.env.SECURITY_NGINX_LOG = file;
    assert.equal(recentEdgeEvents().state, "unavailable");
    const entry = JSON.stringify({ at: new Date().toISOString(), ip: "203.0.113.7", method: "GET", path: "/.env?token=redacted", status: 429 });
    fs.writeFileSync(file, "malformed\n" + entry + "\n{partial");
    assert.equal(recentEdgeEvents().events.length, 1);
    assert.equal(recentEdgeEvents().events[0].path, "/.env");
    fs.writeFileSync(file, (entry + "\n").repeat(5000));
    assert.equal(recentEdgeEvents().events.length, 100);
    assert.equal(recentEdgeEvents().truncated, true);
    fs.truncateSync(file, 0);
    assert.equal(recentEdgeEvents().events.length, 0);
    delete process.env.SECURITY_NGINX_LOG;
  });

  await t.test("operator error log redacts tokens, credentials, emails and query strings", async () => {
    const { redactErrorText } = await import("../../src/lib/serverErrors");
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJ1aWQiOiJ1c2VyLTEyMyJ9.c2lnbmF0dXJlLXZhbHVl";
    const text = redactErrorText(`fetch failed ${jwt} Authorization: Bearer abcdefghijklmnop password=hunter2hunter user@example.com https://api.example/x?code=secret-code ${"k".repeat(48)}`);
    for (const secret of [jwt, "abcdefghijklmnop", "hunter2hunter", "user@example.com", "secret-code", "k".repeat(48)]) assert.equal(text.includes(secret), false, secret);
    assert.match(text, /https:\/\/api\.example\/x\?\[쿼리 가림\]/);
  });

  await t.test("lesson markdown never turns protocol-relative or backslash paths into links", async () => {
    const { renderInline } = await import("../../src/content/markdown");
    const links = (text: string) => renderInline(text).filter((t): t is { link: string; href: string } => typeof t === "object" && "href" in t);
    assert.deepEqual(links("[레슨](/learn/python/basics)").map((l) => l.href), ["/learn/python/basics"]);
    assert.deepEqual(links("[문서](https://docs.python.org/3/)").map((l) => l.href), ["https://docs.python.org/3/"]);
    for (const evil of ["[x](//evil.example/a)", "[x](/\\evil.example)", "[x](javascript:alert(1))", "[x](data:text/html,hi)"]) assert.equal(links(evil).length, 0, evil);
  });
});
