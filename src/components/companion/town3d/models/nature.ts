import type { Season } from "@/lib/companion/world";
import { shade, type Mesher } from "../mesher";
import { C, flower, tuft } from "../parts";

// 나무·돌·덤불. 계절마다 색과 모양이 다르고, 거둔 자리는 그루터기·부스러기로 바뀐다.

/** ready 다 자람 · stump 막 벤 나무 · sapling 다시 자라는 나무 · bare 열매를 딴 덤불 · rubble 캐낸 돌 */
export type NatureLook = "ready" | "stump" | "sapling" | "bare" | "rubble";

const TAU = Math.PI * 2;

const LEAVES: Record<Season, readonly (readonly [number, number])[]> = {
  spring: [[0x9fd066, 0x7fb84f], [0xffc2d6, 0xf49ab8], [0xaed873, 0x8cc257]],
  summer: [[0x6fb24a, 0x4f9340], [0x86c157, 0x5fa046], [0x5fa653, 0x43874a]],
  autumn: [[0xe8903a, 0xc96a2c], [0xdc5f3a, 0xb8452f], [0xf0bb45, 0xd3922f]],
  winter: [[0xa98a63, 0x8a6c4c], [0xa98a63, 0x8a6c4c], [0xa98a63, 0x8a6c4c]],
};

const PINE: Record<Season, readonly number[]> = {
  spring: [0x4f9a5a, 0x5da65c, 0x438a55],
  summer: [0x3f8a50, 0x4c9654, 0x357a4b],
  autumn: [0x4a8a52, 0x5a9253, 0x3f7c4b],
  winter: [0x3f7f5a, 0x4a8a60, 0x356f52],
};

function trunk(m: Mesher, h: number, r: number, color: number) {
  m.cyl(r * 1.45, r, h * 0.22, 0, 0, 0, color, { seg: 8, flat: true, from: shade(color, -0.2) });
  m.cyl(r, r * 0.72, h * 0.8, 0, h * 0.2, 0, color, { seg: 8, flat: true });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + m.rnd();
    m.prism(0.06, r * 0.7, r * 1.7, Math.sin(a) * r * 1.35, 0, Math.cos(a) * r * 1.35, color, { ry: a, vary: 0.06 });
  }
}

/** 참나무(계절에 따라 새순·꽃·단풍·빈 가지) */
export function oak(m: Mesher, season: Season, variant: number) {
  const h = [0.72, 0.62, 0.84][variant];
  const r = [0.105, 0.1, 0.115][variant];
  const bark = [0x9a6c48, 0x8a5f44, 0xa5754e][variant];
  trunk(m, h, r, bark);
  const blobs: [number, number, number, number][] = [
    [[0, 1.16, 0, 0.44], [0.3, 0.98, 0.1, 0.3], [-0.29, 1.0, 0.08, 0.31], [0.05, 0.94, 0.3, 0.28], [-0.04, 1.0, -0.3, 0.3], [0.14, 1.44, 0.03, 0.26]],
    [[0, 1.0, 0, 0.46], [0.33, 0.88, -0.02, 0.29], [-0.3, 0.86, 0.12, 0.31], [0.06, 0.85, 0.32, 0.27], [-0.12, 1.26, -0.08, 0.27]],
    [[0, 1.38, 0, 0.4], [0.27, 1.16, 0.12, 0.29], [-0.27, 1.2, 0.02, 0.29], [0.02, 1.12, -0.28, 0.28], [0, 1.1, 0.28, 0.26], [-0.06, 1.68, 0.04, 0.27]],
  ][variant] as [number, number, number, number][];
  if (season === "winter") {
    // 빈 가지와 가지에 얹힌 눈, 남은 마른잎 몇 장
    for (const [x, y, z, s] of blobs) {
      const mid = [x * 0.45, h * 0.8 + (y - h) * 0.42, z * 0.45] as const;
      m.rod([[0, h * 0.72, 0], mid, [x, y, z]], 0.05, bark, { seg: 5, tip: 0.45, flat: true });
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + m.rnd() * 2;
        const e = [x + Math.sin(a) * s * 0.8, y + s * m.range(0.25, 0.75), z + Math.cos(a) * s * 0.8] as const;
        const b = [mid[0] + (x - mid[0]) * 0.7, mid[1] + (y - mid[1]) * 0.7, mid[2] + (z - mid[2]) * 0.7] as const;
        m.rod([b, e], 0.022, shade(bark, 0.05), { seg: 4, tip: 0.35, flat: true });
        if (i % 2) m.ball(0.075, 0.045, 0.075, e[0], e[1] + 0.01, e[2], 0xf4f8fd, { seg: 6, rings: 4, bump: 0.1, flat: true });
        else if (m.rnd() > 0.45) m.ball(0.05, 0.02, 0.035, e[0], e[1], e[2], 0xb9794a, { seg: 5, rings: 3, flat: true, dry: true, ry: a, sway: 0.03 });
      }
      m.ball(s * 0.66, s * 0.4, s * 0.66, x, y + 0.02, z, 0xf4f8fd, { seg: 8, rings: 5, bump: 0.12, flat: true, from: 0xc4d2e6, ry: m.rnd() * 6, sway: 0.02, swayFrom: 0.5 });
    }
    return;
  }
  const [hi, lo] = LEAVES[season][variant];
  for (const [x, y, z] of blobs.slice(1, 4)) m.rod([[0, h * 0.72, 0], [x * 0.7, y - 0.1, z * 0.7]], 0.04, bark, { seg: 5, tip: 0.6 });
  for (const [x, y, z, s] of blobs) {
    m.ball(s, s * 0.88, s, x, y, z, hi, { seg: 9, rings: 6, bump: 0.085, flat: true, vary: 0.04, from: lo, ry: m.rnd() * 6, sway: 0.035, swayFrom: 0.5 });
  }
  // 잎송이 몇 개를 도드라지게(그림자가 져서 풍성해 보인다)
  for (let i = 0; i < 13; i++) {
    const [x, y, z, s] = blobs[i % blobs.length];
    const a = m.rnd() * TAU;
    const p = m.range(-0.15, 0.95);
    const c = Math.sqrt(1 - Math.min(1, p * p));
    const blossom = season === "spring" && variant !== 1 && i % 3 === 0;
    m.ball(0.1, 0.075, 0.1, x + Math.sin(a) * c * s * 0.88, y + p * s * 0.78, z + Math.cos(a) * c * s * 0.88, blossom ? 0xffe1ea : shade(hi, m.range(-0.02, 0.16)), { seg: 6, rings: 4, bump: 0.14, flat: true, sway: 0.035, swayFrom: 0.5 });
  }
  if (season === "summer" && variant === 0) for (let i = 0; i < 6; i++) { const [x, y, z, s] = blobs[i]; const a = i * 2.1; m.ball(0.035, 0.045, 0.035, x + Math.sin(a) * s * 0.92, y - s * 0.25, z + Math.cos(a) * s * 0.92, 0xc99148, { seg: 6, rings: 5, dry: true }); }
}

/** 소나무: 들쭉날쭉한 가지 층을 겹쳐 올린다 */
export function pine(m: Mesher, season: Season, variant: number) {
  const bark = 0x7d5640;
  const tall = [1, 1.18, 0.86][variant];
  trunk(m, 0.5 * tall, 0.085, bark);
  const c = PINE[season][variant];
  const layers = [5, 6, 4][variant];
  for (let l = 0; l < layers; l++) {
    const k = l / layers;
    const r = (0.56 - k * 0.42) * (variant === 2 ? 1.08 : 1);
    const y = (0.32 + k * 1.32) * tall;
    const h = (0.52 - k * 0.12) * tall;
    const n = 9;
    const spin = l * 0.42 + m.rnd() * 0.4;
    for (let i = 0; i < n; i++) {
      const a0 = spin + (i / n) * TAU;
      const a1 = spin + ((i + 1) / n) * TAU;
      const am = (a0 + a1) / 2;
      const out = r * m.range(0.94, 1.1);
      const drop = 0.1 * m.range(0.7, 1.3);
      const P = (a: number, rr: number, yy: number) => [Math.sin(a) * rr, yy, Math.cos(a) * rr];
      const tone = shade(c, m.range(-0.05, 0.05) + k * 0.05);
      const look = { sway: 0.03, swayFrom: 0.4 };
      const top = [0, y + h, 0];
      // 앞으로 나온 가지 끝과 사이의 오목한 곳
      m.face(P(a0, r * 0.72, y + 0.05), P(am, out, y - drop), top, top, tone, look);
      m.face(P(am, out, y - drop), P(a1, r * 0.72, y + 0.05), top, top, shade(tone, -0.05), look);
      m.face(P(am, out, y - drop), P(a0, r * 0.72, y + 0.05), [0, y + 0.1, 0], [0, y + 0.1, 0], shade(tone, -0.34), { dry: true, ...look });
      m.face(P(a1, r * 0.72, y + 0.05), P(am, out, y - drop), [0, y + 0.1, 0], [0, y + 0.1, 0], shade(tone, -0.34), { dry: true, ...look });
    }
  }
  if (variant !== 1) for (let i = 0; i < 5; i++) { const a = i * 1.35 + 0.4; const y = (0.42 + (i % 3) * 0.22) * tall; const r = 0.44 - (i % 3) * 0.09; m.ball(0.035, 0.055, 0.035, Math.sin(a) * r, y, Math.cos(a) * r, 0x9c6a42, { seg: 6, rings: 5, dry: true }); }
}

export function stump(m: Mesher) {
  const c = 0x9a6c48;
  m.cyl(0.19, 0.14, 0.17, 0, 0, 0, c, { seg: 9, flat: true, from: shade(c, -0.2) });
  m.cyl(0.13, 0.13, 0.012, 0, 0.165, 0, C.woodLight, { seg: 12 });
  for (const r of [0.095, 0.055]) m.ring(r, 0.006, 0, 0.178, 0, C.wood, { seg: 12, sides: 3, dry: true });
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; m.prism(0.07, 0.08, 0.2, Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19, c, { ry: a, vary: 0.08 }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3; m.box(0.07, 0.014, 0.035, Math.sin(a) * 0.3, 0.004, Math.cos(a) * 0.3, C.woodLight, { ry: a * 2, vary: 0.1 }); }
  m.ball(0.045, 0.014, 0.028, 0.16, 0.2, 0.02, C.leaf, { seg: 6, rings: 3, rz: 0.5 });
}

export function sapling(m: Mesher, season: Season, small = false) {
  const s = small ? 0.72 : 1;
  m.rod([[0, 0, 0], [0.02 * s, 0.26 * s, 0.01], [-0.01, 0.46 * s, 0]], 0.028 * s, 0x9a7048, { seg: 6, tip: 0.55 });
  const c = season === "autumn" ? 0xe3a043 : season === "winter" ? 0x8a9a5a : 0x8fce5a;
  const spots: [number, number, number, number][] = [[0, 0.56, 0, 0.17], [0.13, 0.45, 0.05, 0.12], [-0.12, 0.47, -0.02, 0.12]];
  for (const [x, y, z, r] of spots) m.ball(r * s, r * 0.85 * s, r * s, x * s, y * s, z * s, c, { seg: 7, rings: 5, bump: 0.12, flat: true, vary: 0.05, from: shade(c, -0.18), sway: 0.06, swayFrom: 0.1 });
  if (!small) {
    m.box(0.03, 0.4, 0.03, 0.12, 0, -0.06, C.woodLight, { vary: 0.05 });
    m.ring(0.07, 0.008, 0.06, 0.3, -0.03, 0xd9c08c, { seg: 8, sides: 3, dry: true });
  }
  m.cyl(0.16 * s, 0.13 * s, 0.03, 0, 0, 0, C.soil, { seg: 10 });
}

export function bush(m: Mesher, season: Season, variant: number, berries: boolean) {
  const c = { spring: [0x86c257, 0x9bcf66], summer: [0x5fa54a, 0x74b356], autumn: [0xd98a3e, 0xc8623a], winter: [0x6f8a5a, 0x7a9462] }[season][variant % 2];
  const blobs: [number, number, number, number][] = [[0, 0.24, 0, 0.27], [0.22, 0.17, 0.07, 0.19], [-0.22, 0.18, 0.05, 0.2], [0.03, 0.17, 0.2, 0.18], [0, 0.18, -0.19, 0.18]];
  for (const [x, y, z, r] of blobs) m.ball(r, r * 0.86, r, x, y, z, c, { seg: 8, rings: 5, bump: 0.1, flat: true, vary: 0.05, from: shade(c, -0.24), ry: m.rnd() * 6, sway: 0.02 });
  for (let i = 0; i < 8; i++) { const a = i * 0.8; m.ball(0.07, 0.05, 0.07, Math.sin(a) * 0.28, 0.24 + (i % 3) * 0.07, Math.cos(a) * 0.27, shade(c, 0.12), { seg: 5, rings: 3, flat: true }); }
  if (berries) for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const p = 0.12 + ((i * 0.37) % 0.75);
    const r = 0.31 * Math.sqrt(1 - p * p * 0.7);
    m.ball(0.04, 0.042, 0.04, Math.sin(a) * r, 0.16 + p * 0.3, Math.cos(a) * r, variant % 2 ? 0x7d63d4 : 0xe2394a, { seg: 5, rings: 4, dry: true, vary: 0.08 });
  }
}

export function rock(m: Mesher, big: boolean, variant: number) {
  const c = [0xb3aca2, 0xa9a59f, 0xbdb3a4][variant % 3];
  const s = big ? 1 : 0.6;
  const list: [number, number, number, number, number][] = big
    ? [[0, 0.28, 0, 0.5, 0.42], [0.42, 0.15, 0.2, 0.27, 0.2], [-0.4, 0.13, 0.22, 0.24, 0.18], [0.1, 0.1, 0.46, 0.17, 0.13]]
    : [[0, 0.24, 0, 0.42, 0.36], [0.36, 0.1, 0.16, 0.2, 0.15], [-0.3, 0.09, 0.24, 0.15, 0.12]];
  list.forEach(([x, y, z, r, h], i) => m.ball(r * s, h * s, r * 0.88 * s, x * s, y * s, z * s, c, { seg: i ? 6 : 8, rings: i ? 4 : 5, bump: 0.13, flat: true, vary: 0.05, ry: m.rnd() * 6, from: shade(c, -0.16) }));
  for (let i = 0; i < (big ? 8 : 3); i++) { const a = m.rnd() * TAU; const r = m.range(0.1, 0.32) * s; m.ball(0.075 * s, 0.03, 0.06 * s, Math.sin(a) * r, (big ? 0.62 : 0.55) * s * (1 - r * 0.55), Math.cos(a) * r, 0x8db35a, { seg: 5, rings: 3, flat: true, vary: 0.1 }); }
  if (big) { m.box(0.34, 0.02, 0.02, 0.1, 0.34, 0.43, shade(c, -0.3), { dry: true, rz: 0.5 }); tuft(m, 0.5, 0.36, 0.8, C.leaf); }
}

export function rubble(m: Mesher, big: boolean) {
  const n = big ? 11 : 6;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / n) * (big ? 0.46 : 0.26);
    const s = m.range(0.05, 0.1) * (big ? 1.25 : 1);
    m.ball(s * 1.2, s * 0.8, s, Math.sin(a) * r, s * 0.45, Math.cos(a) * r, 0xb3aca2, { seg: 6, rings: 4, bump: 0.14, flat: true, vary: 0.13 });
  }
}

export function grass(m: Mesher, season: Season) {
  const c = { spring: 0x86c654, summer: 0x62a94a, autumn: 0xc7a648, winter: 0xa9a878 }[season];
  for (let i = 0; i < 7; i++) { const a = i * 2.4; const r = Math.sqrt(i / 7) * 0.36; tuft(m, Math.sin(a) * r, Math.cos(a) * r, m.range(1.0, 1.5), shade(c, m.range(-0.06, 0.08)), { blades: 6 }); }
}

export function wildflowers(m: Mesher, season: Season) {
  const c = { spring: 0x86c654, summer: 0x62a94a, autumn: 0xb9a04a, winter: 0x9aa070 }[season];
  for (let i = 0; i < 5; i++) { const a = i * 2.4 + 1; const r = Math.sqrt(i / 5) * 0.34; tuft(m, Math.sin(a) * r, Math.cos(a) * r, 0.9, c, { blades: 5 }); }
  if (season === "winter") {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4;
      const r = Math.sqrt((i + 0.4) / 10) * 0.38;
      const [x, z, h] = [Math.sin(a) * r, Math.cos(a) * r, m.range(0.22, 0.38)];
      const [tx, tz] = [x + m.range(-0.05, 0.05), z + m.range(-0.05, 0.05)];
      m.rod([[x, 0, z], [tx, h, tz]], 0.009, 0xa98a5c, { seg: 4, sway: 0.05, swayFrom: 0, dry: true });
      m.ball(0.034, 0.028, 0.034, tx, h + 0.012, tz, i % 3 ? 0x9a7446 : 0xb5563f, { seg: 7, rings: 5, bump: 0.12, flat: true, sway: 0.05 });
    }
    return;
  }
  const petals = [0xffffff, 0xffd45e, 0xff9fb8, 0xa9b8ff];
  for (let i = 0; i < 11; i++) { const a = i * 2.4; const r = Math.sqrt((i + 0.4) / 11) * 0.4; flower(m, Math.sin(a) * r, Math.cos(a) * r, m.range(0.2, 0.34), petals[i % 4], { s: 1.5 }); }
}

export function mushroom(m: Mesher) {
  for (const [x, z, s, c] of [[0, 0, 1, 0xe2503f], [0.22, 0.1, 0.66, 0xe2503f], [-0.2, 0.14, 0.52, 0xe9a04a], [0.06, 0.26, 0.4, 0xe2503f]] as const) {
    m.lathe([[0.075 * s, 0], [0.055 * s, 0.1 * s], [0.06 * s, 0.24 * s]], x, 0, z, 0xfbf0dc, { seg: 9, dry: true });
    m.lathe([[0.06 * s, 0], [0.2 * s, -0.02 * s], [0.215 * s, 0.03 * s], [0.17 * s, 0.13 * s], [0.08 * s, 0.19 * s], [0, 0.2 * s]], x, 0.23 * s, z, c, { seg: 14 });
    m.cyl(0.19 * s, 0.06 * s, 0.012, x, 0.208 * s, z, 0xf3dcc0, { seg: 12, dry: true, rx: Math.PI });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + s; const r = i % 2 ? 0.15 : 0.085; m.ball(0.026 * s, 0.012 * s, 0.026 * s, x + Math.sin(a) * r * s, (0.23 + (i % 2 ? 0.145 : 0.187)) * s, z + Math.cos(a) * r * s, 0xffffff, { seg: 6, rings: 3 }); }
  }
  tuft(m, -0.04, -0.2, 0.8, C.leaf);
  tuft(m, 0.28, -0.08, 0.6, C.leaf);
}

export function crystal(m: Mesher) {
  const tones = [0x8fd8f5, 0xb49bf0, 0x7fe0d6];
  const spikes: [number, number, number, number, number, number][] = [[0, 0, 0.13, 0.72, 0, 0], [0.17, 0.05, 0.09, 0.48, 0.32, 0.1], [-0.16, 0.06, 0.1, 0.52, -0.3, 0.05], [0.03, 0.18, 0.08, 0.36, 0.05, 0.42], [-0.05, -0.17, 0.08, 0.42, -0.08, -0.35], [0.24, -0.1, 0.06, 0.28, 0.5, -0.2]];
  spikes.forEach(([x, z, r, h, rz, rx], i) => {
    const c = tones[i % 3];
    m.put(x, 0, z, () => {
      m.cyl(r * 0.86, r, h * 0.7, 0, 0, 0, c, { seg: 6, flat: true, glow: -0.35, from: shade(c, -0.3) });
      m.cone(r, h * 0.34, 0, h * 0.7, 0, shade(c, 0.35), { seg: 6, flat: true, glow: -0.45 });
    }, 0, 1, rx, -rz);
  });
  for (let i = 0; i < 7; i++) { const a = i * 0.95; m.ball(0.09, 0.06, 0.08, Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3, 0x9a949e, { seg: 6, rings: 4, bump: 0.13, flat: true, vary: 0.14 }); }
}

/** 종류·모습·계절에 맞는 자연물을 그린다 */
export function drawNature(m: Mesher, kind: string, look: NatureLook, season: Season, variant: number) {
  if (look === "stump") return stump(m);
  if (look === "sapling" && kind !== "sapling") return sapling(m, season, true);
  if (look === "rubble") return rubble(m, kind === "boulder");
  switch (kind) {
    case "tree-round": return oak(m, season, variant % 3);
    case "tree-pine": return pine(m, season, variant % 3);
    case "sapling": return sapling(m, season);
    case "bush": return bush(m, season, variant, look === "ready");
    case "rock": return rock(m, false, variant);
    case "boulder": return rock(m, true, variant);
    case "grass": return grass(m, season);
    case "wildflowers": return wildflowers(m, season);
    case "deco-mushroom": return mushroom(m);
    case "crystal": return crystal(m);
  }
}

/** 밤에 빛나는 자연물의 빛 */
export const NATURE_LIGHT: Record<string, readonly [number, number, number, number]> = { crystal: [0, 0, 1.6, 0x8fd0ff] };
