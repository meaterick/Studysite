// 컴퓨터 구조론 CA-5(메모리 계층과 캐시) 그림과 실험에 쓰는 계산. 화면과 관계없는 순수 함수만 두고 tests/content/architecture.test.ts에서 값을 확인한다.

export interface CacheShape {
  /** 집합의 수 */
  sets: number;
  /** 집합 하나에 저장할 수 있는 블록의 수. 1이면 직접 사상, 집합이 1개이면 완전 연관 캐시다. */
  ways: number;
  /** 블록의 크기(바이트) */
  block: number;
}

export type Policy = "LRU" | "FIFO";

export interface CacheLine {
  block: number;
  tag: number;
  /** 저장한 접근의 번호와 마지막으로 사용한 접근의 번호(0부터) */
  loaded: number;
  used: number;
}

export interface CacheStep {
  address: number;
  block: number;
  set: number;
  tag: number;
  offset: number;
  hit: boolean;
  /** 이번 접근에 사용한 웨이 */
  way: number;
  /** 버린 블록의 번호 */
  evicted: number | null;
  /** 접근이 끝난 뒤의 캐시. lines[집합][웨이] */
  lines: (CacheLine | null)[][];
}

/** 주소를 태그, 집합 번호, 블록 안의 위치로 나눈다. */
export function splitAddress(address: number, { sets, block }: CacheShape) {
  const number = Math.floor(address / block);
  return { block: number, set: number % sets, tag: Math.floor(number / sets), offset: address % block };
}

/** 빈 캐시에서 시작해 주소를 차례로 접근한 기록 */
export function simulateCache(shape: CacheShape, addresses: readonly number[], policy: Policy = "LRU"): CacheStep[] {
  let lines: (CacheLine | null)[][] = Array.from({ length: shape.sets }, () => Array.from({ length: shape.ways }, () => null));
  return addresses.map((address, i) => {
    const at = splitAddress(address, shape);
    const row = [...lines[at.set]];
    const found = row.findIndex((line) => line?.tag === at.tag);
    const hit = found >= 0;
    let way = found;
    let evicted: number | null = null;
    if (hit) row[way] = { ...row[way]!, used: i };
    else {
      way = row.indexOf(null);
      if (way < 0) {
        const age = (line: CacheLine | null) => (policy === "LRU" ? line!.used : line!.loaded);
        way = row.reduce((best, line, k) => (age(line) < age(row[best]) ? k : best), 0);
        evicted = row[way]!.block;
      }
      row[way] = { block: at.block, tag: at.tag, loaded: i, used: i };
    }
    lines = lines.map((r, k) => (k === at.set ? row : r));
    return { address, ...at, hit, way, evicted, lines };
  });
}

export type MissKind = "강제" | "용량" | "충돌";

/** 실패마다의 원인. 처음 접근한 블록이면 강제, 같은 용량의 완전 연관 LRU 캐시에서도 실패하면 용량, 아니면 충돌이다. */
export function missKinds(shape: CacheShape, addresses: readonly number[], policy: Policy = "LRU"): (MissKind | null)[] {
  const full = simulateCache({ sets: 1, ways: shape.sets * shape.ways, block: shape.block }, addresses);
  const seen = new Set<number>();
  return simulateCache(shape, addresses, policy).map((step, i) => {
    const first = !seen.has(step.block);
    seen.add(step.block);
    if (step.hit) return null;
    return first ? "강제" : full[i].hit ? "충돌" : "용량";
  });
}

/** 캐시 단계마다의 적중 시간과 실패율, 주기억장치의 접근 시간으로 구한 평균 메모리 접근 시간 */
export function averageAccessTime(levels: readonly { time: number; miss: number }[], memory: number): number {
  return levels.reduceRight((below, { time, miss }) => time + miss * below, memory);
}

/** 씨앗을 고정한 순열. 항상 같은 순서를 만든다. */
function shuffled(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let state = seed;
  for (let i = count - 1; i > 0; i--) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((state / 2147483648) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** 접근 순서 실험에서 사용하는 8 × 8 배열(원소 4바이트)의 원소 번호 */
export const ACCESS_ORDERS = {
  "행을 따라": Array.from({ length: 64 }, (_, i) => i),
  "열을 따라": Array.from({ length: 64 }, (_, i) => (i % 8) * 8 + Math.floor(i / 8)),
  "한 행을 8번": Array.from({ length: 64 }, (_, i) => i % 8),
  무작위: shuffled(64, 7),
} satisfies Record<string, number[]>;

/** 32비트보다 작은 부분만 보여 주는 이진수 */
export const binary = (value: number, bits: number) => (bits > 0 ? value.toString(2).padStart(bits, "0") : "");
