import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";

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

test("level curve is monotonic, round-trips, and clamps bad input", async () => {
  const { xpForLevel, levelForXp, MAX_LEVEL } = await import("../../src/lib/companion/rules");
  assert.equal(xpForLevel(1), 0);
  assert.equal(xpForLevel(2), 10);
  assert.equal(xpForLevel(3), 40);
  assert.equal(xpForLevel(13), 1440);
  for (let level = 1; level <= MAX_LEVEL; level++) {
    assert.equal(levelForXp(xpForLevel(level)), level, `start of Lv.${level}`);
    if (level > 1) assert.equal(levelForXp(xpForLevel(level) - 1), level - 1, `just before Lv.${level}`);
  }
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(-50), 1);
  assert.equal(levelForXp(Number.NaN), 1);
  assert.equal(levelForXp(Number.POSITIVE_INFINITY), 1);
  assert.equal(levelForXp(1e12), MAX_LEVEL);
});

test("kongryong grows through six stages at level thresholds and ships matching sprite sheets", async () => {
  const { getCompanionDefinition, SPRITE_SHEET, DEFAULT_CHARACTER_ID } = await import("../../src/lib/companion/catalog");
  const { stageForXp, growthFor, SNACK_SPRITE } = await import("../../src/lib/companion/rules");
  const def = getCompanionDefinition();
  assert.equal(def.id, DEFAULT_CHARACTER_ID);
  assert.equal(def.stages.length, 6);
  assert.equal(def.stages[0].minLevel, 1);
  for (let i = 1; i < def.stages.length; i++) {
    assert.ok(def.stages[i].minLevel > def.stages[i - 1].minLevel, "stage thresholds strictly increase");
    assert.equal(def.stages[i].stage, i + 1);
  }

  // 알(1) → 아기(Lv.3, 40 XP) → 꼬마(Lv.7) → 학생(Lv.13) → 박사(Lv.21) → 별빛(Lv.36)
  const expectations: [number, number][] = [
    [0, 1],
    [39, 1],
    [40, 2],
    [359, 2],
    [360, 3],
    [1439, 3],
    [1440, 4],
    [4000, 5],
    [12249, 5],
    [12250, 6],
    [10_000_000, 6],
  ];
  for (const [xp, stage] of expectations) assert.equal(stageForXp(def, xp).stage, stage, `${xp} XP`);

  // 예전 캐릭터 ID로 저장된 기록도 지금 캐릭터로 이어진다.
  assert.equal(getCompanionDefinition("core-bot").id, "kongryong");
  assert.equal(getCompanionDefinition("no-such-character").id, "kongryong");

  const mid = growthFor(def, 25);
  assert.equal(mid.level, 2);
  assert.equal(mid.levelStartXp, 10);
  assert.equal(mid.nextLevelXp, 40);
  assert.equal(mid.levelPct, 50);
  assert.equal(mid.xpToNextLevel, 15);
  assert.equal(mid.nextStage?.stage, 2);
  assert.equal(mid.xpToNextStage, 15);

  const top = growthFor(def, 1e9);
  assert.equal(top.isMaxLevel, true);
  assert.equal(top.levelPct, 100);
  assert.equal(top.nextStage, undefined);
  assert.equal(top.stagePct, 100);
  assert.equal(top.xpToNextStage, 0);

  const moods = Object.keys(SPRITE_SHEET.rows).length;
  for (const s of def.stages) {
    const file = path.join(process.cwd(), "public", s.spriteUrl);
    assert.ok(fs.existsSync(file), `${s.spriteUrl} exists`);
    assert.deepEqual(pngSize(file), {
      width: SPRITE_SHEET.frameSize * SPRITE_SHEET.framesPerRow,
      height: SPRITE_SHEET.frameSize * moods,
    });
  }
  assert.deepEqual(pngSize(path.join(process.cwd(), "public", SNACK_SPRITE.url)), {
    width: SNACK_SPRITE.size * SNACK_SPRITE.count,
    height: SNACK_SPRITE.size,
  });
});

test("Korean particles, nicknames and lines read naturally", async () => {
  const { josa, evolutionMessage, sanitizeNickname, companionGreeting, pokeLine, POKE_COMBO, NICKNAME_MAX, REWARD_KINDS, REWARD_SNACK } =
    await import("../../src/lib/companion/rules");

  assert.equal(josa("콩이", "이/가"), "콩이가");
  assert.equal(josa("콩룡", "이/가"), "콩룡이");
  assert.equal(josa("콩이", "와/과"), "콩이와");
  assert.equal(josa("학생 콩룡", "와/과"), "학생 콩룡과");
  assert.equal(josa("별빛 콩룡", "(으)로"), "별빛 콩룡으로");
  assert.equal(josa("꼼지락 알", "(으)로"), "꼼지락 알로");
  assert.equal(josa("콩이", "이에요/예요"), "콩이예요");
  assert.equal(josa("뭉실", "이에요/예요"), "뭉실이에요");
  assert.equal(josa("Bean", "은/는"), "Bean은");
  assert.equal(josa("Kong3", "을/를"), "Kong3을");
  assert.equal(josa("Kong2", "을/를"), "Kong2를");
  assert.equal(josa("초코칩♥", "은/는"), "초코칩♥은", "trailing symbols are not read aloud");
  assert.equal(josa("콩이★", "이/가"), "콩이★가");
  assert.equal(evolutionMessage("콩이", "아기 콩룡"), "콩이가 아기 콩룡으로 자랐어요!");
  assert.equal(evolutionMessage("별님", "꼬마 콩룡"), "별님이 꼬마 콩룡으로 자랐어요!");

  assert.equal(sanitizeNickname("  콩   이  "), "콩 이");
  assert.equal(sanitizeNickname("<b>콩이</b>"), "b콩이b");
  assert.equal(sanitizeNickname("콩​이‮"), "콩이");
  assert.equal(sanitizeNickname("뭉치♥"), "뭉치♥");
  assert.equal(Array.from(sanitizeNickname("가".repeat(40))).length, NICKNAME_MAX);
  assert.equal(sanitizeNickname(42), "");
  assert.equal(sanitizeNickname(undefined), "");

  assert.match(companionGreeting({ stage: 3, xp: 500, sleepy: true }), /쿨쿨/);
  assert.match(companionGreeting({ stage: 1, xp: 0 }), /알 속/);
  const a = companionGreeting({ stage: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" });
  assert.equal(a, companionGreeting({ stage: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" }), "same day, same line");
  const lines = new Set(Array.from({ length: 8 }, (_, seed) => companionGreeting({ stage: 4, xp: 2000, seed, topFieldTitle: "Python" })));
  assert.ok(lines.size >= 3, "lines rotate day by day");
  assert.ok([...lines].some((l) => l.includes("Python")), "mentions the favourite field");

  assert.match(pokeLine(2, POKE_COMBO, 0.3), /춤/);
  assert.equal(typeof pokeLine(6, 1, 0.999), "string");
  assert.ok(pokeLine(6, 1, 0.999).length > 0);

  assert.equal(REWARD_KINDS.length, 6);
  assert.equal(new Set(REWARD_KINDS.map((k) => REWARD_SNACK[k].icon)).size, 6, "each reward has its own snack icon");
});

test("rewards are idempotent, level up and evolve, track snacks, nicknames, naps, legacy rows and deletion", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { run } = await import("../../src/lib/db");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const {
    getCompanionSnapshot,
    grantCompanionReward,
    awardCompanionReward,
    renameCompanion,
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
  assert.equal(initial.level, 1);
  assert.equal(initial.stage, 1);
  assert.equal(initial.view.nickname, "콩이");
  assert.equal(initial.view.stageName, "꼼지락 알");
  assert.equal(initial.customNickname, "");
  assert.equal(initial.sleepy, false, "a brand-new learner is not asleep");
  assert.equal(initial.todaySnackCount, 0);

  const r1 = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(r1.awarded, true);
  assert.equal(r1.xpDelta, REWARD_XP.lab_pass);
  assert.equal(r1.previousXp, 0);
  assert.equal(r1.totalXp, 35);
  assert.equal(r1.coins, 20, "a lab pass also pays 20 coins");
  assert.equal(r1.characterId, "kongryong");

  const dup = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(dup.awarded, false);
  assert.equal(dup.xpDelta, 0);
  assert.equal(dup.coins, 0, "a repeat solve pays nothing");
  assert.equal(dup.totalXp, 35);

  // 35 XP(Lv.2) + 쿠키 10 = 45 XP(Lv.3): 알이 깨어나 아기 콩룡이 된다.
  const hatch = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: "electric-charge:c1",
    fieldSlug: "electromagnetism",
    moduleSlug: "no-such-module",
  });
  assert.equal(hatch.awarded, true);
  assert.equal(hatch.gainedXp, 10);
  assert.equal(hatch.previousXp, 35);
  assert.equal(hatch.totalXp, 45);
  assert.equal(hatch.previousLevel, 2);
  assert.equal(hatch.level, 3);
  assert.equal(hatch.leveledUp, true);
  assert.equal(hatch.previousStage, 1);
  assert.equal(hatch.stage, 2);
  assert.equal(hatch.evolved, true);
  assert.equal(hatch.stageName, "아기 콩룡");
  assert.match(hatch.spriteUrl, /kongryong\/stage-2\.png$/);
  assert.deepEqual(hatch.snacks, [{ kind: "check_pass", xp: 10, coins: 5 }]);
  assert.equal(hatch.coins, 5);
  assert.equal(hatch.wallet, 25, "wallet holds the lab pass and the check pass");

  const again = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: "electric-charge:c1",
    fieldSlug: "electromagnetism",
    moduleSlug: "no-such-module",
  });
  assert.equal(again.awarded, false);
  assert.equal(again.gainedXp, 0);
  assert.equal(again.leveledUp, false);
  assert.equal(again.evolved, false);
  assert.deepEqual(again.snacks, []);
  assert.equal(again.coins, 0);
  assert.equal(again.wallet, 25);

  const snap = getCompanionSnapshot(user.id);
  assert.equal(snap.xp, 45);
  assert.equal(snap.level, 3);
  assert.equal(snap.stage, 2);
  assert.equal(snap.view.stageName, "아기 콩룡");
  assert.equal(snap.fieldAffinity.embedded, 35);
  assert.equal(snap.fieldAffinity.electromagnetism, 10);
  assert.equal(snap.recentRewards.length, 2);
  assert.equal(snap.recentRewards[0].sourceKind, "check_pass");
  assert.equal(snap.todaySnackCount, 2);
  assert.ok(snap.lastActiveAt, "last activity is recorded");

  // 오래 쉬면 낮잠을 잔다(경험치는 그대로).
  const later = getCompanionSnapshot(user.id, Date.now() + SLEEP_AFTER_MS + 60_000);
  assert.equal(later.sleepy, true);
  assert.equal(later.xp, 45);
  assert.equal(later.todaySnackCount, 0, "snack counter starts fresh on a new day");
  assert.equal(getCompanionSnapshot(user.id).sleepy, false);

  // 이름 짓기: 정리된 이름을 저장하고, 비우면 기본 이름으로 돌아간다.
  assert.equal(renameCompanion(user.id, "  뭉치♥  "), "뭉치♥");
  assert.equal(getCompanionSnapshot(user.id).view.nickname, "뭉치♥");
  assert.equal(getCompanionSnapshot(user.id).customNickname, "뭉치♥");
  assert.equal(getCompanionSnapshot(user.id).xp, 45, "renaming keeps growth");
  assert.equal(renameCompanion(user.id, "   "), "콩이");
  assert.equal(getCompanionSnapshot(user.id).customNickname, "");

  // User fields pinning & activity tracking
  touchFieldActivity(user.id, "embedded", "binary-fixed-width-bits");
  setFieldPinned(user.id, "python", true);
  let fields = getUserFields(user.id);
  assert.equal(fields.length, 2);
  assert.ok(fields.some((f) => f.fieldSlug === "embedded" && f.lastLesson === "binary-fixed-width-bits" && f.pinned));
  setFieldPinned(user.id, "python", false);
  fields = getUserFields(user.id);
  assert.ok(fields.some((f) => f.fieldSlug === "python" && !f.pinned));

  // 예전 캐릭터(core-bot)로 저장된 행은 경험치를 그대로 두고 콩룡으로 이어진다.
  const legacy = await findOrCreateGoogleUser({ email: "legacy-learner@example.com", subject: "sub-legacy-1", name: "옛학습자" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
     VALUES (?, 'core-bot', 400, 4, '{"python":400}', '{}', '[]', ?)`,
    legacy.id,
    new Date().toISOString()
  );
  const legacySnap = getCompanionSnapshot(legacy.id);
  assert.equal(legacySnap.characterId, "kongryong");
  assert.equal(legacySnap.xp, 400);
  assert.equal(legacySnap.level, 7);
  assert.equal(legacySnap.stage, 3);
  assert.equal(legacySnap.view.stageName, "꼬마 콩룡");
  grantCompanionReward(legacy.id, { sourceKind: "check_pass", sourceId: "legacy:c1", fieldSlug: "python" });
  const { get } = await import("../../src/lib/db");
  assert.equal(get<{ character_id: string }>("SELECT character_id FROM character_state WHERE user_id = ?", legacy.id)?.character_id, "kongryong");
  assert.equal(getCompanionSnapshot(legacy.id).fieldAffinity.python, 410);

  // 이름부터 지어 준 새 사용자도 성장 기록이 0에서 시작한다.
  const namer = await findOrCreateGoogleUser({ email: "namer@example.com", subject: "sub-namer-1", name: "이름짓기" });
  assert.equal(renameCompanion(namer.id, "별님"), "별님");
  const namerSnap = getCompanionSnapshot(namer.id);
  assert.equal(namerSnap.xp, 0);
  assert.equal(namerSnap.view.nickname, "별님");

  // Deleting a user cascades all companion & user_fields rows cleanly
  await deleteUser(user.id);
  const afterDel = getCompanionSnapshot(user.id);
  assert.equal(afterDel.xp, 0);
  assert.equal(afterDel.recentRewards.length, 0);
  assert.equal(afterDel.customNickname, "");
  assert.equal(getUserFields(user.id).length, 0);
});

test("finishing every auto-graded item of a module serves the honey-pot milestone exactly once", async () => {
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

  const user = await findOrCreateGoogleUser({ email: "honey@example.com", subject: "sub-honey-1", name: "꿀단지" });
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
  assert.equal(reward.level, 4);
  assert.equal(reward.evolved, true, "the honey pot hatches the egg");

  const second = awardCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: `${lesson.id}:${lesson.checks[0].key}`,
    fieldSlug: field.slug,
    moduleSlug: mod.slug,
  });
  assert.equal(second.awarded, false);
  assert.equal(getCompanionSnapshot(user.id).xp, 90);
});

test("shop catalog, world sprites and day phases stay consistent", async () => {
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
  const sprites = [
    ...Object.values(world.THEME_SPRITES).flatMap((t) => Object.values(t)),
    ...Object.values(world.WORLD_SPRITES),
    ...Object.values(world.DECORATION_SPRITES),
  ];
  for (const sp of sprites) {
    const size = pngSize(pub(sp.url));
    assert.deepEqual(size, { width: sp.w, height: sp.h }, sp.url);
  }
  assert.deepEqual(pngSize(pub(shop.TREAT_SPRITE.url)), { width: shop.TREAT_SPRITE.size * shop.TREAT_SPRITE.count, height: shop.TREAT_SPRITE.size });
  assert.deepEqual(pngSize(pub(shop.COIN_SPRITE.url)), { width: shop.COIN_SPRITE.size, height: shop.COIN_SPRITE.size });
  assert.deepEqual(Object.keys(world.YARD_DECORATIONS).sort(), shop.DECORATIONS.map((d) => d.id).sort());
  // 데스크톱 콩룡 방(280px = 140wp) 안에 소품이 걸쳐 보이도록 가운데 가까이에 둔다.
  const half = 280 / world.YARD_SCALE / 2;
  for (const [id, spot] of Object.entries(world.YARD_DECORATIONS)) {
    assert.ok(Math.abs(spot.x) < half, `${id} sits inside the desktop room`);
    assert.ok(spot.feet + world.DECORATION_SPRITES[id as keyof typeof world.DECORATION_SPRITES].h <= 128, `${id} fits under the 256px ceiling`);
  }
  assert.ok(Math.abs(world.YARD_FIXED.house.x) < half);
  assert.equal(Number.isInteger(world.YARD_SCALE) && Number.isInteger(world.YARD_CHARACTER_SCALE), true, "whole-pixel scales keep dots crisp");

  // 한국 시간 기준 하루의 빛: 새벽 5~7시, 낮 7~17시, 노을 17~19시, 밤 19~5시
  const kst = (h: number, m = 0) => Date.UTC(2026, 11, 15, h - 9, m);
  const phases: [number, number, string][] = [
    [0, 0, "night"],
    [4, 59, "night"],
    [5, 0, "dawn"],
    [6, 59, "dawn"],
    [7, 0, "day"],
    [16, 59, "day"],
    [17, 0, "sunset"],
    [18, 59, "sunset"],
    [19, 0, "night"],
    [23, 59, "night"],
  ];
  for (const [h, m, phase] of phases) assert.equal(world.dayPhaseAt(kst(h, m)), phase, `${h}:${m} KST`);
  assert.equal(world.dayPhaseAt(Number.NaN), "day", "a broken clock falls back to the epoch (09:00 KST)");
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

  // 소품은 한 번만 사고, 사자마자 마당에 놓인다.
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

  // 간식 먹이기: 경험치가 오르고, 가진 개수만큼만 먹일 수 있다.
  const before = getCompanionSnapshot(user.id).xp;
  const fed = feedTreat(user.id, "apple");
  assert.equal(fed.ok, true);
  if (fed.ok) {
    assert.equal(fed.remaining, 2);
    assert.equal(fed.growth.gainedXp, 6);
    assert.equal(fed.growth.previousXp, before);
    assert.equal(fed.growth.totalXp, before + 6);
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

  // 알에서 바로 별사탕을 먹으면 레벨이 오르고 새 모습으로 자란다.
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
    assert.equal(hatch.growth.previousXp, 0);
    assert.equal(hatch.growth.totalXp, 170);
    assert.equal(hatch.growth.leveledUp, true);
    assert.equal(hatch.growth.level, 5);
    assert.equal(hatch.growth.evolved, true);
    assert.equal(hatch.growth.stage, 2);
    assert.equal(hatch.growth.stageName, "아기 콩룡");
  }
  const eggSnap = getCompanionSnapshot(egg.id);
  assert.equal(eggSnap.xp, 170);
  assert.equal(eggSnap.stage, 2);
  const unlocks = JSON.parse(get<{ unlocks_json: string }>("SELECT unlocks_json FROM character_state WHERE user_id = ?", egg.id)!.unlocks_json);
  assert.ok(unlocks.includes("stage:2"));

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
