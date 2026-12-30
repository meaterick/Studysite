import {
  Color,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PlaneGeometry,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  Vector3,
  WebGLRenderer,
  type MeshLambertMaterial,
  type Texture,
} from "three";
import { meadowTile, type TileRect } from "@/lib/companion/land";
import type { TownPlan, TownPoi, TownProp } from "@/lib/companion/life";
import { itemDef } from "@/lib/companion/town";
import { BeanCast } from "./beans";
import { Crew, type CrewEvents } from "./brain";
import { TownCamera } from "./camera";
import { Effects } from "./effects";
import { Library } from "./library";
import { townMaterial, weather } from "./materials";
import { Walkways } from "./path";
import { PropField } from "./props";
import { Rides } from "./rides";
import { Prints } from "./prints";
import { LANDING, Scenery } from "./scenery";
import { Sky } from "./sky";
import { groundHeight, Terrain } from "./terrain";
import { cobbleTexture, grainTexture } from "./textures";

// 마을 장면 하나. 땅·하늘·지은 것·주민·풍경을 모아 그리고, 손가락이 닿은 것을 찾아 준다.
// React는 이 클래스에 마을의 계획(TownPlan)과 놓을 자리(ghost)만 건네고, 매 장면마다 frame 알림을 받아 말풍선을 옮긴다.
//
// 휴대폰 배터리를 아끼려고 조용할 때는 1초에 30장, 손을 대거나 바쁠 때만 60장을 그린다. 그림자는 무언가 바뀔 때만 다시 만든다.
// 느린 기기에서는 해상도를 스스로 낮춘다.

export interface TownGhost {
  kind: string;
  look: number;
  /** 덮을 칸 */
  rect: TileRect;
  /** 앞을 보는 방향(0~3) */
  r: number;
  ok: boolean;
}

export type TownHit = { type: "bean"; id: number } | { type: "prop"; prop: TownProp };

export interface SceneEvents extends CrewEvents {
  /** 한 장을 그렸다 */
  frame: () => void;
}

const CALM_MS = 31;
const LIVELY_MS = 14.5;
const UP = new Vector3(0, 1, 0);
const pos = new Vector3();
const quat = new Quaternion();
const size = new Vector3();
const mat4 = new Matrix4();
const NONE = new Matrix4().makeScale(0, 0, 0);

const GOOD = new Color(0x4fd07a);
const BAD = new Color(0xf0584c);

/** 모서리가 둥근 네모 테 */
function frameGeometry(w: number, d: number, thick: number): ShapeGeometry {
  const rounded = (s: Shape, hw: number, hd: number, r: number) => {
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return s;
  };
  const outer = rounded(new Shape(), w / 2, d / 2, 0.22);
  outer.holes.push(rounded(new Shape(), w / 2 - thick, d / 2 - thick, 0.22 - thick * 0.6));
  const g = new ShapeGeometry(outer, 6);
  g.rotateX(-Math.PI / 2);
  return g;
}

interface GhostParts {
  key: string;
  group: Group;
  model: Group;
  plate: Mesh;
  frame: Mesh;
  arrow: Mesh;
  turn: number;
}

export class TownScene {
  readonly camera = new TownCamera();
  readonly props: PropField;
  readonly crew: Crew;
  readonly rides: Rides;
  readonly effects: Effects;
  /** 흐른 시간(초). 멈춰 있는 동안에는 늘지 않는다 */
  time = 0;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly lib = new Library();
  private readonly grain: Texture;
  private readonly cobble: Texture;
  private readonly terrain: Terrain;
  private readonly sky: Sky;
  private readonly scenery: Scenery;
  private readonly prints = new Prints();
  private readonly ways = new Walkways();
  private readonly cast: BeanCast;
  private plan: TownPlan | null = null;
  private painted = "";
  private ghost: GhostParts | null = null;
  private ghostGoal: TownGhost | null = null;
  private readonly wash = { color: { value: GOOD.clone() }, amount: { value: 0.42 } };
  private readonly ghostMat: MeshLambertMaterial;
  private readonly plateMat = new MeshBasicMaterial({ transparent: true, opacity: 0.34, depthWrite: false, side: DoubleSide });
  private readonly lineMat = new MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, side: DoubleSide });
  private readonly markMat = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide });
  private mark: { id: string; mesh: Mesh } | null = null;
  private readonly frames = new Map<string, ShapeGeometry>();

  // 그리기
  private handle = 0;
  private active = false;
  private last = 0;
  private busy = true;
  private livelyUntil = 0;
  private shadowAt = -1;
  private width = 1;
  private height = 1;
  private pixels = 1;
  private level = 0;
  private frameCount = 0;
  private readonly gaps: number[] = [];
  private beforeDrop = 0;
  private settled = false;
  private lost = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly events: SceneEvents,
    readonly still: boolean
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "default", stencil: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = true;
    weather.uWind.value = still ? 0 : 1;
    weather.uTime.value = this.time = still ? 4 : 0;
    this.grain = grainTexture();
    this.cobble = cobbleTexture();
    this.terrain = new Terrain(this.grain, this.cobble);
    this.sky = new Sky(this.grain, 2048);
    this.effects = new Effects(this.lib, this.grain);
    this.props = new PropField(this.lib, this.effects);
    this.crew = new Crew(this.ways, this.props, this.effects, events, still);
    this.cast = new BeanCast(this.lib, 25);
    this.rides = new Rides(this.lib, this.effects, this.props, events.word);
    this.scenery = new Scenery(this.lib);
    this.ghostMat = townMaterial({ opacity: 0.82, wash: this.wash });
    this.effects.blobs.resize(26);
    this.scene.add(this.sky.group, this.terrain.group, this.scenery.group, this.props.group, this.rides.group, this.cast.group, this.effects.group, this.prints.mesh);
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
  }

  // ─── 마을 ───

  /** 마을이 바뀌었다(짓기·옮기기·모으기·시간). hide는 옮기는 중이라 그림자로만 보일 것 */
  setPlan(plan: TownPlan, o: { sleepy: boolean; hide: string | null }) {
    const old = this.plan;
    this.plan = plan;
    if (old?.season !== plan.season) {
      this.terrain.setSeason(plan.season);
      this.sky.setSeason(plan.season);
      this.prints.clear();
    }
    if (old?.tier.tier !== plan.tier.tier) this.terrain.setEra(plan.tier.tier);
    this.props.sync(plan.props, plan.season, o.hide);
    this.ways.set(plan.props.filter((p) => p.id !== o.hide));
    const ground = `${plan.season}|${o.hide}|${plan.props.map((p) => `${p.id}${p.rect.x},${p.rect.z},${p.turn.toFixed(1)}${p.site ? "s" : ""}`).join(" ")}`;
    if (ground !== this.painted) {
      this.painted = ground;
      const shown = plan.props.filter((p) => p.id !== o.hide);
      this.paintGround(plan, shown);
      const rest = plan.heroHome ? undefined : plan.pois.find((p) => p.key === "hero-rest");
      this.scenery.set(plan.season, shown.map((p) => p.rect), rest ?? null);
    }
    this.cast.dress(plan.villagers.map((v) => ({ id: v.id, style: { kind: v.bean, hero: v.hero ? plan.tier.tier : 0, extra: v.id % 8, winter: plan.season === "winter" } })));
    this.crew.set(plan, o.sleepy, LANDING);
    this.rides.set(plan.rocket, this.time);
    if (this.mark && !this.props.placed.has(this.mark.id)) this.select(null);
    this.invalidate();
  }

  /** 한국 시각에 맞는 빛 */
  setTime(now: number) {
    this.sky.setTime(now);
    this.effects.setNight(this.sky.night);
    this.props.shadowDirty = true;
    this.invalidate();
  }

  /** 발길이 난 길, 집 둘레의 흙, 놓인 것 밑의 그늘 */
  private paintGround(plan: TownPlan, props: readonly TownProp[]) {
    const items = props.filter((p) => p.item !== undefined);
    const skip = new Set<TownPoi["kind"]>(["build", "scaffold", "flowers"]);
    const ends = items.length === 0 ? [] : plan.pois.filter((p) => !skip.has(p.kind) && !p.key.startsWith("wild")).map((p) => ({ x: p.x, z: p.z }));
    const trails = this.ways.trails(plan.heart, ends);
    this.terrain.paint((stamp) => {
      trails.forEach((s, i) => stamp(s.x, s.z, 0.86 + (i % 5) * 0.03, 0.96, 0));
      for (const p of ends) stamp(p.x, p.z, 0.8, 1, 0);
      if (items.some((p) => p.kind === "campfire")) stamp(plan.heart.x, plan.heart.z, 2.5, 1.5, 0);
      for (const p of props) {
        const { rect } = p;
        const def = itemDef(p.kind);
        const big = p.building || !!p.site;
        // 넓은 것은 칸마다 나누어 칠한다
        const nx = Math.max(1, Math.round(rect.w / 1.2));
        const nz = Math.max(1, Math.round(rect.d / 1.2));
        for (let i = 0; i < nx; i++) {
          for (let j = 0; j < nz; j++) {
            const x = rect.x + ((i + 0.5) / nx) * rect.w;
            const z = rect.z + ((j + 0.5) / nz) * rect.d;
            if (big) {
              stamp(x, z, 1.18, 0.95, 1);
              stamp(x, z, 1.35, 0.42, 2);
            } else stamp(x, z, def?.group === "nature" || p.item === undefined ? 0.82 : 0.95, p.kind === "grass" || p.kind === "wildflowers" ? 0.12 : 0.4, 2);
          }
        }
      }
    });
    this.terrain.markTiles((tx, tz) => meadowTile(tx, tz) && !items.some((p) => tx >= p.rect.x && tx < p.rect.x + p.rect.w && tz >= p.rect.z && tz < p.rect.z + p.rect.d));
  }

  // ─── 놓을 자리·고른 것 ───

  private frameOf(w: number, d: number, thick: number) {
    const key = `${w}/${d}/${thick}`;
    let g = this.frames.get(key);
    if (!g) this.frames.set(key, (g = frameGeometry(w, d, thick)));
    return g;
  }

  setGhost(g: TownGhost | null) {
    this.ghostGoal = g;
    if (!g) {
      this.ghost?.group.removeFromParent();
      this.ghost = null;
      this.invalidate();
      return;
    }
    const key = `${g.kind}/${g.look}`;
    const x = g.rect.x + g.rect.w / 2;
    const z = g.rect.z + g.rect.d / 2;
    const turned = g.r % 2 === 1;
    const w = turned ? g.rect.d : g.rect.w;
    const d = turned ? g.rect.w : g.rect.d;
    if (this.ghost?.key !== key) {
      this.ghost?.group.removeFromParent();
      const group = new Group();
      const model = new Group();
      const shape = this.lib.shape(g.kind, g.look, "ready", this.plan?.season ?? "summer");
      for (const geometry of [shape.body, shape.clear]) if (geometry) model.add(new Mesh(geometry, this.ghostMat));
      for (const part of shape.parts) {
        const mesh = new Mesh(part.geometry, this.ghostMat);
        mesh.position.set(...part.at);
        mesh.rotation.y = part.ry ?? 0;
        model.add(mesh);
      }
      const plate = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.plateMat);
      const frame = new Mesh(this.frameOf(w, d, 0.07), this.lineMat);
      const tip = new Shape().moveTo(-0.24, 0).lineTo(0.24, 0).lineTo(0, -0.3).closePath();
      const arrow = new Mesh(new ShapeGeometry(tip).rotateX(-Math.PI / 2), this.lineMat);
      for (const m of [plate, frame, arrow]) m.renderOrder = 7;
      group.add(model, plate, frame, arrow);
      group.position.set(x, 0, z);
      this.scene.add(group);
      this.ghost = { key, group, model, plate, frame, arrow, turn: (g.r * Math.PI) / 2 };
      model.scale.setScalar(this.still ? 1 : 0.6);
    }
    const { plate, frame, arrow } = this.ghost;
    plate.scale.set(w - 0.06, 1, d - 0.06);
    plate.position.y = 0.04;
    frame.geometry = this.frameOf(w, d, 0.07);
    frame.position.y = 0.05;
    arrow.position.set(0, 0.05, d / 2 + 0.12);
    const tone = g.ok ? GOOD : BAD;
    this.wash.color.value.copy(tone);
    this.wash.amount.value = g.ok ? 0.22 : 0.55;
    this.plateMat.color.copy(tone);
    this.lineMat.color.copy(tone).lerp(new Color(0xffffff), 0.35);
    this.livelyFor(500);
    this.invalidate();
  }

  /** 고른 것 둘레에 테를 두른다 */
  select(id: string | null) {
    if (this.mark?.id === id) return;
    this.mark?.mesh.removeFromParent();
    this.mark = null;
    const p = id ? this.props.placed.get(id) : undefined;
    if (p) {
      const { rect } = p.prop;
      const mesh = new Mesh(this.frameOf(rect.w + 0.12, rect.d + 0.12, 0.08), this.markMat);
      mesh.position.set(rect.x + rect.w / 2, 0.06, rect.z + rect.d / 2);
      mesh.renderOrder = 7;
      this.scene.add(mesh);
      this.mark = { id: id!, mesh };
    }
    this.invalidate();
  }

  // ─── 보는 곳 ───

  resize(width: number, height: number) {
    if (width < 2 || height < 2) return;
    this.width = width;
    this.height = height;
    this.applySize();
    this.camera.resize(width, height);
    this.invalidate();
  }

  private applySize() {
    const dpr = window.devicePixelRatio || 1;
    this.pixels = Math.max(0.6, Math.min(dpr, 2) * [1, 0.78, 0.6, 0.45][this.level]);
    this.renderer.setPixelRatio(this.pixels);
    this.renderer.setSize(this.width, this.height, false);
  }

  /** 마을이 한눈에 들어오게. whole이면 아무리 넓어도 모두 */
  frameTown(whole: boolean, soon = false) {
    const plan = this.plan;
    if (!plan) return;
    const yaw = 0.58;
    const items = plan.props.filter((p) => p.item !== undefined);
    const points = items.length === 0 ? [{ x: 3.6, z: 0 }, { x: -3.6, z: 0 }, { x: 0, z: 3.6 }, { x: 0, z: -3.6 }] : items.flatMap((p) => [{ x: p.rect.x, z: p.rect.z }, { x: p.rect.x + p.rect.w, z: p.rect.z + p.rect.d }]);
    let at = { x: 0, z: 0 };
    if (items.length > 0) {
      const xs = points.map((p) => p.x);
      const zs = points.map((p) => p.z);
      at = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
    }
    const tall = this.height > this.width;
    // 집이 몇 채 없을 때는 콩이의 얼굴이 보일 만큼 다가간다
    let span = whole || items.length > 3 ? this.camera.spanFor(points, at, yaw, tall ? 11.5 : 9) : tall ? 9.4 : 7.8;
    if (!whole) {
      const most = tall ? 21 : 16;
      if (span > most) [span, at] = [most, plan.heart];
    }
    const view = { x: at.x, z: at.z, yaw, span };
    if (soon || this.still) this.camera.jump(view);
    else this.camera.go(view);
    this.livelyFor(900);
    this.invalidate();
  }

  // ─── 누르기 ───

  /** 화면의 점에 있는 것. slack은 손끝의 여유(px) */
  pick(px: number, py: number, slack: number, only?: (p: TownProp) => boolean): TownHit | null {
    const ray = this.camera.ray(px, py);
    let bean: { id: number; far: number; depth: number } | null = null;
    if (!only) {
      for (const b of this.crew.beans.values()) {
        if (b.show < 0.5) continue;
        const at = this.camera.project(b.x, b.y + 0.32, b.z);
        if (!at.seen) continue;
        const far = Math.hypot(at.x - px, at.y - py) - 0.3 * at.scale;
        if (far > slack || (bean && far >= bean.far)) continue;
        bean = { id: b.v.id, far, depth: pos.set(b.x, b.y + 0.3, b.z).distanceTo(ray.origin) };
      }
    }
    const thin = this.camera.now.span / this.height;
    const prop = this.props.pick(ray, 0, only) ?? this.props.pick(ray, slack * 0.7 * thin, only);
    if (bean && (!prop || bean.far < 2 || bean.depth < prop.distance + 1.2)) return { type: "bean", id: bean.id };
    return prop ? { type: "prop", prop: prop.placed.prop } : null;
  }

  // ─── 그리기 ───

  /** 잠깐 동안 60장씩 그린다 */
  livelyFor(ms: number) {
    this.livelyUntil = Math.max(this.livelyUntil, performance.now() + ms);
  }

  /** 첫 장을 그리기 전에 셰이더를 미리 만든다(그동안 화면이 멈추지 않는다) */
  async warm() {
    try {
      await this.renderer.compileAsync(this.scene, this.camera.eye);
    } catch {
      // 미리 만들지 못해도 첫 장을 그릴 때 만든다
    }
  }

  setActive(on: boolean) {
    if (on === this.active) return;
    this.active = on;
    cancelAnimationFrame(this.handle);
    this.handle = 0;
    if (!on) return;
    this.last = performance.now();
    this.livelyFor(1600);
    this.handle = requestAnimationFrame(this.loop);
  }

  /** 움직임 줄이기에서는 바뀔 때만 한 장 그린다 */
  invalidate() {
    if (!this.still || !this.active || this.handle) return;
    this.handle = requestAnimationFrame(this.loop);
  }

  private readonly loop = (stamp: number) => {
    this.handle = 0;
    if (!this.active || this.lost) return;
    if (this.still) {
      this.step(0);
      return;
    }
    this.handle = requestAnimationFrame(this.loop);
    const gap = stamp - this.last;
    const lively = this.busy || stamp < this.livelyUntil;
    if (gap < (lively ? LIVELY_MS : CALM_MS)) return;
    this.last = stamp;
    this.measure(gap, lively);
    this.step(Math.min(0.1, Math.max(0, gap / 1000)));
  };

  /** 자주 그려야 할 때 자꾸 늦으면 해상도를 낮춘다. 낮춰도 빨라지지 않으면(배터리 절약으로 30장에 묶인 기기) 되돌린다 */
  private measure(gap: number, lively: boolean) {
    if (this.settled || !lively || gap > 400 || ++this.frameCount < 12) return;
    this.gaps.push(gap);
    if (this.gaps.length < 24) return;
    const mean = this.gaps.sort((a, b) => a - b).slice(4, 20).reduce((s, v) => s + v, 0) / 16;
    this.gaps.length = 0;
    if (this.beforeDrop && mean > this.beforeDrop * 0.88) {
      this.level--;
      this.settled = true;
      this.applySize();
      return;
    }
    if (mean > 25 && this.level < 3) {
      this.level++;
      this.beforeDrop = mean;
      this.applySize();
    } else this.beforeDrop = 0;
  }

  private step(dt: number) {
    if (!this.plan) return;
    this.time += dt;
    const t = this.time;
    weather.uTime.value = t;
    let busy = this.camera.tick(dt, this.still);
    this.crew.viewer.x = this.camera.eye.position.x;
    this.crew.viewer.z = this.camera.eye.position.z;
    if (!this.still || dt > 0) busy = this.crew.tick(dt, t) || busy;
    if (!this.still) {
      const riding = this.rides.tick(dt, t);
      if (riding) this.props.shadowDirty = true;
      busy = riding || busy;
      this.effects.tick(dt, t);
      this.sky.tick(dt, t);
    }
    busy = this.props.tick(dt, t) || busy;
    this.scenery.tick(t);
    this.drawBeans();
    if (!this.still) this.prints.tick(dt);
    busy = this.drawGhost(dt, t) || busy;
    if (this.mark) this.markMat.opacity = this.still ? 0.9 : 0.7 + 0.28 * Math.sin(t * 4);
    this.busy = busy;
    if (this.props.shadowDirty && (this.still || t - this.shadowAt > 0.1 || t < this.shadowAt)) {
      this.props.shadowDirty = false;
      this.shadowAt = t;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera.eye);
    this.events.frame();
  }

  private drawBeans() {
    const { mesh } = this.effects.blobs;
    const snowy = !this.still && this.plan?.season === "winter";
    let i = 0;
    for (const b of this.crew.beans.values()) {
      this.cast.pose(b.v.id, b.pose);
      if (snowy && b.mode === "walk") this.prints.follow(b.v.id, b.pose.x, groundHeight(b.pose.x, b.pose.z), b.pose.z, b.pose.yaw);
      if (i >= mesh.count) continue;
      const airy = b.mode === "held" || b.mode === "fall" || (b.mode === "glide" && b.glide?.arc);
      const floor = airy ? 0 : b.pose.y;
      const k = b.pose.show * (airy ? 1 / (1 + b.pose.y * 0.7) : 1);
      mesh.setMatrixAt(i++, k < 0.05 ? NONE : mat4.compose(pos.set(b.pose.x, floor + 0.03, b.pose.z), quat.setFromAxisAngle(UP, b.pose.yaw), size.set(0.32 * k, 1, 0.29 * k)));
    }
    for (; i < mesh.count; i++) mesh.setMatrixAt(i, NONE);
    mesh.instanceMatrix.needsUpdate = true;
    this.cast.flush();
  }

  private drawGhost(dt: number, t: number): boolean {
    const grid = this.terrain.uniforms.uGrid;
    const goal = this.ghostGoal;
    const want = goal ? 1 : 0;
    grid.value = this.still ? want : grid.value + (want - grid.value) * Math.min(1, dt * 9);
    if (Math.abs(want - grid.value) < 0.01) grid.value = want;
    const g = this.ghost;
    if (!g || !goal) return grid.value !== want;
    const x = goal.rect.x + goal.rect.w / 2;
    const z = goal.rect.z + goal.rect.d / 2;
    const k = this.still ? 1 : Math.min(1, dt * 16);
    g.group.position.x += (x - g.group.position.x) * k;
    g.group.position.z += (z - g.group.position.z) * k;
    const turn = (goal.r * Math.PI) / 2;
    const off = Math.atan2(Math.sin(turn - g.turn), Math.cos(turn - g.turn));
    g.turn += off * k;
    g.group.rotation.y = g.turn;
    g.model.position.y = this.still ? 0.05 : 0.08 + Math.sin(t * 3.4) * 0.045;
    g.model.scale.setScalar(g.model.scale.x + (1 - g.model.scale.x) * (this.still ? 1 : Math.min(1, dt * 13)));
    return true;
  }

  private readonly onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };

  private readonly onRestored = () => {
    this.lost = false;
    this.props.shadowDirty = true;
    if (!this.active) return;
    this.active = false;
    this.setActive(true);
  };

  /** 측정용: 지금 장면의 크기 */
  stats() {
    const { render, memory } = this.renderer.info;
    return { calls: render.calls, triangles: render.triangles, geometries: memory.geometries, textures: memory.textures, pixels: this.pixels, level: this.level };
  }

  dispose() {
    this.setActive(false);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    for (const o of [this.crew, this.props, this.effects, this.cast, this.rides, this.scenery, this.prints, this.sky, this.terrain, this.lib]) if ("dispose" in o) o.dispose();
    for (const o of [this.grain, this.cobble, this.ghostMat, this.plateMat, this.lineMat, this.markMat, ...this.frames.values()]) o.dispose();
    this.renderer.dispose();
  }
}
