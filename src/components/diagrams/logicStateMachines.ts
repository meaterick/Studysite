// 유한 상태 기계와 메모리 회로의 계산 규칙. 화면과 무관한 순수 함수만 두고 tests/content/curriculum.test.ts에서 값을 확인한다.
import { literalCount, minimalCover, type Implicant } from "./logicMinimize";
import type { Bit } from "./logicSimulations";

export interface StateMachine {
  names: readonly string[];
  /** 상태마다 입력이 0일 때와 1일 때의 다음 상태 */
  next: readonly (readonly [number, number])[];
  /** 상태마다 입력이 0일 때와 1일 때의 출력. 무어 기계는 두 값이 같다. */
  output: readonly (readonly [Bit, Bit])[];
}

/** 입력에 1, 0, 1이 차례로 들어오면 1을 출력하는 상태 기계 두 가지. 겹치는 비트열도 찾는다. */
export const DETECTORS = {
  "무어 기계": {
    names: ["S0", "S1", "S2", "S3"],
    next: [[0, 1], [2, 1], [0, 3], [2, 1]],
    output: [[0, 0], [0, 0], [0, 0], [1, 1]],
  },
  "밀리 기계": {
    names: ["S0", "S1", "S2"],
    next: [[0, 1], [2, 1], [0, 1]],
    output: [[0, 0], [0, 0], [0, 1]],
  },
} as const satisfies Record<string, StateMachine>;

export interface MachineStep {
  state: number;
  input: Bit;
  output: Bit;
  next: number;
}

/** 처음 상태 0에서 시작해 클록마다의 상태, 입력, 출력, 다음 상태를 구한다. */
export function runMachine(machine: StateMachine, inputs: readonly Bit[]): MachineStep[] {
  let state = 0;
  return inputs.map((input) => {
    const step = { state, input, output: machine.output[state][input], next: machine.next[state][input] };
    state = step.next;
    return step;
  });
}

// ─── 상태 할당 ─────────────────────────────────────────────────────────────────

export const ENCODINGS = {
  이진: (count: number) => ({ width: Math.ceil(Math.log2(count)), codes: Array.from({ length: count }, (_, i) => i) }),
  그레이: (count: number) => ({ width: Math.ceil(Math.log2(count)), codes: Array.from({ length: count }, (_, i) => i ^ (i >> 1)) }),
  원핫: (count: number) => ({ width: count, codes: Array.from({ length: count }, (_, i) => 1 << i) }),
};
export type Encoding = keyof typeof ENCODINGS;

export interface EncodedMachine {
  width: number;
  codes: number[];
  /** 식의 변수. 높은 자리의 상태 비트부터 놓고 마지막이 입력 X다. */
  variables: string[];
  functions: { name: string; terms: Implicant[] }[];
  products: number;
  literals: number;
}

/** 상태에 번호를 붙이고, D 플립플롭의 입력과 출력의 가장 간단한 곱의 합을 구한다. 쓰지 않는 번호는 무관항이다. */
export function encodeMachine(machine: StateMachine, encoding: Encoding): EncodedMachine {
  const { width, codes } = ENCODINGS[encoding](machine.names.length);
  const variables = [...Array.from({ length: width }, (_, i) => `Q${width - 1 - i}`), "X"];
  const unused = Array.from({ length: 2 ** width }, (_, code) => code).filter((code) => !codes.includes(code)).flatMap((code) => [code * 2, code * 2 + 1]);
  const cover = (pick: (state: number, x: 0 | 1) => boolean) =>
    minimalCover(width + 1, codes.flatMap((code, s) => ([0, 1] as const).filter((x) => pick(s, x)).map((x) => code * 2 + x)), unused);
  const functions = [
    ...Array.from({ length: width }, (_, i) => {
      const bit = width - 1 - i;
      return { name: `D${bit}`, terms: cover((s, x) => ((codes[machine.next[s][x]] >> bit) & 1) === 1) };
    }),
    { name: "Z", terms: cover((s, x) => machine.output[s][x] === 1) },
  ];
  const terms = functions.flatMap((f) => f.terms);
  return { width, codes, variables, functions, products: terms.length, literals: terms.reduce((sum, t) => sum + literalCount(t), 0) };
}

// ─── 메모리 ───────────────────────────────────────────────────────────────────

/** 상승 에지 한 번. 쓰기 신호가 1이면 주소가 가리키는 워드만 바뀐다. */
export const ramStep = (words: readonly number[], address: number, data: number, write: Bit): number[] => words.map((w, i) => (write && i === address ? data : w));

/** 참조표(LUT)의 출력. 입력을 이진수로 읽은 번호의 설정 비트다. */
export const lutOutput = (config: readonly Bit[], inputs: readonly Bit[]): Bit => config[inputs.reduce<number>((n, b) => n * 2 + b, 0)];

export const lutConfig = (inputs: number, f: (...values: Bit[]) => boolean): Bit[] =>
  Array.from({ length: 2 ** inputs }, (_, row) => (f(...Array.from({ length: inputs }, (_, i) => ((row >> (inputs - 1 - i)) & 1) as Bit)) ? 1 : 0) as Bit);
