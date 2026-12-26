// RISC-V 어셈블리 코드를 한 명령어씩 실행하고 32비트 기계어로 바꾸는 도구. 컴퓨터 구조론의 그림과 실험이 쓴다.
// 문법과 메모리 배치는 실습에서 불러 쓰는 Python 모듈(src/lib/riscvPy.ts)과 같다. 두 결과가 같은지는 tests/content/riscv.test.ts가 확인한다.
import { josa } from "../../lib/companion/rules";

export const REGISTER_NAMES = "zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6".split(" ");
export const DATA_START = 0x1000;
export const STACK_TOP = 0x8000;

export type Format = "R" | "I" | "S" | "B" | "U" | "J";

interface Spec {
  format: Format;
  opcode: number;
  funct3?: number;
  funct7?: number;
  /** 피연산자를 적는 방법 */
  form: string;
}

const table = (format: Format, opcode: number, form: string, rows: Record<string, [funct3?: number, funct7?: number]>) =>
  Object.entries(rows).map(([op, [funct3, funct7]]): [string, Spec] => [op, { format, opcode, funct3, funct7, form }]);

/** 지원하는 명령어의 형식과 연산 코드 */
export const SPECS: Record<string, Spec> = Object.fromEntries([
  ...table("R", 0b0110011, "rd, rs1, rs2", {
    add: [0, 0], sub: [0, 32], sll: [1, 0], slt: [2, 0], sltu: [3, 0], xor: [4, 0], srl: [5, 0], sra: [5, 32], or: [6, 0], and: [7, 0],
    mul: [0, 1], mulh: [1, 1], mulhsu: [2, 1], mulhu: [3, 1], div: [4, 1], divu: [5, 1], rem: [6, 1], remu: [7, 1],
  }),
  ...table("I", 0b0010011, "rd, rs1, imm", { addi: [0], slti: [2], sltiu: [3], xori: [4], ori: [6], andi: [7], slli: [1, 0], srli: [5, 0], srai: [5, 32] }),
  ...table("I", 0b0000011, "rd, offset(rs1)", { lb: [0], lh: [1], lw: [2], lbu: [4], lhu: [5] }),
  ...table("I", 0b1100111, "rd, offset(rs1)", { jalr: [0] }),
  ...table("S", 0b0100011, "rs2, offset(rs1)", { sb: [0], sh: [1], sw: [2] }),
  ...table("B", 0b1100011, "rs1, rs2, label", { beq: [0], bne: [1], blt: [4], bge: [5], bltu: [6], bgeu: [7] }),
  ...table("U", 0b0110111, "rd, imm20", { lui: [] }),
  ...table("U", 0b0010111, "rd, imm20", { auipc: [] }),
  ...table("J", 0b1101111, "rd, label", { jal: [] }),
]);

/** 의사 명령어와, 어셈블러가 바꾸어 넣는 실제 명령어 */
const PSEUDO: Record<string, string> = {
  nop: "addi zero, zero, 0", mv: "addi {0}, {1}, 0", not: "xori {0}, {1}, -1", neg: "sub {0}, zero, {1}",
  seqz: "sltiu {0}, {1}, 1", snez: "sltu {0}, zero, {1}", la: "lui {0}, %hi({1}); addi {0}, {0}, %lo({1})",
  beqz: "beq {0}, zero, {1}", bnez: "bne {0}, zero, {1}", bltz: "blt {0}, zero, {1}", bgez: "bge {0}, zero, {1}",
  bgtz: "blt zero, {0}, {1}", blez: "bge zero, {0}, {1}", bgt: "blt {1}, {0}, {2}", ble: "bge {1}, {0}, {2}",
  j: "jal zero, {0}", jr: "jalr zero, 0({0})", ret: "jalr zero, 0(ra)", call: "jal ra, {0}",
};

export interface Instruction {
  op: string;
  rd: number;
  rs1: number;
  rs2: number;
  /** 즉시값. 분기와 jal에서는 이 명령어의 주소에서 이동할 곳까지의 거리다. */
  imm: number;
  /** 의사 명령어를 바꾼 뒤의 표기 */
  text: string;
  /** 원본 코드의 줄 번호(0부터) */
  line: number;
}

export interface Program {
  code: Instruction[];
  labels: Record<string, number>;
  /** 데이터 구역의 바이트(DATA_START부터) */
  data: number[];
  lines: string[];
}

/** 하위 bits비트를 부호 있는 정수로 읽는다. */
export const signExtend = (value: number, bits: number) => (value << (32 - bits)) >> (32 - bits);
export const hex = (value: number, digits = 4) => `0x${(value >>> 0).toString(16).toUpperCase().padStart(digits, "0")}`;

function toNumber(text: string): number {
  const value = Number(text.replace(/^-/, ""));
  if (text === "" || Number.isNaN(value)) throw new Error(`수로 읽을 수 없음: ${text}`);
  return text.startsWith("-") ? -value : value;
}

function toRegister(text: string): number {
  const index = text === "fp" ? 8 : /^x\d+$/.test(text) ? Number(text.slice(1)) : REGISTER_NAMES.indexOf(text);
  if (index < 0 || index > 31) throw new Error(`없는 레지스터: ${text}`);
  return index;
}

/** 의사 명령어를 실제 명령어의 표기로 바꾼다. */
export function expand(op: string, args: string[]): string[] {
  if (op === "li") {
    const value = toNumber(args[1]) | 0;
    if (value >= -2048 && value <= 2047) return [`addi ${args[0]}, zero, ${value}`];
    const low = signExtend(value, 12);
    return [`lui ${args[0]}, ${hex((value - low) >>> 12, 5)}`, ...(low ? [`addi ${args[0]}, ${args[0]}, ${low}`] : [])];
  }
  if (op === "jal" && args.length === 1) return [`jal ra, ${args[0]}`];
  if (!(op in PSEUDO)) return [`${op} ${args.join(", ")}`];
  return PSEUDO[op].replace(/\{(\d)\}/g, (_, i) => args[Number(i)]).split("; ");
}

const splitArgs = (text: string) => (text.trim() ? text.split(",").map((a) => a.trim()) : []);

/** 어셈블리 코드를 읽는다. 틀린 코드면 오류를 던진다(콘텐츠에 넣은 프로그램만 읽는다). */
export function assemble(source: string): Program {
  const lines = source.replace(/^\n|\s+$/g, "").split("\n");
  const labels: Record<string, number> = {};
  const data: number[] = [];
  const raw: { text: string; line: number }[] = [];
  let inData = false;
  lines.forEach((full, line) => {
    let text = full.replace(/#.*$/, "").trim();
    const label = text.match(/^([A-Za-z_]\w*):\s*/);
    if (label) text = text.slice(label[0].length);
    if (text === ".data" || text === ".text") {
      inData = text === ".data";
      return;
    }
    if (label) labels[label[1]] = inData ? DATA_START + data.length : raw.length * 4;
    const [, op, rest] = text.match(/^(\S+)\s*(.*)$/) ?? [];
    if (!op) return;
    if (op === ".word") for (const item of splitArgs(rest)) for (let i = 0; i < 4; i++) data.push((toNumber(item) >> (8 * i)) & 255);
    else if (op === ".byte") for (const item of splitArgs(rest)) data.push(toNumber(item) & 255);
    else raw.push(...expand(op, splitArgs(rest)).map((t) => ({ text: t, line })));
  });
  const code = raw.map(({ text, line }, i): Instruction => {
    const [, op, rest] = text.match(/^(\S+)\s*(.*)$/)!;
    const spec = SPECS[op];
    if (!spec) throw new Error(`없는 명령어: ${text}`);
    const args = splitArgs(rest);
    const parts = spec.form.split(", ");
    if (args.length !== parts.length) throw new Error(`형식이 맞지 않음: ${text}`);
    const ins: Instruction = { op, rd: 0, rs1: 0, rs2: 0, imm: 0, text, line };
    const value = (t: string) => {
      const half = t.match(/^%(hi|lo)\((\w+)\)$/);
      if (!half) return toNumber(t);
      const low = signExtend(labels[half[2]], 12);
      return half[1] === "lo" ? low : (labels[half[2]] - low) >>> 12;
    };
    parts.forEach((part, k) => {
      if (part === "rd" || part === "rs1" || part === "rs2") ins[part] = toRegister(args[k]);
      else if (part === "offset(rs1)") {
        const [, offset, base] = args[k].match(/^(.*)\((\w+)\)$/)!;
        ins.imm = toNumber(offset || "0");
        ins.rs1 = toRegister(base);
      } else if (part === "label") {
        if (!(args[k] in labels)) throw new Error(`없는 레이블: ${text}`);
        ins.imm = labels[args[k]] - i * 4;
      } else ins.imm = value(args[k]);
    });
    return ins;
  });
  return { code, labels, data, lines };
}

// ─── 실행 ──────────────────────────────────────────────────────────────────

export interface CpuState {
  pc: number;
  x: readonly number[];
  /** 주소마다 한 바이트. 없는 주소의 값은 0이다. */
  memory: Readonly<Record<number, number>>;
  count: number;
  done: boolean;
  /** 방금 실행한 명령어와 그 주소, 접근한 메모리, 분기 여부 */
  last: { ins: Instruction; address: number; access?: { address: number; size: number; write: boolean }; taken?: boolean } | null;
  /** 방금 일어난 일을 적은 문장 */
  note: string;
}

export const loadWord = (memory: Readonly<Record<number, number>>, address: number) =>
  [0, 1, 2, 3].reduce((sum, i) => sum | ((memory[address + i] ?? 0) << (8 * i)), 0);

/** 시작 상태. 레지스터는 이름으로, 메모리는 워드의 배열로 준다. */
export function startCpu(program: Program, registers: Record<string, number> = {}, words: Record<number, number[]> = {}): CpuState {
  const x = Array<number>(32).fill(0);
  x[1] = program.code.length * 4;
  x[2] = STACK_TOP;
  for (const [name, value] of Object.entries(registers)) x[toRegister(name)] = value | 0;
  const memory: Record<number, number> = {};
  program.data.forEach((byte, i) => (memory[DATA_START + i] = byte));
  for (const [address, values] of Object.entries(words)) values.forEach((v, i) => [0, 1, 2, 3].forEach((k) => (memory[Number(address) + 4 * i + k] = (v >> (8 * k)) & 255)));
  return { pc: 0, x, memory, count: 0, done: program.code.length === 0, last: null, note: "PC가 0x0000이므로 첫 명령어부터 실행한다." };
}

/** 연산의 결과와, 문장에 적을 기호. 비교 연산은 기호가 "<"다. */
function alu(op: string, a: number, b: number): [value: number, symbol: string] {
  const wide = BigInt(a) * BigInt(b);
  const quotient = b === 0 ? -1 : Math.trunc(a / b);
  switch (op) {
    case "add": return [(a + b) | 0, "+"];
    case "sub": return [(a - b) | 0, "-"];
    case "and": return [a & b, "&"];
    case "or": return [a | b, "|"];
    case "xor": return [a ^ b, "^"];
    case "sll": return [a << (b & 31), "<<"];
    case "srl": return [(a >>> (b & 31)) | 0, ">>>"];
    case "sra": return [a >> (b & 31), ">>"];
    case "slt": return [a < b ? 1 : 0, "<"];
    case "sltu": return [a >>> 0 < b >>> 0 ? 1 : 0, "<"];
    case "mul": return [Math.imul(a, b), "*"];
    case "mulh": return [Number(BigInt.asIntN(32, wide >> BigInt(32))), "*"];
    case "mulhsu": return [Number(BigInt.asIntN(32, (BigInt(a) * BigInt(b >>> 0)) >> BigInt(32))), "*"];
    case "mulhu": return [Number(BigInt.asIntN(32, (BigInt(a >>> 0) * BigInt(b >>> 0)) >> BigInt(32))), "*"];
    case "div": return [quotient | 0, "/"];
    case "divu": return [b === 0 ? -1 : Math.floor((a >>> 0) / (b >>> 0)) | 0, "/"];
    case "rem": return [b === 0 ? a : (a - Math.imul(quotient, b)) | 0, "%"];
    default: return [b === 0 ? a : ((a >>> 0) % (b >>> 0)) | 0, "%"];
  }
}

const BRANCHES: Record<string, [test: (a: number, b: number) => boolean, symbol: string]> = {
  beq: [(a, b) => a === b, "="],
  bne: [(a, b) => a !== b, "≠"],
  blt: [(a, b) => a < b, "<"],
  bge: [(a, b) => a >= b, "≥"],
  bltu: [(a, b) => a >>> 0 < b >>> 0, "<"],
  bgeu: [(a, b) => a >>> 0 >= b >>> 0, "≥"],
};

const SIZES: Record<string, number> = { w: 4, h: 2, b: 1 };
const paren = (n: number) => (n < 0 ? `(${n})` : String(n));

/** 명령어 하나를 실행한다. */
export function stepCpu(program: Program, s: CpuState): CpuState {
  if (s.done) return s;
  const ins = program.code[s.pc / 4];
  const { op, rd, rs1, rs2, imm } = ins;
  const [a, b] = [s.x[rs1], s.x[rs2]];
  const name = REGISTER_NAMES;
  let next = s.pc + 4;
  let result: number | null = null;
  let memory = s.memory;
  let note = "";
  const last: NonNullable<CpuState["last"]> = { ins, address: s.pc };
  const { format, opcode } = SPECS[op];
  if (format === "R" || opcode === 0b0010011) {
    const base = format === "R" ? op : op === "sltiu" ? "sltu" : op.slice(0, -1);
    const right = format === "R" ? b : imm;
    const [value, symbol] = alu(base, a, right);
    result = value;
    if (symbol === "<") note = `${a} < ${josa(paren(right), "이/가")} ${value ? "참" : "거짓"}이므로 ${josa(String(value), "을/를")} ${name[rd]}에 저장한다.`;
    else if (op === "addi" && rs1 === 0) note = `${josa(String(value), "을/를")} ${name[rd]}에 저장한다.`;
    else if (op === "addi" && imm === 0) note = `${name[rs1]}의 값 ${josa(String(value), "을/를")} ${name[rd]}에 저장한다.`;
    else note = `${a} ${symbol} ${paren(right)} = ${josa(String(value), "을/를")} ${name[rd]}에 저장한다.`;
  } else if (format === "U") {
    result = (op === "lui" ? imm << 12 : s.pc + (imm << 12)) | 0;
    note = `${josa(hex(result, 8), "을/를")} ${name[rd]}에 저장한다.`;
  } else if (format === "B") {
    const [test, symbol] = BRANCHES[op];
    const unsigned = op.endsWith("u");
    last.taken = test(a, b);
    if (last.taken) next = s.pc + imm;
    note = `${unsigned ? a >>> 0 : a} ${symbol} ${josa(String(unsigned ? b >>> 0 : b), "이/가")} ${last.taken ? `참이므로 PC를 ${josa(hex(next), "(으)로")} 바꾼다.` : "거짓이므로 다음 명령어를 실행한다."}`;
  } else if (op === "jal" || op === "jalr") {
    result = next;
    next = op === "jal" ? s.pc + imm : (a + imm) & ~1;
    note = `${rd ? `다음 명령어의 주소 ${josa(hex(s.pc + 4), "을/를")} ${name[rd]}에 저장하고 ` : ""}PC를 ${op === "jalr" ? `${name[rs1]}에 저장된 ` : ""}${josa(hex(next), "(으)로")} 바꾼다.`;
  } else {
    const size = SIZES[op[1]];
    const address = a + imm;
    const write = format === "S";
    last.access = { address, size, write };
    if (write) {
      memory = { ...s.memory, ...Object.fromEntries(Array.from({ length: size }, (_, i) => [address + i, (b >> (8 * i)) & 255])) };
      note = `${name[rs2]}의 ${size < 4 ? `하위 ${size}바이트` : `값 ${b}`}${size < 4 ? "를" : josa(String(b), "을/를").slice(String(b).length)} ${hex(address)}번지${size > 1 ? `부터 ${size}바이트` : ""}에 저장한다.`;
    } else {
      const bits = loadWord(s.memory, address) & (size === 4 ? -1 : (1 << (8 * size)) - 1);
      result = op.endsWith("u") ? bits : signExtend(bits, 8 * size);
      note = `${hex(address)}번지${size > 1 ? `부터 ${size}바이트` : "의 1바이트"}를 읽어 ${josa(String(result), "을/를")} ${name[rd]}에 저장한다.`;
    }
  }
  const x = result === null || rd === 0 ? s.x : s.x.map((v, i) => (i === rd ? result! : v));
  if (result !== null && rd === 0 && format !== "J" && op !== "jalr") note = "zero에는 저장할 수 없으므로 바뀌는 값이 없다.";
  const done = next === program.code.length * 4;
  if (!done && !program.code[next / 4]) throw new Error(`명령어가 없는 주소로 이동: ${hex(next)}`);
  return { pc: next, x, memory, count: s.count + 1, done, last, note };
}

/** 끝날 때까지 실행한다. */
export function runCpu(program: Program, start: CpuState, limit = 100_000): CpuState {
  let s = start;
  while (!s.done) {
    if (s.count >= limit) throw new Error("끝나지 않는 프로그램");
    s = stepCpu(program, s);
  }
  return s;
}

/** 명령어가 읽는 레지스터와 쓰는 레지스터. zero는 의존 관계를 만들지 않으므로 뺀다. */
export function registerUse({ op, rd, rs1, rs2 }: Instruction): { reads: number[]; writes: number | null } {
  const { format } = SPECS[op];
  const reads = format === "U" || format === "J" ? [] : format === "I" ? [rs1] : [rs1, rs2];
  return { reads: reads.filter(Boolean), writes: format === "S" || format === "B" || rd === 0 ? null : rd };
}

// ─── 32비트 기계어 ────────────────────────────────────────────────────────────

export interface Field {
  name: string;
  /** 비트 번호의 범위(높은 쪽, 낮은 쪽) */
  high: number;
  low: number;
  bits: string;
}

/** 즉시값에서 high번부터 low번까지의 비트 */
const slice = (value: number, high: number, low: number) => ((value >>> low) & (2 ** (high - low + 1) - 1)).toString(2).padStart(high - low + 1, "0");

/** 명령어의 32비트를 필드로 나눈다. 앞에 있는 필드가 상위 비트다. */
export function encodeFields({ op, rd, rs1, rs2, imm }: Pick<Instruction, "op" | "rd" | "rs1" | "rs2" | "imm">): Field[] {
  const { format, opcode, funct3 = 0, funct7 } = SPECS[op];
  const reg = (name: string, value: number): [string, string] => [name, slice(value, 4, 0)];
  const im = (high: number, low = high): [string, string] => [high === low ? `imm[${high}]` : `imm[${high}:${low}]`, slice(imm, high, low)];
  const f3: [string, string] = ["funct3", slice(funct3, 2, 0)];
  const upper: [string, string][] =
    format === "R" ? [["funct7", slice(funct7!, 6, 0)], reg("rs2", rs2), reg("rs1", rs1), f3, reg("rd", rd)]
    : format === "I" ? [...(funct7 === undefined ? [im(11, 0)] : [["funct7", slice(funct7, 6, 0)] as [string, string], ["shamt", slice(imm, 4, 0)] as [string, string]]), reg("rs1", rs1), f3, reg("rd", rd)]
    : format === "S" ? [im(11, 5), reg("rs2", rs2), reg("rs1", rs1), f3, im(4, 0)]
    : format === "B" ? [im(12), im(10, 5), reg("rs2", rs2), reg("rs1", rs1), f3, im(4, 1), im(11)]
    : format === "U" ? [["imm[31:12]", slice(imm, 19, 0)], reg("rd", rd)]
    : [im(20), im(10, 1), im(11), im(19, 12), reg("rd", rd)];
  let high = 31;
  return [...upper, ["opcode", slice(opcode, 6, 0)] as [string, string]].map(([name, bits]) => {
    const field = { name, high, low: high - bits.length + 1, bits };
    high -= bits.length;
    return field;
  });
}

export const encode = (ins: Pick<Instruction, "op" | "rd" | "rs1" | "rs2" | "imm">) => parseInt(encodeFields(ins).map((f) => f.bits).join(""), 2) >>> 0;
