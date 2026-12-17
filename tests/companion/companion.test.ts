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

test("the build schedule: the first right answer lights the campfire, projects never get closer together, the curriculum reaches space", async () => {
  const town = await import("../../src/lib/companion/town");
  const { REWARD_XP, XP_PER_UNIT, RESOURCES, resourceTotal } = await import("../../src/lib/companion/rules");
  const { FIELDS } = await import("../../src/content/catalog");
  const order = town.BUILD_ORDER;

  assert.equal(new Set(order.map((p) => p.key)).size, order.length, "project keys are unique");
  assert.equal(order[0].key, "campfire", "the wild has nothing built: the campfire comes first");
  assert.equal(order[0].at, REWARD_XP.check_pass, "the first right answer lights the campfire");
  assert.equal(order[order.length - 1].key, "rocket", "the last project is the starlight rocket");
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i].at > order[i - 1].at, `${order[i].key} completes after ${order[i - 1].key}`);
    const gap = order[i].at - order[i - 1].at;
    const before = order[i - 1].at - (order[i - 2]?.at ?? 0);
    assert.ok(gap >= before, `${order[i].key} takes at least as long as ${order[i - 1].key} (few problems at first, longer later)`);
  }
  assert.deepEqual(
    order.filter((p) => p.tier).map((p) => p.tier),
    [2, 3, 4, 5, 6, 7, 8, 9],
    "each new era arrives with exactly one project, in order"
  );
  assert.deepEqual(town.TOWN_TIERS.map((t) => t.tier), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(
    town.TOWN_TIERS.map((t) => t.name),
    ["야생 숲", "원시 시대", "농경 시대", "마을 시대", "읍내 시대", "왕국 시대", "학문 시대", "기계 시대", "우주 시대"]
  );

  // 자원 장부: 건물마다 드는 자원(나무·돌·식량)의 합은 그 건물을 짓는 XP를 XP_PER_UNIT으로 나눈 일손 수와 같다.
  let prevAt = 0;
  for (const p of order) {
    assert.equal((p.at - prevAt) % XP_PER_UNIT, 0, `${p.key} is built in whole units of work`);
    assert.equal(resourceTotal(p.cost), (p.at - prevAt) / XP_PER_UNIT, `${p.key} costs one resource per ${XP_PER_UNIT} XP`);
    for (const r of RESOURCES) assert.ok(Number.isInteger(p.cost[r]) && p.cost[r] >= 0, `${p.key} ${r}`);
    prevAt = p.at;
  }
  const costOf = (key: string) => order.find((p) => p.key === key)!.cost;
  assert.deepEqual(costOf("campfire"), { wood: 2, stone: 0, food: 0 }, "the first right answer brings two logs: a campfire");
  assert.deepEqual(costOf("tent"), { wood: 3, stone: 0, food: 1 });
  assert.deepEqual(costOf("beanfield"), { wood: 3, stone: 0, food: 4 }, "a field needs seeds (food) more than wood");
  assert.deepEqual(costOf("hut-1"), { wood: 4, stone: 2, food: 2 });
  assert.ok(costOf("well").stone > costOf("well").wood, "a well is mostly stone");
  assert.ok(costOf("castle").stone > costOf("castle").wood + costOf("castle").food, "a castle is mostly stone");
  // 일손은 가장 많이 모자란 자원부터 채운다: 천막(나무 3·식량 1)은 나무 → 식량 → 나무 → 나무
  const tent = costOf("tent");
  const steps = [1, 2, 3, 4].map((k) => town.allocate(tent, k));
  assert.deepEqual(steps, [
    { wood: 1, stone: 0, food: 0 },
    { wood: 1, stone: 0, food: 1 },
    { wood: 2, stone: 0, food: 1 },
    { wood: 3, stone: 0, food: 1 },
  ]);
  assert.deepEqual(town.allocate(tent, 99), tent, "never more than the building needs");
  assert.deepEqual(town.allocate(tent, -2), { wood: 0, stone: 0, food: 0 });

  // 커리큘럼을 다 마치면 별빛 로켓까지 다 만들 수 있다.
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
  assert.ok(order[order.length - 1].at <= curriculum, `the rocket (${order[order.length - 1].at} XP) fits in the curriculum (${curriculum} XP)`);

  const start = town.townProgress(0);
  assert.equal(start.built, 0);
  assert.equal(start.current?.key, "campfire");
  assert.equal(start.pct, 0);
  assert.equal(start.xpLeft, 10);
  assert.deepEqual(start.have, { wood: 0, stone: 0, food: 0 });
  assert.equal(start.tier.name, "야생 숲");
  assert.equal(start.nextTier?.name, "원시 시대");
  assert.equal(town.townProgress(9).pct, 90);
  assert.deepEqual(town.townProgress(9).have, { wood: 1, stone: 0, food: 0 }, "one log is already on the pile");
  const camp = town.townProgress(10);
  assert.equal(camp.built, 1);
  assert.equal(camp.tier.name, "원시 시대");
  assert.equal(camp.current?.key, "tent");
  assert.equal(camp.startXp, 10);
  assert.equal(camp.xpLeft, 20);
  assert.equal(town.townProgress(20).pct, 50);
  assert.deepEqual(town.resourceNeeds(town.townProgress(20)), [
    { res: "wood", name: "나무", have: 1, need: 3 },
    { res: "food", name: "식량", have: 1, need: 1 },
  ]);
  assert.equal(town.missingText(town.townProgress(20)), "나무 2");
  assert.equal(town.missingText(town.townProgress(1e9)), "");
  for (const p of order) {
    const almost = town.townProgress(p.at - 1);
    assert.equal(almost.current, p, `${p.key} is still going up one XP before`);
    assert.ok(almost.pct < 100, `${p.key} never shows 100% before it is done`);
    assert.ok(town.missingText(almost).length > 0, `${p.key} still needs something one XP before`);
  }
  assert.equal(town.townProgress(110).tier.name, "농경 시대");
  assert.equal(town.townProgress(27000 - 1).tier.name, "우주 시대");
  const done = town.townProgress(1e9);
  assert.equal(done.current, null);
  assert.equal(done.built, order.length);
  assert.equal(done.pct, 100);
  assert.equal(done.xpLeft, 0);
  assert.equal(done.tier.tier, 9);
  assert.equal(done.nextTier, null);
  for (const bad of [-50, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(town.townProgress(bad).xp, 0, String(bad));

  // 모닥불은 "짓지" 않고 "피운다". 천막은 "친다".
  assert.equal(town.buildLabel(start), "문제를 맞히면 모닥불을 피워요");
  assert.equal(town.buildLabel(start, true), "모닥불 피우는 중", "while 콩이 is out chopping, the campfire is already on its way");
  assert.equal(town.buildLabel(town.townProgress(5)), "모닥불 피우는 중");
  assert.equal(town.buildLabel(town.townProgress(20)), "천막 치는 중");
  assert.equal(town.buildLabel(town.townProgress(130)), "초가 오두막 짓는 중");
  assert.equal(town.buildLabel(done), "문명을 다 이뤘어요!");
  assert.equal(town.completeNews("모닥불"), "화르르! 모닥불이 타올랐어요");
  assert.equal(town.completeNews("천막"), "뚝딱! 천막 완공");
  assert.equal(town.completeNews("콩밭"), "뚝딱! 콩밭 완성");

  // 정보 상자의 "다음 할 일": 문제를 몇 개쯤 더 맞히면 무엇이 생기나(가장 흔한 확인 문제 10 XP 기준)
  assert.equal(town.problemsLeft(start), 1);
  assert.equal(town.nextStepLine(start), "문제 1개만 맞히면 모닥불을 피워요!");
  assert.equal(town.nextStepLine(town.townProgress(5)), "문제 1개만 더 맞히면 모닥불을 피워요!");
  assert.equal(town.nextStepLine(town.townProgress(10)), "문제 2개쯤 더 맞히면 천막을 쳐요");
  assert.equal(town.nextStepLine(town.townProgress(110)), "문제 4개쯤 더 맞히면 초가 오두막을 지어요");
  assert.equal(town.nextStepLine(town.townProgress(145)), "문제 1개만 더 맞히면 초가 오두막을 지어요!");
  assert.equal(town.problemsLeft(town.townProgress(7001)), 140, "1,399 XP left rounds up to whole problems");
  assert.match(town.nextStepLine(town.townProgress(7001)), /^문제 140개쯤 더 맞히면 책숲 도서관을 지어요$/);
  assert.match(town.nextStepLine(town.townProgress(0)), /맞히면/);
  assert.equal(town.nextStepLine(start, true), "맞힌 문제만큼 자원을 모으는 중이에요.", "while the solved problems' resources are on their way");
  assert.equal(town.problemsLeft(done), 0);
  assert.equal(town.nextStepLine(done), "별빛 로켓까지 다 지었어요! 남은 레슨도 이어서 공부해 봐요.");
  for (let xp = 0; xp < 27000; xp += 37) {
    const line = town.nextStepLine(town.townProgress(xp));
    assert.match(line, /^문제 [\d,]+개(만|쯤) (더 )?맞히면 .+[을를] .+요!?$/, `${xp}: ${line}`);
  }

  // 모은 자원: 자원 장부를 따라 세고, 이어 붙여도 같다(나누어 세도 합이 같다).
  assert.deepEqual(town.gatherBetween(0, 10), { wood: 2, stone: 0, food: 0 });
  assert.deepEqual(town.gatherBetween(10, 30), { wood: 3, stone: 0, food: 1 });
  assert.deepEqual(town.gatherBetween(0, 4), { wood: 0, stone: 0, food: 0 }, "less than one unit of work brings nothing yet");
  assert.deepEqual(town.gatherBetween(4, 5), { wood: 1, stone: 0, food: 0 });
  assert.deepEqual(town.gatherBetween(50, 40), { wood: 0, stone: 0, food: 0 }, "the village never shrinks");
  assert.equal(resourceTotal(town.gatherBetween(0, 27000)), 27000 / XP_PER_UNIT);
  assert.deepEqual(town.gatherBetween(27000, 27015), { wood: 1, stone: 1, food: 1 }, "after the rocket the work goes round the three resources");
  const cuts = [0, 3, 10, 37, 110, 135, 999, 5050, 7012, 26990, 27000, 28385];
  for (let i = 0; i + 2 < cuts.length; i++) {
    const [a, b, c] = [cuts[i], cuts[i + 1], cuts[i + 2]];
    const whole = town.gatherBetween(a, c);
    const parts = [town.gatherBetween(a, b), town.gatherBetween(b, c)];
    for (const r of RESOURCES) assert.equal(whole[r], parts[0][r] + parts[1][r], `${a}→${b}→${c} ${r}`);
  }
  assert.equal(town.hasFarm(109), false);
  assert.equal(town.hasFarm(110), true, "food comes from the beanfield once it is dug");

  // 숲에 다녀오는 일: 보상 하나로 나무와 식량을 모았으면 일 둘이 되고, 일마다 나눠 가진 XP를 합치면 보상의 XP다.
  const rewards = [
    { id: "a", kind: "check_pass" as const, field: "python", xp: 10 },
    { id: "b", kind: "lab_pass" as const, field: "math", xp: 35 },
  ];
  const trips = town.tripsFor(rewards, 45);
  assert.deepEqual(
    trips.map((t) => [t.id, t.res, t.units, t.xp, t.kind, t.field]),
    [
      ["a:wood", "wood", 2, 10, "check_pass", "python"],
      ["b:wood", "wood", 6, 30, "lab_pass", "math"],
      ["b:food", "food", 1, 5, "lab_pass", "math"],
    ]
  );
  assert.equal(trips.reduce((n, t) => n + t.xp, 0), 45);
  // 이미 지은 마을 위에 쌓인 보상: 지금 XP에서 거꾸로 센다(콩밭이 있으면 식량은 콩밭에서 거둔다)
  const later = town.tripsFor([{ id: "c", kind: "predict_pass", field: "data", xp: 15 }], 140);
  assert.deepEqual(
    later.map((t) => [t.res, t.units]),
    Object.entries(town.gatherBetween(125, 140)).filter(([, n]) => n > 0)
  );
  assert.equal(later.reduce((n, t) => n + t.xp, 0), 15);
  const crumbs = town.tripsFor([{ id: "d", kind: "check_pass", field: "data", xp: 2 }], 12);
  assert.deepEqual(crumbs.map((t) => [t.id, t.units, t.xp]), [["d", 0, 2]], "a reward that finishes no unit still goes out once");
  assert.deepEqual(town.tripsFor([], 500), []);

  const fire = town.townChange(0, 10);
  assert.deepEqual(fire.completed, ["모닥불"]);
  assert.equal(fire.tierUp?.name, "원시 시대");
  assert.equal(fire.gainedXp, 10);
  assert.deepEqual(fire.got, { wood: 2, stone: 0, food: 0 });
  assert.equal(fire.friends, 0, "nobody moves in until there is a tent");
  const tentUp = town.townChange(25, 35);
  assert.deepEqual(tentUp.completed, ["천막"]);
  assert.equal(tentUp.friends, 1, "the tent brings the first friend");
  assert.equal(tentUp.tierUp, null);
  const burst = town.townChange(0, 400);
  assert.deepEqual(burst.completed, ["모닥불", "천막", "통나무 의자", "장작더미", "콩밭", "초가 오두막", "우물", "초가 오두막", "마을 게시판", "분홍 지붕 집"]);
  assert.equal(burst.tierUp?.name, "마을 시대", "only the newest era is announced");
  assert.equal(burst.friends, 5);
  assert.equal(resourceTotal(burst.got), 80);
  const none = town.townChange(500, 400);
  assert.equal(none.gainedXp, 0, "the village never shrinks");
  assert.deepEqual(none.completed, []);
  assert.deepEqual(none.got, { wood: 0, stone: 0, food: 0 });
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
  assert.equal(josa("콩이네 마을", "(으)로"), "콩이네 마을로", "ㄹ takes 로");
  assert.equal(josa("책숲 도서관", "(으)로"), "책숲 도서관으로");
  assert.equal(josa("칙칙폭폭 기차역", "(으)로"), "칙칙폭폭 기차역으로");
  assert.equal(josa("별빛 연구소", "(으)로"), "별빛 연구소로");
  assert.equal(josa("콩빵집", "이/가"), "콩빵집이");
  assert.equal(josa("초가 오두막", "을/를"), "초가 오두막을");
  assert.equal(josa("이층집", "와/과"), "이층집과");
  assert.equal(josa("콩이", "와/과"), "콩이와");
  assert.equal(josa("나무", "을/를"), "나무를");
  assert.equal(josa("돌", "을/를"), "돌을");
  assert.equal(josa("콩밭", "이/가"), "콩밭이");
  assert.equal(josa("원시 시대", "이/가"), "원시 시대가");
  assert.equal(josa("우주 시대", "(으)로"), "우주 시대로");
  assert.equal(josa("나무 2 · 식량 1", "이/가"), "나무 2 · 식량 1이", "numbers are read aloud: 일이");
  assert.equal(josa("돌 1,200", "이/가"), "돌 1,200이", "…이백이");
  assert.equal(josa("나무 2", "이/가"), "나무 2가");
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
  assert.match(hello, /숲에서 나무를 베어 모닥불을 피울게요/);
  assert.match(heroGreeting({ tier: 1, xp: 0, heroName: "팥돌" }), /저는 팥돌이에요/);
  const a = heroGreeting({ tier: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" });
  assert.equal(a, heroGreeting({ tier: 4, xp: 2000, seed: 20437, topFieldTitle: "Python" }), "same day, same line");
  const lines = new Set(Array.from({ length: 8 }, (_, seed) => heroGreeting({ tier: 4, xp: 2000, seed, topFieldTitle: "Python" })));
  assert.ok(lines.size >= 3, "lines rotate day by day");
  assert.ok([...lines].some((l) => l.includes("Python")), "mentions the favourite field");
  for (let tier = 1; tier <= 9; tier++) {
    for (let seed = 0; seed < 4; seed++) assert.ok(heroGreeting({ tier, xp: 100, seed }).length > 0, `tier ${tier}`);
  }
  assert.ok(heroGreeting({ tier: 99, xp: 100, seed: 3 }).length > 0, "an unknown tier still says hello");
  assert.match(pokeLine(POKE_COMBO, 0.3), /춤/);
  assert.ok(pokeLine(1, 0.999).length > 0);
  assert.ok(pokeLine(1, 7).length > 0, "rolls out of range stay in the list");
  assert.match(wakeLine("픽셀"), /픽셀님/);
  assert.ok(!wakeLine().includes("undefined"));

  // 자원은 세 가지: 나무(나무를 벤다)·돌(바위를 캔다)·식량(열매를 따고, 콩밭이 생기면 콩을 거둔다)
  const { REWARD_KINDS, RESOURCES, RESOURCE_INFO, RESOURCE_SPRITE, gatherToast, isRewardKind, resourceSummary, resourceWords, noResources } = rules;
  assert.equal(REWARD_KINDS.length, 6);
  assert.deepEqual(RESOURCES, ["wood", "stone", "food"]);
  assert.deepEqual(
    RESOURCES.map((r) => RESOURCE_INFO[r].icon),
    Array.from({ length: RESOURCE_SPRITE.count }, (_, i) => i),
    "resource icons follow the resource order"
  );
  for (const r of RESOURCES) {
    for (const farm of [false, true]) {
      const w = resourceWords(r, farm);
      assert.match(w.errand, /러$/, `${r}: "…하러" reads as going out for it`);
      assert.match(w.got, /요$/, `${r}: the gathering news is polite`);
      assert.match(w.and, /고$/, `${r}: joins the next resource with "…고"`);
    }
  }
  assert.equal(resourceWords("food").errand, "열매를 따러");
  assert.equal(resourceWords("food", true).errand, "콩을 거두러");
  assert.equal(resourceWords("wood", true).errand, "나무를 베러");
  assert.equal(isRewardKind("lab_pass"), true);
  assert.equal(isRewardKind("__proto__"), false);
  assert.equal(gatherToast({ wood: 2, stone: 0, food: 0 }, 10, "콩이"), "콩이가 나무를 베었어요! +10 XP");
  assert.equal(gatherToast({ wood: 3, stone: 0, food: 1 }, 20, "팥돌"), "팥돌이 나무를 베고 열매를 땄어요! +20 XP");
  assert.equal(gatherToast({ wood: 1, stone: 2, food: 1 }, 20, "콩이", true), "콩이가 나무를 베고 돌을 캐고 콩을 거뒀어요! +20 XP");
  assert.equal(gatherToast({ wood: 0, stone: 1, food: 0 }, 5), "돌을 캤어요! +5 XP");
  assert.equal(gatherToast(noResources(), -3), "숲에서 일하고 왔어요! +0 XP");
  assert.equal(resourceSummary({ wood: 2, stone: 0, food: 1 }), "나무 +2 · 식량 +1");
  assert.equal(resourceSummary(noResources()), "");
  // 콩이가 숲에 나갈 때 말하는 자원 목록(조사는 마지막 수에 붙는다)
  assert.equal(rules.resourceList({ wood: 3, stone: 0, food: 2 }), "나무 3 · 식량 2");
  assert.equal(rules.resourceList(noResources()), "");
  assert.equal(rules.josa(rules.resourceList({ wood: 2, stone: 2, food: 3 }), "을/를"), "나무 2 · 돌 2 · 식량 3을");
  assert.equal(rules.josa(rules.resourceList({ wood: 8, stone: 6, food: 2 }), "을/를"), "나무 8 · 돌 6 · 식량 2를");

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

  // "키우는 법" 안내를 본 사람: 자기 마을 열쇠만 믿는다
  const { TOWN_GUIDE_COOKIE, townGuideCookie, townGuideSeen } = await import("../../src/lib/companion/townCookie");
  assert.equal(townGuideCookie(key), `${TOWN_GUIDE_COOKIE}=${key}; path=/; max-age=31536000; samesite=lax`);
  assert.equal(townGuideSeen(key, key), true);
  assert.equal(townGuideSeen("fedcba9876543210", key), false, "another learner on the same browser still gets the guide once");
  assert.equal(townGuideSeen(undefined, key), false);
  assert.equal(townGuideSeen("", key), false);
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

  // 첫 정답(10 XP = 나무 2)에 모닥불이 타오르고 야생 숲이 원시 시대가 된다.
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
  assert.equal(fire.tierUp, "원시 시대");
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
  assert.equal(workshop.tierUp, null, "the beanfield (110 XP) is still being dug");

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
  // 같은 밀리초에 쌓였으면 큰 보상이 더 나중 것: 모듈 완주 보상은 그 문제의 보상보다 늦게 숲에 다녀온다.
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

  // 오래 쉬면 콩이가 큰 나무 그늘에서 낮잠을 잔다(지은 건물과 모은 자원은 그대로).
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
  assert.equal(mayorSnap.tier, 5, "2,300 XP is the town era (the inn)");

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

test("finishing every auto-graded item of a module brings the module bonus exactly once", async () => {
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
  assert.deepEqual(reward.completed, ["모닥불", "천막", "통나무 의자", "장작더미"], "one module bonus finishes four projects at once");
  assert.equal(reward.tierUp, "원시 시대");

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

test("콩이 starts alone in the wild; chopping, mining and foraging raise a village and then a civilization", async () => {
  const town = await import("../../src/lib/companion/town");
  const { RESOURCES } = await import("../../src/lib/companion/rules");
  const { FIELDS } = await import("../../src/content/catalog");

  // 그림 시트 크기 = 한 칸 크기 × 칸 수 × 줄 수(주민 시트는 콩 다섯 줄 + 빨간 목도리 콩이 한 줄, 동물은 색깔마다 한 줄)
  assert.equal(town.VILLAGER_ROWS, town.BEAN_KINDS + 1);
  assert.equal(town.HERO_ROW, town.BEAN_KINDS);
  for (const [id, sp] of Object.entries(town.TOWN_SPRITES)) {
    const rows = id === "villagers" ? town.VILLAGER_ROWS : (sp.rows ?? 1);
    assert.deepEqual(pngSize(pub(sp.url)), { width: sp.w * sp.frames, height: sp.h * rows }, sp.url);
    const alpha = pngAlpha(pub(sp.url));
    // 칸마다 그림이 있다. 세 칸 그림(기본·눈·불빛)의 셋째 칸은 불이 켜지는 건물만 그린다(밤 검사에서 확인한다).
    for (let row = 0; row < rows; row++) {
      for (let f = 0; f < sp.frames; f++) {
        if (sp.frames === 3 && f === 2 && id !== "goods" && id !== "site-piles" && id !== "campfire") continue;
        assert.ok(opaqueIn(alpha, f * sp.w, row * sp.h, sp.w, sp.h) > 0, `${id} row ${row} frame ${f} is drawn`);
      }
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
  assert.equal(gs.frames, RESOURCES.length, "one carried good per resource (log, stone, basket)");
  assert.equal(town.TOWN_SPRITES["site-piles"].frames, RESOURCES.length, "one pile per resource at a site");
  const goodsAlpha = pngAlpha(pub(gs.url));
  for (let f = 0; f < gs.frames; f++) assert.ok(opaqueIn(goodsAlpha, f * gs.w, 0, gs.w, gs.h) > 12, `carried resource ${f}`);

  assert.deepEqual([...town.FIELD_ORDER].sort(), FIELDS.map((f) => f.slug).sort(), "every field has its own building");
  assert.deepEqual(Object.keys(town.SOURCE_KINDS).sort(), [...RESOURCES].sort());
  for (const r of RESOURCES) assert.ok(town.SOURCE_KINDS[r].length > 0, `${r} has a place to gather`);

  const plan = (xp: number, affinity: Record<string, number> = {}, extra: Partial<Parameters<typeof town.planTown>[0]> = {}) =>
    town.planTown({ xp, affinity, now: kst(2026, 12, 15), seed: 77, ...extra });
  const spriteOf = (p: { sprite: keyof typeof town.TOWN_SPRITES }) => town.TOWN_SPRITES[p.sprite];
  const station = town.BUILD_ORDER.find((p) => p.key === "station")!;
  const rocketAt = town.BUILD_ORDER.find((p) => p.key === "rocket")!.at;

  // XP가 늘면 건물·주민은 줄지 않고 늘어난다(무처벌). 건물끼리 겹치지 않고, 모든 그림이 바닥선(상자 윗변) 위 마을 안에 있다.
  // 주민은 건물·나무 앞, 울타리·꽃밭·바위·덤불·그루터기 뒤에 선다. 공사장은 늘 지금 짓는 것 하나(성벽은 양쪽 성문)다.
  // 숲에는 늘 나무와 돌(바위·큰 바위)과 식량(덤불·콩밭)이 있어 자원을 모을 수 있다.
  const everyField = Object.fromEntries(town.FIELD_ORDER.map((f, i) => [f, i % 3 === 0 ? 500 : i % 3 === 1 ? 30 : 0]));
  const steps = [...new Set([0, 1, ...town.BUILD_ORDER.flatMap((p) => [p.at - 1, p.at, p.at + Math.ceil((p.at * 0.07) | 0)]), 40000])].sort(
    (a, b) => a - b
  );
  const FRONT = /^(flowers-|fence-|tuft-|bench$|stump-|sapling-|wild-[lr]-(bush|rock|grass|boulder|flowers|mushroom|crystal)-)/;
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
      assert.equal(p.wild, xp === 0 && affinity !== everyField, `${tag}: only nature until the first resource arrives`);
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
      // 공사장 옆 자원 더미: 지금 공사에 모인 자원만 쌓인다
      const piles = p.props.filter((x) => x.sprite === "site-piles" && x.id.startsWith(`${p.progress.current?.key}-pile-`));
      if (p.progress.current && p.progress.current.place === "row") {
        assert.deepEqual(
          piles.map((x) => RESOURCES[x.frame]).sort(),
          RESOURCES.filter((r) => p.progress.have[r] > 0).sort(),
          `${tag}: the piles show what has been gathered for ${p.progress.current.key}`
        );
      }
      for (const r of RESOURCES) assert.ok(p.sources.some((s) => s.res === r), `${tag}: there is ${r} to gather`);
      assert.ok(p.sources.some((s) => s.kind === "tree"), `${tag}: there are trees to chop`);
      assert.ok(p.sources.some((s) => s.kind === "rock" || s.kind === "boulder"), `${tag}: there are stones to mine`);
      assert.equal(p.sources.some((s) => s.kind === "farm"), town.hasFarm(xp), `${tag}: the beanfield is a source once dug`);
      for (const s of p.sources) {
        assert.ok(p.props.some((x) => x.id === s.id), `${tag}: source ${s.id} is drawn`);
        if (s.overlay) assert.ok(p.props.some((x) => x.id === s.overlay && x.sprite === "berries"), `${tag}: ${s.id} has berries`);
        assert.ok(Math.abs(s.x) < p.width / 2, `${tag}: source ${s.id} is reachable`);
        assert.ok(town.SOURCE_KINDS[s.res].includes(s.kind), `${tag}: ${s.id} gives ${s.res}`);
      }
      for (const perch of p.perches) assert.ok(p.props.some((x) => x.id === perch.id && x.z < town.VILLAGER_Z), `${tag}: perch ${perch.id} is a tree`);
      for (const c of p.critters) {
        assert.ok(c.x >= c.lo && c.x <= c.hi && Math.abs(c.lo) < p.width / 2 && Math.abs(c.hi) < p.width / 2, `${tag}: ${c.id} lives in the town`);
        assert.ok(c.y >= 0 && c.y < p.height, `${tag}: ${c.id} height`);
        if (c.kind === "bird") assert.ok(p.perches.some((t) => t.id === c.perch), `${tag}: ${c.id} sits on a tree`);
      }
      assert.equal(new Set(p.critters.map((c) => c.id)).size, p.critters.length, `${tag}: critter ids are unique`);
      assert.equal(p.rails, xp >= station.at, `${tag}: rails come with the station`);
      assert.equal(p.rocket, xp >= rocketAt ? "rocket-ship" : null, `${tag}: the rocket stands ready once it is finished`);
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

  // 야생 숲: 사람이 만든 것은 하나도 없고, 큰 나무 구멍에 사는 콩이 혼자 그늘에서 쉰다. 모닥불 자리는 아직 터(설계도)뿐이다.
  const wild = plan(0);
  assert.equal(wild.wild, true);
  assert.equal(wild.tier.name, "야생 숲");
  assert.equal(wild.population, 1);
  assert.equal(wild.buildings, 0, "nothing is built in the wild");
  assert.ok(wild.props.some((x) => x.id === "bigtree"), "콩이's big tree stands from the start");
  assert.equal(wild.props.find((x) => x.id === "bigtree")?.name, "콩이의 큰 나무");
  for (const id of ["tent", "log", "signpost", "woodpile", "stump-l", "stump-r", "sapling-l", "campfire-pile-wood"]) {
    assert.ok(!wild.props.some((x) => x.id === id), `no ${id} in the wild`);
  }
  assert.deepEqual(wild.sites.map((x) => x.id), ["campfire"]);
  assert.equal(wild.props.find((x) => x.id === "campfire")?.site?.rows, 0, "only a blueprint before the first resource");
  assert.equal(wild.villagers[0].job, "bigtree-shade", "콩이 rests in the shade of the big tree");
  assert.deepEqual([...new Set(wild.sources.map((s) => s.kind))].sort(), ["boulder", "bush", "rock", "tree"], "trees, rocks, boulders and berry bushes");
  // 숲의 동물: 야생일수록 많다. 첫 토끼는 빈터 한가운데에서 논다. 겨울에는 나비·반딧불이 없다.
  const kinds = (p: ReturnType<typeof plan>) => p.critters.map((c) => c.kind);
  assert.equal(kinds(wild).filter((k) => k === "rabbit").length, 3);
  assert.ok(kinds(wild).filter((k) => k === "bird").length >= 2);
  assert.ok(!kinds(wild).includes("butterfly") && !kinds(wild).includes("firefly"), "no butterflies or fireflies in winter");
  assert.equal(wild.critters.find((c) => c.id === "rabbit-0")?.x, 18, "a rabbit plays in the clearing");
  const summer = plan(0, {}, { now: kst(2026, 7, 1) });
  assert.equal(kinds(summer).filter((k) => k === "butterfly").length, 3);
  assert.ok(!kinds(summer).includes("firefly"), "fireflies only at night");
  assert.equal(kinds(plan(0, {}, { now: kst(2026, 7, 1, 22) })).filter((k) => k === "firefly").length, 6);
  assert.ok(kinds(plan(30000)).filter((k) => k === "rabbit").length < 3, "fewer rabbits as the town grows");
  assert.equal(wild.rails, false);
  assert.equal(wild.rocket, null);
  assert.equal(wild.balloon, false);

  // 첫 나무를 베어 오면 모닥불 자리에 장작이 쌓이고 콩이가 그 곁에서 일한다(야생이 끝난다).
  const kindling = plan(5);
  assert.equal(kindling.wild, false);
  assert.equal(kindling.tier.name, "야생 숲");
  assert.ok(kindling.props.some((x) => x.id === "campfire-pile-wood"), "a pile of wood by the campfire spot");
  assert.ok(kindling.villagers[0].job.startsWith("site:campfire:"), "콩이 builds the campfire");
  // 모닥불이 타오르면 원시 시대, 천막을 치면 첫 친구가 이사 온다. 개간한 땅에 그루터기가 남는다.
  const lit = plan(10);
  assert.equal(lit.wild, false);
  assert.equal(lit.tier.name, "원시 시대");
  assert.equal(lit.props.find((x) => x.id === "campfire")?.site, undefined);
  assert.deepEqual(lit.sites.map((x) => x.id), ["tent"]);
  assert.ok(lit.props.some((x) => x.id === "stump-l") && lit.props.some((x) => x.id === "stump-r"), "stumps where trees were felled");
  assert.ok(!lit.props.some((x) => x.id.startsWith("sapling-")), "saplings come with farming");
  assert.ok(plan(110).props.some((x) => x.id === "sapling-l"), "farmers plant saplings by the stumps");
  assert.equal(plan(29).population, 1);
  assert.equal(plan(30).population, 2, "a finished tent brings the first friend");
  assert.equal(plan(30).villagers[1].hero, false);

  // 짓는 중인 오두막: 아래에서부터 60%가 올라갔고, 비계 위와 옆에서 망치질한다. 옆에는 모은 나무·돌·식량이 쌓여 있다.
  const rising = plan(134);
  assert.equal(rising.progress.current?.key, "hut-1");
  assert.deepEqual(rising.props.find((x) => x.id === "hut-1")?.site, { pct: 0.6, rows: 10, deck: 10 });
  assert.deepEqual(rising.progress.have, { wood: 2, stone: 1, food: 1 });
  assert.equal(rising.props.find((x) => x.id === "woodpile")?.building, false, "the woodpile is finished (not a house)");
  assert.equal(rising.props.find((x) => x.id === "woodpile")?.site, undefined);
  assert.ok(rising.villagers.every((v) => v.job.startsWith("site:hut-1:")), "everyone works on the hut");
  assert.ok(rising.sources.some((s) => s.kind === "farm"), "food now comes from the beanfield");
  const builtHut = plan(150).props.find((x) => x.id === "hut-1");
  assert.equal(builtHut?.site, undefined);
  assert.equal(builtHut?.building, true);
  assert.ok(!plan(150).props.some((x) => x.id.startsWith("hut-1-pile-")), "the piles are cleared away when it is finished");
  assert.ok(plan(150).population > rising.population, "a finished hut brings a new resident");
  assert.ok(plan(7000).props.some((x) => x.id === "castle" && x.building));
  assert.ok(plan(6999).props.some((x) => x.id === "castle" && x.site), "the castle is still under construction");
  assert.ok(!plan(5799).props.some((x) => x.id === "castle"), "the castle site opens after the walls");
  assert.deepEqual(plan(20, { python: 1 }), plan(20, { python: 1 }), "the same input draws the same town");

  // 문명 단계마다 생기는 것: 표지판(농경), 꽃밭(첫 오두막), 가로등·벤치(마을), 그네·연못(읍내), 망원경(왕국),
  // 도서관(학문), 기차역·철길·열기구(기계), 연구소(우주), 발사대 위 로켓(마지막)
  const has = (id: string) => (p: ReturnType<typeof plan>) => p.props.some((x) => x.id === id && !x.site);
  const grows: [number, (p: ReturnType<typeof plan>) => boolean, string][] = [
    [110, has("signpost"), "signpost"],
    [150, (p) => p.props.some((x) => x.id.startsWith("flowers-")), "flowers"],
    [360, (p) => has("bench")(p) && has("lamp-l")(p), "bench and lamps"],
    [1000, (p) => has("swing")(p) && has("pond")(p), "swing and pond"],
    [7000, has("telescope"), "telescope"],
    [8400, has("library"), "library"],
    [station.at, (p) => has("station")(p) && p.rails && p.balloon, "station, rails and balloon"],
    [24200, has("lab"), "lab"],
    [rocketAt, (p) => has("rocket")(p) && has("rocket-ship")(p) && p.rocket === "rocket-ship", "rocket"],
  ];
  for (const [at, check, what] of grows) {
    assert.equal(check(plan(at - 1)), false, `no ${what} before ${at} XP`);
    assert.equal(check(plan(at)), true, `${what} at ${at} XP`);
  }
  const ship = plan(rocketAt).props.find((x) => x.id === "rocket-ship")!;
  const pad = plan(rocketAt).props.find((x) => x.id === "rocket")!;
  assert.ok(ship.y > 0 && ship.x >= pad.x && ship.x + spriteOf(ship).w <= pad.x + spriteOf(pad).w, "the rocket stands on its launch pad");
  assert.ok(plan(rocketAt - 1).props.find((x) => x.id === "rocket-ship")?.site, "the rocket rises with its pad");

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
  assert.equal(summer.props.find((x) => x.id === "bigtree")?.frame, 1);
  assert.equal(plan(150).props.find((x) => x.id === "hut-1")?.frame, 1, "snowy roofs in winter");
  assert.equal(plan(150, {}, { now: kst(2026, 7, 1) }).props.find((x) => x.id === "hut-1")?.frame, 0);
  assert.equal(rising.props.find((x) => x.id === "hut-1")?.frame, 0, "a site has no snowy roof yet");
  assert.equal(plan(400).night, false);
  const night = plan(400, {}, { now: kst(2026, 12, 15, 22) });
  assert.equal(night.night, true);
  assert.equal(night.props.find((x) => x.id === "bigtree")?.lit, 4, "a light glows in 콩이's tree hole");
  assert.ok(night.villagers.some((v) => v.nightOwl), "a night owl stays by the fire");
  for (const x of [...night.props, ...plan(40000, everyField, { now: kst(2026, 12, 15, 22) }).props].filter((y) => y.lit !== null)) {
    const sp = spriteOf(x);
    assert.ok(opaqueIn(pngAlpha(pub(sp.url)), x.lit! * sp.w, 0, sp.w, sp.h) > 0, `${x.id} has a light to draw`);
  }

  // 콩이 이름: 큰 나무와 주민 이름에 쓰이고, 같은 이름의 친구는 생기지 않는다.
  const named = plan(40000, everyField, { heroName: "완두" });
  assert.equal(named.villagers[0].name, "완두");
  assert.equal(named.props.find((x) => x.id === "bigtree")?.name, "완두의 큰 나무");
  assert.equal(named.villagers.filter((v) => v.name === "완두").length, 1, "no friend borrows 콩이's name");
  assert.equal(plan(0, {}, { heroName: "   " }).villagers[0].name, "콩이");

  // 주민의 말은 조사까지 자연스럽고, 지금 짓는 건물에 모자란 자원을 알려 준다. 모닥불은 "피운다".
  const ctx = { plan: rising, villageName: "콩이네 마을", heroName: "콩이", fieldTitles: { python: "파이썬" } };
  const heard = (c: typeof ctx, v: (typeof rising.villagers)[number]) => new Set(Array.from({ length: 80 }, (_, i) => town.villagerLine(c, v, i / 80)));
  const heroSaid = heard(ctx, rising.villagers[0]);
  const friendSaid = heard(ctx, rising.villagers[1]);
  for (const line of [...heroSaid, ...friendSaid]) assert.ok(line.length > 0 && !line.includes("undefined"), line);
  assert.ok(heroSaid.has("초가 오두막까지 나무 2 · 돌 1 · 식량 1이 더 필요해요!"), "villagers tell what the building still needs");
  assert.ok(heroSaid.has("초가 오두막을 짓던 중이었어요!"), "builders talk about their site");
  assert.ok(heroSaid.has("콩이네 마을은 공부할수록 커져요"));
  assert.ok(heroSaid.has("친구가 1명이나 생겼어요. 처음엔 저 혼자였는데!"));
  assert.equal(rising.villagers[1].name, "홍두");
  assert.ok(friendSaid.has("저는 홍두예요. 콩이가 반겨 줘서 이사 왔어요!"), "friends say who welcomed them");
  const alone = heard({ ...ctx, plan: wild }, wild.villagers[0]);
  assert.ok(alone.has("숲에서 혼자 지내지만 토끼랑 새가 있어서 안 심심해요"));
  assert.ok(alone.has("모닥불까지 나무 2가 더 필요해요!"));
  assert.ok(alone.has("모닥불이 타오르면 정말 따뜻할 거예요!"));
  assert.ok(heard({ ...ctx, plan: kindling }, kindling.villagers[0]).has("모닥불을 피우던 중이었어요!"));
  for (const line of [...alone, ...heard({ ...ctx, plan: kindling }, kindling.villagers[0])]) {
    assert.ok(!line.includes("모닥불을 짓") && !line.includes("모닥불 완공"), `nobody builds a campfire: ${line}`);
    assert.ok(!/\d만 더/.test(line), `no "1만 더" that reads as ten thousand: ${line}`);
  }
  assert.ok(town.villagerLine(ctx, rising.villagers[0], 7).length > 0, "rolls out of range stay in the list");
  const big = plan(40000, everyField);
  assert.ok(big.villagers.length > 10);
  for (const v of big.villagers) {
    for (let i = 0; i < 20; i++) {
      const line = town.villagerLine({ plan: big, villageName: "별빛네 마을", heroName: "별빛", fieldTitles: {} }, v, i / 20);
      assert.ok(line.length > 0 && !line.includes("undefined"), `${v.name}: ${line}`);
    }
  }
  assert.ok(heard({ ...ctx, plan: big }, big.villagers[0]).has("우리 마을이 별까지 닿았어요. 정말 멋져요!"));
  assert.equal(town.townSeed("same"), town.townSeed("same"));
});

test("every tree, rock, animal and building has a name tag and a tap reaction", async () => {
  const town = await import("../../src/lib/companion/town");
  const plan = (xp: number, now = kst(2026, 5, 12), affinity: Record<string, number> = {}) => town.planTown({ xp, affinity, now, seed: 31, heroName: "콩이" });
  const everyField = Object.fromEntries(town.FIELD_ORDER.map((f, i) => [f, i % 3 === 2 ? 20 : 500]));
  const seasons = [kst(2026, 4, 10), kst(2026, 7, 10), kst(2026, 7, 10, 23), kst(2026, 10, 10), kst(2026, 12, 20), kst(2026, 12, 20, 23)];
  const seenSprites = new Set<string>();
  const seenLabels = new Set<string>();
  for (const xp of [0, 10, 40, 120, 400, 1500, 6000, 7400, 16000, 26000, 30000]) {
    for (const now of seasons) {
      const p = plan(xp, now, xp >= 400 ? everyField : {});
      const byId = new Map(p.props.map((x) => [x.id, x]));
      for (const prop of p.props) {
        // 겹쳐 그린 그림(덤불 열매·풍차 날개·발사대 위 로켓)은 주인 그림의 이름으로 빛나고 움직인다
        const owner = byId.get(town.townOwnerId(prop.id));
        assert.ok(owner, `${prop.id} belongs to a drawn prop`);
        const thing = town.townThing(owner, p.season);
        assert.ok(thing, `${prop.id} (${prop.sprite}) can be hovered and tapped`);
        assert.ok(thing.label.length > 0 && !thing.label.includes("undefined"), `${prop.id}: ${thing.label}`);
        assert.ok(thing.sound.length > 0, `${prop.id} makes a sound`);
        if (owner.site) assert.match(thing.label, / · 짓는 중$/, "a site says it is being built");
        seenSprites.add(prop.sprite);
        seenLabels.add(thing.label);
      }
      for (const c of p.critters) {
        const thing = town.critterThing(c);
        assert.ok(thing.label.length > 0 && thing.sound.length > 0, c.id);
        seenLabels.add(thing.label);
      }
    }
  }
  // 숲부터 우주 시대까지 나오는 것들(나무·바위·덤불·풀·건물·분야 건물·로켓)
  for (const sprite of ["bigtree", "tree-pine", "tree-round", "rock", "boulder", "bush", "berries", "crystal", "campfire", "tent", "castle", "school", "windmill-blades", "rocket", "launchpad"]) {
    assert.ok(seenSprites.has(sprite), `${sprite} shows up in some town`);
  }
  for (const label of ["콩이의 큰 나무", "소나무", "참나무", "바위", "큰 바위", "열매 덤불", "반짝 수정", "모닥불", "천막", "별빛 성", "파이썬 학당", "별빛 로켓", "흰 토끼", "파랑새", "노랑나비", "반딧불이"]) {
    assert.ok(seenLabels.has(label), `${label} has a name tag`);
  }
  assert.equal(town.townOwnerId("wild-l-bush-3-berries"), "wild-l-bush-3");
  assert.equal(town.townOwnerId("field-electromagnetism-blades"), "field-electromagnetism");
  assert.equal(town.townOwnerId("rocket-ship"), "rocket");
  assert.equal(town.townOwnerId("wall--48"), "wall--48");

  // 계절마다 다른 것이 떨어진다: 봄·여름 풀잎, 가을 단풍잎, 겨울엔 눈(바스락 대신 사르륵)
  const tree = { sprite: "tree-round" as const, name: undefined, frame: 0, site: undefined };
  assert.deepEqual(town.townThing(tree, "summer"), { label: "참나무", sound: "바스락!", chips: "leaf", motion: "sway" });
  assert.equal(town.townThing(tree, "autumn")?.chips, "fall");
  assert.deepEqual(town.townThing(tree, "winter"), { label: "참나무", sound: "사르륵!", chips: "snow", motion: "sway" });
  assert.equal(town.townThing({ sprite: "bush", name: undefined, frame: 0, site: undefined }, "winter")?.chips, "snow");
  assert.equal(town.townThing({ sprite: "rock", name: undefined, frame: 1, site: undefined }, "winter")?.chips, "stone", "rocks stay rocks in the snow");
  // 공사 중인 건물은 망치 소리가 나고 흔들리지 않는다. 자원 더미는 무엇을 모았는지 말한다
  assert.deepEqual(town.townThing({ sprite: "hut-a", name: "초가 오두막", frame: 0, site: { pct: 0.4, rows: 7, deck: 0 } }, "spring"), {
    label: "초가 오두막 · 짓는 중",
    sound: "뚝딱뚝딱!",
    chips: "wood",
    motion: null,
  });
  assert.equal(town.townThing({ sprite: "site-piles", name: undefined, frame: 1, site: undefined }, "spring")?.label, "모아 둔 돌");
  assert.equal(town.townThing({ sprite: "hut-b", name: "초가 오두막", frame: 0, site: undefined }, "spring")?.sound, "똑똑!");
  assert.equal(town.townThing({ sprite: "villagers", name: undefined, frame: 0, site: undefined }, "spring"), null, "villagers are not props");
  assert.deepEqual(town.critterThing({ kind: "rabbit", variant: 1 }), { label: "갈색 토끼", sound: "깡충!", chips: null, motion: null });
  // 문을 두드리면 나온 주민이 인사한다
  for (let i = 0; i < 10; i++) {
    assert.ok(town.doorLine(true, i / 10).length > 0);
    assert.ok(town.doorLine(false, i / 10).length > 0);
  }
  assert.equal(town.doorLine(false, 0), "누구세요?");
  assert.equal(town.doorLine(true, 0), "불렀어요?");
  assert.ok(town.doorLine(false, 5).length > 0, "rolls out of range stay in the list");
});
