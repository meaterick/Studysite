// 컴퓨터 구조론 CA-4(데이터패스, 제어 신호, 파이프라인, 분기 예측, 명령어 발행)의 그림과 실험이 쓰는 계산. tests/content/architecture.test.ts에서 값을 확인한다.
import { REGISTER_NAMES, SPECS, encode, hex, loadWord, registerUse, signExtend, type Instruction } from "./riscv";

// ─── 1. 단일 사이클 데이터패스 ───────────────────────────────────────────────────

export const SIGNAL_NAMES = ["RegWrite", "ALUSrc", "MemWrite", "MemToReg", "Branch"] as const;
export type SignalName = (typeof SIGNAL_NAMES)[number];
export type Bit = 0 | 1;
/** 제어 신호. m과 s는 ALU의 제어 신호다. */
export type Signals = Record<SignalName, Bit> & { m: Bit; s: 0 | 1 | 2 | 3 };

/** opcode마다의 주 제어 신호. SIGNAL_NAMES의 순서로 적으며 X는 어느 값이어도 결과가 같은 신호다. */
export const MAIN_CONTROL: Record<number, string> = {
  0b0110011: "10000",
  0b0010011: "11000",
  0b0000011: "11010",
  0b0100011: "011X0",
  0b1100011: "000X1",
};

/** funct3마다의 ALU 제어 신호. add와 sub는 funct7로 구분한다. */
const ALU_CONTROL: Record<number, [Bit, Signals["s"]]> = { 0: [0, 2], 2: [1, 3], 6: [0, 1], 7: [0, 0] };

/** 명령어의 32비트에서 구한 제어 신호. X는 0으로 바꾼다. */
export function controlSignals(word: number): Signals {
  const opcode = word & 0x7f;
  const row = MAIN_CONTROL[opcode];
  if (!row) throw new Error(`실행할 수 없는 opcode: ${opcode.toString(2)}`);
  const main = Object.fromEntries(SIGNAL_NAMES.map((name, i) => [name, row[i] === "1" ? 1 : 0])) as Record<SignalName, Bit>;
  let [m, s]: [Bit, Signals["s"]] = opcode === 0b1100011 ? [1, 2] : [0, 2];
  if (opcode === 0b0110011) [m, s] = ((word >>> 30) & 1 ? [1, 2] : ALU_CONTROL[(word >>> 12) & 7]);
  return { ...main, m, s };
}

/** 즉시값 생성기의 출력. S 형식과 B 형식이 아니면 I 형식으로 읽는다. */
export function immediate(word: number): number {
  const opcode = word & 0x7f;
  if (opcode === 0b0100011) return signExtend(((word >>> 25) << 5) | ((word >>> 7) & 31), 12);
  if (opcode === 0b1100011) return signExtend(((word >>> 31) << 12) | (((word >>> 7) & 1) << 11) | (((word >>> 25) & 63) << 5) | (((word >>> 8) & 15) << 1), 13);
  return word >> 20;
}

export interface MachineState {
  pc: number;
  x: readonly number[];
  memory: Readonly<Record<number, number>>;
}

export interface DatapathValues {
  word: number;
  rd: number;
  value1: number;
  value2: number;
  imm: number;
  b: number;
  alu: number;
  z: Bit;
  read: number;
  write: number;
  taken: boolean;
}

/** 한 클록 동안 데이터패스에 흐르는 값과, 다음 상승 에지에서 바뀐 상태 */
export function clockDatapath(ins: Instruction, state: MachineState, signals: Signals): { values: DatapathValues; next: MachineState } {
  const word = encode(ins);
  const field = (low: number) => (word >>> low) & 31;
  const [value1, value2, rd] = [state.x[field(15)], state.x[field(20)], field(7)];
  const imm = immediate(word);
  const b = signals.ALUSrc ? imm : value2;
  const sum = (signals.m ? value1 - b : value1 + b) | 0;
  // 부호 있는 비교의 결과는 N과 V로 구하지만, 값은 넓은 정수로 계산한 부호와 같다.
  const less = signals.m ? value1 < b : value1 + b < 0;
  const alu = [value1 & b, value1 | b, sum, less ? 1 : 0][signals.s];
  const z: Bit = alu === 0 ? 1 : 0;
  const read = loadWord(state.memory, alu);
  const write = signals.MemToReg ? read : alu;
  const taken = signals.Branch === 1 && z === 1;
  const x = signals.RegWrite && rd !== 0 ? state.x.map((v, i) => (i === rd ? write : v)) : state.x;
  const memory = signals.MemWrite ? { ...state.memory, ...Object.fromEntries([0, 1, 2, 3].map((i) => [alu + i, (value2 >> (8 * i)) & 255])) } : state.memory;
  return { values: { word, rd, value1, value2, imm, b, alu, z, read, write, taken }, next: { pc: state.pc + (taken ? imm : 4), x, memory } };
}

/** 두 상태가 다른 곳을 문장으로 적는다. */
export function describeChange(before: MachineState, after: MachineState): string[] {
  const registers = after.x.flatMap((v, i) => (v !== before.x[i] ? [`${REGISTER_NAMES[i]} = ${v}`] : []));
  const words = [...new Set(Object.keys(after.memory).map((a) => Number(a) & ~3))].filter((a) => loadWord(after.memory, a) !== loadWord(before.memory, a));
  return [...registers, ...words.map((a) => `메모리 ${hex(a)}번지 = ${loadWord(after.memory, a)}`), `PC = ${hex(after.pc)}`];
}

/** 부품의 지연(ps). 멀티플렉서와 배선의 지연은 무시한다. */
export const DELAYS = { "명령어 메모리": 200, "레지스터 읽기": 100, ALU: 200, "데이터 메모리": 200, "레지스터 쓰기": 100 } as const;
export type Unit = keyof typeof DELAYS;

/** 명령어가 차례로 지나는 부품 */
export function unitsOf(ins: Instruction): Unit[] {
  const { format, opcode } = SPECS[ins.op];
  const units: Unit[] = ["명령어 메모리", "레지스터 읽기", "ALU"];
  if (opcode === 0b0000011 || format === "S") units.push("데이터 메모리");
  if (format === "R" || format === "I") units.push("레지스터 쓰기");
  return units;
}

// ─── 2. 파이프라인 ─────────────────────────────────────────────────────────────

/** 명령어 n개를 실행하는 시간(ps). 클록 주기는 가장 느린 단계의 지연에 파이프라인 레지스터의 지연을 더한 값이다. */
export function pipelineTime(n: number, stages: readonly number[], register: number) {
  // 단계가 하나이면 단계 사이의 레지스터가 없으므로 지연을 더하지 않는다.
  const clock = Math.max(...stages) + (stages.length > 1 ? register : 0);
  return { clock, clocks: n + stages.length - 1, total: (n + stages.length - 1) * clock, latency: stages.length * clock };
}

export interface PipelineRow {
  ins: Instruction;
  /** 단계마다 머무는 첫 클록. IF와 ID는 다음 단계로 넘어갈 때까지 머문다. */
  IF: number;
  ID: number;
  EX: number;
  /** ID에서 기다린 클록 수 */
  stalls: number;
  /** 정지의 원인이 된 레지스터 */
  waits: number | null;
}

export interface Forward {
  from: number;
  to: number;
  register: number;
  /** 값을 보낸 파이프라인 레지스터 */
  source: "EX/MEM" | "MEM/WB";
}

const isLoad = (ins: Instruction) => SPECS[ins.op].opcode === 0b0000011;

/**
 * 분기가 없는 코드를 5단계 파이프라인으로 실행한 시간표.
 * 레지스터 파일은 클록의 앞 절반에 쓰고 뒤 절반에 읽으므로, 전달이 없으면 앞 명령어의 WB와 같은 클록의 ID에서 값을 읽는다.
 */
export function pipelineChart(code: readonly Instruction[], forwarding: boolean) {
  const rows: PipelineRow[] = [];
  const forwards: Forward[] = [];
  code.forEach((ins, i) => {
    const before = rows[i - 1];
    const ID = before ? before.EX : 2;
    let EX = ID + 1;
    let waits: number | null = null;
    const producers = registerUse(ins).reads.flatMap((register) => {
      const from = rows.findLastIndex((r) => registerUse(r.ins).writes === register);
      return from < 0 ? [] : [{ from, register }];
    });
    for (const { from, register } of producers) {
      const ready = rows[from].EX + (forwarding ? (isLoad(rows[from].ins) ? 2 : 1) : 3);
      if (ready > EX) [EX, waits] = [ready, register];
    }
    if (forwarding) {
      for (const { from, register } of producers) {
        const distance = EX - rows[from].EX;
        if (distance <= 2) forwards.push({ from, to: i, register, source: distance === 1 ? "EX/MEM" : "MEM/WB" });
      }
    }
    rows.push({ ins, IF: before ? before.ID : 1, ID, EX, stalls: EX - ID - 1, waits });
  });
  const clocks = rows.length ? rows[rows.length - 1].EX + 2 : 0;
  return { rows, forwards, clocks, stalls: rows.reduce((sum, r) => sum + r.stalls, 0) };
}

// ─── 3. 분기 예측 ─────────────────────────────────────────────────────────────

export const PREDICTORS = ["항상 이동", "1비트", "2비트"] as const;
export type Predictor = (typeof PREDICTORS)[number];

export interface PredictionStep {
  /** 예측하기 전의 상태. 1비트 예측기는 0과 1, 2비트 예측기는 0부터 3까지다. */
  state: number;
  predicted: boolean;
  actual: boolean;
  next: number;
}

/** 분기의 결과를 차례로 예측한 기록. 처음 상태는 0(이동하지 않는다고 예측)이다. */
export function predictBranches(outcomes: readonly boolean[], kind: Predictor): PredictionStep[] {
  let state = 0;
  return outcomes.map((actual) => {
    const before = state;
    const predicted = kind === "항상 이동" ? true : kind === "1비트" ? state === 1 : state >= 2;
    state = kind === "2비트" ? Math.max(0, Math.min(3, state + (actual ? 1 : -1))) : Number(actual);
    return { state: before, predicted, actual, next: state };
  });
}

// ─── 4. 여러 명령어의 동시 발행 ───────────────────────────────────────────────────

/** 실행을 시작한 뒤 결과가 나올 때까지의 클록 수 */
export const latencyOf = (ins: Instruction) => (isLoad(ins) || ins.op === "mul" ? 3 : 1);

export type Dependence = "RAW" | "WAR" | "WAW";

/** j번 명령어가 앞의 i번 명령어에 갖는 의존. 가장 가까운 쓰기와 읽기만 센다. */
export function dependences(code: readonly Instruction[]): { from: number; to: number; register: number; kind: Dependence }[] {
  return code.flatMap((ins, to) => {
    const { reads, writes } = registerUse(ins);
    const found: { from: number; to: number; register: number; kind: Dependence }[] = [];
    for (const register of new Set(reads)) {
      const from = code.slice(0, to).findLastIndex((c) => registerUse(c).writes === register);
      if (from >= 0) found.push({ from, to, register, kind: "RAW" });
    }
    if (writes !== null) {
      const last = code.slice(0, to).findLastIndex((c) => registerUse(c).writes === writes);
      code.slice(0, to).forEach((c, from) => {
        if (from >= last && from !== to && registerUse(c).reads.includes(writes)) found.push({ from, to, register: writes, kind: "WAR" });
      });
      if (last >= 0) found.push({ from: last, to, register: writes, kind: "WAW" });
    }
    return found;
  });
}

/** 명령어마다 실행을 시작하는 클록(1부터). 연산 장치의 수에는 제한이 없고, 한 클록에 width개까지 시작한다. */
export function issueSchedule(code: readonly Instruction[], { width, outOfOrder, renaming }: { width: number; outOfOrder: boolean; renaming: boolean }) {
  const all = dependences(code);
  const start: number[] = [];
  const used: Record<number, number> = {};
  code.forEach((_, i) => {
    let clock = outOfOrder || i === 0 ? 1 : start[i - 1];
    for (const d of all.filter((e) => e.to === i)) {
      if (d.kind !== "RAW" && renaming) continue;
      clock = Math.max(clock, start[d.from] + (d.kind === "WAR" ? 1 : latencyOf(code[d.from])));
    }
    while ((used[clock] ?? 0) >= width) clock++;
    used[clock] = (used[clock] ?? 0) + 1;
    start.push(clock);
  });
  return { start, clocks: Math.max(0, ...code.map((ins, i) => start[i] + latencyOf(ins) - 1)) };
}
