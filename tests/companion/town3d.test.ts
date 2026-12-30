import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

// 3D 마을 가운데 브라우저 없이 확인할 수 있는 것: 모형의 크기, 걷는 길, 주민의 하루, 미리 찍어 둔 그림.

/** 놓인 것 하나: 왼쪽 뒤 칸(x, z)과 돌린 횟수(r) */
const put = (id: number, kind: string, x: number, z: number, r = 0) => ({ id, kind, x, z, r });
type Items = ReturnType<typeof put>[];

/** 한국 시간(KST) 그 날 그 시각의 밀리초 */
const kst = (y: number, mo: number, d: number, h = 12) => Date.UTC(y, mo - 1, d, h - 9);

/** 모든 시대의 과제를 하나씩, 모닥불 둘레에 띄엄띄엄 방향을 바꾸어 가며 지은 마을 */
async function city(): Promise<Items> {
  const { ERA_QUESTS, nearestSpot } = await import("../../src/lib/companion/town");
  const items: Items = [put(1, "campfire", 0, 0)];
  ERA_QUESTS.flat().slice(1).forEach((q, i) => {
    const angle = i * 2.4 + 0.6;
    const away = 4 + Math.sqrt(i) * 2.2;
    const at = nearestSpot(items, q.kinds[0], Math.sin(angle) * away, Math.cos(angle) * away, i % 4, undefined, 9);
    assert.ok(at, `there is room for ${q.name}`);
    items.push({ id: items.length + 1, kind: q.kinds[0], ...at });
  });
  return items;
}

test("every item and every wild thing has a model that stands on its own tiles, in every season", async () => {
  const { Library } = await import("../../src/components/companion/town3d/library");
  const { BUILD_ITEMS } = await import("../../src/lib/companion/town");
  const { SEASONS } = await import("../../src/lib/companion/world");
  const lib = new Library();
  for (const d of BUILD_ITEMS) {
    const [w, l] = d.size;
    for (const season of SEASONS) {
      for (const look of [0, 1, 2]) {
        const { box, body } = lib.shape(d.kind, look, "ready", season);
        assert.ok(body.getAttribute("position").count > 0, `${d.kind} is drawn`);
        assert.ok(box.max.y > 0.3 && box.max.y < 8, `${d.kind} is ${box.max.y.toFixed(1)} tall`);
        assert.ok(box.min.y > -0.3, `${d.kind} does not reach below the ground`);
        // 처마나 깃발이 조금 나오는 것은 괜찮다
        const over = Math.max(-box.min.x - w / 2, box.max.x - w / 2, -box.min.z - l / 2, box.max.z - l / 2);
        assert.ok(over < 0.3, `${d.kind} hangs ${over.toFixed(2)} over its tiles`);
      }
    }
  }
  for (const [kind, state] of [["tree-round", "stump"], ["tree-pine", "sapling"], ["bush", "bare"], ["rock", "rubble"], ["boulder", "rubble"]] as const) {
    const shape = lib.shape(kind, 0, state, "autumn");
    assert.ok(shape.body.getAttribute("position").count > 0, `${kind} ${state}`);
    assert.ok(shape.box.max.y <= lib.shape(kind, 0, "ready", "autumn").box.max.y, `a ${state} is no taller than the ${kind}`);
  }
  // 같은 모형은 한 번만 만든다
  assert.equal(lib.shape("tent", 0, "ready", "spring"), lib.shape("tent", 2, "ready", "winter"));
  lib.dispose();
});

test("friends can walk to every place in a grown village without crossing a wall or the sea", async () => {
  const { planTown } = await import("../../src/lib/companion/life");
  const { Walkways } = await import("../../src/components/companion/town3d/path");
  const { shoreDistance } = await import("../../src/components/companion/town3d/terrain");
  const plan = planTown({ items: await city(), era: 9, now: kst(2026, 5, 12), seed: 31 });
  const ways = new Walkways();
  ways.set(plan.props);
  assert.equal(ways.free(0, 200), false, "the sea is no place to walk");
  const start = plan.pois.find((p) => p.key === "hero-rest")!;
  let reached = 0;
  for (const p of plan.pois) {
    const way = ways.find(start, p);
    if (way.length === 0) continue;
    const end = way[way.length - 1];
    if (Math.hypot(end.x - p.x, end.z - p.z) < 1.7) reached++;
    // 두 걸음 사이도 막힌 곳을 지나지 않는다(모서리를 살짝 스치는 것은 괜찮고, 마지막 한 걸음은 서는 자리까지다)
    const open = (x: number, z: number) => [-0.12, 0, 0.12].some((dx) => [-0.12, 0, 0.12].some((dz) => ways.free(x + dx, z + dz)));
    for (let i = 1; i < way.length - 1; i++) {
      const [a, b] = [way[i - 1], way[i]];
      for (let k = 0; k <= 20; k++) assert.ok(open(a.x + ((b.x - a.x) * k) / 20, a.z + ((b.z - a.z) * k) / 20), `on the way to ${p.key}`);
    }
    for (const s of way) assert.ok(shoreDistance(s.x, s.z) > 3, "nobody walks into the sea");
  }
  assert.ok(reached >= plan.pois.length * 0.9, `${reached} of ${plan.pois.length} places can be reached`);

  // 성문은 가운데로 지나가고, 성벽은 돌아서 간다
  const wall = (kind: string) => {
    ways.set(planTown({ items: [put(1, kind, -1, 0), put(2, "wall", -4, 0), put(3, "wall", 2, 0)], era: 9, now: kst(2026, 5, 12), seed: 31 }).props.filter((p) => p.item));
    return ways.find({ x: 0.5, z: -2 }, { x: 0.5, z: 3 }).reduce((far, s) => Math.max(far, Math.abs(s.x - 0.5)), 0);
  };
  assert.ok(wall("gate") < 1, "through the gate");
  assert.ok(wall("wall") > 4, "around the wall");
});

/** 주민만 따로 살려 본다: 그리는 쪽(지은 것의 흔들림, 부스러기)은 흉내만 낸다 */
async function crew(still = false) {
  const { Crew } = await import("../../src/components/companion/town3d/brain");
  const { Walkways } = await import("../../src/components/companion/town3d/path");
  const { LANDING } = await import("../../src/components/companion/town3d/scenery");
  const ways = new Walkways();
  const said: string[] = [];
  const steps: number[] = [];
  const gathered: string[] = [];
  let woke = 0;
  const props = { ridden: new Set<string>(), placed: new Map(), deckOf: () => 0.8, fell() {}, move() {}, knock() {} };
  const people = new Crew(
    ways,
    props as unknown as ConstructorParameters<typeof Crew>[1],
    { burst() {} } as unknown as ConstructorParameters<typeof Crew>[2],
    {
      step: (item) => steps.push(item),
      gathered: (id) => gathered.push(id),
      word: (text) => said.push(text),
      landed() {},
      woke: () => woke++,
    },
    still
  );
  let t = 0;
  return {
    people,
    steps,
    gathered,
    said,
    woke: () => woke,
    set(plan: Parameters<typeof people.set>[0], sleepy = false) {
      ways.set(plan.props);
      people.set(plan, sleepy, LANDING);
    },
    /** seconds초 동안 1/30초씩 산다 */
    live(seconds: number, each?: () => void) {
      for (const end = t + seconds; t < end; ) {
        t += 1 / 30;
        people.tick(1 / 30, t);
        each?.();
      }
    },
    ways,
  };
}

test("콩이 and friends live through the day: they build what is placed, bring back what is asked for and never leave the island", async () => {
  const { planTown } = await import("../../src/lib/companion/life");
  const { buildSteps, itemDef } = await import("../../src/lib/companion/town");
  const { shoreDistance } = await import("../../src/components/companion/town3d/terrain");
  const day = kst(2026, 5, 12);
  const items = [put(1, "campfire", 0, 0), put(2, "tent", -5, -1), put(3, "tent", 4, -1, 1), put(4, "deco-bench", -1, 3), put(5, "deco-swing", 3, 4), put(6, "well", -4, 4)];
  const village = (building: Record<number, number> = {}, now = day) => planTown({ items, era: 4, now, seed: 31, building });

  // 짓기: 놓은 것마다 망치질 수를 채우면 끝난다
  const c = await crew();
  c.set(village({ 3: 0 }));
  const need = buildSteps(itemDef("tent")!);
  let done = 0;
  for (let k = 0; k < 40 && done < need; k++) {
    c.live(1);
    if (c.steps.length > done) {
      done = c.steps.length;
      c.set(village({ 3: done }));
    }
  }
  assert.ok(done >= need, "the tent is up within 40 seconds");
  assert.ok(c.steps.every((id) => id === 3));
  assert.ok(c.said.includes("뚝딱!"));
  c.set(village());
  assert.equal(c.people.beans.size, 2, "and a friend moves in");

  // 모으기: 나무로 달려가 베고, 서버가 받아 준 뒤에 끝난다
  const tree = village().sources.filter((s) => s.kind === "tree").sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
  assert.equal(c.people.gather("wild-9999"), false, "there is nothing there");
  assert.equal(c.people.gather(tree.id), true);
  assert.equal(c.people.gather(tree.id), false, "once is enough");
  c.live(14);
  assert.deepEqual(c.gathered, [], "the tree stays up until the server says yes");
  c.people.confirm(tree.id);
  c.live(6);
  assert.deepEqual(c.gathered, [tree.id]);
  assert.ok(c.said.includes("나무 +3"));
  // 거절되면 하던 일을 그만둔다
  const bush = village().sources.find((s) => s.kind === "bush")!;
  c.people.gather(bush.id);
  c.live(1);
  c.people.cancel(bush.id);
  c.live(20);
  assert.deepEqual(c.gathered, [tree.id]);

  // 다섯 분 동안 지켜본다: 아무도 바다로 나가거나 벽 속에 서지 않는다
  let outside = 0;
  c.live(300, () => {
    for (const b of c.people.beans.values()) {
      assert.ok(Number.isFinite(b.x + b.y + b.z), "everyone is somewhere");
      assert.ok(shoreDistance(b.x, b.z) > 2, `${b.v.name} stays on land`);
      if (b.mode === "act" && !b.up && b.y === 0 && !c.ways.free(b.x, b.z)) outside++;
    }
  });
  assert.ok(outside < 300 * 30 * 2 * 0.1, "friends stand on open ground, not inside houses");

  // 밤: 모닥불 곁의 콩이와 올빼미 친구 하나만 밖에 있다. 새 주민은 바닷가에서 걸어온다
  const night = await crew();
  const many = Array.from({ length: 6 }, (_, i) => put(10 + i, "tent", -8 + i * 3, 7));
  night.set(planTown({ items: [...items, ...many], era: 4, now: kst(2026, 5, 12, 22), seed: 31 }));
  const awake = [...night.people.beans.values()].filter((b) => b.mode !== "inside").map((b) => b.v.id);
  assert.deepEqual(awake.sort(), [0, 1]);
  night.live(30);
  assert.ok([...night.people.beans.values()].filter((b) => b.mode === "inside").length >= 6, "the others sleep on");
});

test("a sleeping 콩이 gets up for work, and with reduced motion everything is done at once", async () => {
  const { planTown } = await import("../../src/lib/companion/life");
  const day = kst(2026, 5, 12);
  const napping = await crew();
  const wild = planTown({ items: [], era: 1, now: day, seed: 31 });
  napping.set(wild, true);
  assert.equal(napping.people.beans.get(0)?.act, "nap");
  napping.live(5);
  assert.equal(napping.people.beans.get(0)?.act, "nap", "콩이 sleeps until something happens");
  const tree = wild.sources.find((s) => s.kind === "tree")!;
  napping.people.gather(tree.id);
  napping.live(3);
  assert.equal(napping.woke(), 1);
  assert.notEqual(napping.people.beans.get(0)?.act, "nap");
  // 들어 올렸다가 놓으면 땅에 내려선다
  assert.deepEqual(napping.people.grab(0), { napping: false });
  napping.people.hold(0, 1, 2, 1);
  napping.people.drop(0, false, true);
  napping.live(2);
  assert.equal(napping.people.beans.get(0)?.y, 0);

  const calm = await crew(true);
  const items = [put(1, "campfire", 0, 0)];
  calm.set(planTown({ items, era: 1, now: day, seed: 31, building: { 1: 0 } }));
  assert.deepEqual(calm.steps, [1], "the campfire is lit without a walk");
  calm.people.gather(tree.id);
  calm.people.confirm(tree.id);
  assert.deepEqual(calm.gathered, [tree.id]);
});

/** WebP 파일의 머리에서 그림의 크기와 투명한 곳이 있는지를 읽는다 */
function webpSize(b: Buffer) {
  assert.equal(b.toString("latin1", 0, 4) + b.toString("latin1", 8, 12), "RIFFWEBP");
  const chunk = b.toString("latin1", 12, 16);
  if (chunk === "VP8X") return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1, hasAlpha: (b[20] & 16) !== 0 };
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, hasAlpha: ((bits >> 28) & 1) === 1 };
  }
  return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, hasAlpha: false };
}

test("the pictures shown outside the village are all there: 콩이 in nine outfits, one picture for every item and the landing pictures", async () => {
  const { BUILD_ITEMS, TOWN_TIERS } = await import("../../src/lib/companion/town");
  const { HERO_FRAMES, HERO_RATIO } = await import("../../src/components/companion/heroFrames");
  const dir = path.join(process.cwd(), "public", "sprites");
  const sizeOf = (file: string) => webpSize(fs.readFileSync(path.join(dir, file)));
  for (const t of TOWN_TIERS) {
    const { width, height, hasAlpha } = sizeOf(`hero/era-${t.tier}.webp`);
    assert.equal(width, height * HERO_RATIO * HERO_FRAMES.length, `${t.name}: one cell for every frame`);
    assert.equal(hasAlpha, true);
  }
  for (const d of BUILD_ITEMS) assert.deepEqual(sizeOf(`items/${d.kind}.webp`), { width: 160, height: 160, hasAlpha: true }, d.kind);
  assert.deepEqual(fs.readdirSync(path.join(dir, "items")).sort(), BUILD_ITEMS.map((d) => `${d.kind}.webp`).sort(), "and nothing left over");
  for (const file of ["town-phone.webp", "town-wide.webp"]) {
    assert.ok(sizeOf(file).width >= 780, file);
    assert.ok(fs.statSync(path.join(dir, file)).size < 200_000, `${file} stays light`);
  }
});
