// 컴퓨터 구조론 분야의 그림과 실험이 쓰는 계산을 확인한다. RISC-V 실행기는 riscv.test.ts에서 확인한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ALU_OPS, addSmallFloats, aluOutputs, boothSteps, divideSteps, floatBits, floatFields, multiplySteps, smallValue, type SmallFloat } from "../../src/components/diagrams/architectureArithmetic";
import { ACCESS_ORDERS, averageAccessTime, missKinds, simulateCache, splitAddress, type CacheShape } from "../../src/components/diagrams/architectureCache";
import { accessBlock, busTransfer, ioShares, raidCapacity, raidLayout, raidSurvives, startCoherence, totalClocks, vectorGroups, type CoherenceState, type RaidLevel } from "../../src/components/diagrams/architectureIo";
import { PREDICTORS, clockDatapath, controlSignals, dependences, issueSchedule, latencyOf, pipelineChart, pipelineTime, predictBranches, unitsOf, type MachineState } from "../../src/components/diagrams/architecturePipeline";
import { TINY_PROGRAMS, amdahl, amdahlLimit, cpuTime, powerModel, tinyDecode, tinyEncode, tinyRun } from "../../src/components/diagrams/architectureSimulations";
import { assemble, encode, registerUse, startCpu, stepCpu, type Instruction } from "../../src/components/diagrams/riscv";

const range = (count: number, start = 0) => Array.from({ length: count }, (_, i) => start + i);
const near = (value: number, want: number, message?: string) => assert.ok(Math.abs(value - want) <= Math.abs(want) * 1e-9 + 1e-12, message ?? `${value} ≠ ${want}`);
/** 항상 같은 순서로 나오는 난수. 0 이상 count 미만의 정수를 만든다. */
function randomInts(seed: number) {
  let state = seed;
  return (count: number) => Math.floor(((state = (state * 1103515245 + 12345) % 2147483648) / 2147483648) * count);
}

test("the example computer runs both programs and halts", () => {
  const sum = tinyRun(TINY_PROGRAMS["5 + 3 계산"]);
  assert.deepEqual([sum.halted, sum.count, sum.memory[15], sum.pc], [true, 4, 8, 4]);
  const loop = tinyRun(TINY_PROGRAMS["3 + 2 + 1 반복"]);
  assert.deepEqual([loop.halted, loop.count, loop.memory[14], loop.a, loop.pc], [true, 24, 6, 0, 9]);
  for (const word of range(112)) {
    const { op, operand } = tinyDecode(word);
    assert.equal(tinyEncode(op!, operand), word);
  }
  assert.equal(tinyDecode(0b0111_0000).op, null);
});

test("performance equations give the values quoted in the lessons", () => {
  near(cpuTime({ instructions: 10, cpi: 2, ghz: 4 }), 5);
  near(amdahl(0.8, 4), 2.5);
  near(amdahl(0, 100), 1);
  near(amdahlLimit(0.8), 5);
  assert.equal(amdahlLimit(1), Infinity);
  // factor를 키우면 한계에 가까워지지만 넘지 않는다.
  for (const f of [0.1, 0.5, 0.95]) assert.ok(amdahl(f, 1e6) < amdahlLimit(f) && amdahl(f, 1e6) > 0.99 * amdahlLimit(f));
  // 전압과 주파수를 85%로 낮춘 코어 두 개
  const two = powerModel(0.85, 0.85, 2);
  near(two.power, 2 * 0.85 ** 3);
  near(two.throughput, 1.7);
  near(two.energy, 0.85 ** 2);
});

test("the ALU computes every operation and flag for all 4-bit inputs", () => {
  const signed4 = (v: number) => (v > 7 ? v - 16 : v);
  for (const a of range(16)) {
    for (const b of range(16)) {
      const [x, y] = [signed4(a), signed4(b)];
      const want = { and: a & b, or: a | b, add: (a + b) % 16, sub: (a - b + 16) % 16, slt: x < y ? 1 : 0 };
      for (const op of ALU_OPS) {
        const out = aluOutputs(a, b, op);
        assert.deepEqual([out.result, out.z], [want[op], want[op] === 0 ? 1 : 0], `${a} ${op} ${b}`);
      }
      const [sum, difference] = [aluOutputs(a, b, "add"), aluOutputs(a, b, "sub")];
      assert.deepEqual([sum.n, sum.c, sum.v], [want.add >> 3, a + b > 15 ? 1 : 0, x + y > 7 || x + y < -8 ? 1 : 0], `${a} + ${b}`);
      assert.deepEqual([difference.n, difference.c, difference.v], [want.sub >> 3, a >= b ? 1 : 0, x - y > 7 || x - y < -8 ? 1 : 0], `${a} - ${b}`);
    }
  }
});

test("shift-and-add multiplication, restoring division and Booth's algorithm are exact for 4-bit inputs", () => {
  for (const a of range(16)) {
    for (const b of range(16)) {
      const { rows, result } = multiplySteps(a, b);
      assert.equal(rows.length, 9);
      assert.ok(result.startsWith(`${a} × ${b} = ${a * b},`), result);
      assert.equal(parseInt(rows[8].cells.slice(1).join(""), 2), a * b);
      if (!b) continue;
      const divided = divideSteps(a, b);
      assert.equal(divided.result, `${a} ÷ ${b} = ${Math.floor(a / b)}, 나머지 ${a % b}`);
      assert.deepEqual(divided.rows.at(-1)!.cells.map((c) => parseInt(c, 2)), [a % b, Math.floor(a / b)]);
    }
  }
  for (const a of range(15, -7)) {
    for (const b of range(16, -8)) {
      const { result, operations } = boothSteps(a, b);
      assert.ok(result.endsWith(` = ${a * b}`), result);
      // 연산의 수는 승수에서 이웃한 두 비트가 다른 곳의 수와 같다.
      const digits = `${(b & 15).toString(2).padStart(4, "0")}0`;
      assert.equal(operations, range(4).filter((i) => digits[i] !== digits[i + 1]).length, `${b}`);
    }
  }
});

test("floating-point fields follow IEEE 754 and small additions round to the nearest even value", () => {
  for (const x of [1, -1, 0.1, 0.15625, 3.75, -118.625, 16777216, 1e-40, 3.4e38, 2 ** -149]) {
    const f = floatFields(floatBits(x));
    assert.equal(f.value, Math.fround(x));
    assert.equal((f.sign ? -1 : 1) * f.significand! * 2 ** f.power!, Math.fround(x), String(x));
    assert.equal(f.kind, Math.abs(x) < 2 ** -126 ? "비정규수" : "정규수");
  }
  assert.deepEqual([0, 0x80000000, 0x7f800000, 0x7fc00000].map((bits) => floatFields(bits).kind), ["0", "0", "무한대", "NaN"]);
  assert.deepEqual([floatFields(floatBits(16777216)).gap, floatFields(floatBits(1)).gap], [2, 2 ** -23]);

  // 유효숫자 4비트로 나타낼 수 있는 가장 가까운 수. 두 수와의 거리가 같으면 마지막 비트가 0인 쪽이다.
  const nearest = (x: number) => {
    if (!x) return 0;
    const unit = 2 ** (Math.floor(Math.log2(Math.abs(x))) - 3);
    const [low, rest] = [Math.floor(Math.abs(x) / unit), (Math.abs(x) / unit) % 1];
    return Math.sign(x) * unit * (rest > 0.5 || (rest === 0.5 && low % 2) ? low + 1 : low);
  };
  for (const [sigA, sigB] of range(64).map((i) => [8 + (i >> 3), 8 + (i & 7)])) {
    for (const shift of range(6)) {
      for (const [signA, signB] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const [a, b]: SmallFloat[] = [{ sign: signA, sig: sigA, exp: 2 }, { sign: signB, sig: sigB, exp: 2 - shift }];
        if (Math.abs(smallValue(a)) < Math.abs(smallValue(b))) continue;
        const { result, exact } = addSmallFloats(a, b);
        assert.equal(exact, smallValue(a) + smallValue(b));
        assert.equal(result, nearest(exact), `${smallValue(a)} + ${smallValue(b)}`);
      }
    }
  }
});

const registers = ["zero", "t0", "t1", "t2", "a0", "a1", "a2"];
/** 데이터패스가 실행하는 명령어를 무작위로 만든 프로그램. a0은 메모리의 주소로만 사용한다. */
function randomProgram(length: number, pick: (count: number) => number, ops = ["add", "sub", "and", "or", "slt", "addi", "lw", "sw", "beq"]) {
  const any = () => registers[pick(registers.length)];
  const target = () => registers.filter((r) => r !== "a0")[pick(6)];
  const line = () => {
    const op = ops[pick(ops.length)];
    if (op === "addi") return `addi ${target()}, ${any()}, ${pick(41) - 20}`;
    if (op === "lw" || op === "sw") return `${op} ${op === "lw" ? target() : any()}, ${4 * pick(4)}(a0)`;
    if (op === "beq") return `beq ${any()}, ${any()}, end`;
    return `${op} ${target()}, ${any()}, ${any()}`;
  };
  return assemble(`${range(length).map(line).join("\n")}\nend: nop`);
}

test("the single-cycle datapath changes the same state as the instruction-level simulator", () => {
  const pick = randomInts(11);
  let taken = 0;
  for (let i = 0; i < 200; i++) {
    const program = randomProgram(12, pick);
    let cpu = startCpu(program, { a0: 0x1000, a1: pick(9) - 4, a2: pick(9) - 4, t0: pick(5) }, { 0x1000: [3, -9, 4, 7] });
    let state: MachineState = { pc: cpu.pc, x: cpu.x, memory: cpu.memory };
    while (!cpu.done) {
      const ins = program.code[cpu.pc / 4];
      const { values, next } = clockDatapath(ins, state, controlSignals(encode(ins)));
      cpu = stepCpu(program, cpu);
      state = next;
      taken += Number(values.taken);
      assert.deepEqual([state.pc, state.x, state.memory], [cpu.pc, cpu.x, cpu.memory], ins.text);
    }
  }
  assert.ok(taken > 50, "the programs include taken branches");
  assert.deepEqual(unitsOf(assemble("lw t0, 0(a0)").code[0]).length, 5);
});

const ADD = "add t0, a0, a1\nsub t1, t0, a2\nand t2, t0, a3\nor t3, t0, a4";
const BEFORE = "lw t1, 0(a0)\nlw t2, 4(a0)\nadd t3, t1, t2\nsw t3, 12(a0)\nlw t4, 8(a0)\nadd t5, t1, t4\nsw t5, 16(a0)";
const AFTER = "lw t1, 0(a0)\nlw t2, 4(a0)\nlw t4, 8(a0)\nadd t3, t1, t2\nsw t3, 12(a0)\nadd t5, t1, t4\nsw t5, 16(a0)";
const isLoad = (ins: Instruction) => ins.op === "lw";

test("the pipeline chart waits only for values that are not ready", () => {
  const clocks = (source: string) => [false, true].map((forwarding) => pipelineChart(assemble(source).code, forwarding).clocks);
  assert.deepEqual([clocks(ADD), clocks(BEFORE), clocks(AFTER)], [[10, 8], [19, 13], [16, 11]]);

  const pick = randomInts(23);
  for (let i = 0; i < 200; i++) {
    const { code } = randomProgram(10, pick, ["add", "sub", "addi", "lw", "sw"]);
    const [slow, fast] = [pipelineChart(code, false), pipelineChart(code, true)];
    assert.ok(fast.clocks <= slow.clocks);
    for (const [chart, forwarding] of [[slow, false], [fast, true]] as const) {
      assert.equal(chart.clocks, code.length + 4 + chart.stalls);
      chart.rows.forEach((row, k) => {
        // ID를 마칠 수 있는 가장 이른 클록을 하나씩 확인한다. 전달이 없으면 앞 명령어의 WB와 같은 클록부터,
        // 전달이 있으면 다음 클록의 EX에서 값을 받을 수 있을 때부터 마칠 수 있다.
        const writers = registerUse(row.ins).reads.map((r) => chart.rows.slice(0, k).findLast((w) => registerUse(w.ins).writes === r)).filter((w) => w !== undefined);
        let clock = row.ID;
        while (writers.some((w) => (forwarding ? w.EX + (isLoad(w.ins) ? 1 : 0) > clock : w.EX + 2 > clock))) clock++;
        assert.equal(row.EX, clock + 1, `${row.ins.text} in\n${code.map((c) => c.text).join("\n")}`);
      });
    }
    // 전달을 사용하면 바로 앞의 적재가 만든 값을 읽을 때만 1클록 정지한다.
    fast.rows.forEach(({ ins, stalls }, k) => {
      const before = code[k - 1];
      assert.equal(stalls, before && isLoad(before) && registerUse(ins).reads.includes(registerUse(before).writes ?? -1) ? 1 : 0);
    });
  }

  const five = [200, 100, 200, 200, 100];
  assert.deepEqual([pipelineTime(3, [800], 0).total, pipelineTime(3, five, 0).total, pipelineTime(3, five, 20).clock], [2400, 1400, 220]);
});

test("branch predictors reach the accuracy quoted in the lesson", () => {
  const outcomes = (pattern: string, times = 1) => [...pattern.repeat(times)].map((c) => c === "T");
  const hits = (pattern: string, times?: number) => PREDICTORS.map((kind) => predictBranches(outcomes(pattern, times), kind).filter((s) => s.predicted === s.actual).length);
  assert.deepEqual(hits("TTTTN", 4), [16, 12, 14]);
  assert.deepEqual(hits("TN", 10), [10, 0, 10]);
  assert.deepEqual(hits("NNNTNNNNTN", 2), [4, 12, 16]);
  assert.deepEqual(hits("TNNTTNTTNTNNTTTNTNNT"), [11, 7, 7]);
  // 1비트 예측기는 항상 바로 앞의 결과를 예측한다.
  predictBranches(outcomes("TNNTTNTT"), "1비트").forEach((s, i, all) => assert.equal(s.predicted, i > 0 && all[i - 1].actual));
});

test("instruction scheduling respects every dependence and the issue width", () => {
  const { code } = assemble("lw t0, 0(a0)\nadd t1, t0, a1\nsub t2, a2, a3\nmul t3, t2, a4\nadd t4, t1, t3\nlw t0, 4(a0)\nadd t5, t0, a1");
  const clocks = (outOfOrder: boolean, renaming: boolean) => [1, 2, 4].map((width) => issueSchedule(code, { width, outOfOrder, renaming }).clocks);
  assert.deepEqual([clocks(false, false), clocks(true, false), clocks(true, true)], [[13, 11, 11], [8, 8, 8], [8, 5, 5]]);

  const pick = randomInts(31);
  for (let i = 0; i < 200; i++) {
    const program = randomProgram(9, pick, ["add", "sub", "addi", "lw"]).code;
    const all = dependences(program);
    // 모든 읽기는 그 레지스터에 마지막으로 쓴 명령어에 의존한다.
    program.forEach((ins, to) => {
      const sources = new Set(registerUse(ins).reads.map((r) => program.slice(0, to).findLastIndex((c) => registerUse(c).writes === r)).filter((from) => from >= 0));
      assert.deepEqual(new Set(all.filter((d) => d.to === to && d.kind === "RAW").map((d) => d.from)), sources);
    });
    for (const [width, outOfOrder, renaming] of [[1, false, false], [2, false, false], [2, true, false], [4, true, true]] as const) {
      const { start } = issueSchedule(program, { width, outOfOrder, renaming });
      for (const d of all) if (d.kind === "RAW" || !renaming) assert.ok(start[d.to] >= start[d.from] + (d.kind === "WAR" ? 1 : latencyOf(program[d.from])), JSON.stringify(d));
      for (const clock of start) assert.ok(start.filter((c) => c === clock).length <= width);
      if (!outOfOrder) assert.deepEqual(start, [...start].sort((a, b) => a - b));
    }
  }
});

test("cache simulations give the miss counts quoted in the lessons", () => {
  const misses = (shape: CacheShape, addresses: readonly number[], policy?: "LRU" | "FIFO") => simulateCache(shape, addresses, policy).filter((s) => !s.hit).length;
  const locality = Object.values(ACCESS_ORDERS).map((order) => [4, 16, 32, 64].map((block) => misses({ sets: 1, ways: 128 / block, block }, order.map((i) => 4 * i))));
  assert.deepEqual(locality, [[64, 16, 8, 4], [64, 16, 64, 32], [8, 2, 1, 1], [64, 39, 35, 30]]);

  assert.deepEqual(splitAddress(0x1234, { sets: 8, ways: 1, block: 16 }), { block: 291, set: 3, tag: 36, offset: 4 });
  const direct: CacheShape = { sets: 8, ways: 1, block: 16 };
  const pair = (gap: number) => range(12).map((i) => 0x1000 + 4 * (i >> 1) + (i & 1) * gap);
  assert.deepEqual([misses(direct, range(12).map((i) => 0x1000 + 4 * i)), misses(direct, pair(128)), misses(direct, pair(144))], [3, 12, 4]);

  const shapes = [1, 2, 4, 8].map((ways): CacheShape => ({ sets: 8 / ways, ways, block: 1 }));
  const orders = { alternate: [0, 8, 1, 9, 2, 10, 3, 11, 0, 8, 1, 9, 2, 10, 3, 11], nine: range(27).map((i) => i % 9), often: [0, 8, 0, 16, 0, 24, 0, 8, 0, 16, 0, 24] };
  const table = (order: number[], policy?: "LRU" | "FIFO") => shapes.map((shape) => misses(shape, order, policy));
  assert.deepEqual([table(orders.alternate), table(orders.nine), table(orders.often), table(orders.often, "FIFO")], [[16, 8, 8, 8], [13, 15, 19, 27], [12, 7, 4, 4], [12, 9, 4, 4]]);
  const kinds = (shape: CacheShape, order: number[]) => ["강제", "용량", "충돌"].map((kind) => missKinds(shape, order).filter((k) => k === kind).length);
  assert.deepEqual([kinds(shapes[0], orders.alternate), ...shapes.map((shape) => kinds(shape, orders.nine))], [[8, 0, 8], [9, 4, 0], [9, 6, 0], [9, 10, 0], [9, 18, 0]]);

  near(averageAccessTime([{ time: 1, miss: 0.05 }], 100), 6);
  near(averageAccessTime([{ time: 1, miss: 0.05 }, { time: 10, miss: 0.2 }], 100), 2.5);

  // 직접 만든 LRU 목록과 비교하고, 완전 연관 LRU 캐시는 커질수록 실패가 늘지 않는 것을 확인한다.
  const pick = randomInts(47);
  for (let i = 0; i < 60; i++) {
    const addresses = range(60).map(() => 4 * pick(80));
    for (const shape of [{ sets: 4, ways: 2, block: 8 }, { sets: 1, ways: 4, block: 16 }, { sets: 8, ways: 1, block: 8 }]) {
      const sets = range(shape.sets).map((): number[] => []);
      const want = addresses.map((address) => {
        const block = Math.floor(address / shape.block);
        const list = sets[block % shape.sets];
        const at = list.indexOf(block);
        if (at >= 0) list.splice(at, 1);
        else if (list.length === shape.ways) list.shift();
        list.push(block);
        return at >= 0;
      });
      assert.deepEqual(simulateCache(shape, addresses).map((s) => s.hit), want);
    }
    const bySize = [1, 2, 4, 8].map((ways) => misses({ sets: 1, ways, block: 16 }, addresses));
    assert.deepEqual(bySize, [...bySize].sort((a, b) => b - a));
  }
});

test("bus, DMA and SIMD figures use the numbers quoted in the lessons", () => {
  const clocks = (words: number, latency: number) => [false, true].map((burst) => totalClocks(busTransfer(words, latency, burst)));
  assert.deepEqual([clocks(4, 8), clocks(16, 8), clocks(16, 20)], [[40, 13], [160, 25], [352, 37]]);

  const percent = (shares: Record<string, number>) => Object.values(shares).map((v) => 100 * v);
  const disk = { rate: 64e6, chunk: 16, block: 8000 };
  for (const [input, want] of [[{ ...disk, active: 1 }, [160, 200, 1.2]], [{ ...disk, active: 0.05 }, [160, 10, 0.06]], [{ rate: 100, chunk: 1, active: 0.1, block: 8000 }, [0.004, 0.0005, 0.0000001875]]] as const) {
    percent(ioShares(input)).forEach((v, i) => near(v, want[i]));
  }
  assert.deepEqual(vectorGroups(10, 4), [[0, 4], [4, 8], [8, 10]]);
});

test("the MESI protocol keeps a single writer and always reads the latest value", () => {
  let state = startCoherence(2);
  const steps = ([[0, "읽기"], [1, "읽기"], [0, "쓰기"], [1, "읽기"], [1, "쓰기"]] as const).map(([core, op], i) => {
    const { state: after, event } = accessBlock(state, core, op, i);
    state = after;
    return `${after.caches.map((c) => c.state).join("")} ${event.wroteBack ?? "-"}`;
  });
  assert.deepEqual(steps, ["EI -", "SS -", "MI -", "SS 0", "IM -"]);

  const pick = randomInts(59);
  for (let run = 0; run < 40; run++) {
    let now: CoherenceState = startCoherence(4);
    let latest = 0;
    for (let i = 1; i <= 60; i++) {
      const core = pick(4);
      const op = pick(2) ? "쓰기" : "읽기";
      if (op === "쓰기") latest = i;
      now = accessBlock(now, core, op, i).state;
      const valid = now.caches.filter((c) => c.state !== "I");
      assert.ok(valid.every((c) => c.value === latest), "every valid copy holds the latest value");
      assert.notEqual(now.caches[core].state, "I");
      if (valid.some((c) => c.state === "M" || c.state === "E")) assert.equal(valid.length, 1, "M and E are exclusive");
      if (!valid.some((c) => c.state === "M")) assert.equal(now.memory, latest);
    }
  }
});

test("RAID layouts survive exactly the failures described in the lesson", () => {
  assert.deepEqual(raidLayout("5", 4, 4), [["D0", "D1", "D2", "P0"], ["D3", "D4", "P1", "D5"], ["D6", "P2", "D7", "D8"], ["P3", "D9", "D10", "D11"]]);
  for (const [level, disks] of [["0", 4], ["1", 4], ["5", 4], ["6", 4], ["6", 5], ["10", 4], ["10", 6]] as [RaidLevel, number][]) {
    const layout = raidLayout(level, disks, disks);
    for (const row of layout) assert.equal(new Set(row.filter((c) => c.startsWith("D"))).size, raidCapacity(level, disks), `RAID ${level}`);
    for (const failed of range(2 ** disks).map((mask) => range(disks).filter((i) => (mask >> i) & 1))) {
      // 줄마다 사라진 데이터가 남은 패리티의 수를 넘지 않으면 모두 다시 구할 수 있다.
      const recoverable = layout.every((row) => {
        const left = row.filter((_, i) => !failed.includes(i));
        const lost = new Set(row.filter((c) => c.startsWith("D") && !left.includes(c)));
        return lost.size <= left.filter((c) => !c.startsWith("D")).length;
      });
      assert.equal(raidSurvives(level, disks, failed), recoverable, `RAID ${level}, ${disks} disks, failed ${failed}`);
    }
  }
});
