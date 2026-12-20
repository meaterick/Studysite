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

/** 짓기 목록의 모든 것을 한 번씩 들판에 늘어놓은 것(겹쳐도 그리기에는 상관없다) */
async function everyItem() {
  const town = await import("../../src/lib/companion/town");
  return town.BUILD_ITEMS.map((d, i) => ({ id: i + 1, kind: d.kind, x: -town.LAND_HALF + ((i * 37) % 480) }));
}

test("자원 come only from right answers (plus a starter gift), and eras open by the biggest village ever built", async () => {
  const town = await import("../../src/lib/companion/town");
  const { REWARD_XP, REWARD_KINDS, XP_PER_UNIT } = await import("../../src/lib/companion/rules");

  // 보상은 모두 자원으로 딱 나누어떨어진다: 확인 문제 2 · 출력 예측 3 · 실습 7 · 프로젝트 12 · 모듈 완주 16 · 분야 완주 60
  assert.deepEqual(
    REWARD_KINDS.map((k) => REWARD_XP[k] / XP_PER_UNIT),
    [2, 3, 7, 12, 16, 60]
  );
  assert.equal(town.STARTER_RESOURCES, 6, "a little gift so the meadow can be tried before the first right answer");
  assert.equal(town.townIncome(0), 6);
  assert.equal(town.townIncome(9), 7);
  assert.equal(town.townIncome(10), 8);
  assert.equal(town.townIncome(-50), 6);
  assert.equal(town.townIncome(Number.NaN), 6);
  assert.equal(town.resourcesGained(0, 10), 2);
  assert.equal(town.resourcesGained(10, 10), 0);
  assert.equal(town.resourcesGained(14, 15), 1, "자원 follow the running total, not each reward");
  assert.equal(town.resourcesGained(15, 10), 0, "자원 never go down");

  // 시대: 빈 들판에서 우주 시대까지. 예전의 "학문 시대"는 "문화 시대"가 됐다(마을은 공부 분야와 상관없다)
  assert.deepEqual(
    town.TOWN_TIERS.map((t) => t.tier),
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
  );
  assert.deepEqual(
    town.TOWN_TIERS.map((t) => t.name),
    ["빈 들판", "원시 시대", "농경 시대", "마을 시대", "읍내 시대", "왕국 시대", "문화 시대", "기계 시대", "우주 시대"]
  );
  assert.equal(town.TOWN_TIERS[0].at, 0);
  for (let i = 1; i < town.TOWN_TIERS.length; i++) assert.ok(town.TOWN_TIERS[i].at > town.TOWN_TIERS[i - 1].at, "each era needs a bigger village");
  for (const t of town.TOWN_TIERS) assert.ok(t.blurb.length > 0 && !/분야|학당|공부/.test(t.blurb), t.blurb);
  assert.equal(town.tierOf(0).tier, 1);
  assert.equal(town.tierOf(2).tier, 2, "the first campfire opens the stone age");
  assert.equal(town.tierOf(11).tier, 2);
  assert.equal(town.tierOf(12).tier, 3);
  assert.equal(town.tierOf(1300).tier, 9);
  assert.equal(town.tierOf(1e9).tier, 9);
  assert.equal(town.tierOf(-5).tier, 1);
  assert.equal(town.tierOf(Number.NaN).tier, 1);
  assert.deepEqual(town.nextTierOf(0), { tier: town.TOWN_TIERS[1], left: 2 });
  assert.deepEqual(town.nextTierOf(1299), { tier: town.TOWN_TIERS[8], left: 1 });
  assert.equal(town.nextTierOf(1300), null);

  // 마을 상태: 잔액 = 모은 자원 − 서 있는 것들에 든 자원. 목록에 없는 것(예전 숲의 큰 나무)은 빼고, 잔액은 0 밑으로 내려가지 않는다
  const st = town.townState(10, [
    { id: 1, kind: "campfire", x: -7 },
    { id: 2, kind: "bigtree", x: 40 },
    { id: 3, kind: "tent", x: -60 },
  ]);
  assert.deepEqual(st, {
    items: [
      { id: 1, kind: "campfire", x: -7 },
      { id: 3, kind: "tent", x: -60 },
    ],
    income: 8,
    value: 6,
    balance: 2,
    peak: 6,
    era: 2,
  });
  assert.equal(town.townState(0, [{ id: 1, kind: "castle", x: 0 }]).balance, 0);
  // 가장 크게 지었던 규모(peak)로 시대를 정하므로 다 허물어도 시대는 닫히지 않는다
  const kept = town.townState(500, [], 120);
  assert.equal(kept.value, 0);
  assert.equal(kept.peak, 120);
  assert.equal(kept.era, 5);
  assert.equal(kept.balance, kept.income);
  assert.equal(town.townState(0, [], Number.NaN).peak, 0);
  assert.equal(town.townValue([{ kind: "campfire" }, { kind: "tent" }, { kind: "nope" }]), 6);
});

test("the build list: every item is drawn, named and priced; every era adds something new and can be reached on the field", async () => {
  const town = await import("../../src/lib/companion/town");
  const items = town.BUILD_ITEMS;
  assert.equal(items.length, 55);
  assert.equal(new Set(items.map((d) => d.kind)).size, items.length, "kinds are unique");
  assert.equal(new Set(items.map((d) => d.name)).size, items.length, "names are unique");
  const groups = new Set(town.BUILD_GROUPS.map((g) => g.key));
  for (const d of items) {
    assert.ok(d.sprite in town.TOWN_SPRITES, `${d.kind} has a sprite`);
    assert.ok(Number.isInteger(d.cost) && d.cost >= 1, `${d.kind} costs whole 자원`);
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
  // 처음 선물로 받은 자원으로 바로 놓아 볼 것이 있다
  const firstDay = items.filter((d) => d.era === 1 && d.cost <= town.STARTER_RESOURCES).map((d) => d.kind);
  for (const k of ["campfire", "tent", "tree-round", "wildflowers", "rock"]) assert.ok(firstDay.includes(k), k);
  assert.equal(town.itemDef("__proto__"), undefined);
  assert.equal(town.itemDef("constructor"), undefined);
  assert.equal(town.itemDef("bigtree"), undefined, "the wild forest's big tree is gone");
  assert.deepEqual(items.filter((d) => d.unique).map((d) => d.kind).sort(), ["castle", "rocket", "station"]);

  // 각 시대는 그 앞 시대까지 열린 것만으로 지어서 열 수 있다(층마다 들판 너비 안에서, 마을에 놓을 수 있는 수 안에서)
  const landW = town.LAND_HALF * 2;
  for (let e = 1; e < town.TOWN_TIERS.length; e++) {
    let value = 0;
    let count = 0;
    for (const layer of ["far", "tree", "back", "front", "sky"] as const) {
      const pool = items
        .filter((d) => d.era <= e && d.layer === layer)
        .sort((a, b) => b.cost / town.itemWidth(b) - a.cost / town.itemWidth(a));
      let room = landW;
      for (const d of pool) {
        const w = town.itemWidth(d);
        const n = Math.min(d.unique ? Math.min(1, Math.floor(room / w)) : Math.floor(room / w), town.MAX_ITEMS - count);
        value += n * d.cost;
        count += n;
        room -= n * w;
      }
    }
    assert.ok(value >= town.TOWN_TIERS[e].at, `${town.TOWN_TIERS[e].name} can be reached with what the era before offers (${value})`);
  }

  // 다 짓기까지 망치질 수: 작은 것은 한 번, 큰 것은 여섯 번까지
  const steps = (k: string) => town.buildSteps(town.itemDef(k)!);
  assert.equal(steps("sapling"), 1);
  assert.equal(steps("campfire"), 1);
  assert.equal(steps("tent"), 2);
  assert.equal(steps("hut-a"), 3);
  assert.equal(steps("bakery"), 5);
  assert.equal(steps("castle"), 6);

  // 놓을 자리의 그림자 = 실제로 지어지는 그림(발사대 위 로켓·풍차 날개·하늘의 열기구까지)
  assert.deepEqual(town.itemParts(town.itemDef("tent")!, -60), [{ sprite: "tent", x: -60, y: 0 }]);
  assert.deepEqual(town.itemParts(town.itemDef("deco-balloon")!, 10), [{ sprite: "deco-balloon", x: 10, y: town.SKY_Y }]);
  assert.deepEqual(town.itemParts(town.itemDef("rocket")!, 50), [
    { sprite: "launchpad", x: 50, y: 0 },
    { sprite: "rocket", x: 58, y: town.LAUNCH_DECK },
  ]);
  assert.deepEqual(town.itemParts(town.itemDef("windmill")!, 100), [
    { sprite: "windmill", x: 100, y: 0 },
    { sprite: "windmill-blades", x: 96, y: 9 },
  ]);

  // 다 지었을 때 소식: 물건마다 알맞은 말(모닥불은 피우고, 나무는 심고, 천막은 친다)
  const news = (k: string) => town.builtNews(town.itemDef(k)!);
  assert.equal(news("campfire"), "모닥불을 피웠어요!");
  assert.equal(news("tent"), "천막을 쳤어요!");
  assert.equal(news("tree-round"), "참나무를 심었어요!");
  assert.equal(news("hut-a"), "초가 오두막을 지었어요!");
  assert.equal(news("well"), "우물을 팠어요!");
  assert.equal(news("bridge"), "돌다리를 놓았어요!");
  assert.equal(news("deco-balloon"), "열기구를 띄웠어요!");
  assert.equal(news("rocket"), "별빛 로켓을 만들었어요!");
});

test("placing, moving and snapping: inside the field, no overlap within a layer, open eras, one-of-a-kind and enough 자원", async () => {
  const town = await import("../../src/lib/companion/town");
  const P = town.placeProblem;
  const empty = town.townState(0, []);
  assert.equal(P(empty, "campfire", -7), null);
  assert.equal(P(empty, "tent", -town.LAND_HALF), null, "right up to the left edge");
  assert.equal(P(empty, "tent", town.LAND_HALF - 18), null, "right up to the right edge");
  assert.equal(P(empty, "tent", town.LAND_HALF - 17), "bounds");
  assert.equal(P(empty, "tent", -town.LAND_HALF - 1), "bounds");
  assert.equal(P(empty, "tent", 0.5), "bounds", "only whole pixels");
  assert.equal(P(empty, "tent", Number.NaN), "bounds");
  assert.equal(P(empty, "tent", Number.POSITIVE_INFINITY), "bounds");
  assert.equal(P(empty, "dragon", 0), "unknown");
  assert.equal(P(empty, "constructor", 0), "unknown");
  assert.equal(P(empty, "hut-a", 0), "locked");
  assert.equal(P(empty, "castle", 0), "locked");

  const camp = town.townState(0, [{ id: 1, kind: "tent", x: -100 }]);
  assert.equal(camp.balance, 2);
  assert.equal(P(camp, "tent", 0), "cost");
  assert.equal(P(camp, "boulder", 0), null, "exactly enough");
  assert.equal(P(camp, "tent", -90), "overlap", "two houses cannot share a spot (and the spot is told before the cost)");
  assert.equal(P(camp, "tree-round", -96), null, "a tree can stand behind a house");
  assert.equal(P(camp, "wildflowers", -95), null, "flowers can bloom in front of a house");
  assert.equal(town.fitProblem(camp.items, "tent", -82), null, "edges may touch");
  assert.equal(town.fitProblem(camp.items, "tent", -117), "overlap");
  assert.equal(town.fitProblem(camp.items, "tent", -118), null);
  assert.equal(town.fitProblem(camp.items, "tent", -90, 1), null, "moving an item ignores its own spot");
  assert.equal(town.fitProblem(camp.items, "dragon", 0), "unknown");

  const kingdom = town.townState(100_000, [{ id: 1, kind: "castle", x: -200 }], 1300);
  assert.equal(P(kingdom, "castle", 100), "unique");
  assert.equal(P(kingdom, "station", 0), null);
  const crowded = town.townState(
    100_000,
    Array.from({ length: town.MAX_ITEMS }, (_, i) => ({ id: i + 1, kind: "grass", x: -town.LAND_HALF + (i % 60) * 9 }))
  );
  assert.equal(crowded.items.length, town.MAX_ITEMS);
  assert.equal(P(crowded, "tree-round", 0), "full");
  for (const k of ["unknown", "locked", "unique", "full", "bounds", "overlap", "cost"] as const) assert.ok(town.PLACE_PROBLEM_TEXT[k].length > 0, k);

  // 겹치는 자리를 가리키면 SNAP 안에서 가장 가까운 빈자리로 붙는다
  assert.equal(town.snapX([], "tent", 0), 0);
  assert.equal(town.snapX([], "tent", 3.6), 4, "rounds to a whole pixel");
  assert.equal(town.snapX(camp.items, "tent", -95), -82, "slides to the nearest free side");
  assert.equal(town.snapX(camp.items, "tent", -110), -118);
  assert.equal(town.snapX([], "tent", 260), town.LAND_HALF - 18, "stays inside the field");
  assert.equal(town.snapX([], "tent", -300), -town.LAND_HALF);
  const row = [-54, -36, -18, 0, 18, 36].map((x, i) => ({ id: i + 1, kind: "tent", x }));
  assert.equal(town.snapX(row, "tent", 0), null, "no free spot within reach");
  assert.equal(town.snapX(row, "tent", 30), 54);
  assert.equal(town.snapX(row, "tree-round", 0), 0, "other layers do not block");
  assert.equal(town.snapX(camp.items, "tent", -95, 1), -95, "moving an item ignores itself");
  assert.equal(town.snapX(camp.items, "dragon", 0), null);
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
  assert.equal(josa("자원 3", "이/가"), "자원 3이", "numbers are read aloud: 삼이");
  assert.equal(josa("자원 12", "이/가"), "자원 12가", "…십이가");
  assert.equal(josa("자원 1,200", "이/가"), "자원 1,200이", "…이백이");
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

  // 첫마디: 빈 들판에서는 무엇이든 원하는 곳에 지어 보자고 하고, 그다음부터는 시대마다 날마다 다른 말을 한다
  const { heroGreeting, pokeLine, wakeLine, POKE_COMBO } = rules;
  assert.match(heroGreeting({ tier: 3, empty: false, sleepy: true }), /쿨쿨/);
  assert.equal(
    heroGreeting({ tier: 1, empty: true }),
    "안녕하세요! 저는 콩이예요. 여기는 텅 빈 들판이에요. 짓기를 눌러 무엇이든 원하는 곳에 지어 봐요!"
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
  assert.ok(heroGreeting({ tier: 4, empty: false, seed: -7 }).length > 0);
  assert.match(pokeLine(POKE_COMBO, 0.3), /춤/);
  assert.ok(pokeLine(1, 0.999).length > 0);
  assert.ok(pokeLine(1, 7).length > 0, "rolls out of range stay in the list");
  assert.match(wakeLine("픽셀"), /픽셀님/);
  assert.ok(!wakeLine().includes("undefined"));

  // 자원은 한 가지다. 아이콘은 나무·돌·식량 셋을 나란히 그려 "자원"을 나타낸다
  const { REWARD_KINDS, RESOURCES, RESOURCE_INFO, RESOURCE_SPRITE, isRewardKind, resourceToast } = rules;
  assert.equal(REWARD_KINDS.length, 6);
  assert.equal(isRewardKind("lab_pass"), true);
  assert.equal(isRewardKind("__proto__"), false);
  assert.equal(resourceToast(2), "자원 +2");
  assert.equal(resourceToast(1200), "자원 +1,200");
  assert.equal(resourceToast(2.9), "자원 +2");
  assert.equal(resourceToast(-3), "자원 +0");
  assert.deepEqual(RESOURCES, ["wood", "stone", "food"]);
  assert.deepEqual(
    RESOURCES.map((r) => RESOURCE_INFO[r].icon),
    Array.from({ length: RESOURCE_SPRITE.count }, (_, i) => i),
    "resource icons follow the resource order"
  );
  const file = pub(RESOURCE_SPRITE.url);
  assert.deepEqual(pngSize(file), { width: RESOURCE_SPRITE.size * RESOURCE_SPRITE.count, height: RESOURCE_SPRITE.size });
  const alpha = pngAlpha(file);
  for (let i = 0; i < RESOURCE_SPRITE.count; i++) {
    assert.ok(opaqueIn(alpha, i * RESOURCE_SPRITE.size, 0, RESOURCE_SPRITE.size, RESOURCE_SPRITE.size) > 80, `resource icon ${i} is drawn`);
  }
});

test("the income cookie and the guide cookie only trust their own village key", async () => {
  const { TOWN_INCOME_COOKIE, parseTownIncome, townIncomeCookie, TOWN_GUIDE_COOKIE, townGuideCookie, townGuideSeen } = await import(
    "../../src/lib/companion/townCookie"
  );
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

  // "키우는 법" 안내를 본 사람: 자기 마을 열쇠만 믿는다
  assert.equal(townGuideCookie(key), `${TOWN_GUIDE_COOKIE}=${key}; path=/; max-age=31536000; samesite=lax`);
  assert.equal(townGuideSeen(key, key), true);
  assert.equal(townGuideSeen("fedcba9876543210", key), false, "another learner on the same browser still gets the guide once");
  assert.equal(townGuideSeen(undefined, key), false);
  assert.equal(townGuideSeen("", key), false);
});

test("rewards bring 자원; the server checks every placement, refunds removals in full, never reuses a number and never closes an era", async () => {
  const { findOrCreateGoogleUser, deleteUser } = await import("../../src/lib/userStore");
  const { all, get, run } = await import("../../src/lib/db");
  const { REWARD_XP } = await import("../../src/lib/companion/rules");
  const { STARTER_RESOURCES } = await import("../../src/lib/companion/town");
  const {
    getCompanionSnapshot,
    grantCompanionReward,
    awardCompanionReward,
    renameHero,
    touchFieldActivity,
    setFieldPinned,
    getUserFields,
    getTownState,
    placeTownItem,
    moveTownItem,
    removeTownItem,
    SLEEP_AFTER_MS,
  } = await import("../../src/lib/companion/engine");
  type Edit = ReturnType<typeof placeTownItem>;
  const problem = (r: Edit) => (r.ok ? null : r.problem);
  const ok = (r: Edit) => {
    if (!r.ok) assert.fail(`expected the edit to work, got "${r.problem}"`);
    return r;
  };
  const marks = (userId: string) => {
    const row = get<{ town_peak: number; town_seq: number }>("SELECT town_peak, town_seq FROM character_state WHERE user_id = ?", userId);
    return row ? { peak: row.town_peak, seq: row.town_seq } : null;
  };

  // Seed an admin first so pixel-learner is a normal member that can be deleted without tripping LAST_ADMIN.
  await findOrCreateGoogleUser({ email: "admin-seed@example.com", subject: "sub-admin-seed", name: "관리자" });
  const user = await findOrCreateGoogleUser({ email: "pixel-learner@example.com", subject: "sub-pixel-1", name: "픽셀학습자" });

  // 처음엔 텅 빈 들판에 콩이 혼자다. 첫 정답 전에도 놓아 볼 수 있게 자원 6개를 선물로 준다.
  const initial = getCompanionSnapshot(user.id, 1_765_843_200_000);
  assert.equal(initial.xp, 0);
  assert.equal(initial.tier, 1);
  assert.deepEqual(initial.town, { items: [], income: STARTER_RESOURCES, value: 0, balance: STARTER_RESOURCES, peak: 0, era: 1 });
  assert.deepEqual(initial.village, { heroName: "콩이", customName: "", name: "콩이네 마을", xp: 0 });
  assert.equal(initial.recentRewards.length, 0);
  assert.equal(initial.sleepy, false, "a brand-new learner is not asleep");
  assert.equal(initial.now, 1_765_843_200_000, "the snapshot carries the time the village is drawn at");

  // 모닥불(자원 2)을 피우면 원시 시대가 열린다. 첫 번호는 1이다
  const fire = ok(placeTownItem(user.id, "campfire", -7));
  assert.deepEqual(fire.item, { id: 1, kind: "campfire", x: -7 });
  assert.deepEqual(fire.town, { items: [{ id: 1, kind: "campfire", x: -7 }], income: 6, value: 2, balance: 4, peak: 2, era: 2 });
  assert.deepEqual(marks(user.id), { peak: 2, seq: 1 });
  ok(placeTownItem(user.id, "tent", -60));
  assert.equal(getTownState(user.id).balance, 0);
  // 서버가 다시 확인한다: 자원이 모자라면 놓지 않는다(화면을 건너뛴 요청도 같다)
  const broke = placeTownItem(user.id, "sapling", 100);
  assert.equal(problem(broke), "cost");
  assert.deepEqual(broke.town, getTownState(user.id), "a refusal brings back the town as it is");

  // 첫 정답(10 XP)에 자원 2개가 생긴다. 무엇이 저절로 지어지지는 않는다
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
  assert.equal(first.resources, 2);
  assert.equal(first.balance, 2);
  assert.deepEqual(first.snacks, [{ kind: "check_pass", xp: 10 }]);
  assert.deepEqual(first.completed, [], "nothing builds itself any more");
  assert.deepEqual(first.fieldBuildings, [], "no study field has a building any more");
  assert.equal(first.tierUp, null);
  const again = awardCompanionReward(user.id, answer);
  assert.equal(again.awarded, false);
  assert.equal(again.gainedXp, 0);
  assert.equal(again.resources, 0);
  assert.equal(again.balance, 2);
  assert.deepEqual(again.snacks, []);

  // 같은 층끼리만 겹칠 수 없다(나무는 집 뒤에 설 수 있다). 겹침은 자원보다 먼저 알린다
  assert.equal(problem(placeTownItem(user.id, "tent", -50)), "overlap");
  const tree = ok(placeTownItem(user.id, "tree-round", -60));
  assert.equal(tree.item?.id, 3);
  assert.equal(tree.town.balance, 0);
  assert.equal(problem(placeTownItem(user.id, "castle", 0)), "locked");
  assert.equal(problem(placeTownItem(user.id, "dragon", 0)), "unknown");
  assert.equal(problem(placeTownItem(user.id, "__proto__", 0)), "unknown");
  assert.equal(problem(placeTownItem(user.id, "tent", 260)), "bounds");
  assert.equal(problem(placeTownItem(user.id, "tent", 1.5)), "bounds");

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
  assert.equal(getTownState(user.id).balance, 7, "45 XP is 9 자원, plus the gift of 6, minus 8 standing");

  // 지은 것들에 든 자원이 12가 되면 농경 시대가 열린다
  const tent2 = ok(placeTownItem(user.id, "tent", 40));
  assert.equal(tent2.item?.id, 4);
  assert.equal(tent2.town.value, 12);
  assert.equal(tent2.town.era, 3);
  assert.equal(tent2.town.balance, 3);

  // 옮기기: 자원은 그대로, 같은 층의 다른 것과는 겹칠 수 없다
  assert.equal(problem(moveTownItem(user.id, 2, 40)), "overlap");
  assert.equal(problem(moveTownItem(user.id, 2, 1000)), "bounds");
  assert.equal(problem(moveTownItem(user.id, 2, -0.5)), "bounds");
  assert.equal(problem(moveTownItem(user.id, 999, 0)), "missing");
  const moved = ok(moveTownItem(user.id, 2, 100));
  assert.deepEqual(moved.item, { id: 2, kind: "tent", x: 100 });
  assert.equal(moved.town.balance, 3);
  ok(moveTownItem(user.id, 2, 104));
  ok(moveTownItem(user.id, 3, 40));
  assert.deepEqual(getTownState(user.id).items, [
    { id: 1, kind: "campfire", x: -7 },
    { id: 2, kind: "tent", x: 104 },
    { id: 3, kind: "tree-round", x: 40 },
    { id: 4, kind: "tent", x: 40 },
  ]);

  // 허물기: 든 자원을 모두 돌려받고, 열린 시대는 그대로다
  const gone = ok(removeTownItem(user.id, 1));
  assert.equal(gone.item, null);
  assert.equal(gone.town.balance, 5);
  assert.equal(gone.town.peak, 12);
  assert.equal(gone.town.era, 3);
  assert.equal(problem(removeTownItem(user.id, 1)), "missing");
  for (const id of [2, 3, 4]) ok(removeTownItem(user.id, id));
  assert.deepEqual(getTownState(user.id), { items: [], income: 15, value: 0, balance: 15, peak: 12, era: 3 });
  // 허문 것의 번호는 다시 쓰지 않는다(화면이 번호로 완공 축하를 기억한다)
  const hut = ok(placeTownItem(user.id, "hut-a", 0));
  assert.equal(hut.item?.id, 5);
  assert.equal(hut.town.balance, 5);
  assert.deepEqual(marks(user.id), { peak: 12, seq: 5 });
  assert.equal(get<{ n: number }>("SELECT COUNT(*) AS n FROM town_items WHERE user_id = ?", user.id)?.n, 1);

  const snap = getCompanionSnapshot(user.id);
  assert.equal(snap.xp, 45);
  assert.equal(snap.tier, 3);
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

  // 오래 쉬면 콩이가 낮잠을 잔다(지은 것과 자원은 그대로).
  const later = getCompanionSnapshot(user.id, Date.now() + SLEEP_AFTER_MS + 60_000);
  assert.equal(later.sleepy, true);
  assert.deepEqual(later.town, snap.town, "a nap keeps the village and the 자원");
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

  // 예전 캐릭터·예전 마을의 행: 경험치는 모두 자원이 되고, 마을은 텅 빈 들판에서 다시 시작한다. 지어 준 이름은 그대로다.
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
  assert.deepEqual(legacySnap.town, { items: [], income: 86, value: 0, balance: 86, peak: 0, era: 1 });
  assert.equal(legacySnap.village.name, "콩이네 마을");
  grantCompanionReward(legacy.id, { sourceKind: "check_pass", sourceId: "legacy:c1", fieldSlug: "python" });
  assert.equal(getCompanionSnapshot(legacy.id).fieldAffinity.python, 410);
  assert.equal(getTownState(legacy.id).balance, 88);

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
  assert.equal(mayorSnap.town.balance, 466, "2,300 XP becomes 460 자원 plus the gift");
  const castleTry = placeTownItem(mayor.id, "castle", 0);
  assert.equal(problem(castleTry), "locked", "자원 alone do not open eras: building does");

  // 이름부터 지어 준 사용자(이름 열만 있는 행)도, 행이 아예 없는 사용자도 바로 놓을 수 있다.
  const namer = await findOrCreateGoogleUser({ email: "namer@example.com", subject: "sub-namer-1", name: "이름짓기" });
  assert.equal(renameHero(namer.id, "별님"), "별님");
  assert.equal(getCompanionSnapshot(namer.id).village.name, "별님네 마을");
  ok(placeTownItem(namer.id, "campfire", 0));
  assert.equal(getCompanionSnapshot(namer.id).village.name, "별님네 마을", "placing keeps the name");
  const newbie = await findOrCreateGoogleUser({ email: "newbie@example.com", subject: "sub-newbie-1", name: "새내기" });
  assert.equal(get<{ n: number }>("SELECT COUNT(*) AS n FROM character_state WHERE user_id = ?", newbie.id)?.n, 0);
  const firstTent = ok(placeTownItem(newbie.id, "tent", 0));
  assert.equal(firstTent.item?.id, 1);
  assert.deepEqual(marks(newbie.id), { peak: 4, seq: 1 });
  assert.equal(getCompanionSnapshot(newbie.id).xp, 0);

  // Deleting a user cascades all companion, town & user_fields rows cleanly
  await deleteUser(user.id);
  const afterDel = getCompanionSnapshot(user.id);
  assert.equal(afterDel.xp, 0);
  assert.equal(afterDel.recentRewards.length, 0);
  assert.equal(afterDel.village.customName, "");
  assert.deepEqual(afterDel.town.items, []);
  assert.equal(getUserFields(user.id).length, 0);
  for (const table of ["reward_events", "character_state", "user_fields", "town_items"]) {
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
  const input = { sourceKind: "check_pass" as const, sourceId: `${lesson.id}:${lesson.checks[0].key}`, fieldSlug: field.slug, moduleSlug: mod.slug };
  const reward = awardCompanionReward(user.id, input);
  assert.equal(reward.awarded, true);
  assert.deepEqual(reward.snacks, [
    { kind: "check_pass", xp: REWARD_XP.check_pass },
    { kind: "module_milestone", xp: REWARD_XP.module_milestone },
  ]);
  assert.equal(reward.gainedXp, REWARD_XP.check_pass + REWARD_XP.module_milestone);
  assert.equal(reward.totalXp, 90);
  assert.equal(reward.resources, 18, "10 + 80 XP is 18 자원");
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

test("every town sprite sheet has the right size and every frame drawn", async () => {
  const town = await import("../../src/lib/companion/town");
  const { RESOURCES } = await import("../../src/lib/companion/rules");
  // 그림 시트 크기 = 한 칸 크기 × 칸 수 × 줄 수(주민 시트는 콩 다섯 줄 + 빨간 목도리 콩이 한 줄, 동물은 색깔마다 한 줄)
  assert.equal(town.VILLAGER_ROWS, town.BEAN_KINDS + 1);
  assert.equal(town.HERO_ROW, town.BEAN_KINDS);
  for (const [id, sp] of Object.entries(town.TOWN_SPRITES)) {
    const rows: number = id === "villagers" ? town.VILLAGER_ROWS : (("rows" in sp ? sp.rows : undefined) ?? 1);
    assert.deepEqual(pngSize(pub(sp.url)), { width: sp.w * sp.frames, height: sp.h * rows }, sp.url);
    const alpha = pngAlpha(pub(sp.url));
    // 칸마다 그림이 있다. 세 칸 그림(기본·눈·불빛)의 셋째 칸은 불이 켜지는 건물만 그린다(아래 불빛 검사에서 확인한다).
    for (let row = 0; row < rows; row++) {
      for (let f = 0; f < sp.frames; f++) {
        if (sp.frames === 3 && f === 2 && id !== "site-piles" && id !== "campfire") continue;
        assert.ok(opaqueIn(alpha, f * sp.w, row * sp.h, sp.w, sp.h) > 0, `${id} row ${row} frame ${f} is drawn`);
      }
    }
  }
  assert.equal(town.TOWN_SPRITES.villagers.frames, town.VILLAGER_FRAMES.length);
  assert.equal(Number.isInteger(town.TOWN_SCALE), true, "whole-pixel scale keeps dots crisp");
  const vs = town.TOWN_SPRITES.villagers;
  const villagerAlpha = pngAlpha(pub(vs.url));
  for (let row = 0; row < town.VILLAGER_ROWS; row++) {
    for (let f = 0; f < vs.frames; f++) {
      assert.ok(opaqueIn(villagerAlpha, f * vs.w, row * vs.h, vs.w, vs.h) > 30, `villager row ${row} ${town.VILLAGER_FRAMES[f]}`);
    }
  }
  assert.equal(town.TOWN_SPRITES["site-piles"].frames, RESOURCES.length, "one pile per material at a site");
  // 예전 숲의 그림(큰 나무·그루터기·열매·나르는 자원)은 지웠다
  for (const old of ["bigtree", "stump", "berries", "goods"]) {
    assert.equal(old in town.TOWN_SPRITES, false, old);
    assert.equal(fs.existsSync(pub(`/sprites/town/${old}.png`)), false, `${old}.png is gone`);
  }

  // 밤에 불빛 칸을 겹쳐 그리는 것은 그 칸이 실제로 그려져 있다
  const night = town.planTown({ items: await everyItem(), era: 9, now: kst(2026, 12, 15, 22), seed: 9 });
  const litProps = night.props.filter((p) => p.lit !== null);
  assert.ok(litProps.length > 20);
  for (const p of litProps) {
    const sp = town.TOWN_SPRITES[p.sprite];
    assert.ok(opaqueIn(pngAlpha(pub(sp.url)), p.lit! * sp.w, 0, sp.w, sp.h) > 0, `${p.id} (${p.sprite}) has a light to draw`);
  }
});

test("the empty meadow: just 콩이 and one rabbit; then only what the learner places, built hammer step by hammer step", async () => {
  const town = await import("../../src/lib/companion/town");
  const { josa } = await import("../../src/lib/companion/rules");
  const spring = kst(2026, 5, 12);
  type Items = { id: number; kind: string; x: number }[];
  const plan = (items: Items, extra: Partial<Parameters<typeof town.planTown>[0]> = {}) =>
    town.planTown({ items, era: 9, now: spring, seed: 31, ...extra });

  // 처음엔 텅 빈 들판: 나무 한 그루, 바위 하나 없이 콩이와 토끼 한 마리뿐이다
  const meadow = town.planTown({ items: [], era: 1, now: spring, seed: 31 });
  assert.equal(meadow.empty, true);
  assert.deepEqual(meadow.props, [], "no tree, no rock: nothing stands until the learner builds it");
  assert.equal(meadow.tier.name, "빈 들판");
  assert.equal(meadow.nextTier?.name, "원시 시대");
  assert.equal(meadow.population, 1);
  assert.deepEqual(
    meadow.villagers.map((v) => [v.name, v.hero, v.bean, v.job]),
    [["콩이", true, town.HERO_ROW, "hero-rest"]]
  );
  assert.equal(meadow.heroHome, null);
  assert.deepEqual(
    meadow.pois.map((p) => p.key),
    ["hero-rest"]
  );
  assert.deepEqual(
    meadow.critters.map((c) => c.kind),
    ["rabbit"]
  );
  assert.deepEqual(meadow.sites, []);
  assert.deepEqual(meadow.perches, []);
  assert.equal(meadow.buildings, 0);
  assert.equal(meadow.rails, false);
  assert.equal(meadow.rocket, null);
  assert.deepEqual(meadow.land, { lo: -town.LAND_HALF, hi: town.LAND_HALF });
  assert.equal(meadow.width % 2, 0);
  assert.ok(meadow.width > town.LAND_HALF * 2, "a little room past the field for friends walking in");
  assert.ok(meadow.height >= 30, "room for the speech bubble");
  assert.deepEqual(plan([{ id: 1, kind: "bigtree", x: 0 }]).props, [], "pieces of the old wild forest are not drawn");

  const items: Items = [
    { id: 1, kind: "campfire", x: -7 },
    { id: 2, kind: "tent", x: -60 },
    { id: 3, kind: "tent", x: 40 },
    { id: 4, kind: "tree-round", x: -120 },
    { id: 5, kind: "tree-pine", x: 120 },
    { id: 6, kind: "bush", x: 70 },
    { id: 7, kind: "grass", x: 90 },
    { id: 8, kind: "bush", x: 150 },
    { id: 9, kind: "wildflowers", x: -30 },
    { id: 10, kind: "log", x: 12 },
    { id: 11, kind: "windmill", x: 160 },
    { id: 12, kind: "deco-balloon", x: 0 },
  ];
  items.forEach((it, i) => assert.equal(town.fitProblem(items.slice(0, i), it.kind, it.x), null, `${it.kind} fits`));
  const v = plan(items);
  assert.deepEqual(plan(items), v, "the same village is drawn the same way every time");
  assert.equal(v.empty, false);
  for (const it of items) {
    const def = town.itemDef(it.kind)!;
    const body = v.props.find((p) => p.id === town.itemPropId(it.id));
    assert.ok(body, `${it.kind} is drawn`);
    assert.equal(body.name, def.name);
    assert.equal(body.kind, def.kind);
    assert.equal(body.item, it.id);
    assert.equal(body.done, true);
    assert.equal(body.site, undefined);
    // 놓을 때 보던 그림자와 똑같은 자리에 선다(덧그림 포함)
    const byName = (a: { sprite: string }, b: { sprite: string }) => a.sprite.localeCompare(b.sprite);
    const drawn = v.props.filter((p) => p.item === it.id).map((p) => ({ sprite: p.sprite, x: p.x, y: p.y }));
    assert.deepEqual(drawn.sort(byName), town.itemParts(def, it.x).sort(byName), `${it.kind} stands where its shadow was`);
  }
  for (let i = 1; i < v.props.length; i++) assert.ok(v.props[i - 1].z <= v.props[i].z, "drawn back to front");
  assert.equal(v.buildings, 3, "two tents and a windmill; fires, trees and flowers are not buildings");
  assert.equal(v.props.find((p) => p.id === "item-1")?.anim, 3, "the campfire flickers");
  assert.equal(v.props.find((p) => p.id === "item-11-blades")?.anim, 2, "the windmill turns");
  assert.equal(v.props.find((p) => p.id === "item-12")?.y, town.SKY_Y, "the balloon floats");
  // 콩이는 첫 집으로 이사하고, 다음 집에는 새 친구가 산다
  assert.equal(v.population, 2);
  assert.ok(v.heroHome !== null && v.heroHome > -60 && v.heroHome < -42, "콩이 moves into the first house");
  assert.equal(v.pois.find((p) => p.key === "hero-home")?.label, "천막");
  assert.equal(v.villagers[0].homeX, v.heroHome);
  assert.equal(v.villagers[1].hero, false);
  assert.ok(v.villagers[1].homeX > 40 && v.villagers[1].homeX < 58, "a friend moves into the second");
  assert.equal(v.campfireX, 0);
  assert.equal(v.pois.find((p) => p.key === "hero-rest")?.x, -16, "콩이 rests beside the first campfire");
  // 덤불·풀숲 셋에 토끼가 한 마리 더, 나무마다 새가, 꽃에는 나비가 찾아온다
  const kinds = (p: typeof v) => p.critters.map((c) => c.kind).sort();
  assert.deepEqual(kinds(v), ["bird", "bird", "butterfly", "rabbit", "rabbit"]);
  assert.deepEqual(
    v.critters
      .filter((c) => c.kind === "bird")
      .map((c) => c.perch)
      .sort(),
    ["item-4", "item-5"]
  );

  // 짓는 중: 주민이 공사장 양옆(높은 것은 비계 위)에서 망치질한다. 새로 놓은 것부터 짓는다
  const building = plan(items, { building: { 3: 0, 11: 1 } });
  assert.deepEqual(
    building.sites.map((s) => [s.id, s.steps, s.done]),
    [
      ["item-11", 5, 1],
      ["item-3", 2, 0],
    ],
    "the newest site first"
  );
  assert.deepEqual(building.sites.find((s) => s.id === "item-3")?.spots, ["item-3:site-l", "item-3:site-r"], "a low tent is built from the ground");
  assert.deepEqual(building.sites.find((s) => s.id === "item-11")?.spots, ["item-11:site-l", "item-11:site-r", "item-11:site-top"]);
  assert.equal(building.pois.find((p) => p.key === "item-11:site-top")?.y, 6, "a builder stands on the scaffold at the rows built so far");
  const mill = building.props.find((p) => p.id === "item-11")!;
  assert.deepEqual(mill.site, { pct: 0.2, rows: 6, deck: 6 });
  assert.equal(mill.building, false);
  assert.equal(mill.lit, null);
  assert.equal(building.props.some((p) => p.id === "item-11-blades"), false, "no blades until it is done");
  assert.ok(building.props.some((p) => p.id === "item-11-pile2"), "a big site has two piles of materials");
  assert.ok(building.props.some((p) => p.id === "item-3-pile") && !building.props.some((p) => p.id === "item-3-pile2"));
  assert.equal(building.population, 1, "nobody moves into a tent that is still going up");
  assert.equal(building.villagers[0].job, "item-11:site-l", "콩이 grabs a hammer");
  assert.deepEqual(plan(items, { building: { 3: 2 } }), v, "the last hammer step finishes it");
  assert.deepEqual(plan(items, { building: { 3: 9 } }), v);
  assert.equal(plan(items, { building: { 3: -1 } }).sites[0].pct, 0);

  // 기차역은 철길을 깔고, 다 만든 로켓은 가끔 날아오른다
  const space = plan([
    { id: 1, kind: "station", x: -100 },
    { id: 2, kind: "rocket", x: 50 },
  ]);
  assert.equal(space.rails, true);
  assert.equal(space.rocket, "item-2-ship");
  const ship = space.props.find((p) => p.id === "item-2-ship")!;
  assert.deepEqual([ship.x, ship.y, ship.item], [58, town.LAUNCH_DECK, 2]);
  const launching = plan([{ id: 2, kind: "rocket", x: 50 }], { building: { 2: 3 } });
  assert.equal(launching.rocket, null, "a rocket still being made does not fly");
  assert.ok(launching.props.find((p) => p.id === "item-2-ship")?.site, "the rocket rises with its pad");

  // 계절과 밤: 겨울엔 지붕에 눈, 나무는 계절 칸, 나비·반딧불은 겨울에 없고 여름밤엔 반딧불이 뜬다
  const winterNight = plan(items, { now: kst(2026, 12, 15, 22) });
  assert.equal(winterNight.night, true);
  assert.equal(winterNight.season, "winter");
  assert.equal(winterNight.props.find((p) => p.id === "item-2")?.frame, 1, "snow on the roof");
  assert.equal(winterNight.props.find((p) => p.id === "item-4")?.frame, 3, "a winter tree");
  assert.deepEqual(kinds(winterNight), ["bird", "bird", "rabbit", "rabbit"]);
  assert.ok(winterNight.villagers.some((x) => x.nightOwl), "a night owl stays by the fire");
  const summerNight = plan(items, { now: kst(2026, 7, 10, 22) });
  assert.equal(summerNight.props.find((p) => p.id === "item-4")?.frame, 1);
  assert.equal(summerNight.critters.filter((c) => c.kind === "firefly").length, 3, "fireflies glow by the flowers and trees");
  assert.equal(
    plan(items, { now: kst(2026, 12, 15), building: { 2: 0 } }).props.find((p) => p.id === "item-2")?.frame,
    0,
    "a site has no snowy roof yet"
  );

  // 주인공 이름은 콩이 몫이고, 친구는 서로 다른 이름이다. 주민 수에는 끝이 있다
  const crowd = plan(
    Array.from({ length: 20 }, (_, i) => ({ id: i + 1, kind: "inn", x: -town.LAND_HALF + i * 27 })),
    { heroName: "완두" }
  );
  assert.equal(crowd.population, town.MAX_VILLAGERS);
  assert.equal(crowd.villagers[0].name, "완두");
  assert.equal(new Set(crowd.villagers.map((x) => x.name)).size, crowd.villagers.length, "every friend has a different name");
  assert.equal(plan([], { heroName: "   " }).villagers[0].name, "콩이");

  // 주민의 말: 마을 이야기만 하고, 짓는 것마다 알맞은 말을 쓴다(모닥불은 피우고, 나무는 심는다)
  const ctx = (p: typeof v) => ({ plan: p, villageName: "콩이네 마을", heroName: "콩이" });
  const heard = (p: typeof v, who: number) => new Set(Array.from({ length: 80 }, (_, i) => town.villagerLine(ctx(p), p.villagers[who], i / 80)));
  const alone = heard(meadow, 0);
  assert.ok(alone.has("들판에서 혼자 지내지만 토끼가 있어서 안 심심해요"));
  assert.ok(alone.has("집을 지어 주면 제가 먼저 이사할래요!"));
  assert.ok(alone.has("텅 빈 들판이에요. 첫 모닥불을 피워 볼까요?"));
  const hero = heard(v, 0);
  assert.ok(hero.has("제 집이 생겨서 정말 좋아요. 아늑해요!"));
  assert.ok(hero.has("친구가 1명이나 생겼어요. 처음엔 저 혼자였는데!"));
  assert.ok(heard(v, 1).has(`저는 ${josa(v.villagers[1].name, "이에요/예요")}. 콩이가 반겨 줘서 이사 왔어요!`), "friends say who welcomed them");
  const kindling = plan([{ id: 1, kind: "campfire", x: -7 }], { building: { 1: 0 } });
  assert.equal(kindling.villagers[0].job, "item-1:site-l");
  assert.ok(heard(kindling, 0).has("모닥불을 피우는 중이었어요!"), "a campfire is lit, not built");
  assert.ok(heard(plan([{ id: 1, kind: "tree-round", x: 0 }], { building: { 1: 0 } }), 0).has("참나무를 심는 중이었어요!"));
  assert.ok(heard(building, 0).has("풍차를 짓는 중이었어요!"));
  assert.ok(heard(space, 0).has("우리 마을이 별까지 닿았어요. 정말 멋져요!"));
  for (const p of [meadow, v, building, kindling, crowd, winterNight]) {
    for (const who of p.villagers) {
      for (let i = 0; i < 20; i++) {
        const line = town.villagerLine(ctx(p), who, i / 20);
        assert.ok(line.length > 0 && !line.includes("undefined"), line);
        assert.ok(!/분야|학당|공부/.test(line), `the village talks about the village, not the lessons: ${line}`);
        assert.ok(!line.includes("모닥불을 짓"), line);
      }
    }
  }
  assert.ok(town.villagerLine(ctx(v), v.villagers[0], 7).length > 0, "rolls out of range stay in the list");
  assert.equal(town.townSeed("same"), town.townSeed("same"));
});

test("everything the learner can build, and every animal, has a name tag and a tap reaction", async () => {
  const town = await import("../../src/lib/companion/town");
  const items = await everyItem();
  const allSites = Object.fromEntries(items.map((it) => [it.id, 0]));
  const seasons = [kst(2026, 4, 10), kst(2026, 7, 10), kst(2026, 7, 10, 23), kst(2026, 10, 10), kst(2026, 12, 20), kst(2026, 12, 20, 23)];
  const seen = new Set<string>();
  for (const now of seasons) {
    for (const building of [undefined, allSites]) {
      const p = town.planTown({ items, era: 9, now, seed: 31, building });
      const byId = new Map(p.props.map((x) => [x.id, x]));
      for (const prop of p.props) {
        // 겹쳐 그린 그림(풍차 날개·발사대 위 로켓·공사장 재료 더미)은 주인 그림의 이름으로 빛나고 움직인다
        const owner = byId.get(town.townOwnerId(prop.id));
        assert.ok(owner, `${prop.id} belongs to a drawn prop`);
        const thing = town.townThing(owner, p.season);
        assert.ok(thing, `${prop.id} (${prop.sprite}) can be hovered and tapped`);
        assert.ok(thing.label.length > 0 && !thing.label.includes("undefined"), `${prop.id}: ${thing.label}`);
        assert.ok(thing.sound.length > 0, `${prop.id} makes a sound`);
        if (owner.site) assert.match(thing.label, / · \S+는 중$/, "a site says it is going up");
        else assert.equal(thing.label, town.itemDef(owner.kind!)?.name, "the name tag is the name in the build list");
        seen.add(thing.label);
      }
      for (const c of p.critters) {
        const thing = town.critterThing(c);
        assert.ok(thing.label.length > 0 && thing.sound.length > 0, c.id);
        seen.add(thing.label);
      }
    }
  }
  for (const d of town.BUILD_ITEMS) assert.ok(seen.has(d.name), `${d.name} has a name tag`);
  for (const label of ["파랑새", "울새", "노랑나비", "분홍나비", "반딧불이", "모닥불 · 피우는 중", "참나무 · 심는 중", "천막 · 치는 중", "초가 오두막 · 짓는 중"]) {
    assert.ok(seen.has(label), `${label} shows up`);
  }
  assert.deepEqual(town.critterThing({ kind: "rabbit", variant: 0 }), { label: "흰 토끼", sound: "깡충!", chips: null, motion: null });
  assert.equal(town.critterThing({ kind: "rabbit", variant: 1 }).label, "갈색 토끼");
  assert.equal(town.townOwnerId("item-12-blades"), "item-12");
  assert.equal(town.townOwnerId("item-12-ship"), "item-12");
  assert.equal(town.townOwnerId("item-12-pile"), "item-12");
  assert.equal(town.townOwnerId("item-12-pile2"), "item-12");
  assert.equal(town.townOwnerId("item-12"), "item-12");
  assert.equal(town.townOwnerId("item-120"), "item-120");

  // 계절마다 다른 것이 떨어진다: 봄·여름 풀잎, 가을 단풍잎, 겨울엔 눈(바스락 대신 사르륵)
  const tree = { sprite: "tree-round" as const, name: "참나무", frame: 0, site: undefined };
  assert.deepEqual(town.townThing(tree, "summer"), { label: "참나무", sound: "바스락!", chips: "leaf", motion: "sway" });
  assert.equal(town.townThing(tree, "autumn")?.chips, "fall");
  assert.deepEqual(town.townThing(tree, "winter"), { label: "참나무", sound: "사르륵!", chips: "snow", motion: "sway" });
  assert.equal(town.townThing({ sprite: "bush", name: undefined, frame: 0, site: undefined }, "winter")?.chips, "snow");
  assert.equal(town.townThing({ sprite: "rock", name: undefined, frame: 1, site: undefined }, "winter")?.chips, "stone", "rocks stay rocks in the snow");
  // 짓는 중인 것은 망치 소리가 나고 흔들리지 않는다
  assert.deepEqual(
    town.townThing({ sprite: "hut-a", name: "초가 오두막", kind: "hut-a", frame: 0, site: { pct: 0.4, rows: 7, deck: 0 } }, "spring"),
    { label: "초가 오두막 · 짓는 중", sound: "뚝딱뚝딱!", chips: "wood", motion: null }
  );
  assert.equal(
    town.townThing({ sprite: "campfire", name: "모닥불", kind: "campfire", frame: 0, site: { pct: 0, rows: 0, deck: 0 } }, "spring")?.label,
    "모닥불 · 피우는 중"
  );
  assert.equal(town.townThing({ sprite: "site-piles", name: undefined, frame: 1, site: undefined }, "spring")?.label, "쌓아 둔 재료");
  assert.equal(town.townThing({ sprite: "hut-b", name: "둥근 초가집", frame: 0, site: undefined }, "spring")?.sound, "똑똑!");
  assert.equal(town.townThing({ sprite: "villagers", name: undefined, frame: 0, site: undefined }, "spring"), null, "villagers are not props");
  // 문을 두드리면 나온 주민이 인사한다
  for (let i = 0; i < 10; i++) {
    assert.ok(town.doorLine(true, i / 10).length > 0);
    assert.ok(town.doorLine(false, i / 10).length > 0);
  }
  assert.equal(town.doorLine(false, 0), "누구세요?");
  assert.equal(town.doorLine(true, 0), "불렀어요?");
  assert.ok(town.doorLine(false, 5).length > 0, "rolls out of range stay in the list");
});
