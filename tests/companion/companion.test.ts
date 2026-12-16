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

test("the build schedule replaces levels: projects complete in order, never later than their old level", async () => {
  const town = await import("../../src/lib/companion/town");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const { FIELDS } = await import("../../src/content/catalog");
  const order = town.BUILD_ORDER;

  assert.equal(new Set(order.map((p) => p.key)).size, order.length, "project keys are unique");
  for (let i = 1; i < order.length; i++) assert.ok(order[i].at > order[i - 1].at, `${order[i].key} completes after ${order[i - 1].key}`);
  assert.equal(order[0].at, REWARD_XP.check_pass, "the first right answer finishes the woodpile");
  assert.deepEqual(
    order.filter((p) => p.tier).map((p) => p.tier),
    [2, 3, 4, 5, 6],
    "each bigger village tier arrives with exactly one project, in order"
  );
  assert.deepEqual(town.TOWN_TIERS.map((t) => t.tier), [1, 2, 3, 4, 5, 6]);

  // 예전에는 레벨(필요 XP = 10 × (레벨 - 1)²)에 따라 건물이 생겼다. 새 순서에서도 그보다 늦게 완공되지 않아야
  // 이미 마을이 있던 사람의 건물이 사라지지 않는다.
  const OLD_LEVEL: Record<string, number> = {
    woodpile: 2, "hut-1": 3, well: 4, beanfield: 5, "hut-2": 6, board: 7, "cottage-1": 7, bakery: 8, "stall-1": 9,
    "cottage-2": 11, "house-1": 13, "stall-2": 15, "house-2": 17, "cottage-3": 19, inn: 21, bridge: 25, "house-3": 29,
    "hut-3": 32, castle: 36, walls: 36, "house-4": 45, "cottage-4": 60, "house-5": 80,
  };
  for (const [key, level] of Object.entries(OLD_LEVEL)) {
    const project = order.find((p) => p.key === key);
    assert.ok(project, key);
    assert.ok(project.at <= 10 * (level - 1) ** 2, `${key} is not later than its old Lv.${level}`);
  }
  const OLD_TIER_LEVEL = [1, 3, 7, 13, 21, 36];
  for (const t of town.TOWN_TIERS) {
    assert.ok(town.townProgress(10 * (OLD_TIER_LEVEL[t.tier - 1] - 1) ** 2).tier.tier >= t.tier, `${t.name} is not later than before`);
  }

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
  assert.equal(start.current?.key, "woodpile");
  assert.equal(start.pct, 0);
  assert.equal(start.xpLeft, 10);
  assert.equal(start.tier.name, "모닥불 야영지");
  assert.equal(start.nextTier?.name, "새싹 마을");
  assert.equal(town.townProgress(9).pct, 90);
  const hut = town.townProgress(25);
  assert.equal(hut.built, 1);
  assert.equal(hut.current?.key, "hut-1");
  assert.equal(hut.startXp, 10);
  assert.equal(hut.pct, 50);
  assert.equal(hut.xpLeft, 15);
  assert.equal(town.townProgress(40).tier.name, "새싹 마을");
  assert.equal(town.townProgress(39).pct, 96, "never shows 100% before the building is done");
  const done = town.townProgress(1e9);
  assert.equal(done.current, null);
  assert.equal(done.built, order.length);
  assert.equal(done.pct, 100);
  assert.equal(done.xpLeft, 0);
  assert.equal(done.tier.tier, 6);
  assert.equal(done.nextTier, null);
  for (const bad of [-50, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(town.townProgress(bad).xp, 0, String(bad));

  assert.equal(town.buildLabel(start), "장작더미 짓는 중");
  assert.equal(town.buildLabel(done), "마을을 다 지었어요!");

  const firstHut = town.townChange(35, 45);
  assert.deepEqual(firstHut.completed, ["초가 오두막"]);
  assert.equal(firstHut.tierUp?.name, "새싹 마을");
  assert.equal(firstHut.gainedXp, 10);
  const burst = town.townChange(0, 400);
  assert.deepEqual(burst.completed, ["장작더미", "초가 오두막", "우물", "콩밭", "초가 오두막", "마을 게시판", "분홍 지붕 집"]);
  assert.equal(burst.tierUp?.name, "오순도순 마을", "only the newest tier is announced");
  const none = town.townChange(500, 400);
  assert.equal(none.gainedXp, 0, "the village never shrinks");
  assert.deepEqual(none.completed, []);
  assert.equal(none.tierUp, null);

  assert.equal(town.fieldBuilt(town.FIELD_BUILDING_XP - 1), false);
  assert.equal(town.fieldBuilt(town.FIELD_BUILDING_XP), true);
  assert.equal(town.fieldBuilt(undefined), false);
});

test("Korean particles, village names and lines read naturally", async () => {
  const rules = await import("../../src/lib/companion/rules");
  const { josa } = rules;
  const pub = (url: string) => path.join(process.cwd(), "public", url);

  assert.equal(josa("콩 마을", "은/는"), "콩 마을은");
  assert.equal(josa("새싹 마을", "(으)로"), "새싹 마을로");
  assert.equal(josa("배움 읍내", "(으)로"), "배움 읍내로");
  assert.equal(josa("별빛 성채 도시", "(으)로"), "별빛 성채 도시로");
  assert.equal(josa("콩빵집", "이/가"), "콩빵집이");
  assert.equal(josa("초가 오두막", "을/를"), "초가 오두막을");
  assert.equal(josa("이층집", "와/과"), "이층집과");
  assert.equal(josa("우물", "와/과"), "우물과");
  assert.equal(josa("콩알", "(으)로"), "콩알로");
  assert.equal(josa("완두", "이에요/예요"), "완두예요");
  assert.equal(josa("팥돌", "이에요/예요"), "팥돌이에요");
  assert.equal(josa("Bean", "은/는"), "Bean은");
  assert.equal(josa("Kong3", "을/를"), "Kong3을");
  assert.equal(josa("Kong2", "을/를"), "Kong2를");
  assert.equal(josa("초코칩♥", "은/는"), "초코칩♥은", "trailing symbols are not read aloud");
  assert.equal(josa("콩이★", "이/가"), "콩이★가");

  const { sanitizeVillageName, villageDisplayName, villageView, VILLAGE_NAME_MAX, DEFAULT_VILLAGE_NAME } = rules;
  assert.equal(sanitizeVillageName("  콩   이  "), "콩 이");
  assert.equal(sanitizeVillageName("<b>콩이</b>"), "b콩이b");
  assert.equal(sanitizeVillageName("콩\u200b이\u202e"), "콩이");
  assert.equal(sanitizeVillageName("뭉치♥"), "뭉치♥");
  assert.equal(Array.from(sanitizeVillageName("가".repeat(40))).length, VILLAGE_NAME_MAX);
  assert.equal(sanitizeVillageName(42), "");
  assert.equal(sanitizeVillageName(undefined), "");
  assert.equal(DEFAULT_VILLAGE_NAME, "콩 마을");
  assert.equal(villageDisplayName(""), "콩 마을");
  assert.equal(villageDisplayName("<>"), "콩 마을");
  assert.equal(villageDisplayName("뽀삐"), "뽀삐 마을");
  assert.equal(villageDisplayName("구름 마을"), "구름 마을");
  assert.equal(villageDisplayName("별빛마을"), "별빛마을");
  assert.deepEqual(villageView("뽀삐", 123.7), { name: "뽀삐 마을", customName: "뽀삐", xp: 123 });
  assert.equal(villageView("", Number.NaN).xp, 0);
  assert.equal(villageView("", -5).xp, 0);

  const { villageGreeting, pokeLine, wakeLine, POKE_COMBO } = rules;
  assert.match(villageGreeting({ tier: 3, xp: 500, sleepy: true }), /쿨쿨/);
  assert.match(villageGreeting({ tier: 1, xp: 0 }), /자재/);
  const a = villageGreeting({ tier: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" });
  assert.equal(a, villageGreeting({ tier: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" }), "same day, same line");
  const lines = new Set(Array.from({ length: 8 }, (_, seed) => villageGreeting({ tier: 4, xp: 2000, seed, topFieldTitle: "Python" })));
  assert.ok(lines.size >= 3, "lines rotate day by day");
  assert.ok([...lines].some((l) => l.includes("Python")), "mentions the favourite field");
  for (let tier = 1; tier <= 6; tier++) assert.ok(villageGreeting({ tier, xp: 100, seed: tier }).length > 0, `tier ${tier}`);
  assert.match(pokeLine(POKE_COMBO, 0.3), /춤/);
  assert.ok(pokeLine(1, 0.999).length > 0);
  assert.ok(pokeLine(1, 7).length > 0, "rolls out of range stay in the list");
  assert.match(wakeLine("픽셀"), /픽셀님/);

  const { REWARD_KINDS, REWARD_MATERIAL, MATERIAL_SPRITE, deliveryToast, isRewardKind } = rules;
  assert.equal(REWARD_KINDS.length, 6);
  assert.deepEqual(
    REWARD_KINDS.map((k) => REWARD_MATERIAL[k].icon).sort((x, y) => x - y),
    Array.from({ length: MATERIAL_SPRITE.count }, (_, i) => i),
    "each reward brings its own building material"
  );
  assert.equal(isRewardKind("lab_pass"), true);
  assert.equal(isRewardKind("__proto__"), false);
  assert.equal(deliveryToast(["check_pass"], 10), "벽돌 도착! +10 XP");
  assert.equal(deliveryToast(["check_pass", "module_milestone"], 90), "벽돌 · 자재 수레 도착! +90 XP");
  assert.equal(deliveryToast(["check_pass", "check_pass"], 20), "벽돌 도착! +20 XP");
  assert.equal(deliveryToast([], -3), "자재 도착! +0 XP");

  // 자재 아이콘 띠: 칸마다 그림이 있다.
  const file = pub(MATERIAL_SPRITE.url);
  assert.deepEqual(pngSize(file), { width: MATERIAL_SPRITE.size * MATERIAL_SPRITE.count, height: MATERIAL_SPRITE.size });
  const alpha = pngAlpha(file);
  for (let i = 0; i < MATERIAL_SPRITE.count; i++) {
    assert.ok(opaqueIn(alpha, i * MATERIAL_SPRITE.size, 0, MATERIAL_SPRITE.size, MATERIAL_SPRITE.size) > 40, `material icon ${i} is drawn`);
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

test("rewards are idempotent, finish buildings, grow the village, keep names, naps, legacy rows and deletion", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { all, get, run } = await import("../../src/lib/db");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const {
    getCompanionSnapshot,
    grantCompanionReward,
    awardCompanionReward,
    renameVillage,
    touchFieldActivity,
    setFieldPinned,
    getUserFields,
    SLEEP_AFTER_MS,
  } = await import("../../src/lib/companion/engine");

  // Seed an admin first so pixel-learner is a normal member that can be deleted without tripping LAST_ADMIN.
  await findOrCreateGoogleUser({ email: "admin-seed@example.com", subject: "sub-admin-seed", name: "관리자" });
  const user = await findOrCreateGoogleUser({ email: "pixel-learner@example.com", subject: "sub-pixel-1", name: "픽셀학습자" });

  const initial = getCompanionSnapshot(user.id);
  assert.equal(initial.xp, 0);
  assert.equal(initial.tier, 1);
  assert.deepEqual(initial.village, { name: "콩 마을", customName: "", xp: 0 });
  assert.equal(initial.recentRewards.length, 0);
  assert.equal(initial.sleepy, false, "a brand-new learner is not asleep");

  const r1 = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(r1.awarded, true);
  assert.equal(r1.xpDelta, REWARD_XP.lab_pass);
  assert.equal(r1.previousXp, 0);
  assert.equal(r1.totalXp, 35);
  assert.equal(r1.coins, 20, "a lab pass also pays 20 coins");
  assert.deepEqual(r1.fieldXp, { before: 0, after: 35 });

  const dup = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(dup.awarded, false);
  assert.equal(dup.xpDelta, 0);
  assert.equal(dup.coins, 0, "a repeat solve pays nothing");
  assert.equal(dup.totalXp, 35);

  // 35 XP + 벽돌 10 = 45 XP: 첫 오두막(40 XP)이 완공되고 야영지가 새싹 마을로 커진다.
  const hut = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: "electric-charge:c1",
    fieldSlug: "electromagnetism",
    moduleSlug: "no-such-module",
  });
  assert.equal(hut.awarded, true);
  assert.equal(hut.gainedXp, 10);
  assert.equal(hut.previousXp, 35);
  assert.equal(hut.totalXp, 45);
  assert.deepEqual(hut.completed, ["초가 오두막"]);
  assert.equal(hut.tierUp, "새싹 마을");
  assert.deepEqual(hut.fieldBuildings, [], "10 XP only starts the windmill");
  assert.deepEqual(hut.snacks, [{ kind: "check_pass", xp: 10, coins: 5 }]);
  assert.equal(hut.coins, 5);
  assert.equal(hut.wallet, 25, "wallet holds the lab pass and the check pass");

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
  assert.equal(again.coins, 0);
  assert.equal(again.wallet, 25);

  // 분야 건물: 그 분야 XP가 60을 넘는 순간 완공을 알려 준다(35 + 35 = 70).
  const workshop = awardCompanionReward(user.id, {
    sourceKind: "lab_pass",
    sourceId: "binary-fixed-width-bits/ex2",
    fieldSlug: "embedded",
    moduleSlug: "no-such-module",
  });
  assert.deepEqual(workshop.fieldBuildings, ["톱니 공방"]);
  assert.equal(workshop.totalXp, 80);
  assert.deepEqual(workshop.completed, [], "the well is still going up (90 XP)");
  assert.equal(workshop.tierUp, null);

  const snap = getCompanionSnapshot(user.id);
  assert.equal(snap.xp, 80);
  assert.equal(snap.tier, 2);
  assert.equal(snap.village.xp, 80);
  assert.equal(snap.fieldAffinity.embedded, 70);
  assert.equal(snap.fieldAffinity.electromagnetism, 10);
  assert.equal(snap.recentRewards.length, 3);
  assert.deepEqual(snap.recentRewards.map((r) => r.sourceKind).sort(), ["check_pass", "lab_pass", "lab_pass"]);
  const times = snap.recentRewards.map((r) => Date.parse(r.createdAt));
  assert.ok(times.every(Number.isFinite), "materials carry a delivery time");
  assert.deepEqual([...times].sort((a, b) => b - a), times, "newest material first");
  // 같은 밀리초에 쌓였으면 큰 보상이 더 나중 것: 완주 수레가 그 문제의 자재보다 늦게 내려온다.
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

  // 오래 쉬면 심부름꾼이 낮잠을 잔다(지은 건물은 그대로).
  const later = getCompanionSnapshot(user.id, Date.now() + SLEEP_AFTER_MS + 60_000);
  assert.equal(later.sleepy, true);
  assert.equal(later.xp, 80);
  assert.equal(getCompanionSnapshot(user.id).sleepy, false);

  // 마을 이름 짓기: 정리된 이름에 "마을"을 붙이고, 비우면 기본 이름으로 돌아간다.
  assert.equal(renameVillage(user.id, "  뭉치♥  "), "뭉치♥ 마을");
  assert.equal(getCompanionSnapshot(user.id).village.name, "뭉치♥ 마을");
  assert.equal(getCompanionSnapshot(user.id).village.customName, "뭉치♥");
  assert.equal(getCompanionSnapshot(user.id).xp, 80, "renaming keeps the buildings");
  assert.equal(renameVillage(user.id, "별빛마을"), "별빛마을");
  assert.equal(renameVillage(user.id, "   "), "콩 마을");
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

  // 예전 캐릭터(core-bot)·새싹콩 시절의 행은 경험치를 그대로 두고 마을로 이어진다. 예전에 지어 준 이름은 마을 이름이 된다.
  const legacy = await findOrCreateGoogleUser({ email: "legacy-learner@example.com", subject: "sub-legacy-1", name: "옛학습자" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
     VALUES (?, 'core-bot', 400, 4, '{"python":400}', '{}', '[]', ?)`,
    legacy.id,
    new Date().toISOString()
  );
  const legacySnap = getCompanionSnapshot(legacy.id);
  assert.equal(legacySnap.xp, 400);
  assert.equal(legacySnap.tier, 3, "400 XP already finished the pink-roof cottage");
  assert.equal(legacySnap.village.name, "콩 마을");
  grantCompanionReward(legacy.id, { sourceKind: "check_pass", sourceId: "legacy:c1", fieldSlug: "python" });
  assert.equal(getCompanionSnapshot(legacy.id).fieldAffinity.python, 410);
  assert.equal(get<{ stage: number }>("SELECT stage FROM character_state WHERE user_id = ?", legacy.id)?.stage, 3);

  const kongi = await findOrCreateGoogleUser({ email: "kongi-learner@example.com", subject: "sub-kongi-1", name: "새싹콩친구" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, nickname)
     VALUES (?, 'kongi', 1500, 4, '{}', '{}', '[]', ?, '초코')`,
    kongi.id,
    new Date().toISOString()
  );
  const kongiSnap = getCompanionSnapshot(kongi.id);
  assert.equal(kongiSnap.village.name, "초코 마을");
  assert.equal(kongiSnap.tier, 4);

  // 이름부터 지어 준 새 사용자도 마을이 빈 터에서 시작한다.
  const namer = await findOrCreateGoogleUser({ email: "namer@example.com", subject: "sub-namer-1", name: "이름짓기" });
  assert.equal(renameVillage(namer.id, "별님"), "별님 마을");
  const namerSnap = getCompanionSnapshot(namer.id);
  assert.equal(namerSnap.xp, 0);
  assert.equal(namerSnap.tier, 1);
  assert.equal(namerSnap.village.name, "별님 마을");

  // Deleting a user cascades all companion & user_fields rows cleanly
  await deleteUser(user.id);
  const afterDel = getCompanionSnapshot(user.id);
  assert.equal(afterDel.xp, 0);
  assert.equal(afterDel.recentRewards.length, 0);
  assert.equal(afterDel.village.customName, "");
  assert.equal(getUserFields(user.id).length, 0);
});

test("finishing every auto-graded item of a module delivers the material cart exactly once", async () => {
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

  const user = await findOrCreateGoogleUser({ email: "cart@example.com", subject: "sub-cart-1", name: "자재수레" });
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
  const { COIN_REWARD } = await import("../../src/lib/companion/shop");
  assert.deepEqual(reward.snacks, [
    { kind: "check_pass", xp: REWARD_XP.check_pass, coins: COIN_REWARD.check_pass },
    { kind: "module_milestone", xp: REWARD_XP.module_milestone, coins: COIN_REWARD.module_milestone },
  ]);
  assert.equal(reward.coins, COIN_REWARD.check_pass + COIN_REWARD.module_milestone);
  assert.equal(reward.wallet, 55);
  assert.equal(reward.gainedXp, REWARD_XP.check_pass + REWARD_XP.module_milestone);
  assert.equal(reward.totalXp, 90);
  assert.deepEqual(reward.completed, ["장작더미", "초가 오두막", "우물"], "one cart finishes three projects at once");
  assert.equal(reward.tierUp, "새싹 마을");

  const second = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: `${lesson.id}:${lesson.checks[0].key}`,
    fieldSlug: field.slug,
    moduleSlug: mod.slug,
  });
  assert.equal(second.awarded, false);
  assert.equal(getCompanionSnapshot(user.id).xp, 90);
});

test("shop catalog, sprites and the Korean night stay consistent", async () => {
  const { REWARD_KINDS } = await import("../../src/lib/companion/rules");
  const shop = await import("../../src/lib/companion/shop");
  const world = await import("../../src/lib/companion/world");
  const pub = (url: string) => path.join(process.cwd(), "public", url);

  // 보상마다 콩알이 붙고, 큰 보상일수록 더 많이 준다.
  assert.deepEqual(Object.keys(shop.COIN_REWARD).sort(), [...REWARD_KINDS].sort());
  for (const k of REWARD_KINDS) assert.ok(Number.isInteger(shop.COIN_REWARD[k]) && shop.COIN_REWARD[k] > 0, k);
  assert.ok(shop.COIN_REWARD.check_pass < shop.COIN_REWARD.lab_pass);
  assert.ok(shop.COIN_REWARD.module_milestone < shop.COIN_REWARD.field_milestone);

  const all = [...shop.TREATS, ...shop.DECORATIONS, ...shop.THEMES];
  assert.equal(new Set(all.map((i) => i.id)).size, all.length, "shop ids are unique");
  for (const item of all) {
    assert.ok(Number.isInteger(item.price) && item.price >= 0, `${item.id} price`);
    assert.equal(shop.getShopItem(item.id), item);
  }
  for (let i = 1; i < shop.TREATS.length; i++) {
    assert.ok(shop.TREATS[i].price > shop.TREATS[i - 1].price, "treats are listed from cheapest");
    assert.ok(shop.TREATS[i].xp > shop.TREATS[i - 1].xp, "dearer treats feed more XP");
  }
  assert.deepEqual(
    shop.TREATS.map((t) => t.icon).sort((a, b) => a - b),
    Array.from({ length: shop.TREAT_SPRITE.count }, (_, i) => i),
    "each treat has its own icon cell"
  );
  assert.equal(shop.getShopItem("__proto__"), undefined);
  assert.equal(shop.getShopItem(42), undefined);
  assert.equal(shop.getTreat("bench"), undefined, "a decoration is not a treat");
  assert.equal(shop.isThemeId("meadow"), true);
  assert.equal(shop.isThemeId("lava"), false);
  assert.equal(shop.getTheme(shop.DEFAULT_THEME)?.price, 0, "the meadow is free");
  assert.equal(shop.formatCoins(1234567), "1,234,567");
  assert.equal(shop.formatCoins(-5), "0");
  assert.equal(shop.formatCoins(Number.NaN), "0");
  const donut = shop.getTreat("donut")!;
  assert.match(shop.eatLine(donut, 0), /도넛/);
  assert.ok(shop.eatLine(donut, 0.9999).length > 0);
  assert.ok(shop.eatLine(donut, 7).length > 0, "rolls out of range stay in the list");

  // 그림 파일 크기가 화면 배치에 쓰는 크기와 같아야 도트가 뭉개지지 않는다.
  assert.deepEqual(pngSize(pub(shop.TREAT_SPRITE.url)), { width: shop.TREAT_SPRITE.size * shop.TREAT_SPRITE.count, height: shop.TREAT_SPRITE.size });
  assert.deepEqual(pngSize(pub(shop.COIN_SPRITE.url)), { width: shop.COIN_SPRITE.size, height: shop.COIN_SPRITE.size });

  // 한국 시간 저녁 7시부터 아침 6시까지는 마을의 밤(창문에 불이 켜지고 주민 대부분이 집에 들어간다)
  const kst = (h: number, m = 0) => Date.UTC(2026, 11, 15, h - 9, m);
  const nights: [number, number, boolean][] = [
    [0, 0, true],
    [5, 59, true],
    [6, 0, false],
    [12, 0, false],
    [18, 59, false],
    [19, 0, true],
    [23, 59, true],
  ];
  for (const [h, m, night] of nights) assert.equal(world.isNightAt(kst(h, m)), night, `${h}:${m} KST`);
  assert.equal(world.isNightAt(Number.NaN), false, "a broken clock falls back to the epoch (09:00 KST)");
});

test("villagers build the town as materials arrive: sites, scaffolds, field buildings and Korean seasons", async () => {
  const town = await import("../../src/lib/companion/town");
  const world = await import("../../src/lib/companion/world");
  const { FIELDS } = await import("../../src/content/catalog");
  const pub = (url: string) => path.join(process.cwd(), "public", url);

  // 그림 시트 크기 = 한 칸 크기 × 칸 수(주민 시트는 콩 다섯 줄 + 빨간 모자 심부름꾼 한 줄)
  assert.equal(town.VILLAGER_ROWS, town.BEAN_KINDS + 1);
  assert.equal(town.COURIER_ROW, town.BEAN_KINDS);
  for (const [id, sp] of Object.entries(town.TOWN_SPRITES)) {
    const rows = id === "villagers" ? town.VILLAGER_ROWS : 1;
    assert.deepEqual(pngSize(pub(sp.url)), { width: sp.w * sp.frames, height: sp.h * rows }, sp.url);
  }
  assert.equal(town.TOWN_SPRITES.villagers.frames, town.VILLAGER_FRAMES.length);
  assert.equal(Number.isInteger(town.TOWN_SCALE), true, "whole-pixel scale keeps dots crisp");
  // 모든 주민·동작 칸과 자재 상자 칸에 그림이 있다.
  const vs = town.TOWN_SPRITES.villagers;
  const villagerAlpha = pngAlpha(pub(vs.url));
  for (let row = 0; row < town.VILLAGER_ROWS; row++) {
    for (let f = 0; f < vs.frames; f++) {
      assert.ok(opaqueIn(villagerAlpha, f * vs.w, row * vs.h, vs.w, vs.h) > 30, `villager row ${row} ${town.VILLAGER_FRAMES[f]}`);
    }
  }
  const cs = town.TOWN_SPRITES.crates;
  const crateAlpha = pngAlpha(pub(cs.url));
  for (let f = 0; f < cs.frames; f++) assert.ok(opaqueIn(crateAlpha, f * cs.w, 0, cs.w, cs.h) > 20, `crate ${f}`);

  assert.deepEqual([...town.FIELD_ORDER].sort(), FIELDS.map((f) => f.slug).sort(), "every field has its own building");

  const kst = (y: number, mo: number, d: number, h = 12) => Date.UTC(y, mo - 1, d, h - 9);
  const allDecor = { flowers: true, mushrooms: true, fence: true, bench: true, lamp: true, pond: true, swing: true, telescope: true, balloon: true };
  const plan = (xp: number, affinity: Record<string, number> = {}, extra: Partial<Parameters<typeof town.planTown>[0]> = {}) =>
    town.planTown({ xp, affinity, placed: {}, theme: "meadow", now: kst(2026, 12, 15), seed: 77, ...extra });
  const spriteOf = (p: { sprite: keyof typeof town.TOWN_SPRITES }) => town.TOWN_SPRITES[p.sprite];

  // XP가 늘면 건물·주민은 줄지 않고 늘어난다(무처벌). 건물끼리 겹치지 않고, 모든 그림이 바닥선(상자 윗변) 위 마을 안에 있다.
  // 주민은 건물 앞, 울타리·꽃밭·덤불 뒤에 선다. 공사장은 늘 지금 짓는 건물 하나(성벽은 양쪽 성문)다.
  const everyField = Object.fromEntries(town.FIELD_ORDER.map((f, i) => [f, i % 3 === 0 ? 500 : i % 3 === 1 ? 30 : 0]));
  const steps = [...new Set([0, ...town.BUILD_ORDER.flatMap((p) => [p.at - 1, p.at, p.at + Math.ceil((p.at * 0.07) | 0)]), 40000])].sort(
    (a, b) => a - b
  );
  let last = { buildings: 0, population: 0, width: 0, height: 0 };
  for (const xp of steps) {
    const p = plan(xp, everyField, { placed: allDecor });
    const tag = `${xp} XP`;
    assert.ok(p.buildings >= last.buildings, `${tag} keeps every building`);
    assert.ok(p.population >= last.population, `${tag} keeps every villager`);
    assert.ok(p.width >= last.width && p.width % 2 === 0, `${tag} width`);
    assert.ok(p.height >= last.height, `${tag} height`);
    last = p;
    const row = p.props.filter((x) => x.z === 60 || x.z === 62);
    const spans = row.map((x) => [x.x, x.x + spriteOf(x).w, x.id] as const).sort((a, b) => a[0] - b[0]);
    spans.forEach((sp, i) => i > 0 && assert.ok(sp[0] >= spans[i - 1][1], `${tag}: ${sp[2]} overlaps ${spans[i - 1][2]}`));
    for (const x of p.props) {
      const sp = spriteOf(x);
      assert.ok(x.x >= -p.width / 2 && x.x + sp.w <= p.width / 2, `${tag}: ${x.id} inside the town`);
      assert.ok(x.y >= 0 && x.y + sp.h <= p.height, `${tag}: ${x.id} stands on the baseline under the top`);
      if (x.building) assert.ok(x.z < town.VILLAGER_Z, `${tag}: villagers walk in front of ${x.id}`);
      if (/^(bush|flowers|fence|mushroom)/.test(x.id)) assert.ok(x.z > town.VILLAGER_Z, `${tag}: ${x.id} stands in front of villagers`);
      if (x.site) {
        assert.equal(x.building, false, `${tag}: ${x.id} is not counted before it is finished`);
        assert.equal(x.lit, false, `${tag}: no lights in an unfinished ${x.id}`);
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
      assert.ok(site.spots.length >= 2, `${tag}: ${site.name} has places to hammer`);
      for (const key of site.spots) assert.ok(p.pois.some((poi) => poi.key === key), `${tag}: ${key} exists`);
      const prop = p.props.find((x) => x.id === site.id);
      assert.ok(prop?.site, `${tag}: ${site.id} is drawn as a site`);
      const top = p.pois.find((poi) => poi.key === `site:${site.id}:top`);
      if (prop.site.deck > 0) assert.equal(top?.y, prop.site.deck, `${tag}: builders stand on the top plank of ${site.id}`);
      else assert.equal(top, undefined);
    }
    assert.equal(p.villagers.length, p.population);
    assert.ok(p.population <= town.MAX_VILLAGERS);
    for (const v of p.villagers) {
      assert.ok(p.pois.some((poi) => poi.key === v.job), `${tag}: ${v.name} has a job (${v.job})`);
      assert.ok(Math.abs(v.x) < p.width / 2 && Math.abs(v.homeX) < p.width / 2, `${tag}: ${v.name} lives in the town`);
    }
    for (const poi of p.pois) assert.ok(Math.abs(poi.x) < p.width / 2 && (poi.y ?? 0) >= 0, `${tag}: ${poi.label} spot`);
    assert.equal(new Set(p.villagers.map((v) => v.name)).size, p.villagers.length, `${tag}: villager names are unique`);
    assert.equal(new Set(p.pois.map((poi) => poi.key)).size, p.pois.length, `${tag}: spot keys are unique`);
  }

  // 빈 터: 모닥불 곁 천막 하나, 주민 둘이 장작더미 공사장에서 일한다.
  const camp = plan(0);
  assert.equal(camp.population, 2);
  assert.equal(camp.props.filter((x) => x.building).length, 1, "a lone tent by the campfire");
  assert.deepEqual(camp.sites.map((x) => x.id), ["woodpile"]);
  assert.equal(camp.props.find((x) => x.id === "woodpile")?.site?.rows, 0, "nothing built before the first material");
  assert.ok(camp.villagers.every((v) => v.job.startsWith("site:woodpile:")), "both villagers work on the woodpile");

  // 짓는 중인 오두막: 아래에서부터 절반이 올라갔고, 비계 위와 양옆에서 망치질한다.
  const half = plan(25);
  const hutSite = half.props.find((x) => x.id === "hut-1");
  assert.deepEqual(hutSite?.site, { pct: 0.5, rows: 9, deck: 9 });
  assert.ok(half.props.find((x) => x.id === "woodpile")?.building === false, "the woodpile is finished (not a house)");
  assert.equal(half.props.find((x) => x.id === "woodpile")?.site, undefined);
  assert.ok(half.villagers.every((v) => v.job.startsWith("site:hut-1:")), "builders moved on to the hut");
  const builtHut = plan(40).props.find((x) => x.id === "hut-1");
  assert.equal(builtHut?.site, undefined);
  assert.equal(builtHut?.building, true);
  assert.ok(plan(40).population > camp.population, "a finished hut brings a new resident");
  assert.ok(plan(7000).props.some((x) => x.id === "castle" && x.building));
  assert.ok(plan(6999).props.some((x) => x.id === "castle" && x.site), "the castle is still under construction");
  assert.ok(!plan(5799).props.some((x) => x.id === "castle"), "the castle site opens after the walls");
  assert.deepEqual(plan(20, { python: 1 }), plan(20, { python: 1 }), "the same input draws the same town");

  // 분야 건물: 그 분야를 처음 공부하면 공사가 시작되고 60 XP에 완공된다.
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

  // 상점 소품은 놓은 것만 마을에 그린다.
  assert.equal(plan(1000).props.some((x) => x.sprite.startsWith("deco-")), false);
  const decorated = plan(1000, {}, { placed: allDecor });
  for (const sprite of ["deco-flowers", "deco-mushroom", "deco-fence", "deco-bench", "deco-lamp", "deco-pond", "deco-swing", "deco-telescope"]) {
    assert.ok(decorated.props.some((x) => x.sprite === sprite), sprite);
  }
  assert.equal(decorated.balloon, true);

  // 한국 시간의 진짜 계절과 밤. 벚꽃 동산은 늘 봄, 눈꽃 동산은 늘 겨울이다.
  assert.equal(world.seasonAt(kst(2026, 3, 1, 0)), "spring");
  assert.equal(world.seasonAt(kst(2026, 2, 28, 23)), "winter");
  assert.equal(world.seasonAt(kst(2026, 8, 31, 23)), "summer");
  assert.equal(world.seasonAt(kst(2026, 10, 10)), "autumn");
  assert.equal(world.seasonForTheme("sakura", kst(2026, 12, 15)), "spring");
  assert.equal(world.seasonForTheme("snow", kst(2026, 7, 1)), "winter");
  assert.equal(world.seasonForTheme("meadow", kst(2026, 7, 1)), "summer");
  assert.equal(plan(400).night, false);
  const night = plan(400, {}, { now: kst(2026, 12, 15, 22) });
  assert.equal(night.night, true);
  assert.ok(night.props.some((x) => x.lit), "lit windows at night");
  assert.ok(night.villagers.some((v) => v.nightOwl), "a night owl stays by the fire");
  assert.equal(plan(100, {}, { theme: "snow", now: kst(2026, 7, 1) }).props.find((x) => x.id === "hut-1")?.frame, 1, "snowy roofs in winter");
  assert.equal(plan(25, {}, { theme: "snow" }).props.find((x) => x.id === "hut-1")?.frame, 0, "a site has no snowy roof yet");

  // 주민의 말은 조사까지 자연스럽고, 지금 짓는 건물을 알려 준다.
  const ctx = { plan: half, villageName: "콩 마을", fieldTitles: { python: "파이썬" } };
  const said = new Set(Array.from({ length: 60 }, (_, i) => town.villagerLine(ctx, half.villagers[0], i / 60)));
  for (const line of said) assert.ok(line.length > 0 && !line.includes("undefined"), line);
  assert.ok(said.has("초가 오두막 완공까지 15 XP 남았대요!"), "villagers tell how far the building is");
  assert.ok(said.has("초가 오두막을 짓던 중이었어요!"), "builders talk about their site");
  assert.ok(said.has("콩 마을은 공부할수록 커져요"));
  assert.ok(town.villagerLine(ctx, half.villagers[0], 7).length > 0, "rolls out of range stay in the list");
  const big = plan(40000, everyField, { placed: allDecor });
  assert.ok(big.villagers.length > 10);
  for (const v of big.villagers) {
    for (let i = 0; i < 20; i++) {
      const line = town.villagerLine({ plan: big, villageName: "별빛마을", fieldTitles: {} }, v, i / 20);
      assert.ok(line.length > 0 && !line.includes("undefined"), `${v.name}: ${line}`);
    }
  }
  assert.ok(
    Array.from({ length: 40 }, (_, i) => town.villagerLine({ plan: big, villageName: "콩 마을", fieldTitles: {} }, big.villagers[0], i / 40)).includes(
      "우리 마을을 다 지었어요. 정말 멋져요!"
    )
  );
  assert.equal(town.townSeed("same"), town.townSeed("same"));
});

test("coins: wallet from solved problems, shop purchases, feeding, decorations, themes and deletion", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { get, run } = await import("../../src/lib/db");
  const { grantCompanionReward, getCompanionSnapshot } = await import("../../src/lib/companion/engine");
  const { getWallet, getInventory, getWorldSnapshot, buyItem, feedTreat, setDecorationPlaced, setTheme } = await import(
    "../../src/lib/companion/economy"
  );
  const { COIN_REWARD, MAX_TREAT_STACK, MAX_TREAT_BUY } = await import("../../src/lib/companion/shop");

  const user = await findOrCreateGoogleUser({ email: "coins@example.com", subject: "sub-coins-1", name: "콩알부자" });
  const fresh = getWallet(user.id);
  assert.deepEqual(fresh, { balance: 0, earned: 0, spent: 0, todayEarned: 0 });
  const blank = getInventory(user.id);
  assert.equal(blank.theme, "meadow");
  assert.deepEqual(blank.themes, ["meadow"]);
  assert.equal(blank.treats.apple, 0);
  assert.deepEqual(blank.decorations.bench, { owned: false, placed: false });

  // 빈 지갑으로는 살 수 없고, 얼마가 모자란지 알려 준다.
  const broke = buyItem(user.id, "apple");
  assert.equal(broke.ok, false);
  if (!broke.ok) {
    assert.equal(broke.reason, "not_enough_coins");
    assert.equal(broke.missing, 10);
  }

  // 문제를 처음 맞히면 콩알이 들어온다. 이 기능 전에 남은 기록(coins가 NULL)도 종류별 기본값으로 센다.
  grantCompanionReward(user.id, { sourceKind: "project_pass", sourceId: "proj:1", fieldSlug: "python" });
  grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "lab:1", fieldSlug: "python" });
  const old = new Date(Date.now() - 3 * 86_400_000).toISOString();
  run(
    "INSERT INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, created_at) VALUES (?, 'field_milestone', 'field:legacy', 'python', 300, ?)",
    user.id,
    old
  );
  const wallet = getWallet(user.id);
  const earned = COIN_REWARD.project_pass + COIN_REWARD.lab_pass + COIN_REWARD.field_milestone;
  assert.equal(wallet.earned, earned);
  assert.equal(wallet.balance, earned);
  assert.equal(wallet.todayEarned, COIN_REWARD.project_pass + COIN_REWARD.lab_pass, "today counts only today's solves");
  assert.equal(wallet.spent, 0);

  // 잘못된 요청은 콩알을 건드리지 않는다.
  const reject = (itemId: unknown, qty: unknown, reason: string) => {
    const r = buyItem(user.id, itemId, qty);
    assert.equal(r.ok, false, `${String(itemId)} × ${String(qty)}`);
    if (!r.ok) assert.equal(r.reason, reason, `${String(itemId)} × ${String(qty)}`);
  };
  reject("golden-egg", 1, "unknown_item");
  reject("apple", 0, "bad_quantity");
  reject("apple", 1.5, "bad_quantity");
  reject("apple", "2", "bad_quantity");
  reject("apple", MAX_TREAT_BUY + 1, "bad_quantity");
  reject("bench", 2, "bad_quantity");
  reject("meadow", 1, "already_owned");
  assert.equal(getWallet(user.id).spent, 0);

  // 간식 3개 사기 → 지갑에서 빠지고 가방에 들어간다.
  const apples = buyItem(user.id, "apple", 3);
  assert.equal(apples.ok, true);
  if (apples.ok) {
    assert.equal(apples.cost, 30);
    assert.equal(apples.wallet.balance, earned - 30);
    assert.equal(apples.inventory.treats.apple, 3);
  }
  assert.equal(getWallet(user.id).balance, earned - 30);

  // 소품은 한 번만 사고, 사자마자 마을에 놓인다.
  const bench = buyItem(user.id, "bench");
  assert.equal(bench.ok, true);
  if (bench.ok) assert.deepEqual(bench.inventory.decorations.bench, { owned: true, placed: true });
  reject("bench", 1, "already_owned");
  assert.equal(setDecorationPlaced(user.id, "bench", false), true);
  assert.deepEqual(getInventory(user.id).decorations.bench, { owned: true, placed: false });
  assert.equal(setDecorationPlaced(user.id, "bench", true), true);
  assert.equal(setDecorationPlaced(user.id, "swing", true), false, "cannot place a decoration you do not own");
  assert.equal(setDecorationPlaced(user.id, "apple", true), false, "treats are not decorations");

  // 테마: 사면 바로 바뀌고, 갖고 있는 테마끼리만 바꿀 수 있다.
  assert.equal(setTheme(user.id, "sakura"), false, "cannot use a theme you do not own");
  run(
    "INSERT INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, coins, created_at) VALUES (?, 'module_milestone', 'gift:theme', 'python', 0, 1000, ?)",
    user.id,
    new Date().toISOString()
  );
  const sakura = buyItem(user.id, "sakura");
  assert.equal(sakura.ok, true);
  if (sakura.ok) {
    assert.equal(sakura.inventory.theme, "sakura");
    assert.deepEqual(sakura.inventory.themes, ["meadow", "sakura"]);
  }
  reject("sakura", 1, "already_owned");
  assert.equal(setTheme(user.id, "meadow"), true);
  assert.equal(getInventory(user.id).theme, "meadow");
  assert.equal(setTheme(user.id, "lava"), false);
  assert.equal(setTheme(user.id, "sakura"), true);
  assert.equal(getWorldSnapshot(user.id).inventory.theme, "sakura");

  const spent = 30 + 120 + 500;
  assert.equal(getWallet(user.id).spent, spent);
  assert.equal(getWallet(user.id).balance, earned + 1000 - spent);
  const short = buyItem(user.id, "snow");
  assert.equal(short.ok, false);
  if (!short.ok) {
    assert.equal(short.reason, "not_enough_coins");
    assert.equal(short.missing, 800 - (earned + 1000 - spent));
  }

  // 간식 돌리기: 힘이 난 주민들이 공사를 그만큼 더 하고(경험치), 가진 개수만큼만 돌릴 수 있다.
  const before = getCompanionSnapshot(user.id).xp;
  const fed = feedTreat(user.id, "apple");
  assert.equal(fed.ok, true);
  if (fed.ok) {
    assert.equal(fed.treatId, "apple");
    assert.equal(fed.remaining, 2);
    assert.equal(fed.change.gainedXp, 6);
    assert.equal(fed.change.previousXp, before);
    assert.equal(fed.change.totalXp, before + 6);
  }
  assert.equal(getCompanionSnapshot(user.id).xp, before + 6);
  feedTreat(user.id, "apple");
  feedTreat(user.id, "apple");
  const none = feedTreat(user.id, "apple");
  assert.equal(none.ok, false);
  if (!none.ok) assert.equal(none.reason, "no_treat");
  const bad = feedTreat(user.id, "bench");
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.reason, "unknown_item");
  assert.equal(getCompanionSnapshot(user.id).xp, before + 18);
  assert.equal(getInventory(user.id).treats.apple, 0);
  assert.equal(getWallet(user.id).spent, spent, "feeding costs nothing more");

  // 가방에는 간식을 최대 99개까지만 담는다.
  const stacker = await findOrCreateGoogleUser({ email: "stacker@example.com", subject: "sub-stacker-1", name: "간식창고" });
  run(
    "INSERT INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, coins, created_at) VALUES (?, 'field_milestone', 'field:big', 'python', 300, 5000, ?)",
    stacker.id,
    new Date().toISOString()
  );
  for (let i = 0; i < 9; i++) assert.equal(buyItem(stacker.id, "apple", 10).ok, true);
  assert.equal(buyItem(stacker.id, "apple", 9).ok, true);
  assert.equal(getInventory(stacker.id).treats.apple, MAX_TREAT_STACK);
  const full = buyItem(stacker.id, "apple", 1);
  assert.equal(full.ok, false);
  if (!full.ok) assert.equal(full.reason, "stack_full");
  assert.equal(getWallet(stacker.id).spent, MAX_TREAT_STACK * 10);

  // 빈 터에서 바로 별사탕을 돌리면 장작더미부터 콩밭까지 완공되고 새싹 마을이 된다.
  const egg = await findOrCreateGoogleUser({ email: "egg-feeder@example.com", subject: "sub-egg-1", name: "알부화" });
  run(
    "INSERT INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, coins, created_at) VALUES (?, 'lab_pass', 'gift:1', 'python', 0, 250, ?)",
    egg.id,
    new Date().toISOString()
  );
  assert.equal(buyItem(egg.id, "starcandy").ok, true);
  const hatch = feedTreat(egg.id, "starcandy");
  assert.equal(hatch.ok, true);
  if (hatch.ok) {
    assert.equal(hatch.change.previousXp, 0);
    assert.equal(hatch.change.totalXp, 170);
    assert.deepEqual(hatch.change.completed, ["장작더미", "초가 오두막", "우물", "콩밭"]);
    assert.equal(hatch.change.tierUp?.name, "새싹 마을");
    assert.equal(hatch.change.progress.current?.key, "hut-2");
  }
  const eggSnap = getCompanionSnapshot(egg.id);
  assert.equal(eggSnap.xp, 170);
  assert.equal(eggSnap.tier, 2);
  assert.equal(get<{ stage: number }>("SELECT stage FROM character_state WHERE user_id = ?", egg.id)?.stage, 2);

  // 오래 쉬다 돌아와 상점에서 간식을 사 먹이면 그 뒤로는 낮잠을 자지 않는다.
  const { SLEEP_AFTER_MS } = await import("../../src/lib/companion/engine");
  const napper = await findOrCreateGoogleUser({ email: "napper@example.com", subject: "sub-napper-1", name: "낮잠" });
  run(
    "INSERT INTO reward_events (user_id, source_kind, source_id, field_slug, xp_delta, coins, created_at) VALUES (?, 'lab_pass', 'old:1', 'python', 35, 20, ?)",
    napper.id,
    new Date(Date.now() - SLEEP_AFTER_MS - 86_400_000).toISOString()
  );
  assert.equal(getCompanionSnapshot(napper.id).sleepy, true, "a long break means a nap");
  assert.equal(buyItem(napper.id, "apple").ok, true);
  assert.equal(feedTreat(napper.id, "apple").ok, true);
  assert.equal(getCompanionSnapshot(napper.id).sleepy, false, "shopping and feeding count as visiting");
  assert.equal(getCompanionSnapshot(napper.id).xp, 6, "the treat's XP lands even after a long nap");

  // 탈퇴하면 콩알 사용 기록·가방·먹이 기록도 함께 지워진다.
  await deleteUser(user.id);
  for (const table of ["coin_spends", "companion_inventory", "companion_feedings", "reward_events"]) {
    assert.equal(get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`, user.id)?.n, 0, table);
  }
  assert.deepEqual(getWallet(user.id), { balance: 0, earned: 0, spent: 0, todayEarned: 0 });
});
