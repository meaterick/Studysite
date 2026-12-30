import { shade, type Mesher } from "../mesher";
import { C, around, chimney, crate, door, flag, gable, hip, pane, patches, potted, pyramid, railing, stoneBase, tuft, wallLamp } from "../parts";
import { star } from "./homes";
import type { Model } from "./model";

const DRY = { dry: true } as const;
const TAU = Math.PI * 2;

/** 둥근 기둥(받침과 머리) */
function column(m: Mesher, x: number, y: number, z: number, h: number, r: number, color: number) {
  m.box(r * 2.6, r * 0.6, r * 2.6, x, y, z, color, DRY);
  m.cyl(r, r * 0.86, h - r * 1.4, x, y + r * 0.6, z, color, { seg: 12, dry: true });
  m.cyl(r * 0.9, r * 1.2, r * 0.4, x, y + h - r * 0.85, z, color, { seg: 12, dry: true });
  m.box(r * 2.7, r * 0.45, r * 2.7, x, y + h - r * 0.45, z, color, DRY);
}

/** 책 한 권(누워 있다). 책등이 앞(z+) */
function book(m: Mesher, w: number, h: number, d: number, x: number, y: number, z: number, color: number, ry = 0) {
  m.put(x, y, z, () => {
    const t = Math.min(0.04, h * 0.16);
    m.box(w * 0.95, h - t * 2, d * 0.94, 0, t, -d * 0.02, 0xfdf3df, DRY);
    m.box(w, t, d, 0, 0, 0, color, DRY);
    m.box(w, t, d, 0, h - t, 0, color);
    m.box(w, h, t, 0, 0, d / 2 - t / 2, shade(color, -0.08), DRY);
    for (const k of [0.2, 0.8]) m.box(0.03 * (w / 0.8), h * 1.004, t * 1.2, -w / 2 + w * k, 0, d / 2 - t / 2 + 0.003, C.gold, DRY);
  }, ry);
}

/** 펼친 책(앞을 본다) */
function openBook(m: Mesher, x: number, y: number, z: number, s: number, cover: number) {
  m.put(x, y, z, () => {
    for (const k of [-1, 1]) {
      m.put(0, 0, 0, () => {
        m.box(0.44, 0.56, 0.03, k * 0.22, 0, -0.02, cover, DRY);
        m.box(0.4, 0.5, 0.05, k * 0.2, 0.03, 0.015, 0xfffaf0, DRY);
        for (let i = 0; i < 4; i++) m.box(0.27, 0.022, 0.01, k * 0.21, 0.12 + i * 0.095, 0.045, 0xc7b8a2, DRY);
      }, k * -0.28);
    }
    m.box(0.05, 0.56, 0.04, 0, 0, 0.0, shade(cover, -0.2), DRY);
  }, 0, s);
}

const school: Model = {
  draw: (m) => {
    const brick = 0xe39a72;
    const roof = 0xa64b41;
    m.box(4.6, 0.1, 3.5, 0, 0, 0.1, 0xddd0b8, { vary: 0 });
    // 두 층 교실
    m.put(0, 0.08, -0.62, () => {
      stoneBase(m, 4.2, 1.72, 0.2);
      m.box(4.14, 1.84, 1.66, 0, 0.16, 0, brick, { ...DRY, from: shade(brick, -0.12) });
      around(m, 4.14, 1.66, (len, half, side) => {
        patches(m, len, 1.7, 0.24, half + 0.004, shade(brick, 0.16), side % 2 ? 9 : 24);
        patches(m, len, 1.7, 0.24, half + 0.006, shade(brick, -0.1), side % 2 ? 6 : 18);
        m.box(len + 0.06, 0.09, 0.05, 0, 1.05, half + 0.014, C.cream, DRY);
        m.box(len + 0.12, 0.12, 0.1, 0, 1.94, half + 0.03, C.cream, DRY);
      });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [0.4, 1.26]) pane(m, s * (0.84 + i * 0.5), y, 0.835, 0.34, 0.5, { box: y < 1 && i === 1 });
      m.put(0, 0, 0, () => { for (let i = 0; i < 6; i++) for (const y of [0.4, 1.26]) pane(m, -1.6 + i * 0.64, y, 0.835, 0.36, 0.5, {}); }, Math.PI);
      for (const s of [-1, 1]) m.put(0, 0, 0, () => { for (const x of [-0.4, 0.4]) for (const y of [0.4, 1.26]) pane(m, x, y, 2.075, 0.34, 0.5, {}); }, (s * Math.PI) / 2);
      hip(m, { w: 4.14, d: 1.66, y: 2.04, h: 0.78, color: roof, rows: 5, cols: 15, over: 0.18 });
    });
    // 현관과 종탑
    m.put(0, 0.08, 0.36, () => {
      m.box(1.18, 2.3, 0.7, 0, 0, 0, C.cream, { ...DRY, from: 0xe7d6b4 });
      m.put(0, 0, 0, () => gable(m, { w: 0.7, d: 1.18, y: 2.3, h: 0.5, color: roof, wall: C.cream, rows: 3, cols: 3, side: 0.1, over: 0.12, trim: C.white }), Math.PI / 2);
      door(m, 0, 0.12, 0.35, { h: 0.78, w: 0.66, arch: true, color: 0x3f7f74, frame: C.stoneLight });
      m.box(0.03, 0.8, 0.02, 0, 0.12, 0.42, C.woodDeep, DRY);
      m.cyl(0.25, 0.25, 0.05, 0, 1.76, 0.34, C.gold, { rx: Math.PI / 2, seg: 20, dry: true });
      m.cyl(0.215, 0.215, 0.03, 0, 1.76, 0.375, 0xfff6e0, { rx: Math.PI / 2, seg: 20, glow: 0.4 });
      for (let i = 0; i < 4; i++) m.box(0.016, 0.05, 0.012, Math.sin((i * Math.PI) / 2) * 0.17, 1.735 + Math.cos((i * Math.PI) / 2) * 0.17, 0.41, C.navy, DRY);
      m.box(0.8, 0.05, 0.12, 0, 1.3, 0.38, C.white, DRY);
      for (const s of [-1, 1]) m.box(0.4, 0.09, 0.3, 0, 0, 0.5 + (s + 1) * 0.12, C.stoneLight, DRY);
      // 종탑
      m.put(0, 2.6, -0.02, () => {
        m.box(0.56, 0.3, 0.56, 0, 0, 0, C.cream, DRY);
        for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) m.box(0.08, 0.46, 0.08, x, 0.3, z, C.white, DRY);
        m.lathe([[0.15, 0], [0.13, 0.04], [0.09, 0.14], [0.05, 0.2], [0, 0.21]], 0, 0.42, 0, C.gold, { seg: 12, dry: true });
        pyramid(m, { w: 0.6, y: 0.78, h: 0.62, color: roof, rows: 3, cols: 3, over: 0.1 });
        m.ball(0.05, 0.05, 0.05, 0, 1.52, 0, C.gold, { seg: 7, rings: 5 });
      });
    });
    // 운동장: 사방치기, 철봉, 화분
    for (let i = 0; i < 5; i++) {
      const two = i === 1 || i === 3;
      for (const k of two ? [-1, 1] : [0]) m.box(0.26, 0.012, 0.26, -1.55 + k * 0.145, 0.1, 1.55 - i * 0.29, [0xffd45e, 0xff9fb0, 0x9ad6e8][i % 3], { dry: true });
    }
    for (const x of [1.0, 1.5, 2.0]) m.box(0.05, x === 1.5 ? 0.72 : 0.56, 0.05, x, 0.08, 1.32, 0x4a8fbf, {});
    m.rod([[1.0, 0.6, 1.32], [1.5, 0.6, 1.32]], 0.018, C.steel, { seg: 6 });
    m.rod([[1.5, 0.74, 1.32], [2.0, 0.6, 1.32]], 0.018, C.steel, { seg: 6 });
    flag(m, -2.14, 0.08, 1.2, 2.2, 0x4a8fbf, { size: 0.6 });
    for (const s of [-1, 1]) potted(m, s * 0.8, 1.0, 1.1, { y: 0.1, bloom: 0xffd45e });
  },
  moving: [
    { at: [0, 1.84, 0.785], motion: "clock-h", draw: (m) => { m.box(0.026, 0.12, 0.012, 0, -0.02, 0, C.navy, DRY); } },
    { at: [0, 1.84, 0.795], motion: "clock-m", draw: (m) => { m.box(0.018, 0.18, 0.012, 0, -0.03, 0, C.navy, DRY); } },
  ],
  lights: [[0, 1.4, 1.9, 0xffb35c], [-1.4, 0.6, 1.5, 0xffb35c], [1.4, 0.6, 1.5, 0xffb35c]],
};

const library: Model = {
  draw: (m) => {
    const st = 0xf0e6d2;
    for (let i = 0; i < 3; i++) m.block(3.5 - i * 0.2, 0.1, 3.3 - i * 0.24, 0, i * 0.095, 0.05, C.stoneLight, { b: 0.025, vary: 0.02 });
    m.put(0, 0.28, -0.3, () => {
      m.box(2.7, 1.86, 2.0, 0, 0, 0, st, { ...DRY, from: shade(st, -0.12) });
      around(m, 2.7, 2.0, (len, half, side) => {
        m.box(len + 0.2, 0.12, 0.16, 0, 1.8, half + 0.05, shade(st, 0.3), DRY);
        m.box(len + 0.08, 0.1, 0.06, 0, 0, half + 0.02, shade(st, -0.12), DRY);
        if (side !== 0) for (const x of len > 2.5 ? [-0.85, 0, 0.85] : [-0.55, 0.55]) pane(m, x, 0.42, half + 0.005, 0.42, 0.84, { arch: true, frame: 0x5d8a5a });
      });
      hip(m, { w: 2.7, d: 2.0, y: 1.94, h: 0.74, color: 0x4f8f5c, rows: 5, cols: 10, over: 0.2 });
    });
    // 기둥 현관과 펼친 책 지붕
    m.put(0, 0.28, 0.98, () => {
      for (const x of [-0.93, -0.33, 0.33, 0.93]) column(m, x, 0, 0.28, 1.5, 0.1, 0xfffaf0);
      m.box(2.24, 0.16, 0.66, 0, 1.5, 0.02, 0xfffaf0, DRY);
      m.plate([[-1.18, 0], [1.18, 0], [0, 0.62]], 0.6, 0, 1.66, 0.02, st, {});
      for (const s of [-1, 1]) m.box(1.38, 0.07, 0.72, s * 0.606, 1.935, 0.02, 0x4f8f5c, { rz: s * -0.485 });
      m.box(0.14, 0.09, 0.74, 0, 2.225, 0.02, shade(0x4f8f5c, -0.12));
      openBook(m, 0, 1.7, 0.36, 0.72, 0xc9474a);
      door(m, 0, 0, -0.27, { h: 0.86, w: 0.7, arch: true, color: 0x6d4a36, frame: C.gold, step: false });
      m.box(0.03, 0.86, 0.02, 0, 0, -0.2, C.woodDeep, DRY);
      for (const x of [-0.63, 0.63]) pane(m, x, 0.42, -0.27, 0.34, 0.66, { arch: true, frame: 0x5d8a5a });
    });
    // 커다란 책 탑 둘
    const pile = (x: number, z: number, list: [number, number, number, number, number][]) => {
      let y = 0.1;
      for (const [w, h, d, c, r] of list) { book(m, w, h, d, x, y, z, c, r); y += h + 0.004; }
      return y;
    };
    const top = pile(-1.52, 1.16, [[0.84, 0.26, 0.6, 0xc9474a, 0.12], [0.76, 0.2, 0.56, 0x3f78b4, -0.1], [0.7, 0.24, 0.5, 0xe0a63a, 0.22], [0.6, 0.17, 0.46, 0x5a9c74, -0.05]]);
    pile(1.52, 1.12, [[0.82, 0.24, 0.6, 0x7a62b8, -0.14], [0.74, 0.27, 0.54, 0x5a9c74, 0.08], [0.62, 0.19, 0.48, 0xe37f4a, -0.2]]);
    // 책 위에서 자라는 어린나무
    m.put(-1.52, top, 1.16, () => {
      m.rod([[0, 0, 0], [0.03, 0.28, 0], [-0.02, 0.5, 0.02]], 0.035, C.wood, { seg: 6, tip: 0.6, dry: true });
      for (const [x, y, z, r] of [[0, 0.62, 0, 0.22], [0.16, 0.52, 0.04, 0.15], [-0.15, 0.54, -0.03, 0.16]] as const) m.ball(r, r * 0.86, r, x, y, z, C.leaf, { seg: 8, rings: 5, bump: 0.12, flat: true, vary: 0.05, sway: 0.02 });
    });
    m.put(1.52, 0.82, 1.12, () => { m.ball(0.11, 0.1, 0.1, 0.02, 0.09, 0.05, 0xf4e3c0, { seg: 9, rings: 6 }); m.cone(0.07, 0.09, -0.06, 0.02, -0.12, 0x9b6a42, { seg: 6 }); }, 0.3);
    for (const [x, z] of [[-1.62, -1.5], [1.62, -1.5]] as const) for (let i = 0; i < 3; i++) m.ball(0.26 - i * 0.05, 0.24, 0.26 - i * 0.05, x, 0.24 + i * 0.27, z, C.leafDark, { seg: 8, rings: 5, bump: 0.1, flat: true, vary: 0.06 });
    wallLamp(m, -0.98, 1.05, 1.32);
    wallLamp(m, 0.98, 1.05, 1.32);
  },
  lights: [[0, 1.6, 2.0, 0xffc46b], [-1.3, 0.2, 1.4, 0xffc46b], [1.3, 0.2, 1.4, 0xffc46b]],
};

const observatory: Model = {
  draw: (m) => {
    const w = 0xf4f1ea;
    m.cyl(1.78, 1.74, 0.12, 0, 0, 0, C.stoneLight, { seg: 28 });
    m.cyl(1.46, 1.4, 1.3, 0, 0.1, 0, w, { seg: 28, from: shade(w, -0.12), dry: true });
    for (const y of [0.14, 0.78]) m.ring(1.45, 0.05, 0, y, 0, 0x4a5f9c, { seg: 28, sides: 5, dry: true });
    m.cyl(1.5, 1.6, 0.14, 0, 1.38, 0, 0x4a5f9c, { seg: 28, dry: true });
    m.cyl(1.6, 1.6, 0.05, 0, 1.52, 0, shade(0x4a5f9c, 0.2), { seg: 28 });
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      m.box(0.035, 0.22, 0.035, Math.sin(a) * 1.53, 1.56, Math.cos(a) * 1.53, C.white, { ry: a, dry: true });
    }
    m.ring(1.53, 0.026, 0, 1.79, 0, C.white, { seg: 28, sides: 4 });
    for (let i = 0; i < 7; i++) {
      const a = ((i + 1) / 8) * TAU;
      m.put(0, 0, 0, () => pane(m, 0, 0.9, 1.405, 0.24, 0.24, { arch: true, bars: false, frame: 0x4a5f9c }), a);
      if (i % 2 === 0) m.put(0, 0, 0, () => star(m, 0, 0.44, 1.45, 0.13, C.gold), a);
    }
    // 현관
    m.put(0, 0.1, 1.42, () => {
      m.box(0.96, 1.0, 0.56, 0, 0, 0, w, DRY);
      m.put(0, 0, 0, () => gable(m, { w: 0.56, d: 0.96, y: 1.0, h: 0.34, color: 0x4a5f9c, wall: w, rows: 2, cols: 3, side: 0.08, over: 0.1, trim: C.gold }), Math.PI / 2);
      door(m, 0, 0.02, 0.28, { h: 0.58, w: 0.46, arch: true, color: 0x4a5f9c, frame: C.gold });
      wallLamp(m, 0.37, 0.7, 0.28);
    });
    // 바깥 계단과 작은 망원경
    for (let i = 0; i < 9; i++) {
      const a = 1.15 + i * 0.13;
      m.box(0.42, 0.15 + i * 0.15, 0.24, Math.sin(a) * 1.68, 0.02, Math.cos(a) * 1.68, C.stoneLight, { ry: a, vary: 0.05 });
    }
    // 고리 달린 행성 장식
    m.put(-1.5, 0.1, 1.1, () => {
      m.cyl(0.14, 0.1, 0.26, 0, 0, 0, C.stone, { seg: 8 });
      m.cyl(0.02, 0.02, 0.2, 0, 0.24, 0, C.gold, { seg: 5 });
      m.ball(0.16, 0.16, 0.16, 0, 0.56, 0, 0xe9a55c, { seg: 12, rings: 8, dry: true });
      m.ring(0.26, 0.018, 0, 0.56, 0, C.gold, { rx: 0.45, seg: 20, sides: 4, dry: true });
    });
  },
  moving: [{
    at: [0, 1.56, 0],
    motion: "turn",
    rate: 0.05,
    draw: (m) => {
      const dome = 0x6f86c4;
      const N = 26;
      const R = 1.36;
      // 틈이 벌어진 둥근 지붕
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * TAU + 0.12;
        const a1 = ((i + 1) / N) * TAU + 0.12;
        const mid = (a0 + a1) / 2;
        const gap = Math.abs(Math.atan2(Math.sin(mid), Math.cos(mid))) < 0.2;
        for (let j = 0; j < 7; j++) {
          if (gap && j > 0) continue;
          const [p0, p1] = [(j / 7) * (Math.PI / 2), ((j + 1) / 7) * (Math.PI / 2)];
          const P = (a: number, p: number) => [Math.sin(a) * Math.cos(p) * R, 0.1 + Math.sin(p) * R, Math.cos(a) * Math.cos(p) * R];
          m.sheet(P(a0, p0), P(a1, p0), P(a1, p1), P(a0, p1), shade(dome, (i % 2 ? 0.07 : 0) + m.range(-0.02, 0.02)));
        }
      }
      m.cyl(R + 0.03, R + 0.03, 0.12, 0, 0, 0, 0x4a5f9c, { seg: 28, dry: true });
      for (const s of [-1, 1]) for (let j = 1; j < 9; j++) {
        const p = (j / 9) * (Math.PI / 2) + 0.12;
        m.box(0.06, 0.24, 0.07, s * (0.27 * Math.max(0.35, Math.cos(p)) + 0.02), 0.1 + Math.sin(p) * R - 0.1, Math.cos(p) * R + 0.02, C.white, { rx: Math.PI / 2 - p - Math.PI / 2, dry: true });
      }
      // 큰 망원경
      m.put(0, 0.52, 0.2, () => {
        m.cyl(0.24, 0.2, 0.9, 0, -0.15, 0, C.white, { seg: 14, dry: true });
        m.cyl(0.2, 0.26, 0.52, 0, 0.7, 0, C.white, { seg: 14, dry: true });
        m.cyl(0.29, 0.29, 0.1, 0, 1.2, 0, C.gold, { seg: 14, dry: true });
        m.cyl(0.24, 0.24, 0.02, 0, 1.29, 0, 0x5fb6e6, { seg: 14, glow: -0.35 });
        m.cyl(0.255, 0.255, 0.07, 0, 0.66, 0, C.gold, { seg: 14, dry: true });
      }, 0, 1, 0.82);
    },
  }],
  lights: [[0, 1.9, 1.7, 0xffc46b], [0, 0, 2.2, 0x7f9ae0]],
};

const archive: Model = {
  draw: (m) => {
    const st = 0xe2d9c8;
    const copper = 0x58a894;
    for (let i = 0; i < 2; i++) m.block(3.44 - i * 0.2, 0.12, 3.2 - i * 0.2, 0, i * 0.11, 0, C.stoneLight, { b: 0.03 });
    m.put(0, 0.22, -0.2, () => {
      m.box(2.9, 1.5, 2.1, 0, 0, 0, st, { ...DRY, from: shade(st, -0.12) });
      around(m, 2.9, 2.1, (len, half, side) => {
        patches(m, len, 1.4, 0.06, half + 0.004, shade(st, -0.08), side % 2 ? 10 : 16, { bw: 0.3, bh: 0.14 });
        const n = side % 2 ? 4 : 5;
        for (let i = 0; i <= n; i++) if (!(side === 0 && i > 1 && i < n - 1)) m.box(0.15, 1.5, 0.1, -len / 2 + 0.08 + (i * (len - 0.16)) / n, 0, half + 0.03, shade(st, 0.3), DRY);
        m.box(len + 0.24, 0.16, 0.2, 0, 1.48, half + 0.04, shade(st, 0.3), DRY);
        for (let i = 0; i < n; i++) if (!(side === 0 && i > 0 && i < n - 1)) pane(m, -len / 2 + 0.08 + ((i + 0.5) * (len - 0.16)) / n, 0.4, half + 0.005, 0.24, 0.72, { frame: copper });
      });
      // 위층과 구리 지붕
      m.box(2.2, 0.62, 1.44, 0, 1.6, 0, shade(st, 0.12), DRY);
      around(m, 2.2, 1.44, (len, half) => { for (let i = 0; i < Math.round(len / 0.36); i++) pane(m, -len / 2 + 0.2 + i * 0.36, 1.76, half + 0.005, 0.18, 0.26, { bars: false, frame: copper }); });
      hip(m, { w: 2.2, d: 1.44, y: 2.24, h: 0.6, color: copper, rows: 4, cols: 8, over: 0.16 });
      around(m, 2.9, 2.1, (len, half) => railing(m, 0, 1.64, half - 0.02, len - 0.1, { h: 0.2, color: shade(st, 0.3), gap: 0.2 }));
    });
    // 현관: 두루마리 간판
    m.put(0, 0.22, 1.02, () => {
      for (const x of [-0.56, 0.56]) column(m, x, 0, 0.2, 1.4, 0.11, 0xfffaf0);
      m.box(1.5, 0.16, 0.6, 0, 1.4, 0.04, 0xfffaf0, DRY);
      m.put(0, 1.62, 0.2, () => {
        m.box(1.0, 0.5, 0.05, 0, 0, 0, 0xfff1d0, DRY);
        for (const y of [-0.02, 0.52]) { m.cyl(0.07, 0.07, 1.16, -0.58, y, 0.03, 0xf0d9a8, { rz: -Math.PI / 2, seg: 10 }); for (const s of [-1, 1]) m.ball(0.05, 0.075, 0.075, s * 0.62, y, 0.03, C.red, { seg: 8, rings: 5 }); }
        for (let i = 0; i < 3; i++) m.box(0.66 - i * 0.12, 0.035, 0.012, -i * 0.06, 0.34 - i * 0.11, 0.03, 0x9a7f5c, DRY);
      });
      door(m, 0, 0, 0.0, { h: 0.94, w: 0.68, color: 0x35685c, frame: C.gold, step: false });
      m.box(0.03, 0.94, 0.02, 0, 0, 0.07, C.gold, DRY);
      wallLamp(m, -0.86, 0.9, -0.17);
      wallLamp(m, 0.86, 0.9, -0.17);
    });
    // 콩 모양 돌지킴이
    for (const s of [-1, 1]) m.put(s * 1.24, 0.12, 1.36, () => {
      m.block(0.46, 0.28, 0.46, 0, 0, 0, C.stone, { b: 0.03 });
      m.ball(0.17, 0.22, 0.16, 0, 0.48, 0, C.stoneLight, { seg: 10, rings: 7 });
      for (const k of [-1, 1]) m.ball(0.02, 0.028, 0.012, k * 0.055, 0.52, 0.152, C.ironDark, { seg: 5, rings: 4, dry: true });
      m.ball(0.075, 0.02, 0.045, -0.06, 0.73, 0, shade(C.stoneLight, -0.06), { seg: 6, rings: 4, rz: -0.5 });
      m.ball(0.075, 0.02, 0.045, 0.06, 0.73, 0, shade(C.stoneLight, -0.06), { seg: 6, rings: 4, rz: 0.5 });
    });
    crate(m, 1.4, -1.32, 0.9, { ry: 0.2 });
  },
  lights: [[0, 1.6, 2.0, 0xffc46b]],
};

/** 처마 끝이 들린 기와지붕 한 층 */
function eaves(m: Mesher, half: number, top: number, y: number, h: number, tile: number, under: number) {
  const n = 8;
  const lift = (u: number) => Math.pow(Math.abs(u), 3.2) * 0.17;
  for (let side = 0; side < 4; side++) {
    m.put(0, 0, 0, () => {
      const P = (u: number, t: number) => {
        // t: 0 처마 → 1 위. 가운데가 살짝 꺼진 곡선
        const r = half + (top - half) * t;
        const yy = y + h * (t * t * 0.45 + t * 0.55) + lift(u) * (1 - t) * (1 - t);
        return [u * r, yy, r];
      };
      for (let i = 0; i < n; i++) {
        const [u0, u1] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n];
        const c = shade(tile, m.range(-0.05, 0.05));
        for (let j = 0; j < 3; j++) m.face(P(u0, j / 3), P(u1, j / 3), P(u1, (j + 1) / 3), P(u0, (j + 1) / 3), c);
        const a = P(u0, 0);
        const b = P(u1, 0);
        m.face([a[0], a[1] - 0.07, a[2]], [b[0], b[1] - 0.07, b[2]], b, a, shade(tile, -0.22), DRY);
        const inner = top * 1.02;
        m.face([b[0], b[1] - 0.07, b[2]], [a[0], a[1] - 0.07, a[2]], [u0 * inner, y - 0.05, inner], [u1 * inner, y - 0.05, inner], under, DRY);
        // 기왓골
        const mid = (u0 + u1) / 2;
        m.rod([P(mid, 0.02), P(mid, 0.5), P(mid, 1)].map(([px, py, pz]) => [px, py + 0.015, pz] as const), 0.02, shade(tile, -0.12), { seg: 4 });
      }
      m.rod([P(1, 0), P(1, 0.34), P(1, 1)].map(([px, py, pz]) => [px, py + 0.03, pz] as const), 0.042, shade(tile, -0.2), { seg: 5 });
      const tip = P(1, 0);
      m.ball(0.05, 0.06, 0.05, tip[0], tip[1] + 0.05, tip[2], C.gold, { seg: 6, rings: 4 });
      m.cyl(0.02, 0.028, 0.07, tip[0] * 0.98, tip[1] - 0.2, tip[2] * 0.98, C.gold, { seg: 6, dry: true });
    }, (side * Math.PI) / 2);
  }
}

const pagoda: Model = {
  draw: (m) => {
    m.block(2.5, 0.2, 2.5, 0, 0, 0, C.stoneLight, { b: 0.04 });
    m.block(2.1, 0.18, 2.1, 0, 0.18, 0, C.stone, { b: 0.03 });
    for (let i = 0; i < 3; i++) m.box(0.62, 0.12 * (3 - i), 0.15, 0, 0, 1.18 + i * 0.13, C.stoneLight, { vary: 0.04 });
    around(m, 2.36, 2.36, (len, half, side) => { if (side) railing(m, 0, 0.2, half - 0.04, len, { h: 0.2, color: 0xc2553f, gap: 0.28 }); });
    const red = 0xc2553f;
    const green = 0x3f9a80;
    const tile = 0x55616f;
    let y = 0.36;
    for (let t = 0; t < 5; t++) {
      const w = 1.42 - t * 0.21;
      const h = t === 0 ? 0.74 : 0.4;
      m.box(w - 0.08, h, w - 0.08, 0, y, 0, 0xf6e7c6, DRY);
      around(m, w, w, (len, half) => {
        for (const x of t < 2 ? [-1, -0.36, 0.36, 1] : [-1, 1]) m.cyl(0.05, 0.05, h, (x * (len - 0.1)) / 2, y, half - 0.05, red, { seg: 7, dry: true });
        m.box(len, 0.08, 0.07, 0, y + h - 0.1, half - 0.02, green, DRY);
        for (let i = 0; i < Math.round(len / 0.18); i++) m.box(0.08, 0.06, 0.12, -len / 2 + 0.1 + i * 0.18, y + h - 0.03, half + 0.03, i % 2 ? red : C.gold, DRY);
        if (t > 0) { m.box(len * 0.42, h * 0.5, 0.03, 0, y + h * 0.18, half - 0.03, 0xffe3a8, { glow: 1 }); for (const x of [-0.12, 0, 0.12]) m.box(0.016, h * 0.5, 0.02, x * len, y + h * 0.18, half - 0.01, C.woodDark, DRY); }
      });
      if (t === 0) {
        for (const s of [0, 1, 2, 3]) m.put(0, 0, 0, () => {
          m.box(0.46, 0.56, 0.03, 0, y, w / 2 - 0.02, s ? 0xffe3a8 : 0x8a4b3a, s ? { glow: 0.8 } : DRY);
          for (let i = 0; i < 4; i++) m.box(0.02, 0.56, 0.02, -0.18 + i * 0.12, y, w / 2, C.woodDark, DRY);
          for (let i = 0; i < 3; i++) m.box(0.46, 0.02, 0.02, 0, y + 0.12 + i * 0.16, w / 2, C.woodDark, DRY);
        }, (s * Math.PI) / 2);
      }
      y += h;
      eaves(m, w / 2 + 0.42 - t * 0.02, (w - 0.2) / 2, y, 0.27, tile, green);
      y += 0.25;
    }
    // 꼭대기: 지붕과 상륜
    m.cone(0.42, 0.34, 0, y - 0.02, 0, tile, { seg: 4, turn: Math.PI / 4, flat: true });
    m.cyl(0.035, 0.02, 0.8, 0, y + 0.26, 0, C.gold, { seg: 6, dry: true });
    for (let i = 0; i < 4; i++) m.ring(0.13 - i * 0.022, 0.024, 0, y + 0.42 + i * 0.12, 0, C.gold, { seg: 12, sides: 5 });
    m.ball(0.06, 0.08, 0.06, 0, y + 1.08, 0, C.gold, { seg: 8, rings: 6 });
    for (const s of [-1, 1]) m.put(s * 0.95, 0.2, 1.02, () => {
      m.block(0.16, 0.12, 0.16, 0, 0, 0, C.stone, { b: 0.02 });
      m.cyl(0.045, 0.045, 0.2, 0, 0.12, 0, C.stone, { seg: 6 });
      m.box(0.14, 0.13, 0.14, 0, 0.32, 0, 0xffdf9a, { glow: 1 });
      m.cone(0.17, 0.12, 0, 0.45, 0, C.stoneDark, { seg: 4, turn: Math.PI / 4, flat: true });
    });
  },
  lights: [[-0.95, 1.0, 1.0, 0xffb35c], [0.95, 1.0, 1.0, 0xffb35c], [0, 1.2, 1.6, 0xffb35c]],
};

/** 기차역 둘레를 도는 철길: 앞뒤 곧은 길 z = ±RAIL.z, 양 끝 반원 */
export const RAIL = { x: 1.42, z: 1.36 } as const;

/** 철길 위 s(0~1)의 자리와 진행 방향(기차역 가운데 기준) */
export function railAt(s: number): { x: number; z: number; ry: number } {
  const straight = RAIL.x * 2;
  const bend = Math.PI * RAIL.z;
  const total = (straight + bend) * 2;
  let d = (((s % 1) + 1) % 1) * total;
  if (d < straight) return { x: -RAIL.x + d, z: RAIL.z, ry: Math.PI / 2 };
  d -= straight;
  if (d < bend) {
    const a = d / RAIL.z;
    return { x: RAIL.x + Math.sin(a) * RAIL.z, z: Math.cos(a) * RAIL.z, ry: Math.PI / 2 + a };
  }
  d -= bend;
  if (d < straight) return { x: RAIL.x - d, z: -RAIL.z, ry: -Math.PI / 2 };
  d -= straight;
  const a = d / RAIL.z;
  return { x: -RAIL.x - Math.sin(a) * RAIL.z, z: -Math.cos(a) * RAIL.z, ry: -Math.PI / 2 + a };
}

const station: Model = {
  draw: (m) => {
    // 자갈과 침목, 레일
    const N = 72;
    for (let i = 0; i < N; i++) {
      const p = railAt(i / N);
      m.box(0.52, 0.035, 0.19, p.x, 0, p.z, 0xa79c8d, { ry: p.ry, vary: 0.1, dry: true });
      m.box(0.46, 0.035, 0.075, p.x, 0.032, p.z, C.woodDark, { ry: p.ry, vary: 0.1 });
      const q = railAt((i + 1) / N);
      for (const s of [-1, 1]) {
        const off = (r: typeof p) => [r.x + Math.cos(r.ry) * s * 0.145, 0.085, r.z - Math.sin(r.ry) * s * 0.145] as const;
        m.rod([off(p), off(q)], 0.017, C.steel, { seg: 4, dry: true });
      }
    }
    // 승강장과 역 건물
    m.block(3.5, 0.2, 1.94, 0, 0, 0, C.stoneLight, { b: 0.03 });
    m.box(3.5, 0.012, 0.1, 0, 0.2, 0.86, C.yellow, DRY);
    m.put(0, 0.2, -0.24, () => {
      const brick = 0xb85f4a;
      m.box(2.5, 1.16, 1.0, 0, 0, 0, brick, { ...DRY, from: shade(brick, -0.14) });
      around(m, 2.5, 1.0, (len, half, side) => {
        patches(m, len, 1.0, 0.06, half + 0.004, shade(brick, 0.16), side % 2 ? 7 : 17);
        m.box(len + 0.08, 0.1, 0.07, 0, 1.1, half + 0.02, C.cream, DRY);
        m.box(len + 0.05, 0.08, 0.05, 0, 0, half + 0.02, C.cream, DRY);
      });
      for (const x of [-0.86, 0.86]) for (const k of [0, Math.PI]) m.put(0, 0, 0, () => pane(m, x, 0.32, 0.505, 0.5, 0.5, { arch: false }), k);
      door(m, 0, 0.0, 0.5, { h: 0.66, w: 0.56, arch: true, color: 0x3f6f5e, frame: C.cream, step: false });
      hip(m, { w: 2.5, d: 1.0, y: 1.2, h: 0.6, color: 0x4d5d6e, rows: 4, cols: 9, over: 0.16 });
      // 시계 박공
      m.put(0, 1.12, 0.42, () => {
        m.box(0.78, 0.5, 0.26, 0, 0, 0, C.cream, DRY);
        m.put(0, 0, 0, () => gable(m, { w: 0.26, d: 0.78, y: 0.5, h: 0.32, color: 0x4d5d6e, wall: C.cream, rows: 2, cols: 2, side: 0.06, over: 0.08 }), Math.PI / 2);
        m.cyl(0.21, 0.21, 0.04, 0, 0.36, 0.12, C.gold, { rx: Math.PI / 2, seg: 18, dry: true });
        m.cyl(0.18, 0.18, 0.02, 0, 0.36, 0.155, 0xfff6e0, { rx: Math.PI / 2, seg: 18, glow: 0.45 });
      });
      for (const s of [-1, 1]) chimney(m, s * 0.94, 1.36, -0.12, 0.62, { w: 0.22 });
      // 승강장 지붕
      for (const x of [-1.5, -0.62, 0.62, 1.5]) { m.cyl(0.035, 0.03, 0.92, x, 0, 0.94, 0x3f6f5e, { seg: 7, dry: true }); for (const s of [-1, 1]) m.box(0.03, 0.24, 0.03, x + s * 0.07, 0.72, 0.94, 0x3f6f5e, { ...DRY, rz: s * -0.7 }); }
      for (let i = 0; i < 12; i++) m.sheet([-1.62 + i * 0.27, 0.92, 1.12], [-1.35 + i * 0.27, 0.92, 1.12], [-1.35 + i * 0.27, 1.06, 0.5], [-1.62 + i * 0.27, 1.06, 0.5], i % 2 ? 0x6fae98 : C.cream);
    });
    // 걸상과 짐, 신호기
    m.put(-1.2, 0.2, 0.5, () => { m.box(0.5, 0.03, 0.16, 0, 0.17, 0, C.woodLight, DRY); m.box(0.5, 0.12, 0.03, 0, 0.24, -0.08, C.woodLight, DRY); for (const x of [-0.2, 0.2]) m.box(0.03, 0.17, 0.14, x, 0, 0, C.ironDark, DRY); });
    m.put(1.26, 0.2, 0.5, () => { m.block(0.26, 0.18, 0.15, 0, 0, 0, 0xa8623c, { b: 0.02, dry: true }); m.block(0.2, 0.13, 0.13, 0.02, 0.18, 0, 0x4f7f9c, { b: 0.02, dry: true }); m.ring(0.035, 0.01, 0, 0.32, 0, C.ironDark, { rx: Math.PI / 2, seg: 7, sides: 4, dry: true }); }, 0.3);
    m.put(-1.66, 0.2, 0.76, () => { m.cyl(0.025, 0.025, 1.1, 0, 0, 0, C.ironDark, { seg: 6 }); m.box(0.1, 0.24, 0.06, 0, 0.9, 0.02, C.ironDark); m.ball(0.032, 0.032, 0.02, 0, 1.07, 0.055, 0xff5a4a, { seg: 7, rings: 5, glow: -0.4 }); m.ball(0.032, 0.032, 0.02, 0, 0.97, 0.055, 0x5fe08a, { seg: 7, rings: 5, glow: -1 }); });
    tuft(m, 2.86, 1.8, 1, C.leaf);
    tuft(m, -2.86, -1.8, 1, C.leaf);
  },
  moving: [
    { at: [0, 1.68, 0.36], motion: "clock-h", draw: (m) => { m.box(0.022, 0.1, 0.012, 0, -0.015, 0, C.navy, DRY); } },
    { at: [0, 1.68, 0.37], motion: "clock-m", draw: (m) => { m.box(0.015, 0.155, 0.012, 0, -0.02, 0, C.navy, DRY); } },
  ],
  smoke: [[0.94, 2.3, -0.36]],
  lights: [[-1.0, 0.9, 1.5, 0xffb35c], [1.0, 0.9, 1.5, 0xffb35c]],
};

/** 기차: 기관차와 객차(앞이 z+). 철길을 따라 따로 움직인다 */
export const TRAIN: readonly { gap: number; draw: (m: Mesher) => void }[] = [
  {
    gap: 0,
    draw: (m) => {
      const g = 0x2f7f64;
      m.block(0.34, 0.09, 0.74, 0, 0.1, 0, C.ironDark, { b: 0.02, dry: true });
      m.cyl(0.135, 0.135, 0.44, 0, 0.31, -0.08, g, { rx: Math.PI / 2, seg: 14, dry: true });
      m.cyl(0.142, 0.142, 0.05, 0, 0.31, 0.34, C.ironDark, { rx: Math.PI / 2, seg: 14, dry: true });
      m.cyl(0.05, 0.05, 0.03, 0, 0.33, 0.39, 0xfff0b8, { rx: Math.PI / 2, seg: 10, glow: 1 });
      for (const z of [0.05, 0.2]) m.ring(0.138, 0.012, 0, 0.31, z, C.gold, { rx: Math.PI / 2, seg: 14, sides: 4, dry: true });
      m.block(0.36, 0.42, 0.28, 0, 0.18, -0.22, 0xc9474a, { b: 0.03 });
      m.block(0.44, 0.05, 0.38, 0, 0.6, -0.22, C.ironDark, { b: 0.02 });
      for (const s of [-1, 1]) m.box(0.01, 0.14, 0.14, s * 0.182, 0.4, -0.22, C.glass, { glow: 1 });
      m.box(0.2, 0.12, 0.01, 0, 0.42, -0.075, C.glass, { glow: 1 });
      m.cyl(0.04, 0.055, 0.17, 0, 0.42, 0.26, C.ironDark, { seg: 10, dry: true });
      m.cyl(0.075, 0.07, 0.05, 0, 0.58, 0.26, C.gold, { seg: 10 });
      m.ball(0.05, 0.05, 0.05, 0, 0.46, 0.08, C.gold, { seg: 9, rings: 6 });
      for (const s of [-1, 1]) for (const [z, r] of [[-0.24, 0.1], [0.0, 0.1], [0.24, 0.075]] as const) { m.cyl(r, r, 0.03, s * 0.165 - 0.015, r + 0.005, z, C.red, { rz: -Math.PI / 2, seg: 14, dry: true }); m.cyl(r * 0.4, r * 0.4, 0.036, s * 0.165 - 0.018, r + 0.005, z, C.gold, { rz: -Math.PI / 2, seg: 8, dry: true }); }
      for (const s of [-1, 1]) m.box(0.012, 0.025, 0.3, s * 0.19, 0.1, -0.12, C.steel, DRY);
      m.prism(0.3, 0.1, 0.16, 0, 0.03, 0.42, C.red, { dry: true });
    },
  },
  ...[0x4a8fbf, 0xe0a63a].map((color, i) => ({
    gap: 0.72 + i * 0.68,
    draw: (m: Mesher) => {
      m.block(0.34, 0.07, 0.6, 0, 0.1, 0, C.ironDark, { b: 0.015, dry: true });
      m.block(0.36, 0.2, 0.58, 0, 0.16, 0, color, { b: 0.03, dry: true });
      m.box(0.365, 0.03, 0.585, 0, 0.24, 0, C.cream, DRY);
      for (const x of [-0.16, 0.16]) for (const z of [-0.26, 0, 0.26]) m.box(0.025, 0.24, 0.025, x, 0.35, z, C.cream, DRY);
      m.box(0.3, 0.18, 0.5, 0, 0.36, 0, 0xffe7b0, { glow: 0.35 });
      m.block(0.42, 0.05, 0.66, 0, 0.58, 0, shade(color, -0.12), { b: 0.02 });
      m.box(0.22, 0.03, 0.5, 0, 0.63, 0, C.cream);
      for (const s of [-1, 1]) for (const z of [-0.18, 0.18]) m.cyl(0.075, 0.075, 0.03, s * 0.165 - 0.015, 0.08, z, C.ironDark, { rz: -Math.PI / 2, seg: 12, dry: true });
      m.box(0.05, 0.03, 0.14, 0, 0.12, 0.36, C.ironDark, DRY);
    },
  })),
];

const tower: Model = {
  draw: (m) => {
    const red = 0xe0574b;
    const H = 4.6;
    // 네 다리: 아래로 갈수록 벌어진다
    const spread = (y: number) => 0.09 + 0.98 * Math.pow(1 - y / H, 1.9);
    const levels = [0.1, 0.55, 1.05, 1.6, 2.15, 2.7, 3.2, 3.7, 4.15, H];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      m.block(0.42, 0.14, 0.42, sx * spread(0), 0, sz * spread(0), C.stoneLight, { b: 0.03 });
      for (let i = 0; i + 1 < levels.length; i++) {
        const [a, b] = [levels[i], levels[i + 1]];
        m.rod([[sx * spread(a), a, sz * spread(a)], [sx * spread(b), b, sz * spread(b)]], 0.05 - i * 0.003, i % 2 ? C.white : red, { seg: 5, dry: true });
      }
    }
    for (let i = 0; i + 1 < levels.length; i++) {
      const [a, b] = [levels[i], levels[i + 1]];
      const [ra, rb] = [spread(a), spread(b)];
      const c = i % 2 ? C.white : red;
      for (let s = 0; s < 4; s++) m.put(0, 0, 0, () => {
        if (i > 0 || s % 2) {
          m.rod([[-ra, a, ra], [rb, b, rb]], 0.02, c, { seg: 4, dry: true });
          m.rod([[ra, a, ra], [-rb, b, rb]], 0.02, c, { seg: 4, dry: true });
        }
        m.rod([[-rb, b, rb], [rb, b, rb]], 0.026, c, { seg: 4, dry: true });
      }, (s * Math.PI) / 2);
    }
    // 전망대 둘과 접시
    for (const [y, w] of [[1.6, 1.12], [3.2, 0.54]] as const) {
      m.block(w, 0.08, w, 0, y, 0, C.stoneLight, { b: 0.02 });
      around(m, w, w, (len, half) => railing(m, 0, y + 0.08, half - 0.03, len, { h: 0.16, color: C.white, gap: 0.16 }));
    }
    m.box(0.62, 0.34, 0.62, 0, 1.68, 0, 0x4a6f9c, DRY);
    around(m, 0.62, 0.62, (_, half) => m.box(0.46, 0.18, 0.02, 0, 1.76, half, C.glass, { glow: 1 }));
    for (const [y, a, s] of [[2.5, 0.5, 1], [2.85, 2.6, 0.8], [3.6, -1.2, 0.7]] as const) m.put(0, y, 0, () => {
      m.lathe([[0, 0], [0.12 * s, 0.025 * s], [0.2 * s, 0.09 * s]], 0, 0, 0.36, C.white, { rx: Math.PI / 2, seg: 12, dry: true });
      m.lathe([[0.2 * s, 0.09 * s], [0.12 * s, 0.03 * s], [0, 0.006]], 0, 0, 0.36, shade(C.white, -0.12), { rx: Math.PI / 2, seg: 12, dry: true });
      m.rod([[0, 0, 0.36], [0, 0, 0.52]], 0.012, C.ironDark, { seg: 4, dry: true });
    }, a);
    m.cyl(0.05, 0.02, 0.9, 0, H, 0, C.white, { seg: 6, dry: true });
    for (let i = 0; i < 3; i++) m.box(0.3 - i * 0.07, 0.02, 0.02, 0, H + 0.2 + i * 0.2, 0, C.iron, DRY);
    m.ball(0.075, 0.075, 0.075, 0, H + 0.94, 0, 0xff4a3c, { seg: 9, rings: 6, glow: -1 });
    for (const [x, z] of [[-1, 1], [1, -1]] as const) m.ball(0.05, 0.05, 0.05, x * spread(2.7), 2.72, z * spread(2.7), 0xff4a3c, { seg: 7, rings: 5, glow: -1 });
    // 기계실
    m.put(0, 0, 0, () => { m.block(0.6, 0.5, 0.5, 0, 0, 0, 0xd9dee4, { b: 0.03 }); m.box(0.18, 0.34, 0.02, -0.12, 0.02, 0.25, 0x4a6f9c, DRY); for (let i = 0; i < 4; i++) m.box(0.17, 0.02, 0.015, 0.14, 0.2 + i * 0.045, 0.252, C.iron, DRY); });
  },
  lights: [[0, 0.3, 1.8, 0xff8a7a]],
};

const lab: Model = {
  clearness: 0.4,
  draw: (m) => {
    const w = 0xf5f7fb;
    const blue = 0x4fc3f0;
    m.cyl(1.92, 1.9, 0.1, 0, 0, 0, 0xcfd6de, { seg: 32 });
    m.ring(1.78, 0.025, 0, 0.11, 0, blue, { seg: 36, sides: 4, glow: -0.9 });
    // 가운데 건물
    m.lathe([[1.16, 0], [1.2, 0.12], [1.2, 0.86], [1.12, 1.0], [0.86, 1.06]], 0, 0.08, -0.2, w, { seg: 28, dry: true });
    m.cyl(1.215, 1.215, 0.3, 0, 0.48, -0.2, C.glass, { seg: 28, open: true, glow: 1 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; m.box(0.05, 0.36, 0.03, Math.sin(a) * 1.215, 0.45, -0.2 + Math.cos(a) * 1.215, w, { ry: a, dry: true }); }
    m.ring(1.2, 0.022, 0, 0.42, -0.2, blue, { seg: 32, sides: 4, glow: -1 });
    // 유리 돔 안의 별
    m.cyl(0.86, 0.86, 0.06, 0, 1.12, -0.2, 0xdfe5ec, { seg: 24 });
    m.cyl(0.13, 0.06, 0.3, 0, 1.16, -0.2, C.steel, { seg: 10, dry: true });
    for (let i = 0; i < 3; i++) m.ring(0.3 + i * 0.07, 0.014, 0, 1.62, -0.2, [C.gold, blue, 0xff8fb0][i], { rx: 0.5 + i * 0.9, ry: i * 1.1, seg: 22, sides: 4, dry: true, glow: -0.3 });
    m.put(0, 1.62, -0.2, () => { star(m, 0, 0, 0, 0.2, C.yellow, true); m.put(0, 0, 0, () => star(m, 0, 0, 0, 0.2, C.yellow, true), Math.PI / 2); });
    // 옆 건물 둘과 이음 통로
    for (const s of [-1, 1]) {
      m.put(s * 1.3, 0.08, 0.72, () => {
        m.lathe([[0.42, 0], [0.45, 0.08], [0.45, 0.5], [0.3, 0.72], [0, 0.78]], 0, 0, 0, w, { seg: 18 });
        m.cyl(0.456, 0.456, 0.16, 0, 0.26, 0, C.glass, { seg: 18, open: true, glow: 1 });
        m.ring(0.452, 0.016, 0, 0.21, 0, s < 0 ? 0xff8fb0 : 0x8be08a, { seg: 20, sides: 4, glow: -1 });
      });
      m.cyl(0.15, 0.15, 0.62, s * 0.72, 0.36, 0.34, w, { rz: s * -Math.PI / 2, ry: 0, seg: 10, dry: true });
    }
    // 현관
    m.put(0, 0.08, 1.06, () => {
      m.block(0.9, 0.86, 0.5, 0, 0, 0, w, { b: 0.08 });
      m.box(0.54, 0.62, 0.02, 0, 0.02, 0.25, 0x33506b, { glow: 0.55 });
      m.box(0.02, 0.62, 0.03, 0, 0.02, 0.255, blue, { glow: -1 });
      m.box(0.66, 0.04, 0.03, 0, 0.67, 0.25, blue, { glow: -1 });
      m.block(1.06, 0.06, 0.3, 0, 0.8, 0.28, 0x4a6f9c, { b: 0.02 });
      m.box(0.8, 0.05, 0.36, 0, -0.06, 0.4, 0xdfe5ec, DRY);
    });
    // 햇빛판과 안테나
    for (const s of [-1, 1]) m.put(s * 1.3, 0.1, -1.18, () => {
      m.cyl(0.03, 0.03, 0.42, 0, 0, 0, C.iron, { seg: 6 });
      m.put(0, 0.44, 0, () => { m.box(0.66, 0.03, 0.46, 0, 0, 0, C.steel, DRY); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.box(0.195, 0.01, 0.2, -0.215 + i * 0.215, 0.03, -0.11 + j * 0.22, 0x2d4f8c, { dry: true, glow: -0.05 }); }, 0, 1, 0.55);
    }, s * 0.3);
    m.cyl(0.025, 0.012, 1.1, 0.72, 1.08, -0.72, C.steel, { seg: 6, dry: true });
    m.ball(0.045, 0.045, 0.045, 0.72, 2.2, -0.72, 0xff4a3c, { seg: 7, rings: 5, glow: -1 });
    for (const s of [-1, 1]) potted(m, s * 0.66, 1.62, 0.9, { y: 0.1, bloom: 0x9fd8ff });
  },
  clear: (m) => {
    m.ball(0.84, 0.92, 0.84, 0, 1.16, -0.2, 0xd2f0fb, { seg: 24, rings: 14, half: true, glow: 0.15 });
  },
  moving: [{
    at: [-0.78, 1.08, -0.62],
    motion: "turn",
    rate: 0.4,
    draw: (m) => {
      m.cyl(0.05, 0.05, 0.22, 0, 0, 0, C.steel, { seg: 8, dry: true });
      m.put(0, 0.3, 0, () => {
        m.lathe([[0, 0], [0.18, 0.03], [0.32, 0.13]], 0, 0, 0, C.white, { seg: 16, dry: true });
        m.lathe([[0.32, 0.135], [0.18, 0.04], [0, 0.008]], 0, 0, 0, 0xd5dbe2, { seg: 16, dry: true });
        m.rod([[0, 0, 0], [0, 0.24, 0]], 0.012, C.iron, { seg: 4, dry: true });
        m.ball(0.03, 0.03, 0.03, 0, 0.25, 0, 0xff4a3c, { seg: 6, rings: 4, glow: -1 });
      }, 0, 1, 0.75);
    },
  }],
  lights: [[0, 1.5, 1.8, 0x7fd6ff], [-1.3, 0.8, 1.2, 0xff9fc0], [1.3, 0.8, 1.2, 0x9fe8a8]],
};

const blueBand = 0x4a8fbf;

/** 로켓이 서 있는 발사대 바닥의 높이 */
export const PAD_Y = 0.42;

const rocket: Model = {
  draw: (m) => {
    m.cyl(1.86, 1.8, 0.12, 0, 0, 0, 0xc6c4bf, { seg: 8, turn: Math.PI / 8, flat: true });
    m.cyl(1.16, 1.06, 0.22, 0, 0.1, 0, 0xaaa8a4, { seg: 24 });
    m.ring(1.02, 0.03, 0, 0.325, 0, C.yellow, { seg: 28, sides: 4, dry: true });
    for (let i = 0; i < 16; i++) if (i % 2) { const a = (i / 16) * TAU; m.box(0.24, 0.012, 0.12, Math.sin(a) * 1.44, 0.12, Math.cos(a) * 1.44, C.yellow, { ry: a, dry: true }); }
    m.cyl(0.42, 0.42, 0.02, 0, 0.315, 0, 0x4a4540, { seg: 18, dry: true });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; m.box(0.1, 0.18, 0.1, Math.sin(a) * 0.5, 0.3, Math.cos(a) * 0.5, C.iron, DRY); }
    // 받침탑
    m.put(-0.98, 0.1, -0.42, () => {
      const H = 3.5;
      const c = 0xe0574b;
      for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) m.box(0.055, H, 0.055, x, 0, z, c, DRY);
      for (let i = 0; i < 8; i++) {
        const y = (i * H) / 8;
        for (let s = 0; s < 4; s++) m.put(0, 0, 0, () => { m.rod([[-0.19, y, 0.19], [0.19, y + H / 8, 0.19]], 0.016, C.white, { seg: 4, dry: true }); m.box(0.4, 0.03, 0.035, 0, y + H / 8 - 0.02, 0.19, c, DRY); }, (s * Math.PI) / 2);
      }
      m.block(0.52, 0.06, 0.52, 0, H, 0, C.white, { b: 0.015 });
      m.cyl(0.02, 0.01, 0.42, 0, H + 0.06, 0, C.steel, { seg: 5 });
      m.ball(0.045, 0.045, 0.045, 0, H + 0.5, 0, 0xff4a3c, { seg: 7, rings: 5, glow: -1 });
      for (const y of [1.15, 2.35]) { m.box(0.6, 0.06, 0.16, 0.42, y, 0.16, C.white, { ...DRY, ry: -0.42 }); m.box(0.06, 0.12, 0.2, 0.7, y - 0.03, 0.29, c, { ...DRY, ry: -0.42 }); }
      for (let i = 0; i < 18; i++) m.box(0.12, 0.016, 0.016, 0, 0.12 + i * 0.19, 0.225, C.steel, DRY);
    });
    // 연료통, 울타리, 확성기
    m.put(1.24, 0.1, -0.72, () => { m.cyl(0.24, 0.24, 0.74, 0, 0, 0, C.white, { seg: 14 }); m.ball(0.24, 0.13, 0.24, 0, 0.74, 0, C.white, { seg: 14, rings: 8 }); m.ring(0.243, 0.018, 0, 0.3, 0, blueBand, { seg: 14, sides: 4, dry: true }); star(m, 0, 0.52, 0.245, 0.09, C.gold); });
    m.rod([[1.1, 0.16, -0.5], [0.72, 0.14, -0.2], [0.42, 0.34, -0.1]], 0.035, C.ironDark, { seg: 6, dry: true });
    m.put(1.1, 0.1, 0.98, () => { m.block(0.42, 0.34, 0.3, 0, 0, 0, 0xd9dee4, { b: 0.03 }); m.box(0.34, 0.16, 0.02, 0, 0.14, 0.15, 0x2f4a63, { glow: 0.35 }); for (let i = 0; i < 3; i++) m.ball(0.018, 0.018, 0.012, -0.1 + i * 0.1, 0.08, 0.155, [0xff5a4a, C.yellow, 0x5fe08a][i], { seg: 6, rings: 4, glow: -1 }); }, -0.4);
    flag(m, -1.28, 0.1, 0.98, 1.0, 0x5a63b8, { size: 0.4 });
  },
  moving: [{
    at: [0, PAD_Y, 0],
    motion: "fly",
    draw: (m) => {
      m.lathe([[0.2, 0], [0.26, 0.1], [0.36, 0.42], [0.4, 0.95], [0.37, 1.55], [0.28, 2.05], [0.14, 2.42]], 0, 0.16, 0, C.white, { seg: 20 });
      m.lathe([[0.285, 0], [0.145, 0.38], [0.05, 0.62], [0, 0.68]], 0, 2.2, 0, C.red, { seg: 20 });
      m.ring(0.29, 0.022, 0, 2.21, 0, C.gold, { seg: 20, sides: 5 });
      m.ring(0.4, 0.024, 0, 0.98, 0, C.red, { seg: 20, sides: 5 });
      m.cyl(0.24, 0.17, 0.16, 0, 0.02, 0, C.ironDark, { seg: 14, dry: true });
      m.cyl(0.15, 0.15, 0.02, 0, 0.02, 0, 0xff9a3c, { seg: 12, glow: -0.4 });
      for (let i = 0; i < 4; i++) m.put(0, 0, 0, () => m.plate([[0.28, 0.72], [0.28, 0.24], [0.62, -0.06], [0.66, 0.26], [0.46, 0.62]].reverse() as [number, number][], 0.06, 0, 0, 0, C.red, {}), (i * Math.PI) / 2 + Math.PI / 4);
      // 둥근 창과 안에 보이는 콩
      m.cyl(0.18, 0.18, 0.06, 0, 1.52, 0.33, C.gold, { rx: Math.PI / 2, seg: 18, dry: true });
      m.cyl(0.14, 0.14, 0.03, 0, 1.52, 0.375, 0x8fdcf5, { rx: Math.PI / 2, seg: 18, glow: 0.7 });
      m.ball(0.085, 0.09, 0.03, 0, 1.49, 0.4, C.bean, { seg: 10, rings: 7, dry: true });
      for (const s of [-1, 1]) m.ball(0.012, 0.016, 0.008, s * 0.03, 1.505, 0.428, 0x3b2a22, { seg: 5, rings: 3, dry: true });
      star(m, 0, 0.7, 0.41, 0.12, C.gold);
    },
  }],
  lights: [[0, 0.6, 2.4, 0xffd08a], [-1.0, -0.4, 1.4, 0xff9a8a]],
};

export const CIVIC: Record<string, Model> = { school, library, observatory, archive, pagoda, station, tower, lab, rocket };
