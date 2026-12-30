import type { TownProp } from "@/lib/companion/life";
import { shoreDistance } from "./terrain";
import { blockedLand } from "@/lib/companion/land";

// 주민이 걷는 길. 섬을 반 칸짜리 눈금으로 나누어 막힌 곳을 적어 두고 가장 짧은 길을 찾는다.

export interface Step {
  x: number;
  z: number;
}

const CELL = 0.5;
const N = 78;
const HALF = (N * CELL) / 2;
const at = (v: number) => Math.floor((v + HALF) / CELL);
const mid = (i: number) => (i + 0.5) * CELL - HALF;
const NEAR: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

/** 밟고 지나갈 수 있는 것 */
const SOFT = new Set(["beanfield", "grass", "wildflowers", "sapling"]);
/** 둥치나 몸통만 막는 것(반지름) */
const ROUND: Record<string, number> = { "tree-round": 0.34, "tree-pine": 0.34, bush: 0.46, rock: 0.46, boulder: 0.92, "deco-mushroom": 0.38, crystal: 0.42, campfire: 0.5, signpost: 0.24, "deco-lamp": 0.24, "deco-telescope": 0.4, "deco-flowers": 0.5 };

export class Walkways {
  private readonly shut = new Uint8Array(N * N);
  private readonly sea = new Uint8Array(N * N);
  private readonly cost = new Float32Array(N * N);
  private readonly from = new Int32Array(N * N);
  private readonly heap: number[] = [];

  constructor() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.sea[j * N + i] = shoreDistance(mid(i), mid(j)) < 4.3 || blockedLand(mid(i), mid(j)) ? 1 : 0;
  }

  /** 마을이 바뀌면 막힌 곳을 다시 적는다 */
  set(props: readonly TownProp[]) {
    this.shut.set(this.sea);
    for (const p of props) {
      if (SOFT.has(p.kind) && !p.site) continue;
      const r = p.site ? undefined : ROUND[p.kind];
      const x0 = r === undefined ? p.rect.x + 0.08 : p.x - r;
      const x1 = r === undefined ? p.rect.x + p.rect.w - 0.08 : p.x + r;
      const z0 = r === undefined ? p.rect.z + 0.08 : p.z - r;
      const z1 = r === undefined ? p.rect.z + p.rect.d - 0.08 : p.z + r;
      for (let j = at(z0); j <= at(z1); j++) {
        for (let i = at(x0); i <= at(x1); i++) {
          if (i < 0 || j < 0 || i >= N || j >= N) continue;
          if (r !== undefined && Math.hypot(mid(i) - p.x, mid(j) - p.z) > r) continue;
          // 성문은 가운데로 지나갈 수 있다
          if (p.kind === "gate" && !p.site && Math.hypot(mid(i) - p.x, mid(j) - p.z) < 0.72) continue;
          this.shut[j * N + i] = 1;
        }
      }
    }
  }

  free(x: number, z: number): boolean {
    const i = at(x);
    const j = at(z);
    return i >= 0 && j >= 0 && i < N && j < N && this.shut[j * N + i] === 0;
  }

  /** 가장 가까운 걸을 수 있는 칸 */
  private nearest(x: number, z: number): number {
    const ci = Math.max(0, Math.min(N - 1, at(x)));
    const cj = Math.max(0, Math.min(N - 1, at(z)));
    for (let r = 0; r < 14; r++) {
      let best = -1;
      let bestD = Infinity;
      for (let j = Math.max(0, cj - r); j <= Math.min(N - 1, cj + r); j++) {
        for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) {
          if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || this.shut[j * N + i]) continue;
          const d = Math.hypot(mid(i) - x, mid(j) - z);
          if (d < bestD) [best, bestD] = [j * N + i, d];
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  private push(cell: number, f: Float32Array) {
    const h = this.heap;
    let i = h.push(cell) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (f[h[up]] <= f[h[i]]) break;
      [h[up], h[i]] = [h[i], h[up]];
      i = up;
    }
  }

  private pop(f: Float32Array): number {
    const h = this.heap;
    const top = h[0];
    const last = h.pop()!;
    if (h.length > 0) {
      h[0] = last;
      for (let i = 0; ; ) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < h.length && f[h[l]] < f[h[m]]) m = l;
        if (r < h.length && f[h[r]] < f[h[m]]) m = r;
        if (m === i) break;
        [h[m], h[i]] = [h[i], h[m]];
        i = m;
      }
    }
    return top;
  }

  /** start에서 퍼져 나간다. goal에 닿으면 멈춘다(goal이 없으면 섬 전체) */
  private spread(start: number, goal: number): boolean {
    const { cost, from, heap } = this;
    cost.fill(Infinity);
    from.fill(-1);
    heap.length = 0;
    const f = new Float32Array(N * N);
    const gi = goal % N;
    const gj = Math.floor(goal / N);
    cost[start] = 0;
    this.push(start, f);
    while (heap.length > 0) {
      const c = this.pop(f);
      if (c === goal) return true;
      const ci = c % N;
      const cj = Math.floor(c / N);
      for (const [di, dj, len] of NEAR) {
        const i = ci + di;
        const j = cj + dj;
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const n = j * N + i;
        if (this.shut[n] || (di && dj && (this.shut[cj * N + i] || this.shut[j * N + ci]))) continue;
        const g = cost[c] + len;
        if (g >= cost[n] - 1e-6) continue;
        cost[n] = g;
        from[n] = c;
        f[n] = goal < 0 ? g : g + Math.hypot(i - gi, j - gj);
        this.push(n, f);
      }
    }
    return false;
  }

  private clear(a: Step, b: Step): boolean {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.16);
    for (let k = 1; k < n; k++) if (!this.free(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false;
    return true;
  }

  /** a에서 b까지 걷는 길(a는 빼고 b까지). 막혀 있으면 갈 수 있는 데까지만 간다 */
  find(a: Step, b: Step): Step[] {
    const start = this.nearest(a.x, a.z);
    const goal = this.nearest(b.x, b.z);
    if (start < 0 || goal < 0 || start === goal) return [b];
    if (!this.spread(start, goal)) return [];
    const cells: Step[] = [];
    for (let c = goal; c >= 0; c = this.from[c]) cells.push({ x: mid(c % N), z: mid(Math.floor(c / N)) });
    cells.reverse();
    if (Math.hypot(cells[cells.length - 1].x - b.x, cells[cells.length - 1].z - b.z) < 1.6) cells[cells.length - 1] = b;
    // 곧게 갈 수 있는 곳은 모서리를 편다
    const out: Step[] = [];
    let here = a;
    for (let i = 0; i < cells.length; ) {
      let k = i;
      while (k + 1 < cells.length && this.clear(here, cells[k + 1])) k++;
      out.push(cells[k]);
      here = cells[k];
      i = k + 1;
    }
    return out;
  }

  /** 마을 가운데(heart)에서 여러 곳으로 이어지는 길. 가까운 길끼리 저절로 합쳐진다 */
  trails(heart: Step, ends: readonly Step[]): Step[] {
    const start = this.nearest(heart.x, heart.z);
    if (start < 0 || ends.length === 0) return [];
    this.spread(start, -1);
    const seen = new Set<number>();
    const out: Step[] = [];
    for (const e of ends) {
      for (let c = this.nearest(e.x, e.z); c >= 0 && !seen.has(c); c = this.from[c]) {
        seen.add(c);
        out.push({ x: mid(c % N), z: mid(Math.floor(c / N)) });
      }
    }
    return out;
  }
}
