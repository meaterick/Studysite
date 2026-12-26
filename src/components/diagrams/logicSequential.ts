// 값을 저장하는 회로의 계산 규칙. 화면과 무관한 순수 함수만 두고 tests/content/curriculum.test.ts에서 값을 확인한다.
import { bitsOf, unsignedValue, type Bit } from "./logicSimulations";

// ─── 래치 ─────────────────────────────────────────────────────────────────

export interface LatchState {
  /** null은 정해지지 않은 값이다. */
  q: Bit | null;
  nq: Bit | null;
}

/** NOR 두 개로 만든 SR 래치의 다음 상태. S = R = 1에서 두 입력이 함께 0이 되면 결과를 정할 수 없다. */
export function srLatch(state: LatchState, s: Bit, r: Bit): LatchState {
  if (s && r) return { q: 0, nq: 0 };
  if (s) return { q: 1, nq: 0 };
  if (r) return { q: 0, nq: 1 };
  if (state.q === state.nq) return { q: null, nq: null };
  return state;
}

/** 활성화 신호가 1인 동안 입력이 그대로 나오고, 0이면 마지막 값을 유지한다. */
export function dLatchWave(d: readonly Bit[], enable: readonly Bit[], initial: Bit = 0): Bit[] {
  let q = initial;
  return d.map((v, i) => (q = enable[i] ? v : q));
}

/** 클록이 0에서 1로 바뀌는 순간, 바로 앞 구간의 입력을 저장한다. */
export function dFlipFlopWave(d: readonly Bit[], clock: readonly Bit[], initial: Bit = 0): Bit[] {
  let q = initial;
  return clock.map((c, i) => (q = i > 0 && c && !clock[i - 1] ? d[i - 1] : q));
}

// ─── 플립플롭의 종류 ─────────────────────────────────────────────────────────

export type FlipFlopType = "D" | "T" | "JK";
export const FLIP_FLOP_INPUTS: Record<FlipFlopType, readonly string[]> = { D: ["D"], T: ["T"], JK: ["J", "K"] };

/** 상승 에지 다음의 출력 */
export function flipFlopNext(type: FlipFlopType, q: Bit, inputs: readonly Bit[]): Bit {
  const [a, b] = inputs;
  if (type === "D") return a;
  if (type === "T") return (q ^ a) as Bit;
  return a && b ? ((1 - q) as Bit) : a ? 1 : b ? 0 : q;
}

export function flipFlopAction(type: FlipFlopType, inputs: readonly Bit[]) {
  const [a, b] = inputs;
  if (type === "D") return a ? "1 저장" : "0 저장";
  if (type === "T") return a ? "반전" : "유지";
  return a && b ? "반전" : a ? "1 저장" : b ? "0 저장" : "유지";
}

// ─── 레지스터와 카운터 ─────────────────────────────────────────────────────────

export type ShiftMode = "오른쪽 이동" | "왼쪽 이동" | "병렬 저장" | "유지";

/** 비트 목록은 높은 자리가 앞에 온다. 나간 비트는 없으면 null이다. */
export function shiftStep(bits: readonly Bit[], mode: ShiftMode, serialIn: Bit, parallel: readonly Bit[]): { bits: Bit[]; out: Bit | null } {
  if (mode === "오른쪽 이동") return { bits: [serialIn, ...bits.slice(0, -1)], out: bits.at(-1)! };
  if (mode === "왼쪽 이동") return { bits: [...bits.slice(1), serialIn], out: bits[0] };
  if (mode === "병렬 저장") return { bits: [...parallel], out: null };
  return { bits: [...bits], out: null };
}

/** 0부터 modulus - 1까지 세고 다시 0으로 돌아가는 동기식 카운터의 값 */
export const counterValues = (modulus: number, cycles: number) => Array.from({ length: cycles }, (_, i) => i % modulus);

/** 동기식 2진 카운터에서 자리마다의 T 입력. i번 자리는 아래 자리가 모두 1일 때 바뀐다. */
export function counterToggles(value: number, width: number): Bit[] {
  return Array.from({ length: width }, (_, i) => (value % 2 ** i === 2 ** i - 1 ? 1 : 0) as Bit);
}

export function counterNext(value: number, width: number) {
  const toggles = counterToggles(value, width);
  const bits = bitsOf(value, width).reverse();
  return unsignedValue(bits.map((b, i) => (b ^ toggles[i]) as Bit).reverse());
}

// ─── 설정 시간과 유지 시간 ──────────────────────────────────────────────────────

/** 단위는 모두 ns다. */
export const FLOP_TIMING = { clockToQ: 0.5, setup: 0.6, hold: 0.8 } as const;

export function timingCheck(period: number, longest: number, shortest: number) {
  const { clockToQ, setup, hold } = FLOP_TIMING;
  const needed = clockToQ + longest + setup;
  return {
    arrival: clockToQ + longest,
    needed,
    /** 음수이면 설정 시간을 지키지 못한다. */
    setupSlack: period - needed,
    holdSlack: clockToQ + shortest - hold,
    maxFrequencyMHz: 1000 / needed,
  };
}
