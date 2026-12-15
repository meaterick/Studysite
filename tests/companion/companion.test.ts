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
  assert.equal(r1.characterId, "kongryong");

  const dup = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(dup.awarded, false);
  assert.equal(dup.xpDelta, 0);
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
  assert.deepEqual(hatch.snacks, [{ kind: "check_pass", xp: 10 }]);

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
  assert.deepEqual(reward.snacks, [
    { kind: "check_pass", xp: REWARD_XP.check_pass },
    { kind: "module_milestone", xp: REWARD_XP.module_milestone },
  ]);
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
