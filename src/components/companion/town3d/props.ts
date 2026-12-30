import { Box3, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Ray, Vector3, type BufferGeometry, type IUniform, type MeshLambertMaterial } from "three";
import type { TownPokeMotion, TownProp } from "@/lib/companion/life";
import type { SourceLook } from "@/lib/companion/town";
import type { Season } from "@/lib/companion/world";
import type { Effects } from "./effects";
import type { Library, Part, Shape } from "./library";
import { townMaterial, weather } from "./materials";
import type { Mesher } from "./mesher";
import { C } from "./parts";

// 마을에 선 것들(지은 것과 숲). 같은 모양은 한 번에 묶어 그리고, 흔들리거나 튀어 오르는 것만 그때그때 자리를 다시 쓴다.
// 짓는 중인 것은 하나씩 따로 그린다: 아래에서부터 차오르고, 높은 것은 비계를 세운다.

const UP = new Vector3(0, 1, 0);
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const pos = new Vector3();
const quat = new Quaternion();
const twist = new Quaternion();
const size = new Vector3();
const work = new Matrix4();
const inner = new Matrix4();
const NONE = new Matrix4().makeScale(0, 0, 0);

export interface Placed {
  prop: TownProp;
  shape: Shape;
  /** 가만히 서 있을 때의 자리 */
  rest: Matrix4;
  /** 이름표가 뜨는 높이 */
  top: number;
}

type Motion = TownPokeMotion | "pop";
const LIFE: Record<Motion, number> = { sway: 1.1, bounce: 0.8, jolt: 0.6, pop: 0.9 };

/** 사라지는 것: 넘어가는 나무, 부서지는 바위, 접히듯 없어지는 것 */
interface Leaving {
  mesh: Mesh;
  how: "fall" | "crumble" | "fold";
  age: number;
  life: number;
  dir: number;
  from: { x: number; z: number; turn: number; size: number };
  landed: boolean;
}

/** 같은 모양의 묶음 */
class Batch {
  list: Placed[] = [];
  readonly meshes: InstancedMesh[] = [];
  readonly parts: { part: Part; mesh: InstancedMesh }[] = [];
  private capacity = 0;

  constructor(
    readonly shape: Shape,
    private readonly group: Group,
    private readonly paint: { solid: MeshLambertMaterial; clear: (k: number) => MeshLambertMaterial }
  ) {}

  resize(n: number) {
    if (n > this.capacity) {
      this.drop();
      this.capacity = Math.max(n, Math.ceil(n * 1.3));
      const make = (g: BufferGeometry, m: MeshLambertMaterial, shadow: boolean) => {
        const mesh = new InstancedMesh(g, m, this.capacity);
        mesh.frustumCulled = false;
        mesh.castShadow = shadow;
        mesh.receiveShadow = shadow;
        this.group.add(mesh);
        return mesh;
      };
      this.meshes.push(make(this.shape.body, this.paint.solid, true));
      if (this.shape.clear) {
        const mesh = make(this.shape.clear, this.paint.clear(this.shape.clearness), false);
        mesh.renderOrder = 3;
        this.meshes.push(mesh);
      }
      for (const part of this.shape.parts) {
        const mesh = make(part.geometry, this.paint.solid, part.motion !== "spin" && part.motion !== "turn");
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        this.parts.push({ part, mesh });
      }
    }
    for (const m of [...this.meshes, ...this.parts.map((p) => p.mesh)]) {
      m.count = n;
      m.visible = n > 0;
    }
  }

  drop() {
    for (const m of [...this.meshes, ...this.parts.map((p) => p.mesh)]) {
      m.removeFromParent();
      m.dispose();
    }
    this.meshes.length = this.parts.length = 0;
    this.capacity = 0;
  }
}

/** 짓는 중인 것 하나 */
interface Site {
  placed: Placed;
  group: Group;
  body: Mesh;
  mat: MeshLambertMaterial;
  reveal: IUniform<number>;
  /** 비계가 보이는 높이. 집보다 조금 먼저 올라간다 */
  rise: IUniform<number>;
  frameMat: MeshLambertMaterial | null;
  plot: Mesh | null;
  deck: Mesh | null;
  /** 지금 화면에 보이는 진행 */
  shown: number;
  high: number;
  shake: number;
}

/** 짓는 동안 앞에 쌓아 두는 재료 */
function drawPile(m: Mesher) {
  for (let i = 0; i < 3; i++) m.cyl(0.07, 0.07, 0.7, -0.35, 0.08, -0.16 + i * 0.16, C.wood, { rz: -Math.PI / 2, seg: 8, vary: 0.1 });
  for (let i = 0; i < 2; i++) m.cyl(0.07, 0.07, 0.7, -0.33, 0.2, -0.08 + i * 0.16, C.wood, { rz: -Math.PI / 2, seg: 8, vary: 0.1 });
  for (const [x, y, z, r] of [[0.56, 0.08, 0.04, 0.13], [0.7, 0.07, -0.14, 0.11], [0.6, 0.2, -0.06, 0.1]] as const) m.ball(r * 1.15, r * 0.8, r, x, y, z, C.stone, { seg: 7, rings: 5, flat: true, bump: 0.12, vary: 0.08 });
}

/** 비계: 앞과 양옆에 세운 기둥과 가로대 */
/** 집터: 돌을 두른 자리와 다진 흙, 네 귀의 말뚝과 줄 */
function drawPlot(m: Mesher, w: number, d: number) {
  const [x, z] = [w / 2 - 0.12, d / 2 - 0.12];
  m.box(x * 2, 0.03, z * 2, 0, 0.012, 0, 0x7d5a40, { dry: true });
  for (const [len, axis] of [[x * 2, "x"], [z * 2, "z"]] as const) {
    const n = Math.max(3, Math.round(len / 0.34));
    for (let i = 0; i < n; i++) {
      for (const k of [-1, 1]) {
        const at = -len / 2 + ((i + 0.5) / n) * len;
        const long = len / n - 0.03;
        if (axis === "x") m.block(long, 0.13, 0.17, at, 0, k * z, C.stone, { b: 0.025, vary: 0.12, dry: true });
        else m.block(0.17, 0.13, long, k * x, 0, at, C.stone, { b: 0.025, vary: 0.12, dry: true });
      }
    }
  }
  for (const kx of [-1, 1]) for (const kz of [-1, 1]) m.cyl(0.024, 0.03, 0.42, kx * (x + 0.14), 0, kz * (z + 0.14), C.woodLight, { seg: 6, dry: true });
  for (const k of [-1, 1]) {
    m.rod([[-x - 0.14, 0.36, k * (z + 0.14)], [x + 0.14, 0.36, k * (z + 0.14)]], 0.007, 0xf4ead2, { seg: 4, dry: true });
    m.rod([[k * (x + 0.14), 0.36, -z - 0.14], [k * (x + 0.14), 0.36, z + 0.14]], 0.007, 0xf4ead2, { seg: 4, dry: true });
  }
}
function drawScaffold(m: Mesher, w: number, d: number, h: number) {
  const x = w / 2 + 0.06;
  const z = d / 2 + 0.3;
  const pole = (px: number, pz: number) => m.cyl(0.032, 0.036, h + 0.3, px, 0, pz, C.woodLight, { seg: 6, vary: 0.08 });
  const n = Math.max(1, Math.round(w / 1.6));
  for (let i = 0; i <= n; i++) pole(-x + (i / n) * x * 2, z);
  for (let i = 0; i <= n; i++) pole(-x + (i / n) * x * 2, z - 0.42);
  for (const k of [-1, 1]) pole(k * x, -d / 2);
  for (let y = 0.7; y < h + 0.2; y += 0.75) {
    m.cyl(0.022, 0.022, x * 2 + 0.2, -x - 0.1, y, z + 0.03, C.wood, { rz: -Math.PI / 2, seg: 5 });
    for (const k of [-1, 1]) m.cyl(0.022, 0.022, d + 0.4, k * (x + 0.03), y, -d / 2 - 0.05, C.wood, { rx: Math.PI / 2, seg: 5 });
  }
  // 사다리
  for (const k of [-0.13, 0.13]) m.cyl(0.02, 0.02, h + 0.1, x - 0.3 + k, 0, z + 0.12, C.woodLight, { seg: 5, rx: -0.03 });
  for (let y = 0.16; y < h; y += 0.2) m.cyl(0.014, 0.014, 0.26, x - 0.43, y, z + 0.12 - y * 0.03, C.wood, { rz: -Math.PI / 2, seg: 5 });
}

/** 그네가 지금 기울어진 정도 */
export const swingAngle = (t: number, x: number, rate: number, ridden: boolean) => Math.sin(t * 2.1 + x) * rate * (ridden ? 1 : 0.22);

export class PropField {
  readonly group = new Group();
  readonly placed = new Map<string, Placed>();
  /** 그림자를 다시 그려야 한다 */
  shadowDirty = true;
  /** 로켓이 떠 있는 높이(발사대에 있으면 0, 안 보이면 null) */
  lift: number | null = 0;
  /** 주민이 탄 그네(TownProp id) */
  readonly ridden = new Set<string>();
  private readonly batches = new Map<string, Batch>();
  private readonly sites = new Map<string, Site>();
  private readonly motions = new Map<string, { kind: Motion; age: number; dir: number }>();
  private readonly leaving: Leaving[] = [];
  private readonly looks = new Map<string, SourceLook>();
  private last: readonly TownProp[] = [];
  private season: Season = "summer";
  private started = false;
  private readonly solid = townMaterial();
  private readonly one = townMaterial();
  private readonly clears = new Map<number, MeshLambertMaterial>();

  constructor(
    private readonly lib: Library,
    private readonly effects: Effects
  ) {}

  private readonly clear = (k: number): MeshLambertMaterial => {
    let m = this.clears.get(k);
    if (!m) {
      m = townMaterial({ opacity: k });
      m.depthWrite = false;
      this.clears.set(k, m);
    }
    return m;
  };

  /** 마을이 바뀌었다. 새로 생긴 것은 튀어 오르고, 없어진 것은 접히듯 사라진다. hide는 옮기는 중이라 그림자로만 보일 것 */
  sync(props: readonly TownProp[], season: Season, hide: string | null = null) {
    const fresh = this.started && season === this.season;
    this.last = props;
    this.season = season;
    const before = new Map(this.placed);
    this.placed.clear();
    const buckets = new Map<string, Placed[]>();
    const live = new Set<string>();
    for (const p of props) {
      const look = this.looks.get(p.id);
      if (look && p.state !== "ready") this.looks.delete(p.id);
      const state = look && p.state === "ready" ? look : p.state;
      const shape = this.lib.shape(p.kind, p.look, state, season);
      const rest = new Matrix4().compose(pos.set(p.x, 0, p.z), quat.setFromAxisAngle(UP, p.turn), size.setScalar(p.size));
      const one: Placed = { prop: state === p.state ? p : { ...p, state }, shape, rest, top: shape.box.max.y * p.size };
      if (p.id === hide) continue;
      this.placed.set(p.id, one);
      if (p.site) {
        live.add(p.id);
        this.site(one, p.site);
        continue;
      }
      const list = buckets.get(shape.key);
      if (list) list.push(one);
      else buckets.set(shape.key, [one]);
      if (!fresh) continue;
      const old = before.get(p.id);
      if (!old || old.prop.site) {
        this.move(p.id, "pop");
        if (old?.prop.site || p.item !== undefined) this.dust(one, old?.prop.site ? "party" : "leaf");
      } else if (old.shape !== shape && old.prop.state !== "ready" && state === "ready") this.move(p.id, "pop");
    }
    if (fresh) {
      for (const [id, old] of before) {
        if (this.placed.has(id) || id === hide || old.prop.site) continue;
        this.leave(old, "fold", 1);
        if (old.prop.item === undefined) this.effects.burst("leaf", old.prop.x, old.top * 0.5, old.prop.z, 4);
        else this.dust(old, "wood");
      }
    }
    for (const [id, s] of this.sites) {
      if (live.has(id)) continue;
      s.group.removeFromParent();
      s.mat.dispose();
      s.frameMat?.dispose();
      this.sites.delete(id);
    }
    for (const [key, list] of buckets) {
      let b = this.batches.get(key);
      if (!b) this.batches.set(key, (b = new Batch(list[0].shape, this.group, { solid: this.solid, clear: this.clear })));
      b.list = list;
      b.resize(list.length);
      this.write(b);
    }
    for (const [key, b] of this.batches) {
      if (buckets.has(key)) continue;
      b.drop();
      this.batches.delete(key);
    }
    this.started = true;
    this.shadowDirty = true;
    this.surroundings();
  }

  /** 연기·불·등불·물이 있는 곳을 모은다 */
  private surroundings() {
    const smoke: { x: number; y: number; z: number }[] = [];
    const fires: { x: number; y: number; z: number; size: number }[] = [];
    const lights: { x: number; z: number; r: number; color: number; flicker: number }[] = [];
    const pools: { x: number; y: number; z: number; rx: number; rz: number; turn: number }[] = [];
    for (const { prop, shape, rest } of this.placed.values()) {
      if (prop.site) continue;
      const at = (x: number, y: number, z: number) => pos.set(x, y, z).applyMatrix4(rest);
      for (const [x, y, z] of shape.smoke) smoke.push({ ...at(x, y, z) });
      for (const [x, y, z, k] of shape.fire) fires.push({ ...at(x, y, z), size: k });
      for (const [x, z, r, color, flicker] of shape.lights) lights.push({ ...at(x, 0, z), r, color, flicker: flicker ?? 0 });
      for (const [x, z, rx, rz, y] of shape.pools) pools.push({ ...at(x, y, z), rx, rz, turn: prop.turn });
    }
    this.effects.set({ smoke, fires, lights, pools });
  }

  /** 흔들림·튀어 오름을 얹은 지금 자리 */
  private poseOf(p: Placed): Matrix4 {
    const m = this.motions.get(p.prop.id);
    if (!m) return p.rest;
    const { age, dir } = m;
    const { x, z, turn, size: k } = p.prop;
    pos.set(x, 0, z);
    quat.setFromAxisAngle(UP, turn);
    size.setScalar(k);
    if (m.kind === "sway") {
      const a = 0.13 * Math.sin(age * 15) * Math.exp(-age * 3.4);
      quat.premultiply(twist.setFromAxisAngle(Z, a * dir)).premultiply(twist.setFromAxisAngle(X, a * 0.4));
    } else if (m.kind === "bounce") {
      const a = 0.15 * Math.sin(age * 17) * Math.exp(-age * 5);
      size.set(k * (1 - a * 0.5), k * (1 + a), k * (1 - a * 0.5));
    } else if (m.kind === "jolt") pos.x += 0.05 * Math.sin(age * 46) * Math.exp(-age * 7) * dir;
    else {
      const a = Math.exp(-age * 6.5) * Math.cos(age * 12);
      size.set(k * (1 - a * 0.35), Math.max(0.02, k * (1 - a)), k * (1 - a * 0.35));
    }
    return work.compose(pos, quat, size);
  }

  private write(b: Batch) {
    b.list.forEach((p, i) => {
      const m = this.poseOf(p);
      for (const mesh of b.meshes) mesh.setMatrixAt(i, m);
    });
    for (const mesh of b.meshes) mesh.instanceMatrix.needsUpdate = true;
    if (b.parts.length) this.writeParts(b, weather.uTime.value);
  }

  private writeParts(b: Batch, t: number) {
    const kst = new Date(Date.now() + 9 * 3_600_000);
    const minutes = kst.getUTCHours() * 60 + kst.getUTCMinutes();
    for (const { part, mesh } of b.parts) {
      b.list.forEach((p, i) => {
        const [x, y, z] = part.at;
        const rate = part.rate ?? 1;
        pos.set(x, y, z);
        quat.setFromAxisAngle(UP, part.ry ?? 0);
        const seed = p.prop.x * 1.7 + p.prop.z;
        if (part.motion === "spin") quat.multiply(twist.setFromAxisAngle(Z, t * rate + seed));
        else if (part.motion === "turn") quat.multiply(twist.setFromAxisAngle(UP, t * rate + seed));
        else if (part.motion === "swing") quat.multiply(twist.setFromAxisAngle(X, swingAngle(t, p.prop.x, rate, this.ridden.has(p.prop.id))));
        else if (part.motion === "bob") {
          pos.y += Math.sin(t * 0.7 + seed) * 0.13 + 0.1;
          pos.x += Math.sin(t * 0.43 + seed) * 0.05;
          quat.multiply(twist.setFromAxisAngle(Z, Math.sin(t * 0.5 + seed) * 0.025));
        } else if (part.motion === "clock-m") quat.multiply(twist.setFromAxisAngle(Z, (-(minutes % 60) / 60) * Math.PI * 2));
        else if (part.motion === "clock-h") quat.multiply(twist.setFromAxisAngle(Z, (-(minutes % 720) / 720) * Math.PI * 2));
        else if (part.motion === "fly") {
          if (this.lift === null) {
            mesh.setMatrixAt(i, NONE);
            return;
          }
          pos.y += this.lift;
          if (this.lift > 0 && this.lift < 0.3) pos.x += Math.sin(t * 60) * 0.012;
        }
        inner.compose(pos, quat, size.setScalar(1));
        mesh.setMatrixAt(i, work.copy(this.poseOf(p)).multiply(inner));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ─── 짓는 중 ───

  private site(p: Placed, at: { pct: number; tall: boolean }) {
    let s = this.sites.get(p.prop.id);
    const high = p.shape.box.max.y;
    if (s && (s.placed.prop.x !== p.prop.x || s.placed.prop.z !== p.prop.z || s.placed.prop.turn !== p.prop.turn)) {
      s.group.removeFromParent();
      s.mat.dispose();
      s.frameMat?.dispose();
      this.sites.delete(p.prop.id);
      s = undefined;
    }
    if (!s) {
      const reveal: IUniform<number> = { value: 0.02 };
      const mat = townMaterial({ reveal });
      const group = new Group();
      group.position.set(p.prop.x, 0, p.prop.z);
      group.rotation.y = p.prop.turn;
      const body = new Mesh(p.shape.body, mat);
      body.castShadow = body.receiveShadow = true;
      group.add(body);
      const r = p.prop.rect;
      const swapped = Math.abs(Math.sin(p.prop.turn)) > 0.5;
      const w = swapped ? r.d : r.w;
      const d = swapped ? r.w : r.d;
      let deck: Mesh | null = null;
      let plot: Mesh | null = null;
      let frameMat: MeshLambertMaterial | null = null;
      const rise: IUniform<number> = { value: 1 };
      if (at.tall || w * d >= 4) {
        plot = new Mesh(this.lib.piece(`plot/${w}/${d}`, (m) => drawPlot(m, w, d)), this.one);
        plot.castShadow = plot.receiveShadow = true;
        group.add(plot);
      }
      if (at.tall) {
        const h = Math.round(high * 5) / 5;
        const frame = new Mesh(
          this.lib.piece(`scaffold/${w}/${d}/${h}`, (m) => drawScaffold(m, w, d, h)),
          (frameMat = townMaterial({ reveal: rise }))
        );
        frame.castShadow = true;
        deck = new Mesh(
          this.lib.piece(`deck/${w}`, (m) => {
            for (let i = 0; i < 3; i++) m.block(w + 0.2, 0.04, 0.13, 0, -0.04, -0.14 + i * 0.14, C.woodLight, { b: 0.01, vary: 0.1 });
          }),
          this.one
        );
        deck.position.z = d / 2 + 0.1;
        deck.castShadow = true;
        group.add(frame, deck);
      }
      const pile = new Mesh(this.lib.piece("pile", drawPile), this.one);
      pile.position.set(-w * 0.12, 0, d / 2 + (at.tall ? 0.95 : 0.55));
      pile.castShadow = pile.receiveShadow = true;
      group.add(pile);
      this.group.add(group);
      s = { placed: p, group, body, mat, reveal, rise, frameMat, plot, deck, shown: at.pct, high, shake: 0 };
      this.sites.set(p.prop.id, s);
      this.raise(s);
    }
    s.placed = p;
  }

  private raise(s: Site) {
    s.reveal.value = 0.03 + s.shown * (s.high + 0.05);
    s.rise.value = s.reveal.value + 0.95;
    s.body.visible = !s.plot || s.shown > 0.03;
    if (s.deck) s.deck.position.y = this.deckAt(s);
  }

  private deckAt(s: Site) {
    return MathUtils.clamp(s.shown * s.high - 0.35, 0.3, Math.max(0.3, s.high - 0.6));
  }

  /** 비계의 발판 높이 */
  deckOf(id: string): number {
    const s = this.sites.get(id);
    return s?.deck ? this.deckAt(s) : 0;
  }

  /** 망치질: 짓는 것이 들썩인다 */
  knock(id: string) {
    const s = this.sites.get(id);
    if (s) s.shake = 1;
  }

  // ─── 움직임 ───

  move(id: string, kind: Motion) {
    if (weather.uWind.value === 0) return;
    this.motions.set(id, { kind, age: 0, dir: Math.random() < 0.5 ? -1 : 1 });
  }

  /** 다 모았다: 나무는 dir 쪽으로 넘어가고, 바위는 부서진다. 그 자리는 곧바로 look으로 바뀐다 */
  fell(id: string, dir: number, look: SourceLook) {
    const p = this.placed.get(id);
    if (!p) return;
    this.looks.set(id, look);
    this.motions.delete(id);
    if (look === "stump") this.leave(p, "fall", dir);
    else if (look === "rubble") this.leave(p, "crumble", dir);
    this.sync(this.last, this.season);
  }

  private leave(p: Placed, how: Leaving["how"], dir: number) {
    if (weather.uWind.value === 0) return;
    const mesh = new Mesh(p.shape.body, this.one);
    mesh.castShadow = true;
    const { x, z, turn, size: k } = p.prop;
    this.leaving.push({ mesh, how, age: 0, life: { fall: 1.55, crumble: 0.42, fold: 0.26 }[how], dir, from: { x, z, turn, size: k }, landed: false });
    this.group.add(mesh);
    this.stepLeaving(this.leaving[this.leaving.length - 1], 0);
  }

  private stepLeaving(l: Leaving, dt: number): boolean {
    l.age += dt;
    const { x, z, turn, size: k } = l.from;
    const { mesh } = l;
    mesh.position.set(x, 0, z);
    mesh.quaternion.setFromAxisAngle(UP, turn);
    mesh.scale.setScalar(k);
    if (l.how === "fall") {
      // 천천히 기울다가 빨라지고, 땅에 닿아 한 번 튄 뒤 작아지며 사라진다
      const q = Math.min(1, l.age / 0.85);
      const drop = q < 1 ? q ** 2.6 : 1 - 0.05 * Math.sin(Math.min(1, (l.age - 0.85) / 0.22) * Math.PI);
      const axis = pos.set(Math.cos(l.dir), 0, -Math.sin(l.dir));
      mesh.quaternion.premultiply(twist.setFromAxisAngle(axis, drop * 1.46));
      mesh.position.y = 0.14 * drop;
      if (q >= 1 && !l.landed) {
        l.landed = true;
        const far = 1.5 * k;
        this.effects.burst(this.season === "winter" ? "snow" : this.season === "autumn" ? "fall" : "leaf", x + Math.sin(l.dir) * far, 0.35, z + Math.cos(l.dir) * far, 12, { wide: 0.8, up: 2.4 });
      }
      const gone = MathUtils.clamp((l.age - 1.2) / 0.35, 0, 1);
      mesh.scale.multiplyScalar(1 - gone * 0.98);
    } else {
      const q = Math.min(1, l.age / l.life);
      mesh.scale.set(k * (1 + (l.how === "crumble" ? 0.25 : -0.4) * q), k * Math.max(0.02, 1 - q), k * (1 + (l.how === "crumble" ? 0.25 : -0.4) * q));
    }
    return l.age < l.life;
  }

  private dust(p: Placed, kind: "party" | "leaf" | "wood") {
    const { rect, x, z } = p.prop;
    const wide = Math.max(rect.w, rect.d) * 0.55;
    if (kind === "party") this.effects.burst("party", x, p.top + 0.1, z, 26, { wide, up: 3.4, spread: 1.7 });
    this.effects.burst(kind === "party" ? "wood" : kind, x, 0.2, z, 8, { wide, up: 1.8, spread: 1.6 });
  }

  /** 움직이는 것이 있으면 true(화면을 자주 그려야 한다) */
  tick(dt: number, t: number): boolean {
    let busy = false;
    const redo = new Set<Batch>();
    for (const [id, m] of this.motions) {
      m.age += dt;
      busy = true;
      if (m.age >= LIFE[m.kind]) this.motions.delete(id);
      const p = this.placed.get(id);
      const b = p && this.batches.get(p.shape.key);
      if (b) redo.add(b);
    }
    for (const b of redo) this.write(b);
    for (const b of this.batches.values()) if (b.parts.length && !redo.has(b)) this.writeParts(b, t);
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      busy = true;
      if (this.stepLeaving(this.leaving[i], dt)) continue;
      this.leaving[i].mesh.removeFromParent();
      this.leaving.splice(i, 1);
    }
    for (const s of this.sites.values()) {
      const goal = s.placed.prop.site?.pct ?? 1;
      if (Math.abs(goal - s.shown) > 0.001) {
        s.shown += (goal - s.shown) * Math.min(1, dt * 5);
        this.raise(s);
        busy = true;
      }
      if (s.shake > 0) {
        s.shake = Math.max(0, s.shake - dt * 4);
        s.body.scale.set(1 + s.shake * 0.012 * Math.sin(t * 50), 1 - s.shake * 0.02, 1);
        busy = true;
      }
    }
    if (busy) this.shadowDirty = true;
    return busy;
  }

  // ─── 누르기 ───

  private readonly local = new Ray();
  private readonly back = new Matrix4();
  private readonly box = new Box3();
  private readonly hit = new Vector3();

  /** 화면에서 쏜 선에 맞은 것 가운데 가장 가까운 것. slack만큼 넉넉하게 본다 */
  pick(ray: Ray, slack: number, only?: (p: TownProp) => boolean): { placed: Placed; distance: number; point: Vector3 } | null {
    let best: { placed: Placed; distance: number; point: Vector3 } | null = null;
    for (const p of this.placed.values()) {
      if (only && !only(p.prop)) continue;
      this.box.copy(p.shape.box);
      if (p.prop.site) this.box.max.y = Math.max(0.5, this.box.max.y * 0.7);
      // 나무 꼭대기의 빈 모서리는 조금 깎는다
      this.box.expandByScalar(slack / p.prop.size);
      this.local.copy(ray).applyMatrix4(this.back.copy(p.rest).invert());
      const at = this.local.intersectBox(this.box, this.hit);
      if (!at) continue;
      const point = at.clone().applyMatrix4(p.rest);
      const distance = point.distanceTo(ray.origin);
      if (!best || distance < best.distance) best = { placed: p, distance, point };
    }
    return best;
  }

  dispose() {
    for (const b of this.batches.values()) b.drop();
    for (const s of this.sites.values()) {
      s.mat.dispose();
      s.frameMat?.dispose();
    }
    this.solid.dispose();
    this.one.dispose();
    for (const m of this.clears.values()) m.dispose();
    this.batches.clear();
    this.sites.clear();
    this.placed.clear();
  }
}
