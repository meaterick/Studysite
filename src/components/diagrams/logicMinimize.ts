// 진리표에서 논리식을 만들고 간소화하는 계산. 화면과 무관한 순수 함수만 두고 tests/content/curriculum.test.ts에서 값을 확인한다.
import { bitsOf } from "./logicSimulations";

/** 곱항 하나. mask의 비트가 1인 변수만 식에 남고, value가 그 변수의 값이다. */
export interface Implicant {
  mask: number;
  value: number;
}

export const covers = (term: Implicant, row: number) => (row & term.mask) === term.value;
/** 항에 남은 변수의 수 */
export const literalCount = (term: Implicant) => term.mask.toString(2).replaceAll("0", "").length;
const same = (a: Implicant, b: Implicant) => a.mask === b.mask && a.value === b.value;

/** 한 비트만 다른 항을 합칠 수 있을 때까지 합치고, 더 합칠 수 없는 항만 남긴다(주내포항). */
export function primeImplicants(n: number, rows: readonly number[]): Implicant[] {
  let level: Implicant[] = rows.map((value) => ({ mask: 2 ** n - 1, value }));
  const primes: Implicant[] = [];
  while (level.length) {
    const next: Implicant[] = [];
    const merged = new Set<Implicant>();
    for (const [i, a] of level.entries()) {
      for (const b of level.slice(i + 1)) {
        const diff = a.value ^ b.value;
        if (a.mask !== b.mask || (diff & (diff - 1)) !== 0) continue;
        merged.add(a).add(b);
        const term = { mask: a.mask & ~diff, value: a.value & ~diff };
        if (!next.some((t) => same(t, term))) next.push(term);
      }
    }
    primes.push(...level.filter((t) => !merged.has(t)));
    level = next;
  }
  return primes;
}

/** 출력이 1인 행을 모두 포함하는 주내포항 가운데 항의 수가 가장 적고, 같으면 변수의 수가 가장 적은 묶음 */
export function minimalCover(n: number, ones: readonly number[], dontCares: readonly number[] = []): Implicant[] {
  const primes = primeImplicants(n, [...ones, ...dontCares]).filter((t) => ones.some((row) => covers(t, row)));
  let best: Implicant[] | null = null;
  const cost = (terms: Implicant[]) => terms.length * 100 + terms.reduce((sum, t) => sum + literalCount(t), 0);
  const search = (chosen: Implicant[]) => {
    if (best && cost(chosen) >= cost(best)) return;
    const row = ones.find((r) => !chosen.some((t) => covers(t, r)));
    if (row === undefined) {
      best = chosen;
      return;
    }
    for (const t of primes) if (covers(t, row)) search([...chosen, t]);
  };
  search([]);
  return best ?? [];
}

/** 곱항을 "A·B'"처럼 적는다. 남은 변수가 없으면 1이다. */
export function productText(term: Implicant, names: readonly string[]) {
  const n = names.length;
  const mask = bitsOf(term.mask, n);
  const value = bitsOf(term.value, n);
  return names.flatMap((name, i) => (mask[i] ? [value[i] ? name : `${name}'`] : [])).join("·") || "1";
}

export const sumOfProducts = (terms: readonly Implicant[], names: readonly string[]) => terms.map((t) => productText(t, names)).join(" + ") || "0";

export const mintermText = (row: number, names: readonly string[]) => productText({ mask: 2 ** names.length - 1, value: row }, names);

/** 최대항: 그 행에서만 0이 되는 합. 값이 1인 변수를 부정한다. */
export const maxtermText = (row: number, names: readonly string[]) => bitsOf(row, names.length).map((bit, i) => (bit ? `${names[i]}'` : names[i])).join(" + ");

// ─── 카르노 맵 ───────────────────────────────────────────────────────────────

export const GRAY = { 1: [0, 1], 2: [0, 1, 3, 2] } as const;

/** 변수의 앞쪽 절반은 행, 뒤쪽은 열에 놓는다(3변수는 1개와 2개). */
export function mapShape(n: 3 | 4) {
  const rowBits = n === 3 ? 1 : 2;
  return { rowBits, rows: GRAY[rowBits], cols: GRAY[2] };
}

/** 카르노 맵에서 항이 차지하는 직사각형들. 가장자리를 넘어 이어지면 나뉜 조각마다 이어지는 방향을 함께 적는다. */
export function mapGroups(term: Implicant, n: 3 | 4) {
  const { rows, cols } = mapShape(n);
  const inRows = rows.map((r) => ((r << 2) & term.mask) === (term.value & ~3 & term.mask));
  const inCols = cols.map((c) => (c & term.mask & 3) === (term.value & 3));
  const runs = (cells: boolean[]) => {
    const wraps = cells[0] && cells[cells.length - 1] && cells.some((v) => !v);
    const out: { start: number; size: number; before: boolean; after: boolean }[] = [];
    cells.forEach((on, i) => {
      if (!on) return;
      const last = out.at(-1);
      if (last && last.start + last.size === i) last.size++;
      else out.push({ start: i, size: 1, before: false, after: false });
    });
    if (wraps && out.length === 2) {
      out[0].before = true;
      out[1].after = true;
    }
    return out;
  };
  return runs(inRows).flatMap((row) => runs(inCols).map((col) => ({ row, col })));
}
