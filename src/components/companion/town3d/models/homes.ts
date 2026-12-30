import { mix, shade, type Mesher } from "../mesher";
import { C, barrel, chimney, crate, crenels, door, fenceRun, flag, flower, gable, hangSign, pane, patches, potted, shingles, spire, sprout, stoneBase, thatch, timberBox, tuft, wallLamp } from "../parts";
import type { Model } from "./model";

const DRY = { dry: true } as const;

/** 천막: 누비 천을 장대에 두르고 말뚝으로 당긴다 */
const tent: Model = {
  draw: (m) => {
    const H = 1.22;
    const W = 0.78;
    const D = 0.8;
    const cloth = [0xf0dcb4, 0xe6cb98, 0xf6e8c8, 0xdcb987];
    for (const s of [-1, 1]) {
      const rows = 4;
      const cols = 4;
      const P = (u: number, v: number): number[] => {
        // u: 앞뒤(-1~1), v: 0(땅)~1(용마루). 가운데가 살짝 처진다
        const sag = 0.09 * Math.sin(v * Math.PI) * (0.55 + 0.45 * Math.cos(u * 2.6));
        return [s * (W * (1 - v) - sag * 0.8), H * v - sag * 0.35 + 0.02, u * D * (1 - 0.05 * v)];
      };
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const [u0, u1] = [-1 + (2 * c) / cols, -1 + (2 * (c + 1)) / cols];
          const [v0, v1] = [r / rows, (r + 1) / rows];
          const color = shade(cloth[(r * 3 + c * 5 + (s > 0 ? 1 : 0)) % 4], m.range(-0.04, 0.03));
          m.sheet(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), color, { sway: 0.012 });
        }
      }
      // 앞자락을 걷어 묶었다
      m.sheet([s * W * 0.98, 0.02, D], [s * W * 0.62, 0.02, D + 0.14], [s * W * 0.34, H * 0.62, D + 0.07], [s * 0.02, H * 0.97, D], shade(cloth[2], -0.03), { dry: true });
      m.ring(0.05, 0.02, s * W * 0.55, H * 0.38, D + 0.1, C.red, { rx: Math.PI / 2, seg: 7, sides: 4, dry: true });
      // 말뚝과 당김줄
      for (const z of [-0.62, 0, 0.62]) {
        m.rod([[s * W * 0.46, H * 0.52, z * D], [s * (W + 0.17), 0.03, z * 0.98]], 0.009, 0xc9ad7c, { seg: 3, dry: true });
        m.cyl(0.022, 0.03, 0.12, s * (W + 0.17), 0, z * 0.98, C.woodDark, { seg: 5 });
      }
    }
    // 장대
    for (const z of [-D, D]) for (const s of [-1, 1]) m.rod([[s * W * 0.97, 0, z], [-s * 0.13, H + 0.2, z]], 0.032, C.wood, { seg: 5, vary: 0.08 });
    m.rod([[0, H + 0.01, -D - 0.08], [0, H + 0.01, D + 0.08]], 0.03, C.woodDark, { seg: 5 });
    // 안쪽: 어두운 속과 짚자리, 담요
    m.sheet([-W * 0.9, 0.02, -D + 0.04], [W * 0.9, 0.02, -D + 0.04], [0, H * 0.95, -D + 0.04], [0, H * 0.95, -D + 0.04], 0x7f6242, DRY);
    m.block(0.62, 0.1, 1.05, -0.16, 0, -0.12, C.straw, { b: 0.04, vary: 0.06, dry: true });
    m.block(0.6, 0.07, 0.6, -0.16, 0.09, 0.05, 0xc4604f, { b: 0.03, dry: true });
    m.block(0.4, 0.1, 0.2, -0.16, 0.1, -0.52, C.white, { b: 0.04, dry: true });
    // 문가의 꾸러미와 항아리
    m.ball(0.14, 0.12, 0.14, 0.4, 0.11, 0.52, 0xa9744a, { seg: 7, rings: 5, bump: 0.08, flat: true, dry: true });
    m.lathe([[0.05, 0], [0.11, 0.08], [0.1, 0.17], [0.05, 0.22], [0.065, 0.25]], -0.62, 0, 0.98, 0xc97c52, { seg: 9, dry: true });
  },
  lights: [[0, 0.75, 1.3, 0xffb35c]],
};

/** 초가 오두막: 흙벽에 볏짚 지붕 */
const hutA: Model = {
  draw: (m) => {
    m.put(0, 0, 0, () => {
    stoneBase(m, 1.46, 1.16, 0.16);
    timberBox(m, 1.42, 0.86, 1.12, 0.14, 0xe9cfa0, C.woodDark, { brace: false });
    patches(m, 1.3, 0.6, 0.3, 0.57, 0xd2b27d, 5, { bw: 0.16, bh: 0.06 });
    // 볏짚 지붕: 앞뒤 면을 층층이
    for (const s of [0, Math.PI]) {
      m.put(0, 0, 0, () => {
        const layers = 4;
        for (let l = 0; l < layers; l++) {
          const y0 = 0.86 + l * 0.19;
          const z0 = 0.86 - l * 0.2;
          const w = 1.92 - l * 0.12;
          const n = 9;
          for (let i = 0; i < n; i++) {
            const x0 = -w / 2 + (i * w) / n;
            const x1 = x0 + w / n;
            const c = shade(C.straw, m.range(-0.1, 0.08) - l * 0.012);
            const drop = m.range(0.04, 0.15);
            m.face([x0, y0, z0], [x1, y0, z0], [x1 * 0.95, y0 + 0.27, z0 - 0.26], [x0 * 0.95, y0 + 0.27, z0 - 0.26], c);
            m.face([x0, y0 - drop, z0 - 0.02], [x1, y0 - m.range(0.04, 0.13), z0 - 0.02], [x1, y0, z0], [x0, y0, z0], shade(c, -0.13));
          }
        }
      }, s);
    }
    for (const s of [-1, 1]) m.put(0, 0, 0, () => {
      m.plate([[-0.8, 0.86], [0.8, 0.86], [0.12, 1.62], [-0.12, 1.62]], 0.1, 0, 0, 0.86, C.strawDark, { vary: 0.05 });
      m.box(0.34, 0.24, 0.03, 0, 0.98, 0.93, C.woodDark, DRY);
    }, (s * Math.PI) / 2);
    m.cyl(0.1, 0.1, 1.86, -0.93, 1.66, 0, C.strawDark, { rz: -Math.PI / 2, seg: 7 });
    for (let i = 0; i < 5; i++) m.box(0.05, 0.15, 0.26, -0.7 + i * 0.35, 1.6, 0, C.woodDark, { rx: 0 });
    door(m, -0.24, 0.12, 0.57, { h: 0.68, w: 0.42, color: C.wood });
    pane(m, 0.38, 0.45, 0.57, 0.26, 0.24, { frame: C.woodDark });
    m.put(0, 0, 0, () => pane(m, 0, 0.45, 0.72, 0.24, 0.22, { frame: C.woodDark }), Math.PI / 2);
    // 처마에 매단 옥수수와 벽에 기댄 장작
    for (let i = 0; i < 4; i++) m.ball(0.032, 0.075, 0.032, 0.14 + i * 0.07, 0.76 - (i % 2) * 0.02, 0.63, i % 2 ? 0xf0b43c : 0xe2733c, { seg: 5, rings: 4, dry: true });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) m.cyl(0.055, 0.055, 0.36, 0.83, 0.055 + r * 0.095, -0.38 + (i + r * 0.5) * 0.115, C.wood, { seg: 6, rz: -Math.PI / 2, vary: 0.14 });
    m.lathe([[0.06, 0], [0.14, 0.1], [0.13, 0.22], [0.07, 0.28], [0.09, 0.32]], 0.42, 0, 0.78, 0xb86a45, { seg: 10 });
    sprout(m, 0.0, 1.74, 0, 0.8);
    }, 0, 0.88);
  },
  lights: [[-0.1, 0.95, 1.4, 0xffb35c]],
};

/** 둥근 초가집 */
const hutB: Model = {
  draw: (m) => {
    m.put(0, 0, 0, () => {
    const R = 0.72;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      m.block(0.3, m.range(0.16, 0.21), 0.14, Math.sin(a) * (R + 0.02), 0, Math.cos(a) * (R + 0.02), C.stone, { ry: a, b: 0.035, vary: 0.12 });
    }
    m.cyl(R, R * 0.97, 0.9, 0, 0.1, 0, 0xf0d7aa, { seg: 20, dry: true, from: 0xd9ba88 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      m.cyl(0.045, 0.04, 0.9, Math.sin(a) * (R + 0.005), 0.1, Math.cos(a) * (R + 0.005), C.woodDark, { seg: 6, vary: 0.08, dry: true });
    }
    m.ring(R + 0.01, 0.035, 0, 0.93, 0, C.woodDark, { seg: 20, sides: 4, dry: true });
    m.ring(R + 0.015, 0.025, 0, 0.36, 0, 0xc9a066, { seg: 20, sides: 4, dry: true });
    thatch(m, 1.02, 1.0, 0, 0.94, 0, { layers: 5 });
    door(m, 0, 0.1, R - 0.02, { h: 0.52, w: 0.42, arch: true, color: 0x9b6a42 });
    for (const a of [1.15, -1.15, 2.6]) m.put(0, 0, 0, () => pane(m, 0, 0.42, R - 0.01, 0.2, 0.2, { arch: true, frame: C.woodDark, bars: false }), a);
    for (const [x, z, s] of [[0.52, 0.74, 1], [0.68, 0.58, 0.7]] as const) m.lathe([[0.06 * s, 0], [0.14 * s, 0.1 * s], [0.13 * s, 0.22 * s], [0.07 * s, 0.28 * s], [0.09 * s, 0.32 * s]], x, 0, z, s === 1 ? 0xb86a45 : 0xd08a5c, { seg: 10 });
    // 말리는 콩꼬투리 발
    m.rod([[-0.86, 0, 0.42], [-0.86, 0.6, 0.42]], 0.025, C.wood, { seg: 5 });
    m.rod([[-0.62, 0, 0.82], [-0.62, 0.6, 0.82]], 0.025, C.wood, { seg: 5 });
    m.rod([[-0.87, 0.57, 0.4], [-0.61, 0.57, 0.84]], 0.015, C.woodDark, { seg: 4 });
    for (let i = 0; i < 5; i++) m.ball(0.026, 0.085, 0.026, -0.84 + i * 0.05, 0.46, 0.46 + i * 0.085, i % 2 ? 0x8cc152 : 0xb9d36a, { seg: 5, rings: 4, dry: true, sway: 0.02 });
    sprout(m, 0, 1.98, 0, 0.85);
    }, 0, 0.88);
  },
  lights: [[0, 0.98, 1.4, 0xffb35c]],
};

/** 분홍 지붕 집: 흰 벽과 나무 뼈대, 꽃 상자 */
const cottageA: Model = {
  draw: (m, look) => {
    const roof = [0xf0918f, 0xe9849c, 0xf3a27e][look % 3];
    stoneBase(m, 2.12, 1.62, 0.2);
    timberBox(m, 2.06, 1.06, 1.56, 0.18, C.cream, C.woodDark, { brace: true });
    gable(m, { w: 2.06, d: 1.56, y: 1.22, h: 0.98, color: roof, wall: C.cream, rows: 5, cols: 9, trim: C.white });
    for (const s of [-1, 1]) m.put(0, 0, 0, () => {
      pane(m, 0, 1.4, 1.04, 0.26, 0.26, { arch: true, frame: C.woodDark, bars: false });
      m.box(1.3, 0.06, 0.05, 0, 1.32, 1.04, C.woodDark, DRY);
    }, (s * Math.PI) / 2);
    // 현관 지붕
    m.put(-0.42, 0, 0.78, () => {
      shingles(m, { w: 0.92, len: 0.52, angle: 0.55, y: 1.04, z: 0.44, color: roof, rows: 2, cols: 4 });
      for (const s of [-1, 1]) m.box(0.07, 1.06, 0.07, s * 0.38, 0, 0.34, C.white, DRY);
      m.block(0.98, 0.1, 0.52, 0, 0, 0.24, C.stoneLight, { b: 0.03 });
    });
    door(m, -0.42, 0.14, 0.79, { h: 0.78, w: 0.46, color: 0x7fb7a4, frame: C.white, step: false });
    pane(m, 0.52, 0.56, 0.79, 0.44, 0.4, { box: true, shutter: 0x7fb7a4 });
    for (const s of [-1, 1]) m.put(0, 0, 0, () => pane(m, 0.05, 0.56, 1.04, 0.42, 0.4, { shutter: 0x7fb7a4, box: s > 0 }), (s * Math.PI) / 2);
    m.put(0, 0, 0, () => pane(m, 0.4, 0.56, 0.79, 0.4, 0.38, {}), Math.PI);
    chimney(m, 0.62, 1.5, -0.38, 0.86);
    wallLamp(m, 0.02, 0.9, 0.79);
    sprout(m, -0.6, 2.3, 0);
    potted(m, -1.0, 1.0, 0.95, { bloom: 0xff8fa3 });
    potted(m, 0.16, 1.02, 0.8, { bloom: 0xffffff });
    fenceRun(m, 0.86, 1.18, 0.86, { h: 0.36, color: C.white });
    for (let i = 0; i < 6; i++) flower(m, 0.52 + i * 0.14, 0.98 + m.range(-0.05, 0.05), m.range(0.18, 0.28), [0xff8fa3, 0xffd45e, 0xffffff][i % 3]);
  },
  smoke: [[0.62, 2.55, -0.38]],
  lights: [[-0.3, 1.1, 1.7, 0xffb35c], [0.6, 1.05, 1.1, 0xffb35c]],
};

/** 하늘 지붕 집: 앞으로 나온 박공과 둥근 창 */
const cottageB: Model = {
  draw: (m, look) => {
    const roof = [0x74b6e4, 0x6fa8dc, 0x7cc4d4][look % 3];
    stoneBase(m, 2.1, 1.42, 0.2);
    m.box(2.04, 1.04, 1.36, 0, 0.18, 0, C.white, { ...DRY, from: 0xe8dcc4 });
    gable(m, { w: 2.04, d: 1.36, y: 1.2, h: 0.86, color: roof, wall: C.white, rows: 5, cols: 9 });
    // 앞으로 나온 방
    m.put(0.46, 0, 0.62, () => {
      stoneBase(m, 0.98, 0.8, 0.2);
      m.box(0.94, 1.02, 0.76, 0, 0.18, 0, C.white, { ...DRY, from: 0xe8dcc4 });
      m.put(0, 0, 0, () => gable(m, { w: 0.76, d: 0.94, y: 1.18, h: 0.66, color: roof, wall: C.white, rows: 4, cols: 4, side: 0.16, over: 0.16 }), Math.PI / 2);
      pane(m, 0, 0.52, 0.39, 0.46, 0.46, { box: true });
      m.cyl(0.15, 0.15, 0.04, 0, 1.36, 0.385, C.glass, { rx: Math.PI / 2, seg: 14, glow: 1 });
      m.ring(0.16, 0.03, 0, 1.36, 0.41, C.woodLight, { rx: Math.PI / 2, seg: 14, sides: 4, dry: true });
      m.box(0.02, 0.3, 0.03, 0, 1.21, 0.41, C.woodLight, DRY);
      m.box(0.3, 0.02, 0.03, 0, 1.35, 0.41, C.woodLight, DRY);
    });
    door(m, -0.46, 0.14, 0.69, { h: 0.6, w: 0.44, arch: true, color: 0xe08a5a, frame: C.stoneLight, light: false });
    wallLamp(m, -0.84, 0.86, 0.69);
    // 문 앞 넝쿨 아치
    for (const s of [-1, 1]) m.rod([[-0.46 + s * 0.38, 0, 1.12], [-0.46 + s * 0.38, 0.86, 1.12]], 0.03, C.white, { seg: 5, dry: true });
    m.ring(0.38, 0.03, -0.46, 0.86, 1.12, C.white, { rx: Math.PI / 2, rz: Math.PI / 2, arc: Math.PI, seg: 9, sides: 4, dry: true });
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const a = Math.PI * t;
      const side = t < 0.28 ? -1 : t > 0.72 ? 1 : 0;
      const x = side ? -0.46 + side * 0.38 : -0.46 - Math.cos((a - 0.88) * (Math.PI / 1.38)) * 0.38;
      const y = side ? 0.1 + (side < 0 ? t / 0.28 : (1 - t) / 0.28) * 0.76 : 0.86 + Math.sin((a - 0.88) * (Math.PI / 1.38)) * 0.38;
      m.ball(0.085, 0.075, 0.085, x, y, 1.12, C.leaf, { seg: 6, rings: 4, bump: 0.12, flat: true, vary: 0.14 });
      if (i % 2) m.ball(0.035, 0.035, 0.035, x + 0.02, y + 0.04, 1.2, 0xfff2f6, { seg: 5, rings: 3, dry: true });
    }
    for (const s of [-1, 1]) m.put(0, 0, 0, () => pane(m, s * 0.05, 0.52, 1.03, 0.4, 0.42, { shutter: 0xe08a5a }), (s * Math.PI) / 2);
    chimney(m, -0.66, 1.5, -0.34, 0.76, { color: C.stone });
    sprout(m, 0.05, 2.16, 0);
    m.box(0.36, 0.26, 0.24, 1.18, 0.6, 1.16, C.red, DRY);
    m.cyl(0.13, 0.13, 0.36, 1.0, 0.86, 1.16, C.red, { rz: -Math.PI / 2, seg: 10 });
    m.box(0.06, 0.62, 0.06, 1.18, 0, 1.16, C.woodDark, DRY);
    m.box(0.03, 0.16, 0.02, 1.37, 0.84, 1.24, C.yellow, DRY);
    for (let i = 0; i < 5; i++) tuft(m, -1.15 + i * 0.12, 1.2 + m.range(-0.1, 0.1), 0.8, C.leaf);
  },
  smoke: [[-0.66, 2.42, -0.34]],
  lights: [[-0.6, 1.0, 1.4, 0xffb35c], [0.46, 1.4, 1.3, 0xffb35c]],
};

/** 이층집: 돌로 쌓은 아래층 위로 나무 뼈대 위층이 조금 나온다 */
const houseA: Model = {
  draw: (m, look) => {
    const roof = [0x4fa294, 0x5c7fb4, 0xc9694f][look % 3];
    m.box(1.98, 1.16, 1.66, 0, 0, 0, 0xc9c1b4, { ...DRY, from: 0xa9a297 });
    for (const [len, half, ry] of [[1.98, 0.83, 0], [1.98, 0.83, Math.PI], [1.66, 0.99, Math.PI / 2], [1.66, 0.99, -Math.PI / 2]] as const) {
      m.put(0, 0, 0, () => {
        patches(m, len, 1.05, 0.04, half + 0.004, 0xb1a89b, 13, { bw: 0.26, bh: 0.12 });
        patches(m, len, 1.05, 0.04, half + 0.006, 0xdcd5c8, 9, { bw: 0.24, bh: 0.11 });
      }, ry);
    }
    // 위층
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.box(0.09, 0.11, 0.16, -0.9 + i * 0.36, 1.1, s * 0.9, C.woodDeep, DRY);
    m.put(0, 1.18, 0, () => timberBox(m, 2.2, 1.0, 1.86, 0, C.plaster, C.woodDark, { mid: true, brace: true }));
    gable(m, { w: 2.2, d: 1.86, y: 2.16, h: 1.06, color: roof, wall: C.plaster, rows: 6, cols: 9, side: 0.22, trim: C.woodDark });
    door(m, 0, 0.06, 0.84, { h: 0.7, w: 0.5, arch: true, color: 0x8a4b3a, frame: C.stoneLight, light: true });
    for (const s of [-1, 1]) {
      pane(m, s * 0.68, 0.46, 0.84, 0.32, 0.38, { box: true });
      pane(m, s * 0.62, 1.46, 0.95, 0.38, 0.44, { shutter: roof });
    }
    pane(m, 0, 1.46, 0.95, 0.34, 0.44, {});
    for (const s of [-1, 1]) m.put(0, 0, 0, () => {
      pane(m, 0.3, 0.46, 1.0, 0.34, 0.38, {});
      pane(m, -0.02, 1.46, 1.12, 0.38, 0.44, { shutter: roof });
      pane(m, 0, 2.46, 1.12, 0.26, 0.26, { arch: true, bars: false, frame: C.woodDark });
    }, (s * Math.PI) / 2);
    // 발코니
    m.box(0.92, 0.06, 0.32, 0, 1.24, 1.08, C.wood, DRY);
    for (let i = 0; i <= 7; i++) m.box(0.03, 0.26, 0.03, -0.44 + i * 0.126, 1.28, 1.22, C.white, DRY);
    m.box(0.96, 0.05, 0.05, 0, 1.54, 1.22, C.white, DRY);
    chimney(m, 0.74, 2.3, -0.46, 1.1, { w: 0.34 });
    sprout(m, -0.7, 3.32, 0, 1.1);
    potted(m, -0.5, 1.12, 0.95, { bloom: 0xffc6d4 });
    barrel(m, 1.18, 0.62, 1.1);
    crate(m, 1.2, 0.18, 0.95, { ry: 0.3, fill: 0xe2574c });
  },
  smoke: [[0.74, 3.62, -0.46]],
  lights: [[0.3, 1.2, 1.8, 0xffb35c], [-0.7, 1.15, 1.1, 0xffb35c], [0.75, 1.15, 1.1, 0xffb35c]],
};

/** 다락방 이층집: 내민창과 다락창, 붉은 벽돌 */
const houseB: Model = {
  draw: (m, look) => {
    const roof = [0x5b6e90, 0x74b252, 0x8b6bb0][look % 3];
    stoneBase(m, 1.96, 1.76, 0.2);
    m.box(1.9, 1.96, 1.7, 0, 0.18, 0, C.brick, { ...DRY, from: C.brickDark });
    for (const [len, half, ry] of [[1.9, 0.85, 0], [1.9, 0.85, Math.PI], [1.7, 0.95, Math.PI / 2], [1.7, 0.95, -Math.PI / 2]] as const) {
      m.put(0, 0, 0, () => {
        patches(m, len, 1.8, 0.24, half + 0.004, 0xdb8267, 20);
        patches(m, len, 1.8, 0.24, half + 0.006, 0xb35a43, 14);
        m.box(len + 0.06, 0.08, 0.05, 0, 1.1, half + 0.015, C.cream, DRY);
        m.box(len + 0.1, 0.09, 0.08, 0, 2.06, half + 0.03, C.cream, DRY);
      }, ry);
    }
    gable(m, { w: 1.9, d: 1.7, y: 2.12, h: 1.12, color: roof, wall: C.brick, rows: 6, cols: 8 });
    // 다락창
    m.put(0.36, 2.2, 0.5, () => {
      m.box(0.56, 0.6, 0.62, 0, 0, 0, C.cream, DRY);
      pane(m, 0, 0.12, 0.32, 0.3, 0.32, {});
      m.put(0, 0, 0, () => gable(m, { w: 0.62, d: 0.56, y: 0.58, h: 0.3, color: roof, wall: C.cream, rows: 2, cols: 3, side: 0.08, over: 0.08 }), Math.PI / 2);
    });
    // 아래층 내민창
    m.put(0.44, 0, 0.92, () => {
      m.box(0.78, 0.32, 0.3, 0, 0, 0, C.cream, DRY);
      m.box(0.74, 0.62, 0.26, 0, 0.32, 0, C.glass, { glow: 1 });
      for (const x of [-0.37, -0.12, 0.12, 0.37]) m.box(0.05, 0.62, 0.05, x, 0.32, 0.13, C.white, DRY);
      m.box(0.74, 0.04, 0.05, 0, 0.6, 0.135, C.white, DRY);
      shingles(m, { w: 0.92, len: 0.34, angle: 0.6, y: 0.94, z: 0.24, color: roof, rows: 2, cols: 4 });
    });
    door(m, -0.46, 0.14, 0.86, { h: 0.84, w: 0.48, color: 0x3f7f74, frame: C.white, light: false });
    shingles(m, { w: 0.82, len: 0.32, angle: 0.5, y: 1.12, z: 1.12, color: roof, rows: 2, cols: 3 });
    wallLamp(m, -0.06, 0.92, 0.86);
    for (const x of [-0.5, 0.44]) pane(m, x, 1.36, 0.86, 0.36, 0.46, { shutter: 0x3f7f74 });
    for (const s of [-1, 1]) m.put(0, 0, 0, () => {
      for (const x of [-0.4, 0.4]) {
        pane(m, x, 0.44, 0.96, 0.32, 0.42, {});
        pane(m, x, 1.36, 0.96, 0.32, 0.44, {});
      }
      m.cyl(0.17, 0.17, 0.04, 0, 2.52, 0.945, C.glass, { rx: Math.PI / 2, seg: 14, glow: 1 });
      m.ring(0.18, 0.03, 0, 2.52, 0.97, C.cream, { rx: Math.PI / 2, seg: 14, sides: 4, dry: true });
    }, (s * Math.PI) / 2);
    chimney(m, -0.6, 2.5, -0.4, 0.98, { w: 0.32, color: C.stoneDark });
    sprout(m, -0.3, 3.32, 0, 1.05);
    fenceRun(m, -1.08, 1.18, 0.4, { h: 0.34, color: C.white });
    fenceRun(m, 0.95, 1.3, 0.66, { h: 0.34, color: C.white });
    for (let i = 0; i < 5; i++) flower(m, 0.66 + i * 0.14, 1.18, m.range(0.16, 0.26), [0xffd45e, 0xff8fa3, 0xb79be0][i % 3]);
  },
  smoke: [[-0.6, 3.72, -0.4]],
  lights: [[-0.2, 1.2, 1.7, 0xffb35c], [0.55, 1.25, 1.4, 0xffb35c]],
};

/** 달빛 여관: 큰 지붕 셋, 초승달 간판, 바깥 식탁 */
const inn: Model = {
  draw: (m) => {
    const roof = 0x6a5aa3;
    stoneBase(m, 3.1, 1.9, 0.24);
    m.box(3.04, 1.12, 1.84, 0, 0.2, 0, 0xd2c8b8, { ...DRY, from: 0xb0a797 });
    for (const [len, half, ry] of [[3.04, 0.92, 0], [3.04, 0.92, Math.PI], [1.84, 1.52, Math.PI / 2], [1.84, 1.52, -Math.PI / 2]] as const) m.put(0, 0, 0, () => patches(m, len, 0.96, 0.26, half + 0.004, 0xb7ad9f, 13, { bw: 0.28, bh: 0.12 }), ry);
    m.put(0, 1.32, 0, () => timberBox(m, 3.24, 1.02, 2.02, 0, C.cream, C.woodDark, { mid: false, brace: true }));
    gable(m, { w: 3.24, d: 2.02, y: 2.32, h: 1.18, color: roof, wall: C.cream, rows: 6, cols: 12, trim: C.woodDark });
    // 앞으로 난 박공 둘
    for (const x of [-0.92, 0.92]) {
      m.put(x, 1.32, 0.86, () => {
        timberBox(m, 0.98, 1.02, 0.62, 0, C.cream, C.woodDark, {});
        m.put(0, 0, 0, () => gable(m, { w: 0.86, d: 0.98, y: 1.0, h: 0.7, color: roof, wall: C.cream, rows: 4, cols: 4, side: 0.14, over: 0.14, trim: C.woodDark }), Math.PI / 2);
        pane(m, 0, 0.3, 0.32, 0.46, 0.44, { box: true });
        pane(m, 0, 1.16, 0.32, 0.2, 0.18, { arch: true, bars: false, frame: C.woodDark });
      });
      for (const s of [-1, 1]) m.box(0.08, 0.34, 0.08, x + s * 0.4, 1.04, 1.02, C.woodDeep, { ...DRY, rx: 0.6 });
    }
    door(m, 0, 0.12, 0.93, { h: 0.86, w: 0.7, arch: true, color: 0x7a4a2e, frame: C.stoneLight });
    wallLamp(m, -0.52, 0.98, 0.93);
    wallLamp(m, 0.52, 0.98, 0.93);
    for (const x of [-1.14, 1.14]) pane(m, x, 0.52, 0.93, 0.5, 0.42, { arch: true });
    pane(m, 0, 1.64, 1.02, 0.4, 0.44, { shutter: 0x4c7a8c });
    for (const s of [-1, 1]) m.put(0, 0, 0, () => {
      for (const x of [-0.45, 0.45]) {
        pane(m, x, 0.52, 1.53, 0.34, 0.42, {});
        pane(m, x, 1.64, 1.63, 0.34, 0.44, { shutter: 0x4c7a8c });
      }
      pane(m, 0, 2.62, 1.63, 0.3, 0.3, { arch: true, frame: C.woodDark });
    }, (s * Math.PI) / 2);
    chimney(m, -1.1, 2.7, -0.5, 1.08, { w: 0.36, color: C.stone });
    chimney(m, 1.16, 2.7, -0.42, 0.9, { w: 0.32, color: C.stone });
    // 초승달 간판
    hangSign(m, 1.7, 1.5, 0.98, {
      w: 0.5,
      h: 0.44,
      color: C.navy,
      icon: (q) => {
        for (let i = 0; i < 7; i++) {
          const a = 0.7 + (i / 6) * 4.4;
          const t = Math.sin((i / 6) * Math.PI);
          q.ball(0.02 + 0.03 * t, 0.02 + 0.03 * t, 0.012, Math.cos(a) * 0.11 - 0.01, Math.sin(a) * 0.11, 0, C.yellow, { seg: 6, rings: 4, glow: -0.8 });
        }
      },
    });
    // 바깥 식탁과 걸상, 통
    m.put(-1.02, 0, 1.5, () => {
      m.block(0.72, 0.05, 0.44, 0, 0.38, 0, C.wood, { b: 0.015 });
      for (const x of [-0.26, 0.26]) m.box(0.06, 0.38, 0.32, x, 0, 0, C.woodDark, DRY);
      for (const z of [-0.36, 0.36]) {
        m.block(0.68, 0.05, 0.15, 0, 0.22, z, C.woodLight, { b: 0.015 });
        for (const x of [-0.24, 0.24]) m.box(0.05, 0.22, 0.1, x, 0, z, C.woodDark, DRY);
      }
      for (const [x, z] of [[-0.2, 0.05], [0.14, -0.08]]) {
        m.cyl(0.05, 0.05, 0.11, x, 0.43, z, 0xe9b34a, { seg: 8, dry: true });
        m.ball(0.055, 0.03, 0.055, x, 0.545, z, C.white, { seg: 7, rings: 4, dry: true });
        m.ring(0.035, 0.012, x + 0.065, 0.485, z, 0xe9b34a, { rx: Math.PI / 2, seg: 6, sides: 4, dry: true });
      }
      m.cyl(0.1, 0.08, 0.05, 0.02, 0.43, 0.09, 0xb97a4b, { seg: 9, dry: true });
      m.ball(0.075, 0.05, 0.075, 0.02, 0.48, 0.09, 0xe8c88a, { seg: 7, rings: 4, dry: true });
    });
    barrel(m, 1.42, 1.28, 1.2);
    barrel(m, 1.12, 1.4, 1.0, { fill: 0x7a2f3b });
    sprout(m, 0, 3.6, 0, 1.2);
    for (const s of [-1, 1]) flag(m, s * 1.62, 3.3, 0, 0.5, C.yellow, { size: 0.3, dir: s as 1 | -1 });
  },
  smoke: [[-1.1, 3.98, -0.5], [1.16, 3.8, -0.42]],
  lights: [[0, 1.4, 2.0, 0xffb35c], [-1.1, 1.35, 1.6, 0xffb35c], [1.2, 1.35, 1.6, 0xffb35c]],
};

/** 성의 둥근 탑 하나 */
function turret(m: Mesher, x: number, z: number, r: number, h: number, roofH: number, roof: number, o: { y?: number; windows?: number; stone?: number } = {}) {
  const y = o.y ?? 0;
  const stone = o.stone ?? 0xded8ea;
  m.cyl(r * 1.12, r * 1.02, 0.3, x, y, z, shade(stone, -0.16), { seg: 16 });
  m.cyl(r, r * 0.95, h, x, y + 0.2, z, stone, { seg: 16, from: shade(stone, -0.12) });
  for (let i = 0; i < 12; i++) {
    const a = m.rnd() * Math.PI * 2;
    m.box(0.18, 0.09, 0.03, x + Math.sin(a) * (r * 0.985), y + 0.45 + m.rnd() * (h - 0.6), z + Math.cos(a) * (r * 0.985), shade(stone, m.range(-0.14, -0.05)), { ry: a, dry: true });
  }
  m.cyl(r * 0.96, r * 1.18, 0.16, x, y + h + 0.06, z, shade(stone, -0.08), { seg: 16, dry: true });
  m.cyl(r * 1.18, r * 1.18, 0.1, x, y + h + 0.22, z, stone, { seg: 16, dry: true });
  const n = Math.max(8, Math.round(r * 16));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    m.block(0.13, 0.13, 0.1, x + Math.sin(a) * r * 1.12, y + h + 0.32, z + Math.cos(a) * r * 1.12, stone, { ry: a, b: 0.02, dry: true });
  }
  m.cyl(r * 0.88, r * 0.86, 0.3, x, y + h + 0.3, z, stone, { seg: 14, dry: true });
  spire(m, r * 1.12, roofH, x, y + h + 0.58, z, roof, { rows: 6, seg: 14 });
  const w = o.windows ?? 2;
  for (let k = 0; k < w; k++) {
    for (const a of [0.0, 1.9, -1.9]) {
      m.put(x, 0, z, () => pane(m, 0, y + h * (0.42 + k * 0.3), r * 0.955, 0.14, 0.22, { arch: true, bars: false, frame: shade(stone, -0.2) }), a + k * 0.5);
    }
  }
}

/** 별빛 성 */
const castle: Model = {
  draw: (m) => {
    const wall = 0xded8ea;
    const roof = 0x5a63b8;
    const roof2 = 0x8d67c4;
    // 성 둘레 바닥
    m.cyl(3.35, 3.3, 0.12, 0, 0, 0, 0xcfc7bb, { seg: 28, dry: true, flat: true });
    // 바깥 성벽
    const H = 1.45;
    for (const [len, half, ry, gate] of [[5.0, 2.5, 0, true], [5.0, 2.5, Math.PI, false], [5.0, 2.5, Math.PI / 2, false], [5.0, 2.5, -Math.PI / 2, false]] as const) {
      m.put(0, 0, 0, () => {
        if (gate) {
          for (const s of [-1, 1]) m.box(1.75, H, 0.42, s * 1.62, 0.08, half, wall, { from: shade(wall, -0.14) });
        } else m.box(len, H, 0.42, 0, 0.08, half, wall, { from: shade(wall, -0.14) });
        patches(m, len * 0.94, H - 0.2, 0.2, half + 0.215, shade(wall, -0.1), gate ? 9 : 20, { bw: 0.3, bh: 0.13 });
        m.box(len, 0.09, 0.52, 0, H + 0.02, half, shade(wall, -0.07));
        m.put(0, 0, 0, () => crenels(m, len, H + 0.1, half + 0.17, wall, { size: 0.22, depth: 0.14 }));
      }, ry);
    }
    for (const [x, z] of [[-2.5, 2.5], [2.5, 2.5], [-2.5, -2.5], [2.5, -2.5]] as const) turret(m, x, z, 0.52, 2.15, 1.35, z > 0 ? roof : roof2, { windows: 1 });
    // 성문
    m.put(0, 0, 2.5, () => {
      for (const s of [-1, 1]) turret(m, s * 0.78, 0.12, 0.36, 2.05, 0.95, roof2, { windows: 1 });
      m.box(1.3, 0.72, 0.5, 0, 1.12, 0, wall, {});
      crenels(m, 1.2, 1.84, 0.2, wall, { size: 0.18, depth: 0.12 });
      m.box(0.9, 1.0, 0.1, 0, 0.1, 0.0, 0x4a3426, DRY);
      m.cyl(0.45, 0.45, 0.1, 0, 1.1, -0.05, 0x4a3426, { rx: Math.PI / 2, seg: 16, dry: true });
      for (let i = 0; i < 6; i++) m.box(0.04, 1.32, 0.04, -0.375 + i * 0.15, 0.1, 0.12, C.ironDark, DRY);
      for (let i = 0; i < 4; i++) m.box(0.86, 0.04, 0.04, 0, 0.3 + i * 0.3, 0.13, C.ironDark, DRY);
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i / 8) * Math.PI;
        m.box(0.17, 0.13, 0.14, Math.sin(a) * 0.5, 1.1 + Math.cos(a) * 0.5 - 0.04, 0.24, shade(wall, -0.16), { rz: -a, dry: true, vary: 0.05 });
      }
      // 별 문장
      star(m, 0, 1.62, 0.27, 0.17, C.gold);
      // 들어가는 다리
      for (let i = 0; i < 6; i++) m.box(1.0, 0.07, 0.15, 0, 0.05, 0.36 + i * 0.165, C.wood, { vary: 0.08 });
      for (const s of [-1, 1]) {
        m.box(0.06, 0.3, 0.06, s * 0.52, 0, 1.2, C.woodDark);
        m.rod([[s * 0.45, 1.05, 0.26], [s * 0.5, 0.16, 1.16]], 0.016, C.ironDark, { seg: 4, dry: true });
      }
    });
    // 안채와 큰 탑
    m.box(2.5, 1.9, 1.9, 0, 0.1, -0.5, shade(wall, 0.12), { from: shade(wall, -0.04) });
    patches(m, 2.3, 1.6, 0.3, 0.455, shade(wall, -0.06), 16, { bw: 0.28, bh: 0.12 });
    m.put(0, 0, -0.5, () => {
      gable(m, { w: 2.5, d: 1.9, y: 2.0, h: 1.05, color: roof, wall: shade(wall, 0.12), rows: 6, cols: 10, side: 0.08, over: 0.16, trim: C.gold });
      for (const x of [-0.82, 0, 0.82]) pane(m, x, 1.05, 0.955, 0.26, 0.48, { arch: true, frame: C.gold });
      door(m, 0, 0.1, 0.955, { h: 0.5, w: 0.42, arch: true, color: 0x6d4a86, frame: C.gold, step: false });
      for (const x of [-0.41, 0.41]) banner(m, x, 1.86, 0.98, 0.24, 0.72, x < 0 ? roof2 : roof);
    });
    turret(m, -1.42, -1.0, 0.5, 3.0, 1.5, roof, { windows: 2, stone: shade(wall, 0.1) });
    turret(m, 1.42, -1.0, 0.5, 2.6, 1.4, roof2, { windows: 2, stone: shade(wall, 0.1) });
    turret(m, 0, -1.35, 0.72, 4.1, 2.0, roof, { windows: 3, stone: shade(wall, 0.16) });
    star(m, 0, 7.18, -1.35, 0.3, C.yellow, true);
    // 안뜰: 분수와 나무
    m.cyl(0.42, 0.46, 0.2, 0, 0.1, 1.4, C.stoneLight, { seg: 14 });
    m.cyl(0.36, 0.36, 0.02, 0, 0.27, 1.4, 0x7fd3e0, { seg: 14, glow: -0.25 });
    m.lathe([[0.08, 0], [0.05, 0.25], [0.18, 0.38], [0.2, 0.4], [0.0, 0.41]], 0, 0.2, 1.4, C.stoneLight, { seg: 12 });
    for (const [x, z] of [[-1.65, 1.45], [1.65, 1.45], [-1.7, 0.6], [1.7, 0.6]] as const) {
      m.cyl(0.05, 0.05, 0.2, x, 0.1, z, C.woodDark, { seg: 6 });
      m.cone(0.27, 0.8, x, 0.26, z, C.leafDark, { seg: 9, flat: true, vary: 0.06 });
    }
    flag(m, -2.5, 4.25, 2.5, 0.55, C.gold, { size: 0.4 });
    flag(m, 2.5, 4.25, 2.5, 0.55, C.gold, { size: 0.4, dir: -1 });
  },
  lights: [[0, 3.1, 2.4, 0xffc46b], [0, 1.0, 2.4, 0xffc46b], [-2.5, 2.9, 1.5, 0xffc46b], [2.5, 2.9, 1.5, 0xffc46b]],
};

/** 다섯 모 별(앞을 본다) */
export function star(m: Mesher, x: number, y: number, z: number, r: number, color: number, glow = false) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const k = i % 2 ? r * 0.46 : r;
    pts.push([-Math.sin(a) * k, Math.cos(a) * k]);
  }
  m.plate(pts, r * 0.34, x, y, z, color, { dry: true, glow: glow ? -1 : 0 });
}

/** 벽에 늘어뜨린 깃발 천 */
export function banner(m: Mesher, x: number, y: number, z: number, w: number, h: number, color: number) {
  m.box(w + 0.1, 0.04, 0.05, x, y, z, C.gold, DRY);
  m.sheet([x - w / 2, y - h * 0.84, z + 0.02], [x, y - h, z + 0.03], [x, y, z + 0.02], [x - w / 2, y, z + 0.02], color, { dry: true, sway: 0.006 });
  m.sheet([x, y - h, z + 0.03], [x + w / 2, y - h * 0.84, z + 0.02], [x + w / 2, y, z + 0.02], [x, y, z + 0.02], shade(color, -0.07), { dry: true, sway: 0.006 });
  star(m, x, y - h * 0.42, z + 0.045, w * 0.3, mix(C.gold, 0xffffff, 0.2));
}

export const HOMES: Record<string, Model> = {
  tent,
  "hut-a": hutA,
  "hut-b": hutB,
  "cottage-a": cottageA,
  "cottage-b": cottageB,
  "house-a": houseA,
  "house-b": houseB,
  inn,
  castle,
};
