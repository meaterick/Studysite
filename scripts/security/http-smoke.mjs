// End-to-end checks against an isolated production server and database. No production requests or accounts.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-defense-http-"));
const edgeFile = path.join(dir, "edge.log");
fs.writeFileSync(edgeFile, "");
fs.writeFileSync(path.join(dir, "host-security.json"), JSON.stringify({ version: 1, checkedAt: new Date().toISOString(),
  os: { NAME: "Ubuntu", VERSION_ID: "24.04" }, kernel: "6.8-test", packages: { "openssh-server": "installed test-version" },
  listeners: [{ protocol: "tcp", port: 53, scope: "all", process: "named" }, { protocol: "tcp", port: 3001, scope: "loopback", process: "node" }],
  tcpChecked: true, udpChecked: true, sshChecked: true, ssh: { passwordauthentication: "no" }, runnerIsRoot: false, runnerPasswordlessSudoAll: true }));
const telemetryFile = path.join(dir, "telemetry.json");
fs.writeFileSync(telemetryFile, JSON.stringify({ version: 1, checkedAt: new Date().toISOString(), sshChecked: true, sshTruncated: false,
  sshEvents: Array.from({ length: 10 }, (_, i) => ({ id: i.toString(16).padStart(32, "0"), at: new Date(Date.now() - 60_000 + i).toISOString(), ip: "203.0.113.88", outcome: "failed", method: "password", root: false })),
  firewalls: [{ family: "ipv4", checked: true, policy: "ACCEPT", publicTcpPorts: [22, 80, 443, 3000], truncated: false,
    blockedIps: [{ ip: "89.176.0.185", position: 9, coverage: "unreachable", earlierAllowedPorts: [22, 80, 443] }] }] }));
const env = { ...process.env, SECURITY_HOST_TELEMETRY: telemetryFile, GOOGLE_CLIENT_ID: "offline-test-client", GOOGLE_CLIENT_SECRET: "offline-test-client-secret", NODE_ENV: "production", DATA_DIR: dir, TRUST_PROXY: "1", SESSION_SECRET: "http-smoke-test-secret-with-more-than-32-characters", PUBLIC_ORIGIN: "https://study.example", ADMIN_EMAILS: "owner@example.com", SECURITY_NGINX_LOG: edgeFile, SECURITY_IP_ENFORCEMENT: "1" };
const seeded = spawnSync(process.execPath, ["--conditions=react-server", "--import", "tsx", "-e", `
(async()=>{
 const {findOrCreateGoogleUser}=require('./src/lib/userStore.ts');const {encryptSession}=require('./src/lib/session.ts');
 const {createSession}=require('./src/lib/security/sessions.ts');
 const admin=await findOrCreateGoogleUser({email:'owner@example.com',subject:'smoke-owner',name:'Owner'});
 const member=await findOrCreateGoogleUser({email:'member@example.com',subject:'smoke-member',name:'Member'});
 const {startGoogleOAuthState}=require('./src/lib/googleOAuth.ts');
 const {claimOAuthNonce}=require('./src/lib/security/guard.ts');
 const {state:replay,nonce}=await startGoogleOAuthState('/account'); claimOAuthNonce(nonce);
 const adminSid=createSession(admin.id,{ip:'203.0.113.200',agent:'Chrome · macOS'});
 const memberSid=createSession(member.id,{ip:'203.0.113.201',agent:'Firefox · Windows'});
 console.log(JSON.stringify({replay,
   admin:await encryptSession({uid:admin.id,role:admin.role,sid:adminSid}),
   member:await encryptSession({uid:member.id,role:member.role,sid:memberSid}),
   legacy:await encryptSession({uid:member.id,role:member.role})}));
})();`], { env, encoding: "utf8" });
assert.equal(seeded.status, 0, seeded.stderr);
const cookies = JSON.parse(seeded.stdout.trim());
const socket = createServer();
await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const child = spawn(process.execPath, [".next/standalone/server.js"], { env: { ...env, HOSTNAME: "127.0.0.1", PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"] });
let output = "";
child.stdout.on("data", (d) => { output = (output + d).slice(-8000); });
child.stderr.on("data", (d) => { output = (output + d).slice(-8000); });
const base = `http://127.0.0.1:${port}`;
const ownerIp = "203.0.113.200";
const request = (pathname, { cookie, ip = ownerIp, ...init } = {}) => fetch(base + pathname, {
  redirect: "manual", ...init, headers: { "x-real-ip": ip, ...(cookie ? { cookie: `aegis_session=${cookie}` } : {}), ...init.headers },
});
const memberIp = "203.0.113.201";
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const visible = (html) => html.replace(/<!--[\s\S]*?-->/g, "");
/** 서버가 그린 보안 센터 폼(SecurityForm) 하나의 숨은 입력값($ACTION_ 메타데이터 포함). match로 어떤 폼인지 고른다. */
function actionForm(html, match) {
  for (const form of html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)) {
    const body = form[1];
    if (!match(body)) continue;
    const data = new FormData();
    for (const input of body.matchAll(/<input\b([^>]+)>/g)) {
      const a = Object.fromEntries([...input[1].matchAll(/([\w:$-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));
      if (a.type === "hidden" && a.name) data.append(a.name, a.value ?? "");
    }
    assert.ok([...data.keys()].some((k) => k.startsWith("$ACTION_")), "server-rendered action metadata");
    return data;
  }
  throw new Error("Security form not rendered");
}
const FORMS = {
  manual: { view: "rules", match: (b) => b.includes('name="reason"') },
  unblock: { view: "rules&mode=all", match: (b) => b.includes('name="operation" value="unblock"') },
  policy: { view: "automation", match: (b) => b.includes('name="operation" value="policy"') },
  incident: { view: "incidents&filter=all", match: (b) => b.includes('name="operation" value="incident"') },
};
/** 관리자 화면에서 폼을 받아 값만 바꿔 일반 폼 제출(자바스크립트 없이)로 보낸다. cookie를 바꾸면 다른 사용자의 재전송이 된다. */
async function manage(form, values, { cookie = cookies.admin, ip = ownerIp } = {}) {
  const url = `/operator/security?view=${FORMS[form].view}`;
  const html = await (await request(url, { cookie: cookies.admin })).text();
  const data = actionForm(html, FORMS[form].match);
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return request(url, { cookie, ip, method: "POST", headers: { origin: env.PUBLIC_ORIGIN, "x-forwarded-host": "study.example" }, body: data });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  let ready = false;
  for (let i = 0; i < 150; i++) {
    try { if ((await fetch(base + "/api/health")).ok) { ready = true; break; } } catch {}
    if (child.exitCode !== null) throw new Error("Server stopped before readiness");
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.equal(ready, true);
  // Equal 9-field catalog, landing, logged-in Hub with the pixel village, search, 2-column split lesson, and legacy 308 redirects.
  const landingRes = await request("/");
  assert.equal(landingRes.status, 200);
  const landingHtml = await landingRes.text();
  assert.ok(landingHtml.includes("meaterickedu"), "public landing renders meaterickedu brand");
  assert.ok(landingHtml.includes(">콩 마을<"), "public landing previews the forest village");
  assert.ok(landingHtml.includes("야생 숲 한가운데에서 콩이와 친구들이 나무를 베고 열매를 따 모은 재료로 마을을 짓는 모습"), "public landing shows a live village strip");
  assert.ok(landingHtml.includes("가지 · 시대 9단계"), "public landing names the build list and the nine eras");
  assert.ok(landingHtml.includes("숲에서 모으기") && landingHtml.includes("벤 나무는 다시 자라고"), "public landing explains gathering in the forest");
  assert.ok(landingHtml.includes('data-prop="wild-') && !landingHtml.includes('data-prop="bigtree"'), "the landing village stands in the forest without a big tree");
  assert.ok(landingHtml.includes("시대의 과제를 모두 지으면"), "public landing explains how eras open");
  for (const gone of ["PIXEL VILLAGE BUILDER", "PIXEL FOREST VILLAGE", "텅 빈 들판", "파이썬 학당"]) assert.ok(!landingHtml.includes(gone), `public landing no longer mentions ${gone}`);
  for (const sprite of [
    "/sprites/resources.png",
    "/sprites/town/villagers.png",
    "/sprites/town/rock.png",
    "/sprites/town/boulder.png",
    "/sprites/town/crystal.png",
    "/sprites/town/grass.png",
    "/sprites/town/wildflowers.png",
    "/sprites/town/scaffold.png",
    "/sprites/town/site-piles.png",
    "/sprites/town/sapling.png",
    "/sprites/town/bakery.png",
    "/sprites/town/launchpad.png",
    "/sprites/town/library.png",
    "/sprites/town/station.png",
    "/sprites/town/rails.png",
    "/sprites/town/train.png",
    "/sprites/town/rocket.png",
    "/sprites/town/flame.png",
    "/sprites/town/campfire.png",
    "/sprites/town/tent.png",
    "/sprites/town/tree-round.png",
    "/sprites/town/stump.png",
    "/sprites/town/berries.png",
    "/sprites/town/rubble.png",
    "/sprites/town/goods.png",
  ]) {
    assert.equal((await request(sprite)).status, 200, `village sprite serves cleanly: ${sprite}`);
  }
  // 콩알·간식·상점·낙하산 상자와 예전 자원 더미, 콩이의 큰 나무와 숲 동물은 마을에서 없어졌다
  for (const gone of [
    "/sprites/materials.png",
    "/sprites/coin.png",
    "/sprites/treats.png",
    "/sprites/town/crates.png",
    "/sprites/town/parachute.png",
    "/sprites/town/site-pile.png",
    "/sprites/town/bigtree.png",
    "/sprites/town/rabbit.png",
    "/sprites/town/bird.png",
    "/sprites/town/butterfly.png",
  ]) {
    assert.equal((await request(gone)).status, 404, `removed village sprite is gone: ${gone}`);
  }

  // 콩 마을은 홈과 떨어진 화면이다: 로그인해야 열리고, 홈에는 마을로 가는 상자만 있다
  const townOut = await request("/town");
  assert.ok(townOut.status === 307 && townOut.headers.get("location")?.includes("/login?from=%2Ftown"), "the village asks for a login");
  const townRes = await request("/town", { cookie: cookies.member });
  assert.equal(townRes.status, 200);
  const townHtml = await townRes.text();
  assert.ok(townHtml.includes("콩이네 마을"), "the village page shows the hero's village");
  assert.ok(townHtml.includes("야생 숲") && townHtml.includes("콩이 혼자 지내요"), "a new village starts in the wild forest with one hero");
  assert.ok(townHtml.includes('data-prop="wild-l-tree-0"'), "콩이 starts in a forest");
  assert.ok(!townHtml.includes('data-prop="bigtree"') && !townHtml.includes("town-critter"), "there is no big tree and no animals");
  assert.ok(townHtml.includes("모닥불을 피워 보려면 나무 6이 더 필요해요. 숲에서 나무를 베요!"), "the box tells a new learner what to gather first");
  assert.ok(townHtml.includes("기운 6, 나무 0"), "a new learner gets six starter 기운 and no materials yet");
  assert.ok(townHtml.includes(">짓기<"), "the box has a build button");
  assert.ok(townHtml.includes("다음 시대 · 원시 시대") && townHtml.includes("과제 0/1"), "the box names the next era and its quests");
  assert.ok(townHtml.includes('aria-label="원시 시대를 여는 과제"') && townHtml.includes('aria-label="모닥불, 나무 6, 나무 6 더 필요해요"'), "the first quest is the campfire");
  // 처음 온 학습자도 무엇을 하면 되는지 안다: 다음 할 일 한 문장, 첫 레슨으로 가는 버튼, 펼쳐진 "키우는 법"
  assert.ok(townHtml.includes("첫 문제 풀러 가기") && townHtml.includes('href="/learn/'), "the box links straight to the first lesson");
  assert.ok(townHtml.includes("키우는 법") && townHtml.includes("이렇게 키워요") && townHtml.includes("마을에서 해 볼 수 있어요"), "a new learner sees how to build and what to try");
  // 마을의 것들은 마우스를 올리면 이름표가 뜨고 누르면 반응한다
  assert.ok(townHtml.includes("눌러 보기") && townHtml.includes('class="town-tag"'), "the town's things can be hovered and tapped");
  for (const gone of ["빈 들판", "자원 6개", "공사 진행률", "개어치", "큰 나무"]) assert.ok(!townHtml.includes(gone), `the village page no longer mentions ${gone}`);
  for (const gone of ["콩알", "간식", "상점", "심부름꾼"]) assert.ok(!townHtml.includes(gone), `the village page no longer mentions ${gone}`);
  const homeRes = await request("/", { cookie: cookies.member });
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes("안녕하세요, ") && homeHtml.includes("학습 분야"), "logged-in home greets the learner and lists the fields");
  assert.ok(homeHtml.includes('href="/town"') && homeHtml.includes("콩이네 마을"), "logged-in home links to the village");
  assert.ok(!homeHtml.includes('data-prop="wild-l-tree-0"'), "the village itself is not drawn on the home page");
  assert.ok(homeHtml.includes("다른 분야 둘러보기"), "logged-in home keeps the regular field card layout");
  assert.ok(homeHtml.includes('data-kong-perch="home"') && homeHtml.includes("콩이 마을로 부르기"), "the hero can wander off from the info box");
  assert.ok(homeHtml.includes('data-kong-perch="field"'), "field cards are perches the hero can visit");

  const fieldsRes = await request("/fields");
  assert.equal(fieldsRes.status, 200);
  const fieldsHtml = await fieldsRes.text();
  assert.ok(fieldsHtml.includes("임베디드"), "public /fields lists embedded as 1st-class field");
  assert.ok(fieldsHtml.includes("전자기학"), "public /fields lists electromagnetism as 1st-class field");
  assert.ok(fieldsHtml.includes("운영체제"), "public /fields lists operating systems as 1st-class field");
  assert.ok(fieldsHtml.includes("웹 개발"), "public /fields lists web development as 1st-class field");
  assert.ok(fieldsHtml.includes("C 언어"), "public /fields lists the C language as 1st-class field");
  assert.ok(fieldsHtml.includes("논리회로"), "public /fields lists logic circuits as 1st-class field");
  assert.ok(fieldsHtml.includes("컴퓨터 구조론"), "public /fields lists computer architecture as 1st-class field");

  const searchRes = await request("/api/search?q=UART");
  assert.equal(searchRes.status, 200);
  const searchJson = await searchRes.json();
  assert.ok(Array.isArray(searchJson.results) && searchJson.results.some((r) => r.href.includes("/learn/embedded/")), "search API returns embedded lesson");
  const osSearch = await (await request(`/api/search?q=${encodeURIComponent("교착 상태")}`)).json();
  assert.ok(osSearch.results.some((r) => r.href.includes("/learn/os/")), "search API returns operating systems lesson");
  const webSearch = await (await request("/api/search?q=CORS")).json();
  assert.ok(webSearch.results.some((r) => r.href.includes("/learn/web/")), "search API returns web development lesson");
  const cSearch = await (await request("/api/search?q=malloc")).json();
  assert.ok(cSearch.results.some((r) => r.href.includes("/learn/c/")), "search API returns C language lesson");
  const logicSearch = await (await request(`/api/search?q=${encodeURIComponent("카르노 맵")}`)).json();
  assert.ok(logicSearch.results.some((r) => r.href.includes("/learn/logic-circuits/")), "search API returns logic circuit lesson");
  const architectureSearch = await (await request("/api/search?q=RISC-V")).json();
  assert.ok(architectureSearch.results.some((r) => r.href.includes("/learn/computer-architecture/")), "search API returns computer architecture lesson");

  // Unauthenticated access to private learning lessons and non-whitelisted images is blocked.
  assert.equal((await request("/learn/data/numpy/numpy-arrays")).status, 307);
  assert.equal((await request("/images/electromagnetism/charge-forces.png")).status, 401);
  assert.equal((await request("/images/electromagnetism/charge-forces.png", { cookie: cookies.member })).status, 200);

  // Legacy URLs return 308 permanent redirects to the new canonical routes.
  const legacyTrack = await request("/tracks/programming");
  assert.equal(legacyTrack.status, 308);
  assert.ok(legacyTrack.headers.get("location")?.endsWith("/fields/python"));
  const legacyLesson = await request("/modules/numpy/lessons/numpy-arrays");
  assert.equal(legacyLesson.status, 308);
  assert.ok(legacyLesson.headers.get("location")?.endsWith("/learn/data/numpy/numpy-arrays"));

  // Unified 2-column split lesson renders both reading and interactive workbench in one view without lock walls.
  const splitLessonPath = "/learn/data/numpy/numpy-arrays";
  const splitLesson = await request(splitLessonPath, { cookie: cookies.member });
  assert.equal(splitLesson.status, 200);
  const splitHtml = await splitLesson.text();
  assert.ok(splitHtml.includes('id="learn"'), "split lesson renders the reading");
  assert.ok(splitHtml.includes('id="check-heading"'), "split lesson renders the check questions");
  assert.ok(splitHtml.includes('id="practice-heading"'), "split lesson renders the coding exercises");
  assert.ok(splitHtml.includes('id="predict-heading"'), "split lesson renders the output predictions");
  assert.ok(splitHtml.includes("콩이네 마을: 기운 "), "split lesson mounts the live village widget");
  assert.equal(splitHtml.includes("공사 현황"), false, "the lesson widget no longer reports building progress");
  assert.ok(splitHtml.includes("실습 접기"), "split lesson includes collapsible workbench toggle");

  // Module project workspace renders cleanly at the new route without legacy upload controls.
  const projectRes = await request("/learn/python/python-objects-tools/project", { cookie: cookies.member });
  assert.equal(projectRes.status, 200);
  const projectHtml = await projectRes.text();
  assert.ok(projectHtml.includes('id="self-check"'), "projects have a self-check");
  assert.equal(projectHtml.includes('id="submit-files"'), false, "projects cannot upload submissions");

  for (const removed of ["/operator/guide", "/operator/submissions", "/api/submissions/old/files/old", "/chat", "/api/chat/stream"]) {
    assert.equal((await request(removed, { cookie: cookies.admin })).status, 404, `removed route: ${removed}`);
  }

  const initial = await request("/operator/security", { cookie: cookies.admin });
  assert.equal(initial.status, 200);
  const html = await initial.text();
  assert.equal(initial.headers.get("x-powered-by"), null, "the framework banner header is not sent");
  const csp = initial.headers.get("content-security-policy") || "";
  const scriptsPolicy = csp.split(";").find((p) => p.trim().startsWith("script-src")) || "";
  assert.equal(scriptsPolicy.includes("unsafe-inline"), false, "inline scripts require a nonce");
  const nonce = scriptsPolicy.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce);
  for (const script of html.matchAll(/<script\b([^>]*)>/g)) assert.ok(script[1].includes(`nonce="${nonce}"`), "framework and theme scripts carry the request nonce");
  const fresh = await request("/operator/security", { cookie: cookies.admin, headers: { "x-nonce": "attacker", "content-security-policy": "script-src 'unsafe-inline'" } });
  assert.notEqual(fresh.headers.get("content-security-policy"), csp, "unique nonce per request");
  assert.equal(fresh.headers.get("content-security-policy").includes("nonce-attacker"), false);
  assert.ok(html.includes("보안 센터") && html.includes("확인이 필요한 일"), "overview shows what needs a human");

  // 학습자 코드를 돌리는 워커는 고정된 버전의 실행기를 받는 주소 말고는 어디에도 연결하지 못한다.
  // 워커가 받는 버전과 정책이 여는 버전이 어긋나면 실습이 모두 멈추므로 함께 확인한다.
  for (const [file, version, sourceOf] of [
    ["/pyodide-worker.js", /PYODIDE_VERSION = "([^"]+)"/, (v) => `https://cdn.jsdelivr.net/pyodide/${v}/full/`],
    ["/c-worker.js", /CLANG_VERSION = "([^"]+)"/, (v) => `https://cdn.jsdelivr.net/npm/@yowasp/clang@${v}/gen/`],
  ]) {
    const worker = await request(file);
    assert.equal(worker.status, 200, `${file} is served without login`);
    const policy = Object.fromEntries((worker.headers.get("content-security-policy") ?? "").split(";").map((p) => p.trim().split(/ (.*)/)));
    const pinned = (await worker.text()).match(version)?.[1];
    assert.ok(pinned, `${file} pins the runtime version`);
    const source = sourceOf(pinned);
    assert.deepEqual([policy["default-src"], policy["connect-src"], policy["worker-src"]], ["'none'", source, "'none'"], `${file} reaches only its pinned runtime`);
    assert.ok(policy["script-src"]?.startsWith(`${source} `) && !policy["script-src"].includes("'self'"), `${file} loads scripts only from its pinned runtime`);
  }
  const lessonWithC = await (await request("/learn/embedded/embedded-architecture/c-language-basics", { cookie: cookies.member, ip: memberIp })).text();
  assert.ok(lessonWithC.includes("C 언어 첫걸음") && lessonWithC.includes("통과 조건"), "the first C lesson renders its labs with their pass conditions");

  // 웹 실습의 실행 환경은 로그인 없이 열리지만 어디에도 연결하지 못하고, 화면 프레임은 주소창에 직접 열어도 이 사이트의 출처를 갖지 못한다.
  const policyOf = (response) => Object.fromEntries((response.headers.get("content-security-policy") ?? "").split(";").map((p) => p.trim().split(/ (.*)/)));
  const jsWorker = await request("/js-worker.js");
  const workerPolicy = policyOf(jsWorker);
  assert.equal(jsWorker.status, 200, "/js-worker.js is served without login");
  assert.deepEqual([workerPolicy["default-src"], workerPolicy["connect-src"], workerPolicy["script-src"]], ["'none'", "'none'", "'unsafe-eval'"], "the JavaScript worker cannot reach any address");
  const sandbox = await request("/web-sandbox.html");
  const sandboxPolicy = policyOf(sandbox);
  assert.equal(sandbox.status, 200, "/web-sandbox.html is served without login");
  assert.equal(sandboxPolicy.sandbox, "allow-scripts allow-forms", "the page sandbox never gets this site's origin");
  assert.deepEqual([sandboxPolicy["default-src"], sandboxPolicy["connect-src"], sandboxPolicy["form-action"], sandboxPolicy["frame-ancestors"]], ["'none'", "'none'", "'none'", "'self'"], "the page sandbox cannot reach any address and opens only inside this site");
  assert.equal(sandbox.headers.get("x-frame-options"), "SAMEORIGIN");
  const webLesson = await (await request("/learn/web/dom-events/dom-select-update", { cookie: cookies.member, ip: memberIp })).text();
  assert.ok(webLesson.includes("통과 조건"), "a web lesson renders its labs with their pass conditions");
  const webProject = await (await request("/learn/web/web-security/project", { cookie: cookies.member, ip: memberIp })).text();
  assert.ok(webProject.includes("index.html") && webProject.includes("app.js"), "the web project shows its files by name");
  const cLesson = await (await request("/learn/c/c-pointers/c-address-pointer", { cookie: cookies.member, ip: memberIp })).text();
  assert.ok(cLesson.includes("통과 조건"), "a C lesson renders its labs with their pass conditions");
  const cProject = await (await request("/learn/c/c-programs/project", { cookie: cookies.member, ip: memberIp })).text();
  assert.ok(cProject.includes("ledger.h") && cProject.includes("storage.c"), "the C project shows its files by name");

  // 모든 화면(이전 주소 포함): 관리자만 열 수 있다.
  const views = ["overview", "incidents", "rules", "events", "events&source=nginx", "events&source=ssh", "posture", "automation", "blocked", "alerts", "host", "edge", "ssh"];
  for (const view of views) {
    const response = await request(`/operator/security?view=${view}`, { cookie: cookies.admin });
    assert.equal(response.status, 200, view);
    const body = visible(await response.text());
    if (view === "posture" || view === "host") { assert.ok(body.includes("서버 전체 권한으로 확대 가능")); assert.ok(body.includes("named")); assert.ok(body.includes("도달하지 못함")); }
    if (view === "events&source=ssh" || view === "ssh") assert.ok(body.includes("203.0.113.88"));
    if (view === "rules" || view === "blocked") { assert.ok(body.includes("현재 IP " + ownerIp)); assert.ok(body.includes("차단·허용 변경 이력")); assert.ok(body.includes("거절한 요청 · 24시간")); }
    if (view === "automation") assert.ok(body.includes('name="operation" value="policy"') && body.includes("균형(권장)"));
    assert.equal((await request(`/operator/security?view=${view}`, { cookie: cookies.member, ip: memberIp })).status, 307, `member cannot access ${view}`);
  }
  assert.equal((await request("/operator/security")).status, 307);

  // 운영자 수동 차단·허용, 본인 IP 보호, 학습자 재전송 거절.
  const target = "203.0.113.81";
  const values = { operation: "block", ip: target, minutes: "60", reason: "HTTP smoke manual ban" };
  const saved = await manage("manual", values);
  assert.equal(saved.status, 200);
  assert.ok((await saved.text()).includes("HTTP smoke manual ban"));
  assert.equal((await request("/", { ip: target })).status, 403);
  assert.equal((await request("/_next/static/fixture.js", { ip: target })).status, 403);
  assert.equal((await request("/operator/security", { ip: target, cookie: cookies.admin })).status, 200, "a verified admin is never locked out");
  const rulePage = visible(await (await request(`/operator/security?view=rules&q=${target}`, { cookie: cookies.admin })).text());
  assert.ok(rulePage.includes("차단 해제") && rulePage.includes("HTTP smoke manual ban") && rulePage.includes(`data-rule-ip="${target}"`));
  await manage("manual", { ...values, operation: "allow", reason: "HTTP smoke allow" });
  assert.equal((await request("/", { ip: target })).status, 200);
  await manage("manual", { ...values, ip: ownerIp });
  assert.equal((await request("/", { ip: ownerIp })).status, 200, "own IP cannot be blocked");
  await manage("manual", { ...values, ip: "203.0.113.82" }, { cookie: cookies.member, ip: memberIp });
  assert.equal((await request("/", { ip: "203.0.113.82" })).status, 200, "member action replay cannot block");
  await manage("unblock", { ip: target });
  assert.ok(!visible(await (await request(`/operator/security?view=rules&mode=all&q=${target}`, { cookie: cookies.admin })).text()).includes(`data-rule-ip="${target}"`));

  // 감시만 정책: 차단하지 않고 운영자 확인 목록에 올린다.
  const probes = ["/.env", "/.git/config", "/wp-login.php"];
  await manage("policy", { mode: "monitor" });
  for (let i = 0; i < 8; i++) assert.equal((await request(probes[i % 3], { ip: "203.0.113.83" })).status, 404);
  assert.equal((await request("/", { ip: "203.0.113.83" })).status, 200, "monitor-only policy");
  const review = visible(await (await request("/operator/security?view=incidents&filter=review&ip=203.0.113.83", { cookie: cookies.admin })).text());
  assert.ok(/data-incident-id="[a-f0-9]{24}"/.test(review) && review.includes("감시만"), "the operator is asked to decide");
  await manage("policy", { mode: "balanced" });

  // 균형 정책: 스캐너는 6번째 탐색에서 자동 차단되고, 사건은 '자동 차단됨'으로 남는다.
  const scanner = "203.0.113.84";
  for (let i = 0; i < 6; i++) assert.equal((await request(probes[i % 3], { ip: scanner })).status, 404);
  assert.equal((await request("/", { ip: scanner })).status, 403);
  const contained = visible(await (await request(`/operator/security?view=incidents&filter=contained&ip=${scanner}`, { cookie: cookies.admin })).text());
  const incidentId = contained.match(/data-incident-id="([a-f0-9]{24})"/)?.[1];
  assert.ok(incidentId && contained.includes("자동 차단 15분"), "automatic containment is recorded on the incident");
  // 학습자가 관리자 폼을 재전송해도 사건이 바뀌지 않는다.
  await manage("incident", { id: incidentId, decision: "dismiss", note: "member-forged-review" }, { cookie: cookies.member, ip: memberIp });
  assert.equal((await request("/", { ip: scanner })).status, 403);
  // 운영자의 '오탐 처리'는 사건을 닫고 자동 차단을 푼다.
  const dismissed = await manage("incident", { id: incidentId, decision: "dismiss", note: "HTTP smoke false positive" });
  assert.equal(dismissed.status, 200);
  assert.equal((await request("/", { ip: scanner })).status, 200);
  const closed = visible(await (await request(`/operator/security?view=incidents&filter=closed&ip=${scanner}`, { cookie: cookies.admin })).text());
  assert.ok(closed.includes("HTTP smoke false positive") && !closed.includes("member-forged-review"));
  const historyHtml = visible(await (await request(`/operator/security?view=rules&hip=${scanner}`, { cookie: cookies.admin })).text());
  assert.ok(historyHtml.includes("차단·허용 변경 이력") && historyHtml.includes("해제") && historyHtml.includes("설정"));
  const changesHtml = await (await request("/operator/security?view=events&group=changes", { cookie: cookies.admin })).text();
  assert.ok(changesHtml.includes("HTTP smoke manual ban"));
  const detectionsHtml = await (await request("/operator/security?view=events&group=detections", { cookie: cookies.admin })).text();
  assert.equal(detectionsHtml.includes("HTTP smoke manual ban"), false, "detection view excludes management changes");
  assert.ok(detectionsHtml.includes("위협 자동 차단"));
  const automationHtml = visible(await (await request("/operator/security?view=automation", { cookie: cookies.admin })).text());
  assert.ok(automationHtml.includes("자동 차단") && automationHtml.includes(scanner), "the automation log shows what the system did");
  assert.equal(automationHtml.includes("nginx 로그를 읽지 못합니다"), false, "collectors report before the first posture check, so a restart logs no false alarm");

  // 다른 사이트가 방문자의 브라우저로 보내게 한 탐색은 404로 거절하고 '유도 요청'으로 감시하되 그 방문자를 차단하지 않는다.
  for (let i = 0; i < 12; i++) assert.equal((await request(probes[i % 3], { ip: "203.0.113.87", headers: { "sec-fetch-site": "cross-site" } })).status, 404);
  assert.equal((await request("/", { ip: "203.0.113.87" })).status, 200, "a malicious page cannot get its visitors blocked");

  // nginx 로그: 반복 404는 사건(감시)으로 열리지만 그것만으로는 차단하지 않는다. 쿼리 문자열은 저장하지 않는다.
  fs.appendFileSync(edgeFile, Array.from({ length: 20 }, (_, i) => JSON.stringify({ at: new Date().toISOString(), ip: "203.0.113.85", method: "GET", path: `/unknown/${i}?code=not-stored`, status: 404, site: "" }) + "\n").join("")
    + Array.from({ length: 30 }, (_, i) => JSON.stringify({ at: new Date().toISOString(), ip: "203.0.113.86", method: "GET", path: `/x/${i}`, status: 404, site: "cross-site" }) + "\n").join(""));
  let detected = false;
  for (let i = 0; i < 20; i++) {
    const page = await (await request("/operator/security?view=incidents&filter=open&ip=203.0.113.85", { cookie: cookies.admin })).text();
    assert.equal(page.includes("not-stored"), false);
    if (/data-incident-id="[a-f0-9]{24}"/.test(page)) { detected = true; break; }
    await sleep(1000);
  }
  assert.equal(detected, true, "background nginx collector opens an incident");
  assert.equal((await request("/", { ip: "203.0.113.85" })).status, 200, "ordinary 404s never block on their own");
  assert.equal((await request("/", { ip: "203.0.113.86" })).status, 200, "browser-induced nginx lines never block on their own");
  assert.ok(visible(await (await request("/operator/security?view=incidents&filter=all&ip=203.0.113.87", { cookie: cookies.admin })).text()).includes("다른 사이트가 유도한 요청"), "induced requests are watched as their own family");
  // Sec-Fetch-Site를 꾸며도 점수는 꺼지지 않는다: 다른 출처의 페이지는 preflight 없이 PUT·DELETE를 보낼 수 없다.
  for (let i = 0; i < 12; i++) {
    await request(probes[i % 3], { ip: "203.0.113.88", headers: { "sec-fetch-site": "cross-site" } });
    await request(`/api/x${i}`, { ip: "203.0.113.88", method: i % 2 ? "PUT" : "DELETE", headers: { "sec-fetch-site": "cross-site" } });
  }
  assert.equal((await request("/", { ip: "203.0.113.88" })).status, 403, "a forged Sec-Fetch-Site header does not switch scoring off");

  for (const target of ["/%252eenv", "/.ssh/id_rsa", "/database.sqlite3"]) assert.equal((await request(target, { ip: "203.0.113.90" })).status, 404);
  assert.equal((await request("/", { ip: "203.0.113.90", method: "DELETE" })).status, 405);
  for (let i = 0; i < 30; i++) assert.equal((await request("/api/auth/google", { ip: "203.0.113.91" })).status, 307);
  const limitedAuth = await request("/api/auth/google", { ip: "203.0.113.91" });
  assert.equal(limitedAuth.status, 429); assert.ok(Number(limitedAuth.headers.get("retry-after")) > 0);
  const started = await request("/api/auth/google", { ip: "203.0.113.93" });
  const location = new URL(started.headers.get("location"));
  assert.equal(location.searchParams.get("code_challenge_method"), "S256", "PKCE");
  assert.match(location.searchParams.get("code_challenge") ?? "", /^[A-Za-z0-9_-]{43}$/);
  assert.ok(location.searchParams.get("nonce"), "OIDC nonce");
  const replayed = await request(`/api/auth/google/callback?state=${encodeURIComponent(cookies.replay)}&code=never-exchanged`, { ip: "203.0.113.92", headers: { cookie: `aegis_google_oauth_state=${cookies.replay}` } });
  assert.equal(replayed.status, 307);
  const replayLogs = await (await request("/operator/security?view=events&kind=oauth_replayed&ip=203.0.113.92", { cookie: cookies.admin })).text();
  assert.ok(replayLogs.includes("로그인 응답 재사용 거절")); assert.equal(replayLogs.includes("never-exchanged"), false);

  // 세션 등록부: 기기 목록, 이전 버전 쿠키의 자동 전환.
  const account = visible(await (await request("/account", { cookie: cookies.member, ip: memberIp })).text());
  assert.ok(account.includes("로그인된 기기") && account.includes("지금 이 기기") && account.includes("Firefox · Windows"));
  const upgraded = await request("/", { cookie: cookies.legacy, ip: memberIp, headers: { "sec-fetch-dest": "document" } });
  assert.equal(upgraded.status, 200);
  assert.match(upgraded.headers.get("set-cookie") ?? "", /aegis_session=ey/, "legacy cookies are moved to the session registry");
  console.log("Production HTTP smoke passed: overview/incidents/rules/events/posture/automation views and legacy links, admin-only access, manual block/allow/unblock with self and replay protection, monitor/balanced policy, automatic containment and false-positive release, browser-induced requests watched but not blocked alone under the balanced policy, forged Fetch Metadata still blocked, background nginx incident without block, encoded probe/method rejection, auth quota, PKCE/nonce, OAuth replay rejection, device sessions and legacy cookie upgrade.");
} catch (err) {
  console.error(output);
  throw err;
} finally {
  child.kill("SIGTERM");
  await new Promise((resolve) => child.exitCode !== null ? resolve() : child.once("exit", resolve));
}
