import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import zlib from "node:zlib";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "meatericked-companion-"));
process.env.DATA_DIR = tempDir;

after(async () => {
  const { closeDb } = await import("../../src/lib/db");
  closeDb();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

const pub = (url: string) => path.join(process.cwd(), "public", url);

/** PNG 머리(IHDR)에서 가로·세로 픽셀 수를 읽는다. */
function pngSize(file: string): { width: number; height: number } {
  const buf = fs.readFileSync(file);
  assert.equal(buf.subarray(1, 4).toString("latin1"), "PNG", `${file} is a PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** 8비트 RGBA PNG(비월 없음)를 풀어 화소의 알파 값을 읽는 함수를 돌려준다. */
function pngAlpha(file: string): (x: number, y: number) => number {
  const buf = fs.readFileSync(file);
  const { width, height } = pngSize(file);
  assert.equal(buf[24], 8, `${file} is 8-bit`);
  assert.equal(buf[25], 6, `${file} is RGBA`);
  const parts: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const len = buf.readUInt32BE(at);
    if (buf.subarray(at + 4, at + 8).toString("latin1") === "IDAT") parts.push(buf.subarray(at + 8, at + 8 + len));
    at += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts));
  const stride = width * 4;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const v = raw[y * (stride + 1) + 1 + i];
      const a = i >= 4 ? px[y * stride + i - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + i] : 0;
      const c = i >= 4 && y > 0 ? px[(y - 1) * stride + i - 4] : 0;
      const p = a + b - c;
      const paeth = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
      const pred = [0, a, b, (a + b) >> 1, paeth][filter];
      assert.notEqual(pred, undefined, `${file} uses a known row filter`);
      px[y * stride + i] = (v + pred) & 255;
    }
  }
  return (x, y) => px[y * stride + x * 4 + 3];
}

/** 그림 시트에서 한 칸(왼쪽 위 x, y, 너비, 높이)에 불투명한 화소가 몇 개인지 센다. */
function opaqueIn(alpha: (x: number, y: number) => number, x0: number, y0: number, w: number, h: number): number {
  let n = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (alpha(x, y) > 0) n++;
  return n;
}

/** 한국 시간(KST) 그 날 그 시각의 밀리초 */
const kst = (y: number, mo: number, d: number, h = 12, m = 0) => Date.UTC(y, mo - 1, d, h - 9, m);

test("the build schedule: the first right answer lights the campfire, projects never get closer together, the curriculum finishes the village", async () => {
  const town = await import("../../src/lib/companion/town");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const { FIELDS } = await import("../../src/content/catalog");
  const order = town.BUILD_ORDER;

  assert.equal(new Set(order.map((p) => p.key)).size, order.length, "project keys are unique");
  assert.equal(order[0].key, "campfire", "the wild has nothing built: the campfire comes first");
  assert.equal(order[0].at, REWARD_XP.check_pass, "the first right answer lights the campfire");
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i].at > order[i - 1].at, `${order[i].key} completes after ${order[i - 1].key}`);
    const gap = order[i].at - order[i - 1].at;
    const before = order[i - 1].at - (order[i - 2]?.at ?? 0);
    assert.ok(gap >= before, `${order[i].key} takes at least as long as ${order[i - 1].key} (few problems at first, longer later)`);
  }
  assert.deepEqual(
    order.filter((p) => p.tier).map((p) => p.tier),
    [2, 3, 4, 5, 6, 7],
    "each bigger village tier arrives with exactly one project, in order"
  );
  assert.deepEqual(town.TOWN_TIERS.map((t) => t.tier), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(town.TOWN_TIERS[0].name, "야생 숲");

  // 커리큘럼을 다 마치면 마지막 집까지 다 지을 수 있다.
  const curriculum = FIELDS.reduce(
    (n, f) =>
      n +
      f.checksTotal * REWARD_XP.check_pass +
      f.predictsTotal * REWARD_XP.predict_pass +
      f.exercisesTotal * REWARD_XP.lab_pass +
      f.modules.filter((m) => m.assignment && m.assignment.autoTests.length > 0).length * REWARD_XP.project_pass +
      f.modules.length * REWARD_XP.module_milestone +
      REWARD_XP.field_milestone,
    0
  );
  assert.ok(order[order.length - 1].at <= curriculum, `the last house (${order[order.length - 1].at} XP) fits in the curriculum (${curriculum} XP)`);

  const start = town.townProgress(0);
  assert.equal(start.built, 0);
  assert.equal(start.current?.key, "campfire");
  assert.equal(start.pct, 0);
  assert.equal(start.xpLeft, 10);
  assert.equal(start.tier.name, "야생 숲");
  assert.equal(start.nextTier?.name, "모닥불 야영지");
  assert.equal(town.townProgress(9).pct, 90);
  const camp = town.townProgress(10);
  assert.equal(camp.built, 1);
  assert.equal(camp.tier.name, "모닥불 야영지");
  assert.equal(camp.current?.key, "tent");
  assert.equal(camp.startXp, 10);
  assert.equal(camp.xpLeft, 20);
  assert.equal(town.townProgress(20).pct, 50);
  for (const p of order) {
    const almost = town.townProgress(p.at - 1);
    assert.equal(almost.current, p, `${p.key} is still going up one XP before`);
    assert.ok(almost.pct < 100, `${p.key} never shows 100% before it is done`);
  }
  assert.equal(town.townProgress(110).tier.name, "새싹 마을");
  const done = town.townProgress(1e9);
  assert.equal(done.current, null);
  assert.equal(done.built, order.length);
  assert.equal(done.pct, 100);
  assert.equal(done.xpLeft, 0);
  assert.equal(done.tier.tier, 7);
  assert.equal(done.nextTier, null);
  for (const bad of [-50, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(town.townProgress(bad).xp, 0, String(bad));

  // 모닥불은 "짓지" 않고 "피운다"
  assert.equal(town.buildLabel(start), "문제를 맞히면 모닥불을 피워요");
  assert.equal(town.buildLabel(start, true), "모닥불 피우는 중", "while 콩이 is out gathering, the campfire is already on its way");
  assert.equal(town.buildLabel(town.townProgress(5)), "모닥불 피우는 중");
  assert.equal(town.buildLabel(town.townProgress(20)), "천막 짓는 중");
  assert.equal(town.buildLabel(done), "마을을 다 지었어요!");
  assert.equal(town.completeNews("모닥불"), "화르르! 모닥불이 타올랐어요");
  assert.equal(town.completeNews("천막"), "뚝딱! 천막 완공");

  const fire = town.townChange(0, 10);
  assert.deepEqual(fire.completed, ["모닥불"]);
  assert.equal(fire.tierUp?.name, "모닥불 야영지");
  assert.equal(fire.gainedXp, 10);
  assert.equal(fire.friends, 0, "nobody moves in until there is a tent");
  const tent = town.townChange(25, 35);
  assert.deepEqual(tent.completed, ["천막"]);
  assert.equal(tent.friends, 1, "the tent brings the first friend");
  assert.equal(tent.tierUp, null);
  const burst = town.townChange(0, 400);
  assert.deepEqual(burst.completed, ["모닥불", "천막", "통나무 의자", "장작더미", "초가 오두막", "우물", "콩밭", "초가 오두막", "마을 게시판", "분홍 지붕 집"]);
  assert.equal(burst.tierUp?.name, "오순도순 마을", "only the newest tier is announced");
  assert.equal(burst.friends, 5);
  const none = town.townChange(500, 400);
  assert.equal(none.gainedXp, 0, "the village never shrinks");
  assert.deepEqual(none.completed, []);
  assert.equal(none.tierUp, null);
  assert.equal(none.friends, 0);

  assert.equal(town.fieldBuilt(town.FIELD_BUILDING_XP - 1), false);
  assert.equal(town.fieldBuilt(town.FIELD_BUILDING_XP), true);
  assert.equal(town.fieldBuilt(undefined), false);
});

test("Korean particles, 콩이's name, greetings and gathering news read naturally", async () => {
  const rules = await import("../../src/lib/companion/rules");
  const { josa } = rules;

  assert.equal(josa("콩이네 마을", "은/는"), "콩이네 마을은");
  assert.equal(josa("새싹 마을", "(으)로"), "새싹 마을로");
  assert.equal(josa("배움 읍내", "(으)로"), "배움 읍내로");
  assert.equal(josa("별빛 성채 도시", "(으)로"), "별빛 성채 도시로");
  assert.equal(josa("콩빵집", "이/가"), "콩빵집이");
  assert.equal(josa("초가 오두막", "을/를"), "초가 오두막을");
  assert.equal(josa("이층집", "와/과"), "이층집과");
  assert.equal(josa("콩이", "와/과"), "콩이와");
  assert.equal(josa("나뭇가지", "을/를"), "나뭇가지를");
  assert.equal(josa("완두", "이에요/예요"), "완두예요");
  assert.equal(josa("팥돌", "이에요/예요"), "팥돌이에요");
  assert.equal(josa("Bean", "은/는"), "Bean은");
  assert.equal(josa("Kong3", "을/를"), "Kong3을");
  assert.equal(josa("Kong2", "을/를"), "Kong2를");
  assert.equal(josa("초코칩♥", "은/는"), "초코칩♥은", "trailing symbols are not read aloud");
  assert.equal(josa("콩이★", "이/가"), "콩이★가");

  // 주인공 이름: 정리해서 10자로 자르고, 예전 마을 이름("초코 마을")은 끝의 "마을"을 뗀다.
  const { sanitizeHeroName, villageNameOf, villageView, HERO_NAME_MAX, DEFAULT_HERO_NAME } = rules;
  assert.equal(DEFAULT_HERO_NAME, "콩이");
  assert.equal(sanitizeHeroName("  콩   이  "), "콩 이");
  assert.equal(sanitizeHeroName("<b>콩이</b>"), "b콩이b");
  assert.equal(sanitizeHeroName("콩\u200b이\u202e"), "콩이");
  assert.equal(sanitizeHeroName("뭉치♥"), "뭉치♥");
  assert.equal(Array.from(sanitizeHeroName("가".repeat(40))).length, HERO_NAME_MAX);
  assert.equal(sanitizeHeroName(42), "");
  assert.equal(sanitizeHeroName(undefined), "");
  assert.equal(sanitizeHeroName("초코 마을"), "초코");
  assert.equal(sanitizeHeroName("별빛마을"), "별빛");
  assert.equal(sanitizeHeroName("마을"), "마을", "a name that is only 마을 stays as it is");
  assert.equal(villageNameOf("콩이"), "콩이네 마을");
  assert.deepEqual(villageView("뽀삐", 123.7), { heroName: "뽀삐", customName: "뽀삐", name: "뽀삐네 마을", xp: 123 });
  assert.deepEqual(villageView("<>", 5), { heroName: "콩이", customName: "", name: "콩이네 마을", xp: 5 });
  assert.equal(villageView("초코 마을", 0).name, "초코네 마을");
  assert.equal(villageView("", Number.NaN).xp, 0);
  assert.equal(villageView("", -5).xp, 0);

  const { heroGreeting, pokeLine, wakeLine, POKE_COMBO } = rules;
  assert.match(heroGreeting({ tier: 3, xp: 500, sleepy: true }), /쿨쿨/);
  const hello = heroGreeting({ tier: 1, xp: 0 });
  assert.match(hello, /저는 콩이예요/);
  assert.match(hello, /나뭇가지를 주워 모닥불을 피울게요/);
  assert.match(heroGreeting({ tier: 1, xp: 0, heroName: "팥돌" }), /저는 팥돌이에요/);
  const a = heroGreeting({ tier: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" });
  assert.equal(a, heroGreeting({ tier: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" }), "same day, same line");
  const lines = new Set(Array.from({ length: 8 }, (_, seed) => heroGreeting({ tier: 4, xp: 2000, seed, topFieldTitle: "Python" })));
  assert.ok(lines.size >= 3, "lines rotate day by day");
  assert.ok([...lines].some((l) => l.includes("Python")), "mentions the favourite field");
  for (let tier = 1; tier <= 7; tier++) assert.ok(heroGreeting({ tier, xp: 100, seed: tier }).length > 0, `tier ${tier}`);
  assert.ok(heroGreeting({ tier: 99, xp: 100, seed: 3 }).length > 0, "an unknown tier still says hello");
  assert.match(pokeLine(POKE_COMBO, 0.3), /춤/);
  assert.ok(pokeLine(1, 0.999).length > 0);
  assert.ok(pokeLine(1, 7).length > 0, "rolls out of range stay in the list");
  assert.match(wakeLine("픽셀"), /픽셀님/);
  assert.ok(!wakeLine().includes("undefined"));

  // 보상마다 숲에서 모아 오는 자원이 하나씩 있다.
  const { REWARD_KINDS, REWARD_RESOURCE, RESOURCE_SPRITE, gatherToast, isRewardKind } = rules;
  assert.equal(REWARD_KINDS.length, 6);
  assert.deepEqual(
    REWARD_KINDS.map((k) => REWARD_RESOURCE[k].icon),
    Array.from({ length: RESOURCE_SPRITE.count }, (_, i) => i),
    "resource icons follow the reward order"
  );
  for (const k of REWARD_KINDS) {
    const r = REWARD_RESOURCE[k];
    assert.match(r.errand, /러$/, `${r.name}: "…하러" reads as going out for it`);
    assert.match(r.got, /요$/, `${r.name}: the gathering news is polite`);
  }
  assert.equal(isRewardKind("lab_pass"), true);
  assert.equal(isRewardKind("__proto__"), false);
  assert.equal(gatherToast(["check_pass"], 10, "콩이"), "콩이가 나뭇가지를 주웠어요! +10 XP");
  assert.equal(gatherToast(["lab_pass"], 35, "팥돌"), "팥돌이 통나무를 해 왔어요! +35 XP");
  assert.equal(gatherToast(["check_pass", "module_milestone"], 90, "콩이"), "콩이가 나뭇가지 · 열매 바구니를 모았어요! +90 XP");
  assert.equal(gatherToast(["check_pass", "check_pass"], 20), "나뭇가지를 주웠어요! +20 XP");
  assert.equal(gatherToast([], -3), "자원을 모았어요! +0 XP");

  // 자원 아이콘 띠: 칸마다 그림이 있다.
  const file = pub(RESOURCE_SPRITE.url);
  assert.deepEqual(pngSize(file), { width: RESOURCE_SPRITE.size * RESOURCE_SPRITE.count, height: RESOURCE_SPRITE.size });
  const alpha = pngAlpha(file);
  for (let i = 0; i < RESOURCE_SPRITE.count; i++) {
    assert.ok(opaqueIn(alpha, i * RESOURCE_SPRITE.size, 0, RESOURCE_SPRITE.size, RESOURCE_SPRITE.size) > 80, `resource icon ${i} is drawn`);
  }
});

test("the town-seen cookie only trusts its own village key", async () => {
  const { TOWN_SEEN_COOKIE, parseTownSeen, townSeenCookie } = await import("../../src/lib/companion/townCookie");
  const key = "0123456789abcdef";
  const cookie = townSeenCookie(key, 1765843200123.9);
  assert.equal(cookie, `${TOWN_SEEN_COOKIE}=${key}.1765843200123; path=/; max-age=31536000; samesite=lax`);
  const value = cookie.split(";")[0].split("=")[1];
  assert.equal(parseTownSeen(value, key), 1765843200123);
  assert.equal(parseTownSeen(value, "fedcba9876543210"), null, "another learner's cookie on the same browser is ignored");
  assert.equal(parseTownSeen(undefined, key), null);
  assert.equal(parseTownSeen("", key), null);
  assert.equal(parseTownSeen(`${key}.12.5`, key), null);
  assert.equal(parseTownSeen(`${key}.-5`, key), null);
  assert.equal(parseTownSeen(`${key}.9999999999999999999`, key), null);
  assert.equal(parseTownSeen(`${key}.1;evil=1`, key), null);
  assert.equal(townSeenCookie(key, -10).split(";")[0], `${TOWN_SEEN_COOKIE}=${key}.0`);
});

test("rewards are idempotent, light the campfire, grow the village, keep 콩이's name, naps, legacy rows and deletion", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { all, get, run } = await import("../../src/lib/db");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const {
    getCompanionSnapshot,
    grantCompanionReward,
    awardCompanionReward,
    renameHero,
    touchFieldActivity,
    setFieldPinned,
    getUserFields,
    SLEEP_AFTER_MS,
  } = await import("../../src/lib/companion/engine");

  // Seed an admin first so pixel-learner is a normal member that can be deleted without tripping LAST_ADMIN.
  await findOrCreateGoogleUser({ email: "admin-seed@example.com", subject: "sub-admin-seed", name: "관리자" });
  const user = await findOrCreateGoogleUser({ email: "pixel-learner@example.com", subject: "sub-pixel-1", name: "픽셀학습자" });

  // 처음엔 야생 숲에 콩이 혼자다.
  const initial = getCompanionSnapshot(user.id, 1_765_843_200_000);
  assert.equal(initial.xp, 0);
  assert.equal(initial.tier, 1);
  assert.deepEqual(initial.village, { heroName: "콩이", customName: "", name: "콩이네 마을", xp: 0 });
  assert.equal(initial.recentRewards.length, 0);
  assert.equal(initial.sleepy, false, "a brand-new learner is not asleep");
  assert.equal(initial.now, 1_765_843_200_000, "the snapshot carries the time the village is drawn at");

  // 첫 정답(나뭇가지 10 XP)에 모닥불이 타오르고 야생 숲이 모닥불 야영지가 된다.
  const fire = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: "electric-charge:c1",
    fieldSlug: "electromagnetism",
    moduleSlug: "no-such-module",
  });
  assert.deepEqual(
    Object.keys(fire).sort(),
    ["awarded", "completed", "fieldBuildings", "gainedXp", "previousXp", "snacks", "tierUp", "totalXp"],
    "the lesson widget (and the previous app version during a deploy) reads these fields"
  );
  assert.equal(fire.awarded, true);
  assert.equal(fire.previousXp, 0);
  assert.equal(fire.totalXp, 10);
  assert.equal(fire.gainedXp, 10);
  assert.deepEqual(fire.snacks, [{ kind: "check_pass", xp: 10 }]);
  assert.deepEqual(fire.completed, ["모닥불"]);
  assert.equal(fire.tierUp, "모닥불 야영지");
  assert.deepEqual(fire.fieldBuildings, [], "10 XP only starts the windmill");

  const again = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: "electric-charge:c1",
    fieldSlug: "electromagnetism",
    moduleSlug: "no-such-module",
  });
  assert.equal(again.awarded, false);
  assert.equal(again.gainedXp, 0);
  assert.deepEqual(again.completed, []);
  assert.equal(again.tierUp, null);
  assert.deepEqual(again.snacks, []);

  const r1 = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(r1.awarded, true);
  assert.equal(r1.xpDelta, REWARD_XP.lab_pass);
  assert.equal(r1.previousXp, 10);
  assert.equal(r1.totalXp, 45);
  assert.deepEqual(r1.fieldXp, { before: 0, after: 35 });
  assert.equal("coins" in r1, false, "coins are gone");

  const dup = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(dup.awarded, false);
  assert.equal(dup.xpDelta, 0);
  assert.equal(dup.totalXp, 45);

  // 분야 건물: 그 분야 XP가 60을 넘는 순간 완공을 알려 준다(35 + 35 = 70). 통나무 의자·장작더미도 함께 완공된다.
  const workshop = awardCompanionReward(user.id, {
    sourceKind: "lab_pass",
    sourceId: "binary-fixed-width-bits/ex2",
    fieldSlug: "embedded",
    moduleSlug: "no-such-module",
  });
  assert.deepEqual(workshop.fieldBuildings, ["톱니 공방"]);
  assert.equal(workshop.totalXp, 80);
  assert.deepEqual(workshop.completed, ["통나무 의자", "장작더미"]);
  assert.equal(workshop.tierUp, null, "the hut (110 XP) is still going up");

  const snap = getCompanionSnapshot(user.id);
  assert.equal(snap.xp, 80);
  assert.equal(snap.tier, 2);
  assert.equal(snap.village.xp, 80);
  assert.equal(snap.fieldAffinity.embedded, 70);
  assert.equal(snap.fieldAffinity.electromagnetism, 10);
  assert.ok(Math.abs(snap.now - Date.now()) < 60_000);
  assert.equal(snap.recentRewards.length, 3);
  assert.deepEqual(snap.recentRewards.map((r) => r.sourceKind).sort(), ["check_pass", "lab_pass", "lab_pass"]);
  const times = snap.recentRewards.map((r) => Date.parse(r.createdAt));
  assert.ok(times.every(Number.isFinite), "resources carry the time they were earned");
  assert.deepEqual([...times].sort((x, y) => y - x), times, "newest resource first");
  // 같은 밀리초에 쌓였으면 큰 보상이 더 나중 것: 열매 바구니는 그 문제의 자원보다 늦게 모은다.
  const stamps = all<{ source_id: string; created_at: string }>("SELECT source_id, created_at FROM reward_events WHERE user_id = ?", user.id);
  run("UPDATE reward_events SET created_at = ? WHERE user_id = ?", "2026-05-01T00:00:00.000Z", user.id);
  assert.deepEqual(
    getCompanionSnapshot(user.id).recentRewards.map((r) => `${r.sourceKind}:${r.sourceId}`),
    ["lab_pass:binary-fixed-width-bits/ex2", "lab_pass:binary-fixed-width-bits/ex1", "check_pass:electric-charge:c1"],
    "ties are broken by size, then by id"
  );
  for (const st of stamps) run("UPDATE reward_events SET created_at = ? WHERE user_id = ? AND source_id = ?", st.created_at, user.id, st.source_id);
  assert.ok(snap.lastActiveAt, "last activity is recorded");
  assert.equal(get<{ stage: number }>("SELECT stage FROM character_state WHERE user_id = ?", user.id)?.stage, 2, "the stage column keeps the village tier");
  assert.ok(
    all<{ coins: number | null }>("SELECT coins FROM reward_events WHERE user_id = ?", user.id).every((r) => r.coins === null),
    "new rewards leave the old coin column empty"
  );

  // 오래 쉬면 콩이가 큰 나무 그늘에서 낮잠을 잔다(지은 건물은 그대로).
  const later = getCompanionSnapshot(user.id, Date.now() + SLEEP_AFTER_MS + 60_000);
  assert.equal(later.sleepy, true);
  assert.equal(later.xp, 80);
  assert.equal(getCompanionSnapshot(user.id).sleepy, false);

  // 콩이 이름 짓기: 마을 이름은 "이름네 마을"이 되고, 비우면 "콩이"로 돌아간다.
  assert.equal(renameHero(user.id, "  뭉치♥  "), "뭉치♥");
  assert.deepEqual(getCompanionSnapshot(user.id).village, { heroName: "뭉치♥", customName: "뭉치♥", name: "뭉치♥네 마을", xp: 80 });
  assert.equal(getCompanionSnapshot(user.id).xp, 80, "renaming keeps the buildings");
  assert.equal(renameHero(user.id, "초코 마을"), "초코");
  assert.equal(renameHero(user.id, 42), "콩이");
  assert.equal(renameHero(user.id, "   "), "콩이");
  assert.equal(getCompanionSnapshot(user.id).village.customName, "");

  // User fields pinning & activity tracking
  touchFieldActivity(user.id, "embedded", "binary-fixed-width-bits");
  setFieldPinned(user.id, "python", true);
  let fields = getUserFields(user.id);
  assert.equal(fields.length, 2);
  assert.ok(fields.some((f) => f.fieldSlug === "embedded" && f.lastLesson === "binary-fixed-width-bits" && f.pinned));
  setFieldPinned(user.id, "python", false);
  fields = getUserFields(user.id);
  assert.ok(fields.some((f) => f.fieldSlug === "python" && !f.pinned));

  // 예전 캐릭터(core-bot)·새싹콩·예전 마을의 행은 경험치를 그대로 두고 새 마을로 이어진다. 예전에 지어 준 이름은 콩이 이름이 된다.
  const legacy = await findOrCreateGoogleUser({ email: "legacy-learner@example.com", subject: "sub-legacy-1", name: "옛학습자" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
     VALUES (?, 'core-bot', 400, 4, '{"python":400}', '{}', '[]', ?)`,
    legacy.id,
    new Date().toISOString()
  );
  const legacySnap = getCompanionSnapshot(legacy.id);
  assert.equal(legacySnap.xp, 400);
  assert.equal(legacySnap.tier, 4, "400 XP already finished the pink-roof cottage");
  assert.equal(legacySnap.village.name, "콩이네 마을");
  grantCompanionReward(legacy.id, { sourceKind: "check_pass", sourceId: "legacy:c1", fieldSlug: "python" });
  assert.equal(getCompanionSnapshot(legacy.id).fieldAffinity.python, 410);
  assert.equal(get<{ stage: number }>("SELECT stage FROM character_state WHERE user_id = ?", legacy.id)?.stage, 4);

  const kongi = await findOrCreateGoogleUser({ email: "kongi-learner@example.com", subject: "sub-kongi-1", name: "새싹콩친구" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, nickname)
     VALUES (?, 'kongi', 1500, 4, '{}', '{}', '[]', ?, '초코')`,
    kongi.id,
    new Date().toISOString()
  );
  const kongiSnap = getCompanionSnapshot(kongi.id);
  assert.equal(kongiSnap.village.heroName, "초코");
  assert.equal(kongiSnap.village.name, "초코네 마을");
  assert.equal(kongiSnap.tier, 5);

  const mayor = await findOrCreateGoogleUser({ email: "old-mayor@example.com", subject: "sub-mayor-1", name: "옛마을" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, nickname)
     VALUES (?, 'kong-village', 2300, 5, '{}', '{}', '[]', ?, '별빛마을')`,
    mayor.id,
    new Date().toISOString()
  );
  const mayorSnap = getCompanionSnapshot(mayor.id);
  assert.equal(mayorSnap.village.heroName, "별빛", "an old village name keeps its name without the 마을");
  assert.equal(mayorSnap.village.name, "별빛네 마을");
  assert.equal(mayorSnap.tier, 6);

  // 이름부터 지어 준 새 사용자도 야생 숲에서 시작한다.
  const namer = await findOrCreateGoogleUser({ email: "namer@example.com", subject: "sub-namer-1", name: "이름짓기" });
  assert.equal(renameHero(namer.id, "별님"), "별님");
  const namerSnap = getCompanionSnapshot(namer.id);
  assert.equal(namerSnap.xp, 0);
  assert.equal(namerSnap.tier, 1);
  assert.equal(namerSnap.village.name, "별님네 마을");

  // Deleting a user cascades all companion & user_fields rows cleanly
  await deleteUser(user.id);
  const afterDel = getCompanionSnapshot(user.id);
  assert.equal(afterDel.xp, 0);
  assert.equal(afterDel.recentRewards.length, 0);
  assert.equal(afterDel.village.customName, "");
  assert.equal(getUserFields(user.id).length, 0);
  for (const table of ["reward_events", "character_state", "user_fields"]) {
    assert.equal(get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`, user.id)?.n, 0, table);
  }
});

test("finishing every auto-graded item of a module brings a berry basket exactly once", async () => {
  const { findOrCreateGoogleUser } = await import("../../src/lib/userStore");
  const { FIELDS } = await import("../../src/content/catalog");
  const { itemId } = await import("../../src/content/course");
  const { emptyRecord, updateExerciseItem, updateLessonItem, updateProjectItem } = await import("../../src/lib/learningStore");
  const { moduleAutoProgress } = await import("../../src/lib/study");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const { awardCompanionReward, getCompanionSnapshot } = await import("../../src/lib/companion/engine");

  // 분야를 다 끝내지 않도록 모듈이 둘 이상인 분야에서 가장 작은 모듈을 고른다.
  const blank = emptyRecord();
  const candidates = FIELDS.filter((f) => f.modules.length > 1).flatMap((field) =>
    field.modules
      .filter((m) => m.lessons.some((l) => l.checks.length > 0))
      .map((mod) => ({ field, mod, total: moduleAutoProgress(mod, blank).total }))
  );
  assert.ok(candidates.length > 0);
  const { field, mod } = candidates.sort((a, b) => a.total - b.total)[0];

  const user = await findOrCreateGoogleUser({ email: "basket@example.com", subject: "sub-basket-1", name: "열매바구니" });
  const now = new Date().toISOString();
  for (const lesson of mod.lessons) {
    updateLessonItem(user.id, lesson.id, (st) => {
      for (const c of lesson.checks) st.checks[c.key] = { correct: true, attempts: 1, wrong: [] };
      for (const p of lesson.predicts ?? []) st.predicts[p.key] = { attempts: 1, correct: true, revealed: true };
    });
    for (const e of lesson.exercises ?? []) {
      updateExerciseItem(user.id, itemId(lesson.id, e.key), () => ({
        next: { attempts: 1, bestPassed: 1, total: 1, hintsUsed: 0, passedAt: now },
        result: undefined,
      }));
    }
  }
  if (mod.assignment && mod.assignment.autoTests.length > 0) {
    const n = mod.assignment.autoTests.length;
    updateProjectItem(user.id, mod.assignment.key, () => ({ next: { attempts: 1, bestPassed: n, total: n, passedAt: now }, result: undefined }));
  }

  const lesson = mod.lessons.find((l) => l.checks.length > 0)!;
  const reward = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: `${lesson.id}:${lesson.checks[0].key}`,
    fieldSlug: field.slug,
    moduleSlug: mod.slug,
  });
  assert.equal(reward.awarded, true);
  assert.deepEqual(reward.snacks, [
    { kind: "check_pass", xp: REWARD_XP.check_pass },
    { kind: "module_milestone", xp: REWARD_XP.module_milestone },
  ]);
  assert.equal(reward.gainedXp, REWARD_XP.check_pass + REWARD_XP.module_milestone);
  assert.equal(reward.totalXp, 90);
  assert.deepEqual(reward.completed, ["모닥불", "천막", "통나무 의자", "장작더미"], "one basket finishes four projects at once");
  assert.equal(reward.tierUp, "모닥불 야영지");

  const second = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: `${lesson.id}:${lesson.checks[0].key}`,
    fieldSlug: field.slug,
    moduleSlug: mod.slug,
  });
  assert.equal(second.awarded, false);
  assert.equal(getCompanionSnapshot(user.id).xp, 90);
});

test("the Korean night and the real seasons", async () => {
  const world = await import("../../src/lib/companion/world");
  // 한국 시간 저녁 7시부터 아침 6시까지는 마을의 밤(창문에 불이 켜지고 주민 대부분이 집에 들어간다)
  const nights: [number, number, boolean][] = [
    [0, 0, true],
    [5, 59, true],
    [6, 0, false],
    [12, 0, false],
    [18, 59, false],
    [19, 0, true],
    [23, 59, true],
  ];
  for (const [h, m, night] of nights) assert.equal(world.isNightAt(kst(2026, 12, 15, h, m)), night, `${h}:${m} KST`);
  assert.equal(world.isNightAt(Number.NaN), false, "a broken clock falls back to the epoch (09:00 KST)");
  assert.equal(world.seasonAt(kst(2026, 3, 1, 0)), "spring");
  assert.equal(world.seasonAt(kst(2026, 2, 28, 23)), "winter");
  assert.equal(world.seasonAt(kst(2026, 8, 31, 23)), "summer");
  assert.equal(world.seasonAt(kst(2026, 10, 10)), "autumn");
  assert.equal(world.seasonAt(kst(2026, 12, 15)), "winter");
});

test("콩이 starts alone in the wild; resources from the forest raise the village: sources, sites, scaffolds, friends and field buildings", async () => {
  const town = await import("../../src/lib/companion/town");
  const { REWARD_KINDS } = await import("../../src/lib/companion/rules");
  const { FIELDS } = await import("../../src/content/catalog");

  // 그림 시트 크기 = 한 칸 크기 × 칸 수(주민 시트는 콩 다섯 줄 + 빨간 목도리 콩이 한 줄)
  assert.equal(town.VILLAGER_ROWS, town.BEAN_KINDS + 1);
  assert.equal(town.HERO_ROW, town.BEAN_KINDS);
  for (const [id, sp] of Object.entries(town.TOWN_SPRITES)) {
    const rows = id === "villagers" ? town.VILLAGER_ROWS : 1;
    assert.deepEqual(pngSize(pub(sp.url)), { width: sp.w * sp.frames, height: sp.h * rows }, sp.url);
    const alpha = pngAlpha(pub(sp.url));
    assert.ok(opaqueIn(alpha, 0, 0, sp.w, sp.h) > 0, `${id} is drawn`);
    // 계절 칸(나무·덤불·풀·들꽃·큰 나무)은 네 계절 모두 그림이 있다
    if (sp.frames >= 4 && id !== "villagers" && id !== "goods") {
      for (let f = 0; f < 4; f++) assert.ok(opaqueIn(alpha, f * sp.w, 0, sp.w, sp.h) > 0, `${id} season ${f}`);
    }
  }
  assert.equal(town.TOWN_SPRITES.villagers.frames, town.VILLAGER_FRAMES.length);
  assert.equal(Number.isInteger(town.TOWN_SCALE), true, "whole-pixel scale keeps dots crisp");
  // 모든 주민·동작 칸과 나르는 자원 칸에 그림이 있다.
  const vs = town.TOWN_SPRITES.villagers;
  const villagerAlpha = pngAlpha(pub(vs.url));
  for (let row = 0; row < town.VILLAGER_ROWS; row++) {
    for (let f = 0; f < vs.frames; f++) {
      assert.ok(opaqueIn(villagerAlpha, f * vs.w, row * vs.h, vs.w, vs.h) > 30, `villager row ${row} ${town.VILLAGER_FRAMES[f]}`);
    }
  }
  const gs = town.TOWN_SPRITES.goods;
  assert.equal(gs.frames, REWARD_KINDS.length, "one carried resource per reward kind");
  const goodsAlpha = pngAlpha(pub(gs.url));
  for (let f = 0; f < gs.frames; f++) assert.ok(opaqueIn(goodsAlpha, f * gs.w, 0, gs.w, gs.h) > 12, `carried resource ${f}`);

  assert.deepEqual([...town.FIELD_ORDER].sort(), FIELDS.map((f) => f.slug).sort(), "every field has its own building");
  assert.deepEqual(Object.keys(town.RESOURCE_SOURCES).sort(), [...REWARD_KINDS].sort());
  for (const k of REWARD_KINDS) assert.ok(town.RESOURCE_SOURCES[k].length > 0, `${k} has a place to gather`);

  const plan = (xp: number, affinity: Record<string, number> = {}, extra: Partial<Parameters<typeof town.planTown>[0]> = {}) =>
    town.planTown({ xp, affinity, now: kst(2026, 12, 15), seed: 77, ...extra });
  const spriteOf = (p: { sprite: keyof typeof town.TOWN_SPRITES }) => town.TOWN_SPRITES[p.sprite];

  // XP가 늘면 건물·주민은 줄지 않고 늘어난다(무처벌). 건물끼리 겹치지 않고, 모든 그림이 바닥선(상자 윗변) 위 마을 안에 있다.
  // 주민은 건물·나무 앞, 울타리·꽃밭·바위·덤불 뒤에 선다. 공사장은 늘 지금 짓는 것 하나(성벽은 양쪽 성문)다.
  // 숲에는 늘 나무와 돌(바위·큰 바위)이 있어 자원을 모을 수 있다.
  const everyField = Object.fromEntries(town.FIELD_ORDER.map((f, i) => [f, i % 3 === 0 ? 500 : i % 3 === 1 ? 30 : 0]));
  const steps = [...new Set([0, ...town.BUILD_ORDER.flatMap((p) => [p.at - 1, p.at, p.at + Math.ceil((p.at * 0.07) | 0)]), 40000])].sort(
    (a, b) => a - b
  );
  const FRONT = /^(flowers-|fence-|tuft-|bench$|wild-[lr]-(bush|rock|grass|boulder|flowers|mushroom|crystal)-)/;
  const BEHIND = /^(back-tree-|wild-[lr]-tree-|bigtree$)/;
  for (const affinity of [{}, everyField]) {
    let last = { buildings: 0, population: 0, width: 0, height: 0 };
    for (const xp of steps) {
      const p = plan(xp, affinity);
      const tag = `${xp} XP${affinity === everyField ? " + fields" : ""}`;
      assert.ok(p.buildings >= last.buildings, `${tag} keeps every building`);
      assert.ok(p.population >= last.population, `${tag} keeps every villager`);
      assert.ok(p.width >= last.width && p.width % 2 === 0, `${tag} width`);
      assert.ok(p.height >= last.height, `${tag} height`);
      last = p;
      assert.equal(p.wild, xp < town.BUILD_ORDER[0].at, `${tag}: wild until the campfire is lit`);
      const row = p.props.filter((x) => x.z === 60 || x.z === 62);
      const spans = row.map((x) => [x.x, x.x + spriteOf(x).w, x.id] as const).sort((a, b) => a[0] - b[0]);
      spans.forEach((sp, i) => i > 0 && assert.ok(sp[0] >= spans[i - 1][1], `${tag}: ${sp[2]} overlaps ${spans[i - 1][2]}`));
      assert.equal(new Set(p.props.map((x) => x.id)).size, p.props.length, `${tag}: prop ids are unique`);
      for (const x of p.props) {
        const sp = spriteOf(x);
        assert.ok(x.x >= -p.width / 2 && x.x + sp.w <= p.width / 2, `${tag}: ${x.id} inside the town`);
        assert.ok(x.y >= 0 && x.y + sp.h <= p.height, `${tag}: ${x.id} stands on the baseline under the top`);
        if (x.building) assert.ok(x.z < town.VILLAGER_Z, `${tag}: villagers walk in front of ${x.id}`);
        if (BEHIND.test(x.id)) assert.ok(x.z < town.VILLAGER_Z, `${tag}: ${x.id} stands behind villagers`);
        if (FRONT.test(x.id)) assert.ok(x.z > town.VILLAGER_Z, `${tag}: ${x.id} stands in front of villagers`);
        assert.ok(x.frame >= 0 && x.frame < sp.frames, `${tag}: ${x.id} frame`);
        if (x.lit !== null) assert.ok(x.lit < sp.frames, `${tag}: ${x.id} light frame`);
        if (x.site) {
          assert.equal(x.building, false, `${tag}: ${x.id} is not counted before it is finished`);
          assert.equal(x.lit, null, `${tag}: no lights in an unfinished ${x.id}`);
          assert.ok(x.site.rows >= 0 && x.site.rows <= sp.h, `${tag}: ${x.id} rows`);
          assert.ok(x.site.deck <= x.site.rows && x.site.deck <= sp.h - 2, `${tag}: ${x.id} scaffold under the roof`);
          if (sp.h < 16) assert.equal(x.site.deck, 0, `${tag}: low ${x.id} needs no scaffold`);
          if (x.site.pct > 0) assert.ok(x.site.rows >= 1, `${tag}: started ${x.id} shows its first row`);
        }
      }
      const main = p.sites.filter((x) => x.main);
      if (p.progress.current) {
        assert.ok(main.length >= 1 && main.length <= 2, `${tag}: one main construction site`);
        for (const site of main) assert.equal(site.name, p.progress.current.name, `${tag}: the site builds ${p.progress.current.name}`);
      } else assert.equal(main.length, 0, `${tag}: nothing left to build`);
      for (const site of p.sites) {
        assert.ok(site.spots.length >= 2, `${tag}: ${site.name} has places to work`);
        for (const key of site.spots) assert.ok(p.pois.some((poi) => poi.key === key), `${tag}: ${key} exists`);
        const prop = p.props.find((x) => x.id === site.id);
        assert.ok(prop?.site, `${tag}: ${site.id} is drawn as a site`);
        const top = p.pois.find((poi) => poi.key === `site:${site.id}:top`);
        if (prop.site.deck > 0) assert.equal(top?.y, prop.site.deck, `${tag}: builders stand on the top plank of ${site.id}`);
        else assert.equal(top, undefined);
      }
      assert.ok(p.sources.some((s) => s.kind === "tree"), `${tag}: there are trees to gather from`);
      assert.ok(p.sources.some((s) => s.kind === "rock" || s.kind === "boulder"), `${tag}: there are stones to gather`);
      for (const s of p.sources) {
        assert.ok(p.props.some((x) => x.id === s.id), `${tag}: source ${s.id} is drawn`);
        assert.ok(Math.abs(s.x) < p.width / 2, `${tag}: source ${s.id} is reachable`);
      }
      assert.equal(p.villagers.length, p.population);
      assert.ok(p.population >= 1 && p.population <= town.MAX_VILLAGERS);
      p.villagers.forEach((v, i) => {
        assert.equal(v.hero, i === 0, `${tag}: only the first villager is 콩이`);
        if (v.hero) {
          assert.equal(v.bean, town.HERO_ROW);
          assert.equal(v.name, "콩이");
          assert.equal(v.homeX, p.heroHome, `${tag}: 콩이 lives in the big tree`);
        } else assert.ok(v.bean >= 0 && v.bean < town.BEAN_KINDS, `${tag}: ${v.name} is a bean`);
        assert.ok(p.pois.some((poi) => poi.key === v.job), `${tag}: ${v.name} has a job (${v.job})`);
        assert.ok(Math.abs(v.x) < p.width / 2 && Math.abs(v.homeX) < p.width / 2, `${tag}: ${v.name} lives in the town`);
      });
      for (const poi of p.pois) assert.ok(Math.abs(poi.x) < p.width / 2 && (poi.y ?? 0) >= 0, `${tag}: ${poi.label} spot`);
      assert.equal(new Set(p.villagers.map((v) => v.name)).size, p.villagers.length, `${tag}: villager names are unique`);
      assert.equal(new Set(p.pois.map((poi) => poi.key)).size, p.pois.length, `${tag}: spot keys are unique`);
    }
  }

  // 야생 숲: 건물은 하나도 없고, 큰 나무 구멍에 사는 콩이 혼자 모닥불 자리(설계도)에서 일한다.
  const wild = plan(0);
  assert.equal(wild.wild, true);
  assert.equal(wild.tier.name, "야생 숲");
  assert.equal(wild.population, 1);
  assert.equal(wild.buildings, 0, "nothing is built in the wild");
  assert.ok(wild.props.some((x) => x.id === "bigtree"), "콩이's big tree stands from the start");
  assert.equal(wild.props.find((x) => x.id === "bigtree")?.name, "콩이의 큰 나무");
  for (const id of ["tent", "log", "signpost", "woodpile"]) assert.ok(!wild.props.some((x) => x.id === id), `no ${id} in the wild`);
  assert.deepEqual(wild.sites.map((x) => x.id), ["campfire"]);
  assert.equal(wild.props.find((x) => x.id === "campfire")?.site?.rows, 0, "only a blueprint before the first resource");
  assert.ok(wild.villagers[0].job.startsWith("site:campfire:"), "콩이 waits by the campfire spot");
  assert.equal(new Set(wild.sources.map((s) => s.kind)).size, 5, "trees, rocks, boulders, bushes and a crystal around the clearing");

  // 모닥불이 타오르면 야영지, 천막을 치면 첫 친구가 이사 온다.
  const lit = plan(10);
  assert.equal(lit.wild, false);
  assert.equal(lit.tier.name, "모닥불 야영지");
  assert.equal(lit.props.find((x) => x.id === "campfire")?.site, undefined);
  assert.deepEqual(lit.sites.map((x) => x.id), ["tent"]);
  assert.equal(plan(29).population, 1);
  assert.equal(plan(30).population, 2, "a finished tent brings the first friend");
  assert.equal(plan(30).villagers[1].hero, false);

  // 짓는 중인 오두막: 아래에서부터 60%가 올라갔고, 비계 위와 옆에서 망치질한다.
  const rising = plan(96);
  assert.deepEqual(rising.props.find((x) => x.id === "hut-1")?.site, { pct: 0.6, rows: 10, deck: 10 });
  assert.equal(rising.props.find((x) => x.id === "woodpile")?.building, false, "the woodpile is finished (not a house)");
  assert.equal(rising.props.find((x) => x.id === "woodpile")?.site, undefined);
  assert.ok(rising.villagers.every((v) => v.job.startsWith("site:hut-1:")), "everyone works on the hut");
  const builtHut = plan(110).props.find((x) => x.id === "hut-1");
  assert.equal(builtHut?.site, undefined);
  assert.equal(builtHut?.building, true);
  assert.ok(plan(110).population > rising.population, "a finished hut brings a new resident");
  assert.ok(plan(7000).props.some((x) => x.id === "castle" && x.building));
  assert.ok(plan(6999).props.some((x) => x.id === "castle" && x.site), "the castle is still under construction");
  assert.ok(!plan(5799).props.some((x) => x.id === "castle"), "the castle site opens after the walls");
  assert.deepEqual(plan(20, { python: 1 }), plan(20, { python: 1 }), "the same input draws the same town");

  // 마을이 커지면 저절로 생기는 것: 표지판·꽃밭(새싹 마을), 가로등·벤치·울타리(오순도순), 그네·연못(배움 읍내), 망원경(반짝 도시), 열기구(성채 도시)
  const grows: [number, (p: ReturnType<typeof plan>) => boolean, string][] = [
    [110, (p) => p.props.some((x) => x.id === "signpost") && p.props.some((x) => x.id.startsWith("flowers-")), "signpost and flowers"],
    [360, (p) => p.props.some((x) => x.id === "bench") && p.props.some((x) => x.id === "lamp-l"), "bench and lamps"],
    [1000, (p) => p.props.some((x) => x.id === "swing") && p.props.some((x) => x.id === "pond"), "swing and pond"],
    [2300, (p) => p.props.some((x) => x.id === "telescope"), "telescope"],
    [7000, (p) => p.balloon, "balloon"],
  ];
  for (const [at, has, what] of grows) {
    assert.equal(has(plan(at - 1)), false, `no ${what} before ${at} XP`);
    assert.equal(has(plan(at)), true, `${what} at ${at} XP`);
  }

  // 분야 건물: 그 분야를 처음 공부하면 공사가 시작되고 60 XP에 완공된다. 완공되면 그 분야를 공부하는 친구가 온다.
  assert.equal(plan(500).props.some((x) => x.id === "field-python"), false, "no site before studying the field");
  const started = plan(500, { python: 15 });
  assert.deepEqual(started.props.find((x) => x.id === "field-python")?.site?.pct, 0.25);
  assert.equal(started.fields.find((f) => f.field === "python")?.building, true);
  assert.equal(started.fields.find((f) => f.field === "python")?.built, false);
  assert.ok(started.sites.some((x) => x.field === "python" && !x.main));
  const almost = plan(500, { python: town.FIELD_BUILDING_XP - 1 });
  assert.equal(almost.fields.find((f) => f.field === "python")?.built, false);
  const built = plan(500, { python: town.FIELD_BUILDING_XP, math: 9999 });
  assert.equal(built.fields.find((f) => f.field === "python")?.built, true);
  assert.equal(built.fields.find((f) => f.field === "python")?.building, false);
  assert.equal(typeof built.fields.find((f) => f.field === "math")?.door, "number");
  assert.ok(built.pois.some((x) => x.kind === "study" && x.field === "python"));
  assert.ok(built.props.some((x) => x.sprite === "clocktower" && x.building));
  assert.ok(!built.sites.some((x) => x.field), "finished field buildings are no longer sites");
  assert.equal(built.population, plan(500).population + 2, "each finished field building brings a scholar");

  // 계절과 밤: 큰 나무·나무는 계절 칸, 겨울에는 지붕에 눈, 밤에는 불빛과 모닥불 곁에 남는 친구.
  assert.equal(wild.season, "winter");
  assert.equal(wild.props.find((x) => x.id === "bigtree")?.frame, 3);
  assert.equal(plan(0, {}, { now: kst(2026, 7, 1) }).props.find((x) => x.id === "bigtree")?.frame, 1);
  assert.equal(plan(110).props.find((x) => x.id === "hut-1")?.frame, 1, "snowy roofs in winter");
  assert.equal(plan(110, {}, { now: kst(2026, 7, 1) }).props.find((x) => x.id === "hut-1")?.frame, 0);
  assert.equal(rising.props.find((x) => x.id === "hut-1")?.frame, 0, "a site has no snowy roof yet");
  assert.equal(plan(400).night, false);
  const night = plan(400, {}, { now: kst(2026, 12, 15, 22) });
  assert.equal(night.night, true);
  assert.equal(night.props.find((x) => x.id === "bigtree")?.lit, 4, "a light glows in 콩이's tree hole");
  assert.ok(night.villagers.some((v) => v.nightOwl), "a night owl stays by the fire");
  for (const x of night.props.filter((y) => y.lit !== null)) {
    const sp = spriteOf(x);
    assert.ok(opaqueIn(pngAlpha(pub(sp.url)), x.lit! * sp.w, 0, sp.w, sp.h) > 0, `${x.id} has a light to draw`);
  }

  // 콩이 이름: 큰 나무와 주민 이름에 쓰이고, 같은 이름의 친구는 생기지 않는다.
  const named = plan(40000, everyField, { heroName: "완두" });
  assert.equal(named.villagers[0].name, "완두");
  assert.equal(named.props.find((x) => x.id === "bigtree")?.name, "완두의 큰 나무");
  assert.equal(named.villagers.filter((v) => v.name === "완두").length, 1, "no friend borrows 콩이's name");
  assert.equal(plan(0, {}, { heroName: "   " }).villagers[0].name, "콩이");

  // 주민의 말은 조사까지 자연스럽고, 지금 짓는 건물을 알려 준다. 모닥불은 "피운다".
  const ctx = { plan: rising, villageName: "콩이네 마을", heroName: "콩이", fieldTitles: { python: "파이썬" } };
  const heard = (c: typeof ctx, v: (typeof rising.villagers)[number]) => new Set(Array.from({ length: 80 }, (_, i) => town.villagerLine(c, v, i / 80)));
  const heroSaid = heard(ctx, rising.villagers[0]);
  const friendSaid = heard(ctx, rising.villagers[1]);
  for (const line of [...heroSaid, ...friendSaid]) assert.ok(line.length > 0 && !line.includes("undefined"), line);
  assert.ok(heroSaid.has("초가 오두막 완공까지 14 XP 남았대요!"), "villagers tell how far the building is");
  assert.ok(heroSaid.has("초가 오두막을 짓던 중이었어요!"), "builders talk about their site");
  assert.ok(heroSaid.has("콩이네 마을은 공부할수록 커져요"));
  assert.ok(heroSaid.has("친구가 1명이나 생겼어요. 처음엔 저 혼자였는데!"));
  assert.equal(rising.villagers[1].name, "홍두");
  assert.ok(friendSaid.has("저는 홍두예요. 콩이가 반겨 줘서 이사 왔어요!"), "friends say who welcomed them");
  const alone = heard({ ...ctx, plan: wild }, wild.villagers[0]);
  assert.ok(alone.has("숲에서 혼자 지내지만 하나도 안 심심해요"));
  assert.ok(alone.has("모닥불을 피우던 중이었어요!"));
  assert.ok(alone.has("모닥불이 타오르기까지 10 XP 남았대요!"));
  assert.ok(![...alone].some((l) => l.includes("모닥불을 짓") || l.includes("모닥불 완공")), "nobody builds a campfire");
  assert.ok(town.villagerLine(ctx, rising.villagers[0], 7).length > 0, "rolls out of range stay in the list");
  const big = plan(40000, everyField);
  assert.ok(big.villagers.length > 10);
  for (const v of big.villagers) {
    for (let i = 0; i < 20; i++) {
      const line = town.villagerLine({ plan: big, villageName: "별빛네 마을", heroName: "별빛", fieldTitles: {} }, v, i / 20);
      assert.ok(line.length > 0 && !line.includes("undefined"), `${v.name}: ${line}`);
    }
  }
  assert.ok(heard({ ...ctx, plan: big }, big.villagers[0]).has("우리 마을을 다 지었어요. 정말 멋져요!"));
  assert.equal(town.townSeed("same"), town.townSeed("same"));
});
