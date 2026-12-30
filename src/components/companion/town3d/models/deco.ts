import { shade } from "../mesher";
import { C, fenceRun, flower, logX, tuft } from "../parts";
import type { Model } from "./model";

const DRY = { dry: true } as const;
const TAU = Math.PI * 2;

/** 앉는 높이(통나무 의자·벤치·그네) */
export const SEAT_Y = { log: 0.3, "deco-bench": 0.29 } as const;

const log: Model = {
  draw: (m) => {
    logX(m, 0, 0.17, 0, 1.56, 0.165, { seg: 11 });
    m.box(1.4, 0.03, 0.2, 0, 0.3, 0, C.woodLight, { ...DRY, vary: 0.04 });
    for (const s of [-1, 1]) for (const k of [-1, 1]) m.prism(0.14, 0.1, 0.16, s * 0.52, 0, k * 0.17, C.woodDark, { ry: Math.PI / 2 });
    m.rod([[0.42, 0.26, -0.08], [0.5, 0.4, -0.2], [0.47, 0.48, -0.24]], 0.03, C.wood, { seg: 5, tip: 0.6 });
    m.ball(0.06, 0.03, 0.05, 0.46, 0.5, -0.24, C.leaf, { seg: 6, rings: 4, flat: true });
    for (const [x, y, z, s] of [[-0.6, 0.02, 0.2, 1], [-0.52, 0.02, 0.27, 0.7]] as const) {
      m.cyl(0.02 * s, 0.018 * s, 0.09 * s, x, y, z, C.cream, { seg: 6, dry: true });
      m.ball(0.055 * s, 0.045 * s, 0.055 * s, x, y + 0.095 * s, z, 0xe2705a, { seg: 9, rings: 6, half: true });
    }
    for (let i = 0; i < 7; i++) m.ball(0.06, 0.025, 0.05, -0.1 + m.range(-0.55, 0.3), 0.24 + m.range(-0.05, 0.03), -0.14, 0x7fae4c, { seg: 5, rings: 3, flat: true, rx: -0.9, vary: 0.12 });
  },
};

const signpost: Model = {
  draw: (m) => {
    m.box(0.09, 1.12, 0.09, 0, 0, 0, C.wood, { vary: 0.05 });
    m.cone(0.085, 0.1, 0, 1.12, 0, C.woodDark, { seg: 4, turn: Math.PI / 4, flat: true });
    const arrow = (y: number, dir: 1 | -1, w: number, color: number, ry: number) => m.put(0, y, 0, () => {
      const pts: [number, number][] = [[-w * 0.4, -0.085], [w * 0.5, -0.085], [w * 0.68, 0], [w * 0.5, 0.085], [-w * 0.4, 0.085]];
      const p = dir > 0 ? pts : pts.map(([x, yy]) => [-x, yy] as [number, number]).reverse();
      m.plate(p, 0.045, 0, 0, 0.065, color, { vary: 0.03 });
      for (let i = 0; i < 3; i++) m.box(w * 0.18, 0.022, 0.01, dir * (-w * 0.14 + i * w * 0.24), -0.01, 0.092, shade(color, -0.35), DRY);
      m.ball(0.014, 0.014, 0.01, 0, 0.0, 0.092, C.ironDark, { seg: 5, rings: 3, dry: true });
    }, ry);
    arrow(0.96, 1, 0.56, C.woodLight, 0.18);
    arrow(0.74, -1, 0.52, 0xf0c987, -0.2);
    arrow(0.52, 1, 0.42, C.woodLight, -0.35);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; m.ball(0.075, 0.055, 0.07, Math.sin(a) * 0.11, 0.03, Math.cos(a) * 0.11, C.stone, { seg: 6, rings: 4, bump: 0.12, flat: true, vary: 0.14 }); }
    tuft(m, 0.2, 0.12, 0.8, C.leaf);
    flower(m, -0.2, 0.16, 0.2, 0xffd45e);
    flower(m, -0.26, 0.06, 0.15, 0xffffff);
  },
};

const flowers: Model = {
  draw: (m) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      m.block(0.17, 0.09, 0.085, Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42, C.stoneLight, { ry: a, b: 0.02, vary: 0.09 });
    }
    m.cyl(0.4, 0.36, 0.07, 0, 0, 0, C.soil, { seg: 16, dry: true });
    const petals = [0xff7d95, 0xffd45e, 0xffffff, 0xb78be8, 0xff9f5a];
    for (let ring = 0; ring < 3; ring++) {
      const n = [1, 6, 11][ring];
      const r = [0, 0.16, 0.305][ring];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + ring;
        flower(m, Math.sin(a) * r, Math.cos(a) * r, 0.34 - ring * 0.07 + m.range(-0.02, 0.03), petals[(i + ring * 2) % 5], { y: 0.06, s: 1.55 });
      }
    }
    for (let i = 0; i < 10; i++) { const a = i * 0.63; m.ball(0.06, 0.03, 0.045, Math.sin(a) * 0.24, 0.1, Math.cos(a) * 0.24, C.leaf, { seg: 5, rings: 3, flat: true, ry: a, vary: 0.14 }); }
  },
};

const fence: Model = {
  draw: (m) => {
    fenceRun(m, 0, 0, 1.76, { h: 0.5, pickets: 9 });
    for (const s of [-1, 1]) {
      m.box(0.13, 0.6, 0.13, s * 0.93, 0, 0, C.wood, { vary: 0.04 });
      m.block(0.18, 0.05, 0.18, s * 0.93, 0.59, 0, C.woodLight, { b: 0.015 });
      m.ball(0.055, 0.055, 0.055, s * 0.93, 0.68, 0, C.woodLight, { seg: 8, rings: 5 });
    }
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      m.ball(0.07, 0.035, 0.06, -0.86 + t * 0.6, 0.12 + Math.sin(t * 5) * 0.09 + t * 0.26, 0.075, C.leaf, { seg: 5, rings: 3, flat: true, rx: 1.1, vary: 0.15, dry: true });
      if (i % 3 === 1) m.ball(0.035, 0.035, 0.025, -0.86 + t * 0.6, 0.16 + Math.sin(t * 5) * 0.09 + t * 0.26, 0.11, 0xb78be8, { seg: 6, rings: 4, dry: true });
    }
    tuft(m, 0.52, 0.14, 0.7, C.leaf);
  },
};

const bench: Model = {
  draw: (m) => {
    for (const s of [-1, 1]) {
      m.box(0.05, 0.28, 0.05, s * 0.6, 0, 0.14, C.ironDark, DRY);
      m.box(0.05, 0.62, 0.05, s * 0.6, 0, -0.16, C.ironDark, { ...DRY, rx: -0.1 });
      m.box(0.05, 0.035, 0.4, s * 0.6, 0.25, -0.02, C.ironDark, DRY);
      m.rod([[s * 0.6, 0.28, 0.14], [s * 0.6, 0.42, 0.15], [s * 0.6, 0.42, -0.17]], 0.022, C.ironDark, { seg: 5, dry: true });
      m.ring(0.05, 0.014, s * 0.6, 0.35, 0.06, C.ironDark, { rz: Math.PI / 2, seg: 9, sides: 4, dry: true });
    }
    for (let i = 0; i < 4; i++) m.block(1.34, 0.035, 0.085, 0, 0.27, 0.13 - i * 0.1, C.woodLight, { b: 0.012, vary: 0.05 });
    for (let i = 0; i < 3; i++) m.block(1.34, 0.085, 0.032, 0, 0.37 + i * 0.1, -0.2 - i * 0.012, C.woodLight, { b: 0.012, vary: 0.05, rx: -0.1 });
    m.cyl(0.09, 0.09, 0.02, 0.46, 0.3, 0.0, 0xd9684f, { seg: 12, dry: true });
    m.ball(0.075, 0.05, 0.075, -0.5, 0.33, 0.02, 0xe9c46a, { seg: 8, rings: 5, dry: true });
  },
};

const lamp: Model = {
  draw: (m) => {
    m.lathe([[0.17, 0], [0.17, 0.05], [0.12, 0.09], [0.1, 0.2], [0.055, 0.26], [0.045, 0.6]], 0, 0, 0, 0x3c4a5c, { seg: 10 });
    m.cyl(0.038, 0.03, 1.0, 0, 0.58, 0, 0x3c4a5c, { seg: 8 });
    m.ring(0.05, 0.018, 0, 0.62, 0, C.gold, { seg: 10, sides: 5, dry: true });
    m.ring(0.045, 0.015, 0, 1.46, 0, C.gold, { seg: 10, sides: 5, dry: true });
    // 등
    m.cyl(0.075, 0.13, 0.05, 0, 1.56, 0, 0x3c4a5c, { seg: 6, dry: true });
    m.cyl(0.1, 0.135, 0.24, 0, 1.6, 0, 0xffe3a3, { seg: 6, flat: true, glow: 1 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.rod([[Math.sin(a) * 0.102, 1.6, Math.cos(a) * 0.102], [Math.sin(a) * 0.138, 1.84, Math.cos(a) * 0.138]], 0.011, 0x3c4a5c, { seg: 4, dry: true }); }
    m.cyl(0.18, 0.05, 0.13, 0, 1.84, 0, 0x3c4a5c, { seg: 6, flat: true });
    m.ball(0.035, 0.045, 0.035, 0, 2.0, 0, C.gold, { seg: 7, rings: 5 });
    // 매단 꽃바구니
    for (const s of [-1, 1]) {
      m.rod([[0, 1.32, 0], [s * 0.2, 1.36, 0], [s * 0.24, 1.31, 0]], 0.013, 0x3c4a5c, { seg: 4, dry: true });
      m.rod([[s * 0.24, 1.31, 0], [s * 0.24, 1.2, 0]], 0.006, C.ironDark, { seg: 3, dry: true });
      m.ball(0.1, 0.075, 0.1, s * 0.24, 1.12, 0, C.leaf, { seg: 7, rings: 5, bump: 0.14, flat: true, vary: 0.05 });
      for (let i = 0; i < 6; i++) { const a = i * 1.05; m.ball(0.032, 0.032, 0.032, s * 0.24 + Math.sin(a) * 0.08, 1.14 + (i % 2) * 0.03, Math.cos(a) * 0.08, s > 0 ? 0xff8fa3 : 0xffd45e, { seg: 5, rings: 4, dry: true }); }
    }
  },
  lights: [[0, 0, 3.0, 0xffb860]],
};

const swing: Model = {
  draw: (m) => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) m.rod([[s * 0.82, 0, k * 0.46], [s * 0.7, 1.52, 0]], 0.045, C.wood, { seg: 6, vary: 0.05 });
      m.box(0.05, 0.05, 0.56, s * 0.775, 0.62, 0, C.woodDark, DRY);
    }
    m.cyl(0.05, 0.05, 1.72, -0.86, 1.52, 0, C.wood, { rz: -Math.PI / 2, seg: 8 });
    for (let i = 0; i < 13; i++) {
      const x = -0.72 + i * 0.12;
      m.ball(0.06, 0.05, 0.06, x, 1.56 + (i % 2) * 0.03, 0.02, C.leaf, { seg: 5, rings: 4, flat: true, vary: 0.13 });
      if (i % 2) m.ball(0.035, 0.035, 0.035, x, 1.59, 0.07, [0xff8fa3, 0xffffff, 0xffd45e][i % 3], { seg: 6, rings: 4, dry: true });
    }
    m.cyl(0.42, 0.42, 0.012, 0, 0, 0, 0xc6a878, { seg: 16, dry: true });
  },
  moving: [{
    at: [0, 1.5, 0],
    motion: "swing",
    rate: 0.34,
    draw: (m) => {
      for (const s of [-1, 1]) {
        m.rod([[s * 0.26, 0, 0], [s * 0.26, -1.1, 0]], 0.014, 0xd9c08c, { seg: 5, dry: true });
        for (let i = 0; i < 5; i++) m.ball(0.035, 0.02, 0.03, s * 0.26, -0.2 - i * 0.18, 0.015, C.leaf, { seg: 5, rings: 3, flat: true, vary: 0.12, dry: true, ry: i });
      }
      m.block(0.62, 0.04, 0.24, 0, -1.13, 0, C.red, { b: 0.012, dry: true });
    },
  }],
};

const pond: Model = {
  draw: (m) => {
    const N = 30;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.22) continue;
      const k = m.range(0.97, 1.06);
      const s = m.range(0.09, 0.16);
      m.ball(s * 1.15, s * 0.72, s, Math.sin(a) * 1.22 * k, 0.03, Math.cos(a) * 1.08 * k, C.stone, { seg: 6, rings: 4, bump: 0.14, flat: true, vary: 0.16, ry: a });
    }
    // 낚시하는 나무 자리
    for (let i = 0; i < 5; i++) m.box(0.62, 0.04, 0.115, 0, 0.12, 0.76 + i * 0.13, C.woodLight, { vary: 0.09 });
    for (const x of [-0.26, 0.26]) for (const z of [0.78, 1.26]) m.cyl(0.035, 0.035, 0.16, x, 0, z, C.woodDark, { seg: 6 });
    // 수련과 갈대
    for (const [x, z, s, bloom] of [[-0.5, 0.2, 1, true], [-0.72, -0.08, 0.75, false], [0.42, -0.42, 1, true], [0.62, -0.16, 0.7, false], [0.1, -0.62, 0.8, false], [-0.3, -0.5, 0.85, true]] as const) {
      m.cyl(0.15 * s, 0.15 * s, 0.012, x, 0.03, z, C.leaf, { seg: 10, dry: true, vary: 0.08 });
      m.plate([[0, 0], [0.15 * s, -0.03], [0.15 * s, 0.03]], 0.004, x, 0.045, z, 0x4ba3bd, { rx: -Math.PI / 2, dry: true });
      if (bloom) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; m.ball(0.022, 0.055, 0.03, x + Math.sin(a) * 0.04, 0.085, z + Math.cos(a) * 0.04, i % 2 ? 0xffb3cb : 0xffd3e0, { seg: 5, rings: 4, rx: 0.5, ry: a, dry: true }); }
      if (bloom) m.ball(0.022, 0.02, 0.022, x, 0.09, z, C.yellow, { seg: 6, rings: 4, dry: true });
    }
    for (const [cx, cz, n] of [[-1.02, -0.52, 8], [0.96, 0.52, 6]] as const) for (let i = 0; i < n; i++) {
      const px = cx + m.range(-0.14, 0.14);
      const pz = cz + m.range(-0.14, 0.14);
      const h = m.range(0.42, 0.72);
      m.rod([[px, 0, pz], [px + m.range(-0.05, 0.05), h, pz + m.range(-0.03, 0.03)]], 0.013, C.leafDark, { seg: 4, sway: 0.09, swayFrom: 0 });
      if (i % 2) m.cyl(0.027, 0.027, 0.12, px, h - 0.03, pz, 0x8a5a34, { seg: 6, sway: 0.09, swayFrom: 0 });
    }
    // 종이배
    m.put(0.52, 0.045, 0.34, () => {
      const [bow, stern, top] = [[0, 0.1, 0.23], [0, 0.1, -0.23], [0, 0.23, 0]] as const;
      for (const k of [-1, 1]) {
        const [rim, keel] = [[k * 0.1, 0.075, 0], [k * 0.055, 0, 0]] as const;
        m.sheet([...bow], [...rim], [...keel], [0, 0.012, 0.13], k < 0 ? 0xffffff : 0xeef3f8, { dry: true });
        m.sheet([...rim], [...stern], [0, 0.012, -0.13], [...keel], k < 0 ? 0xf3f6fa : 0xffffff, { dry: true });
      }
      m.sheet([0, 0.05, 0.12], [0, 0.05, -0.12], [...top], [...top], 0xff8f7a, { dry: true });
    }, 0.9);
    tuft(m, -1.25, 0.6, 1, C.leaf);
    tuft(m, 0.86, -1.04, 0.9, C.leaf);
  },
  pools: [[0, 0, 1.24, 1.1, 0.02]],
};

const telescope: Model = {
  draw: (m) => {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; m.rod([[Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32], [0, 0.66, 0]], 0.024, C.wood, { seg: 5 }); m.ball(0.028, 0.02, 0.028, Math.sin(a) * 0.32, 0.015, Math.cos(a) * 0.32, C.gold, { seg: 6, rings: 4 }); }
    m.cyl(0.055, 0.055, 0.09, 0, 0.62, 0, C.gold, { seg: 10, dry: true });
    m.put(0, 0.78, 0, () => {
      m.cyl(0.075, 0.075, 0.36, 0, -0.1, 0, 0x3f5c8c, { seg: 14, dry: true });
      m.cyl(0.058, 0.058, 0.24, 0, -0.33, 0, C.gold, { seg: 12, dry: true });
      m.cyl(0.035, 0.05, 0.08, 0, -0.41, 0, C.ironDark, { seg: 10, dry: true });
      m.cyl(0.09, 0.1, 0.3, 0, 0.25, 0, 0x3f5c8c, { seg: 14, dry: true });
      m.cyl(0.112, 0.112, 0.05, 0, 0.53, 0, C.gold, { seg: 14, dry: true });
      m.cyl(0.09, 0.09, 0.01, 0, 0.577, 0, 0x8fd4f5, { seg: 12, glow: -0.3 });
      m.ring(0.078, 0.014, 0, 0.24, 0, C.gold, { seg: 14, sides: 4, dry: true });
      m.cyl(0.02, 0.02, 0.2, 0.1, 0.05, 0, C.gold, { seg: 7, dry: true });
    }, 0, 1, 0.82);
    m.box(0.3, 0.12, 0.2, -0.24, 0, -0.26, C.woodLight, { vary: 0.05, ry: 0.4 });
  },
};

const balloon: Model = {
  draw: (m) => {
    m.cyl(0.56, 0.56, 0.05, 0, 0, 0, C.woodLight, { seg: 18 });
    m.ring(0.56, 0.03, 0, 0.05, 0, C.woodDark, { seg: 18, sides: 5 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; m.cyl(0.03, 0.03, 0.2, Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5, C.woodDark, { seg: 6 }); m.ball(0.09, 0.08, 0.09, Math.sin(a) * 0.72, 0.06, Math.cos(a) * 0.72, 0xd9b27a, { seg: 8, rings: 5, bump: 0.05 }); }
    m.box(0.3, 0.09, 0.16, 0, 0.04, 0.62, C.woodLight, { vary: 0.05 });
  },
  moving: [{
    at: [0, 0, 0],
    motion: "bob",
    rate: 1,
    draw: (m) => {
      const Y = 1.9;
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; m.rod([[Math.sin(a) * 0.5, 0.16, Math.cos(a) * 0.5], [Math.sin(a) * 0.24, Y, Math.cos(a) * 0.24]], 0.01, 0xd9c08c, { seg: 3, dry: true }); }
      // 바구니
      m.cyl(0.24, 0.29, 0.36, 0, Y, 0, 0xc48a4f, { seg: 12, flat: true, dry: true });
      for (let k = 0; k < 4; k++) m.ring(0.25 + k * 0.013, 0.013, 0, Y + 0.05 + k * 0.09, 0, k % 2 ? 0xa86f3a : 0xdfa869, { seg: 14, sides: 4, dry: true });
      m.ring(0.295, 0.028, 0, Y + 0.37, 0, 0x8a4b3a, { seg: 14, sides: 5, dry: true });
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; m.ball(0.055, 0.075, 0.055, Math.sin(a) * 0.32, Y + 0.16, Math.cos(a) * 0.32, 0xe9d2a4, { seg: 7, rings: 5, dry: true }); m.rod([[Math.sin(a) * 0.28, Y + 0.38, Math.cos(a) * 0.28], [Math.sin(a) * 0.36, Y + 1.0, Math.cos(a) * 0.36]], 0.009, 0x8a6b4a, { seg: 3, dry: true }); }
      m.cyl(0.06, 0.05, 0.1, 0, Y + 0.72, 0, C.steel, { seg: 8, dry: true });
      m.ball(0.045, 0.1, 0.045, 0, Y + 0.9, 0, 0xffa53c, { seg: 7, rings: 6, glow: -1 });
      // 풍선: 열두 폭을 이어 붙였다
      const prof: [number, number][] = [[0.34, 0], [0.62, 0.3], [0.9, 0.72], [1.02, 1.16], [0.94, 1.6], [0.66, 1.96], [0.3, 2.14], [0, 2.18]];
      const colors = [0xef6a5a, 0xfff1d6, 0xf5b84a, 0xfff1d6, 0x5fb3c9, 0xfff1d6];
      const n = 24;
      for (let i = 0; i < n; i++) {
        const [a0, a1] = [(i / n) * TAU, ((i + 1) / n) * TAU];
        for (let j = 0; j + 1 < prof.length; j++) {
          const [r0, y0] = prof[j];
          const [r1, y1] = prof[j + 1];
          const P = (a: number, r: number, y: number) => [Math.sin(a) * r, Y + 1.0 + y, Math.cos(a) * r];
          m.sheet(P(a0, r0, y0), P(a1, r0, y0), P(a1, r1, y1), P(a0, r1, y1), shade(colors[Math.floor(i / 2) % 6], i % 2 ? -0.03 : 0.02), { glow: 0.12 });
        }
      }
      m.ring(0.35, 0.03, 0, Y + 1.0, 0, 0x8a4b3a, { seg: 20, sides: 5, dry: true });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const P = (da: number, y: number, r: number): [number, number, number] => [Math.sin(a + da) * r, Y + 1.0 + y, Math.cos(a + da) * r]; m.sheet(P(-0.13, 1.18, 1.035), P(0, 0.98, 1.03), P(0.13, 1.18, 1.035), P(0, 1.18, 1.04), i % 2 ? 0xef6a5a : C.yellow, DRY); }
    },
  }],
};

export const DECO: Record<string, Model> = {
  log,
  signpost,
  "deco-flowers": flowers,
  "deco-fence": fence,
  "deco-bench": bench,
  "deco-lamp": lamp,
  "deco-swing": swing,
  "deco-pond": pond,
  "deco-telescope": telescope,
  "deco-balloon": balloon,
};
