import { shade, type Look, type Mesher } from "../mesher";
import { C } from "../parts";

// 콩 주민. 몸통(옷차림까지 한 덩어리), 얼굴(뜬 눈·감은 눈), 팔·다리로 나누어 만들고 beans.ts가 움직인다.
// 발바닥이 y = 0, 앞(얼굴)이 z+다. 키는 모자를 빼고 약 0.56칸.

/** 완두 · 노란콩 · 팥 · 서리태 · 호랑이콩 */
export const SKIN = [0x93cf5c, 0xf6cf68, 0xc05a48, 0x5b5468, 0xf0d3a8] as const;
/** 팔 색(몸보다 조금 짙다) */
export const LIMB = SKIN.map((c) => shade(c, -0.1));

export interface BeanStyle {
  /** SKIN의 차례 */
  kind: number;
  /** 콩이면 시대(1~9), 주민이면 0 */
  hero: number;
  /** 주민마다 다른 소품(0~7) */
  extra: number;
  winter: boolean;
}

const TOP = 0.55;
const PROFILE: [number, number][] = [[0, 0], [0.085, 0.004], [0.145, 0.035], [0.186, 0.095], [0.198, 0.165], [0.19, 0.24], [0.172, 0.315], [0.146, 0.38], [0.108, 0.435], [0.056, 0.47], [0, 0.48]];
const BASE = 0.07;
const DRY: Look = { dry: true };

/** 높이 y(발바닥 기준)에서 몸통의 반지름 */
export function girth(y: number): number {
  const h = y - BASE;
  for (let i = 0; i + 1 < PROFILE.length; i++) {
    const [r0, y0] = PROFILE[i];
    const [r1, y1] = PROFILE[i + 1];
    if (h >= y0 && h <= y1) return r0 + ((h - y0) / (y1 - y0 || 1)) * (r1 - r0);
  }
  return 0;
}

/** 몸통에 두르는 천: y0~y1, 몸보다 out만큼 두껍게 */
function wrap(m: Mesher, y0: number, y1: number, out: number, color: number, o: Look = {}) {
  const n = 5;
  const pts: [number, number][] = [[Math.max(0, girth(y0)) * 0.96, y0]];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    pts.push([girth(y) + out, y]);
  }
  pts.push([girth(y1) * 0.96, y1]);
  m.lathe(pts, 0, 0, 0, color, { seg: 18, ...DRY, ...o });
}

/** 몸 앞면의 점(옆으로 x, 높이 y)에서 z */
const front = (x: number, y: number, out = 0) => Math.sqrt(Math.max(0.0001, (girth(y) + out) ** 2 - x * x));

function leafSprout(m: Mesher, y: number, s = 1) {
  m.rod([[0, y - 0.02, 0], [0.012 * s, y + 0.075 * s, 0]], 0.013 * s, C.leafDark, { seg: 5, dry: true });
  for (const k of [-1, 1]) m.ball(0.075 * s, 0.02 * s, 0.045 * s, k * 0.066 * s + 0.01, y + 0.1 * s, 0, k < 0 ? 0x7cc552 : 0x98d86c, { seg: 8, rings: 5, rz: k * 0.45, dry: true });
}

function scarf(m: Mesher, color: number) {
  m.ring(0.178, 0.036, 0, 0.255, 0.004, color, { seg: 18, sides: 7, dry: true });
  m.ring(0.172, 0.03, 0, 0.285, 0.002, shade(color, 0.1), { seg: 18, sides: 6, dry: true });
  m.block(0.066, 0.13, 0.032, 0.085, 0.12, 0.19, color, { b: 0.012, dry: true, rz: -0.12, rx: -0.06 });
  for (let i = 0; i < 3; i++) m.box(0.014, 0.028, 0.02, 0.066 + i * 0.02, 0.096, 0.192, shade(color, 0.22), DRY);
}

/** 모자는 뒤로 살짝 젖혀 쓴다: 위에서 내려다보아도 얼굴이 보인다 */
const tipped = (m: Mesher, back: number, draw: () => void) => m.put(0, 0.45, -0.012, () => m.put(0, -0.45, 0, draw), 0, 1, -back);

function beanie(m: Mesher, color: number) {
  m.lathe([[0.158, 0.4], [0.17, 0.41], [0.168, 0.455], [0.156, 0.46]], 0, 0, 0, shade(color, 0.18), { seg: 16, dry: true });
  m.lathe([[0.156, 0.455], [0.142, 0.51], [0.1, 0.565], [0.04, 0.595], [0, 0.6]], 0, 0, 0, color, { seg: 16 });
  m.ball(0.045, 0.045, 0.045, 0, 0.625, 0, C.white, { seg: 8, rings: 6, bump: 0.12, flat: true });
}

function strawHat(m: Mesher, s: number, ribbon: number) {
  m.lathe([[0.285 * s, 0.445], [0.29 * s, 0.455], [0.15 * s, 0.478]], 0, 0, 0, 0xe9c877, { seg: 20 });
  m.lathe([[0.14 * s, 0.46], [0.285 * s, 0.445]], 0, 0, 0, 0xcfa95a, { seg: 20, dry: true });
  m.lathe([[0.152 * s, 0.47], [0.145 * s, 0.55], [0.105 * s, 0.592], [0, 0.6]], 0, 0, 0, 0xefd28a, { seg: 18 });
  m.lathe([[0.158 * s, 0.474], [0.157 * s, 0.51]], 0, 0, 0, ribbon, { seg: 18, dry: true });
}

function speckles(m: Mesher, color: number) {
  const pts: [number, number][] = [[0.9, 0.17], [1.5, 0.3], [2.1, 0.14], [2.6, 0.38], [3.3, 0.22], [3.9, 0.34], [4.4, 0.16], [5.0, 0.28], [5.5, 0.13], [0.55, 0.44], [5.75, 0.43], [2.95, 0.47], [0.62, 0.115], [4.7, 0.43], [1.9, 0.46]];
  for (const [a, y] of pts) {
    const r = girth(y);
    m.ball(m.range(0.024, 0.042), m.range(0.018, 0.034), 0.007, Math.sin(a) * r, y, Math.cos(a) * r, color, { seg: 7, rings: 4, ry: a, dry: true });
  }
}

/** 몸통과 옷차림 */
export function drawBean(m: Mesher, s: BeanStyle) {
  const skin = SKIN[s.kind];
  const era = s.hero;
  if (era === 9) {
    // 우주복
    // 목까지만 덮는다(얼굴은 헬멧 안에서 보인다)
    m.lathe([...PROFILE.slice(0, 6).map(([r, y]) => [r + (r > 0 ? 0.016 : 0), y] as const), [0.15, 0.245]], 0, BASE, 0, 0xf7f9fc, { seg: 20, dry: true });
    wrap(m, 0.15, 0.185, 0.026, 0xef7f4a);
    m.ring(0.185, 0.026, 0, 0.3, 0, 0xc5d0dc, { seg: 20, sides: 7, dry: true });
    m.block(0.13, 0.08, 0.03, 0, 0.2, 0.2, 0xdfe6ee, { b: 0.012, dry: true });
    for (let i = 0; i < 3; i++) m.ball(0.012, 0.012, 0.008, -0.036 + i * 0.036, 0.243, 0.218, [0xff5a4a, C.yellow, 0x5fd08a][i], { seg: 6, rings: 4, glow: -0.7 });
    m.block(0.24, 0.24, 0.1, 0, 0.13, -0.225, 0xdfe6ee, { b: 0.03, dry: true });
    for (const k of [-1, 1]) m.cyl(0.036, 0.036, 0.2, k * 0.075, 0.14, -0.285, 0xef7f4a, { seg: 9, dry: true });
    // 헬멧 안의 얼굴 바탕
    m.lathe([[0.162, 0.3], [0.158, 0.38], [0.118, 0.45], [0.06, 0.5], [0, 0.515]], 0, 0, 0, skin, { seg: 18, dry: true });
    leafSprout(m, 0.51, 0.62);
    m.rod([[0.19, 0.44, 0], [0.24, 0.6, 0]], 0.008, C.iron, { seg: 4, dry: true });
    m.ball(0.02, 0.02, 0.02, 0.243, 0.615, 0, 0xff5a4a, { seg: 6, rings: 4, glow: -0.8 });
    return;
  }
  m.lathe(PROFILE, 0, BASE, 0, skin, { seg: 20, dry: true, from: shade(skin, -0.14) });
  // 콩의 배꼽 줄
  m.ball(0.024, 0.062, 0.008, 0, 0.3, -front(0, 0.3) - 0.001, s.kind === 3 ? 0x8f86a0 : shade(skin, s.kind === 2 ? 0.55 : -0.24), { seg: 8, rings: 5, dry: true });
  if (s.kind === 4) speckles(m, 0x9c5442);

  if (!era) {
    const tones = [0xe0574b, 0x4f8fc4, 0xf2a93f, 0x7a62b8, 0x3fa48c, 0xe887a6];
    const tint = tones[(s.extra * 5 + s.kind) % tones.length];
    if (s.winter) {
      if (s.extra % 3 !== 1) scarf(m, tint);
      if (s.extra % 3 !== 0) tipped(m, 0.2, () => beanie(m, tones[(s.extra * 5 + s.kind + 2) % tones.length]));
      else {
        // 귀마개
        m.ring(0.16, 0.012, 0, 0.4, 0, C.iron, { rx: Math.PI / 2, rz: Math.PI / 2, arc: Math.PI, seg: 12, sides: 5, dry: true });
        for (const k of [-1, 1]) m.ball(0.034, 0.05, 0.05, k * 0.165, 0.395, 0, tint, { seg: 8, rings: 6, bump: 0.1, flat: true, dry: true });
      }
      return;
    }
    switch (s.extra % 8) {
      case 0: leafSprout(m, TOP, 0.8); break;
      case 1: tipped(m, 0.34, () => strawHat(m, 0.92, tint)); break;
      case 2:
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.ball(0.032, 0.013, 0.024, 0.07 + Math.sin(a) * 0.034, 0.52, 0.06 + Math.cos(a) * 0.034, 0xffffff, { seg: 6, rings: 4, ry: a + Math.PI / 2, rx: 0.4, dry: true }); }
        m.ball(0.022, 0.018, 0.022, 0.07, 0.53, 0.064, C.yellow, { seg: 6, rings: 4, dry: true });
        break;
      case 3: scarf(m, tint); break;
      case 4: tipped(m, 0.2, () => beanie(m, tint)); break;
      case 5:
        for (const k of [-1, 1]) m.ball(0.052, 0.036, 0.022, k * 0.05, 0.535, 0.05, tint, { seg: 8, rings: 5, rz: k * 0.3, dry: true });
        m.ball(0.02, 0.022, 0.022, 0, 0.535, 0.06, shade(tint, -0.15), { seg: 6, rings: 4, dry: true });
        break;
      case 6: glasses(m, C.ironDark); break;
      case 7:
        // 앞치마
        wrap(m, 0.1, 0.24, 0.012, C.white);
        m.block(0.17, 0.15, 0.014, 0, 0.12, 0.2, tint, { b: 0.006, dry: true });
        m.block(0.09, 0.05, 0.012, 0, 0.15, 0.212, shade(tint, 0.25), { b: 0.005, dry: true });
        break;
    }
    return;
  }

  // 콩이의 시대별 옷차림
  if (era === 1) return leafSprout(m, TOP, 1.15);
  if (era === 2) {
    const hide = 0xb9804c;
    wrap(m, 0.1, 0.29, 0.016, hide);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; const r = girth(0.11) + 0.018; m.prism(0.024, 0.055, 0.1, Math.sin(a) * r, 0.11, Math.cos(a) * r, hide, { ry: a + Math.PI / 2, rx: 0, rz: Math.PI, dry: true, vary: 0.08 }); }
    for (const [a, y] of [[0.5, 0.2], [-0.7, 0.24], [2.2, 0.19], [3.6, 0.24], [4.6, 0.17]] as const) m.ball(0.026, 0.02, 0.008, Math.sin(a) * (girth(y) + 0.018), y, Math.cos(a) * (girth(y) + 0.018), 0x7d5030, { seg: 7, rings: 4, ry: a, dry: true });
    m.rod([[-0.12, 0.28, 0.13], [-0.135, 0.36, 0.055], [-0.12, 0.36, -0.06], [-0.1, 0.28, -0.14]], 0.022, hide, { seg: 6, dry: true });
    m.ball(0.022, 0.022, 0.014, -0.118, 0.292, 0.148, C.white, { seg: 7, rings: 5, dry: true });
    return leafSprout(m, TOP, 1.15);
  }
  if (era === 3) return tipped(m, 0.36, () => { strawHat(m, 1.04, C.red); leafSprout(m, 0.6, 1.0); });
  if (era === 4) { scarf(m, C.red); return leafSprout(m, TOP, 1.15); }
  if (era === 5) {
    const h = 0x39456f;
    tipped(m, 0.24, () => {
      m.lathe([[0.14, 0.45], [0.24, 0.452], [0.245, 0.466], [0.15, 0.475]], 0, 0, 0, h, { seg: 20 });
      m.lathe([[0.14, 0.47], [0.146, 0.62], [0.138, 0.635], [0, 0.64]], 0, 0, 0, h, { seg: 18 });
      m.lathe([[0.146, 0.476], [0.149, 0.515]], 0, 0, 0, C.gold, { seg: 18, dry: true });
      leafSprout(m, 0.64, 0.85);
    });
    for (const k of [-1, 1]) m.ball(0.042, 0.028, 0.018, k * 0.04, 0.215, 0.2, C.red, { seg: 8, rings: 5, rz: k * 0.35, dry: true });
    m.ball(0.015, 0.017, 0.018, 0, 0.215, 0.208, shade(C.red, -0.2), { seg: 6, rings: 4, dry: true });
    return;
  }
  if (era === 6) {
    m.lathe([[0.138, 0.44], [0.15, 0.445], [0.15, 0.49], [0.138, 0.495]], 0, 0, 0, C.gold, { seg: 18, dry: true });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m.put(0, 0, 0, () => { m.plate([[-0.045, 0], [0.045, 0], [0, 0.085]], 0.02, 0, 0.488, 0.143, C.gold, DRY); m.ball(0.015, 0.015, 0.015, 0, 0.58, 0.143, i % 2 ? 0x5fc6e8 : 0xff6a7c, { seg: 6, rings: 4, dry: true }); m.ball(0.013, 0.013, 0.008, 0, 0.468, 0.15, i % 2 ? 0xff6a7c : 0x5fc6e8, { seg: 6, rings: 4, dry: true }); }, a); }
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * 0.44 + (i / n) * Math.PI * 1.12;
      const a1 = Math.PI * 0.44 + ((i + 1) / n) * Math.PI * 1.12;
      const P = (a: number, r: number, y: number) => [Math.sin(a) * r, y, Math.cos(a) * r - 0.01];
      m.sheet(P(a0, 0.27, 0.06), P(a1, 0.27, 0.06), P(a1, 0.188, 0.3), P(a0, 0.188, 0.3), shade(0xc93a45, i % 2 ? -0.08 : 0.02), { dry: true });
      m.sheet(P(a0, 0.274, 0.05), P(a1, 0.274, 0.05), P(a1, 0.27, 0.085), P(a0, 0.27, 0.085), C.white, DRY);
    }
    m.ring(0.183, 0.03, 0, 0.295, -0.004, C.white, { seg: 18, sides: 6, flat: true, dry: true });
    m.ball(0.025, 0.025, 0.014, 0, 0.285, 0.206, C.gold, { seg: 8, rings: 5, dry: true });
    return leafSprout(m, TOP, 0.95);
  }
  if (era === 7) {
    glasses(m, 0x5a3b2a);
    const h = 0x333c5c;
    tipped(m, 0.22, () => {
      m.lathe([[0.15, 0.425], [0.153, 0.49], [0.12, 0.53]], 0, 0, 0, h, { seg: 16, dry: true });
      m.block(0.4, 0.022, 0.4, 0, 0.53, 0, h, { b: 0.008, ry: Math.PI / 4 });
      m.ball(0.018, 0.012, 0.018, 0, 0.558, 0, C.gold, { seg: 7, rings: 4, dry: true });
      m.rod([[0, 0.556, 0], [0.2, 0.556, 0.06], [0.225, 0.46, 0.07]], 0.007, C.gold, { seg: 4, dry: true });
      m.cyl(0.018, 0.012, 0.055, 0.225, 0.41, 0.07, C.gold, { seg: 6, dry: true });
      leafSprout(m, 0.56, 0.75);
    });
    return;
  }
  if (era === 8) {
    const denim = 0x4e7fb5;
    wrap(m, 0.08, 0.215, 0.014, denim);
    m.block(0.17, 0.12, 0.018, 0, 0.19, 0.195, denim, { b: 0.008, dry: true, rx: -0.12 });
    m.block(0.08, 0.05, 0.012, 0, 0.21, 0.21, shade(denim, -0.16), { b: 0.005, dry: true, rx: -0.12 });
    for (const k of [-1, 1]) { m.rod([[k * 0.075, 0.3, 0.178], [k * 0.105, 0.37, 0.1], [k * 0.105, 0.36, -0.09], [k * 0.08, 0.21, -0.18]], 0.016, denim, { seg: 5, dry: true }); m.ball(0.014, 0.014, 0.008, k * 0.072, 0.292, 0.186, C.gold, { seg: 6, rings: 4, dry: true }); }
    m.ring(0.136, 0.014, 0, 0.452, 0, 0x7a4a2e, { seg: 16, sides: 5, dry: true });
    for (const k of [-1, 1]) { m.cyl(0.05, 0.05, 0.035, k * 0.056, 0.462, 0.105, C.gold, { rx: Math.PI / 2 - 0.35, seg: 12, dry: true }); m.cyl(0.038, 0.038, 0.014, k * 0.056, 0.472, 0.135, 0x8fe0f0, { rx: Math.PI / 2 - 0.35, seg: 12, glow: -0.25 }); }
    return leafSprout(m, TOP, 1.05);
  }
}

function glasses(m: Mesher, color: number) {
  for (const k of [-1, 1]) {
    m.ring(0.043, 0.007, k * 0.062, 0.345, front(0.062, 0.345) + 0.012, color, { rx: Math.PI / 2, ry: k * 0.22, seg: 14, sides: 4, dry: true });
    m.rod([[k * 0.103, 0.35, front(0.103, 0.35) + 0.006], [k * 0.165, 0.36, 0.03]], 0.005, color, { seg: 4, dry: true });
  }
  m.box(0.036, 0.008, 0.008, 0, 0.35, front(0, 0.35) + 0.014, color, DRY);
}

/** 우주복 헬멧(비치는 부분) */
export function drawHelmet(m: Mesher) {
  m.ball(0.235, 0.225, 0.235, 0, 0.42, 0, 0xcfeaf7, { seg: 20, rings: 14, glow: 0.08 });
}

/** 얼굴: 뜬 눈 또는 감은 눈, 입, 볼 */
export function drawFace(m: Mesher, s: BeanStyle, mood: "open" | "closed" | "happy") {
  const dark = s.kind === 3;
  const y = 0.345;
  const out = s.hero === 9 ? -0.006 : 0.002;
  const ink = 0x33241f;
  for (const k of [-1, 1]) {
    const x = k * 0.062;
    const z = front(x, y, out);
    if (mood === "open") {
      if (dark || s.kind === 2) m.ball(0.031, 0.04, 0.008, x, y, z - 0.002, 0xfff6ea, { seg: 10, rings: 7, ry: k * 0.3, dry: true });
      m.ball(0.021, 0.031, 0.011, x, y, z + (dark || s.kind === 2 ? 0.004 : 0), ink, { seg: 9, rings: 7, ry: k * 0.3, dry: true });
      m.ball(0.0075, 0.0095, 0.005, x - 0.005, y + 0.012, z + 0.012, 0xffffff, { seg: 6, rings: 4, glow: -0.35 });
    } else {
      const arc = 2.5;
      m.ring(0.022, 0.0062, x, y - (mood === "happy" ? 0.012 : -0.004), z + 0.002, dark ? 0xfff6ea : ink, { rx: Math.PI / 2, rz: mood === "happy" ? Math.PI - arc / 2 : -arc / 2, arc, seg: 7, sides: 4, dry: true });
    }
    const cx = k * 0.112;
    m.ball(0.025, 0.016, 0.006, cx, 0.302, front(cx, 0.302, out) - 0.001, dark ? 0xd9708a : s.kind === 2 ? 0xf08a7c : 0xff9d8f, { seg: 8, rings: 5, ry: k * 0.66, dry: true });
  }
  const arc = mood === "happy" ? Math.PI : 2.3;
  const my = mood === "happy" ? 0.315 : 0.318;
  if (mood === "happy") m.ball(0.021, 0.017, 0.008, 0, my - 0.012, front(0, my, out) - 0.001, 0xa8433c, { seg: 8, rings: 6, dry: true });
  m.ring(0.018, 0.0052, 0, my, front(0, my, out) + 0.001, dark ? 0xfff6ea : ink, { rx: Math.PI / 2, rz: -arc / 2, arc, seg: 7, sides: 4, dry: true });
}

/** 팔 하나(어깨가 원점, 아래로 늘어뜨린다). 색은 주민마다 따로 곱한다 */
export function drawArm(m: Mesher) {
  m.rod([[0, 0, 0], [0, -0.075, 0.004]], 0.026, 0xffffff, { seg: 7, tip: 0.86, dry: true });
  m.ball(0.032, 0.034, 0.032, 0, -0.095, 0.005, 0xffffff, { seg: 8, rings: 6, dry: true });
  m.ball(0.026, 0.026, 0.026, 0, 0, 0, 0xffffff, { seg: 7, rings: 5, dry: true });
}

/** 다리 하나(엉덩이가 원점). 신발까지 */
export function drawLeg(m: Mesher) {
  m.cyl(0.026, 0.03, 0.07, 0, -0.075, 0, 0xe9dcc8, { seg: 7, dry: true });
  m.ball(0.04, 0.028, 0.055, 0, -0.078, 0.014, 0xffffff, { seg: 9, rings: 6, dry: true });
}

export type ToolKind = "axe" | "pick" | "hoe" | "hammer" | "rod" | "book" | "bread" | "basket";
export type GoodsKind = "wood" | "stone" | "food";

/** 손에 쥐는 도구(손이 원점, 자루가 위로) */
export function drawTool(m: Mesher, kind: ToolKind) {
  const shaft = (len: number, low = 0.05) => m.cyl(0.013, 0.013, len, 0, -low, 0, C.woodLight, { seg: 6, dry: true });
  if (kind === "axe") { shaft(0.36); m.plate([[-0.015, -0.03], [0.09, -0.065], [0.105, 0.04], [-0.015, 0.025]], 0.028, 0, 0.27, 0, C.steel, { ry: -Math.PI / 2, dry: true }); m.box(0.035, 0.06, 0.05, 0, 0.24, 0, C.ironDark, DRY); }
  if (kind === "pick") { shaft(0.36); for (const k of [-1, 1]) m.rod([[0, 0.29, 0], [0, 0.285, k * 0.07], [0, 0.245, k * 0.145]], 0.02, C.steel, { seg: 5, tip: 0.3, dry: true }); }
  if (kind === "hoe") { shaft(0.44); m.box(0.09, 0.012, 0.09, 0, 0.36, 0.045, C.steel, { rx: 0.3, dry: true }); }
  if (kind === "hammer") { shaft(0.24); m.block(0.06, 0.06, 0.13, 0, 0.17, 0, C.steel, { b: 0.012, dry: true }); }
  if (kind === "rod") { m.rod([[0, -0.05, 0], [0, 0.3, 0.2], [0, 0.5, 0.5]], 0.011, C.wood, { seg: 5, tip: 0.35, dry: true }); m.rod([[0, 0.5, 0.5], [0, -0.22, 0.56]], 0.0028, 0xf4f4f4, { seg: 3, dry: true }); m.ball(0.022, 0.026, 0.022, 0, -0.22, 0.56, C.red, { seg: 7, rings: 5, dry: true }); m.cyl(0.02, 0.02, 0.014, 0, 0.02, 0.02, C.steel, { seg: 7, dry: true }); }
  if (kind === "book") { m.put(0, 0.02, 0.03, () => { for (const k of [-1, 1]) { m.box(0.1, 0.012, 0.13, k * 0.05, 0, 0, 0xc9474a, { ...DRY, rz: k * 0.18 }); m.box(0.09, 0.014, 0.12, k * 0.047, 0.011, 0, C.white, { ...DRY, rz: k * 0.18 }); } }); }
  if (kind === "bread") { m.ball(0.035, 0.1, 0.035, 0, 0.05, 0, 0xdca05a, { seg: 8, rings: 6, dry: true }); for (const y of [0.01, 0.05, 0.09]) m.box(0.045, 0.008, 0.02, 0, y, 0.03, 0xf7e2b4, DRY); }
  if (kind === "basket") { m.cyl(0.055, 0.075, 0.08, 0, -0.1, 0.0, 0xc9995f, { seg: 10, dry: true }); m.ring(0.07, 0.009, 0, -0.02, 0, 0x9d6d3a, { rx: Math.PI / 2, rz: Math.PI / 2, arc: Math.PI, seg: 8, sides: 4, dry: true }); for (let i = 0; i < 5; i++) m.ball(0.024, 0.024, 0.024, Math.sin(i * 1.26) * 0.036, -0.015, Math.cos(i * 1.26) * 0.036, 0xe2394a, { seg: 6, rings: 4, dry: true }); }
}

/** 머리 위로 나르는 짐(밑면이 원점) */
export function drawGoods(m: Mesher, kind: GoodsKind) {
  if (kind === "wood") {
    for (const [y, z] of [[0.05, -0.055], [0.05, 0.055], [0.135, 0]] as const) {
      m.cyl(0.05, 0.05, 0.42, -0.21, y, z, 0xb07a4a, { rz: -Math.PI / 2, seg: 8, vary: 0.06 });
      for (const k of [-1, 1]) m.cyl(0.042, 0.042, 0.008, k * 0.213 - 0.004, y, z, C.woodLight, { rz: -Math.PI / 2, seg: 8, dry: true });
    }
    for (const x of [-0.1, 0.1]) m.ring(0.105, 0.01, x, 0.08, 0, 0xd9c08c, { rz: Math.PI / 2, seg: 10, sides: 4, dry: true });
  }
  if (kind === "stone") for (const [x, y, z, r] of [[-0.09, 0.07, 0, 0.09], [0.09, 0.065, 0.02, 0.085], [0, 0.16, 0, 0.085]] as const) m.ball(r * 1.15, r * 0.85, r, x, y, z, 0xb9b1a6, { seg: 7, rings: 5, bump: 0.12, flat: true, vary: 0.06 });
  if (kind === "food") { m.cyl(0.13, 0.17, 0.12, 0, 0, 0, 0xc9995f, { seg: 12, vary: 0.04 }); m.ring(0.17, 0.014, 0, 0.12, 0, 0x9d6d3a, { seg: 14, sides: 5 }); for (let i = 0; i < 14; i++) { const a = i * 2.4; const r = Math.sqrt(i / 14) * 0.14; m.ball(0.042, 0.042, 0.042, Math.sin(a) * r, 0.13 + (0.14 - r) * 0.22, Math.cos(a) * r, i % 4 === 1 ? 0x7d63d4 : 0xe2394a, { seg: 7, rings: 5, dry: true, vary: 0.07 }); } }
}
