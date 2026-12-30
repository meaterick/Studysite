import { BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, LinearFilter, Mesh, MeshLambertMaterial, RGBAFormat, ShaderMaterial, type IUniform, type Texture } from "three";
import { HILL, TILE_MAX, blockedLand } from "@/lib/companion/land";
import type { Season } from "@/lib/companion/world";
import { Mesher, mix, seeded, shade } from "./mesher";
import { townMaterial, weather } from "./materials";

// 섬의 땅: 풀밭, 풀밭 끝의 흙 턱, 모래밭, 물속 바닥이 이어진 도형 하나와 북서쪽 언덕·폭포·시내.
// 풀·길·그늘의 무늬는 셰이더가 그린다. 길과 그늘은 mask 한 장(LAND_SPAN 너비)에 흐리게 적어 두고, 셰이더가 얼룩 무늬로 경계를 깎아
// 가까이서 봐도 또렷하고 자연스러운 길이 된다.

/** 물 높이 */
export const SEA_Y = -0.7;
/** mask가 덮는 한 변 */
export const LAND_SPAN = 52;
export const MASK_SIZE = 416;

/** 해안선: 섬 가운데에서 각도 a(z+가 0, x+가 π/2)로 물가까지의 거리 */
export function shoreRadius(a: number): number {
  return 24.4 + 1.1 * Math.sin(2 * a + 0.7) + 0.8 * Math.sin(3 * a + 2.2) + 0.45 * Math.sin(5 * a + 0.4) + 0.22 * Math.sin(9 * a + 1.9);
}

/** 물가까지의 거리(뭍이면 +) */
export function shoreDistance(x: number, z: number): number {
  return shoreRadius(Math.atan2(x, z)) - Math.hypot(x, z);
}

/** 물가에서 안쪽으로 t만큼 들어온 곳의 높이 */
const PROFILE: readonly (readonly [number, number, number])[] = [
  // [t, 높이, 땅 종류: 0 풀밭 · 1 흙 턱 · 2 모래]
  [4.6, 0, 0],
  [3.75, -0.01, 0],
  [3.45, -0.05, 0],
  [3.3, -0.13, 0],
  [3.28, -0.17, 1],
  [3.12, -0.4, 1],
  [3.08, -0.42, 2],
  [2.2, -0.47, 2],
  [1.1, -0.57, 2],
  [0, -0.74, 2],
  [-1.6, -1.05, 2],
  [-4.2, -1.75, 2],
  [-9, -3.2, 2],
];

/** 땅의 높이(걷는 콩과 놓는 것은 늘 y = 0인 풀밭에 있고, 물가의 장식만 이 값을 쓴다) */
export function groundHeight(x: number, z: number): number {
  const t = shoreDistance(x, z);
  if (t >= PROFILE[0][0]) return 0;
  for (let i = 0; i + 1 < PROFILE.length; i++) {
    const [t0, y0] = PROFILE[i];
    const [t1, y1] = PROFILE[i + 1];
    if (t <= t0 && t >= t1) return y1 + ((t - t1) / (t0 - t1)) * (y0 - y1);
  }
  return PROFILE[PROFILE.length - 1][1];
}

function landGeometry(): BufferGeometry {
  const seg = 144;
  const rnd = seeded(31);
  const wobble = Array.from({ length: seg }, () => (rnd() - 0.5) * 0.34);
  const pos: number[] = [];
  const kind: number[] = [];
  const shore: number[] = [];
  const index: number[] = [];
  const inner = [0, 5, 10, 15];
  const rows = inner.length + PROFILE.length;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const R = shoreRadius(a);
      let r: number;
      let y = 0;
      let k = 0;
      let t: number;
      if (j < inner.length) {
        r = inner[j];
        t = R - r;
      } else {
        const p = PROFILE[j - inner.length];
        t = p[0] + (p[0] < 4 && p[0] > 3 ? wobble[i] + (wobble[(i + 1) % seg] + wobble[(i + seg - 1) % seg]) * 0.5 : 0);
        r = R - t;
        y = p[1];
        k = p[2];
      }
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      kind.push(k);
      shore.push(t);
    }
  }
  for (let j = 0; j + 1 < rows; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i;
      const b = j * seg + ((i + 1) % seg);
      index.push(a, a + seg, b + seg, a, b + seg, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("aKind", new Float32BufferAttribute(kind, 1));
  g.setAttribute("aShore", new Float32BufferAttribute(shore, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** 계절마다 다른 땅 색: 풀 셋(어두움·밝음·점), 모래 둘, 흙 */
const GROUND: Record<Season, { grass: [number, number, number]; sand: [number, number]; soil: number; flowers: number }> = {
  spring: { grass: [0x7fb857, 0xa9d56b, 0xd6e88a], sand: [0xf4dfb0, 0xd9ba84], soil: 0x9a6d47, flowers: 1 },
  summer: { grass: [0x63a94b, 0x8fc75a, 0xb9dc72], sand: [0xf6e0ae, 0xdab883], soil: 0x936744, flowers: 0.6 },
  autumn: { grass: [0xa8973f, 0xc9b457, 0xdc9a45], sand: [0xeed6a6, 0xd0ad7c], soil: 0x8d6042, flowers: 0.15 },
  winter: { grass: [0xa9b490, 0xbcc4a2, 0xcfd2b4], sand: [0xe9dcc0, 0xc9b595], soil: 0x85644c, flowers: 0 },
};

/** 시대마다 다른 길: [안쪽 색, 바깥 색, 깔린 돌의 정도] */
export function pathLook(era: number): { a: number; b: number; pave: number } {
  if (era <= 3) return { a: 0xb98f5f, b: 0xcfa873, pave: 0 };
  if (era <= 5) return { a: 0xb7a58c, b: 0xd6c6a8, pave: 0.75 };
  if (era === 6) return { a: 0xa9a49b, b: 0xcfc9bb, pave: 1 };
  if (era === 7) return { a: 0xc3b39d, b: 0xe6d9c1, pave: 1 };
  return { a: 0xa8adb3, b: 0xd5d9dc, pave: 1 };
}

const linear = (hex: number) => new Color(hex);

export interface GroundUniforms {
  uMask: IUniform<Texture>;
  uGrassA: IUniform<Color>;
  uGrassB: IUniform<Color>;
  uGrassC: IUniform<Color>;
  uSandA: IUniform<Color>;
  uSandB: IUniform<Color>;
  uSoil: IUniform<Color>;
  uPathA: IUniform<Color>;
  uPathB: IUniform<Color>;
  uPave: IUniform<number>;
  /** 놓을 자리를 고르는 동안 칸 줄을 보인다(0~1) */
  uGrid: IUniform<number>;
}

export class Terrain {
  readonly group = new Group();
  readonly mask: DataTexture;
  readonly uniforms: GroundUniforms;
  readonly ground: Mesh;
  private readonly bed: Uint8Array;
  private readonly water: ShaderMaterial;

  constructor(grain: Texture, cobble: Texture) {
    this.bed = new Uint8Array(MASK_SIZE * MASK_SIZE * 4);
    this.mask = new DataTexture(this.bed, MASK_SIZE, MASK_SIZE, RGBAFormat);
    this.mask.magFilter = this.mask.minFilter = LinearFilter;
    this.mask.needsUpdate = true;
    this.uniforms = {
      uMask: { value: this.mask },
      uGrassA: { value: new Color() },
      uGrassB: { value: new Color() },
      uGrassC: { value: new Color() },
      uSandA: { value: new Color() },
      uSandB: { value: new Color() },
      uSoil: { value: new Color() },
      uPathA: { value: new Color() },
      uPathB: { value: new Color() },
      uPave: { value: 0 },
      uGrid: { value: 0 },
    };
    const mat = new MeshLambertMaterial();
    const uniforms = { ...this.uniforms, uGrain: { value: grain }, uCobble: { value: cobble }, uSnow: weather.uSnow, uTime: weather.uTime, uNight: weather.uNight };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aKind;\nattribute float aShore;\nvarying float vKind;\nvarying float vShore;\nvarying vec2 vAt;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = aKind;\nvShore = aShore;\nvAt = position.xz;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
varying float vKind;
varying float vShore;
varying vec2 vAt;
uniform sampler2D uMask;
uniform sampler2D uGrain;
uniform sampler2D uCobble;
uniform vec3 uGrassA;
uniform vec3 uGrassB;
uniform vec3 uGrassC;
uniform vec3 uSandA;
uniform vec3 uSandB;
uniform vec3 uSoil;
uniform vec3 uPathA;
uniform vec3 uPathB;
uniform float uPave;
uniform float uGrid;
uniform float uSnow;
uniform float uTime;
uniform float uNight;`
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
vec4 big = texture2D(uGrain, vAt * 0.027);
vec4 mid = texture2D(uGrain, vAt * 0.11);
vec4 fine = texture2D(uGrain, vAt * 0.47);
vec4 m = texture2D(uMask, vAt / ${LAND_SPAN.toFixed(1)} + 0.5);
float rough = (mid.b - 0.5) * 0.5 + (fine.g - 0.5) * 0.34;

vec3 grass = mix(uGrassA, uGrassB, smoothstep(0.28, 0.72, big.r * 0.55 + mid.r * 0.45));
grass = mix(grass, uGrassC, smoothstep(0.6, 0.85, mid.g * 0.6 + fine.r * 0.4) * 0.55);
grass *= 0.9 + 0.2 * fine.b;
vec3 snow = mix(vec3(0.60, 0.68, 0.81), vec3(0.74, 0.77, 0.82), smoothstep(0.25, 0.7, fine.g * 0.35 + mid.r * 0.35 + big.g * 0.3));
// 눈이 얇게 덮인 자리는 드문드문, 풀빛이 살짝 비칠 만큼만
grass = mix(grass, snow, uSnow * (1.0 - 0.4 * smoothstep(0.58, 0.78, mid.b * 0.6 + fine.b * 0.4)));

// 길: 흙길에서 시작해 시대가 오르면 돌을 깐다
float path = smoothstep(0.4, 0.56, m.r + rough * 0.42);
vec3 stone = texture2D(uCobble, vAt * 0.36).rgb;
vec3 dirt = mix(uPathA, uPathB, mid.g * 0.6 + fine.r * 0.4) * (0.88 + 0.24 * fine.b);
vec3 slab = mix(uPathA, uPathB, 0.35 + stone.r * 0.65) * (0.86 + stone.b * 0.26);
slab = mix(uPathA * 0.62, slab, stone.g);
vec3 way = mix(dirt, slab, uPave * smoothstep(0.5, 0.66, m.r + rough * 0.2));
way = mix(way, snow, uSnow * (0.3 + 0.45 * smoothstep(0.45, 0.8, mid.r)));
grass = mix(grass, mix(grass, uPathA, 0.55), smoothstep(0.22, 0.4, m.r + rough * 0.4) * (1.0 - uSnow * 0.6));
grass = mix(grass, way, path);
// 갈아엎은 흙(집 둘레·밭)
grass = mix(grass, mix(uSoil, uPathB, 0.35) * (0.86 + 0.28 * fine.b), smoothstep(0.42, 0.6, m.g + rough * 0.5) * (1.0 - uSnow * 0.55));

vec3 sand = mix(uSandA, uSandB, smoothstep(0.35, 0.9, mid.g * 0.5 + fine.r * 0.5) * 0.45);
sand *= 0.95 + 0.1 * fine.a;
float damp = smoothstep(1.35 + (mid.r - 0.5) * 1.1, 0.35, vShore);
sand = mix(sand, uSandB * 0.78, damp);
sand = mix(sand, snow, uSnow * smoothstep(0.9, 2.3, vShore + (mid.b - 0.5) * 2.0) * 0.85);
vec3 soil = uSoil * (0.72 + 0.5 * fine.b);

vec3 land = vKind < 0.5 ? grass : (vKind < 1.5 ? soil : sand);
land *= 1.0 - m.b * 0.5;
// 구름 그림자가 천천히 지나간다
land *= 1.0 - 0.15 * (1.0 - uNight) * smoothstep(0.5, 0.68, texture2D(uGrain, vAt * 0.0125 + uTime * vec2(0.0021, 0.0009)).r);
if (uGrid > 0.0 && vKind < 0.5) {
  vec2 cell = abs(fract(vAt) - 0.5);
  float line = smoothstep(0.462, 0.485, max(cell.x, cell.y));
  land = mix(land, vec3(1.0), line * uGrid * m.a * 0.42);
  land = mix(land, land * 0.72, uGrid * (1.0 - m.a) * 0.5);
}
diffuseColor.rgb = land;`
        );
    };
    mat.customProgramCacheKey = () => "town-ground";
    this.ground = new Mesh(landGeometry(), mat);
    this.ground.receiveShadow = true;
    this.group.add(this.ground);
    this.water = brookMaterial(grain);
    this.group.add(...hill(this.water));
    this.setSeason("summer");
    this.setEra(1);
  }

  setSeason(season: Season) {
    const c = GROUND[season];
    const u = this.uniforms;
    u.uGrassA.value.copy(linear(c.grass[0]));
    u.uGrassB.value.copy(linear(c.grass[1]));
    u.uGrassC.value.copy(linear(c.grass[2]));
    u.uSandA.value.copy(linear(c.sand[0]));
    u.uSandB.value.copy(linear(c.sand[1]));
    u.uSoil.value.copy(linear(c.soil));
  }

  setEra(era: number) {
    const p = pathLook(era);
    this.uniforms.uPathA.value.copy(linear(p.a));
    this.uniforms.uPathB.value.copy(linear(p.b));
    this.uniforms.uPave.value = p.pave;
  }

  /** 땅에 흐리게 칠한다. channel: 0 길 · 1 흙 · 2 그늘 */
  paint(fn: (stamp: (x: number, z: number, r: number, strength: number, channel: 0 | 1 | 2) => void) => void) {
    for (let i = 0; i < this.bed.length; i += 4) this.bed[i] = this.bed[i + 1] = this.bed[i + 2] = 0;
    fn((x, z, r, strength, channel) => {
      const k = MASK_SIZE / LAND_SPAN;
      const cx = (x / LAND_SPAN + 0.5) * MASK_SIZE - 0.5;
      const cz = (z / LAND_SPAN + 0.5) * MASK_SIZE - 0.5;
      const R = r * k;
      const x0 = Math.max(0, Math.floor(cx - R));
      const x1 = Math.min(MASK_SIZE - 1, Math.ceil(cx + R));
      const z0 = Math.max(0, Math.floor(cz - R));
      const z1 = Math.min(MASK_SIZE - 1, Math.ceil(cz + R));
      for (let j = z0; j <= z1; j++) {
        for (let i = x0; i <= x1; i++) {
          const d = Math.hypot(i - cx, j - cz) / R;
          if (d >= 1) continue;
          const f = 1 - d * d;
          const v = Math.min(255, Math.round(f * f * strength * 255));
          const o = (j * MASK_SIZE + i) * 4 + channel;
          if (channel === 2) this.bed[o] = Math.min(255, this.bed[o] + v);
          else if (v > this.bed[o]) this.bed[o] = v;
        }
      }
    });
    this.mask.needsUpdate = true;
  }

  /** 놓을 자리를 고를 때 보이는 칸: 비어 있는 칸은 밝게, 아닌 칸은 어둡게 */
  markTiles(free: (tx: number, tz: number) => boolean) {
    const k = MASK_SIZE / LAND_SPAN;
    const half = LAND_SPAN / 2;
    for (let i = 3; i < this.bed.length; i += 4) this.bed[i] = 0;
    for (let tz = -TILE_MAX; tz < TILE_MAX; tz++) {
      for (let tx = -TILE_MAX; tx < TILE_MAX; tx++) {
        if (!free(tx, tz)) continue;
        for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) this.bed[(((tz + half) * k + j) * MASK_SIZE + (tx + half) * k + i) * 4 + 3] = 255;
      }
    }
    this.mask.needsUpdate = true;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    this.mask.dispose();
  }
}

/** 여러 모가 난 바위 턱: 옆면은 바위, 윗면은 풀 */
function terrace(m: Mesher, r: number, y0: number, y1: number, x: number, z: number, rock: number, grass: number, squash = 1) {
  const n = 13;
  const ring = (k: number, wob: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + 0.2;
      const rr = r * k * (1 + (m.rnd() - 0.5) * wob);
      return [x + Math.sin(a) * rr, z + Math.cos(a) * rr * squash] as const;
    });
  const low = ring(1.1, 0.16);
  const mid = ring(1.0, 0.2);
  const top = ring(0.9, 0.1);
  const h = y1 - y0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const c1 = shade(rock, (m.rnd() - 0.5) * 0.22);
    const c2 = shade(rock, (m.rnd() - 0.5) * 0.22 + 0.06);
    const yM = y0 + h * 0.52;
    m.face([low[i][0], y0, low[i][1]], [low[j][0], y0, low[j][1]], [mid[j][0], yM, mid[j][1]], [mid[i][0], yM, mid[i][1]], c1);
    m.face([mid[i][0], yM, mid[i][1]], [mid[j][0], yM, mid[j][1]], [top[j][0], y1 - 0.14, top[j][1]], [top[i][0], y1 - 0.14, top[i][1]], c2);
    // 풀이 바위 끝에서 살짝 늘어진다
    const lip = 1.035;
    const at = (p: readonly [number, number], k: number, y: number) => [x + (p[0] - x) * k, y, z + (p[1] - z) * k];
    const drop = 0.16 + m.rnd() * 0.22;
    m.face(at(top[i], lip, y1 - drop), at(top[j], lip, y1 - drop), at(top[j], lip, y1), at(top[i], lip, y1), shade(grass, -0.16));
    m.face(at(top[i], lip, y1), at(top[j], lip, y1), [x, y1 + 0.05, z], [x, y1 + 0.05, z], shade(grass, (m.rnd() - 0.5) * 0.08));
  }
}

/** 북서쪽 언덕: 바위 턱 셋, 뾰족한 바위, 폭포와 시내 */
function hill(water: ShaderMaterial): Mesh[] {
  const m = new Mesher(9);
  const rock = 0xa79d92;
  const grass = 0x86b857;
  terrace(m, 6.2, -0.4, 1.7, HILL.x, HILL.z, rock, grass, 0.94);
  terrace(m, 4.5, 1.6, 3.7, HILL.x - 0.9, HILL.z - 1.0, shade(rock, 0.05), shade(grass, 0.03));
  terrace(m, 2.7, 3.6, 5.8, HILL.x - 1.7, HILL.z - 1.8, shade(rock, 0.1), shade(grass, 0.06));
  // 꼭대기 바위와 둘레에 굴러 내린 바위
  for (const [x, y, z, r, h] of [
    [-16.3, 5.7, -17.4, 1.15, 2.7],
    [-15.1, 5.7, -16.9, 0.8, 1.7],
    [-16.9, 5.7, -16.0, 0.7, 1.3],
  ] as const) {
    m.cyl(r, r * 0.3, h, x, y, z, mix(rock, 0xd9d3ca, 0.35), { seg: 6, flat: true, ry: m.rnd() * 3, vary: 0.08 });
  }
  for (let i = 0; i < 16; i++) {
    const a = 0.2 + m.rnd() * 5.6;
    const r = 6.7 + m.rnd() * 1.1;
    const s = 0.28 + m.rnd() * 0.5;
    const x = HILL.x + Math.sin(a) * r;
    const z = HILL.z + Math.cos(a) * r;
    m.ball(s * 1.2, s * 0.8, s, x, groundHeight(x, z) + s * 0.25, z, rock, { seg: 6, rings: 4, bump: 0.16, flat: true, vary: 0.12 });
  }
  const body = new Mesh(m.build({ ground: 0 }), townMaterial());
  body.castShadow = body.receiveShadow = true;

  // 폭포(두 단)와 웅덩이, 바다까지 가는 시내
  const w = new Mesher(3);
  const fall: [number, number, number][] = [
    [-14.6, 3.78, -12.2],
    [-14.9, 3.72, -11.1],
    [-15.1, 1.8, -10.6],
    [-15.4, 1.76, -9.5],
    [-15.8, 0.1, -8.7],
    [-16.6, 0.05, -7.6],
    [-18.2, 0.05, -6.6],
    [-19.8, 0.04, -5.9],
    [-20.55, 0.035, -5.72],
    ...Array.from({ length: 11 }, (_, i): [number, number, number] => [-21.0 - i * 0.5, NaN, -5.6 + i * 0.05]),
  ];
  ribbon(w, fall, [0.55, 0.6, 0.65, 0.7, 0.75, 1.15, 0.95, 0.85, 0.88, ...Array.from({ length: 11 }, (_, i) => 0.9 + i * i * 0.013)]);
  for (const p of fall) if (Number.isNaN(p[1])) p[1] = groundHeight(p[0], p[2]);
  const g = w.build({ ground: 0 });
  const along: number[] = [];
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) along.push(nearestAlong(fall, p.getX(i), p.getY(i), p.getZ(i)));
  g.setAttribute("aAlong", new Float32BufferAttribute(along, 1));
  const stream = new Mesh(g, water);

  // 시냇가 조약돌과 폭포 양옆 바위
  const s = new Mesher(21);
  for (let i = 4; i < 13; i++) {
    for (const side of [-1, 1]) {
      for (let k = 0; k < (i < 8 ? 4 : 2); k++) {
        const t = m.rnd();
        const [ax, , az] = fall[i];
        const [bx, , bz] = fall[i + 1];
        const l = Math.hypot(bx - ax, bz - az) || 1;
        const off = 1.02 + m.rnd() * 0.45;
        const x = ax + (bx - ax) * t + (-(bz - az) / l) * off * side;
        const z = az + (bz - az) * t + ((bx - ax) / l) * off * side;
        const q = 0.1 + m.rnd() * 0.17;
        s.ball(q * 1.3, q * 0.8, q, x, Math.min(0, groundHeight(x, z)) + q * 0.3, z, 0xb9b1a6, { seg: 6, rings: 4, bump: 0.1, flat: true, vary: 0.14 });
      }
    }
  }
  const stones = new Mesh(s.build({ ground: 0 }), townMaterial());
  stones.receiveShadow = true;
  return [body, stream, stones];
}

/** 점들을 따라가는 띠 */
function ribbon(m: Mesher, pts: readonly (readonly [number, number, number])[], half: readonly number[]) {
  const side = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const nx = -(b[2] - a[2]) / l;
    const nz = (b[0] - a[0]) / l;
    // 높이를 비운 점은 그 자리의 땅 위에 얇게 깔린다
    const at = (k: number) => {
      const x = p[0] + nx * half[i] * k;
      const z = p[2] + nz * half[i] * k;
      return [x, Number.isNaN(p[1]) ? groundHeight(x, z) + 0.05 : p[1], z] as const;
    };
    return [at(1), at(-1)] as const;
  });
  for (let i = 0; i + 1 < pts.length; i++) m.sheet(side[i][0], side[i][1], side[i + 1][1], side[i + 1][0], 0x9fe3ea);
}

function nearestAlong(pts: readonly (readonly [number, number, number])[], x: number, y: number, z: number): number {
  let best = Infinity;
  let at = 0;
  let len = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2));
    const q = Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - y, a[2] + d[2] * t - z);
    if (q < best) {
      best = q;
      at = len + Math.sqrt(l2) * t;
    }
    len += Math.sqrt(l2);
  }
  return at;
}

function brookMaterial(grain: Texture): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { uGrain: { value: grain }, uTime: weather.uTime, uNight: weather.uNight, uSnow: weather.uSnow },
    vertexShader: /* glsl */ `
attribute float aAlong;
varying float vAlong;
varying vec3 vAt;
varying float vFlat;
void main() {
  vAlong = aAlong;
  vAt = position;
  vFlat = abs(normal.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform sampler2D uGrain;
uniform float uTime;
uniform float uNight;
varying float vAlong;
varying vec3 vAt;
varying float vFlat;
void main() {
  float steep = 1.0 - vFlat;
  float speed = mix(0.16, 0.62, steep);
  vec2 uv = vec2((vAt.x - vAt.z) * 0.22, vAlong * mix(0.12, 0.05, steep) - uTime * speed * 0.25);
  float a = texture2D(uGrain, uv).b;
  float b = texture2D(uGrain, uv * 2.1 + 0.37).g;
  float streak = smoothstep(0.5, 0.78, a * 0.6 + b * 0.5);
  vec3 col = mix(vec3(0.20, 0.62, 0.74), vec3(0.86, 0.97, 1.0), streak * mix(0.55, 0.95, steep) + steep * 0.18);
  col = mix(col, col * vec3(0.16, 0.24, 0.42), uNight);
  gl_FragColor = vec4(col, mix(0.82, 0.92, steep));
  #include <colorspace_fragment>
}`,
  });
}

/** 언덕 위에 심는 나무 자리(높이 포함) */
export const HILL_TREES: readonly { x: number; y: number; z: number; pine: boolean; s: number }[] = [
  { x: -9.2, y: 1.7, z: -15.2, pine: true, s: 0.95 },
  { x: -10.4, y: 1.7, z: -17.8, pine: true, s: 1.1 },
  { x: -8.6, y: 1.7, z: -12.9, pine: false, s: 0.85 },
  { x: -17.6, y: 1.7, z: -11.9, pine: true, s: 0.9 },
  { x: -12.0, y: 3.72, z: -18.1, pine: true, s: 0.95 },
  { x: -11.4, y: 3.72, z: -14.1, pine: false, s: 0.8 },
  { x: -17.0, y: 3.72, z: -13.6, pine: true, s: 0.85 },
  { x: -13.6, y: 5.82, z: -15.7, pine: true, s: 0.8 },
];

/** 물가 모래밭과 숲 바깥 둘레에 흩어 놓을 자리(언덕·시내는 비운다) */
export function rimSpot(a: number, inset: number): { x: number; y: number; z: number } | null {
  const r = shoreRadius(a) - inset;
  const x = Math.sin(a) * r;
  const z = Math.cos(a) * r;
  return blockedLand(x, z) ? null : { x, y: groundHeight(x, z), z };
}
