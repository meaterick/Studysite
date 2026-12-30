import { DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, RGBAFormat } from "three";
import { seeded } from "./mesher";

// 땅과 바다의 무늬. 그림 파일을 내려받지 않고 마을을 열 때 한 번 계산한다.

/** 이어 붙여도 티가 나지 않는 얼룩 무늬 네 장(R: 큰 얼룩 → A: 자잘한 얼룩) */
export function grainTexture(size = 256): DataTexture {
  const data = new Uint8Array(size * size * 4);
  const layers = [
    [4, 8, 16],
    [8, 16, 32],
    [16, 32, 64],
    [32, 64, 128],
  ];
  layers.forEach((cells, channel) => {
    const sum = new Float32Array(size * size);
    cells.forEach((n, octave) => {
      const rnd = seeded(channel * 97 + octave * 13 + 5);
      const grid = Float32Array.from({ length: n * n }, () => rnd());
      const amp = 1 / (1 << octave);
      for (let y = 0; y < size; y++) {
        const fy = (y / size) * n;
        const y0 = Math.floor(fy);
        const ty = smooth(fy - y0);
        for (let x = 0; x < size; x++) {
          const fx = (x / size) * n;
          const x0 = Math.floor(fx);
          const tx = smooth(fx - x0);
          const a = grid[y0 * n + x0];
          const b = grid[y0 * n + ((x0 + 1) % n)];
          const c = grid[((y0 + 1) % n) * n + x0];
          const d = grid[((y0 + 1) % n) * n + ((x0 + 1) % n)];
          sum[y * size + x] += (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty) * amp;
        }
      }
    });
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of sum) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < sum.length; i++) data[i * 4 + channel] = Math.round(((sum[i] - lo) / (hi - lo)) * 255);
  });
  return tiled(new DataTexture(data, size, size, RGBAFormat));
}

/** 길에 깔리는 납작한 돌(R: 돌마다 다른 밝기, G: 돌이면 1·틈이면 0, B: 돌 가운데가 볼록해 보이는 밝기) */
export function cobbleTexture(size = 256, cells = 7): DataTexture {
  const rnd = seeded(77);
  const px = Float32Array.from({ length: cells * cells }, () => 0.18 + rnd() * 0.64);
  const py = Float32Array.from({ length: cells * cells }, () => 0.18 + rnd() * 0.64);
  const tone = Float32Array.from({ length: cells * cells }, () => rnd());
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const cx = Math.floor(fx);
      const cy = Math.floor(fy);
      let best = 9;
      let second = 9;
      let id = 0;
      let ox = 0;
      let oy = 0;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const k = ((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells);
          const dx = cx + i + px[k] - fx;
          const dy = cy + j + py[k] - fy;
          const d = Math.hypot(dx, dy);
          if (d < best) {
            second = best;
            best = d;
            id = k;
            ox = dx;
            oy = dy;
          } else if (d < second) second = d;
        }
      }
      const edge = second - best;
      const o = (y * size + x) * 4;
      data[o] = Math.round(tone[id] * 255);
      data[o + 1] = Math.round(Math.min(1, Math.max(0, (edge - 0.07) / 0.1)) * 255);
      data[o + 2] = Math.round(Math.min(1, Math.max(0, 0.5 + (ox * 0.7 + oy * 0.7))) * 255);
      data[o + 3] = 255;
    }
  }
  return tiled(new DataTexture(data, size, size, RGBAFormat));
}

/** 해안선까지의 거리(뭍이면 +, 바다면 -). 바다 셰이더가 물 깊이와 물거품에 쓴다 */
export function shoreTexture(distance: (x: number, z: number) => number, span: number, size = 192): DataTexture {
  const data = new Uint16Array(size * size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size - 0.5) * span;
      const z = ((j + 0.5) / size - 0.5) * span;
      data[j * size + i] = DataUtils.toHalfFloat(distance(x, z));
    }
  }
  const tex = new DataTexture(data, size, size, RedFormat, HalfFloatType);
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function tiled(tex: DataTexture): DataTexture {
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** 눈송이·꽃잎처럼 작은 점 하나: 비스듬한 타원. slim은 폭의 비율, soft는 가장자리가 흐려지는 정도 */
export function speckTexture(slim: number, soft: number, size = 32): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1;
      const v = ((y + 0.5) / size) * 2 - 1;
      const d = Math.hypot((u * 0.8 - v * 0.6) / slim, u * 0.6 + v * 0.8);
      const o = (y * size + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = 255;
      data[o + 3] = Math.round(255 * Math.min(1, Math.max(0, (0.96 - d) / soft)));
    }
  }
  const t = new DataTexture(data, size, size, RGBAFormat);
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
