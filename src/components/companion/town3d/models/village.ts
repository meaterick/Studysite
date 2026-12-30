import { shade, type Mesher } from "../mesher";
import { C, around, awning, barrel, chimney, crate, crenels, door, flag, flower, gable, gear, hangSign, hip, logZ, pane, patches, potted, pyramid, railing, shingles, sprout, stoneBase, timberBox, tuft, wallLamp } from "../parts";
import { banner, star } from "./homes";
import type { Model } from "./model";

const DRY = { dry: true } as const;
const TAU = Math.PI * 2;

/** 콩꼬투리 */
function pod(m: Mesher, x: number, y: number, z: number, s: number, color: number) {
  for (let i = 0; i < 3; i++) m.ball(0.03 * s, 0.036 * s, 0.026 * s, x, y - i * 0.045 * s, z, color, { seg: 6, rings: 4, dry: true });
}

const campfire: Model = {
  draw: (m) => {
    m.cyl(0.34, 0.33, 0.03, 0, 0, 0, 0x5a4a42, { seg: 14, dry: true });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      m.ball(0.1, 0.075, 0.085, Math.sin(a) * 0.37, 0.05, Math.cos(a) * 0.37, C.stone, { seg: 6, rings: 4, bump: 0.12, flat: true, vary: 0.13, ry: a });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      m.rod([[Math.sin(a) * 0.25, 0.03, Math.cos(a) * 0.25], [Math.sin(a) * -0.03, 0.36, Math.cos(a) * -0.03]], 0.042, i % 2 ? C.woodDark : C.woodDeep, { seg: 6, dry: true });
    }
    for (let i = 0; i < 7; i++) m.ball(0.05, 0.03, 0.05, m.range(-0.14, 0.14), 0.045, m.range(-0.14, 0.14), 0xff6a2a, { seg: 5, rings: 3, flat: true, glow: -1 });
    // 주전자를 건 삼발이
    m.ball(0.03, 0.03, 0.03, 0.44, 0.03, 0.2, C.stoneDark, { seg: 5, rings: 3 });
  },
  fire: [[0, 0.1, 0, 0.62]],
  smoke: [[0, 0.78, 0]],
  lights: [[0, 0, 3.0, 0xff9a3c, 1]],
};

const woodpile: Model = {
  draw: (m) => {
    for (const x of [-0.86, 0.36]) {
      m.box(0.08, 0.86, 0.08, x, 0, 0.18, C.woodDark, { vary: 0.05 });
      m.box(0.08, 0.98, 0.08, x, 0, -0.3, C.woodDark, { vary: 0.05 });
    }
    for (const z of [-0.26, 0.14]) m.box(1.3, 0.06, 0.07, -0.25, 0.02, z, C.woodDeep, DRY);
    const rows = [8, 7, 8, 7, 6];
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++) logZ(m, -0.25 + (i - (n - 1) / 2) * 0.143, 0.145 + r * 0.124, -0.06, m.range(0.5, 0.58), 0.069, { seg: 7 });
    });
    m.put(-0.25, 0, -0.06, () => shingles(m, { w: 1.5, len: 0.82, angle: 0.24, y: 0.86, z: 0.4, color: 0xa9784c, rows: 3, cols: 5 }));
    // 모탕과 도끼, 쪼갠 장작
    m.cyl(0.17, 0.16, 0.26, 0.72, 0, 0.12, C.wood, { seg: 10 });
    m.cyl(0.145, 0.145, 0.012, 0.72, 0.258, 0.12, C.woodLight, { seg: 10, dry: true });
    m.put(0.76, 0.27, 0.12, () => {
      m.rod([[0, 0.02, 0], [0.2, 0.4, 0.02]], 0.018, C.woodLight, { seg: 5, dry: true });
      m.box(0.17, 0.09, 0.035, 0.0, -0.01, 0, C.steel, { rz: 0.5, dry: true });
    });
    for (const [x, z, r] of [[0.56, 0.38, 0.4], [0.84, 0.4, -0.5], [0.7, -0.2, 1.1]] as const) m.prism(0.26, 0.07, 0.1, x, 0, z, C.woodLight, { ry: r, vary: 0.08 });
  },
};

const beanfield: Model = {
  draw: (m) => {
    for (let r = 0; r < 4; r++) {
      const z = -1.02 + r * 0.68;
      m.prism(2.66, 0.15, 0.52, 0, 0, z, C.soil, { vary: 0.06 });
      m.box(2.6, 0.05, 0.3, 0, 0.08, z, shade(C.soil, -0.1));
      for (let i = 0; i < 6; i++) {
        const x = -1.12 + i * 0.45 + m.range(-0.03, 0.03);
        const h = m.range(0.52, 0.66);
        m.rod([[x, 0.08, z], [x + m.range(-0.02, 0.02), h + 0.1, z]], 0.014, C.woodLight, { seg: 4 });
        const n = 7;
        for (let k = 0; k < n; k++) {
          const a = k * 2.2 + i;
          const y = 0.16 + (k / n) * (h - 0.04);
          const s = 1.15 - (k / n) * 0.45;
          m.ball(0.095 * s, 0.03, 0.075 * s, x + Math.sin(a) * 0.075 * s, y, z + Math.cos(a) * 0.075 * s, C.leaf, { seg: 6, rings: 3, flat: true, ry: a, rx: 0.5, vary: 0.13, sway: 0.03, swayFrom: 0.1 });
        }
        pod(m, x + 0.09, h * 0.62, z + 0.07, 1.1, 0x9ccc52);
        if (i % 2) pod(m, x - 0.08, h * 0.8, z + 0.05, 1, 0xb9d96a);
        else for (const q of [0.4, 0.85]) m.ball(0.022, 0.022, 0.022, x - 0.06, h * q + 0.1, z + 0.09, 0xfff0f6, { seg: 5, rings: 3, dry: true });
      }
      m.rod([[-1.2, 0.62, z], [1.24, 0.62, z]], 0.009, 0xd9c08c, { seg: 3, dry: true });
    }
    // 허수아비
    m.put(1.16, 0, -1.2, () => {
      m.box(0.05, 0.95, 0.05, 0, 0, 0, C.woodDark, DRY);
      m.box(0.62, 0.045, 0.045, 0, 0.62, 0, C.woodDark, DRY);
      m.block(0.3, 0.34, 0.16, 0, 0.36, 0, 0x5f8fc4, { b: 0.05, dry: true });
      for (const s of [-1, 1]) {
        m.box(0.2, 0.11, 0.12, s * 0.2, 0.585, 0, 0x5f8fc4, { dry: true, rz: s * -0.06 });
        for (let i = 0; i < 4; i++) m.rod([[s * 0.29, 0.63, 0], [s * 0.38, 0.6 + (i - 1.5) * 0.03, (i % 2 ? 1 : -1) * 0.03]], 0.008, C.straw, { seg: 3, dry: true });
      }
      m.ball(0.13, 0.13, 0.12, 0, 0.86, 0, 0xf3dcae, { seg: 9, rings: 7, dry: true });
      for (const s of [-1, 1]) m.ball(0.018, 0.022, 0.01, s * 0.045, 0.88, 0.115, 0x3b2a22, { seg: 5, rings: 3, dry: true });
      m.cyl(0.24, 0.22, 0.025, 0, 0.94, 0, C.straw, { seg: 12 });
      m.cyl(0.13, 0.09, 0.13, 0, 0.955, 0, C.straw, { seg: 10 });
      m.cyl(0.135, 0.13, 0.035, 0, 0.965, 0, C.red, { seg: 10, dry: true });
    }, -0.5);
    // 물뿌리개
    m.put(-1.24, 0, 1.36, () => {
      m.cyl(0.085, 0.08, 0.15, 0, 0, 0, 0x6fa8c8, { seg: 10 });
      m.rod([[0.07, 0.05, 0], [0.2, 0.17, 0]], 0.018, 0x6fa8c8, { seg: 5 });
      m.cyl(0.02, 0.045, 0.035, 0.2, 0.165, 0, 0x5b93b4, { seg: 7, rz: -0.8 });
      m.ring(0.07, 0.012, -0.05, 0.15, 0, 0x5b93b4, { rx: Math.PI / 2, seg: 9, sides: 4 });
    }, 0.6);
  },
};

const well: Model = {
  draw: (m) => {
    for (let r = 0; r < 3; r++) {
      const n = 13;
      for (let i = 0; i < n; i++) {
        const a = ((i + (r % 2) * 0.5) / n) * TAU;
        m.block(0.25, 0.155, 0.17, Math.sin(a) * 0.46, r * 0.155, Math.cos(a) * 0.46, C.stone, { ry: a, b: 0.03, vary: 0.13 });
      }
    }
    m.ring(0.46, 0.085, 0, 0.49, 0, C.stoneLight, { seg: 22, sides: 6, flat: true });
    m.cyl(0.4, 0.4, 0.02, 0, 0.3, 0, 0x2f6f8c, { seg: 18, dry: true });
    for (const s of [-1, 1]) {
      m.box(0.09, 1.28, 0.1, s * 0.56, 0, 0, C.woodDark, { vary: 0.05 });
      m.box(0.06, 0.3, 0.06, s * 0.46, 1.02, 0, C.woodDark, { rz: s * 0.7, dry: true });
    }
    m.cyl(0.055, 0.055, 1.12, -0.56, 1.06, 0, C.wood, { rz: -Math.PI / 2, seg: 8, dry: true });
    m.ring(0.07, 0.02, 0, 1.06, 0, 0xd9c08c, { rz: Math.PI / 2, seg: 10, sides: 4, dry: true });
    m.put(0, 0, 0, () => gable(m, { w: 1.24, d: 0.78, y: 1.26, h: 0.42, color: C.brick, wall: C.woodLight, rows: 3, cols: 6, over: 0.14, side: 0.1, trim: C.woodDark }));
    // 손잡이, 두레박
    m.rod([[0.62, 1.06, 0], [0.74, 1.06, 0], [0.74, 0.9, 0.05], [0.84, 0.9, 0.05]], 0.02, C.ironDark, { seg: 5, dry: true });
    m.rod([[0.05, 1.02, 0], [0.05, 0.78, 0]], 0.01, 0xd9c08c, { seg: 4, dry: true });
    const bucket = (x: number, y: number, z: number) => {
      m.cyl(0.085, 0.11, 0.17, x, y, z, C.wood, { seg: 10, vary: 0.05 });
      m.cyl(0.095, 0.095, 0.01, x, y + 0.15, z, 0x7fd0e2, { seg: 10, dry: true });
      m.ring(0.1, 0.01, x, y + 0.05, z, C.ironDark, { seg: 10, sides: 4, dry: true });
      m.ring(0.1, 0.01, x, y + 0.16, z, C.ironDark, { rx: Math.PI / 2, rz: Math.PI / 2, arc: Math.PI, seg: 8, sides: 4, dry: true });
    };
    bucket(0.05, 0.6, 0);
    bucket(0.72, 0, 0.56);
    for (let i = 0; i < 6; i++) {
      const a = 2.4 + i * 0.35;
      m.block(0.26, 0.05, 0.2, Math.sin(a) * 0.78, 0, Math.cos(a) * 0.78, C.stoneLight, { ry: a + 0.3, b: 0.02, vary: 0.08 });
    }
    tuft(m, -0.62, 0.42, 0.8, C.leaf);
  },
  pools: [[0, 0, 0.39, 0.39, 0.33]],
};

const noticeboard: Model = {
  draw: (m) => {
    for (const s of [-1, 1]) {
      m.box(0.09, 1.1, 0.09, s * 0.66, 0, 0, C.woodDark, { vary: 0.05 });
      m.ball(0.1, 0.06, 0.1, s * 0.66, 0.03, 0, C.stone, { seg: 7, rings: 4, bump: 0.1, flat: true, vary: 0.1 });
    }
    m.block(1.34, 0.72, 0.07, 0, 0.34, 0, C.wood, { b: 0.02, dry: true });
    m.box(1.2, 0.6, 0.02, 0, 0.4, 0.036, 0xd9ab72, DRY);
    gable(m, { w: 1.4, d: 0.16, y: 1.12, h: 0.12, color: 0x6a9c6a, wall: C.woodLight, rows: 1, cols: 7, over: 0.09, side: 0.08, trim: C.woodDark });
    const papers: [number, number, number, number, number, number][] = [
      [-0.42, 0.52, 0.24, 0.3, 0xfffaf0, 0.06], [-0.12, 0.6, 0.22, 0.2, 0xffe08a, -0.08], [0.16, 0.5, 0.2, 0.28, 0xffc9d2, 0.05], [0.42, 0.62, 0.22, 0.24, 0xfffaf0, -0.04], [-0.1, 0.44, 0.18, 0.12, 0xbfe3f2, 0.1], [0.42, 0.45, 0.2, 0.13, 0xd6ecb4, 0.07],
    ];
    for (const [x, y, w, h, c, r] of papers) {
      m.box(w, h, 0.012, x, y, 0.052, c, { ...DRY, rz: r });
      for (let k = 0; k < Math.floor(h / 0.055) - 1; k++) m.box(w * 0.68, 0.014, 0.006, x - Math.sin(r) * k * 0.05, y + h - 0.075 - k * 0.055, 0.06, 0xb9a58c, { ...DRY, rz: r });
      m.ball(0.018, 0.018, 0.018, x, y + h - 0.02, 0.066, C.red, { seg: 6, rings: 4, dry: true });
    }
    m.put(0.86, 0, 0.12, () => { m.box(0.05, 0.42, 0.05, 0, 0, 0, C.woodDark, DRY); wallLamp(m, 0, 0.4, -0.06); });
    for (let i = 0; i < 4; i++) flower(m, -0.62 + i * 0.09, 0.24 + m.range(-0.04, 0.06), m.range(0.12, 0.2), [0xffd45e, 0xff8fa3][i % 2]);
    tuft(m, 0.5, 0.2, 0.7, C.leaf);
  },
  lights: [[0.6, 0.4, 1.4, 0xffb35c]],
};

const loaf = (m: Mesher, x: number, y: number, z: number, s: number, ry = 0) => {
  m.put(x, y, z, () => {
    m.ball(0.12, 0.055, 0.055, 0, 0.045, 0, 0xd99a50, { seg: 8, rings: 5, dry: true, vary: 0.07 });
    for (const k of [-0.05, 0, 0.05]) m.box(0.014, 0.012, 0.075, k, 0.092, 0, 0xf6dba6, { ...DRY, ry: 0.5 });
  }, ry, s);
};

const bakery: Model = {
  draw: (m) => {
    const roof = 0xa9623f;
    stoneBase(m, 2.24, 1.66, 0.22);
    m.box(2.18, 1.24, 1.6, 0, 0.2, 0, 0xfbe3b3, { ...DRY, from: 0xe9c88f });
    around(m, 2.18, 1.6, (len, half) => {
      patches(m, len, 1.0, 0.3, half + 0.004, C.brick, 5);
      m.box(len + 0.04, 0.08, 0.05, 0, 1.38, half + 0.015, C.woodDark, DRY);
    });
    hip(m, { w: 2.18, d: 1.6, y: 1.44, h: 0.86, color: roof, rows: 5, cols: 9, over: 0.18 });
    // 큰 화덕 굴뚝
    m.put(1.02, 0, -0.3, () => {
      m.lathe([[0.52, 0], [0.54, 0.3], [0.46, 0.62], [0.27, 0.86], [0.22, 0.95]], 0, 0, 0, C.brick, { seg: 14, vary: 0.03, flat: true });
      for (let i = 0; i < 26; i++) {
        const a = m.rnd() * TAU;
        const y = 0.08 + m.rnd() * 0.55;
        const r = y < 0.35 ? 0.535 : 0.5 - (y - 0.35) * 0.34;
        m.box(0.15, 0.07, 0.03, Math.sin(a) * r, y, Math.cos(a) * r, C.brick, { ry: a, vary: 0.2, dry: true });
      }
      chimney(m, 0, 0.9, 0, 1.75, { w: 0.4 });
      m.cyl(0.17, 0.17, 0.05, 0, 0.3, 0.5, 0x3a2620, { rx: Math.PI / 2, seg: 12, glow: -0.001 });
      m.ball(0.11, 0.08, 0.03, 0, 0.27, 0.545, 0xff7a2e, { seg: 8, rings: 5, glow: -1 });
    });
    // 진열창
    m.put(0.34, 0, 0.8, () => {
      m.box(1.0, 0.4, 0.2, 0, 0, 0.02, C.wood, { ...DRY, vary: 0.03 });
      m.box(0.96, 0.56, 0.05, 0, 0.42, 0.01, 0xf3d9a4, { glow: 0.55 });
      m.box(1.08, 0.05, 0.3, 0, 0.4, 0.09, C.woodLight, DRY);
      m.box(0.96, 0.03, 0.12, 0, 0.7, 0.07, C.woodLight, DRY);
      for (const x of [-0.5, 0.5]) m.box(0.06, 0.62, 0.08, x, 0.42, 0.04, C.white, DRY);
      m.box(1.08, 0.07, 0.09, 0, 1.0, 0.04, C.white, DRY);
      for (let i = 0; i < 4; i++) loaf(m, -0.36 + i * 0.24, 0.45, 0.13, 0.85, 0.2 * (i % 2 ? 1 : -1));
      for (let i = 0; i < 5; i++) m.ball(0.06, 0.045, 0.05, -0.36 + i * 0.18, 0.765, 0.08, [0xc98144, 0xe8b066, 0xf2d9a0][i % 3], { seg: 7, rings: 5, dry: true });
      m.put(0, 0, 0.05, () => awning(m, 1.3, 0.5, 1.26, 0, C.red, C.white, { stripes: 7 }));
    });
    door(m, -0.66, 0.16, 0.81, { h: 0.72, w: 0.46, arch: true, color: 0x8a5a3a, frame: C.stoneLight });
    m.box(0.22, 0.24, 0.02, -0.66, 0.62, 0.86, C.glass, { glow: 1 });
    for (const s of [-1]) m.put(0, 0, 0, () => pane(m, 0, 0.56, 1.1, 0.46, 0.46, { shutter: 0x8a5a3a, box: true }), (s * Math.PI) / 2);
    m.put(0, 0, 0, () => pane(m, 0.4, 0.56, 0.81, 0.4, 0.42, {}), Math.PI);
    // 지붕 위 큰 빵 간판
    m.put(-0.3, 1.6, 0.86, () => {
      m.box(0.7, 0.05, 0.08, 0, 0.02, 0, C.woodDark, DRY);
      loaf(m, 0, 0.05, 0, 2.9);
      sprout(m, 0, 0.5, 0, 0.9);
    });
    // 밀가루 자루와 바게트 바구니
    for (const [x, z, s] of [[-1.16, 0.98, 1], [-1.3, 0.72, 0.86]] as const) {
      m.ball(0.14 * s, 0.17 * s, 0.12 * s, x, 0.15 * s, z, 0xf2e6cf, { seg: 9, rings: 6, bump: 0.05, vary: 0.03 });
      m.cyl(0.05 * s, 0.075 * s, 0.07 * s, x, 0.3 * s, z, 0xe3d2b0, { seg: 8, dry: true });
      m.ring(0.05 * s, 0.014, x, 0.305 * s, z, C.red, { seg: 8, sides: 4, dry: true });
    }
    m.cyl(0.12, 0.15, 0.24, 0.98, 0, 1.2, 0xc9995f, { seg: 11, vary: 0.05 });
    for (let i = 0; i < 6; i++) m.rod([[0.98 + Math.sin(i) * 0.05, 0.1, 1.2 + Math.cos(i) * 0.05], [0.98 + Math.sin(i) * 0.13, 0.48 + (i % 3) * 0.03, 1.2 + Math.cos(i) * 0.12]], 0.032, 0xdca05a, { seg: 6, dry: true, vary: 0.08 });
  },
  smoke: [[1.02, 2.95, -0.3]],
  lights: [[0.3, 1.35, 2.0, 0xffb35c], [1.0, 0.6, 1.0, 0xff8a3c]],
};

/** 가판대: 줄무늬 천막 아래 과일이나 채소 */
function stall(cloth: number, goods: "fruit" | "vegetable"): Model {
  return {
    draw: (m) => {
      for (const x of [-0.8, 0.8]) {
        m.box(0.07, 1.22, 0.07, x, 0, 0.42, C.white, { vary: 0.03 });
        m.box(0.07, 1.5, 0.07, x, 0, -0.46, C.white, { vary: 0.03 });
      }
      m.put(0, 0, -0.52, () => awning(m, 1.84, 1.16, 1.58, 0, cloth, C.white, { stripes: 9, drop: 0.4, hang: 0.16 }));
      m.sheet([-0.92, 1.14, -0.6], [0.92, 1.14, -0.6], [0.92, 1.58, -0.52], [-0.92, 1.58, -0.52], shade(cloth, -0.1), DRY);
      // 진열대
      m.box(1.66, 0.46, 0.62, 0, 0, 0.1, C.wood, { ...DRY, from: C.woodDark });
      for (let i = 0; i < 9; i++) m.box(0.165, 0.4, 0.02, -0.735 + i * 0.184, 0.03, 0.42, C.woodLight, { ...DRY, vary: 0.09 });
      m.box(1.76, 0.05, 0.74, 0, 0.45, 0.12, C.woodLight, DRY);
      // 앞으로 기운 상자 셋
      const boxes = goods === "fruit" ? [0xe2453c, 0xf59a34, 0x8b5fc0] : [0xef8432, 0x7fbf4f, 0xf3d24e];
      for (let b = 0; b < 3; b++) {
        m.put(-0.54 + b * 0.54, 0.52, 0.2, () => {
          m.box(0.48, 0.09, 0.44, 0, 0, 0, C.wood, { ...DRY, vary: 0.05 });
          for (const s of [-1, 1]) m.box(0.03, 0.14, 0.44, s * 0.235, 0, 0, C.woodDark, DRY);
          for (const s of [-1, 1]) m.box(0.48, 0.14, 0.03, 0, 0, s * 0.21, C.woodDark, DRY);
          if (goods === "fruit" && b === 2) {
            for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) m.ball(0.036, 0.036, 0.036, -0.15 + (k % 2) * 0.24 + m.range(-0.05, 0.05), 0.12 + m.range(0, 0.07), -0.1 + Math.floor(k / 2) * 0.2 + m.range(-0.05, 0.05), boxes[b], { seg: 6, rings: 4, dry: true, vary: 0.12 });
          } else if (goods === "vegetable" && b === 0) {
            for (let i = 0; i < 6; i++) {
              m.cyl(0.012, 0.042, 0.24, -0.17 + i * 0.068, 0.13, 0.13, boxes[b], { seg: 7, rx: -Math.PI / 2, dry: true, vary: 0.08 });
              m.ball(0.03, 0.03, 0.06, -0.17 + i * 0.068, 0.15, -0.14, C.leaf, { seg: 5, rings: 3, flat: true, dry: true, vary: 0.12 });
            }
          } else {
            for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
              const r = goods === "vegetable" && b === 1 ? 0.075 : 0.06;
              m.ball(r, r * 0.94, r, -0.165 + i * 0.11, 0.13 + (j === 1 ? 0.02 : 0), -0.12 + j * 0.12, boxes[b], { seg: 7, rings: 5, dry: true, vary: 0.1, flat: goods === "vegetable" && b === 1 });
              if (goods === "fruit" && b === 0) m.box(0.01, 0.03, 0.01, -0.165 + i * 0.11, 0.185 + (j === 1 ? 0.02 : 0), -0.12 + j * 0.12, C.woodDark, DRY);
            }
          }
        }, 0, 1, 0.34);
      }
      // 매단 등과 가격표
      for (const x of [-0.5, 0.5]) {
        m.rod([[x, 1.24, 0.3], [x, 1.08, 0.3]], 0.006, C.ironDark, { seg: 3, dry: true });
        m.ball(0.065, 0.075, 0.065, x, 1.02, 0.3, 0xffdf9a, { seg: 8, rings: 6, glow: 0.9 });
      }
      m.box(0.2, 0.12, 0.015, 0, 0.36, 0.44, C.white, { ...DRY, rz: 0.05 });
      m.ball(0.032, 0.032, 0.008, 0, 0.42, 0.45, boxes[0], { seg: 7, rings: 4, dry: true });
      // 옆에 놓은 상자와 바구니
      if (goods === "fruit") {
        crate(m, 0.66, 0.74, 0.9, { ry: -0.25, fill: 0xe2453c });
        crate(m, -0.7, 0.72, 0.8, { ry: 0.3, fill: 0xf7c64a });
      } else {
        for (const [x, z, s] of [[0.66, 0.74, 1.2], [0.42, 0.84, 0.8], [0.84, 0.52, 0.75]] as const) {
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU;
            m.ball(0.075 * s, 0.09 * s, 0.075 * s, x + Math.sin(a) * 0.055 * s, 0.085 * s, z + Math.cos(a) * 0.055 * s, 0xf08a2c, { seg: 6, rings: 5, vary: 0.05 });
          }
          m.rod([[x, 0.15 * s, z], [x + 0.02, 0.22 * s, z + 0.01]], 0.016 * s, C.leafDark, { seg: 5, dry: true });
        }
        crate(m, -0.7, 0.72, 0.85, { ry: 0.3, fill: 0x7fbf4f });
      }
    },
    lights: [[0, 0.7, 1.7, 0xffb35c]],
  };
}

const bridge: Model = {
  draw: (m) => {
    // 물가 조약돌
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      const k = m.range(0.96, 1.06);
      const x = Math.sin(a) * 1.12 * k;
      const z = Math.cos(a) * 0.94 * k;
      m.ball(0.12, 0.07, 0.1, x, 0.02, z, C.stone, { seg: 6, rings: 4, bump: 0.12, flat: true, vary: 0.15, ry: a });
    }
    // 무지개다리: 디딤돌과 난간
    const n = 12;
    const H = (x: number) => 0.62 * (1 - (x / 1.9) * (x / 1.9));
    for (let i = 0; i < n; i++) {
      const x0 = -1.86 + (i * 3.72) / n;
      const x1 = x0 + 3.72 / n;
      const [y0, y1] = [H(x0), H(x1)];
      const under = (x: number) => Math.max(0, 0.46 * (1 - (x / 1.22) * (x / 1.22)));
      const [u0, u1] = [Math.abs(x0) < 1.22 ? under(x0) : 0, Math.abs(x1) < 1.22 ? under(x1) : 0];
      const c = shade(C.stoneLight, m.range(-0.1, 0.04));
      m.face([x0, y0, 0.5], [x1, y1, 0.5], [x1, y1, -0.5], [x0, y0, -0.5], c);
      for (const s of [-1, 1]) {
        const w = 0.52;
        const a = [x0, u0, s * w], b = [x1, u1, s * w], d = [x1, y1 + 0.04, s * w], e = [x0, y0 + 0.04, s * w];
        if (s > 0) m.face(a, b, d, e, shade(C.stone, m.range(-0.12, 0.05)));
        else m.face(b, a, e, d, shade(C.stone, m.range(-0.12, 0.05)));
        // 난간돌
        const ry = Math.atan2(y1 - y0, x1 - x0);
        m.block(0.33, 0.16, 0.13, (x0 + x1) / 2, (y0 + y1) / 2 + 0.02, s * 0.5, C.stone, { rz: ry, b: 0.03, vary: 0.1 });
        m.block(0.35, 0.05, 0.17, (x0 + x1) / 2 - Math.sin(ry) * 0.16, (y0 + y1) / 2 + 0.17, s * 0.5, C.stoneLight, { rz: ry, b: 0.015, vary: 0.05 });
      }
      m.face([x0, u0, -0.5], [x1, u1, -0.5], [x1, u1, 0.5], [x0, u0, 0.5], shade(C.stoneDark, -0.2), DRY);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      m.block(0.2, 0.42, 0.2, sx * 1.84, 0, sz * 0.5, C.stoneLight, { b: 0.03 });
      m.ball(0.09, 0.09, 0.09, sx * 1.84, 0.5, sz * 0.5, C.stoneLight, { seg: 9, rings: 6 });
    }
    // 갈대와 수련잎
    for (const [x, z] of [[-0.95, 0.72], [0.98, -0.66], [0.82, 0.78]] as const) {
      for (let i = 0; i < 5; i++) {
        const px = x + m.range(-0.1, 0.1);
        const pz = z + m.range(-0.08, 0.08);
        const h = m.range(0.34, 0.5);
        m.rod([[px, 0, pz], [px + m.range(-0.04, 0.04), h, pz]], 0.012, C.leafDark, { seg: 4, sway: 0.08, swayFrom: 0 });
        if (i % 2) m.cyl(0.024, 0.024, 0.1, px, h - 0.02, pz, 0x8a5a34, { seg: 6, sway: 0.08, swayFrom: 0 });
      }
    }
    for (const [x, z, s] of [[0.3, 0.7, 1], [-0.34, 0.78, 0.8], [0.5, -0.72, 0.9]] as const) m.cyl(0.1 * s, 0.1 * s, 0.012, x, 0.022, z, C.leaf, { seg: 9, dry: true, vary: 0.1 });
  },
  pools: [[0, 0, 1.16, 0.97, 0.014]],
};

const windmill: Model = {
  draw: (m) => {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) {
      const a = ((i + (r % 2) * 0.5) / 18) * TAU;
      m.block(0.37, 0.19, 0.16, Math.sin(a) * (1.0 - r * 0.02), r * 0.19, Math.cos(a) * (1.0 - r * 0.02), C.stone, { ry: a, b: 0.035, vary: 0.13 });
    }
    m.cyl(0.98, 0.62, 2.1, 0, 0.5, 0, 0xfbf0dc, { seg: 20, dry: true, from: 0xe6d3b2 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39;
      m.rod([[Math.sin(a) * 0.985, 0.5, Math.cos(a) * 0.985], [Math.sin(a) * 0.635, 2.6, Math.cos(a) * 0.635]], 0.04, C.woodDark, { seg: 5, dry: true });
    }
    m.ring(0.87, 0.045, 0, 1.24, 0, C.woodDark, { seg: 20, sides: 4, dry: true });
    m.ring(0.64, 0.06, 0, 2.58, 0, C.woodDark, { seg: 18, sides: 5, dry: true });
    // 둘레 난간
    m.cyl(1.14, 1.14, 0.06, 0, 1.2, 0, C.wood, { seg: 20 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      m.box(0.035, 0.26, 0.035, Math.sin(a) * 1.09, 1.26, Math.cos(a) * 1.09, C.white, { ry: a, dry: true });
      if (i % 2) m.rod([[Math.sin(a) * 0.92, 0.9, Math.cos(a) * 0.92], [Math.sin(a) * 1.08, 1.2, Math.cos(a) * 1.08]], 0.03, C.woodDark, { seg: 4, dry: true });
    }
    m.ring(1.09, 0.026, 0, 1.53, 0, C.white, { seg: 20, sides: 4 });
    // 지붕 모자와 축
    m.lathe([[0.74, 0], [0.72, 0.1], [0.6, 0.36], [0.36, 0.62], [0.12, 0.76], [0, 0.8]], 0, 2.6, 0, C.brick, { seg: 16, flat: true, vary: 0.05 });
    m.ring(0.74, 0.04, 0, 2.62, 0, shade(C.brick, -0.2), { seg: 18, sides: 5, dry: true });
    m.ball(0.06, 0.08, 0.06, 0, 3.44, 0, C.gold, { seg: 7, rings: 5 });
    m.cyl(0.13, 0.1, 0.55, 0, 2.84, 0.44, C.woodDark, { rx: Math.PI / 2, seg: 9, dry: true });
    door(m, 0, 0.12, 0.98, { h: 0.62, w: 0.46, arch: true, color: 0x4f8a8b, frame: C.stoneLight });
    for (const [a, y] of [[0, 1.86], [1.9, 0.86], [-1.9, 0.86], [Math.PI, 1.86]] as const) m.put(0, 0, 0, () => pane(m, 0, y, y > 1.5 ? 0.76 : 0.92, 0.24, 0.28, { arch: true, frame: C.woodDark, bars: false }), a);
    // 밀가루 자루, 수레바퀴
    for (const [x, z] of [[0.86, 0.98], [1.08, 0.78]] as const) {
      m.ball(0.15, 0.17, 0.13, x, 0.15, z, 0xf2e6cf, { seg: 9, rings: 6, bump: 0.05, vary: 0.04 });
      m.cyl(0.05, 0.08, 0.07, x, 0.3, z, 0xe3d2b0, { seg: 8, dry: true });
    }
    m.put(-0.9, 0.3, 0.98, () => { m.ring(0.26, 0.03, 0, 0, 0, C.woodDark, { rx: Math.PI / 2, seg: 14, sides: 5 }); for (let i = 0; i < 4; i++) m.put(0, 0, 0, () => m.box(0.03, 0.5, 0.03, 0, -0.25, 0, C.wood), 0, 1, 0, (i * Math.PI) / 4); m.cyl(0.05, 0.05, 0.08, 0, 0, -0.04, C.woodDark, { rx: Math.PI / 2, seg: 8 }); }, 0.7, 1, -0.2);
  },
  moving: [{
    at: [0, 2.84, 1.02],
    motion: "spin",
    rate: 0.7,
    draw: (m) => {
      m.cyl(0.12, 0.1, 0.12, 0, 0, -0.04, C.woodDeep, { rx: Math.PI / 2, seg: 10, dry: true });
      m.ball(0.07, 0.07, 0.05, 0, 0, 0.1, C.gold, { seg: 8, rings: 5, dry: true });
      for (let i = 0; i < 4; i++) {
        m.put(0, 0, 0, () => {
          m.box(0.055, 1.52, 0.045, 0, 0.06, 0, C.woodDark, DRY);
          for (let k = 0; k < 6; k++) m.box(0.36, 0.028, 0.028, 0.17, 0.36 + k * 0.225, 0.012, C.wood, DRY);
          m.box(0.03, 1.2, 0.028, 0.34, 0.34, 0.012, C.wood, DRY);
          m.sheet([0.03, 0.36, 0.02], [0.33, 0.36, 0.05], [0.33, 1.5, 0.05], [0.03, 1.5, 0.02], 0xfffaf0, DRY);
          m.sheet([0.03, 1.27, 0.03], [0.33, 1.27, 0.06], [0.33, 1.5, 0.06], [0.03, 1.5, 0.03], C.red, DRY);
        }, 0, 1, 0, (i * Math.PI) / 2);
      }
    },
  }],
  lights: [[0, 1.3, 1.5, 0xffb35c]],
};

const postoffice: Model = {
  draw: (m) => {
    const roof = 0x486a9a;
    stoneBase(m, 2.3, 1.62, 0.22, { color: C.stoneLight });
    m.box(2.24, 1.32, 1.56, 0, 0.2, 0, 0xd9654e, { ...DRY, from: 0xb84f3d });
    around(m, 2.24, 1.56, (len, half) => {
      patches(m, len, 1.15, 0.28, half + 0.004, 0xe88a70, 12);
      patches(m, len, 1.15, 0.28, half + 0.006, 0xbd5542, 9);
      m.box(len + 0.08, 0.11, 0.08, 0, 1.44, half + 0.025, C.white, DRY);
      for (const s of [-1, 1]) m.box(0.12, 1.24, 0.05, s * (len / 2 - 0.05), 0.2, half + 0.012, C.white, DRY);
    });
    hip(m, { w: 2.24, d: 1.56, y: 1.54, h: 0.78, color: roof, rows: 4, cols: 9, over: 0.2 });
    // 앞 박공과 봉투
    m.put(0, 0, 0.8, () => {
      m.box(1.0, 1.34, 0.22, 0, 0.2, 0, C.cream, DRY);
      m.put(0, 0, 0, () => gable(m, { w: 0.5, d: 1.0, y: 1.54, h: 0.5, color: roof, wall: C.cream, rows: 3, cols: 2, side: 0.08, over: 0.1, trim: C.white }), Math.PI / 2);
      m.put(0, 1.2, 0.13, () => {
        m.box(0.5, 0.32, 0.03, 0, 0, 0, C.white, DRY);
        m.plate([[-0.25, 0.32], [0, 0.13], [0.25, 0.32]], 0.02, 0, 0, 0.022, 0xf0dcc0, DRY);
        m.rod([[-0.25, 0.32, 0.03], [0, 0.13, 0.035], [0.25, 0.32, 0.03]], 0.012, C.red, { seg: 4, dry: true });
        m.ball(0.04, 0.04, 0.015, 0, 0.13, 0.04, C.red, { seg: 8, rings: 5, dry: true });
      });
      door(m, 0, 0.1, 0.12, { h: 0.76, w: 0.54, color: 0x3f6f9e, frame: C.white });
      m.box(0.36, 0.3, 0.02, 0, 0.5, 0.175, C.glass, { glow: 1 });
    });
    for (const x of [-0.8, 0.8]) pane(m, x, 0.56, 0.79, 0.36, 0.56, { arch: true, box: true });
    for (const s of [-1, 1]) m.put(0, 0, 0, () => { for (const x of [-0.36, 0.36]) pane(m, x, 0.56, 1.13, 0.34, 0.56, { arch: true }); }, (s * Math.PI) / 2);
    // 빨간 우체통
    m.put(-0.98, 0, 1.2, () => {
      m.cyl(0.13, 0.13, 0.05, 0, 0, 0, C.ironDark, { seg: 12 });
      m.cyl(0.11, 0.11, 0.42, 0, 0.05, 0, C.red, { seg: 14 });
      m.cyl(0.125, 0.125, 0.04, 0, 0.46, 0, shade(C.red, -0.12), { seg: 14 });
      m.ball(0.115, 0.06, 0.115, 0, 0.5, 0, C.red, { seg: 12, rings: 6 });
      m.box(0.12, 0.022, 0.02, 0, 0.38, 0.105, 0x3a2620, DRY);
      m.box(0.1, 0.09, 0.012, 0, 0.23, 0.108, C.white, DRY);
    });
    // 소포
    for (const [x, y, z, s, c, r] of [[1.0, 0, 1.14, 1, 0xcf9d63, 0.2], [1.22, 0, 0.9, 0.8, 0xdcb27c, -0.3], [1.02, 0.26, 1.12, 0.72, 0xe3bd8a, -0.1]] as const) {
      m.put(x, y, z, () => {
        m.block(0.32 * s, 0.26 * s, 0.28 * s, 0, 0, 0, c, { b: 0.015 });
        m.box(0.05 * s, 0.264 * s, 0.286 * s, 0, 0, 0, 0x9d5b4a, DRY);
        m.box(0.326 * s, 0.264 * s, 0.045 * s, 0, 0, 0, 0x9d5b4a, DRY);
      }, r);
    }
    flag(m, 1.02, 1.9, 0.3, 0.9, C.red, { size: 0.42 });
    chimney(m, -0.72, 1.8, -0.3, 0.62, { w: 0.28 });
    wallLamp(m, -0.42, 0.98, 0.92);
  },
  smoke: [[-0.72, 2.56, -0.3]],
  lights: [[0, 1.4, 1.8, 0xffb35c]],
};

const clocktower: Model = {
  draw: (m) => {
    const st = 0xcfc6b8;
    for (let i = 0; i < 3; i++) m.block(2.1 - i * 0.24, 0.12, 2.1 - i * 0.24, 0, i * 0.11, 0, C.stoneLight, { b: 0.03, vary: 0.03 });
    m.box(1.36, 2.3, 1.36, 0, 0.32, 0, st, { ...DRY, from: shade(st, -0.14) });
    around(m, 1.36, 1.36, (len, half) => {
      patches(m, len, 2.1, 0.4, half + 0.004, shade(st, -0.1), 22, { bw: 0.26, bh: 0.12 });
      for (const s of [-1, 1]) m.box(0.16, 2.3, 0.06, s * (len / 2 - 0.05), 0.32, half + 0.02, shade(st, 0.18), DRY);
      m.box(len + 0.16, 0.1, 0.1, 0, 1.5, half + 0.03, shade(st, 0.18), DRY);
      m.box(len + 0.26, 0.13, 0.16, 0, 2.6, half + 0.05, shade(st, 0.18), DRY);
      // 시계 얼굴
      m.cyl(0.5, 0.5, 0.06, 0, 2.04, half + 0.0, C.gold, { rx: Math.PI / 2, seg: 26, dry: true });
      m.cyl(0.44, 0.44, 0.03, 0, 2.04, half + 0.05, 0xfff6e0, { rx: Math.PI / 2, seg: 26, glow: 0.42 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const long = i % 3 === 0;
        m.box(long ? 0.035 : 0.02, long ? 0.09 : 0.05, 0.012, Math.sin(a) * 0.37, 2.04 + Math.cos(a) * 0.37 - (long ? 0.045 : 0.025) * Math.cos(a), half + 0.086, C.navy, { ...DRY, rz: -a });
      }
      pane(m, 0, 0.82, half + 0.005, 0.26, 0.4, { arch: true, frame: C.stoneLight, bars: false });
    });
    // 종루
    m.box(1.5, 0.08, 1.5, 0, 2.72, 0, shade(st, 0.1), {});
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(0.18, 0.72, 0.18, sx * 0.58, 2.8, sz * 0.58, shade(st, 0.18), DRY);
    around(m, 1.34, 1.34, (len, half) => { railing(m, 0, 2.8, half - 0.06, len - 0.2, { h: 0.2 }); m.box(len, 0.13, 0.14, 0, 3.42, half - 0.08, shade(st, 0.1), DRY); });
    m.lathe([[0.27, 0], [0.24, 0.05], [0.18, 0.2], [0.15, 0.32], [0.08, 0.38], [0, 0.4]], 0, 2.98, 0, C.gold, { seg: 16, dry: true });
    m.ball(0.05, 0.05, 0.05, 0, 2.97, 0, C.ironDark, { seg: 7, rings: 5, dry: true });
    m.put(0, 0, 0, () => pyramid(m, { w: 1.42, y: 3.56, h: 1.25, color: 0x3f8f87, rows: 6, cols: 6, over: 0.14 }));
    m.cyl(0.03, 0.02, 0.42, 0, 4.8, 0, C.gold, { seg: 6, dry: true });
    m.ball(0.075, 0.075, 0.075, 0, 4.92, 0, C.gold, { seg: 8, rings: 6 });
    m.put(0, 0.32, 0.69, () => { door(m, 0, 0, 0, { h: 0.42, w: 0.42, arch: true, color: 0x6d4a36, frame: C.stoneLight, step: false }); });
    for (const s of [-1, 1]) potted(m, s * 0.72, 0.92, 1, { y: 0.11, bloom: 0xff8fa3 });
  },
  moving: ([0, Math.PI / 2, Math.PI, -Math.PI / 2] as const).flatMap((ry) => {
    const at = [Math.sin(ry) * 0.785, 2.04, Math.cos(ry) * 0.785] as const;
    return [
      { at, ry, motion: "clock-h" as const, draw: (m: Mesher) => { m.box(0.05, 0.27, 0.014, 0, -0.04, 0, C.navy, DRY); m.cyl(0.04, 0.04, 0.02, 0, 0, -0.01, C.navy, { rx: Math.PI / 2, seg: 10, dry: true }); } },
      { at: [Math.sin(ry) * 0.8, 2.04, Math.cos(ry) * 0.8] as const, ry, motion: "clock-m" as const, draw: (m: Mesher) => { m.box(0.03, 0.39, 0.012, 0, -0.05, 0, C.navy, DRY); m.cyl(0.028, 0.028, 0.024, 0, 0, -0.01, C.gold, { rx: Math.PI / 2, seg: 10, dry: true }); } },
    ];
  }),
  lights: [[0, 1.2, 1.6, 0xffd08a]],
};

const forge: Model = {
  draw: (m) => {
    const roof = 0x4a5568;
    const st = 0x9b948b;
    // 돌집(오른쪽)과 앞이 트인 헛간(왼쪽)
    m.put(0.56, 0, -0.22, () => {
      m.box(1.36, 1.42, 1.76, 0, 0, 0, st, { ...DRY, from: shade(st, -0.2) });
      around(m, 1.36, 1.76, (len, half) => { patches(m, len, 1.3, 0.05, half + 0.004, shade(st, -0.15), 14, { bw: 0.27, bh: 0.13 }); patches(m, len, 1.3, 0.05, half + 0.006, shade(st, 0.16), 9, { bw: 0.24, bh: 0.12 }); });
      m.put(0, 0, 0, () => gable(m, { w: 1.76, d: 1.36, y: 1.4, h: 0.74, color: roof, wall: st, rows: 4, cols: 7, side: 0.14, over: 0.16, trim: C.woodDark }), Math.PI / 2);
      door(m, -0.28, 0.02, 0.89, { h: 0.72, w: 0.44, color: C.woodDark, frame: C.stoneLight });
      pane(m, 0.34, 0.56, 0.89, 0.3, 0.32, { frame: C.woodDark });
      m.put(0, 0, 0, () => pane(m, 0.1, 0.56, 0.69, 0.36, 0.36, { frame: C.woodDark }), Math.PI / 2);
      hangSign(m, 0.56, 1.2, 0.86, { w: 0.4, h: 0.34, color: C.woodDark, icon: (q) => { q.ring(0.085, 0.026, 0, 0.01, 0, C.steel, { rx: Math.PI / 2, rz: 2.4, arc: 4.6, seg: 11, sides: 4, dry: true }); } });
    });
    for (const [x, z] of [[-1.24, 0.6], [-1.24, -0.98]] as const) m.box(0.12, 1.2, 0.12, x, 0, z, C.woodDark, { vary: 0.05 });
    m.box(1.2, 0.1, 0.1, -0.7, 1.14, 0.6, C.woodDark, DRY);
    m.put(-0.72, 0, -0.2, () => m.put(0, 0, 0, () => shingles(m, { w: 1.86, len: 1.3, angle: 0.36, y: 1.2, z: 0.66, color: roof, rows: 4, cols: 6 }), -Math.PI / 2));
    // 화로
    m.put(-0.48, 0, -0.74, () => {
      m.box(0.92, 0.52, 0.6, 0, 0, 0, C.brick, { ...DRY, vary: 0.03 });
      patches(m, 0.9, 0.45, 0.02, 0.304, C.brickDark, 8);
      m.box(0.6, 0.05, 0.4, 0, 0.5, 0.02, 0x3a2620, DRY);
      for (let i = 0; i < 12; i++) m.ball(0.06, 0.045, 0.06, m.range(-0.23, 0.23), 0.55, m.range(-0.12, 0.16), i % 3 ? 0xff6a24 : 0xffb347, { seg: 5, rings: 3, flat: true, glow: -1 });
      m.lathe([[0.42, 0], [0.4, 0.1], [0.2, 0.44], [0.17, 1.6]], 0, 0.98, 0, shade(st, -0.1), { seg: 4, flat: true, dry: true, ry: Math.PI / 4 });
    });
    // 모루와 나무 그루터기, 망치
    m.put(-0.62, 0, 0.5, () => {
      m.cyl(0.17, 0.18, 0.26, 0, 0, 0, C.wood, { seg: 10 });
      m.block(0.17, 0.08, 0.12, 0, 0.26, 0, C.ironDark, { b: 0.02, dry: true });
      m.block(0.34, 0.09, 0.15, 0.02, 0.33, 0, C.iron, { b: 0.025, dry: true });
      m.cone(0.055, 0.16, 0.19, 0.375, 0, C.iron, { rz: -Math.PI / 2, seg: 8, dry: true });
      m.box(0.16, 0.018, 0.05, -0.03, 0.42, 0.01, 0xff8a3a, { glow: -1, ry: 0.4 });
      m.rod([[-0.1, 0.45, 0.05], [-0.26, 0.47, 0.1]], 0.013, C.woodLight, { seg: 5, dry: true });
      m.box(0.06, 0.06, 0.12, -0.08, 0.42, 0.045, C.steel, { ...DRY, ry: 0.3 });
    });
    barrel(m, -1.02, 0.08, 1.15, { fill: 0x5fb3cf });
    // 벽에 건 연장
    for (let i = 0; i < 3; i++) {
      m.rod([[-1.2, 0.98, -0.6 + i * 0.3], [-1.2, 0.68, -0.6 + i * 0.3]], 0.014, C.woodLight, { seg: 4, dry: true });
      m.box(0.05, 0.07, 0.15 - i * 0.03, -1.2, 0.95, -0.6 + i * 0.3, C.steel, DRY);
    }
    for (let i = 0; i < 3; i++) m.box(0.62, 0.035, 0.05, 1.08 - i * 0.02, 0.02 + i * 0.045, 1.08 + (i % 2) * 0.04, i % 2 ? C.steel : C.iron, { ry: 0.1 * i, dry: true });
  },
  fire: [[-0.48, 0.52, -0.72, 0.3]],
  smoke: [[-0.48, 2.7, -0.74]],
  lights: [[-0.6, 0.2, 2.0, 0xff8a3c, 1], [0.6, 1.3, 1.2, 0xffb35c]],
};

const workshop: Model = {
  draw: (m) => {
    const roof = 0x5a9c74;
    stoneBase(m, 2.3, 1.9, 0.18);
    timberBox(m, 2.24, 1.36, 1.84, 0.16, 0xd9a96c, C.woodDark, { mid: false });
    around(m, 2.24, 1.84, (len, half, side) => { if (side !== 0) for (let i = 0; i < Math.round(len / 0.2); i++) m.box(0.17, 1.2, 0.02, -len / 2 + 0.16 + i * 0.2, 0.24, half + 0.012, 0xd9a96c, { ...DRY, vary: 0.08 }); });
    m.put(0, 0, 0, () => gable(m, { w: 1.84, d: 2.24, y: 1.5, h: 0.92, color: roof, wall: 0xe3b67a, rows: 5, cols: 7, side: 0.22, over: 0.2, trim: C.woodDark }), Math.PI / 2);
    // 활짝 연 큰 문과 안쪽
    m.box(1.1, 1.08, 0.03, 0.12, 0.16, 0.925, 0x5a3b28, { glow: 0.5 });
    m.box(1.24, 0.1, 0.1, 0.12, 1.24, 0.94, C.woodDark, DRY);
    for (const s of [-1, 1]) {
      m.box(0.09, 1.1, 0.1, 0.12 + s * 0.58, 0.16, 0.94, C.woodDark, DRY);
      m.put(0.12 + s * 0.6, 0.16, 0.96, () => {
        for (let i = 0; i < 3; i++) m.box(0.17, 1.04, 0.05, s * (0.1 + i * 0.18), 0, 0, 0x8a5a3a, { ...DRY, vary: 0.08 });
        m.box(0.52, 0.06, 0.03, s * 0.28, 0.2, 0.035, C.woodDeep, DRY);
        m.box(0.52, 0.06, 0.03, s * 0.28, 0.78, 0.035, C.woodDeep, DRY);
        m.box(0.06, 0.72, 0.028, s * 0.28, 0.17, 0.034, C.woodDeep, { ...DRY, rz: s * 0.6 });
      }, s * -0.5);
    }
    // 작업대
    m.put(0.12, 0.0, 1.06, () => {
      m.block(0.78, 0.06, 0.32, 0, 0.36, 0, C.woodLight, { b: 0.015 });
      for (const x of [-0.32, 0.32]) for (const z of [-0.11, 0.11]) m.box(0.05, 0.36, 0.05, x, 0, z, C.woodDark, DRY);
      m.box(0.36, 0.016, 0.09, -0.1, 0.42, 0.02, C.steel, { ...DRY, ry: 0.3 });
      m.block(0.09, 0.07, 0.045, 0.1, 0.42, 0.075, C.red, { b: 0.015, dry: true, ry: 0.3 });
      gear(m, 0.26, 0.45, 0.0, 0.07, C.gold, { teeth: 7, depth: 0.03 });
    });
    // 널빤지 더미와 만들다 만 의자
    for (let i = 0; i < 5; i++) m.box(0.2, 0.04, 1.2, -1.28 + (i % 2) * 0.03, i * 0.045, 0.2, C.woodLight, { vary: 0.1, dry: i < 4 });
    m.put(1.12, 0, 1.1, () => {
      for (const x of [-0.1, 0.1]) { m.box(0.035, 0.42, 0.035, x, 0, -0.1, C.wood, DRY); m.box(0.035, 0.2, 0.035, x, 0, 0.1, C.wood, DRY); }
      m.block(0.26, 0.04, 0.26, 0, 0.2, 0, C.woodLight, { b: 0.01 });
      for (const y of [0.3, 0.38]) m.box(0.22, 0.035, 0.03, 0, y, -0.1, C.woodLight, DRY);
    }, -0.5);
    for (const s of [-1, 1]) m.put(0, 0, 0, () => { for (const x of [-0.45, 0.45]) pane(m, x, 0.62, 1.14, 0.42, 0.44, { frame: C.woodDark }); }, (s * Math.PI) / 2);
    // 다락의 도르래
    m.box(0.09, 0.09, 0.66, 0.12, 2.06, 1.1, C.woodDark, DRY);
    m.rod([[0.12, 2.06, 1.36], [0.12, 1.66, 1.36]], 0.01, 0xd9c08c, { seg: 4, dry: true });
    m.ring(0.04, 0.012, 0.12, 1.62, 1.36, C.ironDark, { rx: Math.PI / 2, seg: 8, sides: 4, dry: true });
    pane(m, 0.12, 1.7, 0.935, 0.34, 0.34, { frame: C.woodDark });
    chimney(m, -0.62, 1.9, -0.5, 0.72, { w: 0.28 });
  },
  moving: [
    { at: [-0.78, 1.32, 1.02], motion: "spin", rate: 0.5, draw: (m) => gear(m, 0, 0, 0, 0.3, C.gold, { teeth: 10, depth: 0.08 }) },
    { at: [-0.5, 1.72, 1.02], motion: "spin", rate: -0.75, draw: (m) => gear(m, 0, 0, 0, 0.2, C.steel, { teeth: 7, depth: 0.07 }) },
  ],
  smoke: [[-0.62, 2.76, -0.5]],
  lights: [[0.12, 1.3, 1.8, 0xffb35c]],
};

const greenhouse: Model = {
  clearness: 0.34,
  draw: (m) => {
    const W = 2.2;
    const D = 3.1;
    const H = 1.06;
    const R = 0.86;
    m.put(0, 0, 0, () => stoneBase(m, W, D, 0.3, { color: C.brick }));
    m.box(W - 0.1, 0.06, D - 0.1, 0, 0.02, 0, 0xa98a63, DRY);
    const f = 0xf6fbf4;
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 6; i++) {
        const z = -D / 2 + (i * D) / 6;
        m.box(0.045, H - 0.26, 0.045, (s * W) / 2, 0.28, z, f, DRY);
        m.rod([[(s * W) / 2, H, z], [0, H + R, z]], 0.026, f, { seg: 4 });
      }
      m.box(0.05, 0.05, D + 0.05, (s * W) / 2, 0.28, 0, f, DRY);
      m.box(0.06, 0.06, D + 0.08, (s * W) / 2, H - 0.03, 0, f);
      m.box(0.035, 0.035, D, (s * W) / 4, H + R / 2 - 0.02, 0, f, DRY);
      m.box(0.035, 0.035, D, (s * W) / 2, 0.66, 0, f, DRY);
    }
    m.box(0.09, 0.08, D + 0.12, 0, H + R - 0.03, 0, f);
    for (let i = 0; i < 9; i++) m.ball(0.035, 0.05, 0.035, 0, H + R + 0.08, -D / 2 + (i * D) / 8, f, { seg: 6, rings: 4 });
    for (const sz of [-1, 1]) {
      const z = (sz * D) / 2;
      for (let i = 1; i < 6; i++) {
        const x = -W / 2 + (i * W) / 6;
        if (sz > 0 && Math.abs(x) < 0.3) continue;
        m.box(0.035, H - 0.26 + (1 - Math.abs(x) / (W / 2)) * R, 0.035, x, 0.28, z, f, DRY);
      }
      m.box(W, 0.05, 0.05, 0, H - 0.02, z, f, DRY);
    }
    // 문
    m.put(0, 0, D / 2 + 0.03, () => {
      for (const s of [-1, 1]) m.box(0.06, 1.02, 0.07, s * 0.33, 0, 0, f, DRY);
      m.box(0.72, 0.07, 0.08, 0, 1.0, 0, f, DRY);
      m.box(0.58, 0.28, 0.04, 0, 0.02, 0, 0x5aa37a, DRY);
      m.box(0.04, 0.72, 0.04, 0, 0.28, 0, f, DRY);
      m.ball(0.03, 0.03, 0.03, 0.07, 0.5, 0.04, C.gold, { seg: 6, rings: 4, dry: true });
      m.block(0.8, 0.07, 0.3, 0, 0, 0.18, C.stoneLight, { b: 0.02 });
      m.put(0, 1.36, 0.02, () => { m.ball(0.17, 0.05, 0.1, -0.13, 0, 0, C.leaf, { seg: 8, rings: 4, rz: -0.5, dry: true }); m.ball(0.17, 0.05, 0.1, 0.13, 0, 0, shade(C.leaf, 0.14), { seg: 8, rings: 4, rz: 0.5, dry: true }); });
    });
    // 안쪽 화분대와 식물
    for (const s of [-1, 1]) {
      m.box(0.5, 0.3, D - 0.36, s * 0.72, 0.04, 0, C.woodDark, DRY);
      m.box(0.44, 0.05, D - 0.42, s * 0.72, 0.32, 0, C.soil, DRY);
      for (let i = 0; i < 6; i++) {
        const z = -1.2 + i * 0.48;
        const kind = (i + (s > 0 ? 1 : 0)) % 3;
        if (kind === 0) {
          m.rod([[s * 0.72, 0.34, z], [s * 0.72, 0.98, z]], 0.014, C.woodLight, { seg: 4, dry: true });
          for (let k = 0; k < 5; k++) m.ball(0.13 - k * 0.014, 0.08, 0.13 - k * 0.014, s * 0.72 + m.range(-0.03, 0.03), 0.46 + k * 0.115, z, C.leaf, { seg: 7, rings: 4, bump: 0.12, flat: true, dry: true, vary: 0.1 });
          for (let k = 0; k < 6; k++) m.ball(0.042, 0.042, 0.042, s * 0.72 + Math.sin(k * 2) * 0.12, 0.48 + k * 0.075, z + Math.cos(k * 2) * 0.12, 0xe84a3c, { seg: 6, rings: 5, dry: true });
        } else if (kind === 1) {
          for (let k = 0; k < 5; k++) flower(m, s * 0.72 + m.range(-0.15, 0.15), z + m.range(-0.14, 0.14), m.range(0.18, 0.34), [0xff8fa3, 0xffd45e, 0xc79be8, 0xffffff][k % 4], { y: 0.36, s: 1.5 });
        } else {
          for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.ball(0.17, 0.018, 0.05, s * 0.72 + Math.sin(a) * 0.12, 0.52, z + Math.cos(a) * 0.12, C.leafDark, { seg: 6, rings: 3, ry: a - Math.PI / 2, rz: 0.5, dry: true, vary: 0.1 }); }
        }
      }
    }
    m.box(0.5, 0.012, D - 0.3, 0, 0.08, 0, 0xd8cbb0, DRY);
  },
  clear: (m) => {
    const W = 2.2;
    const D = 3.1;
    const H = 1.06;
    const R = 0.86;
    const g = 0xd6f2f4;
    for (const s of [-1, 1]) {
      m.sheet([(s * W) / 2, 0.3, D / 2], [(s * W) / 2, 0.3, -D / 2], [(s * W) / 2, H, -D / 2], [(s * W) / 2, H, D / 2], g, { glow: 0.25 });
      m.sheet([(s * W) / 2, H, D / 2], [(s * W) / 2, H, -D / 2], [0, H + R, -D / 2], [0, H + R, D / 2], shade(g, 0.3), { glow: 0.2 });
      m.sheet([-W / 2, 0.3, (s * D) / 2], [W / 2, 0.3, (s * D) / 2], [W / 2, H, (s * D) / 2], [-W / 2, H, (s * D) / 2], g, { glow: 0.25 });
      m.sheet([-W / 2, H, (s * D) / 2], [W / 2, H, (s * D) / 2], [0, H + R, (s * D) / 2], [0, H + R, (s * D) / 2], g, { glow: 0.2 });
    }
  },
  lights: [[0, 2.0, 1.4, 0xffd08a], [0, 0, 2.3, 0xd6e88a]],
};

const wallStone = 0xc4bcb0;

const gate: Model = {
  draw: (m) => {
    for (const s of [-1, 1]) {
      m.put(s * 1.05, 0, 0, () => {
        m.box(0.8, 1.96, 0.86, 0, 0, 0, wallStone, { from: shade(wallStone, -0.18) });
        around(m, 0.8, 0.86, (len, half) => { patches(m, len, 1.8, 0.05, half + 0.004, shade(wallStone, -0.12), 9, { bw: 0.24, bh: 0.12 }); patches(m, len, 1.8, 0.05, half + 0.006, shade(wallStone, 0.14), 6, { bw: 0.24, bh: 0.12 }); });
        m.block(0.94, 0.12, 0.98, 0, 1.94, 0, shade(wallStone, 0.1), { b: 0.03 });
        around(m, 0.86, 0.9, (len, half) => crenels(m, len, 2.05, half - 0.06, wallStone, { size: 0.19, depth: 0.13 }));
        pane(m, 0, 1.0, 0.435, 0.16, 0.32, { arch: true, bars: false, frame: shade(wallStone, -0.2) });
        banner(m, 0, 1.86, 0.46, 0.3, 0.56, s < 0 ? 0x5a63b8 : 0xc9474a);
      });
      wallLamp(m, s * 0.58, 0.96, 0.42);
    }
    m.box(1.34, 0.5, 0.6, 0, 1.36, 0, wallStone, {});
    crenels(m, 1.1, 1.84, 0.2, wallStone, { size: 0.18, depth: 0.12 });
    crenels(m, 1.1, 1.84, -0.2, wallStone, { size: 0.18, depth: 0.12 });
    for (const z of [-1, 1]) for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      m.box(0.2, 0.15, 0.08, Math.sin(a) * 0.62, 0.86 + Math.cos(a) * 0.5, z * 0.32, shade(wallStone, i % 2 ? 0.16 : -0.08), { ...DRY, rz: -a });
    }
    // 들어 올린 쇠창살
    for (let i = 0; i < 6; i++) m.box(0.035, 0.34, 0.035, -0.45 + i * 0.18, 1.06, 0, C.ironDark, DRY);
    m.box(1.1, 0.035, 0.035, 0, 1.18, 0, C.ironDark, DRY);
    star(m, 0, 1.62, 0.34, 0.14, C.gold);
    for (let i = 0; i < 3; i++) m.block(1.1, 0.03, 0.26, 0, 0, -0.28 + i * 0.28, C.stoneLight, { b: 0.01, vary: 0.06 });
  },
  lights: [[-0.58, 0.8, 1.4, 0xffb35c], [0.58, 0.8, 1.4, 0xffb35c]],
};

const wall: Model = {
  draw: (m) => {
    m.box(2.96, 1.24, 0.5, 0, 0, 0, wallStone, { from: shade(wallStone, -0.2) });
    around(m, 2.96, 0.5, (len, half, side) => {
      const n = side % 2 ? 3 : 20;
      patches(m, len, 1.12, 0.04, half + 0.004, shade(wallStone, -0.13), n, { bw: 0.28, bh: 0.13 });
      patches(m, len, 1.12, 0.04, half + 0.006, shade(wallStone, 0.14), Math.round(n * 0.7), { bw: 0.26, bh: 0.13 });
    });
    m.box(3.0, 0.09, 0.62, 0, 1.22, 0, shade(wallStone, 0.1));
    for (const z of [-0.24, 0.24]) crenels(m, 2.98, 1.3, z, wallStone, { size: 0.24, depth: 0.13 });
    for (const x of [-1.0, 1.0]) m.box(0.26, 1.0, 0.16, x, 0, 0.3, shade(wallStone, -0.04), {});
    // 벽을 타고 오르는 담쟁이
    for (let i = 0; i < 26; i++) {
      const t = m.rnd();
      m.ball(0.075, 0.03, 0.065, 0.2 + m.range(-0.32, 0.32) * (1.1 - t * 0.7), 0.05 + t * 0.95, 0.27, C.leaf, { seg: 5, rings: 3, flat: true, rx: 1.1, vary: 0.16, dry: true });
    }
    tuft(m, -1.3, 0.38, 0.8, C.leaf);
    tuft(m, 0.62, 0.4, 0.7, C.leaf);
  },
};

export const VILLAGE: Record<string, Model> = {
  campfire,
  woodpile,
  beanfield,
  well,
  noticeboard,
  bakery,
  "stall-a": stall(C.red, "fruit"),
  "stall-b": stall(0x5aa866, "vegetable"),
  bridge,
  windmill,
  postoffice,
  clocktower,
  forge,
  workshop,
  greenhouse,
  gate,
  wall,
};
