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

/** 한국 시간(KST) 그 날 그 시각의 밀리초 */
const kst = (y: number, mo: number, d: number, h = 12, m = 0) => Date.UTC(y, mo - 1, d, h - 9, m);

/** 놓인 것 하나: 왼쪽 뒤 칸(x, z)과 돌린 횟수(r) */
const put = (id: number, kind: string, x: number, z: number, r = 0) => ({ id, kind, x, z, r });

/** 서버가 적어 두는 마을 장부: 맞힌 XP, 숲에서 모은 재료 [나무, 돌, 열매], 숲에 가느라 쓴 기운, 다다른 시대 */
const ledger = (xp: number, gathered: [number, number, number] = [0, 0, 0], energyUsed = 0, era = 1) => ({
  xp,
  gathered: { wood: gathered[0], stone: gathered[1], food: gathered[2] },
  energyUsed,
  era,
});

/** 짓기 목록의 kinds를 빈터부터 차례로 빈자리에 놓은 마을 */
async function settle(kinds: readonly string[]) {
  const town = await import("../../src/lib/companion/town");
  const items: ReturnType<typeof put>[] = [];
  for (const kind of kinds) {
    const at = town.nearestSpot(items, kind, 0, 0, 0, undefined, Infinity);
    assert.ok(at, `there is room for ${kind}`);
    items.push({ id: items.length + 1, kind, ...at });
  }
  return items;
}

test("기운 come only from right answers (plus a starter gift), materials only from the forest, and each era opens when the quests of the one before are built", async () => {
  const town = await import("../../src/lib/companion/town");
  const { REWARD_XP, REWARD_KINDS, XP_PER_UNIT } = await import("../../src/lib/companion/rules");

  // 보상은 모두 기운으로 딱 나누어떨어진다: 확인 문제 2 · 출력 예측 3 · 실습 7 · 프로젝트 12 · 모듈 완주 16 · 분야 완주 60
  assert.deepEqual(
    REWARD_KINDS.map((k) => REWARD_XP[k] / XP_PER_UNIT),
    [2, 3, 7, 12, 16, 60]
  );
  assert.equal(town.STARTER_ENERGY, 6, "a little gift so the forest can be tried before the first right answer");
  assert.equal(town.GATHER_YIELD, 3, "one 기운 brings back three materials from the forest");
  assert.equal(town.townIncome(0), 6);
  assert.equal(town.townIncome(9), 7);
  assert.equal(town.townIncome(10), 8);
  assert.equal(town.townIncome(-50), 6);
  assert.equal(town.townIncome(Number.NaN), 6);
  assert.equal(town.energyGained(0, 10), 2);
  assert.equal(town.energyGained(10, 10), 0);
  assert.equal(town.energyGained(14, 15), 1, "기운 follow the running total, not each reward");
  assert.equal(town.energyGained(15, 10), 0, "기운 never go down");

  // 시대: 야생 숲에서 우주 시대까지. 앞 시대의 과제를 모두 지으면 열리고, 콩이의 옷차림이 바뀐다
  assert.deepEqual(
    town.TOWN_TIERS.map((t) => t.tier),
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
  );
  assert.deepEqual(
    town.TOWN_TIERS.map((t) => t.name),
    ["야생 숲", "원시 시대", "농경 시대", "마을 시대", "읍내 시대", "왕국 시대", "문화 시대", "기계 시대", "우주 시대"]
  );
  assert.equal(town.TOWN_TIERS[0].look, "맨몸", "콩이 starts with nothing on");
  assert.equal(new Set(town.TOWN_TIERS.map((t) => t.look)).size, town.TOWN_TIERS.length, "every era has its own look");
  for (const t of town.TOWN_TIERS) {
    assert.ok(t.blurb.length > 0 && !/분야|학당|공부/.test(t.blurb), t.blurb);
    if (t.tier > 1) assert.match(t.dress, /요$/, `${t.name}: ${t.dress}`);
  }
  for (const [era, tier] of [[1, 1], [9, 9], [1e9, 9], [0, 1], [-5, 1], [Number.NaN, 1]]) assert.equal(town.tierAt(era).tier, tier, `era ${era}`);

  // 과제: 시대마다 그 시대에 지을 수 있는 것을 짓는다. 모두 지으면 다음 시대, 마지막 과제까지 지으면 문명 완성
  assert.equal(town.ERA_QUESTS.length, town.TOWN_TIERS.length);
  const questNames = town.ERA_QUESTS.flatMap((qs) => qs.map((q) => q.name));
  assert.equal(new Set(questNames).size, questNames.length, "every quest is a new thing to build");
  for (let e = 1; e <= town.TOWN_TIERS.length; e++) {
    const quests = town.questsOf(e);
    assert.ok(quests.length >= 1 && quests.length <= 3, `era ${e} asks for one to three things`);
    for (const q of quests) {
      for (const kind of q.kinds) {
        const def = town.itemDef(kind);
        assert.ok(def && def.era <= e, `${q.name}: ${kind} can be built in era ${e}`);
      }
    }
  }
  const built = (...kinds: string[]) => kinds.map((kind) => ({ kind }));
  assert.equal(town.eraAfter([], 1), 1);
  assert.equal(town.eraAfter(built("campfire"), 1), 2, "the first campfire opens the stone age");
  assert.equal(town.eraAfter(built("campfire", "tent"), 2), 2, "a tent alone is not enough");
  assert.equal(town.eraAfter(built("campfire", "tent", "beanfield"), 1), 3);
  assert.equal(town.eraAfter(built("well", "hut-b", "noticeboard"), 3), 4, "either hut finishes the hut quest");
  assert.equal(town.eraAfter([], 5), 5, "an era never closes, even when its quests are taken down");
  const everyQuest = town.ERA_QUESTS.flatMap((qs) => qs.map((q) => ({ kind: q.kinds[0] })));
  assert.equal(town.eraAfter(everyQuest, 1), 9, "the last era stays the last");
  assert.equal(town.civComplete(built("lab", "rocket"), 9), true);
  assert.equal(town.civComplete(built("lab"), 9), false);
  assert.equal(town.civComplete(built("lab", "rocket"), 8), false);

  // 과제가 생기기 전 사용자: 가장 크게 지었던 규모로 열었던 시대를 이어 받는다
  for (const [peak, era] of [[0, 1], [5, 1], [6, 2], [35, 2], [36, 3], [360, 5], [3900, 9], [1e9, 9], [-1, 1], [Number.NaN, 1]]) {
    assert.equal(town.legacyEraOf(peak), era, `peak ${peak}`);
  }

  // 마을 상태: 기운 = 받은 것 − 숲에 가느라 쓴 것, 재료 = 모은 것 − 서 있는 것들에 든 것.
  // 목록에 없는 것은 빼고, 0 밑으로 내려가지 않는다. 다시 자라는 중인 곳은 시각이 제대로 적힌 것만 남긴다.
  // 시대는 적어 둔 시대에서 과제를 마친 만큼 올라간다
  const st = town.townState(
    ledger(10, [20, 5, 4], 3),
    [
      put(1, "campfire", 0, 0),
      put(2, "dragon", 4, 0),
      put(3, "tent", -4, 2, 3),
    ],
    { "wild-12": 5, "wild-40": Number.NaN }
  );
  assert.deepEqual(st, {
    items: [
      put(1, "campfire", 0, 0),
      put(3, "tent", -4, 2, 3),
    ],
    income: 8,
    energy: 5,
    materials: { wood: 5, stone: 5, food: 1 },
    era: 2,
    taken: { "wild-12": 5 },
  });
  assert.deepEqual(town.townState(ledger(0), [put(1, "castle", -3, -3)]).materials, { wood: 0, stone: 0, food: 0 });
  assert.equal(town.townState(ledger(0, [0, 0, 0], 99), []).energy, 0);
  // 다 허물어도 적어 둔 시대는 닫히지 않는다
  const kept = town.townState(ledger(500, [9, 9, 9], 0, 5), []);
  assert.equal(kept.era, 5);
  assert.equal(kept.energy, kept.income);
  assert.deepEqual(kept.materials, { wood: 9, stone: 9, food: 9 });
  assert.equal(town.townState(ledger(0, [0, 0, 0], 0, Number.NaN), []).era, 1);
  const some = [{ kind: "campfire" }, { kind: "tent" }, { kind: "nope" }];
  assert.deepEqual(town.townCost(some), { wood: 15, stone: 0, food: 3 });
  assert.equal(town.townValue(some), 18);

  // 무엇이 얼마나 더 있어야 하는지 읽기 좋게
  assert.deepEqual(town.shortOf(st, town.itemDef("hut-a")!), { wood: 16, stone: 0, food: 5 });
  assert.equal(town.shortText(town.shortOf(st, town.itemDef("hut-a")!)), "나무 16 · 열매 5");
  assert.equal(town.shortText(town.shortOf(st, town.itemDef("log")!)), "", "enough wood for a log");
  assert.equal(town.recipeText(town.itemDef("tent")!), "나무 9 · 열매 3");
  assert.equal(town.gatherText("stone"), "돌 +3");
});

test("the build list: every item is named and made of what the forest gives; every era adds something new and all the quests fit in one village", async () => {
  const town = await import("../../src/lib/companion/town");
  const { builtNews } = await import("../../src/lib/companion/life");
  const { RESOURCES } = await import("../../src/lib/companion/rules");
  const items = town.BUILD_ITEMS;
  assert.equal(items.length, 55);
  assert.equal(new Set(items.map((d) => d.kind)).size, items.length, "kinds are unique");
  assert.equal(new Set(items.map((d) => d.name)).size, items.length, "names are unique");
  const groups = new Set(town.BUILD_GROUPS.map((g) => g.key));
  for (const d of items) {
    assert.ok(d.size.every((n) => Number.isInteger(n) && n >= 1 && n <= 7), `${d.kind} covers whole tiles`);
    for (const r of RESOURCES) {
      const n = d.recipe[r];
      assert.ok(Number.isInteger(n) && n >= 0 && n % town.GATHER_YIELD === 0, `${d.kind} asks whole trips to the forest for ${r}`);
    }
    assert.ok(town.recipeTotal(d) >= town.GATHER_YIELD, `${d.kind} costs at least one trip`);
    assert.equal(
      town.recipeTotal(d),
      town.recipeParts(d).reduce((n, p) => n + p.n, 0)
    );
    assert.ok(d.era >= 1 && d.era <= town.TOWN_TIERS.length, `${d.kind} era`);
    assert.ok(groups.has(d.group), `${d.kind} group`);
    assert.equal(town.itemDef(d.kind), d);
    const w = town.wordsOf(d);
    assert.match(w.verb, /요$/, `${d.kind}: ${w.verb}`);
    assert.match(w.done, /요$/, `${d.kind}: ${w.done}`);
    assert.match(w.doing, /는$/, `${d.kind}: ${w.doing}`);
    const steps = town.buildSteps(d);
    assert.ok(Number.isInteger(steps) && steps >= 1 && steps <= 6, `${d.kind} takes 1 to 6 hammer steps`);
  }
  for (const g of town.BUILD_GROUPS) assert.ok(items.some((d) => d.group === g.key), `${g.name} has items`);
  for (const t of town.TOWN_TIERS) assert.ok(items.some((d) => d.era === t.tier), `${t.name} unlocks something new`);
  // 처음 선물(기운 6 = 숲에 여섯 번)이면 첫 모닥불과 첫 천막을 딱 지을 수 있다
  const gift = town.STARTER_ENERGY * town.GATHER_YIELD;
  assert.equal(town.recipeTotal(town.itemDef("campfire")!) + town.recipeTotal(town.itemDef("tent")!), gift);
  const firstDay = items.filter((d) => d.era === 1 && town.recipeTotal(d) <= gift).map((d) => d.kind);
  for (const k of ["campfire", "tent", "tree-round", "wildflowers", "rock"]) assert.ok(firstDay.includes(k), k);
  // 재료는 숲에서 나는 대로 든다: 모닥불은 나무, 바위는 돌, 나무를 심는 데는 열매(씨앗)
  assert.deepEqual(town.itemDef("campfire")!.recipe, { wood: 6, stone: 0, food: 0 });
  assert.deepEqual(town.itemDef("tent")!.recipe, { wood: 9, stone: 0, food: 3 });
  assert.deepEqual(town.itemDef("rock")!.recipe, { wood: 0, stone: 3, food: 0 });
  assert.deepEqual(town.itemDef("tree-round")!.recipe, { wood: 0, stone: 0, food: 6 });
  assert.equal(town.recipeText(town.itemDef("hut-a")!), "나무 21 · 돌 3 · 열매 6");
  assert.equal(town.itemDef("__proto__"), undefined);
  assert.equal(town.itemDef("constructor"), undefined);
  assert.deepEqual(items.filter((d) => d.unique).map((d) => d.kind).sort(), ["castle", "rocket", "station"]);

  // 모든 시대의 과제를 한 마을에 다 지을 수 있고, 짓기 목록 전체를 하나씩 놓아도 자리가 남는다
  const city = await settle(town.ERA_QUESTS.flatMap((qs) => qs.map((q) => q.kinds[0])));
  assert.ok(city.length < town.MAX_ITEMS / 2, "the quests leave plenty of room to decorate");
  assert.equal(town.eraAfter(city, 1), 9);
  assert.equal(town.civComplete(city, 9), true);
  assert.equal((await settle(items.map((d) => d.kind))).length, items.length);

  // 다 짓기까지 망치질 수: 작은 것은 한 번, 큰 것은 여섯 번까지
  const steps = (k: string) => town.buildSteps(town.itemDef(k)!);
  assert.equal(steps("sapling"), 1);
  assert.equal(steps("campfire"), 1);
  assert.equal(steps("tent"), 2);
  assert.equal(steps("hut-a"), 3);
  assert.equal(steps("bakery"), 5);
  assert.equal(steps("castle"), 6);

  // 다 지었을 때 소식: 물건마다 알맞은 말(모닥불은 피우고, 나무는 심고, 천막은 친다)
  const news = (k: string) => builtNews(town.itemDef(k)!);
  assert.equal(news("campfire"), "모닥불을 피웠어요!");
  assert.equal(news("tent"), "천막을 쳤어요!");
  assert.equal(news("tree-round"), "참나무를 심었어요!");
  assert.equal(news("hut-a"), "초가 오두막을 지었어요!");
  assert.equal(news("well"), "우물을 팠어요!");
  assert.equal(news("bridge"), "돌다리를 놓았어요!");
  assert.equal(news("deco-balloon"), "열기구를 띄웠어요!");
  assert.equal(news("rocket"), "별빛 로켓을 만들었어요!");
});

test("placing, turning and snapping: on the meadow, never on top of each other, open eras, one-of-a-kind and enough materials", async () => {
  const town = await import("../../src/lib/companion/town");
  const land = await import("../../src/lib/companion/land");
  const P = town.placeProblem;
  const at = (x: number, z: number, r = 0) => ({ x, z, r });
  const rich = town.townState(ledger(0, [999, 999, 999]), []);

  // 섬: 지을 수 있는 풀밭은 둥글고, 북서쪽 언덕과 시내는 비워 둔다
  assert.equal(land.meadowTile(0, 0), true);
  assert.equal(land.meadowTile(15, 0), true, "the last tile of the meadow");
  assert.equal(land.meadowTile(16, 0), false);
  assert.equal(land.meadowTile(-12, -10), false, "the hill with the waterfall");
  assert.equal(land.blockedLand(-18, -5), true, "the brook");
  let tiles = 0;
  for (let x = -land.TILE_MAX; x < land.TILE_MAX; x++) for (let z = -land.TILE_MAX; z < land.TILE_MAX; z++) if (land.meadowTile(x, z)) tiles++;
  assert.ok(tiles > 700, `${tiles} tiles to build on`);
  assert.equal(land.rectsMeet({ x: 0, z: 0, w: 2, d: 2 }, { x: 2, z: 0, w: 1, d: 1 }), false, "edges may touch");
  assert.equal(land.rectsMeet({ x: 0, z: 0, w: 2, d: 2 }, { x: 1, z: 1, w: 4, d: 1 }), true);

  // 돌리면 덮는 칸이 돌아간다
  const inn = { size: [4, 2] as const };
  assert.deepEqual(town.footprint(inn, at(3, 5)), { x: 3, z: 5, w: 4, d: 2 });
  assert.deepEqual(town.footprint(inn, at(3, 5, 1)), { x: 3, z: 5, w: 2, d: 4 });
  assert.deepEqual(town.footprint(inn, at(3, 5, 2)), { x: 3, z: 5, w: 4, d: 2 });
  assert.deepEqual(town.centerOf(town.footprint(inn, at(3, 5, 3))), { x: 4, z: 7 });

  // 브라우저에서 온 자리 값: 온전한 칸 번호와 네 방향만 받는다
  for (const good of [at(0, 0), at(-16, 15, 3)]) assert.equal(town.isSpot(good), true);
  for (const bad of [at(0.5, 0), at(16, 0), at(-17, 0), at(0, 0, 4), at(0, 0, -1), at(Number.NaN, 0), at(Infinity, 0), { x: "0", z: 0, r: 0 }, { x: 0, z: null, r: 0 }]) {
    assert.equal(town.isSpot(bad), false, JSON.stringify(bad));
  }

  assert.equal(P(rich, "campfire", at(0, 0)), null);
  assert.equal(P(rich, "tent", at(13, 0)), null, "right up to the edge of the meadow");
  assert.equal(P(rich, "tent", at(15, 0)), "bounds");
  assert.equal(P(rich, "tent", at(-12, -10)), "bounds", "nothing is built on the hill");
  assert.equal(P(rich, "tent", at(0.5, 0)), "bounds");
  assert.equal(P(rich, "tent", at(Number.NaN, 0)), "bounds");
  assert.equal(P(rich, "dragon", at(0, 0)), "unknown");
  assert.equal(P(rich, "constructor", at(0, 0)), "unknown");
  assert.equal(P(rich, "hut-a", at(0, 0)), "locked");
  assert.equal(P(rich, "castle", at(0, 0)), "locked");
  assert.equal(P(town.townState(ledger(0), []), "campfire", at(0, 0)), "cost", "nothing is built from thin air: gather first");

  // 재료(모은 것 − 서 있는 것)가 하나라도 모자라면 놓지 않는다. 자리는 재료보다 먼저 알린다
  const camp = town.townState(ledger(0, [12, 3, 3]), [put(1, "tent", 0, 0)]);
  assert.deepEqual(camp.materials, { wood: 3, stone: 3, food: 0 });
  assert.equal(P(camp, "log", at(4, 0)), null, "exactly enough wood");
  assert.equal(P(camp, "rock", at(4, 0)), null, "exactly enough stone");
  assert.equal(P(camp, "campfire", at(4, 0)), "cost", "a campfire needs 6 wood");
  assert.equal(P(camp, "bush", at(4, 0)), "cost", "no berries left");
  assert.equal(P(camp, "tent", at(1, 1)), "overlap", "two houses cannot share a spot (and the spot is told before the cost)");
  assert.equal(P(camp, "rock", at(1, 0)), "overlap", "not even a rock");
  assert.equal(town.fitProblem(camp.items, "tent", at(2, 0)), null, "edges may touch");
  assert.equal(town.fitProblem(camp.items, "tent", at(1, 0), 1), null, "moving an item ignores its own spot");
  assert.equal(town.fitProblem(camp.items, "dragon", at(0, 0)), "unknown");
  // 돌리면 겹치지 않던 것이 겹칠 수 있다(통나무 의자 2×1 → 1×2)
  assert.equal(town.fitProblem(camp.items, "log", at(0, -1)), null);
  assert.equal(town.fitProblem(camp.items, "log", at(0, -1, 1)), "overlap");

  const kingdom = town.townState(ledger(0, [99_999, 99_999, 99_999], 0, 9), [put(1, "castle", -3, -3)]);
  assert.equal(P(kingdom, "castle", at(5, 5)), "unique");
  assert.equal(P(kingdom, "station", at(5, 0)), null);
  const crowded = town.townState(ledger(0, [99_999, 99_999, 99_999]), await settle(Array.from({ length: town.MAX_ITEMS }, () => "grass")));
  assert.equal(crowded.items.length, town.MAX_ITEMS);
  assert.equal(P(crowded, "tree-round", at(12, 0)), "full");
  for (const k of ["unknown", "locked", "unique", "full", "bounds", "overlap", "cost"] as const) assert.ok(town.PLACE_PROBLEM_TEXT[k].length > 0, k);
  assert.match(town.PLACE_PROBLEM_TEXT.cost, /숲/, "a missing material points to the forest");

  // 가운데가 가리킨 곳에 가장 가깝게 오는 칸, 겹치면 SNAP 안에서 가장 가까운 빈자리로 붙는다
  const tent = town.itemDef("tent")!;
  assert.deepEqual(town.spotAround(tent, 0, 0, 0), at(-1, -1));
  assert.deepEqual(town.spotAround(town.itemDef("log")!, 0.4, 0.4, 1), at(0, -1, 1));
  assert.deepEqual(town.nearestSpot([], "tent", 0.3, -0.2, 2), at(-1, -1, 2), "a free spot stays where it is pointed");
  const near = town.nearestSpot(camp.items, "tent", 1.4, 1, 0)!;
  assert.deepEqual(near, at(2, 0), "slides to the nearest free side");
  assert.equal(town.fitProblem(camp.items, "tent", near), null);
  assert.deepEqual(town.nearestSpot(camp.items, "tent", 1.4, 1, 0, 1), at(0, 0), "moving an item ignores itself");
  assert.equal(town.nearestSpot([], "tent", 15.8, 0.5, 0) !== null, true, "the edge of the meadow is within reach");
  assert.equal(town.nearestSpot([], "tent", 30, 0, 0), null, "out at sea there is no spot");
  assert.equal(town.nearestSpot(camp.items, "dragon", 0, 0, 0), null);
  const castle = [put(1, "castle", -3, -3)];
  assert.equal(town.nearestSpot(castle, "tent", 0.5, 0.5, 0), null, "no free spot within reach");
  assert.ok(town.nearestSpot(castle, "tent", 0.5, 0.5, 0, undefined, Infinity), "but there is one farther away");
});

test("Korean particles, 콩이's name and what 콩이 says read naturally", async () => {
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
  assert.equal(josa("천막", "(으)로"), "천막으로");
  assert.equal(josa("참나무", "을/를"), "참나무를");
  assert.equal(josa("콩밭", "이/가"), "콩밭이");
  assert.equal(josa("원시 시대", "이/가"), "원시 시대가");
  assert.equal(josa("우주 시대", "(으)로"), "우주 시대로");
  assert.equal(josa("기운 3", "이/가"), "기운 3이", "numbers are read aloud: 삼이");
  assert.equal(josa("기운 12", "이/가"), "기운 12가", "…십이가");
  assert.equal(josa("기운 1,200", "이/가"), "기운 1,200이", "…이백이");
  assert.equal(josa("큰 나무 그늘", "(으)로"), "큰 나무 그늘로");
  assert.equal(josa("그루터기", "이/가"), "그루터기가");
  assert.equal(josa("열매 덤불", "을/를"), "열매 덤불을");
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

  // 첫마디: 처음엔 숲의 나무를 눌러 보라고 하고, 그다음부터는 시대마다 날마다 다른 말을 한다
  const { heroGreeting, pokeLine, wakeLine, POKE_COMBO } = rules;
  assert.match(heroGreeting({ tier: 3, empty: false, sleepy: true }), /쿨쿨/);
  assert.equal(
    heroGreeting({ tier: 1, empty: true }),
    "안녕하세요! 저는 콩이예요. 아직은 이 숲에 저 혼자예요. 나무를 누르면 제가 베어 올게요!"
  );
  assert.match(heroGreeting({ tier: 1, empty: true, heroName: "팥돌" }), /저는 팥돌이에요/);
  assert.match(heroGreeting({ tier: 4, empty: true, heroName: "   " }), /저는 콩이예요/, "an emptied village greets like a new one");
  const a = heroGreeting({ tier: 4, empty: false, seed: 20437 });
  assert.equal(a, heroGreeting({ tier: 4, empty: false, seed: 20437 }), "same day, same line");
  const lines = new Set(Array.from({ length: 6 }, (_, seed) => heroGreeting({ tier: 4, empty: false, seed })));
  assert.equal(lines.size, 3, "lines rotate day by day");
  for (let tier = 1; tier <= 9; tier++) {
    for (let seed = 0; seed < 4; seed++) {
      const line = heroGreeting({ tier, empty: false, seed });
      assert.ok(line.length > 0, `tier ${tier}`);
      assert.ok(!/분야|학당|공부/.test(line), `the village talks about the village, not the lessons: ${line}`);
    }
  }
  assert.ok(heroGreeting({ tier: 99, empty: false, seed: 3 }).length > 0, "an unknown tier still says hello");
  assert.match(heroGreeting({ tier: 9, empty: false, civDone: true, seed: 0 }), /문명을 다 이뤘어요/, "a finished civilization is celebrated");
  assert.ok(heroGreeting({ tier: 4, empty: false, seed: -7 }).length > 0);
  assert.match(pokeLine(POKE_COMBO, 0.3), /춤/);
  assert.ok(pokeLine(1, 0.999).length > 0);
  assert.ok(pokeLine(1, 7).length > 0, "rolls out of range stay in the list");
  assert.match(wakeLine("픽셀"), /픽셀님/);
  assert.ok(!wakeLine().includes("undefined"));

  // 기운은 문제를 맞혀 생기고, 재료는 숲에서 모으는 나무·돌·열매 세 가지다
  const { REWARD_KINDS, RESOURCES, RESOURCE_INFO, isRewardKind, resourceToast } = rules;
  assert.equal(REWARD_KINDS.length, 6);
  assert.equal(isRewardKind("lab_pass"), true);
  assert.equal(isRewardKind("__proto__"), false);
  assert.equal(resourceToast(2), "기운 +2");
  assert.equal(resourceToast(1200), "기운 +1,200");
  assert.equal(resourceToast(2.9), "기운 +2");
  assert.equal(resourceToast(-3), "기운 +0");
  assert.deepEqual(RESOURCES, ["wood", "stone", "food"]);
  assert.deepEqual(
    RESOURCES.map((r) => RESOURCE_INFO[r].name),
    ["나무", "돌", "열매"]
  );
});

test("the income cookie and the goal cookie only trust their own village key", async () => {
  const { TOWN_INCOME_COOKIE, parseTownIncome, townIncomeCookie, TOWN_GOAL_COOKIE, parseTownGoal, townGoalCookie } = await import("../../src/lib/companion/townCookie");
  const key = "0123456789abcdef";
  const cookie = townIncomeCookie(key, 42.9);
  assert.equal(cookie, `${TOWN_INCOME_COOKIE}=${key}.42; path=/; max-age=31536000; samesite=lax`);
  const value = cookie.split(";")[0].split("=")[1];
  assert.equal(parseTownIncome(value, key), 42);
  assert.equal(parseTownIncome(value, "fedcba9876543210"), null, "another learner's cookie on the same browser is ignored");
  assert.equal(parseTownIncome(undefined, key), null);
  assert.equal(parseTownIncome("", key), null);
  assert.equal(parseTownIncome(`${key}.12.5`, key), null);
  assert.equal(parseTownIncome(`${key}.-5`, key), null);
  assert.equal(parseTownIncome(`${key}.9999999999999999`, key), null, "too many digits");
  assert.equal(parseTownIncome(`${key}.1;evil=1`, key), null);
  assert.equal(parseTownIncome(`${key}.0`, key), 0);
  assert.equal(townIncomeCookie(key, -10).split(";")[0], `${TOWN_INCOME_COOKIE}=${key}.0`);

  // 짓기 목록에서 고른 목표: 자기 마을 열쇠와 짧은 이름만 받는다
  const goal = townGoalCookie(key, "hut-a");
  assert.equal(goal, `${TOWN_GOAL_COOKIE}=${key}.hut-a; path=/; max-age=31536000; samesite=lax`);
  assert.equal(parseTownGoal(goal.split(";")[0].split("=")[1], key), "hut-a");
  assert.equal(parseTownGoal(`${key}.hut-a`, "fedcba9876543210"), null, "another learner on the same browser starts without a goal");
  assert.equal(parseTownGoal(undefined, key), null);
  assert.equal(parseTownGoal("", key), null);
  assert.equal(parseTownGoal(`${key}.<b>`, key), null);
  assert.equal(parseTownGoal(`${key}.${"a".repeat(33)}`, key), null);
  assert.equal(townGoalCookie(key, null), `${TOWN_GOAL_COOKIE}=; path=/; max-age=0; samesite=lax`, "clearing the goal removes the cookie");
});

test("rewards bring 기운; each trip to the forest spends 1 for 3 materials and the spot regrows; the server checks every gather and placement, refunds removals in full and never closes an era", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { all, get, run } = await import("../../src/lib/db");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const town = await import("../../src/lib/companion/town");
  const land = await import("../../src/lib/companion/land");
  const { legacyX } = await import("../../src/lib/companion/legacy");
  const {
    getCompanionSnapshot,
    grantCompanionReward,
    awardCompanionReward,
    renameHero,
    touchFieldActivity,
    setFieldPinned,
    getUserFields,
    getTownState,
    gatherTownSource,
    placeTownItem,
    moveTownItem,
    removeTownItem,
    townKeyOf,
    townSeedOf,
    SLEEP_AFTER_MS,
  } = await import("../../src/lib/companion/engine");
  const problem = (r: { ok: boolean; problem?: string }) => (r.ok ? null : r.problem);
  const ok = <R extends { ok: boolean; problem?: string }>(r: R): Extract<R, { ok: true }> => {
    if (!r.ok) assert.fail(`expected it to work, got "${r.problem}"`);
    return r as Extract<R, { ok: true }>;
  };
  const marks = (userId: string) => {
    const row = get<{ town_era: number; town_seq: number }>("SELECT town_era, town_seq FROM character_state WHERE user_id = ?", userId);
    return row ? { era: row.town_era, seq: row.town_seq } : null;
  };
  const count = (table: string, userId: string) => get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`, userId)?.n;
  const none = { wood: 0, stone: 0, food: 0 };
  const at = (x: number, z: number, r = 0) => ({ x, z, r });
  const forestOf = (userId: string) => town.townSources({ seed: townSeedOf(userId), items: [], taken: {} });

  // Seed an admin first so pixel-learner is a normal member that can be deleted without tripping LAST_ADMIN.
  await findOrCreateGoogleUser({ email: "admin-seed@example.com", subject: "sub-admin-seed", name: "관리자" });
  const user = await findOrCreateGoogleUser({ email: "pixel-learner@example.com", subject: "sub-pixel-1", name: "픽셀학습자" });
  const seed = townSeedOf(user.id);
  assert.match(townKeyOf(user.id), /^[0-9a-f]{16}$/);
  assert.equal(seed, town.townSeed(townKeyOf(user.id)), "the browser draws the same forest from the village key");

  // 처음엔 야생 숲에 콩이 혼자다. 첫 정답 전에도 숲에 가 볼 수 있게 기운 6을 선물로 준다.
  const t0 = kst(2026, 5, 12, 10);
  const initial = getCompanionSnapshot(user.id, t0);
  assert.equal(initial.xp, 0);
  assert.equal(initial.tier, 1);
  assert.deepEqual(initial.town, { items: [], income: 6, energy: 6, materials: none, era: 1, taken: {} });
  assert.deepEqual(initial.village, { heroName: "콩이", customName: "", name: "콩이네 마을", xp: 0 });
  assert.equal(initial.recentRewards.length, 0);
  assert.equal(initial.sleepy, false, "a brand-new learner is not asleep");
  assert.equal(initial.now, t0, "the snapshot carries the time the village is drawn at");

  // 숲의 나무를 베면 기운 1로 나무 3을 얻는다. 그 나무는 그루터기가 되어 4시간 동안 다시 자란다
  const forest = forestOf(user.id);
  const trees = forest.filter((s) => s.kind === "tree");
  const rock = forest.find((s) => s.kind === "rock" || s.kind === "boulder");
  const bushes = forest.filter((s) => s.kind === "bush");
  assert.ok(trees.length >= 10 && rock && bushes.length >= 2, "the forest has trees, rocks and berry bushes");
  const chop = ok(gatherTownSource(user.id, trees[0].id, t0));
  assert.equal(chop.res, "wood");
  assert.equal(chop.gained, 3);
  assert.equal(chop.town.energy, 5);
  assert.deepEqual(chop.town.materials, { wood: 3, stone: 0, food: 0 });
  assert.deepEqual(chop.town.taken, { [trees[0].id]: t0 });
  assert.equal(problem(gatherTownSource(user.id, trees[0].id, t0 + 60_000)), "resting");
  assert.equal(problem(gatherTownSource(user.id, trees[0].id, t0 + town.REGROW_MS.tree - 1)), "resting");
  assert.deepEqual(getCompanionSnapshot(user.id, t0 + 60_000).town.taken, { [trees[0].id]: t0 }, "the hub draws the stump");
  const grass = land.planWild(seed).find((w) => w.kind === "grass")!.id;
  // 숲에 없는 곳, 지은 적 없는 것, 풀은 모을 수 없다(서버가 다시 확인한다)
  for (const id of ["wild-9999", "item-77", "bigtree", grass, "", `${trees[1].id}; DROP TABLE users`]) {
    assert.equal(problem(gatherTownSource(user.id, id, t0)), "missing", id);
  }
  // 바위를 캐면 돌, 덤불에서 따면 열매
  const mined = ok(gatherTownSource(user.id, rock!.id, t0 + 1000));
  assert.equal(mined.res, "stone");
  const picked = ok(gatherTownSource(user.id, bushes[0].id, t0 + 2000));
  assert.equal(picked.res, "food");
  assert.deepEqual(picked.town.materials, { wood: 3, stone: 3, food: 3 });
  assert.equal(picked.town.energy, 3);
  for (let i = 1; i <= 3; i++) ok(gatherTownSource(user.id, trees[i].id, t0 + 2000 + i * 1000));
  // 기운을 다 쓰면 더 모을 수 없다
  const tired = gatherTownSource(user.id, trees[4].id, t0 + 6000);
  assert.equal(problem(tired), "energy");
  assert.equal(tired.town.energy, 0);
  assert.deepEqual(tired.town.materials, { wood: 12, stone: 3, food: 3 });
  assert.equal(count("town_sources", user.id), 6, "one row per spot");

  // 모은 재료로 짓는다: 모닥불(나무 6)을 피우면 원시 시대가 열린다. 첫 번호는 1이다
  const fire = ok(placeTownItem(user.id, "campfire", at(0, 0)));
  assert.deepEqual(fire.item, put(1, "campfire", 0, 0));
  assert.deepEqual(fire.town.materials, { wood: 6, stone: 3, food: 3 });
  assert.equal(fire.town.era, 2);
  assert.deepEqual(marks(user.id), { era: 2, seq: 1 });
  // 천막(나무 9 · 열매 3)에는 나무가 모자라다. 서버가 다시 확인한다(화면을 건너뛴 요청도 같다)
  const short = placeTownItem(user.id, "tent", at(2, 0));
  assert.equal(problem(short), "cost");
  assert.deepEqual(short.town, getTownState(user.id), "a refusal brings back the town as it is");
  assert.equal(problem(placeTownItem(user.id, "well", at(4, 4))), "locked", "the next era waits for the 원시 시대 quests");

  // 첫 정답(10 XP)에 기운 2가 생긴다. 무엇이 저절로 지어지거나 모이지는 않는다
  const answer = { sourceKind: "check_pass" as const, sourceId: "electric-charge:c1", fieldSlug: "electromagnetism" as const, moduleSlug: "no-such-module" };
  const first = awardCompanionReward(user.id, answer);
  assert.deepEqual(
    Object.keys(first).sort(),
    ["awarded", "balance", "completed", "fieldBuildings", "gainedXp", "previousXp", "resources", "snacks", "tierUp", "totalXp"],
    "the lesson widget (and the previous app version during a deploy) reads these fields"
  );
  assert.equal(first.awarded, true);
  assert.equal(first.previousXp, 0);
  assert.equal(first.totalXp, 10);
  assert.equal(first.gainedXp, 10);
  assert.equal(first.resources, 2, "the old field name now carries the 기운 just earned");
  assert.equal(first.balance, 2, "and the 기운 there is to spend");
  assert.deepEqual(first.snacks, [{ kind: "check_pass", xp: 10 }]);
  assert.deepEqual(first.completed, [], "nothing builds itself");
  assert.deepEqual(first.fieldBuildings, [], "no study field has a building");
  assert.equal(first.tierUp, null);
  const again = awardCompanionReward(user.id, answer);
  assert.equal(again.awarded, false);
  assert.equal(again.gainedXp, 0);
  assert.equal(again.resources, 0);
  assert.equal(again.balance, 2);
  assert.deepEqual(again.snacks, []);
  assert.deepEqual(getTownState(user.id).materials, { wood: 6, stone: 3, food: 3 }, "a reward brings 기운, not materials");

  // 다 자란 나무는 다시 벨 수 있다. 나무가 모이면 천막을 친다
  const later4h = t0 + town.REGROW_MS.tree;
  const regrown = ok(gatherTownSource(user.id, trees[0].id, later4h));
  assert.equal(regrown.town.energy, 1);
  assert.deepEqual(regrown.town.materials, { wood: 9, stone: 3, food: 3 });
  const tent = ok(placeTownItem(user.id, "tent", at(2, 0)));
  assert.equal(tent.item?.id, 2);
  assert.deepEqual(tent.town.materials, { wood: 0, stone: 3, food: 0 });
  assert.equal(tent.town.era, 2, "원시 시대 also asks for a bean field");

  // 놓은 것이 숲의 것을 덮으면 그곳은 치워져 모을 수 없다. 놓은 바위·심은 나무는 그 자리에서 모을 수 있다
  const items = getTownState(user.id).items;
  const covered = land.planWild(seed).find((w) => w.id !== bushes[0].id && w.kind === "bush" && town.fitProblem(items, "rock", { ...w.rect, r: 0 }) === null);
  assert.ok(covered, "a berry bush to cover");
  const rockItem = ok(placeTownItem(user.id, "rock", at(covered.rect.x, covered.rect.z)));
  assert.equal(rockItem.item?.id, 3);
  assert.equal(problem(gatherTownSource(user.id, covered.id, later4h)), "missing", "the bush under the rock is cleared away");
  const quarry = ok(gatherTownSource(user.id, "item-3", later4h));
  assert.equal(quarry.res, "stone");
  assert.equal(quarry.town.energy, 0);
  assert.deepEqual(quarry.town.materials, { wood: 0, stone: 3, food: 0 });

  // 옮기고 돌리기: 재료는 그대로, 풀밭 밖이나 다른 것 위로는 옮길 수 없다
  assert.equal(problem(moveTownItem(user.id, 2, at(1000, 0))), "bounds");
  assert.equal(problem(moveTownItem(user.id, 2, at(-0.5, 0))), "bounds");
  assert.equal(problem(moveTownItem(user.id, 2, at(0, 0))), "overlap", "the campfire is there");
  assert.equal(problem(moveTownItem(user.id, 999, at(0, 0))), "missing");
  const moved = ok(moveTownItem(user.id, 2, at(-4, 2, 1)));
  assert.deepEqual(moved.item, put(2, "tent", -4, 2, 1));
  assert.deepEqual(getTownState(user.id).items.find((it) => it.id === 2), put(2, "tent", -4, 2, 1), "the spot and the turn are kept");
  assert.deepEqual(moved.town.materials, { wood: 0, stone: 3, food: 0 });
  // 배포하는 동안 잠깐 함께 도는 이전 버전이 읽는 열에도 비슷한 자리를 적는다
  assert.equal(get<{ x: number }>("SELECT x FROM town_items WHERE user_id = ? AND id = 2", user.id)?.x, legacyX(-3));

  // 허물기: 든 재료를 모두 돌려받고, 열린 시대는 그대로다(모닥불을 허물어도 원시 시대)
  const gone = ok(removeTownItem(user.id, 1));
  assert.equal(gone.item, null);
  assert.deepEqual(gone.town.materials, { wood: 6, stone: 3, food: 0 });
  assert.equal(gone.town.era, 2);
  assert.equal(problem(removeTownItem(user.id, 1)), "missing");
  for (const id of [2, 3]) ok(removeTownItem(user.id, id));
  const bare = getTownState(user.id);
  assert.deepEqual([bare.items, bare.materials, bare.era], [[], { wood: 15, stone: 6, food: 3 }, 2]);
  // 허문 것의 번호는 다시 쓰지 않는다(화면이 번호로 완공 축하를 기억한다)
  const log = ok(placeTownItem(user.id, "log", at(3, 3)));
  assert.equal(log.item?.id, 4);
  assert.deepEqual(marks(user.id), { era: 2, seq: 4 });
  assert.equal(count("town_items", user.id), 1);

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
  assert.equal(getTownState(user.id).energy, 7, "45 XP is 9 기운, plus the gift of 6, minus 8 trips to the forest");

  const snap = getCompanionSnapshot(user.id);
  assert.equal(snap.xp, 45);
  assert.equal(snap.tier, 2);
  assert.deepEqual(snap.town, getTownState(user.id));
  assert.equal(snap.village.xp, 45);
  assert.equal(snap.fieldAffinity.embedded, 35);
  assert.equal(snap.fieldAffinity.electromagnetism, 10);
  assert.ok(Math.abs(snap.now - Date.now()) < 60_000);
  assert.deepEqual(snap.recentRewards.map((r) => r.sourceKind).sort(), ["check_pass", "lab_pass"]);
  const times = snap.recentRewards.map((r) => Date.parse(r.createdAt));
  assert.ok(times.every(Number.isFinite), "rewards carry the time they were earned");
  assert.deepEqual([...times].sort((x, y) => y - x), times, "newest reward first");
  // 같은 밀리초에 쌓였으면 큰 보상이 더 나중 것
  const stamps = all<{ source_id: string; created_at: string }>("SELECT source_id, created_at FROM reward_events WHERE user_id = ?", user.id);
  run("UPDATE reward_events SET created_at = ? WHERE user_id = ?", "2026-05-01T00:00:00.000Z", user.id);
  assert.deepEqual(
    getCompanionSnapshot(user.id).recentRewards.map((r) => `${r.sourceKind}:${r.sourceId}`),
    ["lab_pass:binary-fixed-width-bits/ex1", "check_pass:electric-charge:c1"],
    "ties are broken by size, then by id"
  );
  for (const st of stamps) run("UPDATE reward_events SET created_at = ? WHERE user_id = ? AND source_id = ?", st.created_at, user.id, st.source_id);
  assert.ok(snap.lastActiveAt, "last activity is recorded");
  assert.ok(
    all<{ coins: number | null }>("SELECT coins FROM reward_events WHERE user_id = ?", user.id).every((r) => r.coins === null),
    "new rewards leave the old coin column empty"
  );

  // 오래 쉬면 콩이가 낮잠을 잔다(지은 것, 기운과 재료는 그대로).
  const napping = getCompanionSnapshot(user.id, Date.now() + SLEEP_AFTER_MS + 60_000);
  assert.equal(napping.sleepy, true);
  assert.deepEqual(napping.town, snap.town, "a nap keeps the village, the 기운 and the materials");
  assert.equal(getCompanionSnapshot(user.id).sleepy, false);

  // 콩이 이름 짓기: 마을 이름은 "이름네 마을"이 되고, 비우면 "콩이"로 돌아간다.
  assert.equal(renameHero(user.id, "  뭉치♥  "), "뭉치♥");
  assert.deepEqual(getCompanionSnapshot(user.id).village, { heroName: "뭉치♥", customName: "뭉치♥", name: "뭉치♥네 마을", xp: 45 });
  assert.deepEqual(getCompanionSnapshot(user.id).town, snap.town, "renaming keeps the village");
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
  // 웹 개발에서 보던 레슨이 JavaScript 분야로 옮겨졌다: 옮겨 간 분야에서 이어지고, 직접 뺀 뒤에는 뺀 대로다.
  touchFieldActivity(user.id, "web", "js-functions-scope");
  fields = getUserFields(user.id).filter((f) => f.lastLesson === "js-functions-scope");
  assert.deepEqual(fields.map((f) => [f.fieldSlug, f.pinned]), [["javascript", true], ["web", true]]);
  setFieldPinned(user.id, "javascript", false);
  assert.deepEqual(getUserFields(user.id).filter((f) => f.fieldSlug === "javascript").map((f) => f.pinned), [false]);

  // 예전 캐릭터의 행: 경험치는 모두 기운이 되고, 마을은 야생 숲에서 새로 시작한다. 지어 준 이름은 그대로다.
  const legacy = await findOrCreateGoogleUser({ email: "legacy-learner@example.com", subject: "sub-legacy-1", name: "옛학습자" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at)
     VALUES (?, 'core-bot', 400, 4, '{"python":400}', '{}', '[]', ?)`,
    legacy.id,
    new Date().toISOString()
  );
  const legacySnap = getCompanionSnapshot(legacy.id);
  assert.equal(legacySnap.xp, 400);
  assert.equal(legacySnap.tier, 1, "the old stage column does not open eras");
  assert.deepEqual(legacySnap.town, { items: [], income: 86, energy: 86, materials: none, era: 1, taken: {} });
  assert.equal(legacySnap.village.name, "콩이네 마을");
  grantCompanionReward(legacy.id, { sourceKind: "check_pass", sourceId: "legacy:c1", fieldSlug: "python" });
  assert.equal(getCompanionSnapshot(legacy.id).fieldAffinity.python, 410);
  assert.equal(getTownState(legacy.id).energy, 88);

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
  assert.equal(mayorSnap.tier, 1);
  assert.equal(mayorSnap.town.energy, 466, "2,300 XP becomes 460 기운 plus the gift");
  assert.equal(problem(placeTownItem(mayor.id, "castle", at(0, 0))), "locked", "기운 alone do not open eras: finishing quests does");

  // 과제가 생기기 전의 마을(town_era가 0): 가장 크게 지었던 규모로 열었던 시대를 이어 받고 적어 둔다.
  const older = await findOrCreateGoogleUser({ email: "old-town@example.com", subject: "sub-older-1", name: "옛읍장" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, town_peak)
     VALUES (?, 'kong-village', 400, 1, '{}', '{}', '[]', ?, 360)`,
    older.id,
    new Date().toISOString()
  );
  assert.equal(getCompanionSnapshot(older.id).town.era, 5);
  assert.equal(get<{ town_era: number }>("SELECT town_era FROM character_state WHERE user_id = ?", older.id)?.town_era, 5);

  // 과제를 모두 지으면 다음 시대가 열려 적히고, 지은 것을 허물어도 닫히지 않는다. 첫 집은 콩이의 집이다
  const settler = await findOrCreateGoogleUser({ email: "settler@example.com", subject: "sub-settler-1", name: "개척자" });
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, town_wood, town_stone, town_food)
     VALUES (?, 'kong-village', 0, 1, '{}', '{}', '[]', ?, 999, 999, 999)`,
    settler.id,
    new Date().toISOString()
  );
  assert.equal(ok(placeTownItem(settler.id, "campfire", at(0, 0))).town.era, 2);
  assert.equal(ok(placeTownItem(settler.id, "tent", at(-4, 0))).town.era, 2);
  const field = ok(placeTownItem(settler.id, "beanfield", at(3, 0)));
  assert.equal(field.town.era, 3);
  assert.equal(marks(settler.id)?.era, 3);
  ok(removeTownItem(settler.id, field.item!.id));
  assert.equal(getTownState(settler.id).era, 3, "taking a quest down does not close the era");
  assert.equal(ok(placeTownItem(settler.id, "well", at(3, 3))).town.era, 3, "우물 is one of the three 농경 시대 quests");

  // 야생 숲 전에 자원으로 지은 마을(마이그레이션이 town_legacy = 1로 표시한다): 지은 것은 제자리에 두고, 남은 자원은 기운이 되며,
  // 재료는 0에서 시작한다. 가장 크게 지었던 규모는 새 단위(×3)가 되어 열린 시대도 그대로다.
  const builder = await findOrCreateGoogleUser({ email: "free-builder@example.com", subject: "sub-builder-1", name: "옛건축가" });
  const iso = new Date().toISOString();
  run(
    `INSERT INTO character_state (user_id, character_id, xp, stage, field_affinity_json, equipped_json, unlocks_json, updated_at, town_peak, town_seq, town_legacy)
     VALUES (?, 'kong-village', 400, 1, '{}', '{}', '[]', ?, 20, 3, 1)`,
    builder.id,
    iso
  );
  run("INSERT INTO town_items (user_id, id, kind, x, created_at) VALUES (?, 1, 'campfire', -60, ?)", builder.id, iso);
  run("INSERT INTO town_items (user_id, id, kind, x, created_at) VALUES (?, 2, 'tent', -60, ?)", builder.id, iso);
  run("INSERT INTO town_items (user_id, id, kind, x, created_at) VALUES (?, 3, 'tent', 100, ?)", builder.id, iso);
  const converted = getCompanionSnapshot(builder.id).town;
  // 옆에서 본 들판에 한 줄로 서 있던 것들이 섬의 빈자리로 옮겨진다: 모닥불은 앞쪽, 천막은 뒤쪽, 왼쪽에 있던 것은 왼쪽에
  assert.deepEqual(
    converted.items.map((it) => [it.id, it.kind]),
    [
      [1, "campfire"],
      [2, "tent"],
      [3, "tent"],
    ]
  );
  for (const it of converted.items) assert.equal(town.fitProblem(converted.items, it.kind, it, it.id), null, `${it.kind} fits`);
  assert.ok(converted.items[0].z > converted.items[1].z && converted.items[1].x < converted.items[2].x, "the village keeps its order");
  assert.deepEqual(
    { ...converted, items: [] },
    { items: [], income: 86, energy: 76, materials: none, era: 3, taken: {} },
    "86 자원 earned and 10 spent on a campfire and two tents: 76 기운 left, and the era stays open"
  );
  assert.deepEqual(
    all<{ gx: number; gz: number; rot: number }>("SELECT gx, gz, rot FROM town_items WHERE user_id = ? ORDER BY id", builder.id).map((r) => ({ x: r.gx, z: r.gz, r: r.rot })),
    converted.items.map(({ x, z, r }) => ({ x, z, r })),
    "and the new spots are written down"
  );
  assert.deepEqual(getCompanionSnapshot(builder.id).town, converted, "the village is moved over once");
  const ledgerRow = get<Record<string, number>>(
    "SELECT town_wood, town_stone, town_food, town_energy_used, town_peak, town_era, town_legacy FROM character_state WHERE user_id = ?",
    builder.id
  )!;
  assert.deepEqual({ ...ledgerRow }, { town_wood: 24, town_stone: 0, town_food: 6, town_energy_used: 10, town_peak: 60, town_era: 3, town_legacy: 0 });
  const oldTent = ok(removeTownItem(builder.id, 3));
  assert.deepEqual(oldTent.town.materials, { wood: 9, stone: 0, food: 3 }, "taking down an old tent gives its materials back");
  const nextItem = ok(placeTownItem(builder.id, "log", at(8, 8)));
  assert.equal(nextItem.item?.id, 4, "numbers keep counting from the old village");

  // 이름부터 지어 준 사용자(이름 열만 있는 행)도, 행이 아예 없는 사용자도 숲에 바로 갈 수 있다.
  const namer = await findOrCreateGoogleUser({ email: "namer@example.com", subject: "sub-namer-1", name: "이름짓기" });
  assert.equal(renameHero(namer.id, "별님"), "별님");
  assert.equal(getCompanionSnapshot(namer.id).village.name, "별님네 마을");
  const namerTrip = ok(gatherTownSource(namer.id, forestOf(namer.id).find((s) => s.kind === "tree")!.id));
  assert.equal(namerTrip.town.energy, 5);
  assert.equal(getCompanionSnapshot(namer.id).village.name, "별님네 마을", "gathering keeps the name");
  const newbie = await findOrCreateGoogleUser({ email: "newbie@example.com", subject: "sub-newbie-1", name: "새내기" });
  assert.equal(count("character_state", newbie.id), 0);
  assert.equal(problem(placeTownItem(newbie.id, "tent", at(0, 0))), "cost", "nothing to build with before a trip to the forest");
  const newbieTrip = ok(gatherTownSource(newbie.id, forestOf(newbie.id).find((s) => s.kind === "bush")!.id));
  assert.deepEqual([newbieTrip.res, newbieTrip.town.energy, newbieTrip.town.materials], ["food", 5, { wood: 0, stone: 0, food: 3 }]);
  assert.equal(getCompanionSnapshot(newbie.id).xp, 0);
  assert.equal(count("character_state", newbie.id), 1);

  // Deleting a user cascades all companion, town & user_fields rows cleanly
  assert.ok((count("town_sources", user.id) ?? 0) > 0);
  await deleteUser(user.id);
  const afterDel = getCompanionSnapshot(user.id);
  assert.equal(afterDel.xp, 0);
  assert.equal(afterDel.recentRewards.length, 0);
  assert.equal(afterDel.village.customName, "");
  assert.deepEqual(afterDel.town.items, []);
  assert.deepEqual(afterDel.town.taken, {});
  assert.equal(getUserFields(user.id).length, 0);
  for (const table of ["reward_events", "character_state", "user_fields", "town_items", "town_sources"]) {
    assert.equal(count(table, user.id), 0, table);
  }
});

test("a village from the old side view moves to the island whole, with nothing on top of anything else", async () => {
  const town = await import("../../src/lib/companion/town");
  const { LEGACY_HALF, legacySpot, legacyX } = await import("../../src/lib/companion/legacy");
  assert.deepEqual(town.settleLegacy([], []), { items: [], lost: [] });
  // 늘 같은 수를 내는 난수로 여러 마을을 만든다: 작은 마을, 붐비는 마을, 가장 많이 놓은 마을
  let seed = 7;
  const roll = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (const n of [3, 40, 100, town.MAX_ITEMS]) {
    const old: { id: number; kind: string; x: number }[] = [];
    while (old.length < n) {
      const def = town.BUILD_ITEMS[Math.floor(roll() * town.BUILD_ITEMS.length)];
      if (def.size[0] * def.size[1] > 9 && old.length > 20) continue;
      if (def.unique && old.some((o) => o.kind === def.kind)) continue;
      old.push({ id: old.length + 1, kind: def.kind, x: Math.round((roll() * 2 - 1) * LEGACY_HALF) });
    }
    const moved = town.settleLegacy([], old);
    assert.deepEqual(moved, town.settleLegacy([], old), "the same village always lands the same way");
    assert.equal(moved.items.length + moved.lost.length, n, `${n} things are all accounted for`);
    if (n <= 100) assert.deepEqual(moved.lost, [], `${n} things all find a spot`);
    for (const it of moved.items) assert.equal(town.fitProblem(moved.items, it.kind, it, it.id), null, `${it.kind} #${it.id} fits`);
  }
  // 이미 섬에 있는 것은 그대로 두고, 목록에 없는 것은 옮기지 않는다
  const kept = [put(9, "campfire", 0, 3)];
  const more = town.settleLegacy(kept, [
    { id: 10, kind: "campfire", x: -7 },
    { id: 11, kind: "dragon", x: 0 },
  ]);
  assert.deepEqual(more.items.map((it) => it.id), [10]);
  assert.equal(town.fitProblem(kept, "campfire", more.items[0]), null);
  // 예전 자리와 새 자리는 서로 비슷한 곳을 가리킨다(이전 버전이 읽는 열)
  for (const x of [-200, -40, 0, 120, 200]) assert.ok(Math.abs(legacyX(legacySpot("tent", x).x) - (x + 9)) <= 1, `${x}`);
  assert.equal(legacyX(-99), -LEGACY_HALF);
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
  const input = { sourceKind: "check_pass" as const, sourceId: `${lesson.id}:${lesson.checks[0].key}`, fieldSlug: field.slug, moduleSlug: mod.slug };
  const reward = awardCompanionReward(user.id, input);
  assert.equal(reward.awarded, true);
  assert.deepEqual(reward.snacks, [
    { kind: "check_pass", xp: REWARD_XP.check_pass },
    { kind: "module_milestone", xp: REWARD_XP.module_milestone },
  ]);
  assert.equal(reward.gainedXp, REWARD_XP.check_pass + REWARD_XP.module_milestone);
  assert.equal(reward.totalXp, 90);
  assert.equal(reward.resources, 18, "10 + 80 XP is 18 기운");
  assert.equal(reward.balance, 24, "plus the starter gift of 6");
  assert.deepEqual(reward.completed, []);
  assert.equal(reward.tierUp, null);

  const second = awardCompanionReward(user.id, input);
  assert.equal(second.awarded, false);
  assert.equal(second.resources, 0);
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

test("the wild forest: the same for the server and the browser, different for every learner, and it always leaves something to gather", async () => {
  const town = await import("../../src/lib/companion/town");
  const land = await import("../../src/lib/companion/land");
  const forest = land.planWild(31);
  assert.equal(land.planWild(31), forest, "the forest is worked out once per seed");
  assert.notDeepEqual(
    land.planWild(32).map((w) => [w.x, w.z]),
    forest.map((w) => [w.x, w.z]),
    "every learner has a different forest"
  );
  const kinds = (seed: number) => {
    const n: Record<string, number> = {};
    for (const w of land.planWild(seed)) n[w.kind] = (n[w.kind] ?? 0) + 1;
    return n;
  };
  for (const seed of [1, 31, 4711, 99_999]) {
    const wild = land.planWild(seed);
    assert.equal(new Set(wild.map((w) => w.id)).size, wild.length, "ids are unique");
    wild.forEach((w, i) => {
      assert.match(w.id, town.SOURCE_ID_RE);
      assert.ok(Math.hypot(w.x, w.z) >= land.CLEARING_R, `${w.id} leaves the clearing open`);
      assert.ok(Math.hypot(w.x, w.z) <= land.WOODS_R, `${w.id} stands on the island`);
      assert.equal(land.blockedLand(w.x, w.z), false, `${w.id} is not in the brook or on the hill`);
      const c = town.centerOf(w.rect);
      assert.ok(Math.abs(c.x - w.x) < 0.5 && Math.abs(c.z - w.z) < 0.5, `${w.id} stands on its own tiles`);
      for (const o of wild.slice(i + 1)) assert.equal(land.rectsMeet(w.rect, o.rect), false, `${w.id} and ${o.id} do not share a tile`);
    });
    const n = kinds(seed);
    for (const k of ["tree-round", "tree-pine", "bush", "rock", "boulder", "grass", "wildflowers", "deco-mushroom", "crystal"]) assert.ok(n[k] > 0, `forest ${seed} has ${k}`);
    assert.ok(n["tree-round"] + n["tree-pine"] >= 60, "trees stand all around");
    // 풀밭을 모두 채워도(큰 것부터 빈틈없이) 바깥 숲에는 나무·돌·열매가 남는다
    const outside = wild.filter((w) => {
      const { x, z, w: a, d: b } = w.rect;
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (land.meadowTile(x + i, z + j)) return false;
      return true;
    });
    for (const res of ["wood", "stone", "food"]) {
      assert.ok(outside.some((w) => town.sourceOfKind(w.kind) && town.SOURCE_RES[town.sourceOfKind(w.kind)!] === res), `forest ${seed} always has ${res}`);
    }
  }
  assert.equal(town.townSeed("same"), town.townSeed("same"));
});

test("gathering: trees, rocks and berry bushes, wild or planted, give their own material and grow back in time", async () => {
  const town = await import("../../src/lib/companion/town");
  const land = await import("../../src/lib/companion/land");
  const now = kst(2026, 5, 12);
  const HOUR = 3_600_000;
  const forest = land.planWild(31);
  const sources = town.townSources({ seed: 31, items: [], taken: {} });
  assert.equal(sources.length, forest.filter((w) => town.sourceOfKind(w.kind)).length, "grass, flowers, mushrooms and crystals are only for looking at");
  assert.deepEqual([...new Set(sources.map((s) => s.kind))].sort(), ["boulder", "bush", "rock", "tree"]);
  for (const s of sources) {
    assert.equal(s.res, town.SOURCE_RES[s.kind]);
    assert.equal(s.readyAt, 0);
    assert.equal(s.takenAt, null);
    assert.ok(s.reach > 0.4 && s.reach < 1.5, `${s.id}: the gatherer stands right by it`);
  }
  assert.deepEqual(town.SOURCE_RES, { tree: "wood", rock: "stone", boulder: "stone", bush: "food" });

  // 모은 곳은 다시 자란다: 나무 4시간(그루터기 → 어린나무), 바위 2시간(돌 부스러기), 덤불 1시간(열매 없는 덤불)
  assert.deepEqual(town.REGROW_MS, { tree: 4 * HOUR, rock: 2 * HOUR, boulder: 2 * HOUR, bush: HOUR });
  assert.equal(town.MAX_REGROW_MS, 4 * HOUR);
  assert.equal(town.sourceLook("tree", null, now), "ready");
  assert.equal(town.sourceLook("tree", now, now), "stump");
  assert.equal(town.sourceLook("tree", now, now + 2 * HOUR - 1), "stump");
  assert.equal(town.sourceLook("tree", now, now + 2 * HOUR), "sapling");
  assert.equal(town.sourceLook("tree", now, now + 4 * HOUR), "ready");
  assert.equal(town.sourceLook("rock", now, now + HOUR), "rubble");
  assert.equal(town.sourceLook("boulder", now, now + 2 * HOUR), "ready");
  assert.equal(town.sourceLook("bush", now, now + 59 * 60_000), "bare");
  assert.equal(town.sourceLook("bush", now, now + HOUR), "ready");

  // 서버와 마을 화면이 같은 규칙으로 모을 수 있는지 본다
  const tree = sources.find((s) => s.kind === "tree")!;
  const bush = sources.find((s) => s.kind === "bush")!;
  const taken = { [tree.id]: now - 1000 };
  const st = (energy: number) => ({ items: [], taken, energy });
  assert.deepEqual(town.checkGather(st(1), 31, tree.id, now), { ok: false, problem: "resting" });
  assert.deepEqual(town.checkGather(st(1), 31, tree.id, now - 1000 + town.REGROW_MS.tree), {
    ok: true,
    source: { ...tree, takenAt: now - 1000, readyAt: now - 1000 + town.REGROW_MS.tree },
  });
  assert.deepEqual(town.checkGather(st(0), 31, bush.id, now), { ok: false, problem: "energy" });
  assert.deepEqual(town.checkGather(st(1), 31, "wild-9999", now), { ok: false, problem: "missing" });
  for (const id of ["wild-3", "wild-399", "item-12"]) assert.ok(town.SOURCE_ID_RE.test(id), id);
  for (const id of ["wild-", "wild-12345", "wild-1;drop", "wild-l-tree-3", "item-", "item-1234567890", " item-1"]) assert.equal(town.SOURCE_ID_RE.test(id), false, id);
  for (const text of Object.values(town.GATHER_PROBLEM_TEXT)) assert.ok(text.length > 0);

  // 놓은 것에 덮인 숲의 것은 치워진다(허물면 다시 나타난다). 심은 나무·덤불·놓은 바위도 모을 수 있다
  const pine = forest.find((w) => w.id === tree.id)!;
  const over = put(1, "tree-round", pine.rect.x, pine.rect.z);
  const covered = town.townSources({ seed: 31, items: [over], taken: {} });
  assert.equal(covered.some((s) => s.id === tree.id), false, "a tree planted on top replaces the wild one");
  assert.equal(covered.length, sources.length, "one goes, one comes");
  assert.deepEqual(
    covered.filter((s) => s.id.startsWith("item-")).map((s) => [s.id, s.kind, s.res, s.name]),
    [["item-1", "tree", "wood", "참나무"]]
  );
  assert.equal(town.wildHidden(pine.rect, [put(1, "tent", pine.rect.x - 1, pine.rect.z - 1)]), true, "a house clears every tile it covers");
  assert.equal(town.wildHidden(pine.rect, [put(1, "tent", pine.rect.x + 1, pine.rect.z)]), false, "but not the tile next to it");
  assert.equal(town.wildHidden(pine.rect, [put(1, "dragon", pine.rect.x, pine.rect.z)]), false);
  assert.deepEqual(
    town.townSources({ seed: 31, items: [over], taken: {}, skip: new Set([1]) }).filter((s) => s.id.startsWith("item-")),
    [],
    "a tree still being planted cannot be cut"
  );
});

test("the village: 콩이 alone in the forest at first; houses bring friends, sites bring builders, and night sends them home", async () => {
  const town = await import("../../src/lib/companion/town");
  const life = await import("../../src/lib/companion/life");
  const land = await import("../../src/lib/companion/land");
  const { josa } = await import("../../src/lib/companion/rules");
  const spring = kst(2026, 5, 12);
  type Items = ReturnType<typeof put>[];
  const plan = (items: Items, extra: Partial<Parameters<typeof life.planTown>[0]> = {}) => life.planTown({ items, era: 9, now: spring, seed: 31, ...extra });
  const prop = (p: ReturnType<typeof plan>, id: string) => p.props.find((x) => x.id === id);
  const poi = (p: ReturnType<typeof plan>, key: string) => p.pois.find((x) => x.key === key);

  // 처음엔 야생 숲: 빈터에 맨몸의 콩이 혼자이고, 둘레는 온통 숲이다
  const wild = plan([], { era: 1 });
  assert.equal(wild.empty, true);
  assert.equal(wild.tier.name, "야생 숲");
  assert.equal(wild.civDone, false);
  assert.equal(wild.population, 1);
  assert.deepEqual(
    wild.villagers.map((v) => [v.name, v.hero, v.bean, v.job, v.home]),
    [["콩이", true, 0, "hero-rest", "hero-rest"]]
  );
  assert.equal(wild.heroHome, false, "no house yet");
  assert.equal(poi(wild, "hero-rest")?.label, "빈터");
  assert.deepEqual(wild.heart, { x: 0, z: 0 });
  assert.deepEqual(wild.sites, []);
  assert.equal(wild.buildings, 0);
  assert.equal(wild.rocket, null);
  assert.deepEqual(
    wild.props.map((p) => p.id),
    land.planWild(31).map((w) => w.id),
    "nothing but the forest"
  );
  assert.deepEqual(wild.sources, town.townSources({ seed: 31, items: [], taken: {} }));
  assert.equal(plan([], { heroName: "팥돌" }).villagers[0].name, "팥돌");
  assert.equal(plan([], { heroName: "   " }).villagers[0].name, "콩이");

  // 모은 곳은 그 모습(그루터기·부스러기·열매 없는 덤불)으로 보이고, 네 시간 뒤에는 숲이 온전하다
  const source = (kind: string) => wild.sources.find((s) => s.kind === kind)!.id;
  const taken = Object.fromEntries(["tree", "rock", "bush"].map((k) => [source(k), spring - 1000]));
  const resting = plan([], { taken });
  assert.deepEqual(
    ["tree", "rock", "bush"].map((k) => prop(resting, source(k))?.state),
    ["stump", "rubble", "bare"]
  );
  assert.deepEqual(plan([], { taken, now: spring + 4 * 3_600_000 }).props, plan([], { now: spring + 4 * 3_600_000 }).props);

  const items: Items = [
    put(1, "campfire", 0, 0),
    put(2, "tent", -5, -1),
    put(3, "tent", 4, -1, 1),
    put(4, "tree-round", -7, 4),
    put(5, "deco-bench", -1, 3),
    put(6, "windmill", 5, 5),
    put(7, "beanfield", -6, 7, 2),
    put(8, "deco-balloon", 0, -7),
  ];
  for (const it of items) assert.equal(town.fitProblem(items, it.kind, it, it.id), null, `${it.kind} fits`);
  const v = plan(items);
  assert.deepEqual(plan([...items].reverse()), v, "the same village is planned the same way every time");
  assert.equal(v.empty, false);
  assert.deepEqual(v.heart, { x: 0.5, z: 0.5 }, "friends gather around the first campfire");
  for (const it of items) {
    const def = town.itemDef(it.kind)!;
    const p = prop(v, town.itemPropId(it.id));
    assert.ok(p, `${it.kind} stands in the village`);
    assert.deepEqual([p.kind, p.name, p.item, p.site], [def.kind, def.name, it.id, undefined]);
    assert.deepEqual(p.rect, town.footprint(def, it), "exactly where its shadow was");
    if (def.group !== "nature") assert.equal(p.turn, (it.r * Math.PI) / 2);
  }
  for (const p of v.props) if (p.item === undefined) assert.equal(town.wildHidden(p.rect, items), false, `${p.id} is not covered`);
  assert.equal(v.buildings, 3, "two tents and a windmill; fires, fields, benches and trees are not buildings");

  // 들르는 곳은 놓인 방향을 따라 돈다: 오른쪽을 보는 천막의 문은 오른쪽에 있다
  const door = poi(v, "item-3:home")!;
  assert.deepEqual([door.x > 6, Math.abs(door.z - 0) < 0.01, door.enter], [true, true, true]);
  assert.ok(Math.abs(door.on!.x - 5.35) < 0.01, "the doorstep");
  // 어디에 놓아도 서는 자리는 그것이 덮는 칸 밖이거나(문 앞·벤치 앞) 밭처럼 들어가 일하는 곳이다
  for (const p of v.pois) {
    const own = p.key.startsWith("item-") ? prop(v, p.key.split(":")[0]) : undefined;
    if (!own || ["beanfield", "campfire"].includes(own.kind)) continue;
    const { x, z, w, d } = own.rect;
    assert.equal(p.x > x && p.x < x + w && p.z > z && p.z < z + d, false, `${p.key} is reached from outside`);
  }

  // 첫 천막은 콩이의 집, 두 번째 천막에 새 친구가 이사 온다
  assert.equal(v.population, 2);
  assert.equal(v.heroHome, true);
  assert.equal(v.villagers[0].home, "item-2:home");
  assert.equal(poi(v, "item-2:home")?.label, "콩이네 천막");
  assert.equal(v.villagers[1].home, "item-3:home");
  assert.equal(poi(v, "hero-rest")?.label, "모닥불 곁");
  assert.equal(plan([put(1, "tent", 0, 0)], { building: { 1: 0 } }).heroHome, false, "a tent still going up is not home yet");
  // 도서관처럼 잠자는 곳이 딸린 건물이 먼저 있어도 콩이는 집에 산다
  assert.equal(plan([put(1, "library", 0, 0), put(2, "tent", 6, 0)]).villagers[0].home, "item-2:home");

  // 짓는 중: 주민이 공사장 양옆(높은 것은 앞쪽 비계 위에서도)에서 망치질한다. 새로 놓은 것부터 짓는다
  const building = plan(items, { building: { 3: 0, 6: 1 } });
  assert.deepEqual(
    building.sites.map((s) => [s.id, s.steps, s.done, s.pct]),
    [
      ["item-6", 5, 1, 0.2],
      ["item-3", 2, 0, 0],
    ],
    "the newest site first"
  );
  assert.deepEqual(building.sites[1].spots, ["item-3:site-l", "item-3:site-r"], "a low tent is built from the ground");
  assert.deepEqual(building.sites[0].spots, ["item-6:site-l", "item-6:site-r", "item-6:site-top"]);
  assert.deepEqual(prop(building, "item-6")?.site, { pct: 0.2, tall: true });
  assert.equal(prop(building, "item-6")?.building, false);
  assert.equal(building.population, 1, "nobody moves into a tent that is still going up");
  assert.equal(building.villagers[0].job, "item-6:site-l", "콩이 grabs a hammer");
  assert.deepEqual(plan(items, { building: { 3: 2 } }), v, "the last hammer step finishes it");
  assert.deepEqual(plan(items, { building: { 3: 9 } }), v);
  assert.equal(plan(items, { building: { 3: -1 } }).sites[0].pct, 0);
  assert.equal(v.sources.some((s) => s.id === "item-4"), true);
  assert.equal(plan(items, { building: { 4: 0 } }).sources.some((s) => s.id === "item-4"), false, "a tree still being planted is not for cutting");

  // 다 만든 로켓은 가끔 날아오른다. 연구소까지 지으면 문명 완성
  const finale = [put(1, "lab", -5, 0), put(2, "rocket", 2, 0)];
  assert.equal(plan([finale[1]]).rocket, "item-2");
  assert.equal(plan([finale[1]]).civDone, false, "the lab is still missing");
  assert.equal(plan(finale).civDone, true);
  const launching = plan(finale, { building: { 2: 3 } });
  assert.deepEqual([launching.rocket, launching.civDone], [null, false], "a rocket still being made does not fly");

  // 밤에는 친구들이 집에 들어가고, 밤에만 가는 곳과 낮에만 가는 곳이 다르다
  const night = plan(items, { now: kst(2026, 12, 15, 22) });
  assert.deepEqual([night.night, night.season], [true, "winter"]);
  assert.equal(night.villagers[0].nightOwl, true, "콩이 stays up by the fire");

  // 주인공 이름은 콩이 몫이고, 친구는 서로 다른 이름이다. 주민 수에는 끝이 있다
  const crowd = plan(await settle(Array.from({ length: 20 }, () => "inn")), { heroName: "완두" });
  assert.equal(crowd.population, town.MAX_VILLAGERS);
  assert.equal(crowd.villagers[0].name, "완두");
  assert.equal(new Set(crowd.villagers.map((x) => x.name)).size, crowd.villagers.length, "every friend has a different name");
  assert.ok(crowd.villagers.every((x) => x.bean >= 0 && x.bean < life.BEAN_KINDS));

  // 주민의 말: 숲과 마을 이야기만 하고, 짓는 것마다 알맞은 말을 쓴다(모닥불은 피우고, 나무는 심는다)
  const ctx = (p: typeof v) => ({ plan: p, villageName: "콩이네 마을", heroName: "콩이" });
  const heard = (p: typeof v, who: number) => new Set(Array.from({ length: 80 }, (_, i) => life.villagerLine(ctx(p), p.villagers[who], i / 80)));
  const alone = heard(wild, 0);
  assert.ok(alone.has("아직은 저 혼자예요. 마을을 키우면 친구들이 올 거예요!"));
  assert.ok(alone.has("아직 집이 없어서 땅바닥에서 자요…"));
  assert.ok(alone.has("나무를 두 번 베어 오면 첫 모닥불을 피울 수 있어요!"), "the first hint matches the campfire recipe");
  const hero = heard(v, 0);
  assert.ok(hero.has("우리 집이 생겼어요. 얼마나 아늑한지 몰라요!"));
  assert.ok(hero.has("친구가 1명이나 생겼어요. 처음엔 저 혼자였는데!"));
  assert.ok(heard(v, 1).has(`저는 ${josa(v.villagers[1].name, "이에요/예요")}. 콩이가 반겨 줘서 이사 왔어요!`), "friends say who welcomed them");
  const kindling = plan([put(1, "campfire", 0, 0)], { building: { 1: 0 } });
  assert.equal(kindling.villagers[0].job, "item-1:site-l");
  assert.ok(heard(kindling, 0).has("모닥불을 피우는 중이었어요!"), "a campfire is lit, not built");
  assert.ok(heard(plan([put(1, "tree-round", 0, 0)], { building: { 1: 0 } }), 0).has("참나무를 심는 중이었어요!"));
  assert.ok(heard(building, 0).has("풍차를 짓는 중이었어요!"));
  assert.ok(heard(plan(finale), 0).has("우리 마을이 별까지 닿았어요. 정말 멋져요!"));
  for (const p of [wild, v, building, kindling, crowd, night]) {
    for (const who of p.villagers) {
      for (let i = 0; i < 20; i++) {
        const line = life.villagerLine(ctx(p), who, i / 20);
        assert.ok(line.length > 0 && !line.includes("undefined"), line);
        assert.ok(!/분야|학당|공부/.test(line), `the village talks about the village, not the lessons: ${line}`);
        assert.ok(!line.includes("모닥불을 짓"), line);
      }
    }
  }
  assert.ok(life.villagerLine(ctx(v), v.villagers[0], 7).length > 0, "rolls out of range stay in the list");
});

test("everything in the forest and the village has a name tag and a tap reaction", async () => {
  const town = await import("../../src/lib/companion/town");
  const life = await import("../../src/lib/companion/life");
  const items = await settle(town.BUILD_ITEMS.map((d) => d.kind));
  const allSites = Object.fromEntries(items.map((it) => [it.id, 0]));
  const seasons = [kst(2026, 4, 10), kst(2026, 7, 10), kst(2026, 7, 10, 23), kst(2026, 10, 10), kst(2026, 12, 20), kst(2026, 12, 20, 23)];
  // 숲에서 모은 곳은 시간에 따라 그루터기·어린나무·돌 부스러기·열매 없는 덤불이 된다
  const wildSources = town.townSources({ seed: 31, items: [], taken: {} });
  const seen = new Set<string>();
  for (const now of seasons) {
    const taken = Object.fromEntries(wildSources.map((s, i) => [s.id, now - (i % 4) * 3_600_000 - 1]));
    for (const p of [
      life.planTown({ items, era: 9, now, seed: 31 }),
      life.planTown({ items, era: 9, now, seed: 31, building: allSites }),
      life.planTown({ items: [], era: 1, now, seed: 31 }),
      life.planTown({ items: [], era: 1, now, seed: 31, taken }),
    ]) {
      for (const prop of p.props) {
        const thing = life.townThing(prop, p.season);
        assert.ok(thing, `${prop.id} (${prop.kind}) can be hovered and tapped`);
        assert.ok(thing.label.length > 0 && !thing.label.includes("undefined"), `${prop.id}: ${thing.label}`);
        assert.ok(thing.sound.length > 0, `${prop.id} makes a sound`);
        if (prop.site) assert.match(thing.label, / · \S+는 중$/, "a site says it is going up");
        else if (prop.state === "ready") assert.equal(thing.label, prop.name, "a thing is called by its name");
        seen.add(thing.label);
      }
    }
  }
  for (const d of town.BUILD_ITEMS) assert.ok(seen.has(d.name), `${d.name} has a name tag`);
  const forestLabels = ["소나무", "열매 덤불", "큰 바위", "풀숲", "그루터기", "어린나무", "돌 부스러기", "덤불"];
  for (const label of [...forestLabels, "모닥불 · 피우는 중", "참나무 · 심는 중", "천막 · 치는 중", "초가 오두막 · 짓는 중"]) assert.ok(seen.has(label), `${label} shows up`);

  // 그루터기는 똑똑 두드려진다. 계절마다 다른 것이 떨어진다: 봄·여름 풀잎, 가을 단풍잎, 겨울엔 눈(바스락 대신 사르륵)
  const thing = (kind: string, name: string, season: Parameters<typeof life.townThing>[1], extra = {}) => life.townThing({ kind, name, state: "ready", ...extra }, season);
  assert.deepEqual(thing("tree-round", "참나무", "spring", { state: "stump" }), { label: "그루터기", sound: "똑똑!", chips: null, motion: "bounce" });
  assert.equal(thing("rock", "바위", "winter", { state: "rubble" })?.chips, "stone");
  assert.deepEqual(thing("tree-round", "참나무", "summer"), { label: "참나무", sound: "바스락!", chips: "leaf", motion: "sway" });
  assert.equal(thing("tree-round", "참나무", "autumn")?.chips, "fall");
  assert.deepEqual(thing("tree-round", "참나무", "winter"), { label: "참나무", sound: "사르륵!", chips: "snow", motion: "sway" });
  assert.equal(thing("bush", "열매 덤불", "winter")?.chips, "snow");
  assert.deepEqual(thing("bush", "열매 덤불", "spring", { state: "bare" }), { label: "덤불", sound: "부스럭!", chips: "leaf", motion: "sway" });
  assert.equal(thing("rock", "바위", "winter")?.chips, "stone", "rocks stay rocks in the snow");
  // 짓는 중인 것은 망치 소리가 나고 흔들리지 않는다
  assert.deepEqual(thing("hut-a", "초가 오두막", "spring", { site: { pct: 0.4, tall: true } }), { label: "초가 오두막 · 짓는 중", sound: "뚝딱뚝딱!", chips: "wood", motion: null });
  assert.equal(thing("campfire", "모닥불", "spring", { site: { pct: 0, tall: false } })?.label, "모닥불 · 피우는 중");
  assert.equal(thing("hut-b", "둥근 초가집", "spring")?.sound, "똑똑!");
  assert.equal(thing("dragon", "용", "spring"), null);
  // 문을 두드리면 나온 주민이 인사한다
  for (let i = 0; i < 10; i++) for (const hero of [true, false]) assert.ok(life.doorLine(hero, i / 10).length > 0);
  assert.equal(life.doorLine(false, 0), "누구세요?");
  assert.equal(life.doorLine(true, 0), "불렀어요?");
  assert.ok(life.doorLine(false, 5).length > 0, "rolls out of range stay in the list");
});
