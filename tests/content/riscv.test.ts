// 컴퓨터 구조론의 RISC-V 도구를 확인한다. 실습이 쓰는 Python 모듈과 그림이 쓰는 TypeScript 실행기는 같은 결과를 내야 한다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { REGISTER_NAMES, assemble, encode, encodeFields, expand, loadWord, registerUse, runCpu, startCpu, stepCpu } from "../../src/components/diagrams/riscv";
import { RISCV_PY } from "../../src/lib/riscvPy";

interface Case {
  source: string;
  registers?: Record<string, number>;
  words?: Record<number, number[]>;
}

const SUM = `
    li   a0, 0
    li   t0, 1
loop:
    bgt  t0, a1, done
    add  a0, a0, t0
    addi t0, t0, 1
    j    loop
done:
`;
const FACT = `
    call fact
    j    end
fact:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   a0, 8(sp)
    li   t0, 1
    bgt  a0, t0, more
    li   a0, 1
    addi sp, sp, 16
    ret
more:
    addi a0, a0, -1
    call fact
    lw   t1, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16
    mul  a0, a0, t1
    ret
end:
`;
const BYTES = `
    .data
value: .word 0x812345F0, -2
    .text
    la   t0, value
    lb   a0, 0(t0)
    lbu  a1, 0(t0)
    lh   a2, 2(t0)
    lhu  a3, 2(t0)
    lw   a4, 4(t0)
    sb   a1, 5(t0)
    sh   a4, 0(t0)
    lw   a5, 0(t0)
    lw   a6, 4(t0)
`;

/** 음수, 부호 경계, 0이 섞인 값으로 모든 계산 명령어를 확인하는 프로그램 */
function arithmeticCases(): Case[] {
  const values = [0, 1, -1, 7, -7, 31, 33, 0x7fffffff, -0x80000000, 0x12345678];
  const ops = "add sub and or xor sll srl sra slt sltu mul mulh mulhsu mulhu div divu rem remu".split(" ");
  const targets = REGISTER_NAMES.filter((n) => !["zero", "ra", "sp", "gp", "tp", "a0", "a1"].includes(n));
  const source = [...ops.map((op, i) => `${op} ${targets[i]}, a0, a1`), "auipc gp, 3", "slti tp, a0, -5"].join("\n");
  const more = ["addi t0, a0, -2048", "xori t1, a0, -1", "ori t2, a0, 255", "andi t3, a0, 0xF0", "sltiu t4, a0, -1", "slli t5, a0, 7", "srli t6, a0, 7", "srai s1, a0, 7", "not s2, a0", "neg s3, a0", "seqz s4, a0", "snez s5, a0", "li s6, 0x89ABCDEF", "li s7, 0x12345000"].join("\n");
  return values.flatMap((a) => values.flatMap((b) => [source, more].map((code) => ({ source: code, registers: { a0: a, a1: b } }))));
}

function branchCases(): Case[] {
  const values = [0, 5, -5, 0x7fffffff, -0x80000000];
  const ops = "beq bne blt bge bltu bgeu bgt ble".split(" ");
  const source = ops.map((op, i) => `${op} a0, a1, L${i}\nori a2, a2, ${1 << i}\nL${i}:`).join("\n") + "\nbeqz a0, M\naddi a3, a3, 1\nM: bltz a0, N\naddi a3, a3, 2\nN: bgtz a0, O\naddi a3, a3, 4\nO: nop";
  return values.flatMap((a) => values.map((b) => ({ source, registers: { a0: a, a1: b } })));
}

const CASES: Case[] = [
  { source: SUM, registers: { a1: 10 } },
  { source: FACT, registers: { a0: 6 } },
  { source: BYTES },
  { source: "lw t0, 4(a0)\nsw t0, 0(a0)\nsw a1, 4(a0)", registers: { a0: 0x2000, a1: -9 }, words: { 0x2000: [11, -22, 33] } },
  ...arithmeticCases(),
  ...branchCases(),
];

const python = ["python3", "python"].find((cmd) => spawnSync(cmd, ["-c", "import sys; sys.exit(sys.version_info < (3, 9))"]).status === 0);

test("the Python module used in labs and the simulator used in figures agree on every instruction", { skip: !python && "python is not installed" }, () => {
  const program = `${RISCV_PY}
import json, sys
for case in json.load(sys.stdin):
    m = run(case["source"], memory={int(k): v for k, v in case.get("words", {}).items()}, **case.get("registers", {}))
    print(json.dumps([m.x, m.count, m.pc, m.words(DATA, 4), m.words(0x2000, 4), m.words(STACK - 96, 24), len(m.trace), machine_code(case["source"])]))
`;
  const res = spawnSync(python!, ["-c", program], { input: JSON.stringify(CASES), encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  assert.equal(res.status, 0, res.stderr);
  const lines = res.stdout.trim().split("\n");
  assert.equal(lines.length, CASES.length);
  CASES.forEach(({ source, registers, words }, i) => {
    const code = assemble(source);
    const end = runCpu(code, startCpu(code, registers, words));
    const read = (start: number, count: number) => Array.from({ length: count }, (_, k) => loadWord(end.memory, start + 4 * k));
    assert.deepEqual([end.x, end.count, end.pc, read(0x1000, 4), read(0x2000, 4), read(0x8000 - 96, 24), end.count, code.code.map(encode)], JSON.parse(lines[i]), `${JSON.stringify(registers)}\n${source}`);
  });
});

test("devices and interrupt handlers work as described in the lessons", { skip: !python && "python is not installed" }, () => {
  const program = `${RISCV_PY}
import json
class Sensor:
    def __init__(self, values, period):
        self.values, self.period, self.now, self.interrupt = list(values), period, 0, False
    def tick(self):
        self.now += 1
        if self.values and self.now % self.period == 0:
            self.data, self.interrupt = self.values.pop(0), True
    def read(self, offset):
        self.interrupt = False
        return self.data
class Port:
    def __init__(self):
        self.written = []
    def read(self, offset):
        return 0xFFFFFFF0 + offset
    def write(self, offset, value):
        self.written.append((offset, value))
MAIN = """
      li   a0, 0
      li   t0, 1
loop: add  a0, a0, t0
      addi t0, t0, 1
      ble  t0, a1, loop
      j    end
isr:  addi sp, sp, -8
      sw   t0, 0(sp)
      sw   t1, 4(sp)
      li   t0, 0x10000
      lw   t1, 0(t0)
      sw   t1, 0(s1)
      addi s1, s1, 4
      lw   t0, 0(sp)
      lw   t1, 4(sp)
      addi sp, sp, 8
      mret
end:
"""
def error(source, **options):
    try:
        run(source, **options)
    except AsmError as e:
        return str(e)
plain = run(MAIN, a1=100)
m = run(MAIN, device=Sensor([11, 22, 33], 50), handler="isr", a1=100, s1=0x1100)
port = Port()
io = run("li t0, 0x10000\\nsw a0, 4(t0)\\nlw a1, 8(t0)\\nsw a1, 0(a2)", device=port, a0=7, a2=0x1000)
print(json.dumps({
    "sum": [plain["a0"], plain.count, m["a0"], m.count, m.words(0x1100, 3), m.interrupts, m["sp"], m["t1"]],
    "port": [port.written, io["a1"], io.word(0x1000), io.io, io.accesses],
    "errors": [error("mret"), error("nop", handler="isr"), error("li t0, 0x10000\\nlw a0, 0(t0)")],
}))
`;
  const res = spawnSync(python!, ["-c", program], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  assert.equal(res.status, 0, res.stderr);
  const { sum, port, errors } = JSON.parse(res.stdout);
  // 처리기의 명령어 11개를 세 번 실행하고, 주 프로그램이 사용하는 레지스터는 그대로 유지한다.
  assert.deepEqual(sum, [5050, 303, 5050, 336, [11, 22, 33], 3, 0x8000, 0]);
  assert.deepEqual(port, [[[4, 7]], -8, -8, [["쓰기", 0x10004], ["읽기", 0x10008]], [["쓰기", 0x1000]]]);
  assert.deepEqual(errors.map((e: string | null) => /mret|레이블|구역/.exec(e ?? "")?.[0]), ["mret", "레이블", "구역"]);
});

test("RISC-V programs compute the expected values and describe each step", () => {
  const sum = assemble(SUM);
  assert.deepEqual([runCpu(sum, startCpu(sum, { a1: 10 })).x[10], runCpu(sum, startCpu(sum, { a1: 10 })).count], [55, 43]);
  const fact = assemble(FACT);
  const end = runCpu(fact, startCpu(fact, { a0: 5 }));
  assert.deepEqual([end.x[10], end.x[2]], [120, 0x8000]);
  const one = assemble("add a0, a0, a1\nlw t0, 0(a2)\nbeqz zero, end\nnop\nend: nop");
  let s = startCpu(one, { a0: 5, a1: 3, a2: 0x1000 }, { 0x1000: [-7] });
  const notes: string[] = [];
  while (!s.done) notes.push((s = stepCpu(one, s)).note);
  assert.deepEqual(notes, ["5 + 3 = 8을 a0에 저장한다.", "0x1000번지부터 4바이트를 읽어 -7을 t0에 저장한다.", "0 = 0이 참이므로 PC를 0x0010으로 바꾼다.", "zero에는 저장할 수 없으므로 바뀌는 값이 없다."]);
  assert.throws(() => assemble("foo a0"));
  assert.throws(() => assemble("j nowhere"));
});

test("machine code matches the RISC-V specification", () => {
  const word = (text: string) => encode(assemble(text).code[0]).toString(16).padStart(8, "0");
  // 디스어셈블러 Capstone 5.0.7로 읽어 같은 명령어가 나오는 것을 확인한 값
  assert.deepEqual(
    ["add a0, a1, a2", "sub a0, a1, a2", "addi a0, a1, -5", "lw a0, 8(sp)", "sw a0, 8(sp)", "lui a0, 0x12345", "srai a0, a0, 3", "ret", "mul a0, a0, a1"].map(word),
    ["00c58533", "40c58533", "ffb58513", "00812503", "00a12423", "12345537", "40355513", "00008067", "02b50533"]
  );
  const loop = assemble("loop: nop\nbne a0, a1, loop\nj loop\nbeq a0, a1, end\nnop\nend: nop").code;
  assert.deepEqual([loop[1], loop[2], loop[3]].map((i) => encode(i).toString(16).padStart(8, "0")), ["feb51ee3", "ff9ff06f", "00b50463"]);
  for (const text of ["add a0, a1, a2", "addi a0, a1, 1", "slli a0, a1, 1", "sw a0, 0(a1)", "beq a0, a1, x\nx: nop", "lui a0, 1", "j x\nx: nop"]) {
    const fields = encodeFields(assemble(text).code[0]);
    assert.equal(fields.reduce((n, f) => n + f.high - f.low + 1, 0), 32, text);
    assert.deepEqual([fields[0].high, fields[fields.length - 1].low], [31, 0], text);
  }
  assert.deepEqual(expand("li", ["a0", "0x12345FFF"]), ["lui a0, 0x12346", "addi a0, a0, -1"]);
  assert.deepEqual(registerUse(assemble("sw a0, 4(a1)").code[0]), { reads: [11, 10], writes: null });
  assert.deepEqual(registerUse(assemble("lw a0, 4(zero)").code[0]), { reads: [], writes: 10 });
});
