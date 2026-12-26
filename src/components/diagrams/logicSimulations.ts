// 논리회로 실험의 계산 규칙. 화면과 무관한 순수 함수만 두고 tests/content/curriculum.test.ts에서 값을 확인한다.

export type Bit = 0 | 1;
export type GateType = "AND" | "OR" | "NOT" | "NAND" | "NOR" | "XOR" | "XNOR" | "BUF";

export const GATE_TYPES: readonly GateType[] = ["NOT", "AND", "OR", "NAND", "NOR", "XOR", "XNOR"];

export function gateOutput(type: GateType, inputs: readonly Bit[]): Bit {
  const ones = inputs.filter((v) => v === 1).length;
  const all = ones === inputs.length;
  const odd = ones % 2 === 1;
  const value = {
    BUF: ones === 1,
    NOT: ones === 0,
    AND: all,
    OR: ones > 0,
    NAND: !all,
    NOR: ones === 0,
    XOR: odd,
    XNOR: !odd,
  }[type];
  return value ? 1 : 0;
}

// ─── 이진수 ───────────────────────────────────────────────────────────────

/** 가장 높은 자리가 앞에 오는 비트 목록 */
export function bitsOf(value: number, width: number): Bit[] {
  return Array.from({ length: width }, (_, i) => ((value >>> (width - 1 - i)) & 1) as Bit);
}

export const unsignedValue = (bits: readonly Bit[]) => bits.reduce<number>((acc, b) => acc * 2 + b, 0);

/** 2의 보수로 읽은 값: 가장 높은 자리의 가중치만 음수다. */
export const signedValue = (bits: readonly Bit[]) => unsignedValue(bits) - (bits[0] ? 2 ** bits.length : 0);

export interface AddColumn {
  a: Bit;
  /** 덧셈기에 실제로 들어가는 값. 뺄셈이면 B를 반전한 값이다. */
  b: Bit;
  carryIn: Bit;
  sum: Bit;
  carryOut: Bit;
}

/** 낮은 자리부터 계산하지만, 결과의 열은 높은 자리가 앞에 온다. */
export function addBits(a: number, b: number, width: number, subtract = false) {
  const x = bitsOf(a, width);
  const y = bitsOf(b, width).map((v) => (subtract ? 1 - v : v) as Bit);
  const columns: AddColumn[] = [];
  let carry: Bit = subtract ? 1 : 0;
  for (let i = width - 1; i >= 0; i--) {
    const total = x[i] + y[i] + carry;
    const next = (total > 1 ? 1 : 0) as Bit;
    columns.unshift({ a: x[i], b: y[i], carryIn: carry, sum: (total % 2) as Bit, carryOut: next });
    carry = next;
  }
  const bits = columns.map((c) => c.sum);
  return {
    columns,
    bits,
    carry: columns[0].carryOut,
    overflow: (columns[0].carryIn ^ columns[0].carryOut) as Bit,
    unsigned: unsignedValue(bits),
    signed: signedValue(bits),
  };
}

// ─── 잡음이 더해진 전압 ────────────────────────────────────────────────────

/** 이 분야에서 쓰는 3.3 V 논리 레벨(LVTTL)의 기준 전압 */
export const LEVELS = { outHigh: 2.4, inHigh: 2.0, inLow: 0.8, outLow: 0.4 } as const;

/** 전압을 논리값으로 해석한다. 두 기준 사이의 전압은 정해지지 않으므로 null이다. */
export function readLevel(volt: number): Bit | null {
  if (volt >= LEVELS.inHigh) return 1;
  if (volt <= LEVELS.inLow) return 0;
  return null;
}

const SAMPLES_PER_BIT = 12;
const READ_AT = SAMPLES_PER_BIT / 2;
/** 비트를 읽는 시각의 잡음. 크기가 1을 넘지 않는다. */
const READ_NOISE = [-0.95, 0.9, 0.3, -0.7, 0.6];
/** 언제나 같은 모양의 잡음 */
const noiseAt = (bit: number, j: number) => {
  if (j === READ_AT) return READ_NOISE[bit % READ_NOISE.length];
  const i = bit * SAMPLES_PER_BIT + j;
  return 0.6 * Math.sin(1.7 * i + 0.4) + 0.4 * Math.sin(3.1 * i + 2.2);
};

/** 보낸 비트마다 출력 전압의 최악값에 잡음을 더하고, 비트의 가운데에서 읽는다. */
export function noisyTransmission(sent: readonly Bit[], amplitude: number) {
  const samples = sent.flatMap((bit, k) =>
    Array.from({ length: SAMPLES_PER_BIT }, (_, j) => ({
      t: k + j / SAMPLES_PER_BIT,
      volt: (bit ? LEVELS.outHigh : LEVELS.outLow) + amplitude * noiseAt(k, j),
    })),
  );
  const reads = sent.map((bit, k) => {
    const { t, volt } = samples[k * SAMPLES_PER_BIT + READ_AT];
    return { t, volt, sent: bit, read: readLevel(volt) };
  });
  return { samples, reads };
}

// ─── CMOS 게이트의 스위치 ─────────────────────────────────────────────────────

export const CMOS_GATES = ["NOT", "NAND", "NOR"] as const;
export type CmosGate = (typeof CMOS_GATES)[number];

/** pMOS는 입력이 0일 때, nMOS는 입력이 1일 때 전류가 흐른다. 직렬이면 모두, 병렬이면 하나라도 켜져야 연결된다. */
export function cmosSwitches(gate: CmosGate, inputs: readonly Bit[]) {
  const pmos = inputs.map((v) => v === 0);
  const nmos = inputs.map((v) => v === 1);
  const up = gate === "NOR" ? pmos.every(Boolean) : pmos.some(Boolean);
  const down = gate === "NOR" ? nmos.some(Boolean) : nmos.every(Boolean);
  return { pmos, nmos, up, down, output: (up ? 1 : 0) as Bit };
}

// ─── 7세그먼트 표시 장치 ─────────────────────────────────────────────────────

export const SEGMENT_NAMES = ["a", "b", "c", "d", "e", "f", "g"] as const;
/** 숫자마다 켜는 선분. 10~15는 입력되지 않는 값이므로 모두 끈다. */
const DIGIT_SEGMENTS = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
export const litSegments = (value: number) => DIGIT_SEGMENTS[value] ?? "";

// ─── 지연이 있는 게이트의 파형 ─────────────────────────────────────────────────

export interface TimedGate {
  id: string;
  type: GateType;
  inputs: string[];
  /** 입력이 바뀐 뒤 출력이 바뀔 때까지의 시간 간격 수 */
  delay: number;
}

/** 시각 t의 출력은 delay만큼 앞선 시각의 입력으로 정해진다. 처음에는 입력이 오래 유지된 상태로 본다. */
export function timedSignals(gates: readonly TimedGate[], inputs: Record<string, Bit[]>): Record<string, Bit[]> {
  const waves: Record<string, Bit[]> = { ...inputs };
  const length = Object.values(inputs)[0].length;
  for (const gate of gates) {
    waves[gate.id] = Array.from({ length }, (_, t) => gateOutput(gate.type, gate.inputs.map((id) => waves[id][Math.max(0, t - gate.delay)])));
  }
  return waves;
}

/** Y = A·B' + B·C에서 A = C = 1로 두고 B만 바꿀 때의 파형. consensus가 참이면 A·C를 더한다. */
export function hazardWaves({ notDelay, consensus, rising }: { notDelay: number; consensus: boolean; rising: boolean }, length = 16) {
  const B = Array.from({ length }, (_, t) => (t < 3 === rising ? 0 : 1) as Bit);
  const one = Array.from({ length }, () => 1 as Bit);
  const gates: TimedGate[] = [
    { id: "n", type: "NOT", inputs: ["B"], delay: notDelay },
    { id: "g1", type: "AND", inputs: ["A", "n"], delay: 2 },
    { id: "g2", type: "AND", inputs: ["B", "C"], delay: 2 },
    ...(consensus ? [{ id: "g3", type: "AND" as const, inputs: ["A", "C"], delay: 2 }] : []),
    { id: "Y", type: "OR", inputs: ["g1", "g2", ...(consensus ? ["g3"] : [])], delay: 2 },
  ];
  return timedSignals(gates, { A: one, B, C: one });
}
