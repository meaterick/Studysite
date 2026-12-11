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

test("companion stages evolve deterministically at XP thresholds", async () => {
  const { getCompanionDefinition } = await import("../../src/lib/companion/catalog");
  const { stageForXp, xpProgressInStage } = await import("../../src/lib/companion/rules");
  const def = getCompanionDefinition("core-bot");
  assert.equal(def.stages.length, 5);
  assert.equal(stageForXp(def, 0).stage, 1);
  assert.equal(stageForXp(def, 59).stage, 1);
  assert.equal(stageForXp(def, 60).stage, 2);
  assert.equal(stageForXp(def, 180).stage, 3);
  assert.equal(stageForXp(def, 400).stage, 4);
  assert.equal(stageForXp(def, 800).stage, 5);
  assert.equal(xpProgressInStage(def, 900).pct, 100);
});

test("grantCompanionReward is strictly idempotent, accumulates field affinity, and cascades on user deletion", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const {
    getCompanionSnapshot,
    grantCompanionReward,
    touchFieldActivity,
    setFieldPinned,
    getUserFields,
  } = await import("../../src/lib/companion/engine");

  // Seed an admin first so pixel-learner is a normal member that can be deleted without tripping LAST_ADMIN.
  await findOrCreateGoogleUser({
    email: "admin-seed@example.com",
    subject: "sub-admin-seed",
    name: "관리자",
  });
  const user = await findOrCreateGoogleUser({
    email: "pixel-learner@example.com",
    subject: "sub-pixel-1",
    name: "픽셀학습자",
  });

  const initial = getCompanionSnapshot(user.id);
  assert.equal(initial.xp, 0);
  assert.equal(initial.stage, 1);

  // First grant awards XP
  const r1 = grantCompanionReward(user.id, {
    sourceKind: "lab_pass",
    sourceId: "binary-fixed-width-bits/ex1",
    fieldSlug: "embedded",
  });
  assert.equal(r1.awarded, true);
  assert.equal(r1.xpDelta, REWARD_XP.lab_pass);
  assert.equal(r1.totalXp, 35);
  assert.equal(r1.stage, 1);
  assert.equal(r1.leveledUp, false);

  // Duplicate retry for same (user, sourceKind, sourceId) must NOT grant XP again
  const dup = grantCompanionReward(user.id, {
    sourceKind: "lab_pass",
    sourceId: "binary-fixed-width-bits/ex1",
    fieldSlug: "embedded",
  });
  assert.equal(dup.awarded, false);
  assert.equal(dup.xpDelta, 0);
  assert.equal(dup.totalXp, 35);

  // Crossing Stage 2 threshold (60 XP) triggers leveledUp
  const r2 = grantCompanionReward(user.id, {
    sourceKind: "lab_pass",
    sourceId: "mmio-registers-volatile/ex1",
    fieldSlug: "embedded",
  });
  assert.equal(r2.awarded, true);
  assert.equal(r2.totalXp, 70);
  assert.equal(r2.stage, 2);
  assert.equal(r2.previousStage, 1);
  assert.equal(r2.leveledUp, true);

  // Cross-field affinity accumulates cleanly
  const r3 = grantCompanionReward(user.id, {
    sourceKind: "check_pass",
    sourceId: "electric-charge:c1",
    fieldSlug: "electromagnetism",
  });
  assert.equal(r3.totalXp, 80);

  const snap = getCompanionSnapshot(user.id);
  assert.equal(snap.xp, 80);
  assert.equal(snap.stage, 2);
  assert.equal(snap.fieldAffinity.embedded, 70);
  assert.equal(snap.fieldAffinity.electromagnetism, 10);
  assert.equal(snap.recentRewards.length, 3);

  // User fields pinning & activity tracking
  touchFieldActivity(user.id, "embedded", "binary-fixed-width-bits");
  setFieldPinned(user.id, "python", true);
  let fields = getUserFields(user.id);
  assert.equal(fields.length, 2);
  assert.ok(fields.some((f) => f.fieldSlug === "embedded" && f.lastLesson === "binary-fixed-width-bits" && f.pinned));
  setFieldPinned(user.id, "python", false);
  fields = getUserFields(user.id);
  assert.ok(fields.some((f) => f.fieldSlug === "python" && !f.pinned));

  // Deleting user cascades all companion & user_fields rows cleanly
  await deleteUser(user.id);
  const afterDel = getCompanionSnapshot(user.id);
  assert.equal(afterDel.xp, 0);
  assert.equal(afterDel.recentRewards.length, 0);
  assert.equal(getUserFields(user.id).length, 0);
});
