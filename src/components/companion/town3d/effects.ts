import {
  CircleGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Material,
  type Texture,
} from "three";
import type { TownChips } from "@/lib/companion/life";
import type { Library } from "./library";
import { townMaterial, weather } from "./materials";
import { glowMaterial } from "./sky";

// 작은 움직임들: 튀는 부스러기, 굴뚝 연기, 불꽃, 물웅덩이의 물결, 밤에 땅을 비추는 등불, 주민의 그림자.

const UP = new Vector3(0, 1, 0);
const p = new Vector3();
const q = new Quaternion();
const s = new Vector3();
const m4 = new Matrix4();
const hidden = new Matrix4().makeScale(0, 0, 0);

/** 개수가 바뀌는 같은 모양 무리 */
export class Swarm {
  mesh: InstancedMesh;
  constructor(
    private readonly make: (capacity: number) => InstancedMesh,
    capacity = 16
  ) {
    this.mesh = make(capacity);
    this.mesh.count = 0;
  }
  /** n개가 들어가게 늘린다 */
  resize(n: number) {
    if (n > this.mesh.instanceMatrix.count) {
      const old = this.mesh;
      this.mesh = this.make(Math.ceil(n * 1.4) + 4);
      this.mesh.renderOrder = old.renderOrder;
      old.parent?.add(this.mesh);
      old.removeFromParent();
      old.dispose();
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
  }
}

// ─── 부스러기 ──────────────────────────────────────────────────────

const CHIP_TONES: Record<TownChips | "party" | "heart", number[]> = {
  wood: [0xc58a52, 0xa36a3a, 0xe0b47c],
  stone: [0xb7b1a8, 0x958f87, 0xd4cec4],
  leaf: [0x7cc552, 0x5da63f, 0xa3dc78],
  fall: [0xe8963c, 0xd9643a, 0xe9c04b],
  snow: [0xffffff, 0xe6f0fb],
  berry: [0xe2453c, 0xc93a4e, 0xff7d6b],
  petal: [0xffb3cb, 0xffe2ec, 0xffd45e],
  spark: [0xffd45e, 0xfff1b0, 0xffa23c],
  water: [0x8fdcf0, 0xd8f5ff],
  party: [0xff6b6b, 0xffd45e, 0x5fd08a, 0x5aa8ea, 0xb78be8, 0xffffff],
  heart: [0xff7d95, 0xffa8b8],
};

interface Chip {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  age: number;
  life: number;
  size: number;
  /** 떨어지는 빠르기 */
  pull: number;
  floor: number;
}

export class Effects {
  readonly group = new Group();
  private readonly chips: Chip[] = [];
  private readonly chipMesh: InstancedMesh;
  private next = 0;
  private readonly smoke: InstancedMesh;
  private readonly flame: InstancedMesh;
  private readonly glow: Swarm;
  private readonly pool: Swarm;
  readonly blobs: Swarm;
  private vents: { x: number; y: number; z: number; seed: number }[] = [];
  private fires: { x: number; y: number; z: number; size: number }[] = [];
  private readonly materials: Material[] = [];
  static readonly CHIPS = 180;
  static readonly PUFFS = 5;

  constructor(lib: Library, grain: Texture) {
    const own = <T extends Material>(m: T): T => {
      this.materials.push(m);
      return m;
    };
    const chip = own(townMaterial());
    this.chipMesh = new InstancedMesh(lib.piece("chip", (m) => m.block(0.1, 0.1, 0.05, 0, -0.05, 0, 0xffffff, { b: 0.015, dry: true, glow: -0.12 })), chip, Effects.CHIPS);
    this.chipMesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.chipMesh.frustumCulled = false;
    for (let i = 0; i < Effects.CHIPS; i++) {
      this.chips.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, age: 1, life: 0, size: 1, pull: 6, floor: 0 });
      this.chipMesh.setMatrixAt(i, hidden);
      this.chipMesh.setColorAt(i, new Color(0xffffff));
    }

    const puff = own(puffMaterial());
    this.smoke = new InstancedMesh(lib.piece("puff", (m) => m.ball(0.2, 0.17, 0.2, 0, 0, 0, 0xf3f1ee, { seg: 8, rings: 6, dry: true })), puff, 220);
    this.smoke.frustumCulled = false;
    this.smoke.renderOrder = 5;
    this.smoke.count = 0;

    const fire = own(new MeshBasicMaterial({ transparent: true, opacity: 0.94, depthWrite: false }));
    this.flame = new InstancedMesh(lib.piece("flame", (m) => m.lathe([[0.02, 0], [0.13, 0.08], [0.16, 0.2], [0.1, 0.42], [0.035, 0.62], [0, 0.72]], 0, 0, 0, 0xffffff, { seg: 7 })), fire, 60);
    this.flame.frustumCulled = false;
    this.flame.renderOrder = 4;
    this.flame.count = 0;

    const lamp = own(glowMaterial());
    this.glow = new Swarm((n) => {
      const g = new PlaneGeometry(2, 2);
      g.rotateX(-Math.PI / 2);
      g.setAttribute("aGlow", new InstancedBufferAttribute(new Float32Array(n * 4), 4));
      const mesh = new InstancedMesh(g, lamp, n);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      return mesh;
    }, 40);
    const water = own(poolMaterial(grain));
    this.pool = new Swarm((n) => {
      const g = new CircleGeometry(1, 28);
      g.rotateX(-Math.PI / 2);
      const mesh = new InstancedMesh(g, water, n);
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      return mesh;
    }, 8);
    const shade = own(blobMaterial());
    this.blobs = new Swarm((n) => {
      const g = new PlaneGeometry(2, 2);
      g.rotateX(-Math.PI / 2);
      const mesh = new InstancedMesh(g, shade, n);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      return mesh;
    }, 30);
    this.group.add(this.chipMesh, this.smoke, this.flame, this.glow.mesh, this.pool.mesh, this.blobs.mesh);
  }

  /** 한 자리에서 부스러기가 튄다 */
  burst(kind: keyof typeof CHIP_TONES, x: number, y: number, z: number, n: number, o: { spread?: number; up?: number; size?: number; wide?: number } = {}) {
    if (weather.uWind.value === 0) return;
    const tones = CHIP_TONES[kind];
    const soft = kind === "leaf" || kind === "fall" || kind === "petal" || kind === "snow" || kind === "party" || kind === "heart";
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % Effects.CHIPS;
      const a = Math.random() * Math.PI * 2;
      const v = (o.spread ?? 1.3) * (0.4 + Math.random() * 0.8);
      const c = this.chips[i];
      c.x = x + Math.sin(a) * (o.wide ?? 0.1) * Math.random();
      c.z = z + Math.cos(a) * (o.wide ?? 0.1) * Math.random();
      c.y = y + Math.random() * (o.wide ?? 0.1) * 0.6;
      c.vx = Math.sin(a) * v;
      c.vz = Math.cos(a) * v;
      c.vy = (o.up ?? 2.2) * (0.5 + Math.random() * 0.7);
      c.spin = (Math.random() - 0.5) * 14;
      c.age = 0;
      c.life = soft ? 1.5 + Math.random() * 0.9 : 0.7 + Math.random() * 0.5;
      c.size = (o.size ?? 1) * (0.6 + Math.random() * 0.7);
      c.pull = soft ? 1.9 : 7.5;
      c.floor = 0.03;
      this.chipMesh.setColorAt(i, new Color(tones[Math.floor(Math.random() * tones.length)]));
    }
    this.chipMesh.instanceColor!.needsUpdate = true;
  }

  /** 연기가 나는 곳, 불, 물, 등불의 자리(모두 섬의 좌표) */
  set(o: {
    smoke: { x: number; y: number; z: number }[];
    fires: { x: number; y: number; z: number; size: number }[];
    lights: { x: number; z: number; r: number; color: number; flicker: number }[];
    pools: { x: number; y: number; z: number; rx: number; rz: number; turn: number }[];
  }) {
    this.vents = o.smoke.slice(0, 44).map((v, i) => ({ ...v, seed: i * 1.37 }));
    this.fires = o.fires.slice(0, 20);
    this.smoke.count = this.vents.length * Effects.PUFFS;
    this.flame.count = this.fires.length * 3;
    this.glow.resize(o.lights.length);
    const glow = this.glow.mesh.geometry.getAttribute("aGlow") as InstancedBufferAttribute;
    o.lights.forEach((l, i) => {
      this.glow.mesh.setMatrixAt(i, m4.compose(p.set(l.x, 0.035 + (i % 7) * 0.002, l.z), q.identity(), s.set(l.r, 1, l.r)));
      const c = new Color(l.color);
      glow.setXYZW(i, c.r, c.g, c.b, l.flicker);
    });
    glow.needsUpdate = true;
    this.glow.mesh.instanceMatrix.needsUpdate = true;
    this.pool.resize(o.pools.length);
    o.pools.forEach((w, i) => this.pool.mesh.setMatrixAt(i, m4.compose(p.set(w.x, w.y, w.z), q.setFromAxisAngle(UP, w.turn), s.set(w.rx, 1, w.rz))));
    this.pool.mesh.instanceMatrix.needsUpdate = true;
    if (this.smoke.count === 0 && this.flame.count === 0) return;
    this.air(weather.uTime.value);
  }

  /** 불빛이 땅에 비치는지(밤) */
  setNight(night: number) {
    this.glow.mesh.visible = night > 0.02 && this.glow.mesh.count > 0;
  }

  private air(t: number) {
    this.vents.forEach((v, i) => {
      for (let k = 0; k < Effects.PUFFS; k++) {
        const life = (((t * 0.23 + v.seed + k / Effects.PUFFS) % 1) + 1) % 1;
        const grow = 0.42 + life * 1.45;
        const fade = life > 0.72 ? (1 - life) / 0.28 : 1;
        p.set(v.x + life * life * 0.9 + Math.sin(t * 0.8 + v.seed * 5 + life * 5) * 0.1 * life, v.y + life * 1.75, v.z + Math.cos(t * 0.6 + v.seed * 3 + life * 4) * 0.12 * life);
        s.setScalar(grow * fade);
        this.smoke.setMatrixAt(i * Effects.PUFFS + k, m4.compose(p, q.setFromAxisAngle(UP, v.seed + k), s));
      }
    });
    if (this.smoke.count) this.smoke.instanceMatrix.needsUpdate = true;
    const tone = new Color();
    this.fires.forEach((f, i) => {
      for (let k = 0; k < 3; k++) {
        const w = 1 + 0.2 * Math.sin(t * (9 + k * 2.3) + i * 2 + k * 1.7) + 0.1 * Math.sin(t * 21 + k);
        const size = f.size * [1, 0.68, 0.4][k];
        p.set(f.x + Math.sin(t * 5 + k * 2) * 0.03 * f.size, f.y, f.z + 0.01 * k);
        s.set(size * (2 - w) * 0.95, size * w, size * (2 - w) * 0.95);
        this.flame.setMatrixAt(i * 3 + k, m4.compose(p, q.setFromAxisAngle(UP, t * 1.4 + k), s));
        this.flame.setColorAt(i * 3 + k, tone.set([0xff5a1f, 0xff9a2e, 0xffe58a][k]));
      }
    });
    if (this.flame.count) {
      this.flame.instanceMatrix.needsUpdate = true;
      this.flame.instanceColor!.needsUpdate = true;
    }
  }

  tick(dt: number, t: number) {
    let live = false;
    this.chips.forEach((c, i) => {
      if (c.age >= c.life) return;
      c.age += dt;
      live = true;
      if (c.age >= c.life) {
        this.chipMesh.setMatrixAt(i, hidden);
        return;
      }
      c.vy -= c.pull * dt;
      const drag = c.pull < 3 ? Math.exp(-dt * 1.7) : 1;
      c.vx *= drag;
      c.vz *= drag;
      if (c.pull < 3 && c.vy < -0.9) c.vy = -0.9;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y < c.floor) {
        c.y = c.floor;
        c.vy *= -0.3;
        c.vx *= 0.6;
        c.vz *= 0.6;
      }
      const left = Math.min(1, (c.life - c.age) * 3.5);
      q.setFromAxisAngle(p.set(0.6, 0.5, 0.62), c.spin * c.age);
      this.chipMesh.setMatrixAt(i, m4.compose(p.set(c.x, c.y, c.z), q, s.setScalar(c.size * left)));
    });
    this.chipMesh.visible = live;
    if (live) this.chipMesh.instanceMatrix.needsUpdate = true;
    if (this.smoke.count || this.flame.count) this.air(t);
  }

  dispose() {
    for (const m of this.materials) m.dispose();
    for (const w of [this.glow, this.pool, this.blobs]) {
      w.mesh.geometry.dispose();
      w.mesh.dispose();
    }
    for (const mesh of [this.chipMesh, this.smoke, this.flame]) mesh.dispose();
  }
}

/** 연기: 가장자리로 갈수록 옅어져 뭉게뭉게 보인다 */
function puffMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uNight: weather.uNight },
    vertexShader: /* glsl */ `
varying float vFace;
varying float vUp;
void main() {
  vec4 at = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
  vFace = dot(n, normalize(-at.xyz));
  vUp = normal.y;
  gl_Position = projectionMatrix * at;
}`,
    fragmentShader: /* glsl */ `
uniform float uNight;
varying float vFace;
varying float vUp;
void main() {
  vec3 col = mix(vec3(0.74, 0.74, 0.77), vec3(0.98, 0.97, 0.95), vUp * 0.5 + 0.5);
  col = mix(col, col * vec3(0.30, 0.36, 0.56), uNight);
  gl_FragColor = vec4(col, smoothstep(0.05, 0.95, vFace) * 0.62);
  #include <colorspace_fragment>
}`,
  });
}

/** 우물·연못·개울의 물 */
function poolMaterial(grain: Texture): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { uGrain: { value: grain }, uTime: weather.uTime, uNight: weather.uNight, uSnow: weather.uSnow },
    vertexShader: /* glsl */ `
varying vec2 vAt;
varying vec2 vIn;
void main() {
  vIn = position.xz;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vAt = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: /* glsl */ `
uniform sampler2D uGrain;
uniform float uTime;
uniform float uNight;
uniform float uSnow;
varying vec2 vAt;
varying vec2 vIn;
void main() {
  float r = length(vIn);
  float a = texture2D(uGrain, vAt * 0.3 + vec2(uTime * 0.02, uTime * 0.013)).g;
  float b = texture2D(uGrain, vAt * 0.42 - vec2(uTime * 0.017, -uTime * 0.021)).b;
  float line = smoothstep(0.045, 0.0, abs(a * 0.5 + b * 0.5 - 0.5));
  vec3 col = mix(vec3(0.32, 0.70, 0.80), vec3(0.16, 0.50, 0.66), smoothstep(1.0, 0.2, r));
  col = mix(col, vec3(0.88, 0.97, 1.0), line * 0.55);
  col = mix(col, vec3(0.80, 0.90, 0.96), uSnow * smoothstep(0.62, 0.9, r + (a - 0.5) * 0.5) * 0.75);
  col = mix(col, col * vec3(0.18, 0.26, 0.45), uNight);
  gl_FragColor = vec4(col, 0.93);
  #include <colorspace_fragment>
}`,
  });
}

/** 발밑의 둥근 그림자 */
function blobMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
varying vec2 vIn;
void main() {
  vIn = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `
varying vec2 vIn;
void main() {
  float d = length(vIn);
  gl_FragColor = vec4(0.05, 0.07, 0.12, 0.42 * smoothstep(1.0, 0.25, d));
}`,
  });
}
