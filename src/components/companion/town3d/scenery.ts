import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type MeshLambertMaterial } from "three";
import { rectsMeet, type TileRect } from "@/lib/companion/land";
import type { Season } from "@/lib/companion/world";
import type { Library } from "./library";
import { townMaterial } from "./materials";
import { seeded, shade, type Mesher } from "./mesher";
import { C, petals } from "./parts";
import { HILL_TREES, SEA_Y, groundHeight, rimSpot, shoreRadius } from "./terrain";

// 마을 밖의 풍경: 선착장과 나룻배, 먼바다의 작은 섬, 모래밭의 조개, 그리고 풀밭에 흩어진 것들(풀·들꽃·조약돌·잔가지·버섯·낙엽 더미·눈 더미).
// 누를 수 있는 것도, 자리를 차지하는 것도 아니다(흩어진 것은 놓은 것에 가려지면 숨는다). 이 섬에 사는 것은 콩들뿐이다.

const TAU = Math.PI * 2;
const UP = new Vector3(0, 1, 0);
const pos = new Vector3();
const quat = new Quaternion();
const size = new Vector3();
const mat4 = new Matrix4();
const NONE = new Matrix4().makeScale(0, 0, 0);

/** 선착장이 난 쪽 */
const PIER = 1.18;
const pierAt = (r: number) => ({ x: Math.sin(PIER) * r, z: Math.cos(PIER) * r });
/** 배에서 내린 새 주민이 서는 곳 */
export const LANDING = pierAt(shoreRadius(PIER) - 4.6);

function drawPier(m: Mesher) {
  const deck = -0.28;
  for (let i = 0; i < 13; i++) m.block(1.15, 0.055, 0.3, m.range(-0.03, 0.03), deck, i * 0.33 - 1.6, C.woodLight, { b: 0.012, vary: 0.1 });
  for (let i = 0; i < 5; i++) {
    for (const k of [-1, 1]) {
      const z = i * 0.96 - 1.5;
      m.cyl(0.06, 0.07, 1.55, k * 0.6, deck - 1.25, z, C.woodDark, { seg: 7, vary: 0.08 });
      m.cyl(0.07, 0.07, 0.035, k * 0.6, deck + 0.3, z, C.cream, { seg: 7 });
    }
  }
  for (const k of [-1, 1]) m.rod(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [k * 0.6, deck + 0.24 - 0.12 * Math.sin((t * 4 % 1) * Math.PI), -1.5 + t * 3.84] as const; }), 0.014, 0xe5d3a6, { seg: 4, dry: true });
  // 끝의 등불과 짐
  m.cyl(0.035, 0.045, 1.05, 0.48, deck, 2.3, C.woodDark, { seg: 7 });
  m.block(0.2, 0.2, 0.2, 0.48, deck + 1.02, 2.3, 0xfff0b8, { b: 0.02, glow: 1 });
  m.cone(0.19, 0.12, 0.48, deck + 1.22, 2.3, C.navy, { seg: 6 });
  m.block(0.32, 0.26, 0.3, -0.38, deck + 0.05, 2.0, C.wood, { b: 0.02, ry: 0.3 });
  m.block(0.24, 0.2, 0.24, -0.36, deck + 0.31, 2.02, 0xcf9a5c, { b: 0.02, ry: -0.2 });
  m.lathe([[0.1, 0], [0.13, 0.1], [0.13, 0.2], [0.1, 0.3]], -0.36, deck + 0.05, 1.62, 0xb06d3e, { seg: 11 });
}

function drawBoat(m: Mesher) {
  const hull = 0xe0574b;
  const n = 7;
  const width = (t: number) => 0.34 * Math.sin(Math.min(1, t * 1.25 + 0.22) * Math.PI * 0.62) * (1 - Math.max(0, t - 0.55) * 1.75);
  const at = (i: number, k: number, y: number, inset = 0) => {
    const t = i / n;
    const w = Math.max(0.012, width(t) - inset);
    return [k * w * (0.55 + 0.45 * y), y * 0.3 + Math.max(0, t - 0.6) * 0.32, t * 1.7 - 0.8] as const;
  };
  for (let i = 0; i < n; i++) {
    for (const k of [-1, 1]) {
      const quad = [at(i, k, 0), at(i + 1, k, 0), at(i + 1, k, 1), at(i, k, 1)] as const;
      m.sheet(quad[0], quad[1], quad[2], quad[3], hull, { dry: true, vary: 0.03 });
      m.rod([at(i, k, 1.02), at(i + 1, k, 1.02)], 0.026, C.cream, { seg: 5, dry: true });
    }
    m.sheet(at(i, -1, 0.12), at(i + 1, -1, 0.12), at(i + 1, 1, 0.12), at(i, 1, 0.12), C.wood, { dry: true });
  }
  m.sheet(at(0, -1, 0), at(0, 1, 0), at(0, 1, 1), at(0, -1, 1), shade(hull, -0.1), { dry: true });
  for (const z of [-0.45, 0.1]) m.block(0.56, 0.04, 0.15, 0, 0.2, z, C.woodLight, { b: 0.01 });
  for (const k of [-1, 1]) {
    m.rod([[k * 0.1, 0.3, -0.12], [k * 0.72, 0.22, -0.4]], 0.017, C.woodLight, { seg: 5, dry: true });
    m.ball(0.12, 0.018, 0.055, k * 0.8, 0.2, -0.43, C.woodLight, { seg: 7, rings: 4, ry: k * 0.4, dry: true });
  }
}

/** 먼바다의 작은 섬 */
function drawIslet(m: Mesher, look: number) {
  const r = [2.5, 1.7, 3.0, 1.3][look % 4];
  m.lathe([[r * 1.35, -1.3], [r * 1.16, -0.62], [r, -0.42], [r * 0.86, -0.36]], 0, 0, 0, 0xf0dcaa, { seg: 15 });
  m.lathe([[r * 0.88, -0.44], [r * 0.84, -0.12], [r * 0.7, 0.02], [r * 0.4, 0.16], [0, 0.22]], 0, 0, 0, 0x7fbf55, { seg: 13, flat: true, from: 0x9c7a4d });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + look;
    const s = m.range(0.16, 0.34);
    m.ball(s * 1.2, s * 0.9, s, Math.sin(a) * r * 1.05, -0.5, Math.cos(a) * r * 1.05, 0xa7a19a, { seg: 7, rings: 5, bump: 0.13, flat: true, vary: 0.07 });
  }
}

/** 등대: 가장 큰 섬 위에 선다 */
function drawLighthouse(m: Mesher) {
  for (let i = 0; i < 5; i++) m.cyl(0.42 - i * 0.045, 0.465 - i * 0.045, 0.55, 0, i * 0.55, 0, i % 2 ? C.red : C.white, { seg: 16 });
  m.cyl(0.36, 0.36, 0.07, 0, 2.75, 0, C.navy, { seg: 16 });
  m.cyl(0.2, 0.2, 0.36, 0, 2.82, 0, 0xfff0b8, { seg: 12, glow: 1 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.box(0.03, 0.36, 0.03, Math.sin(a) * 0.21, 2.82, Math.cos(a) * 0.21, C.navy, { dry: true }); }
  m.cone(0.3, 0.3, 0, 3.18, 0, C.red, { seg: 14 });
  m.ball(0.045, 0.045, 0.045, 0, 3.52, 0, C.gold, { seg: 7, rings: 5 });
  m.block(0.2, 0.36, 0.06, 0, 0.02, 0.45, C.woodDark, { b: 0.02 });
  for (const y of [1.2, 2.0]) m.block(0.12, 0.18, 0.04, 0, y, 0.4 - y * 0.07, C.glass, { b: 0.01, glow: 1 });
}

function drawPalm(m: Mesher) {
  const pts = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [0.42 * t * t, t * 1.75, 0] as const; });
  m.rod(pts, 0.085, 0xb58a58, { seg: 7, tip: 0.62, vary: 0.05 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    m.put(0.42, 1.75, 0, () => {
      const spine = [[0.02, 0.03, 0], [0.13, 0.12, 0.28], [0.15, 0.07, 0.56], [0.09, -0.12, 0.8], [0.01, -0.34, 0.95]] as const;
      for (let k = 0; k + 1 < spine.length; k++) {
        const [w0, y0, z0] = spine[k];
        const [w1, y1, z1] = spine[k + 1];
        for (const side of [-1, 1]) m.sheet([0, y0, z0], [side * w0, y0 - w0 * 0.45, z0], [side * w1, y1 - w1 * 0.45, z1], [0, y1, z1], side < 0 ? 0x5fae48 : 0x78c257, { sway: 0.03, vary: 0.04 });
      }
    }, a);
  }
  for (const a of [0.4, 2.3, 4.4]) m.ball(0.075, 0.08, 0.075, 0.42 + Math.sin(a) * 0.1, 1.68, Math.cos(a) * 0.1, 0x8a5a36, { seg: 7, rings: 5 });
}

/** 모래밭에 흩어진 것: 조개, 불가사리, 떠밀려 온 나무, 갈대 */
function drawBeach(m: Mesher) {
  const spots = 46;
  for (let i = 0; i < spots; i++) {
    const a = (i / spots) * TAU + m.range(-0.05, 0.05);
    if (Math.abs(Math.atan2(Math.sin(a - PIER), Math.cos(a - PIER))) < 0.1) continue;
    const inset = m.range(0.9, 2.7);
    const p = rimSpot(a, inset);
    if (!p) continue;
    const y = p.y;
    const pick = m.rnd();
    const ry = m.rnd() * TAU;
    m.put(p.x, y, p.z, () => {
      if (pick < 0.3) {
        const c = [0xffd9c7, 0xfff2de, 0xf3b9a8][i % 3];
        m.ball(0.085, 0.045, 0.075, 0, 0.02, 0, c, { seg: 8, rings: 5, dry: true });
        for (const k of [-0.5, 0, 0.5]) m.rod([[0, 0.045, -0.06], [k * 0.09, 0.05, 0.07]], 0.007, shade(c, -0.16), { seg: 4, dry: true });
      } else if (pick < 0.44) {
        for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU; m.rod([[0, 0.03, 0], [Math.sin(b) * 0.13, 0.015, Math.cos(b) * 0.13]], 0.035, 0xf08a5d, { seg: 5, tip: 0.35, dry: true }); }
      } else if (pick < 0.56) {
        m.rod([[-0.42, 0.06, 0.05], [0.05, 0.09, 0], [0.45, 0.07, -0.12]], 0.06, 0xc2ab8f, { seg: 6, tip: 0.6, vary: 0.06 });
        m.rod([[0.05, 0.09, 0], [0.2, 0.24, 0.12]], 0.026, 0xc2ab8f, { seg: 5, tip: 0.5 });
      } else if (pick < 0.8) {
        for (let k = 0; k < 9; k++) { const b = k * 2.4; const r = Math.sqrt(k / 9) * 0.2; m.rod([[Math.sin(b) * r, 0, Math.cos(b) * r], [Math.sin(b) * r * 1.7, m.range(0.3, 0.52), Math.cos(b) * r * 1.7]], 0.014, 0xa9b76a, { seg: 4, tip: 0.3, sway: 0.04 }); }
      } else for (let k = 0; k < 3; k++) m.ball(0.12 - k * 0.028, 0.08 - k * 0.018, 0.1 - k * 0.02, k * 0.17 - 0.15, 0.03, (k % 2) * 0.12, 0xb8b2a8, { seg: 7, rings: 5, bump: 0.1, flat: true, vary: 0.08 });
    }, ry);
  }
  // 물 위로 솟은 바위
  for (let i = 0; i < 11; i++) {
    const a = i * 0.57 + 0.24;
    if (Math.abs(Math.atan2(Math.sin(a - PIER), Math.cos(a - PIER))) < 0.24) continue;
    const r = shoreRadius(a) + m.range(1.2, 3.4);
    const s = m.range(0.24, 0.62);
    m.ball(s * 1.15, s * 0.8, s, Math.sin(a) * r, SEA_Y + s * 0.1, Math.cos(a) * r, 0x9b958e, { seg: 8, rings: 5, bump: 0.15, flat: true, vary: 0.06, from: 0x6f7a78 });
  }
}

function drawSnowman(m: Mesher) {
  const W = 0xf6faff;
  m.ball(0.34, 0.3, 0.34, 0, 0.27, 0, W, { seg: 14, rings: 10, dry: true, from: 0xc9dcf0 });
  m.ball(0.23, 0.215, 0.23, 0, 0.7, 0, W, { seg: 14, rings: 10, dry: true, from: 0xdbe8f6 });
  for (const k of [-1, 1]) {
    m.ball(0.024, 0.026, 0.016, k * 0.075, 0.76, 0.2, 0x2f2a2a, { seg: 6, rings: 4, dry: true });
    m.rod([[k * 0.28, 0.4, 0], [k * 0.52, 0.58, 0.05], [k * 0.6, 0.72, 0.04]], 0.018, C.woodDark, { seg: 5, dry: true });
  }
  m.cone(0.036, 0.2, 0, 0.7, 0.2, 0xf08a3c, { seg: 7, rx: Math.PI / 2, dry: true });
  for (let i = 0; i < 3; i++) m.ball(0.024, 0.024, 0.014, 0, 0.16 + i * 0.13, 0.33 - Math.abs(i - 1) * 0.02, 0x2f2a2a, { seg: 6, rings: 4, dry: true });
  m.ring(0.19, 0.045, 0, 0.53, 0, C.red, { seg: 16, sides: 7, dry: true });
  m.block(0.09, 0.22, 0.04, 0.1, 0.32, 0.25, C.red, { b: 0.012, dry: true });
  m.cyl(0.24, 0.24, 0.03, 0, 0.9, 0, 0x39456f, { seg: 16 });
  m.cyl(0.15, 0.155, 0.2, 0, 0.92, 0, 0x39456f, { seg: 14 });
  m.cyl(0.158, 0.158, 0.045, 0, 0.93, 0, C.gold, { seg: 14, dry: true });
}

/** 집이 생기기 전 콩이의 잠자리: 마른 잎을 깐 자리와 보따리, 그루터기 하나 */
function drawCamp(m: Mesher) {
  const straw = [0xe2c078, 0xd2a95c, 0xebcf8f, 0xc99a52];
  m.ball(0.44, 0.05, 0.36, 0, 0, 0, 0xc9a05c, { seg: 16, rings: 5, bump: 0.1, flat: true, dry: true });
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 46);
    const [x, z] = [Math.sin(a) * r * 0.46, Math.cos(a) * r * 0.38];
    const y = 0.05 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.014;
    const b = a * 1.9;
    m.rod([[x - Math.sin(b) * 0.09, y, z - Math.cos(b) * 0.09], [x + Math.sin(b) * 0.09, y + 0.014, z + Math.cos(b) * 0.09]], 0.009, straw[i % 4], { seg: 3, dry: true });
  }
  // 베개로 쓰는 잎 뭉치
  m.ball(0.15, 0.07, 0.1, -0.06, 0.06, -0.3, 0x8fbf62, { seg: 10, rings: 6, bump: 0.12, flat: true, dry: true });
  // 막대에 묶은 보따리
  m.put(0.62, 0, -0.16, () => {
    m.ball(0.15, 0.135, 0.15, 0, 0.12, 0, 0xe0574b, { seg: 12, rings: 8, bump: 0.05 });
    for (const [x, y, z] of [[0.08, 0.17, 0.1], [-0.05, 0.12, 0.14], [-0.12, 0.17, 0.03], [0.13, 0.1, 0.02], [0.02, 0.22, 0.09]] as const) m.ball(0.018, 0.018, 0.01, x, y, z, C.white, { seg: 6, rings: 4, dry: true });
    m.ball(0.045, 0.04, 0.045, 0, 0.265, 0, 0xc9463c, { seg: 8, rings: 5 });
    for (const k of [-1, 1]) m.cone(0.036, 0.1, k * 0.02, 0.27, 0, 0xe0574b, { seg: 6, rz: -k * 0.9, dry: true });
    m.rod([[-0.3, 0.02, -0.12], [0, 0.29, -0.01], [0.16, 0.44, 0.05]], 0.017, C.wood, { seg: 6 });
  }, 0.4);
  // 그루터기 탁자와 나무 잔
  m.put(-0.66, 0, 0.06, () => {
    m.cyl(0.2, 0.23, 0.15, 0, 0, 0, C.wood, { seg: 11, vary: 0.05, dry: true });
    m.cyl(0.188, 0.188, 0.012, 0, 0.148, 0, C.woodLight, { seg: 11, dry: true });
    for (const r of [0.05, 0.1, 0.15]) m.ring(r, 0.004, 0, 0.161, 0, 0xb98a55, { seg: 14, sides: 4, dry: true });
    m.cyl(0.046, 0.04, 0.085, 0.06, 0.16, 0.05, 0x8a5a34, { seg: 9, dry: true });
    m.cyl(0.038, 0.038, 0.004, 0.06, 0.238, 0.05, 0x7fd0ea, { seg: 9, dry: true });
    m.ring(0.03, 0.009, 0.112, 0.2, 0.05, 0x8a5a34, { rx: Math.PI / 2, seg: 8, sides: 4, dry: true });
  });
}

type Litter = "tuft" | "bloom" | "pebble" | "twig" | "caps" | "leaves" | "drift";

interface Scatter {
  x: number;
  z: number;
  s: number;
  turn: number;
  tone: number;
}

export class Scenery {
  readonly group = new Group();
  private readonly solid = townMaterial();
  private readonly many = townMaterial();
  private readonly tinted: MeshLambertMaterial = townMaterial();
  private readonly boat: Mesh;
  private readonly snowman: Mesh;
  private readonly trees = new Group();
  private readonly camp: Mesh;
  private readonly litter: { mesh: InstancedMesh; spots: Scatter[]; kind: Litter }[] = [];
  private season: Season = "summer";

  constructor(private readonly lib: Library) {
    const add = (name: string, draw: (m: Mesher) => void, shadow = true) => {
      const mesh = new Mesh(lib.piece(name, draw), this.solid);
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      this.group.add(mesh);
      return mesh;
    };
    const base = pierAt(shoreRadius(PIER) - 0.7);
    const pier = add("pier", drawPier);
    pier.position.set(base.x, 0, base.z);
    pier.rotation.y = PIER;
    this.boat = add("boat", drawBoat, false);
    add("beach", drawBeach);
    this.snowman = add("snowman", drawSnowman);
    const by = pierAt(shoreRadius(PIER) - 3.9);
    this.snowman.position.set(by.x - 1.25, groundHeight(by.x - 1.25, by.z + 1.5), by.z + 1.5);
    this.snowman.rotation.y = PIER - 0.4;

    this.camp = add("camp", drawCamp);

    // 먼바다의 섬 넷: 하나에는 등대, 나머지에는 야자수
    const palm = lib.piece("palm", drawPalm);
    [
      [2.35, 40, 0],
      [-2.55, 37, 1],
      [-0.72, 41, 2],
      [0.42, 45, 3],
    ].forEach(([a, r, look]) => {
      const islet = add(`islet/${look}`, (m) => drawIslet(m, look), false);
      islet.position.set(Math.sin(a) * r, SEA_Y + 0.36, Math.cos(a) * r);
      if (look === 0) {
        const light = add("lighthouse", drawLighthouse, false);
        light.position.copy(islet.position).add(pos.set(0, 0.18, 0));
        return;
      }
      for (let i = 0; i < (look === 2 ? 3 : 1 + (look % 2)); i++) {
        const tree = new Mesh(palm, this.solid);
        const b = i * 2.5 + look;
        tree.position.copy(islet.position).add(pos.set(Math.sin(b) * 0.8 * i, 0.12, Math.cos(b) * 0.8 * i));
        tree.rotation.y = b * 1.9;
        tree.scale.setScalar(1.1 - i * 0.18);
        this.group.add(tree);
      }
    });
    this.group.add(this.trees);

    // 풀밭에 흩어진 것들
    const rnd = seeded(77);
    const scatter = (n: number, lo: number, hi: number): Scatter[] => {
      const out: Scatter[] = [];
      for (let i = 0; out.length < n && i < n * 6; i++) {
        const a = rnd() * TAU;
        const r = Math.sqrt(rnd()) * (hi - lo) + lo;
        const x = Math.sin(a) * r;
        const z = Math.cos(a) * r;
        if (rimSpot(a, shoreRadius(a) - r) === null) continue;
        out.push({ x, z, s: 0.7 + rnd() * 0.7, turn: rnd() * TAU, tone: rnd() });
      }
      return out;
    };
    const blade = (m: Mesher) => {
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4;
        const r = i ? 0.05 : 0;
        const h = 0.2 - (i % 3) * 0.045;
        const c = Math.cos(a) * 0.02;
        const s = Math.sin(a) * 0.02;
        const lean = 0.05 + (i % 2) * 0.05;
        m.sheet([Math.sin(a) * r - c, 0, Math.cos(a) * r + s], [Math.sin(a) * r + c, 0, Math.cos(a) * r - s], [Math.sin(a) * (r + lean), h, Math.cos(a) * (r + lean)], [Math.sin(a) * (r + lean), h, Math.cos(a) * (r + lean)], 0xffffff, { sway: 0.05, swayFrom: 0, dry: true });
      }
    };
    const bloom = (m: Mesher) => {
      m.rod([[0, 0, 0], [0.01, 0.13, 0]], 0.008, 0x9fd07a, { seg: 3, sway: 0.03, dry: true });
      petals(m, 0.01, 0.13, 0, 0.055, 0xffffff, { sway: 0.03 });
    };
    const pebble = (m: Mesher) => m.ball(0.07, 0.04, 0.055, 0, 0.012, 0, 0xffffff, { seg: 6, rings: 4, bump: 0.12, flat: true, dry: true });
    const twig = (m: Mesher) => {
      m.rod([[-0.17, 0.016, 0], [0, 0.032, 0.012], [0.18, 0.02, -0.03]], 0.015, 0x8a6547, { seg: 5, tip: 0.5, dry: true });
      m.rod([[0.02, 0.032, 0.01], [0.09, 0.05, 0.1]], 0.009, 0x9a7352, { seg: 4, tip: 0.5, dry: true });
      m.rod([[-0.07, 0.026, 0.006], [-0.11, 0.04, -0.07]], 0.008, 0x9a7352, { seg: 4, tip: 0.5, dry: true });
    };
    const caps = (m: Mesher) => {
      for (const [x, z, h, r] of [[0, 0, 0.1, 0.055], [0.075, 0.035, 0.07, 0.042], [-0.05, 0.06, 0.055, 0.034]] as const) {
        m.cyl(r * 0.36, r * 0.48, h, x, 0, z, 0xf4ead8, { seg: 6, dry: true });
        m.lathe([[r, h - 0.006], [r * 0.92, h + r * 0.3], [r * 0.5, h + r * 0.72], [0, h + r * 0.82]], x, 0, z, 0xc98a52, { seg: 9, dry: true });
      }
    };
    const leaves = (m: Mesher) => {
      const tones = [0xe0913a, 0xd0602f, 0xe7bb45, 0xb9542c];
      m.ball(0.24, 0.05, 0.2, 0, 0, 0, 0xb8743a, { seg: 9, rings: 4, bump: 0.2, flat: true, dry: true });
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4;
        const r = 0.05 + (i / 15) * 0.27;
        const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
        const y = 0.058 * (1 - r / 0.36) + 0.012;
        const [c, d] = [Math.cos(a * 1.7) * 0.05, Math.sin(a * 1.7) * 0.05];
        m.sheet([x - c, y, z - d], [x + d * 0.6, y + 0.012, z - c * 0.6], [x + c, y + 0.016, z + d], [x - d * 0.6, y, z + c * 0.6], tones[i % 4], { dry: true });
      }
    };
    const drift = (m: Mesher) => {
      m.ball(0.52, 0.12, 0.36, 0, -0.012, 0, 0xf1f6ff, { seg: 14, rings: 7, bump: 0.05 });
      m.ball(0.3, 0.1, 0.26, 0.36, -0.016, 0.1, 0xf1f6ff, { seg: 11, rings: 6, bump: 0.05 });
    };
    for (const [kind, geometry, spots, tint] of [
      ["tuft", lib.piece("s-tuft", blade), scatter(430, 0, 19), true],
      ["bloom", lib.piece("s-bloom", bloom), scatter(150, 2, 18.5), true],
      ["pebble", lib.piece("s-pebble", pebble), scatter(110, 1, 19.5), true],
      ["twig", lib.piece("s-twig", twig), scatter(46, 1.5, 18), false],
      ["caps", lib.piece("s-caps", caps), scatter(34, 3.5, 18), false],
      ["leaves", lib.piece("s-leaves", leaves), scatter(40, 1.5, 18), false],
      ["drift", lib.piece("s-drift", drift), scatter(48, 1.8, 19), false],
    ] as const) {
      const mesh = this.instances(geometry, spots.length, tint ? this.tinted : this.many);
      mesh.receiveShadow = true;
      this.litter.push({ mesh, spots, kind });
    }
  }

  private instances(g: BufferGeometry, n: number, mat: MeshLambertMaterial): InstancedMesh {
    const mesh = new InstancedMesh(g, mat, n);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.group.add(mesh);
    return mesh;
  }

  /** 계절이 바뀌거나 놓은 것이 바뀌었다. rest는 집이 없는 콩이가 쉬는 자리 */
  set(season: Season, placed: readonly TileRect[], rest: { x: number; z: number; face?: number } | null) {
    const bed = rest && { x: rest.x - 0.95, z: rest.z - 0.55, w: 1.9, d: 1.1 };
    this.camp.visible = !!bed && !placed.some((r) => rectsMeet(r, { x: bed.x + 0.35, z: bed.z + 0.15, w: 1.2, d: 0.8 }));
    if (rest) {
      this.camp.position.set(rest.x, groundHeight(rest.x, rest.z), rest.z);
      this.camp.rotation.y = rest.face ?? 0;
    }
    const solid = bed && this.camp.visible ? [...placed, bed] : placed;
    const turned = season !== this.season || this.trees.children.length === 0;
    this.season = season;
    this.snowman.visible = season === "winter";
    if (turned) this.plant(season);
    const tone = new Color();
    const greens = { spring: [0x86c654, 0xa9d873], summer: [0x5da63f, 0x7cc552], autumn: [0xb89a45, 0xd0a94e], winter: [0x9ea582, 0xb9b894] }[season];
    const petals = { spring: [0xffb3cb, 0xffffff, 0xffe07a], summer: [0xffffff, 0xffd45e, 0xb9a5f0], autumn: [0xe8963c, 0xd9643a, 0xe9c04b], winter: [0xffffff, 0xffffff, 0xffffff] }[season];
    const when: Partial<Record<Litter, Season[]>> = { bloom: ["spring", "summer", "autumn"], caps: ["summer", "autumn"], leaves: ["autumn"], drift: ["winter"] };
    for (const { mesh, spots, kind } of this.litter) {
      mesh.visible = when[kind]?.includes(season) ?? true;
      if (!mesh.visible) continue;
      const half = kind === "drift" ? 0.55 : kind === "leaves" ? 0.3 : 0.12;
      const plain = mesh.material !== this.tinted;
      spots.forEach((p, i) => {
        const box = { x: p.x - half, z: p.z - half, w: half * 2, d: half * 2 };
        const few = season === "winter" && kind === "tuft" && p.tone < 0.55;
        if (few || solid.some((r) => rectsMeet(r, box))) mesh.setMatrixAt(i, NONE);
        else mesh.setMatrixAt(i, mat4.compose(pos.set(p.x, groundHeight(p.x, p.z), p.z), quat.setFromAxisAngle(UP, p.turn), size.setScalar(p.s * (kind === "tuft" ? 1.05 : 1))));
        if (plain) return;
        if (kind === "tuft") tone.set(greens[0]).lerp(new Color(greens[1]), p.tone);
        else if (kind === "bloom") tone.set(petals[Math.floor(p.tone * petals.length) % petals.length]);
        else tone.set(0xb6afa4).lerp(new Color(0xd6d0c5), p.tone);
        mesh.setColorAt(i, tone);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  /** 언덕과 숲 바깥 둘레의 나무 */
  private plant(season: Season) {
    for (const o of [...this.trees.children]) {
      o.removeFromParent();
      (o as InstancedMesh).dispose();
    }
    const spots: { x: number; y: number; z: number; pine: boolean; s: number }[] = [...HILL_TREES];
    const rnd = seeded(19);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU + (rnd() - 0.5) * 0.08;
      if (Math.abs(Math.atan2(Math.sin(a - PIER), Math.cos(a - PIER))) < 0.24) continue;
      const p = rimSpot(a, 4.35 + rnd() * 0.75);
      if (p && Math.hypot(p.x, p.z) > 18.9) spots.push({ ...p, pine: rnd() < 0.45, s: 0.62 + rnd() * 0.32 });
    }
    for (const pine of [true, false]) {
      for (let look = 0; look < 3; look++) {
        const list = spots.filter((s, i) => s.pine === pine && i % 3 === look);
        if (list.length === 0) continue;
        const shape = this.lib.shape(pine ? "tree-pine" : "tree-round", look, "ready", season);
        const mesh = new InstancedMesh(shape.body, this.many, list.length);
        list.forEach((s, i) => mesh.setMatrixAt(i, mat4.compose(pos.set(s.x, s.y - 0.03, s.z), quat.setFromAxisAngle(UP, i * 2.3), size.setScalar(s.s))));
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.trees.add(mesh);
      }
    }
  }

  tick(t: number) {
    // 배는 선착장 곁에서 흔들린다
    const at = pierAt(shoreRadius(PIER) + 1.35);
    this.boat.position.set(at.x - Math.cos(PIER) * 1.25, SEA_Y - 0.04 + Math.sin(t * 1.1) * 0.035, at.z + Math.sin(PIER) * 1.25);
    this.boat.rotation.set(Math.sin(t * 0.9) * 0.035, PIER + 0.12 + Math.sin(t * 0.4) * 0.03, Math.sin(t * 1.3) * 0.05);
  }

  dispose() {
    for (const m of [this.solid, this.many, this.tinted]) m.dispose();
    this.group.traverse((o) => {
      if (o instanceof InstancedMesh) o.dispose();
    });
  }
}
