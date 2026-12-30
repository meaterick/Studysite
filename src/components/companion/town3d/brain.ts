import type { TownPlan, TownPoi, TownPoint, TownVillager } from "@/lib/companion/life";
import { SOURCE_RES, gatherText, type SourceKind, type SourceLook, type TownSource } from "@/lib/companion/town";
import { restPose, type BeanPose } from "./beans";
import type { Effects } from "./effects";
import type { ToolKind } from "./models/bean";
import type { Step, Walkways } from "./path";
import { swingAngle, type PropField } from "./props";

// 주민의 하루. 마을에서 일하고 쉬고 산책하며, 짓는 것이 생기면 달려가 망치질하고, 고른 나무·바위·덤불에서 재료를 모은다.
// 시간은 모두 초, 자리는 땅의 칸이다. 그리는 일은 beans.ts가 한다.

export interface CrewEvents {
  /** 망치질 한 번을 마쳤다 */
  step: (item: number) => void;
  /** 다 모았다(나무가 넘어갔다) */
  gathered: (source: string) => void;
  /** 떠오르는 글자 */
  word: (text: string, x: number, y: number, z: number, strong?: boolean) => void;
  /** 들었다 놓은(또는 콕 누른) 주민이 땅에 내려섰다 */
  landed: (id: number) => void;
  /** 자던 콩이가 일하러 깨어났다 */
  woke: () => void;
}

const WALK = 1.05;
const STEP_S = 1.5;
const GATHER_S: Record<SourceKind, number> = { tree: 2.4, rock: 2, boulder: 2.6, bush: 1.6 };
const SHOW_S = 1.5;
/** 가는 데 이보다 오래 걸리면(막혔다) 그 자리에서 일을 시작한 것으로 친다 */
const LOST_S = 14;
const GRAVITY = 13;

type Act = "idle" | "work" | "sit" | "cheer" | "nap" | "show" | "wave";

interface Job {
  key: string;
  item: number;
  spot: string;
  bean: number;
  stage: "go" | "work";
  until: number;
  since: number;
}

interface Gather {
  source: string;
  bean: number | null;
  stage: "go" | "work" | "end";
  /** 서버가 받아 주었다 */
  ok: boolean;
  until: number;
  since: number;
  side: Step | null;
}

export interface Bean {
  v: TownVillager;
  pose: BeanPose;
  x: number;
  y: number;
  z: number;
  yaw: number;
  mode: "walk" | "act" | "inside" | "glide" | "fall" | "held";
  act: Act;
  poi: string | null;
  /** poi의 앉을 자리·발판에 올라가 있다 */
  up: boolean;
  path: Step[];
  speed: number;
  until: number;
  glide: { from: TownPoint; to: TownPoint; age: number; life: number; arc: number; then: "act" | "inside" | "leave" } | null;
  vy: number;
  job: string | null;
  task: string | null;
  /** 걸음·도끼질의 박자 */
  beat: number;
  seed: number;
  face: number | null;
  speak: boolean;
  /** 착지한 뒤 눌린 정도 */
  dent: number;
  show: number;
  blink: number;
}

interface Work {
  tool: ToolKind | null;
  /** 한 번 휘두르는 시간 */
  beat: number;
  chips: "wood" | "stone" | "leaf" | "spark" | "water" | null;
  how: "swing" | "pump" | "pick" | "hold";
}
const WORK: Record<string, Work> = {
  chop: { tool: "axe", beat: 0.95, chips: "wood", how: "swing" },
  anvil: { tool: "hammer", beat: 0.6, chips: "spark", how: "swing" },
  farm: { tool: "hoe", beat: 1.15, chips: "leaf", how: "swing" },
  well: { tool: null, beat: 1.3, chips: "water", how: "pump" },
  build: { tool: "hammer", beat: 0.5, chips: "wood", how: "swing" },
  scaffold: { tool: "hammer", beat: 0.5, chips: "wood", how: "swing" },
  fish: { tool: "rod", beat: 3.4, chips: "water", how: "hold" },
  tree: { tool: "axe", beat: 0.6, chips: "wood", how: "swing" },
  rock: { tool: "pick", beat: 0.62, chips: "stone", how: "swing" },
  boulder: { tool: "pick", beat: 0.62, chips: "stone", how: "swing" },
  bush: { tool: "basket", beat: 0.46, chips: "leaf", how: "pick" },
};

const GOING: Record<SourceKind, string> = { tree: "쿵!", rock: "와르르!", boulder: "와르르!", bush: "톡톡!" };
const AFTER: Record<SourceKind, SourceLook> = { tree: "stump", rock: "rubble", boulder: "rubble", bush: "bare" };

const roll = () => Math.random();
const angleTo = (a: Step, b: Step) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k: number) => k * k * (3 - 2 * k);

export class Crew {
  readonly beans = new Map<number, Bean>();
  private plan: TownPlan | null = null;
  private readonly pois = new Map<string, TownPoi>();
  private readonly jobs = new Map<string, Job>();
  private readonly gathers = new Map<string, Gather>();
  /** 들어 보이는 재료(모은 곳이 먼저 사라져도 기억한다) */
  private readonly lastGoods = new Map<number, "wood" | "stone" | "food">();
  private jobSeq = 0;
  private now = 0;
  private lastAssign = 0;
  /** 보는 사람(카메라)이 선 쪽 */
  readonly viewer = { x: 0, z: 0 };

  constructor(
    private readonly ways: Walkways,
    private readonly props: PropField,
    private readonly effects: Effects,
    private readonly events: CrewEvents,
    /** 움직임 줄이기: 주민은 제자리에 서 있고, 짓기와 모으기는 곧바로 끝난다 */
    private readonly still: boolean
  ) {}

  /** 마을이 바뀌었다. 새 주민은 바닷가에서 걸어 들어온다(처음 그릴 때는 제자리에) */
  set(plan: TownPlan, sleepy: boolean, landing: Step) {
    const first = this.plan === null;
    this.plan = plan;
    this.pois.clear();
    for (const p of plan.pois) this.pois.set(p.key, p);
    const seen = new Set<number>();
    for (const v of plan.villagers) {
      seen.add(v.id);
      const b = this.beans.get(v.id);
      if (b) {
        b.v = v;
        continue;
      }
      this.beans.set(v.id, first || this.still ? this.settle(v, sleepy) : this.arriveBy(v, landing));
    }
    for (const id of this.beans.keys()) if (!seen.has(id)) this.beans.delete(id);
    if (this.still) {
      for (const s of plan.sites) for (let k = s.done; k < s.steps; k++) this.events.step(s.item);
      for (const b of this.beans.values()) Object.assign(b, this.settle(b.v, b.act === "nap"));
    }
    this.paintAll(0, 0);
  }

  private blank(v: TownVillager, x: number, z: number, yaw: number): Bean {
    return {
      v,
      pose: restPose(),
      x,
      y: 0,
      z,
      yaw,
      mode: "act",
      act: "idle",
      poi: null,
      up: false,
      path: [],
      speed: WALK,
      until: this.now + 1 + roll() * 5,
      glide: null,
      vy: 0,
      job: null,
      task: null,
      beat: roll(),
      seed: v.id * 1.7 + 0.3,
      face: null,
      speak: false,
      dent: 0,
      show: 1,
      blink: roll() * 4,
    };
  }

  private arriveBy(v: TownVillager, at: Step): Bean {
    const b = this.blank(v, at.x + (roll() - 0.5) * 0.8, at.z + (roll() - 0.5) * 0.8, angleTo(at, { x: 0, z: 0 }));
    const home = this.pois.get(v.home);
    b.act = "wave";
    b.until = this.now + 1.2;
    if (home) b.poi = home.key;
    return b;
  }

  /** 처음 자리: 낮에는 일하거나 쉬고, 밤에는 집 안이나 모닥불 곁 */
  private settle(v: TownVillager, sleepy: boolean): Bean {
    const plan = this.plan!;
    const b = this.blank(v, v.x, v.z, (v.id * 2.1) % 6);
    const at = (p: TownPoi, act: Act) => {
      const on = p.on && !p.enter ? p.on : null;
      b.x = on?.x ?? p.x;
      b.z = on?.z ?? p.z;
      b.y = on?.y ?? 0;
      b.up = on !== null;
      b.poi = p.key;
      b.act = act;
      if (p.face !== undefined) b.yaw = p.face;
      b.until = this.now + 4 + roll() * 9;
    };
    const free = (p: TownPoi | undefined) => p && ![...this.beans.values()].some((o) => o.poi === p.key) && p;
    const rest = this.pois.get("hero-rest");
    if (v.hero && sleepy && rest) {
      at(rest, "nap");
      b.until = Infinity;
      return b;
    }
    if (plan.night) {
      const of = (...kinds: string[]) => plan.pois.filter((p) => kinds.includes(p.kind)).find((p) => free(p));
      const spot = v.hero ? (of("fire", "log") ?? rest) : v.nightOwl ? of("log", "bench", "fire") : undefined;
      if (spot) {
        at(spot, spot.act);
        return b;
      }
      const home = this.pois.get(v.home);
      if (home) {
        b.mode = "inside";
        b.poi = home.key;
        b.x = home.on?.x ?? home.x;
        b.z = home.on?.z ?? home.z;
        b.show = 0;
        b.until = Infinity;
        return b;
      }
    }
    const job = free(this.pois.get(v.job));
    if (job && !job.enter && job.kind !== "build" && job.kind !== "scaffold") at(job, job.act);
    else if (!this.ways.free(b.x, b.z)) {
      const out = this.ways.find({ x: b.x, z: b.z }, { x: 0, z: 0 })[0];
      if (out) [b.x, b.z] = [out.x, out.z];
    }
    return b;
  }

  // ─── 갈 곳 고르기 ───

  private taken(b: Bean, key: string): boolean {
    for (const o of this.beans.values()) if (o !== b && o.poi === key && o.mode !== "inside") return true;
    return false;
  }

  private walk(b: Bean, to: Step, speed: number) {
    const path = this.ways.find(b, to);
    b.path = path.length > 0 ? path : [to];
    b.speed = speed;
    b.mode = "walk";
    b.up = false;
    b.y = 0;
  }

  private choose(b: Bean) {
    const plan = this.plan!;
    b.face = null;
    const visit = (p: TownPoi) => {
      b.poi = p.key;
      this.walk(b, p, WALK * (0.9 + (b.v.id % 5) * 0.06));
    };
    const home = this.pois.get(b.v.home);
    if (plan.night && !b.v.nightOwl && home) return visit(home);
    const ok = (p: TownPoi | undefined): p is TownPoi => {
      if (!p || p.key === b.poi) return false;
      if (p.when === "night" ? !plan.night : p.when === "day" && plan.night) return false;
      // 공사장 자리는 공사 일을 맡은 주민만, 콩이의 집과 쉼터는 콩이만 간다
      if (p.kind === "build" || p.kind === "scaffold") return false;
      if (p.kind === "rest" && !b.v.hero) return false;
      if (p.kind === "home" && p.key !== b.v.home) return false;
      return p.enter || !this.taken(b, p.key);
    };
    const any = (list: TownPoi[]) => list[Math.floor(roll() * list.length)];
    let pick: TownPoi | undefined;
    if (plan.night) pick = any(plan.pois.filter((p) => ["fire", "log", "bench", "stargaze", "rest", "home"].includes(p.kind) && ok(p)));
    else {
      const r = roll();
      const job = this.pois.get(b.v.job);
      if (r < 0.42 && ok(job)) pick = job;
      else if (r < 0.8) pick = any(plan.pois.filter((p) => p.key !== b.v.job && ok(p)));
    }
    if (pick) return visit(pick);
    // 산책: 멀리 나갔으면 마을 가운데 쪽으로
    b.poi = null;
    const { heart } = plan;
    for (let k = 0; k < 12; k++) {
      const a = roll() * Math.PI * 2;
      const r = 1.5 + roll() * 3.5;
      const near = Math.hypot(b.x - heart.x, b.z - heart.z) > 8 ? 0.45 : 0;
      const to = { x: b.x + (heart.x - b.x) * near + Math.sin(a) * r, z: b.z + (heart.z - b.z) * near + Math.cos(a) * r };
      if (!this.ways.free(to.x, to.z)) continue;
      return this.walk(b, to, WALK * 0.85);
    }
    b.mode = "act";
    b.act = "idle";
    b.until = this.now + 3;
  }

  private slide(b: Bean, to: TownPoint, then: "act" | "inside" | "leave", hop: boolean) {
    const far = Math.hypot(to.x - b.x, to.z - b.z);
    b.glide = { from: { x: b.x, y: b.y, z: b.z }, to, age: 0, life: hop ? 0.34 + Math.abs(to.y - b.y) * 0.1 : Math.max(0.3, far / (WALK * 1.1)), arc: hop ? 0.28 : 0, then };
    b.mode = "glide";
    if (far > 0.05) b.face = angleTo(b, to);
  }

  /** 있던 자리를 떠난다: 앉은 자리나 발판에 있었으면 내려온 뒤에 */
  private leave(b: Bean) {
    const p = b.poi ? this.pois.get(b.poi) : undefined;
    if (b.up && p) return this.slide(b, { x: p.x, y: 0, z: p.z }, "leave", p.kind !== "visit" && p.kind !== "station" && p.kind !== "fish");
    if (b.y > 0.3) {
      b.mode = "fall";
      b.vy = 0;
      b.up = false;
      return;
    }
    b.y = 0;
    b.up = false;
    this.choose(b);
  }

  private begin(b: Bean, p: TownPoi) {
    b.mode = "act";
    b.act = p.act;
    b.face = p.face ?? null;
    b.beat = 0;
    b.until = this.now + (p.act === "sit" ? 8 + roll() * 10 : p.act === "work" ? 6 + roll() * 7 : 3 + roll() * 5);
  }

  private arrive(b: Bean) {
    const g = b.task ? this.gathers.get(b.task) : undefined;
    if (g) {
      const src = this.source(g.source);
      if (src) this.startGather(b, g, src);
      else this.dropTask(b, g);
      return;
    }
    b.task = null;
    const job = b.job ? this.jobs.get(b.job) : undefined;
    const p = this.pois.get(job?.spot ?? b.poi ?? "");
    if (job && !p) {
      this.jobs.delete(job.key);
      b.job = null;
    }
    if (!p) {
      b.mode = "act";
      b.act = roll() < 0.18 ? "wave" : "idle";
      b.until = this.now + 2.5 + roll() * 4;
      return;
    }
    if (Math.hypot(p.x - b.x, p.z - b.z) > 1.7) {
      // 가는 사이 그곳이 옮겨졌거나 길이 막혔다
      if (!job) {
        b.poi = null;
        b.mode = "act";
        b.act = "idle";
        b.until = this.now + 1.5;
        return;
      }
    }
    if (p.on) {
      const y = p.kind === "scaffold" ? this.props.deckOf(p.key.split(":")[0]) : p.on.y;
      this.slide(b, { ...p.on, y }, p.enter ? "inside" : "act", !p.enter && p.kind !== "visit" && p.kind !== "station" && p.kind !== "fish");
      return;
    }
    if (job) this.startHammer(b, job);
    else this.begin(b, p);
  }

  private landGlide(b: Bean) {
    const g = b.glide!;
    b.glide = null;
    [b.x, b.y, b.z] = [g.to.x, g.to.y, g.to.z];
    if (g.then === "leave") {
      b.up = false;
      b.y = 0;
      if (b.job || b.task) this.resume(b);
      else this.choose(b);
      return;
    }
    if (g.then === "inside") {
      b.mode = "inside";
      b.up = true;
      const home = b.poi === b.v.home && this.plan!.night && !b.v.nightOwl;
      b.until = home ? Infinity : this.now + 6 + roll() * 8;
      return;
    }
    b.up = true;
    const job = b.job ? this.jobs.get(b.job) : undefined;
    const p = b.poi ? this.pois.get(b.poi) : undefined;
    if (job) this.startHammer(b, job);
    else if (p) this.begin(b, p);
    else this.leave(b);
  }

  // ─── 짓기 ───

  private site(item: number) {
    return this.plan!.sites.find((s) => s.item === item);
  }

  private startHammer(b: Bean, job: Job) {
    const p = this.pois.get(job.spot);
    job.stage = "work";
    job.since = this.now;
    job.until = this.now + STEP_S * (0.85 + roll() * 0.3);
    b.mode = "act";
    b.act = "work";
    b.poi = job.spot;
    b.until = Infinity;
    if (p?.face !== undefined) b.face = p.face;
  }

  private finishStep(job: Job, b: Bean | undefined) {
    this.jobs.delete(job.key);
    if (b?.job === job.key) b.job = null;
    this.events.step(job.item);
    if (!b) return;
    this.events.word("뚝딱!", b.x, b.y + 0.85, b.z);
    b.mode = "act";
    b.act = "work";
    b.until = this.now + 0.9;
  }

  /** 손이 빈 주민: 밖에 있는 주민 → 집 안의 주민, 그 안에서는 가까운 주민 */
  private idle(at: Step): Bean | null {
    let best: Bean | null = null;
    let score = Infinity;
    for (const b of this.beans.values()) {
      if (b.job || b.task || b.act === "nap" || b.mode === "held" || b.mode === "fall" || b.mode === "glide") continue;
      const d = Math.hypot(b.x - at.x, b.z - at.z) + (b.mode === "inside" ? 60 : b.up ? 3 : 0);
      if (d < score) [best, score] = [b, d];
    }
    return best;
  }

  /** 맡은 일을 하러 달려간다. 멀수록 빨리 달린다 */
  private resume(b: Bean) {
    const g = b.task ? this.gathers.get(b.task) : undefined;
    const job = b.job ? this.jobs.get(b.job) : undefined;
    const to = g ? g.side : job ? this.pois.get(job.spot) : undefined;
    if (!to) {
      b.job = b.task = null;
      return this.choose(b);
    }
    const far = Math.hypot(to.x - b.x, to.z - b.z);
    this.walk(b, to, Math.min(7, Math.max(2.7, far / 2.4)));
  }

  private send(b: Bean) {
    b.face = null;
    if (b.mode === "inside") {
      const p = b.poi ? this.pois.get(b.poi) : undefined;
      if (p) return this.slide(b, { x: p.x, y: 0, z: p.z }, "leave", false);
    }
    if (b.up || b.y > 0.3) {
      const p = b.poi ? this.pois.get(b.poi) : undefined;
      if (p) return this.slide(b, { x: p.x, y: 0, z: p.z }, "leave", true);
      b.mode = "fall";
      b.vy = 0;
      b.up = false;
      return;
    }
    this.resume(b);
  }

  private wake() {
    const hero = this.beans.get(0);
    if (!hero || hero.act !== "nap") return;
    hero.act = "cheer";
    hero.until = this.now + 1.2;
    this.events.woke();
  }

  private assign() {
    for (const site of this.plan!.sites) {
      const mine = [...this.jobs.values()].filter((j) => j.item === site.item);
      const room = Math.min(site.steps - site.done, site.spots.length) - mine.length;
      for (let k = 0; k < room; k++) {
        const used = new Set(mine.map((j) => j.spot));
        const spots = site.spots.map((s) => this.pois.get(s)).filter((p): p is TownPoi => !!p && !used.has(p.key));
        if (spots.length === 0) break;
        const b = this.idle(site);
        if (!b) {
          if (this.jobs.size === 0) this.wake();
          return;
        }
        const spot = spots.find((p) => p.key === b.poi) ?? spots.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        const job: Job = { key: `job-${++this.jobSeq}`, item: site.item, spot: spot.key, bean: b.v.id, stage: "go", until: 0, since: this.now };
        this.jobs.set(job.key, job);
        mine.push(job);
        b.job = job.key;
        const here = b.poi === spot.key && b.mode === "act";
        if (here) this.startHammer(b, job);
        else {
          const up = b.up;
          this.send(b);
          if (!up || b.mode === "walk") b.poi = spot.key;
        }
      }
    }
    for (const g of [...this.gathers.values()]) {
      if (g.bean !== null) continue;
      const src = this.source(g.source);
      if (!src) {
        // 모을 곳이 없어졌다(그 자리에 무언가를 놓았다): 서버가 받아 준 일은 마친 것으로 친다
        if (g.ok) {
          this.gathers.delete(g.source);
          this.events.gathered(g.source);
        }
        continue;
      }
      const b = this.idle(src);
      if (!b) {
        if (this.jobs.size === 0) this.wake();
        return;
      }
      g.bean = b.v.id;
      g.since = this.now;
      g.side = this.sideOf(src, b);
      b.task = g.source;
      this.send(b);
    }
  }

  // ─── 모으기 ───

  private source(id: string): TownSource | undefined {
    return this.plan!.sources.find((s) => s.id === id);
  }

  /** 일할 자리: 둘레에서 주민 쪽으로 가까운 빈 곳 */
  private sideOf(src: TownSource, b: Step): Step {
    const base = angleTo(src, b);
    for (let k = 0; k < 16; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
      const at = { x: src.x + Math.sin(a) * src.reach, z: src.z + Math.cos(a) * src.reach };
      if (this.ways.free(at.x, at.z)) return at;
    }
    return { x: src.x + Math.sin(base) * src.reach, z: src.z + Math.cos(base) * src.reach };
  }

  gather(source: string): boolean {
    if (this.gathers.has(source) || !this.plan || !this.source(source)) return false;
    this.gathers.set(source, { source, bean: null, stage: "go", ok: false, until: 0, since: this.now, side: null });
    return true;
  }

  confirm(source: string) {
    const g = this.gathers.get(source);
    if (g) g.ok = true;
    if (g && !this.still) return;
    this.gathers.delete(source);
    const src = this.source(source);
    if (src) this.events.word(gatherText(src.res), src.x, 1.2, src.z, true);
    this.events.gathered(source);
  }

  cancel(source: string) {
    const g = this.gathers.get(source);
    if (!g) return;
    this.gathers.delete(source);
    const b = g.bean === null ? undefined : this.beans.get(g.bean);
    if (b?.task !== source) return;
    b.task = null;
    if (b.mode === "walk" || b.mode === "act") {
      b.mode = "act";
      b.act = "idle";
      b.poi = null;
      b.until = this.now + 1.5;
    }
  }

  private startGather(b: Bean, g: Gather, src: TownSource) {
    g.stage = "work";
    g.since = this.now;
    g.until = this.now + GATHER_S[src.kind] * (0.9 + roll() * 0.2);
    b.mode = "act";
    b.act = "work";
    b.poi = null;
    b.until = Infinity;
    b.beat = 0;
    b.face = angleTo(b, src);
  }

  /** 다 모았다: 나무가 주민 반대쪽으로 넘어가고, 주민이 재료를 머리 위로 들어 보인다 */
  private endGather(b: Bean, g: Gather, src: TownSource) {
    g.stage = "end";
    g.until = this.now + SHOW_S;
    b.act = "show";
    const p = this.props.placed.get(src.id);
    const top = p?.top ?? 1;
    const away = angleTo(b, src);
    this.props.fell(src.id, away, AFTER[src.kind]);
    const chips = src.kind === "tree" ? "wood" : src.kind === "bush" ? "berry" : "stone";
    this.effects.burst(chips, src.x, src.kind === "tree" ? 0.35 : top * 0.5, src.z, 12, { wide: 0.3, up: 2.6 });
    this.events.word(GOING[src.kind], src.x, Math.min(1.9, top + 0.2), src.z);
    this.events.word(gatherText(src.res), b.x, b.y + 1.15, b.z, true);
    this.events.gathered(src.id);
  }

  private dropTask(b: Bean, g: Gather | undefined) {
    b.task = null;
    if (g) {
      g.bean = null;
      g.stage = "go";
    }
    b.mode = "act";
    b.act = "idle";
    b.poi = null;
    b.until = this.now + 1;
  }

  // ─── 들기·쓰다듬기·만세 ───

  /** 맡은 일을 내려놓는다(다른 주민이 이어서 한다) */
  private release(b: Bean) {
    if (b.job) this.jobs.delete(b.job);
    b.job = null;
    const g = b.task ? this.gathers.get(b.task) : undefined;
    b.task = null;
    if (g?.stage === "end") this.gathers.delete(g.source);
    else if (g) {
      g.bean = null;
      g.stage = "go";
    }
  }

  /** 주민을 들어 올린다. 낮잠 중이었으면 true */
  grab(id: number): { napping: boolean } | null {
    const b = this.beans.get(id);
    if (!b || b.mode === "inside" || b.show < 0.5) return null;
    const napping = b.act === "nap";
    if (this.still) {
      if (napping) b.act = "sit";
      this.paintAll(0, 0);
      return { napping };
    }
    this.release(b);
    b.mode = "held";
    b.act = "idle";
    b.glide = null;
    b.up = false;
    b.face = null;
    b.poi = null;
    return { napping };
  }

  hold(id: number, x: number, y: number, z: number) {
    const b = this.beans.get(id);
    if (b?.mode !== "held") return;
    [b.x, b.y, b.z] = [x, y, z];
  }

  /** 놓는다. 끌지 않고 콕 눌렀으면 폴짝 뛴다 */
  drop(id: number, hop: boolean, speak: boolean) {
    const b = this.beans.get(id);
    if (b?.mode !== "held") return;
    b.mode = "fall";
    b.vy = hop ? 3.1 : 0;
    b.speak = speak;
  }

  /** 모두 만세 */
  cheer(seconds: number) {
    for (const b of this.beans.values()) {
      if (b.job || b.task || b.mode === "inside" || b.mode === "held" || b.mode === "fall" || b.mode === "glide" || b.act === "nap" || b.up) continue;
      b.mode = "act";
      b.act = "cheer";
      b.until = this.now + seconds + roll() * 0.6;
    }
  }

  /** 그 집에 있던 주민이 문밖으로 나온다. 아무도 없으면 null, 밤이면 "asleep" */
  callOut(prop: string): Bean | "asleep" | null {
    const inside = [...this.beans.values()].filter((b) => b.mode === "inside" && b.poi?.startsWith(`${prop}:`));
    if (inside.length === 0) return null;
    if (this.plan!.night) return "asleep";
    const b = inside[Math.floor(roll() * inside.length)];
    this.step(b, "wave");
    return b;
  }

  /** 집 안에 있으면 나와서 말한다 */
  bringOut(id: number) {
    const b = this.beans.get(id);
    if (b?.mode === "inside") this.step(b, "idle");
  }

  private step(b: Bean, act: Act) {
    const p = b.poi ? this.pois.get(b.poi) : undefined;
    if (p) [b.x, b.z, b.y] = [p.x + (p.on ? (p.on.x - p.x) * 0.25 : 0), p.z + (p.on ? (p.on.z - p.z) * 0.25 : 0), 0];
    b.up = false;
    b.poi = null;
    b.mode = "act";
    b.act = act;
    b.show = 1;
    b.face = p?.face !== undefined ? p.face + Math.PI : null;
    b.until = this.now + 3.4;
    if (this.still) this.paintAll(0, 0);
  }

  // ─── 시간이 흐른다 ───

  /** 달리거나 일하는 주민이 있으면 true */
  tick(dt: number, t: number): boolean {
    if (!this.plan) return false;
    this.now = t;
    let busy = this.jobs.size > 0 || this.gathers.size > 0;
    for (const job of [...this.jobs.values()]) {
      const b = this.beans.get(job.bean);
      if (!this.site(job.item)) {
        this.jobs.delete(job.key);
        if (b?.job === job.key) {
          b.job = null;
          if (b.mode === "act") [b.act, b.until] = ["idle", t + 0.6 + roll()];
          else if (b.mode === "walk") this.choose(b);
        }
      } else if (job.stage === "go" && t - job.since > LOST_S) this.finishStep(job, undefined);
    }
    for (const g of this.gathers.values()) {
      if (g.stage !== "go" || g.bean === null || t - g.since < LOST_S) continue;
      const b = this.beans.get(g.bean);
      const src = this.source(g.source);
      if (b && src && b.mode === "walk") this.startGather(b, g, src);
    }
    if (t - this.lastAssign > 0.2) {
      this.lastAssign = t;
      this.assign();
    }
    for (const b of this.beans.values()) this.live(b, dt, t);
    for (const b of this.beans.values()) if (b.mode === "held" || b.mode === "fall") busy = true;
    this.props.ridden.clear();
    for (const b of this.beans.values()) if (b.act === "sit" && b.mode === "act" && b.poi?.endsWith(":swing")) this.props.ridden.add(b.poi.split(":")[0]);
    this.paintAll(dt, t);
    return busy;
  }

  private live(b: Bean, dt: number, t: number) {
    const plan = this.plan!;
    b.dent *= Math.exp(-dt * 7);
    b.show += ((b.mode === "inside" ? 0 : 1) - b.show) * Math.min(1, dt * 11);
    switch (b.mode) {
      case "walk": {
        const next = b.path[0];
        if (!next) return this.arrive(b);
        const far = Math.hypot(next.x - b.x, next.z - b.z);
        const go = b.speed * dt;
        b.beat += (go * 5.6) / Math.sqrt(b.speed);
        if (far > 0.02) b.face = angleTo(b, next);
        if (far <= go) {
          [b.x, b.z] = [next.x, next.z];
          b.path.shift();
          if (b.path.length === 0) this.arrive(b);
          return;
        }
        b.x += ((next.x - b.x) / far) * go;
        b.z += ((next.z - b.z) / far) * go;
        return;
      }
      case "glide": {
        const g = b.glide!;
        g.age += dt;
        const k = Math.min(1, g.age / g.life);
        const e = g.arc ? ease(k) : k;
        b.x = g.from.x + (g.to.x - g.from.x) * e;
        b.z = g.from.z + (g.to.z - g.from.z) * e;
        // 다리처럼 불룩한 곳은 먼저 오르고 나중에 평평해진다
        b.y = g.from.y + (g.to.y - g.from.y) * (g.arc ? e : g.to.y > g.from.y ? 1 - (1 - k) ** 2 : 1 - k * k > 0 ? k * k : 1) + g.arc * 4 * k * (1 - k);
        b.beat += dt * 6;
        if (k >= 1) this.landGlide(b);
        return;
      }
      case "inside":
        if (b.until === Infinity && !plan.night) b.until = t + roll() * 8;
        if (t >= b.until) {
          const p = b.poi ? this.pois.get(b.poi) : undefined;
          if (p) this.slide(b, { x: p.x, y: 0, z: p.z }, "leave", false);
          else this.choose(b);
        }
        return;
      case "fall":
        b.vy -= GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y > 0) return;
        b.y = 0;
        b.dent = Math.min(1, 0.45 + Math.abs(b.vy) * 0.08);
        b.vy = 0;
        if (b.job || b.task) return this.resume(b);
        b.mode = "act";
        b.act = "idle";
        b.until = t + 3.2;
        if (b.speak) this.events.landed(b.v.id);
        b.speak = false;
        return;
      case "held":
        b.beat += dt * 7;
        return;
      case "act":
        return this.doing(b, dt, t);
    }
  }

  private doing(b: Bean, dt: number, t: number) {
    const plan = this.plan!;
    const g = b.task ? this.gathers.get(b.task) : undefined;
    if (g) {
      if (g.stage === "end") {
        if (t < g.until) return;
        this.gathers.delete(g.source);
        b.task = null;
        b.act = "idle";
        b.until = t + 0.7 + roll() * 1.4;
        return;
      }
      const src = this.source(g.source);
      if (!src) return this.dropTask(b, g);
      if (this.strike(b, dt, WORK[src.kind], src.kind === "tree" ? 0.5 : 0.35)) this.props.move(src.id, src.kind === "tree" || src.kind === "bush" ? "sway" : "jolt");
      if (t >= g.until && g.ok) this.endGather(b, g, src);
      return;
    }
    const job = b.job ? this.jobs.get(b.job) : undefined;
    const p = b.poi ? this.pois.get(b.poi) : undefined;
    if (job?.stage === "work") {
      if (p?.kind === "scaffold") b.y = this.props.deckOf(p.key.split(":")[0]);
      if (this.strike(b, dt, WORK.build, 0.36)) this.props.knock(`item-${job.item}`);
      if (t >= job.until) this.finishStep(job, b);
      return;
    }
    if (b.act === "nap") {
      const beat = Math.floor(t / 2.4);
      if (beat !== Math.floor((t - dt) / 2.4)) this.events.word("z", b.x + 0.2, b.y + 0.75, b.z);
      return;
    }
    if (b.up && !p) {
      // 앉아 있던 자리나 비계가 없어졌다: 폴짝 뛰어내린다
      b.up = false;
      b.mode = "fall";
      b.vy = 1.4;
      b.poi = null;
      return;
    }
    if (p && b.act !== "cheer" && Math.hypot((b.up && p.on ? p.on.x : p.x) - b.x, (b.up && p.on ? p.on.z : p.z) - b.z) > 1.7) {
      b.up = false;
      return this.choose(b);
    }
    if (!b.up && !this.ways.free(b.x, b.z) && !p) return this.choose(b);
    if (b.act === "work") {
      const w = p && (p.key.endsWith(":anvil") ? WORK.anvil : WORK[p.kind]);
      if (w) this.strike(b, dt, w, 0.4);
    }
    if (t >= b.until || (plan.night && !b.v.nightOwl && !b.v.hero)) {
      if (b.act === "cheer" && p) return this.begin(b, p);
      this.leave(b);
    }
  }

  /** 연장을 한 번 휘두른다. 닿는 순간 true */
  private strike(b: Bean, dt: number, w: Work, reach: number): boolean {
    const before = b.beat % 1;
    b.beat += dt / w.beat;
    const hit = before < 0.66 && (b.beat % 1 >= 0.66 || b.beat % 1 < before);
    if (hit && w.chips) {
      const n = w.how === "hold" ? 2 : 3;
      const far = w.how === "hold" ? 0.95 : reach;
      const y = w.how === "pump" ? 0.55 : w.how === "hold" ? 0.12 : reach >= 0.5 ? 0.42 : 0.3;
      this.effects.burst(w.chips, b.x + Math.sin(b.yaw) * far, b.y + y, b.z + Math.cos(b.yaw) * far, n, { spread: 0.9, up: 1.5, size: 0.7 });
    }
    return hit;
  }

  // ─── 자세 ───

  private paintAll(dt: number, t: number) {
    for (const b of this.beans.values()) this.paint(b, dt, t);
  }

  private paint(b: Bean, dt: number, t: number) {
    const o = b.pose;
    // 이야기할 상대가 곁에 있으면 서로 마주 본다
    let face = b.face;
    const hail = b.act === "wave" || (b.v.hero && b.act === "idle");
    if (b.mode === "act" && (b.act === "idle" || b.act === "wave") && face === null) {
      const sway = Math.sin(t * 0.6 + b.seed) * 0.5;
      face = this.neighbour(b) ?? (hail ? angleTo(b, this.viewer) + sway * 0.5 : b.yaw + sway * Math.min(1, dt * 3));
    }
    if (face !== null) b.yaw += wrap(face - b.yaw) * Math.min(1, dt ? dt * 10 : 1);
    Object.assign(o, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, bob: 0, lean: 0, roll: 0, squash: 1 - b.dent * 0.3, tool: null, goods: null, show: Math.max(0, Math.min(1, b.show)), legL: 0, legR: 0, mood: "open" });
    b.blink -= dt;
    if (b.blink < 0) b.blink = 2.4 + roll() * 3.4;
    const shut = b.blink < 0.13;
    if (shut) o.mood = "closed";
    const s = Math.sin(b.beat);
    if (b.mode === "walk" || (b.mode === "glide" && !b.glide!.arc)) {
      const run = b.mode === "walk" && b.speed > 2;
      const w = run ? 1.15 : 0.75;
      o.legL = s * w;
      o.legR = -s * w;
      o.armL = [-s * w * 0.9, 0.24];
      o.armR = [s * w * 0.9, 0.24];
      o.bob = Math.abs(Math.cos(b.beat)) * (run ? 0.055 : 0.028);
      o.lean = run ? 0.2 : 0.07;
      o.roll = s * 0.05;
      return;
    }
    if (b.mode === "glide" || b.mode === "fall") {
      o.armL = [0.4, 1.5];
      o.armR = [0.4, 1.5];
      o.legL = 0.3;
      o.legR = -0.2;
      o.squash = 1.05;
      if (b.mode === "fall") o.mood = "happy";
      return;
    }
    if (b.mode === "held") {
      const w = Math.sin(b.beat * 1.3);
      o.armL = [0.5, 1.9 + w * 0.35];
      o.armR = [0.5, 1.9 - w * 0.35];
      o.legL = 0.25 + w * 0.45;
      o.legR = 0.25 - w * 0.45;
      o.roll = w * 0.09;
      o.squash = 1.07;
      return;
    }
    const breath = Math.sin(t * 1.9 + b.seed);
    o.squash *= 1 + breath * 0.012;
    const sit = b.act === "sit" || b.act === "nap";
    if (sit) {
      o.bob = -0.065;
      o.legL = 1.42;
      o.legR = 1.42;
      o.armL = [0.45, 0.16];
      o.armR = [0.45, 0.16];
      const drowsy = b.act === "nap" || (this.plan?.night && Math.sin(t * 0.13 + b.seed) > 0.1);
      if (drowsy) {
        o.mood = "closed";
        o.lean = 0.16 + breath * 0.03;
        o.roll = 0.08;
      } else o.roll = Math.sin(t * 0.8 + b.seed) * 0.04;
      if (b.poi?.endsWith(":swing")) {
        const id = b.poi.split(":")[0];
        const p = this.props.placed.get(id);
        const part = p?.shape.parts.find((q) => q.motion === "swing");
        if (p && part) {
          const a = swingAngle(t, p.prop.x, part.rate ?? 1, true);
          const r = part.at[1] - 0.4;
          const dz = -Math.sin(a) * r;
          o.y = part.at[1] - Math.cos(a) * r;
          o.x = p.prop.x + Math.sin(p.prop.turn) * dz;
          o.z = p.prop.z + Math.cos(p.prop.turn) * dz;
          o.lean = a;
          o.legL = o.legR = 1.42 - a * 0.9;
          o.armL = o.armR = [1.5, 0.35];
          if (!shut) o.mood = "happy";
        }
      }
      return;
    }
    if (b.act === "cheer" || b.act === "show") {
      const k = Math.abs(Math.sin(t * 6.4 + b.seed));
      o.bob = k * (b.act === "show" ? 0.05 : 0.15);
      o.armL = [2.75, -0.72 - k * 0.2];
      o.armR = [2.75, -0.72 - k * 0.2];
      o.mood = "happy";
      if (b.act === "show" && b.task) {
        const src = this.source(b.task);
        o.goods = src ? SOURCE_RES[src.kind] : this.lastGoods.get(b.v.id) ?? "wood";
        this.lastGoods.set(b.v.id, o.goods);
      }
      return;
    }
    // 고개를 들어 위를 본다
    if (b.act === "wave" || b.act === "idle") o.lean = hail ? -0.12 : -0.05;
    if (b.act === "wave") {
      o.armR = [2.8, -0.75 + Math.sin(t * 9) * 0.35];
      o.armL = [0, 0.22];
      o.mood = "happy";
      return;
    }
    o.armL = [breath * 0.05, 0.2 + breath * 0.02];
    o.armR = [-breath * 0.05, 0.2 + breath * 0.02];
    if (b.act !== "work") return;
    const g = b.task ? this.gathers.get(b.task) : undefined;
    const src = g && this.source(g.source);
    const p = b.poi ? this.pois.get(b.poi) : undefined;
    const w = src ? WORK[src.kind] : b.job ? WORK.build : p ? (p.key.endsWith(":anvil") ? WORK.anvil : WORK[p.kind]) : undefined;
    if (!w) return;
    o.tool = w.tool;
    const c = b.beat % 1;
    if (w.how === "swing") {
      const lift = c < 0.5 ? 0.75 + ease(c / 0.5) * 1.85 : c < 0.68 ? 2.6 - ease((c - 0.5) / 0.18) * 2 : 0.6 + ((c - 0.68) / 0.32) * 0.15;
      const both = w.tool !== "hammer";
      o.armR = [lift, -0.22];
      o.armL = both ? [lift * 0.96, -0.34] : [0.5, 0.3];
      o.lean = c < 0.5 ? -0.05 * ease(c / 0.5) : 0.16 * Math.min(1, (c - 0.5) / 0.18);
    } else if (w.how === "pump") {
      const a = Math.sin(b.beat * Math.PI * 2);
      o.armR = [1.35 + a * 0.45, -0.1];
      o.armL = [1.35 + a * 0.45, -0.1];
      o.lean = 0.12 + a * 0.1;
    } else if (w.how === "pick") {
      o.armL = [1.25 + Math.sin(b.beat * Math.PI * 2) * 0.5, -0.05];
      o.armR = [0.55, 0.1];
      o.lean = 0.16;
    } else {
      o.armR = [1.15 + Math.sin(t * 1.4) * 0.05 + (c > 0.6 && c < 0.72 ? 0.5 : 0), -0.1];
      o.armL = [0.9, -0.2];
    }
  }
  private neighbour(b: Bean): number | null {
    let best: Bean | null = null;
    let near = 1.45;
    for (const o of this.beans.values()) {
      if (o === b || o.mode !== "act" || (o.act !== "idle" && o.act !== "sit" && o.act !== "wave")) continue;
      const d = Math.hypot(o.x - b.x, o.z - b.z);
      if (d < near) [best, near] = [o, d];
    }
    return best ? angleTo(b, best) : null;
  }
}
