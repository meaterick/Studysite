import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from "three";

// 마을의 모든 모형은 그림 파일 없이 코드로 만든다. 상자·기둥·공 같은 도형을 쌓아 꼭짓점에 색을 칠하고, 모형 하나를 도형 덩어리
// 하나로 합친다(재질 하나, 그리기 한 번). 꼭짓점마다 색 말고도 세 값(fx)을 함께 적어 재질이 쓴다:
//   흔들림(바람에 흔들리는 폭) · 불빛(밤에 켜지는 세기, 음수면 제 색으로 빛난다) · 눈(겨울에 눈이 쌓이는 정도)
// 좌표는 1 = 땅 한 칸이고, y = 0이 땅이다. 도형의 y는 밑면 높이다(공만 가운데).

export interface Look {
  /** 회전(라디안). x → z → y 차례로 돈다 */
  rx?: number;
  ry?: number;
  rz?: number;
  /** 바람에 흔들리는 폭. 밑동은 그대로 두고 위로 갈수록 흔들리게 하려면 swayFrom을 함께 준다 */
  sway?: number;
  /** 이 높이(모형 좌표 y)부터 위로 갈수록 흔들린다 */
  swayFrom?: number;
  /** 밤에 켜지는 불빛: 0~1은 따뜻한 등불색, 음수(-1~0)는 제 색으로 빛난다 */
  glow?: number;
  /** 눈이 쌓이지 않는다(지붕 아래·불·유리) */
  dry?: boolean;
  /** 색을 조금씩 다르게(0.05면 ±5%) */
  vary?: number;
  /** 면마다 각지게. 비우면 둥근 도형은 매끈하게 그린다 */
  flat?: boolean;
  /** 밑에서 위로 색이 바뀐다: 밑의 색 */
  from?: number;
}

const TAU = Math.PI * 2;

/** 0xrrggbb를 0~1 세 값으로(sRGB 그대로 저장하고 재질이 선형으로 바꾼다) */
function rgb(c: number): [number, number, number] {
  return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
}

/** 두 색을 섞는다(k = 0이면 a) */
export function mix(a: number, b: number, k: number): number {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const v = (x: number, y: number) => Math.round((x + (y - x) * k) * 255);
  return (v(r1, r2) << 16) | (v(g1, g2) << 8) | v(b1, b2);
}

/** 밝게(k > 0)·어둡게(k < 0) */
export const shade = (c: number, k: number) => (k >= 0 ? mix(c, 0xffffff, k) : mix(c, 0x000000, -k));

/** 씨앗이 같으면 늘 같은 차례로 나오는 0~1 난수 */
export function seeded(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const v = new Vector3();
const n = new Vector3();
const local = new Matrix4();
const rotY = new Matrix4();
const rotX = new Matrix4();
const rotZ = new Matrix4();

export class Mesher {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly fx: number[] = [];
  private at0 = new Matrix4();
  private readonly stack: Matrix4[] = [];
  readonly rnd: () => number;

  constructor(seed = 1) {
    this.rnd = seeded(seed);
  }

  /** lo~hi 사이의 난수 */
  range(lo: number, hi: number): number {
    return lo + (hi - lo) * this.rnd();
  }

  /** 자리를 옮기고 돌린 채로 fn 안의 도형을 그린다 */
  put(x: number, y: number, z: number, fn: () => void, ry = 0, scale = 1, rx = 0, rz = 0): this {
    this.stack.push(this.at0);
    this.at0 = this.at0.clone().multiply(this.place(x, y, z, { ry, rx, rz }));
    if (scale !== 1) this.at0.multiply(new Matrix4().makeScale(scale, scale, scale));
    fn();
    this.at0 = this.stack.pop()!;
    return this;
  }

  private place(x: number, y: number, z: number, o: Pick<Look, "rx" | "ry" | "rz">): Matrix4 {
    local.makeTranslation(x, y, z);
    if (o.ry) local.multiply(rotY.makeRotationY(o.ry));
    if (o.rz) local.multiply(rotZ.makeRotationZ(o.rz));
    if (o.rx) local.multiply(rotX.makeRotationX(o.rx));
    return local;
  }

  /** 삼각형 목록(꼭짓점 9개씩)을 넣는다. normals를 비우면 면마다 각지게 */
  private push(tris: number[], normals: number[] | null, x: number, y: number, z: number, color: number, o: Look): this {
    const m = this.at0.clone().multiply(this.place(x, y, z, o));
    const e = o.vary ? 1 + (this.rnd() - 0.5) * 2 * o.vary : 1;
    const [r, g, b] = rgb(color);
    const low = o.from === undefined ? null : rgb(o.from);
    let lo = Infinity;
    let hi = -Infinity;
    if (low) {
      for (let i = 1; i < tris.length; i += 3) {
        lo = Math.min(lo, tris[i]);
        hi = Math.max(hi, tris[i]);
      }
    }
    for (let i = 0; i < tris.length; i += 9) {
      let fx = 0;
      let fy = 0;
      let fz = 0;
      if (!normals) {
        const ax = tris[i + 3] - tris[i];
        const ay = tris[i + 4] - tris[i + 1];
        const az = tris[i + 5] - tris[i + 2];
        const bx = tris[i + 6] - tris[i];
        const by = tris[i + 7] - tris[i + 1];
        const bz = tris[i + 8] - tris[i + 2];
        fx = ay * bz - az * by;
        fy = az * bx - ax * bz;
        fz = ax * by - ay * bx;
        if (fx * fx + fy * fy + fz * fz < 1e-14) continue;
      }
      for (let k = i; k < i + 9; k += 3) {
        v.set(tris[k], tris[k + 1], tris[k + 2]).applyMatrix4(m);
        if (normals) n.set(normals[k], normals[k + 1], normals[k + 2]);
        else n.set(fx, fy, fz);
        n.transformDirection(m);
        this.pos.push(v.x, v.y, v.z);
        this.nor.push(n.x, n.y, n.z);
        if (low) {
          const t = hi > lo ? (tris[k + 1] - lo) / (hi - lo) : 1;
          this.col.push((low[0] + (r - low[0]) * t) * e, (low[1] + (g - low[1]) * t) * e, (low[2] + (b - low[2]) * t) * e);
        } else this.col.push(r * e, g * e, b * e);
        const sway = o.sway ? (o.swayFrom === undefined ? o.sway : o.sway * Math.max(0, v.y - o.swayFrom)) : 0;
        this.fx.push(sway, o.glow ?? 0, o.dry || (o.glow ?? 0) !== 0 ? 0 : 1);
      }
    }
    return this;
  }

  /** 상자(밑면 가운데가 x, y, z) */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, o: Look = {}): this {
    const a = w / 2;
    const c = d / 2;
    const t: number[] = [];
    quad(t, [-a, 0, c], [a, 0, c], [a, h, c], [-a, h, c]);
    quad(t, [a, 0, -c], [-a, 0, -c], [-a, h, -c], [a, h, -c]);
    quad(t, [a, 0, c], [a, 0, -c], [a, h, -c], [a, h, c]);
    quad(t, [-a, 0, -c], [-a, 0, c], [-a, h, c], [-a, h, -c]);
    quad(t, [-a, h, c], [a, h, c], [a, h, -c], [-a, h, -c]);
    quad(t, [-a, 0, -c], [a, 0, -c], [a, 0, c], [-a, 0, c]);
    return this.push(t, null, x, y, z, color, o);
  }

  /** 모서리를 깎은 상자. 큰 덩어리에 쓰면 모서리가 빛을 받아 장난감처럼 보인다 */
  block(w: number, h: number, d: number, x: number, y: number, z: number, color: number, o: Look & { b?: number } = {}): this {
    const b = Math.min(o.b ?? 0.05, w / 2.01, h / 2.01, d / 2.01);
    const a = w / 2;
    const c = d / 2;
    const t: number[] = [];
    const X = a - b;
    const Z = c - b;
    const lo = b;
    const hi = h - b;
    quad(t, [-X, lo, c], [X, lo, c], [X, hi, c], [-X, hi, c]);
    quad(t, [X, lo, -c], [-X, lo, -c], [-X, hi, -c], [X, hi, -c]);
    quad(t, [a, lo, Z], [a, lo, -Z], [a, hi, -Z], [a, hi, Z]);
    quad(t, [-a, lo, -Z], [-a, lo, Z], [-a, hi, Z], [-a, hi, -Z]);
    quad(t, [-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z]);
    quad(t, [-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z]);
    // 세로 모서리
    quad(t, [X, lo, c], [a, lo, Z], [a, hi, Z], [X, hi, c]);
    quad(t, [a, lo, -Z], [X, lo, -c], [X, hi, -c], [a, hi, -Z]);
    quad(t, [-X, lo, -c], [-a, lo, -Z], [-a, hi, -Z], [-X, hi, -c]);
    quad(t, [-a, lo, Z], [-X, lo, c], [-X, hi, c], [-a, hi, Z]);
    // 윗모서리와 밑모서리
    quad(t, [-X, hi, c], [X, hi, c], [X, h, Z], [-X, h, Z]);
    quad(t, [X, hi, -c], [-X, hi, -c], [-X, h, -Z], [X, h, -Z]);
    quad(t, [a, hi, Z], [a, hi, -Z], [X, h, -Z], [X, h, Z]);
    quad(t, [-a, hi, -Z], [-a, hi, Z], [-X, h, Z], [-X, h, -Z]);
    quad(t, [-X, 0, Z], [X, 0, Z], [X, lo, c], [-X, lo, c]);
    quad(t, [X, 0, -Z], [-X, 0, -Z], [-X, lo, -c], [X, lo, -c]);
    quad(t, [X, 0, Z], [X, 0, -Z], [a, lo, -Z], [a, lo, Z]);
    quad(t, [-X, 0, -Z], [-X, 0, Z], [-a, lo, Z], [-a, lo, -Z]);
    // 여덟 귀퉁이
    t.push(X, h, Z, X, hi, c, a, hi, Z, -X, h, Z, -a, hi, Z, -X, hi, c, X, h, -Z, a, hi, -Z, X, hi, -c, -X, h, -Z, -X, hi, -c, -a, hi, -Z);
    t.push(X, 0, Z, a, lo, Z, X, lo, c, -X, 0, Z, -X, lo, c, -a, lo, Z, X, 0, -Z, X, lo, -c, a, lo, -Z, -X, 0, -Z, -a, lo, -Z, -X, lo, -c);
    return this.push(t, null, x, y, z, color, o);
  }

  /** 둥근 기둥(아래 반지름 r1, 위 반지름 r2). r2 = 0이면 원뿔 */
  cyl(r1: number, r2: number, h: number, x: number, y: number, z: number, color: number, o: Look & { seg?: number; open?: boolean; turn?: number } = {}): this {
    const seg = o.seg ?? 10;
    const t: number[] = [];
    const ns: number[] = [];
    const slope = Math.hypot(h, r1 - r2) || 1;
    const ny = (r1 - r2) / slope;
    const k = h / slope;
    const turn = o.turn ?? 0;
    for (let i = 0; i < seg; i++) {
      const a = turn + (i / seg) * TAU;
      const b = turn + ((i + 1) / seg) * TAU;
      const [sa, ca, sb, cb] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];
      t.push(sa * r1, 0, ca * r1, sb * r1, 0, cb * r1, sb * r2, h, cb * r2);
      ns.push(sa * k, ny, ca * k, sb * k, ny, cb * k, sb * k, ny, cb * k);
      if (r2 > 0) {
        t.push(sa * r1, 0, ca * r1, sb * r2, h, cb * r2, sa * r2, h, ca * r2);
        ns.push(sa * k, ny, ca * k, sb * k, ny, cb * k, sa * k, ny, ca * k);
      }
      if (!o.open) {
        if (r2 > 0) {
          t.push(0, h, 0, sa * r2, h, ca * r2, sb * r2, h, cb * r2);
          ns.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        }
        t.push(0, 0, 0, sb * r1, 0, cb * r1, sa * r1, 0, ca * r1);
        ns.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
      }
    }
    return this.push(t, o.flat ? null : ns, x, y, z, color, o);
  }

  cone(r: number, h: number, x: number, y: number, z: number, color: number, o: Look & { seg?: number; turn?: number } = {}): this {
    return this.cyl(r, 0, h, x, y, z, color, o);
  }

  /** 공(가운데가 x, y, z). 반지름을 축마다 다르게 줄 수 있고, bump를 주면 울퉁불퉁해진다 */
  ball(rx: number, ry: number, rz: number, x: number, y: number, z: number, color: number, o: Look & { seg?: number; rings?: number; bump?: number; half?: boolean } = {}): this {
    const seg = o.seg ?? 10;
    const rings = o.rings ?? Math.max(4, Math.round(seg * 0.6));
    const last = o.half ? Math.ceil(rings / 2) : rings;
    const bump = o.bump ?? 0;
    const pts: number[][][] = [];
    const nrm: number[][][] = [];
    for (let j = 0; j <= last; j++) {
      const p: number[][] = [];
      const q: number[][] = [];
      const phi = (j / rings) * Math.PI;
      const poleBump = 1 + (this.rnd() - 0.5) * bump;
      for (let i = 0; i < seg; i++) {
        const a = ((i + (j % 2) * 0.5) / seg) * TAU;
        const k = j === 0 || j === rings ? poleBump : bump ? 1 + (this.rnd() - 0.5) * 2 * bump : 1;
        const s = Math.sin(phi);
        const nx = Math.sin(a) * s;
        const ny = Math.cos(phi);
        const nz = Math.cos(a) * s;
        p.push([nx * rx * k, ny * ry * k, nz * rz * k]);
        const l = Math.hypot(nx / rx, ny / ry, nz / rz) || 1;
        q.push([nx / rx / l, ny / ry / l, nz / rz / l]);
      }
      pts.push(p);
      nrm.push(q);
    }
    const t: number[] = [];
    const ns: number[] = [];
    for (let j = 0; j < last; j++) {
      for (let i = 0; i < seg; i++) {
        const i2 = (i + 1) % seg;
        const [a, b, c, d] = [pts[j][i], pts[j][i2], pts[j + 1][i], pts[j + 1][i2]];
        const [na, nb, nc, nd] = [nrm[j][i], nrm[j][i2], nrm[j + 1][i], nrm[j + 1][i2]];
        // 층마다 반 칸씩 어긋나게 놓은 삼각형(둥근 돌·나뭇잎이 고르게 각진다)
        if (j % 2 === 0) {
          t.push(...a, ...c, ...b, ...b, ...c, ...d);
          ns.push(...na, ...nc, ...nb, ...nb, ...nc, ...nd);
        } else {
          t.push(...a, ...c, ...d, ...a, ...d, ...b);
          ns.push(...na, ...nc, ...nd, ...na, ...nd, ...nb);
        }
      }
    }
    return this.push(t, o.flat ? null : ns, x, y, z, color, o);
  }

  /** 세모 지붕 모양 기둥(용마루가 x 방향). 앞뒤로 d, 양옆으로 w */
  prism(w: number, h: number, d: number, x: number, y: number, z: number, color: number, o: Look = {}): this {
    const a = w / 2;
    const c = d / 2;
    const t: number[] = [];
    quad(t, [-a, 0, c], [a, 0, c], [a, h, 0], [-a, h, 0]);
    quad(t, [a, 0, -c], [-a, 0, -c], [-a, h, 0], [a, h, 0]);
    t.push(a, 0, c, a, 0, -c, a, h, 0, -a, 0, -c, -a, 0, c, -a, h, 0);
    quad(t, [-a, 0, -c], [a, 0, -c], [a, 0, c], [-a, 0, c]);
    return this.push(t, null, x, y, z, color, o);
  }

  /** 옆모습(반지름, 높이)을 한 바퀴 돌린 모양: 항아리·종·돔 */
  lathe(profile: readonly (readonly [number, number])[], x: number, y: number, z: number, color: number, o: Look & { seg?: number } = {}): this {
    const seg = o.seg ?? 12;
    const t: number[] = [];
    const ns: number[] = [];
    const nr: [number, number][] = profile.map((_, i) => {
      const [r0, y0] = profile[Math.max(0, i - 1)];
      const [r1, y1] = profile[Math.min(profile.length - 1, i + 1)];
      const l = Math.hypot(r1 - r0, y1 - y0) || 1;
      return [(y1 - y0) / l, -(r1 - r0) / l];
    });
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU;
      const b = ((i + 1) / seg) * TAU;
      const [sa, ca, sb, cb] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];
      for (let j = 0; j + 1 < profile.length; j++) {
        const [r0, y0] = profile[j];
        const [r1, y1] = profile[j + 1];
        const [n0, m0] = nr[j];
        const [n1, m1] = nr[j + 1];
        if (r0 > 0) {
          t.push(sa * r0, y0, ca * r0, sb * r0, y0, cb * r0, sb * r1, y1, cb * r1);
          ns.push(sa * n0, m0, ca * n0, sb * n0, m0, cb * n0, sb * n1, m1, cb * n1);
        }
        if (r1 > 0) {
          t.push(sa * r0, y0, ca * r0, sb * r1, y1, cb * r1, sa * r1, y1, ca * r1);
          ns.push(sa * n0, m0, ca * n0, sb * n1, m1, cb * n1, sa * n1, m1, ca * n1);
        }
      }
    }
    return this.push(t, o.flat ? null : ns, x, y, z, color, o);
  }

  /** 고리(튜브 반지름 tube). 눕힌 고리이며 세우려면 rx를 준다 */
  ring(r: number, tube: number, x: number, y: number, z: number, color: number, o: Look & { seg?: number; sides?: number; arc?: number } = {}): this {
    const seg = o.seg ?? 16;
    const sides = o.sides ?? 5;
    const arc = o.arc ?? TAU;
    const t: number[] = [];
    const ns: number[] = [];
    const point = (a: number, b: number): [number[], number[]] => {
      const nx = Math.cos(b) * Math.sin(a);
      const nz = Math.cos(b) * Math.cos(a);
      const ny = Math.sin(b);
      return [[Math.sin(a) * r + nx * tube, ny * tube, Math.cos(a) * r + nz * tube], [nx, ny, nz]];
    };
    for (let i = 0; i < seg; i++) {
      for (let j = 0; j < sides; j++) {
        const [a0, a1] = [(i / seg) * arc, ((i + 1) / seg) * arc];
        const [b0, b1] = [(j / sides) * TAU, ((j + 1) / sides) * TAU];
        const [p00, n00] = point(a0, b0);
        const [p10, n10] = point(a1, b0);
        const [p11, n11] = point(a1, b1);
        const [p01, n01] = point(a0, b1);
        t.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
        ns.push(...n00, ...n10, ...n11, ...n00, ...n11, ...n01);
      }
    }
    return this.push(t, o.flat ? null : ns, x, y, z, color, o);
  }

  /** 점들을 잇는 막대(밧줄·가지·난간). 두 점마다 기둥 하나 */
  rod(points: readonly (readonly [number, number, number])[], r: number, color: number, o: Look & { seg?: number; tip?: number } = {}): this {
    for (let i = 0; i + 1 < points.length; i++) {
      const [x0, y0, z0] = points[i];
      const [x1, y1, z1] = points[i + 1];
      const [dx, dy, dz] = [x1 - x0, y1 - y0, z1 - z0];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-6) continue;
      const flat = Math.hypot(dx, dz);
      const k0 = o.tip === undefined ? 1 : 1 + (o.tip - 1) * (i / (points.length - 1));
      const k1 = o.tip === undefined ? 1 : 1 + (o.tip - 1) * ((i + 1) / (points.length - 1));
      this.cyl(r * k0, r * k1, len, x0, y0, z0, color, { seg: 5, ...o, rx: Math.atan2(flat, dy), ry: Math.atan2(dx, dz), rz: 0 });
    }
    return this;
  }

  /** 평평한 다각형을 두께만큼 세운다. 점은 (x, y)이고 앞(z+)을 본다 */
  plate(points: readonly (readonly [number, number])[], depth: number, x: number, y: number, z: number, color: number, o: Look = {}): this {
    const t: number[] = [];
    const c = depth / 2;
    const [cx, cy] = [points.reduce((s, p) => s + p[0], 0) / points.length, points.reduce((s, p) => s + p[1], 0) / points.length];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      t.push(cx, cy, c, x0, y0, c, x1, y1, c, cx, cy, -c, x1, y1, -c, x0, y0, -c);
      quad(t, [x0, y0, -c], [x1, y1, -c], [x1, y1, c], [x0, y0, c]);
    }
    return this.push(t, null, x, y, z, color, o);
  }

  /** 네 점의 면(앞에서만 보인다. a→b→c→d가 시계 반대 방향) */
  face(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[], color: number, o: Look = {}): this {
    const t: number[] = [];
    quad(t, a, b, c, d);
    return this.push(t, null, 0, 0, 0, color, o);
  }

  /** 네 점의 면(양쪽에서 보인다): 천·깃발·잎 */
  sheet(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[], color: number, o: Look = {}): this {
    const t: number[] = [];
    quad(t, a, b, c, d);
    quad(t, b, a, d, c);
    return this.push(t, null, 0, 0, 0, color, o);
  }

  get triangles(): number {
    return this.pos.length / 9;
  }

  /** 지금까지 넣은 도형을 하나로 합친다. 땅에 가까운 곳은 조금 어둡게 칠해 바닥에 붙어 보이게 한다 */
  build(opts: { ground?: number } = {}): BufferGeometry {
    const count = this.pos.length / 3;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    const nor = new Int8Array(count * 4);
    const col = new Uint8Array(count * 4);
    const fx = new Float32Array(count * 3);
    const dark = opts.ground ?? 0.2;
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, this.nor[i * 3 + k])) * 127);
      const y = this.pos[i * 3 + 1];
      const lit = this.fx[i * 3 + 1] !== 0;
      const ao = lit ? 1 : 1 - dark * Math.exp(-Math.max(0, y) * 3.2);
      for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.round(Math.max(0, Math.min(1, this.col[i * 3 + k] * ao)) * 255);
      col[i * 4 + 3] = 255;
      for (let k = 0; k < 3; k++) fx[i * 3 + k] = this.fx[i * 3 + k];
    }
    g.setAttribute("normal", new BufferAttribute(nor, 4, true));
    g.setAttribute("aColor", new BufferAttribute(col, 4, true));
    g.setAttribute("aFx", new BufferAttribute(fx, 3));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

function quad(t: number[], a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): void {
  t.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
}
