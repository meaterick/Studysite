import { shade, type Look, type Mesher } from "./mesher";

// 건물에 되풀이해 쓰는 부품. 모두 "앞벽"(z+를 보는 면)에 붙이는 것으로 그리므로, 옆벽에는 m.put(…, ry)로 돌려 붙인다.

export const C = {
  wood: 0xb9804e,
  woodDark: 0x855333,
  woodDeep: 0x5f3b26,
  woodLight: 0xdcaa72,
  cream: 0xfbf0d9,
  plaster: 0xf5e2c3,
  stone: 0xb8b1a6,
  stoneDark: 0x8e877e,
  stoneLight: 0xd8d2c6,
  slate: 0x5b6e90,
  slateDark: 0x44546f,
  straw: 0xe4bf68,
  strawDark: 0xc79a47,
  brick: 0xc9694f,
  brickDark: 0xa9513c,
  pink: 0xf0918f,
  sky: 0x74b6e4,
  teal: 0x3fae9f,
  green: 0x74b252,
  leaf: 0x6bb04a,
  leafDark: 0x4a8c3b,
  red: 0xe0574b,
  yellow: 0xffd05a,
  gold: 0xf2bd45,
  navy: 0x3b4a77,
  purple: 0x7a62b8,
  white: 0xfffaf0,
  iron: 0x5c6470,
  ironDark: 0x3f4550,
  steel: 0xb9c4cf,
  glass: 0x9ccbdd,
  soil: 0x7d5639,
  bean: 0xf4cf6a,
} as const;

/** 밤이면 켜지는 창유리 */
const PANE: Look = { glow: 1 };
/** 지붕 아래·벽에 붙은 것(눈이 쌓이지 않는다) */
const DRY: Look = { dry: true };

/** 비스듬한 지붕 한 면에 기와(널)를 겹쳐 올린다. 처마 앞 가운데가 (0, y, z)이고 뒤로 올라간다 */
export function shingles(
  m: Mesher,
  o: { w: number; len: number; angle: number; y: number; z: number; color: number; rows?: number; cols?: number; topW?: number; vary?: number; thick?: number }
) {
  const rows = o.rows ?? Math.max(3, Math.round(o.len / 0.3));
  const cols = o.cols ?? Math.max(3, Math.round(o.w / 0.32));
  const step = o.len / rows;
  const t = o.thick ?? 0.07;
  const top = o.topW ?? o.w;
  const cos = Math.cos(o.angle);
  const sin = Math.sin(o.angle);
  const P = (px: number, sl: number, up: number): number[] => [px, o.y + sl * sin + up * cos, o.z - sl * cos + up * sin];
  // 널 밑의 지붕판(틈과 처마 밑이 비어 보이지 않게)
  m.face(P(-o.w / 2, 0, 0.045), P(o.w / 2, 0, 0.045), P(top / 2, o.len, 0.045), P(-top / 2, o.len, 0.045), shade(o.color, -0.24));
  m.face(P(o.w / 2, 0, 0), P(-o.w / 2, 0, 0), P(-top / 2, o.len, 0), P(top / 2, o.len, 0), shade(o.color, -0.42), DRY);
  for (let r = 0; r < rows; r++) {
    const k = r / rows;
    const w = o.w + (top - o.w) * (r / Math.max(1, rows - (top < o.w ? 0 : 1)));
    const n = top === o.w ? cols : Math.max(1, Math.round((cols * w) / o.w));
    const tw = w / n;
    const s = k * o.len;
    const lift = 0.035;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * tw;
      const jag = (m.rnd() - 0.5) * 0.045;
      const color = shade(o.color, (m.rnd() - 0.5) * 2 * (o.vary ?? 0.07) - (r % 2 ? 0.025 : 0));
      // 널 하나: 윗면, 앞(처마 쪽) 마구리, 양옆
      const a = s - 0.05 + jag;
      const b = s + step + 0.03;
      const hw = tw / 2 - 0.006;
      const up0 = t + lift;
      const up1 = t;
      m.face(P(x - hw, a, up0), P(x + hw, a, up0), P(x + hw, b, up1), P(x - hw, b, up1), color);
      m.face(P(x - hw, a, 0), P(x + hw, a, 0), P(x + hw, a, up0), P(x - hw, a, up0), shade(color, -0.12));
      if (i === n - 1) m.face(P(x + hw, a, 0), P(x + hw, b, 0), P(x + hw, b, up1), P(x + hw, a, up0), shade(color, -0.1));
      if (i === 0) m.face(P(x - hw, b, 0), P(x - hw, a, 0), P(x - hw, a, up0), P(x - hw, b, up1), shade(color, -0.1));
    }
  }
}

/** 맞배지붕(용마루가 x 방향). 처마는 over만큼 나온다 */
export function gable(m: Mesher, o: { w: number; d: number; y: number; h: number; over?: number; side?: number; color: number; wall: number; ridge?: number; rows?: number; cols?: number; trim?: number }) {
  const over = o.over ?? 0.22;
  const side = o.side ?? 0.2;
  const angle = Math.atan2(o.h, o.d / 2);
  const run = o.d / 2 + over;
  const len = run / Math.cos(angle);
  const y0 = o.y - over * Math.tan(angle);
  // 박공벽
  m.plate([[-o.d / 2, 0], [o.d / 2, 0], [0, o.h]], o.w, 0, o.y, 0, o.wall, { ry: Math.PI / 2, dry: true });
  for (const ry of [0, Math.PI]) {
    m.put(0, 0, 0, () => shingles(m, { w: o.w + side * 2, len, angle, y: y0, z: run, color: o.color, rows: o.rows, cols: o.cols }), ry);
  }
  // 용마루와 박공널
  m.block(o.w + side * 2 + 0.06, 0.13, 0.2, 0, o.y + o.h + 0.02, 0, o.ridge ?? shade(o.color, -0.16), { b: 0.04 });
  const trim = o.trim ?? C.cream;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      m.put(sx * (o.w / 2 + side + 0.012), y0 - 0.02, sz * run, () => m.box(0.05, len + 0.02, 0.13, 0, 0, 0, trim, { rx: sz * -(Math.PI / 2 - angle) }));
    }
  }
}

/** 네 면이 한 점으로 모이는 지붕 */
export function pyramid(m: Mesher, o: { w: number; y: number; h: number; over?: number; color: number; rows?: number; cols?: number; top?: number }) {
  const over = o.over ?? 0.2;
  const half = o.w / 2 + over;
  const flat = o.top ?? 0;
  const run = half - flat / 2;
  const h = o.h;
  const angle = Math.atan2(h, run);
  const len = Math.hypot(h, run);
  m.box(half * 2 - 0.06, 0.05, half * 2 - 0.06, 0, o.y - 0.04, 0, shade(o.color, -0.3), DRY);
  for (let i = 0; i < 4; i++) {
    m.put(0, 0, 0, () => shingles(m, { w: half * 2, topW: Math.max(0.02, flat), len, angle, y: o.y, z: half, color: o.color, rows: o.rows, cols: o.cols }), (i * Math.PI) / 2);
    // 귀마루
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const r0 = half * Math.SQRT2;
    const r1 = (flat / 2) * Math.SQRT2;
    m.rod([[Math.sin(a) * r0, o.y + 0.1, Math.cos(a) * r0], [Math.sin(a) * r1, o.y + h + 0.1, Math.cos(a) * r1]], 0.055, shade(o.color, -0.16), { seg: 5 });
  }
}

/** 우진각지붕: 네 면이 모두 기울고 용마루가 x 방향 */
export function hip(m: Mesher, o: { w: number; d: number; y: number; h: number; over?: number; color: number; rows?: number; cols?: number }) {
  const over = o.over ?? 0.2;
  const run = o.d / 2 + over;
  const len = Math.hypot(run, o.h);
  const angle = Math.atan2(o.h, run);
  const W = o.w + over * 2;
  const D = o.d + over * 2;
  m.box(W - 0.06, 0.05, D - 0.06, 0, o.y - 0.045, 0, shade(o.color, -0.34), DRY);
  for (const ry of [0, Math.PI]) m.put(0, 0, 0, () => shingles(m, { w: W, topW: W - 2 * run, len, angle, y: o.y, z: run, color: o.color, rows: o.rows, cols: o.cols }), ry);
  for (const ry of [Math.PI / 2, -Math.PI / 2]) m.put(0, 0, 0, () => shingles(m, { w: D, topW: 0.03, len, angle, y: o.y, z: o.w / 2 + over, color: o.color, rows: o.rows }), ry);
  const ridge = W / 2 - run;
  m.rod([[-ridge, o.y + o.h + 0.08, 0], [ridge, o.y + o.h + 0.08, 0]], 0.065, shade(o.color, -0.16), { seg: 6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.rod([[(sx * W) / 2, o.y + 0.08, (sz * D) / 2], [sx * ridge, o.y + o.h + 0.08, 0]], 0.055, shade(o.color, -0.16), { seg: 5 });
}

/** 줄무늬 차양. 뒤(벽) 위에서 앞으로 내려오고 끝이 물결 모양이다 */
export function awning(m: Mesher, w: number, d: number, y: number, z: number, a: number, b: number, o: { drop?: number; stripes?: number; hang?: number } = {}) {
  const n = o.stripes ?? Math.max(4, Math.round(w / 0.22));
  const drop = o.drop ?? d * 0.42;
  const hang = o.hang ?? 0.13;
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + (i * w) / n;
    const x1 = x0 + w / n;
    const c = i % 2 ? b : a;
    m.sheet([x0, y - drop, z + d], [x1, y - drop, z + d], [x1, y, z], [x0, y, z], c);
    const mid = (x0 + x1) / 2;
    const yy = y - drop;
    m.sheet([x0, yy - hang * 0.6, z + d + 0.01], [mid, yy - hang, z + d + 0.01], [mid, yy, z + d], [x0, yy, z + d], shade(c, -0.05), DRY);
    m.sheet([mid, yy - hang, z + d + 0.01], [x1, yy - hang * 0.6, z + d + 0.01], [x1, yy, z + d], [mid, yy, z + d], shade(c, -0.05), DRY);
  }
  for (const s of [-1, 1]) m.sheet([(s * w) / 2, y - drop, z + d], [(s * w) / 2, y - drop, z], [(s * w) / 2, y, z], [(s * w) / 2, y, z], shade(a, -0.12), DRY);
}

/** 앞뒤(z 방향)로 눕힌 통나무: 베인 면이 밝다 */
export function logZ(m: Mesher, x: number, y: number, z: number, len: number, r: number, o: { color?: number; seg?: number } = {}) {
  const c = shade(o.color ?? C.wood, m.range(-0.12, 0.06));
  const seg = o.seg ?? 8;
  m.cyl(r, r, len, x, y, z - len / 2, c, { rx: Math.PI / 2, seg });
  for (const s of [-1, 1]) {
    m.cyl(r * 0.84, r * 0.84, 0.012, x, y, z + (s * len) / 2 - 0.004, C.woodLight, { rx: Math.PI / 2, seg, dry: true, vary: 0.06 });
    m.cyl(r * 0.4, r * 0.4, 0.016, x, y, z + (s * len) / 2 - 0.004, C.wood, { rx: Math.PI / 2, seg, dry: true });
  }
}

/** 옆으로(x 방향) 눕힌 통나무 */
export function logX(m: Mesher, x: number, y: number, z: number, len: number, r: number, o: { color?: number; seg?: number } = {}) {
  m.put(x, y, z, () => logZ(m, 0, 0, 0, len, r, o), Math.PI / 2);
}

/** 톱니바퀴(앞을 본다) */
export function gear(m: Mesher, x: number, y: number, z: number, r: number, color: number, o: { teeth?: number; depth?: number } = {}) {
  const n = o.teeth ?? 9;
  const d = o.depth ?? 0.09;
  m.cyl(r * 0.8, r * 0.8, d, x, y, z - d / 2, color, { rx: Math.PI / 2, seg: 18, dry: true });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    m.box(r * 0.3, r * 0.34, d * 0.96, x + Math.sin(a) * r * 0.72, y + Math.cos(a) * r * 0.72, z, color, { rz: -a, dry: true });
  }
  m.cyl(r * 0.52, r * 0.52, d + 0.02, x, y, z - d / 2 - 0.01, shade(color, -0.18), { rx: Math.PI / 2, seg: 16, dry: true });
  m.cyl(r * 0.2, r * 0.2, d + 0.05, x, y, z - d / 2 - 0.025, shade(color, 0.25), { rx: Math.PI / 2, seg: 10, dry: true });
}

/** 난간(x 방향으로 len) */
export function railing(m: Mesher, x: number, y: number, z: number, len: number, o: { h?: number; color?: number; ry?: number; gap?: number } = {}) {
  const h = o.h ?? 0.26;
  const c = o.color ?? C.white;
  m.put(x, y, z, () => {
    const n = Math.max(2, Math.round(len / (o.gap ?? 0.13)));
    for (let i = 0; i <= n; i++) m.box(0.03, h, 0.03, -len / 2 + (i * len) / n, 0, 0, c, DRY);
    m.box(len + 0.04, 0.045, 0.05, 0, h, 0, c);
  }, o.ry ?? 0);
}

/** 여러 면의 벽에 같은 것을 붙인다: fn(벽 너비의 반, 벽까지의 거리) */
export function around(m: Mesher, w: number, d: number, fn: (len: number, half: number, side: number) => void) {
  ([[w, d / 2, 0], [d, w / 2, Math.PI / 2], [w, d / 2, Math.PI], [d, w / 2, -Math.PI / 2]] as const).forEach(([len, half, ry], i) => m.put(0, 0, 0, () => fn(len, half, i), ry));
}

/** 둥근 탑의 고깔 지붕: 층마다 살짝 겹친다 */
export function spire(m: Mesher, r: number, h: number, x: number, y: number, z: number, color: number, o: { rows?: number; seg?: number; ball?: number } = {}) {
  const rows = o.rows ?? 5;
  const seg = o.seg ?? 12;
  for (let i = 0; i < rows; i++) {
    const a = i / rows;
    const b = (i + 1) / rows;
    const ra = r * (1 - a);
    const rb = r * (1 - b);
    m.cyl(ra + 0.045, rb, (h / rows) * 1.02, x, y + h * a, z, shade(color, (i % 2 ? -0.05 : 0.03) + (m.rnd() - 0.5) * 0.04), { seg, flat: true });
  }
  m.ball(0.075, 0.1, 0.075, x, y + h + 0.05, z, o.ball ?? C.gold, { seg: 7, rings: 5, dry: true });
}

/** 볏짚 지붕: 끝이 들쭉날쭉한 짚단을 층층이 얹는다 */
export function thatch(m: Mesher, r: number, h: number, x: number, y: number, z: number, o: { squash?: number; layers?: number; color?: number } = {}) {
  const layers = o.layers ?? 4;
  const sq = o.squash ?? 1;
  const base = o.color ?? C.straw;
  for (let l = 0; l < layers; l++) {
    const k = l / layers;
    const r0 = r * (1 - k * 0.86) + 0.05;
    const r1 = r * (1 - (l + 1) / layers) * 0.98 + 0.03;
    const y0 = y + h * k * 0.98;
    const y1 = y + (h * (l + 1)) / layers + 0.04;
    const n = 18 - l * 2;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + l * 0.17;
      const a1 = ((i + 1) / n) * Math.PI * 2 + l * 0.17;
      const am = (a0 + a1) / 2;
      const drop = 0.05 + m.rnd() * 0.13;
      const c = shade(base, (m.rnd() - 0.5) * 0.2 - k * 0.02);
      const P = (a: number, rr: number, yy: number) => [x + Math.sin(a) * rr, yy, z + Math.cos(a) * rr * sq];
      m.face(P(a0, r0, y0), P(a1, r0, y0), P(a1, r1, y1), P(a0, r1, y1), c);
      m.face(P(a0, r0 - 0.02, y0 - drop), P(am, r0 + 0.02, y0 - drop * 1.3), P(a1, r0, y0), P(a0, r0, y0), shade(c, -0.12));
    }
  }
  m.ball(0.13, 0.12, 0.13, x, y + h + 0.05, z, C.strawDark, { seg: 7, rings: 4 });
  m.ring(0.12, 0.035, x, y + h - 0.02, z, C.woodDark, { seg: 9, sides: 4 });
}

/** 돌 받침: 크기가 조금씩 다른 돌을 벽 둘레에 두른다 */
export function stoneBase(m: Mesher, w: number, d: number, h: number, o: { color?: number; y?: number; out?: number } = {}) {
  const out = o.out ?? 0.05;
  const color = o.color ?? C.stone;
  const y = o.y ?? 0;
  m.box(w + out, h * 0.9, d + out, 0, y, 0, shade(color, -0.22), DRY);
  for (const [len, half, ry] of [
    [w, d / 2, 0],
    [w, d / 2, Math.PI],
    [d, w / 2, Math.PI / 2],
    [d, w / 2, -Math.PI / 2],
  ] as const) {
    m.put(0, y, 0, () => {
      let x = -len / 2 - out;
      while (x < len / 2 + out - 0.02) {
        const s = Math.min(m.range(0.22, 0.42), len / 2 + out - x);
        const hh = h * m.range(0.82, 1.08);
        m.block(Math.max(0.05, s - 0.02), hh, 0.1, x + s / 2, 0, half + out / 2, color, { b: 0.03, vary: 0.1 });
        x += s;
      }
    }, ry);
  }
}

/** 네 귀퉁이 기둥과 가로대가 드러난 벽 */
export function timberBox(m: Mesher, w: number, h: number, d: number, y: number, wall: number, beam: number, o: { mid?: boolean; brace?: boolean } = {}) {
  m.box(w, h, d, 0, y, 0, wall, { ...DRY, from: shade(wall, -0.1) });
  const t = 0.11;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(t, h, t, (sx * (w - t * 0.5)) / 2, y, (sz * (d - t * 0.5)) / 2, beam, { ...DRY, vary: 0.06 });
  for (const [len, half, ry] of [
    [w, d / 2, 0],
    [w, d / 2, Math.PI],
    [d, w / 2, Math.PI / 2],
    [d, w / 2, -Math.PI / 2],
  ] as const) {
    m.put(0, y, 0, () => {
      m.box(len, 0.09, 0.06, 0, h - 0.09, half + 0.01, beam, { ...DRY, vary: 0.06 });
      m.box(len, 0.08, 0.06, 0, 0, half + 0.01, beam, { ...DRY, vary: 0.06 });
      if (o.mid) m.box(len, 0.07, 0.05, 0, h * 0.5, half + 0.01, beam, { ...DRY, vary: 0.06 });
      if (o.brace) for (const s of [-1, 1]) m.box(0.07, h * 0.62, 0.05, s * (len / 2 - 0.2), h * 0.2, half + 0.012, beam, { ...DRY, rz: s * 0.5 });
    }, ry);
  }
}

/** 창문: 창틀, 십자 살, 창턱. shutter를 주면 덧문, box면 꽃 상자 */
export function pane(m: Mesher, x: number, y: number, z: number, w: number, h: number, o: { frame?: number; shutter?: number; box?: boolean; arch?: boolean; bars?: boolean } = {}) {
  const frame = o.frame ?? C.white;
  m.box(w, h, 0.03, x, y, z, C.glass, PANE);
  if (o.arch) m.cyl(w / 2, w / 2, 0.03, x, y + h, z - 0.015, C.glass, { ...PANE, rx: Math.PI / 2, seg: 12 });
  m.box(w + 0.1, 0.05, 0.08, x, y - 0.05, z + 0.01, frame, DRY);
  if (o.arch) m.ring(w / 2 + 0.02, 0.03, x, y + h, z + 0.012, frame, { ...DRY, rx: Math.PI / 2, rz: Math.PI / 2, seg: 9, sides: 4, arc: Math.PI });
  else m.box(w + 0.1, 0.05, 0.07, x, y + h, z + 0.01, frame, DRY);
  for (const s of [-1, 1]) m.box(0.05, h, 0.07, x + s * (w / 2 + 0.025), y, z + 0.01, frame, DRY);
  if (o.bars !== false) {
    m.box(0.03, h, 0.05, x, y, z + 0.01, frame, DRY);
    m.box(w, 0.03, 0.05, x, y + h * 0.52, z + 0.01, frame, DRY);
  }
  if (o.shutter !== undefined) {
    for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + 0.05 + w * 0.24);
      m.box(w * 0.46, h + 0.06, 0.04, sx, y - 0.03, z + 0.015, o.shutter, { ...DRY, vary: 0.05 });
      for (let i = 0; i < 3; i++) m.box(w * 0.36, 0.025, 0.02, sx, y + 0.05 + (i * (h - 0.06)) / 3, z + 0.042, shade(o.shutter, -0.16), DRY);
    }
  }
  if (o.box) {
    m.box(w + 0.16, 0.1, 0.14, x, y - 0.15, z + 0.08, C.woodDark, DRY);
    for (let i = 0; i < 6; i++) {
      const fx = x - w / 2 + ((i + 0.5) / 6) * w + m.range(-0.02, 0.02);
      m.ball(0.055, 0.05, 0.05, fx, y - 0.03, z + 0.08 + m.range(-0.03, 0.03), C.leaf, { seg: 5, rings: 3, flat: true, vary: 0.12 });
      m.ball(0.036, 0.036, 0.036, fx + m.range(-0.02, 0.02), y + 0.015 + m.rnd() * 0.02, z + 0.1, [0xff7d8e, 0xffd45e, 0xffffff, 0xf49ac1][Math.floor(m.rnd() * 4)], { seg: 5, rings: 3, dry: true });
    }
  }
}

/** 문: 널빤지, 문틀, 손잡이, 돌계단. arch면 위가 둥글다 */
export function door(m: Mesher, x: number, y: number, z: number, o: { w?: number; h?: number; color?: number; frame?: number; arch?: boolean; step?: boolean; light?: boolean } = {}) {
  const w = o.w ?? 0.52;
  const h = o.h ?? 0.9;
  const color = o.color ?? C.wood;
  const frame = o.frame ?? C.woodDark;
  const n = 4;
  for (let i = 0; i < n; i++) m.box(w / n - 0.008, h, 0.05, x - w / 2 + ((i + 0.5) * w) / n, y, z + 0.01, color, { ...DRY, vary: 0.08 });
  if (o.arch) {
    m.cyl(w / 2, w / 2, 0.05, x, y + h, z - 0.015, color, { ...DRY, rx: Math.PI / 2, seg: 14 });
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) / 7) * Math.PI;
      m.box(0.13, 0.1, 0.1, x + Math.sin(a) * (w / 2 + 0.05), y + h + Math.cos(a) * (w / 2 + 0.05) - 0.05 * Math.cos(a), z + 0.02, frame, { ...DRY, rz: -a, vary: 0.08 });
    }
  } else m.box(w + 0.18, 0.09, 0.1, x, y + h, z + 0.02, frame, DRY);
  for (const s of [-1, 1]) m.box(0.09, h, 0.1, x + s * (w / 2 + 0.045), y, z + 0.02, frame, DRY);
  m.box(w * 0.9, 0.045, 0.03, x, y + h * 0.22, z + 0.045, shade(color, -0.25), DRY);
  m.box(w * 0.9, 0.045, 0.03, x, y + h * 0.72, z + 0.045, shade(color, -0.25), DRY);
  m.ball(0.035, 0.035, 0.035, x + w * 0.3, y + h * 0.48, z + 0.07, C.gold, { seg: 6, rings: 4, dry: true });
  if (o.step !== false) {
    m.block(w + 0.36, 0.09, 0.3, x, 0, z + 0.2, C.stoneLight, { b: 0.03, vary: 0.05 });
    if (y > 0.1) m.block(w + 0.2, y, 0.16, x, 0, z + 0.1, C.stone, { b: 0.03 });
  }
  if (o.light) wallLamp(m, x + w / 2 + 0.24, y + h * 0.86, z);
}

/** 벽등 */
export function wallLamp(m: Mesher, x: number, y: number, z: number) {
  m.box(0.04, 0.04, 0.14, x, y + 0.13, z + 0.07, C.ironDark, DRY);
  m.box(0.1, 0.13, 0.1, x, y - 0.02, z + 0.14, 0xffe1a0, { glow: 1 });
  m.cone(0.09, 0.07, x, y + 0.11, z + 0.14, C.ironDark, { seg: 4, turn: Math.PI / 4, flat: true });
}

/** 굴뚝(벽돌) */
export function chimney(m: Mesher, x: number, y: number, z: number, h: number, o: { w?: number; color?: number } = {}) {
  const w = o.w ?? 0.3;
  const c = o.color ?? C.brick;
  const rows = Math.max(2, Math.round(h / 0.13));
  for (let i = 0; i < rows; i++) m.box(w + (i % 2 ? 0.012 : 0), h / rows - 0.012, w + (i % 2 ? 0 : 0.012), x, y + (i * h) / rows, z, c, { vary: 0.12, dry: true });
  m.block(w + 0.12, 0.09, w + 0.12, x, y + h, z, C.stoneLight, { b: 0.025 });
  m.cyl(w * 0.28, w * 0.24, 0.12, x, y + h + 0.08, z, C.brickDark, { seg: 7, dry: true });
}

/** 지붕 꼭대기의 새싹: 콩 마을의 표시 */
export function sprout(m: Mesher, x: number, y: number, z: number, s = 1) {
  m.rod([[x, y, z], [x + 0.02 * s, y + 0.16 * s, z]], 0.022 * s, C.leafDark, { seg: 5 });
  for (const k of [-1, 1]) {
    m.ball(0.12 * s, 0.035 * s, 0.07 * s, x + k * 0.11 * s, y + 0.2 * s, z, k < 0 ? C.leaf : shade(C.leaf, 0.12), { seg: 7, rings: 4, rz: k * 0.42 });
  }
}

/** 나무통 */
export function barrel(m: Mesher, x: number, z: number, s = 1, o: { y?: number; fill?: number } = {}) {
  const y = o.y ?? 0;
  m.lathe([[0.13 * s, 0], [0.165 * s, 0.12 * s], [0.17 * s, 0.2 * s], [0.13 * s, 0.38 * s]], x, y, z, C.wood, { seg: 10, vary: 0.06 });
  for (const h of [0.08, 0.29]) m.ring(0.155 * s, 0.014 * s, x, y + h * s, z, C.ironDark, { seg: 10, sides: 4 });
  m.cyl(0.125 * s, 0.125 * s, 0.02 * s, x, y + 0.355 * s, z, o.fill ?? C.woodDark, { seg: 10 });
}

/** 나무 상자 */
export function crate(m: Mesher, x: number, z: number, s = 1, o: { y?: number; ry?: number; fill?: number } = {}) {
  m.put(x, o.y ?? 0, z, () => {
    const w = 0.36 * s;
    m.box(w - 0.03, w * 0.86, w - 0.03, 0, 0, 0, C.woodDark, DRY);
    for (let i = 0; i < 4; i++) {
      m.put(0, 0, 0, () => {
        for (let k = 0; k < 3; k++) m.box(w, w * 0.25, 0.022, 0, 0.012 + k * w * 0.29, w / 2 - 0.008, C.woodLight, { vary: 0.08, dry: true });
        m.box(0.04, w * 0.88, 0.03, w / 2 - 0.02, 0, w / 2, C.wood, DRY);
      }, (i * Math.PI) / 2);
    }
    if (o.fill !== undefined) {
      for (let i = 0; i < 9; i++) m.ball(0.06 * s, 0.055 * s, 0.06 * s, ((i % 3) - 1) * 0.1 * s + m.range(-0.01, 0.01), w * 0.86 + 0.02, (Math.floor(i / 3) - 1) * 0.1 * s, o.fill, { seg: 6, rings: 4, vary: 0.1, dry: true });
    }
  }, o.ry ?? 0);
}

/** 화분에 심은 나무 */
export function potted(m: Mesher, x: number, z: number, s = 1, o: { y?: number; bloom?: number } = {}) {
  const y = o.y ?? 0;
  m.lathe([[0.09 * s, 0], [0.13 * s, 0.17 * s], [0.145 * s, 0.17 * s], [0.145 * s, 0.21 * s], [0.0, 0.2 * s]], x, y, z, 0xcb7650, { seg: 9, dry: true });
  m.ball(0.17 * s, 0.18 * s, 0.17 * s, x, y + 0.34 * s, z, C.leaf, { seg: 7, rings: 5, bump: 0.1, flat: true, vary: 0.05 });
  if (o.bloom !== undefined) for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + m.rnd();
    m.ball(0.035 * s, 0.035 * s, 0.035 * s, x + Math.sin(a) * 0.14 * s, y + (0.34 + m.range(-0.03, 0.12)) * s, z + Math.cos(a) * 0.14 * s, o.bloom, { seg: 5, rings: 3, dry: true });
  }
}

/** 벽에 걸거나 기둥에 매단 간판(그림은 fn이 그린다) */
export function hangSign(m: Mesher, x: number, y: number, z: number, o: { w?: number; h?: number; color?: number; icon?: (m: Mesher) => void } = {}) {
  const w = o.w ?? 0.42;
  const h = o.h ?? 0.32;
  m.box(0.05, 0.05, w + 0.16, x, y + h + 0.1, z + w / 2, C.ironDark, DRY);
  for (const k of [0.24, 0.76]) m.box(0.015, 0.1, 0.015, x, y + h, z + 0.06 + k * w, C.ironDark, DRY);
  m.block(0.06, h, w, x, y, z + 0.06 + w / 2, o.color ?? C.woodLight, { b: 0.02, dry: true });
  if (o.icon) for (const s of [-1, 1]) m.put(x + s * 0.035, y + h / 2, z + 0.06 + w / 2, () => o.icon!(m), (s * Math.PI) / 2);
}

/** 깃대와 깃발(깃발은 바람에 흔들린다) */
export function flag(m: Mesher, x: number, y: number, z: number, h: number, color: number, o: { size?: number; dir?: 1 | -1 } = {}) {
  const s = o.size ?? 0.42;
  const dir = o.dir ?? 1;
  m.cyl(0.028, 0.022, h, x, y, z, C.woodLight, { seg: 6 });
  m.ball(0.045, 0.045, 0.045, x, y + h + 0.02, z, C.gold, { seg: 6, rings: 4, dry: true });
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = (i + 1) / n;
    const yy = (k: number) => y + h - 0.05 - Math.sin(k * 3.1) * 0.035 * s;
    const hh = (k: number) => s * 0.62 * (1 - k * 0.32);
    const P = (k: number, low: boolean) => [x + dir * (0.03 + k * s), yy(k) - (low ? hh(k) : 0), z + Math.sin(k * 4.4) * 0.05 * s];
    m.sheet(P(a, true), P(b, true), P(b, false), P(a, false), i % 2 ? shade(color, -0.07) : color, { dry: true, sway: 0.05 * b });
  }
}

/** 울타리 한 칸(x 방향으로 len) */
export function fenceRun(m: Mesher, x: number, z: number, len: number, o: { h?: number; color?: number; ry?: number; pickets?: number } = {}) {
  const h = o.h ?? 0.46;
  const c = o.color ?? C.woodLight;
  m.put(x, 0, z, () => {
    const n = o.pickets ?? Math.max(2, Math.round(len / 0.2));
    for (const k of [0.32, 0.74]) m.box(len, 0.05, 0.035, 0, h * k, 0, shade(c, -0.12), { vary: 0.05, dry: true });
    for (let i = 0; i < n; i++) {
      const px = -len / 2 + ((i + 0.5) * len) / n;
      const hh = h * m.range(0.94, 1.05);
      m.box(0.09, hh, 0.04, px, 0, 0.035, c, { vary: 0.08, dry: true });
      m.prism(0.04, 0.06, 0.09, px, hh, 0.035, c, { ry: Math.PI / 2, vary: 0.08 });
    }
  }, o.ry ?? 0);
}

/** 잔디·풀잎 한 움큼 */
export function tuft(m: Mesher, x: number, z: number, s: number, color: number, o: { y?: number; blades?: number; sway?: number } = {}) {
  const n = o.blades ?? 5;
  const y = o.y ?? 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + m.rnd();
    const r = 0.05 * s * (0.4 + m.rnd());
    const lean = 0.09 * s * (0.5 + m.rnd());
    const h = 0.26 * s * (0.65 + m.rnd() * 0.6);
    const w = 0.032 * s;
    const [sx, cz] = [Math.sin(a), Math.cos(a)];
    const bx = x + sx * r;
    const bz = z + cz * r;
    const c = shade(color, (m.rnd() - 0.4) * 0.25);
    m.sheet([bx - cz * w, y, bz + sx * w], [bx + cz * w, y, bz - sx * w], [bx + sx * lean + cz * w * 0.2, y + h, bz + cz * lean - sx * w * 0.2], [bx + sx * lean - cz * w * 0.2, y + h, bz + cz * lean + sx * w * 0.2], c, { sway: o.sway ?? 0.16, swayFrom: y, from: shade(c, -0.25) });
  }
}

/** 꽃 한 송이(줄기와 꽃잎) */
/** 꽃잎 다섯 장: 가운데에서 바깥으로 벌어진 얇은 판 */
export function petals(m: Mesher, x: number, y: number, z: number, r: number, color: number, o: Look = {}) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const at = (t: number, rr: number, up: number) => [x + Math.sin(a + t) * rr, y + up, z + Math.cos(a + t) * rr];
    m.sheet(at(0, r * 0.1, 0), at(0.5, r * 0.68, r * 0.12), at(0, r, r * 0.2), at(-0.5, r * 0.68, r * 0.12), color, { dry: true, vary: 0.05, ...o });
  }
}

export function flower(m: Mesher, x: number, z: number, h: number, petal: number, o: { y?: number; s?: number; heart?: number } = {}) {
  const y = o.y ?? 0;
  const s = o.s ?? 1;
  const lean = m.range(-0.04, 0.04);
  const sway = { sway: 0.14, swayFrom: y };
  m.rod([[x, y, z], [x + lean, y + h, z + lean * 0.6]], 0.011, C.leafDark, { seg: 3, ...sway });
  const px = x + lean;
  const pz = z + lean * 0.6;
  petals(m, px, y + h, pz, 0.074 * s, petal, sway);
  m.ball(0.022 * s, 0.02 * s, 0.022 * s, px, y + h + 0.012, pz, o.heart ?? C.yellow, { seg: 5, rings: 3, dry: true, ...sway });
  m.ball(0.035 * s, 0.01, 0.018 * s, x + 0.03, y + h * 0.4, z, C.leaf, { seg: 5, rings: 3, rz: 0.5, ...sway });
}

/** 성벽 위의 흉벽(요철) */
export function crenels(m: Mesher, len: number, y: number, z: number, color: number, o: { size?: number; depth?: number } = {}) {
  const s = o.size ?? 0.24;
  const n = Math.max(2, Math.round(len / (s * 1.75)));
  for (let i = 0; i < n; i++) m.block(s, s * 0.95, o.depth ?? 0.2, -len / 2 + ((i + 0.5) * len) / n, y, z, color, { b: 0.025, vary: 0.06 });
}

/** 벽에 드문드문 드러난 벽돌·돌 */
export function patches(m: Mesher, w: number, h: number, y: number, z: number, color: number, count: number, o: { bw?: number; bh?: number } = {}) {
  const bw = o.bw ?? 0.2;
  const bh = o.bh ?? 0.09;
  for (let i = 0; i < count; i++) {
    const row = Math.floor(m.rnd() * (h / (bh * 1.25)));
    const x = m.range(-w / 2 + bw * 0.6, w / 2 - bw * 0.6);
    m.box(bw * m.range(0.75, 1.1), bh, 0.025, x, y + row * bh * 1.25, z, color, { ...DRY, vary: 0.14 });
  }
}

