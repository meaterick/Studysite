// 컴퓨터 구조론 CA-1 실험의 계산. 화면과 분리해 두어 tests/content/architecture.test.ts에서 값을 확인한다.
import { josa } from "../../lib/companion/rules";

// ─── 예제 컴퓨터: 워드 16개, 명령어 8비트(연산 코드 4비트 + 주소 4비트) ───────────────────

/** 연산 코드의 순서대로 적은 명령어의 이름 */
export const TINY_OPS = ["HALT", "LOAD", "ADD", "SUB", "STORE", "JUMP", "JZERO"] as const;
export type TinyOp = (typeof TINY_OPS)[number];

export interface TinyInstruction {
  op: TinyOp | null;
  operand: number;
  /** 사람이 읽는 표기(예: "LOAD 10"). 정해지지 않은 연산 코드면 "정해지지 않음" */
  text: string;
}

export function tinyDecode(word: number): TinyInstruction {
  const op = TINY_OPS[word >> 4] ?? null;
  const operand = word & 15;
  return { op, operand, text: op === null ? "정해지지 않음" : op === "HALT" ? "HALT" : `${op} ${operand}` };
}

export const tinyEncode = (op: TinyOp, operand = 0) => (TINY_OPS.indexOf(op) << 4) | operand;

export type TinyPhase = "인출" | "해독" | "실행";

export interface TinyState {
  pc: number;
  ir: number | null;
  a: number;
  memory: readonly number[];
  /** 다음에 처리할 단계 */
  phase: TinyPhase;
  halted: boolean;
  /** 실행을 마친 명령어의 수 */
  count: number;
  /** 방금 읽거나 쓴 메모리 주소 */
  touched: number | null;
  /** 방금 일어난 일 */
  note: string;
}

export const tinyStart = (memory: readonly number[]): TinyState => ({
  pc: 0, ir: null, a: 0, memory, phase: "인출", halted: false, count: 0, touched: null, note: "PC가 0이므로 0번 주소의 명령어부터 실행한다.",
});

/** 한 단계(인출, 해독, 실행)를 처리한다. 덧셈과 뺄셈은 8비트만 남긴다. */
export function tinyStep(s: TinyState): TinyState {
  if (s.halted) return s;
  if (s.phase === "인출") {
    return { ...s, ir: s.memory[s.pc], pc: (s.pc + 1) & 15, phase: "해독", touched: s.pc, note: `${s.pc}번 주소의 워드를 IR에 저장하고 PC를 ${josa(String((s.pc + 1) & 15), "(으)로")} 바꾼다.` };
  }
  const { op, operand, text } = tinyDecode(s.ir ?? 0);
  if (s.phase === "해독") return { ...s, phase: "실행", touched: null, note: `연산 코드 ${josa(((s.ir ?? 0) >> 4).toString(2).padStart(4, "0"), "은/는")} ${op ?? "정해지지 않은 명령어"}이다. 주소는 ${operand}이다.` };
  const done = { ...s, phase: "인출" as const, count: s.count + 1, touched: operand };
  const value = s.memory[operand];
  if (op === "LOAD") return { ...done, a: value, note: `${operand}번 주소의 값 ${josa(String(value), "을/를")} A에 저장한다.` };
  if (op === "ADD") return { ...done, a: (s.a + value) & 255, note: `A에 ${operand}번 주소의 값 ${josa(String(value), "을/를")} 더한다.` };
  if (op === "SUB") return { ...done, a: (s.a - value) & 255, note: `A에서 ${operand}번 주소의 값 ${josa(String(value), "을/를")} 뺀다.` };
  if (op === "STORE") return { ...done, memory: s.memory.map((v, i) => (i === operand ? s.a : v)), note: `A의 값 ${josa(String(s.a), "을/를")} ${operand}번 주소에 저장한다.` };
  if (op === "JUMP") return { ...done, pc: operand, touched: null, note: `PC를 ${josa(String(operand), "(으)로")} 바꾼다.` };
  if (op === "JZERO") return s.a === 0 ? { ...done, pc: operand, touched: null, note: `A가 0이므로 PC를 ${josa(String(operand), "(으)로")} 바꾼다.` } : { ...done, touched: null, note: `A가 ${s.a}이므로 PC를 바꾸지 않는다.` };
  return { ...s, phase: "인출", halted: true, count: s.count + 1, touched: null, note: `${text === "HALT" ? "HALT를 실행해" : "정해지지 않은 명령어이므로"} 멈춘다.` };
}

/** 멈출 때까지 실행한다. */
export function tinyRun(memory: readonly number[], limit = 1000): TinyState {
  let s = tinyStart(memory);
  for (let i = 0; i < limit && !s.halted; i++) s = tinyStep(s);
  return s;
}

const program = (code: [TinyOp, number?][], data: Record<number, number>) => Array.from({ length: 16 }, (_, i) => (code[i] ? tinyEncode(...code[i]) : (data[i] ?? 0)));

export const TINY_PROGRAMS = {
  "5 + 3 계산": program([["LOAD", 13], ["ADD", 14], ["STORE", 15], ["HALT"]], { 13: 5, 14: 3 }),
  "3 + 2 + 1 반복": program(
    [["LOAD", 13], ["JZERO", 8], ["ADD", 14], ["STORE", 14], ["LOAD", 13], ["SUB", 15], ["STORE", 13], ["JUMP", 1], ["HALT"]],
    { 13: 3, 14: 0, 15: 1 }
  ),
} as const;

/** 명령어가 들어 있는 주소의 수. 표에서 명령어와 데이터를 구분해 적는 데 쓴다. */
export const TINY_CODE_LENGTH: Record<keyof typeof TINY_PROGRAMS, number> = { "5 + 3 계산": 4, "3 + 2 + 1 반복": 9 };

// ─── CPU 시간 ────────────────────────────────────────────────────────────────

export interface Machine {
  /** 명령어 수(십억 개) */
  instructions: number;
  /** 명령어당 평균 클록 수 */
  cpi: number;
  /** 클록 주파수(GHz) */
  ghz: number;
}

/** CPU 시간(초) = 명령어 수 × CPI ÷ 클록 주파수 */
export const cpuTime = ({ instructions, cpi, ghz }: Machine) => (instructions * cpi) / ghz;

// ─── 암달의 법칙 ──────────────────────────────────────────────────────────────

/** 전체에서 fraction의 비율을 차지하는 부분을 factor배 빠르게 했을 때의 전체 속도 향상 */
export const amdahl = (fraction: number, factor: number) => 1 / (1 - fraction + fraction / factor);

/** factor를 끝없이 키웠을 때 다가가는 값 */
export const amdahlLimit = (fraction: number) => (fraction >= 1 ? Infinity : 1 / (1 - fraction));

// ─── 전압과 주파수에 따른 전력 ───────────────────────────────────────────────────

/** 전압과 주파수를 기준의 v배, f배로 바꾸고 코어를 cores개 사용할 때의 상대값 */
export function powerModel(v: number, f: number, cores = 1) {
  const power = cores * v * v * f;
  const throughput = cores * f;
  return { power, throughput, time: 1 / throughput, energy: power / throughput };
}
