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

test("the sprout bean grows through six stages at level thresholds and ships matching sprite sheets", async () => {
  const { getCompanionDefinition, SPRITE_SHEET, DEFAULT_CHARACTER_ID, bodyLift } = await import("../../src/lib/companion/catalog");
  const { stageForXp, growthFor, SNACK_SPRITE } = await import("../../src/lib/companion/rules");
  const def = getCompanionDefinition();
  assert.equal(def.id, DEFAULT_CHARACTER_ID);
  assert.equal(def.stages.length, 6);
  assert.equal(def.stages[0].minLevel, 1);
  for (let i = 1; i < def.stages.length; i++) {
    assert.ok(def.stages[i].minLevel > def.stages[i - 1].minLevel, "stage thresholds strictly increase");
    assert.equal(def.stages[i].stage, i + 1);
  }

  // 씨앗(1) → 아기(Lv.3, 40 XP) → 꼬마(Lv.7) → 학생(Lv.13) → 박사(Lv.21) → 별빛(Lv.36)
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
  assert.equal(def.id, "kongi");
  assert.equal(getCompanionDefinition("core-bot").id, "kongi");
  assert.equal(getCompanionDefinition("kongryong").id, "kongi");
  assert.equal(getCompanionDefinition("no-such-character").id, "kongi");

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

    // 화면이 말풍선 높이와 누르는 자리에 쓰는 몸 크기가 그림과 같다(기본 표정 네 프레임의 불투명한 화소, 반투명 그림자는 뺀다).
    const alpha = pngAlpha(file);
    const F = SPRITE_SHEET.frameSize;
    let top = F;
    let half = 0;
    for (let f = 0; f < SPRITE_SHEET.framesPerRow; f++) {
      for (let y = 0; y < F; y++) {
        for (let x = 0; x < F; x++) {
          if (alpha(f * F + x, SPRITE_SHEET.rows.idle * F + y) !== 255) continue;
          top = Math.min(top, y);
          half = Math.max(half, F / 2 - x, x + 1 - F / 2);
        }
      }
    }
    assert.deepEqual(s.body, { width: half * 2, height: F - top }, `${s.name} body size matches its sprite`);
    if (s.stage > 1) assert.ok(s.body.height > def.stages[s.stage - 2].body.height, "each stage grows taller");
  }
  assert.equal(bodyLift({ height: 11 }), 9, "a small seed is lifted to the middle of its frame");
  assert.equal(bodyLift({ height: 30 }), 0);
  assert.equal(bodyLift(undefined), 0, "values from an older server lift nothing");
  assert.deepEqual(pngSize(path.join(process.cwd(), "public", SNACK_SPRITE.url)), {
    width: SNACK_SPRITE.size * SNACK_SPRITE.count,
    height: SNACK_SPRITE.size,
  });
});

test("Korean particles, nicknames and lines read naturally", async () => {
  const { josa, evolutionMessage, sanitizeNickname, companionGreeting, pokeLine, POKE_COMBO, NICKNAME_MAX, REWARD_KINDS, REWARD_SNACK } =
    await import("../../src/lib/companion/rules");

  assert.equal(josa("콩이", "이/가"), "콩이가");
  assert.equal(josa("새싹콩", "이/가"), "새싹콩이");
  assert.equal(josa("콩이", "와/과"), "콩이와");
  assert.equal(josa("학생 새싹콩", "와/과"), "학생 새싹콩과");
  assert.equal(josa("별빛 새싹콩", "(으)로"), "별빛 새싹콩으로");
  assert.equal(josa("꼼지락 씨앗", "(으)로"), "꼼지락 씨앗으로");
  assert.equal(josa("콩알", "(으)로"), "콩알로");
  assert.equal(josa("콩이", "이에요/예요"), "콩이예요");
  assert.equal(josa("뭉실", "이에요/예요"), "뭉실이에요");
  assert.equal(josa("Bean", "은/는"), "Bean은");
  assert.equal(josa("Kong3", "을/를"), "Kong3을");
  assert.equal(josa("Kong2", "을/를"), "Kong2를");
  assert.equal(josa("초코칩♥", "은/는"), "초코칩♥은", "trailing symbols are not read aloud");
  assert.equal(josa("콩이★", "이/가"), "콩이★가");
  assert.equal(evolutionMessage("콩이", "아기 새싹콩"), "콩이가 아기 새싹콩으로 자랐어요!");
  assert.equal(evolutionMessage("별님", "꼬마 새싹콩"), "별님이 꼬마 새싹콩으로 자랐어요!");

  assert.equal(sanitizeNickname("  콩   이  "), "콩 이");
  assert.equal(sanitizeNickname("<b>콩이</b>"), "b콩이b");
  assert.equal(sanitizeNickname("콩​이‮"), "콩이");
  assert.equal(sanitizeNickname("뭉치♥"), "뭉치♥");
  assert.equal(Array.from(sanitizeNickname("가".repeat(40))).length, NICKNAME_MAX);
  assert.equal(sanitizeNickname(42), "");
  assert.equal(sanitizeNickname(undefined), "");

  assert.match(companionGreeting({ stage: 3, xp: 500, sleepy: true }), /쿨쿨/);
  assert.match(companionGreeting({ stage: 1, xp: 0 }), /작은 씨앗/);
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
  assert.equal(initial.view.stageName, "꼼지락 씨앗");
  assert.equal(initial.customNickname, "");
  assert.equal(initial.sleepy, false, "a brand-new learner is not asleep");

  const r1 = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(r1.awarded, true);
  assert.equal(r1.xpDelta, REWARD_XP.lab_pass);
  assert.equal(r1.previousXp, 0);
  assert.equal(r1.totalXp, 35);
  assert.equal(r1.coins, 20, "a lab pass also pays 20 coins");
  assert.equal(r1.characterId, "kongi");

  const dup = grantCompanionReward(user.id, { sourceKind: "lab_pass", sourceId: "binary-fixed-width-bits/ex1", fieldSlug: "embedded" });
  assert.equal(dup.awarded, false);
  assert.equal(dup.xpDelta, 0);
  assert.equal(dup.coins, 0, "a repeat solve pays nothing");
  assert.equal(dup.totalXp, 35);

  // 35 XP(Lv.2) + 쿠키 10 = 45 XP(Lv.3): 씨앗에서 새싹이 돋아 아기 새싹콩이 된다.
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
  assert.equal(hatch.stageName, "아기 새싹콩");
  assert.match(hatch.spriteUrl, /kongi\/stage-2\.png$/);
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
  assert.equal(snap.view.stageName, "아기 새싹콩");
  assert.equal(snap.fieldAffinity.embedded, 35);
  assert.equal(snap.fieldAffinity.electromagnetism, 10);
  assert.equal(snap.recentRewards.length, 2);
  assert.equal(snap.recentRewards[0].sourceKind, "check_pass");
  assert.ok(snap.lastActiveAt, "last activity is recorded");

  // 오래 쉬면 낮잠을 잔다(경험치는 그대로).
  const later = getCompanionSnapshot(user.id, Date.now() + SLEEP_AFTER_MS + 60_000);
  assert.equal(later.sleepy, true);
  assert.equal(later.xp, 45);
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

  // 예전 캐릭터(core-bot)로 저장된 행은 경험치를 그대로 두고 지금 캐릭터(새싹콩)로 이어진다.
  const legacy = await findOrCreateGoogleUser({ email: "legacy-learner@example.com", subject: "sub-legacy-1", name: "옛학습자" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
     VALUES (?, 'core-bot', 400, 4, '{"python":400}', '{}', '[]', ?)`,
    legacy.id,
    new Date().toISOString()
  );
  const legacySnap = getCompanionSnapshot(legacy.id);
  assert.equal(legacySnap.characterId, "kongi");
  assert.equal(legacySnap.xp, 400);
  assert.equal(legacySnap.level, 7);
  assert.equal(legacySnap.stage, 3);
  assert.equal(legacySnap.view.stageName, "꼬마 새싹콩");
  grantCompanionReward(legacy.id, { sourceKind: "check_pass", sourceId: "legacy:c1", fieldSlug: "python" });
  const { get } = await import("../../src/lib/db");
  assert.equal(get<{ character_id: string }>("SELECT character_id FROM character_state WHERE user_id = ?", legacy.id)?.character_id, "kongi");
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

test("the study town grows with the companion, raises field buildings and follows Korean seasons", async () => {
  const town = await import("../../src/lib/companion/town");
  const world = await import("../../src/lib/companion/world");
  const { getCompanionDefinition } = await import("../../src/lib/companion/catalog");
  const { MAX_LEVEL } = await import("../../src/lib/companion/rules");
  const { FIELDS } = await import("../../src/content/catalog");
  const pub = (url: string) => path.join(process.cwd(), "public", url);

  // 그림 시트 크기 = 한 칸 크기 × 칸 수(주민 시트는 콩 다섯 줄)
  for (const [id, sp] of Object.entries(town.TOWN_SPRITES)) {
    const rows = id === "villagers" ? town.BEAN_KINDS : 1;
    assert.deepEqual(pngSize(pub(sp.url)), { width: sp.w * sp.frames, height: sp.h * rows }, sp.url);
  }
  assert.equal(town.TOWN_SPRITES.villagers.frames, town.VILLAGER_FRAMES.length);
  assert.equal(Number.isInteger(town.TOWN_SCALE), true, "whole-pixel scale keeps dots crisp");

  // 마을 단계는 콩이의 여섯 모습과 같은 레벨에서 바뀌고, 분야마다 건물이 하나씩 있다.
  const def = getCompanionDefinition();
  assert.deepEqual(town.TOWN_TIERS.map((t) => t.minLevel), def.stages.map((st) => st.minLevel));
  assert.deepEqual([...town.FIELD_ORDER].sort(), FIELDS.map((f) => f.slug).sort());
  assert.equal(town.tierForLevel(1).name, "모닥불 야영지");
  assert.equal(town.tierForLevel(36).tier, 6);
  assert.deepEqual(town.nextUnlock(1), { level: 2, names: ["장작더미"] });
  assert.equal(town.nextUnlock(MAX_LEVEL), null);
  assert.deepEqual(town.unlocksAt(2), ["장작더미"]);
  assert.deepEqual(town.unlocksAt(4), ["우물"]);
  assert.deepEqual(town.unlocksAt(7), ["분홍 지붕 집", "마을 게시판"]);
  assert.deepEqual(town.unlocksAt(10), []);

  // 정보 상자의 진행 막대 하나가 다음 레벨에 생기는 일(새 모습이 먼저, 그다음 마을)을 알려 준다.
  const label = (level: number, nextStageName?: string, nextStageLevel?: number) =>
    town.nextLevelLabel({ level, isMaxLevel: level >= MAX_LEVEL, nextStageName, nextStageLevel });
  assert.equal(label(1, "아기 새싹콩", 3), "Lv.2 · 장작더미가 생겨요");
  assert.equal(label(2, "아기 새싹콩", 3), "Lv.3 · 아기 새싹콩으로 자라요");
  assert.equal(label(3, "꼬마 새싹콩", 7), "Lv.4 · 우물이 생겨요");
  assert.equal(label(6, "꼬마 새싹콩", 7), "Lv.7 · 꼬마 새싹콩으로 자라요", "growing up wins over new buildings");
  assert.equal(label(9, "학생 새싹콩", 13), "Lv.10까지");
  assert.equal(label(MAX_LEVEL - 1), `Lv.${MAX_LEVEL}까지`);
  assert.equal(label(MAX_LEVEL), "최고 레벨이에요!");

  const kst = (y: number, mo: number, d: number, h = 12) => Date.UTC(y, mo - 1, d, h - 9);
  const allDecor = { flowers: true, mushrooms: true, fence: true, bench: true, lamp: true, pond: true, swing: true, telescope: true, balloon: true };
  const plan = (level: number, affinity: Record<string, number> = {}, extra: Partial<Parameters<typeof town.planTown>[0]> = {}) =>
    town.planTown({ level, affinity, placed: {}, theme: "meadow", now: kst(2026, 12, 15), seed: 77, ...extra });

  // 레벨이 오르면 건물·주민은 줄지 않고 늘어난다(무처벌). 건물끼리 겹치지 않고, 모든 그림이 바닥선(상자 윗변) 위 마을 안에 있다.
  // 주민은 건물 앞, 울타리·꽃밭·덤불 뒤에 선다.
  const everyField = Object.fromEntries(town.FIELD_ORDER.map((f, i) => [f, i % 2 === 0 ? 500 : 0]));
  let last = { buildings: 0, population: 0, width: 0, height: 0 };
  for (let level = 1; level <= MAX_LEVEL; level++) {
    const p = plan(level, everyField, { placed: allDecor });
    assert.ok(p.buildings >= last.buildings, `Lv.${level} keeps every building`);
    assert.ok(p.population >= last.population, `Lv.${level} keeps every villager`);
    assert.ok(p.width >= last.width && p.width % 2 === 0, `Lv.${level} width`);
    assert.ok(p.height >= last.height, `Lv.${level} height`);
    last = p;
    const row = p.props.filter((x) => x.z === 60 || x.z === 62);
    const spans = row.map((x) => [x.x, x.x + town.TOWN_SPRITES[x.sprite].w, x.id] as const).sort((a, b) => a[0] - b[0]);
    spans.forEach((sp, i) => i > 0 && assert.ok(sp[0] >= spans[i - 1][1], `Lv.${level}: ${sp[2]} overlaps ${spans[i - 1][2]}`));
    for (const x of p.props) {
      const sp = town.TOWN_SPRITES[x.sprite];
      assert.ok(x.x >= -p.width / 2 && x.x + sp.w <= p.width / 2, `Lv.${level}: ${x.id} inside the town`);
      assert.ok(x.y >= 0 && x.y + sp.h <= p.height, `Lv.${level}: ${x.id} stands on the baseline under the top`);
      if (x.building) assert.ok(x.z < town.VILLAGER_Z, `Lv.${level}: villagers walk in front of ${x.id}`);
      if (/^(bush|flowers|fence|mushroom)/.test(x.id)) assert.ok(x.z > town.VILLAGER_Z, `Lv.${level}: ${x.id} stands in front of villagers`);
    }
    assert.equal(p.villagers.length, p.population);
    assert.ok(p.population <= town.MAX_VILLAGERS);
    for (const v of p.villagers) {
      assert.ok(p.pois[v.job], `Lv.${level}: ${v.name} has a job`);
      assert.ok(Math.abs(v.x) < p.width / 2 && Math.abs(v.homeX) < p.width / 2, `Lv.${level}: ${v.name} lives in the town`);
    }
    for (const poi of p.pois) assert.ok(Math.abs(poi.x) < p.width / 2 && (poi.y ?? 0) >= 0, `Lv.${level}: ${poi.label} spot`);
    assert.equal(new Set(p.villagers.map((v) => v.name)).size, p.villagers.length, "villager names are unique");
  }
  assert.equal(plan(1).population, 2);
  assert.equal(plan(1).props.filter((x) => x.building).length, 1, "a lone tent by the campfire");
  assert.ok(plan(36).props.some((x) => x.id === "castle"));
  assert.ok(!plan(35).props.some((x) => x.id === "castle"));
  assert.deepEqual(plan(20, { python: 1 }), plan(20, { python: 1 }), "the same input draws the same town");

  // 분야 건물은 그 분야를 60 XP 넘게 공부해야 세워진다.
  const almost = plan(5, { python: town.FIELD_BUILDING_XP - 1 });
  assert.equal(almost.fields.find((f) => f.field === "python")?.built, false);
  const built = plan(5, { python: town.FIELD_BUILDING_XP, math: 9999 });
  assert.equal(built.fields.find((f) => f.field === "python")?.built, true);
  assert.equal(typeof built.fields.find((f) => f.field === "math")?.door, "number");
  assert.ok(built.pois.some((x) => x.kind === "study" && x.field === "python"));
  assert.ok(built.props.some((x) => x.sprite === "clocktower"));

  // 상점 소품은 놓은 것만 마을에 그린다.
  assert.equal(plan(10).props.some((x) => x.sprite.startsWith("deco-")), false);
  const decorated = plan(10, {}, { placed: allDecor });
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
  assert.equal(plan(9).night, false);
  const night = plan(9, {}, { now: kst(2026, 12, 15, 22) });
  assert.equal(night.night, true);
  assert.ok(night.props.some((x) => x.lit), "lit windows at night");
  assert.ok(night.villagers.some((v) => v.nightOwl), "a night owl stays by the fire");
  assert.equal(plan(9, {}, { theme: "snow", now: kst(2026, 7, 1) }).props.find((x) => x.id === "hut-1")?.frame, 1, "snowy roofs in winter");

  // 주민의 말은 조사까지 자연스럽다.
  const p3 = plan(3, { python: 20 });
  const ctx = { plan: p3, nickname: "콩이", fieldTitles: { python: "파이썬" } };
  for (let i = 0; i < 40; i++) assert.ok(town.villagerLine(ctx, p3.villagers[0], i / 40).length > 0);
  assert.ok(town.villagerLine(ctx, p3.villagers[0], 7).length > 0, "rolls out of range stay in the list");
  assert.ok(
    Array.from({ length: 40 }, (_, i) => town.villagerLine(ctx, p3.villagers[0], i / 40)).includes("Lv.4가 되면 우물이 생긴대요!"),
    "villagers tell what comes next"
  );
  const big = plan(36, everyField, { placed: allDecor });
  for (const v of big.villagers) {
    for (let i = 0; i < 20; i++) {
      const said = town.villagerLine({ plan: big, nickname: "콩이", fieldTitles: {} }, v, i / 20);
      assert.ok(said.length > 0 && !said.includes("undefined"), `${v.name}: ${said}`);
    }
  }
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

  // 씨앗에서 바로 별사탕을 먹으면 레벨이 오르고 새 모습으로 자란다.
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
    assert.equal(hatch.growth.stageName, "아기 새싹콩");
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
