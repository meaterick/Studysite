// 논리회로 분야의 그림과 실험이 쓰는 계산을 확인한다. 정답은 계산과 다른 방법(정수 연산, 식의 계산, 전수 검사)으로 구한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS, CIRCUIT_PAIRS, NAND_PAIRS, sameOutputs, truthTable, type CircuitSpec, type Signals } from "../../src/components/diagrams/logicCircuits";
import { covers, literalCount, mapGroups, mapShape, maxtermText, minimalCover, mintermText, primeImplicants, sumOfProducts } from "../../src/components/diagrams/logicMinimize";
import {
  FLIP_FLOP_INPUTS,
  counterNext,
  counterToggles,
  counterValues,
  dFlipFlopWave,
  dLatchWave,
  flipFlopNext,
  shiftStep,
  srLatch,
  timingCheck,
} from "../../src/components/diagrams/logicSequential";
import { CMOS_GATES, addBits, bitsOf, cmosSwitches, gateOutput, hazardWaves, litSegments, noisyTransmission, readLevel, signedValue, unsignedValue, type Bit } from "../../src/components/diagrams/logicSimulations";
import { DETECTORS, encodeMachine, lutConfig, lutOutput, ramStep, runMachine, type Encoding } from "../../src/components/diagrams/logicStateMachines";

const rows = (count: number) => Array.from({ length: count }, (_, i) => i);
const bits = (text: string) => [...text].map(Number) as Bit[];

/** 화면에 적힌 논리식을 계산한다. '는 부정, ·는 AND, ⊕는 XOR, +는 OR이고 이 순서로 먼저 계산한다. */
function evaluate(expression: string, values: Signals): number {
  const tokens = expression.match(/[A-Za-z]\w*|[()'·+⊕]/g)!;
  let at = 0;
  const factor = (): number => {
    let value: number;
    if (tokens[at] === "(") {
      at++;
      value = level(0);
      at++; // 닫는 괄호
    } else value = values[tokens[at++]];
    while (tokens[at] === "'") {
      value = 1 - value;
      at++;
    }
    return value;
  };
  const level = (depth: number): number => {
    if (depth === 3) return factor();
    let value = level(depth + 1);
    while (tokens[at] === "+⊕·"[depth]) {
      at++;
      const right = level(depth + 1);
      value = [value | right, value ^ right, value & right][depth];
    }
    return value;
  };
  const result = level(0);
  assert.equal(at, tokens.length, expression);
  return result;
}

test("every circuit computes the expression printed next to its output", () => {
  for (const [name, spec] of Object.entries(CIRCUITS) as [string, CircuitSpec][]) {
    for (const row of truthTable(spec)) {
      for (const output of spec.outputs) assert.equal(row[output.from], evaluate(output.expression, row), `${name} ${output.expression}`);
    }
  }
  const outputs = (row: Signals, spec: CircuitSpec) => Object.fromEntries(spec.outputs.map((o) => [o.label, row[o.from]]));
  for (const row of truthTable(CIRCUITS.fullAdder)) {
    const { S, Cout } = outputs(row, CIRCUITS.fullAdder);
    assert.equal(2 * Cout + S, row.A + row.B + row.Cin);
  }
  for (const row of truthTable(CIRCUITS.decoder)) {
    assert.deepEqual(Object.values(outputs(row, CIRCUITS.decoder)), rows(4).map((i) => (i === 2 * row.A1 + row.A0 ? 1 : 0)));
  }
});

test("circuit pairs are equivalent except the one labelled as a wrong conversion", () => {
  for (const [name, [a, b]] of Object.entries(CIRCUIT_PAIRS)) assert.equal(sameOutputs(CIRCUITS[a], CIRCUITS[b]), name !== "틀린 변환", name);
  for (const [name, [a, b]] of Object.entries(NAND_PAIRS)) {
    assert.equal(sameOutputs(CIRCUITS[a], CIRCUITS[b]), true, name);
    assert.ok(CIRCUITS[b].gates.every((gate) => gate.type === "NAND"), `${name}: only NAND gates`);
  }
});

test("CMOS switches, logic levels and seven-segment digits follow the lesson tables", () => {
  for (const gate of CMOS_GATES) {
    const width = gate === "NOT" ? 1 : 2;
    for (const row of rows(2 ** width)) {
      const { up, down, output } = cmosSwitches(gate, bitsOf(row, width));
      assert.notEqual(up, down, `${gate}: exactly one side conducts`);
      assert.equal(output, gateOutput(gate, bitsOf(row, width)), `${gate} ${row}`);
    }
  }

  assert.deepEqual([3.3, 2, 1.9, 0.9, 0.8, 0].map(readLevel), [1, 1, null, null, 0, 0]);
  // 잡음이 잡음 여유 0.4 V보다 작으면 모든 비트를 정확히 읽는다.
  const sent = bits("10110");
  const correct = (amplitude: number) => noisyTransmission(sent, amplitude).reads.filter((r) => r.read === r.sent).length;
  for (const amplitude of [0, 0.1, 0.2, 0.3, 0.4]) assert.equal(correct(amplitude), 5, `${amplitude} V`);
  assert.ok(correct(0.6) < 5);

  assert.deepEqual(rows(10).map((n) => litSegments(n).length), [6, 2, 5, 5, 4, 5, 6, 3, 7, 6]);
  assert.equal(new Set(rows(10).map(litSegments)).size, 10);
});

test("binary addition and subtraction report the carry and the overflow of every pair of 4-bit numbers", () => {
  for (const a of rows(16)) {
    for (const b of rows(16)) {
      const [sum, difference] = [addBits(a, b, 4), addBits(a, b, 4, true)];
      assert.deepEqual([sum.unsigned, sum.carry], [(a + b) % 16, a + b > 15 ? 1 : 0], `${a} + ${b}`);
      assert.deepEqual([difference.unsigned, difference.carry], [(a - b + 16) % 16, a >= b ? 1 : 0], `${a} - ${b}`);
      const [x, y] = [a, b].map((v) => signedValue(bitsOf(v, 4)));
      for (const [result, exact] of [[sum, x + y], [difference, x - y]] as const) {
        assert.equal(result.overflow, exact < -8 || exact > 7 ? 1 : 0, `${x}, ${y}`);
        if (!result.overflow) assert.equal(result.signed, exact);
      }
    }
  }
});

test("minimal covers are correct and use the fewest product terms", () => {
  const terms = (n: number) => rows(2 ** n).flatMap((mask) => rows(2 ** n).filter((value) => (value & ~mask) === 0).map((value) => ({ mask, value })));
  const three = terms(3);
  // 변수 3개의 함수 256개를 모두 확인한다. 항 k개로 만들 수 있는 함수를 k = 0, 1, 2, …의 순서로 구해 가장 적은 항의 수를 얻는다.
  const table = (cells: number[]) => cells.reduce((sum, row) => sum | (1 << row), 0);
  const products = [...new Set(three.map((t) => table(rows(8).filter((row) => covers(t, row)))))];
  const fewest = new Map([[0, 0]]);
  for (let count = 1; fewest.size < 256; count++) {
    for (const f of [...fewest.keys()]) for (const p of products) if (!fewest.has(f | p)) fewest.set(f | p, count);
  }
  for (const f of rows(256)) {
    const ones = rows(8).filter((row) => (f >> row) & 1);
    const cover = minimalCover(3, ones);
    assert.deepEqual(rows(8).filter((row) => cover.some((t) => covers(t, row))), ones);
    assert.equal(cover.length, fewest.get(f), `function ${f}`);
  }

  // 무관항이 있는 4변수 함수: 1인 칸을 모두 포함하고 0인 칸은 포함하지 않는다.
  let seed = 5;
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 150; i++) {
    const kind = rows(16).map(() => Math.floor(random() * 3));
    const [ones, free] = [1, 2].map((k) => rows(16).filter((row) => kind[row] === k));
    const cover = minimalCover(4, ones, free);
    const primes = primeImplicants(4, [...ones, ...free]);
    for (const row of rows(16)) if (kind[row] < 2) assert.equal(cover.some((t) => covers(t, row)), kind[row] === 1);
    for (const t of cover) {
      assert.ok(primes.some((p) => p.mask === t.mask && p.value === t.value), "every term is a prime implicant");
      // 카르노 맵에 그린 직사각형이 차지하는 칸은 항이 포함하는 칸과 같다.
      const { rows: r, cols } = mapShape(4);
      const cells = mapGroups(t, 4).flatMap(({ row, col }) => rows(row.size).flatMap((y) => rows(col.size).map((x) => (r[row.start + y] << 2) | cols[col.start + x])));
      assert.deepEqual(cells.sort((x, y) => x - y), rows(16).filter((row) => covers(t, row)));
    }
  }

  // 네 모서리의 칸은 가장자리를 넘어 이어지므로, 조각마다 이어지는 방향을 표시한다.
  assert.deepEqual(
    mapGroups({ mask: 0b0101, value: 0 }, 4).map(({ row, col }) => [row.start, row.before, row.after, col.start, col.before, col.after]),
    [[0, true, false, 0, true, false], [0, true, false, 3, false, true], [3, false, true, 0, true, false], [3, false, true, 3, false, true]]
  );

  const text = (n: string, ones: number[], free: number[] = []) => sumOfProducts(minimalCover(n.length, ones, free), [...n]);
  assert.equal(text("ABC", [3, 5, 6, 7]), "B·C + A·C + A·B");
  assert.equal(text("ABCD", [5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15]), "B·D + B·C + A");
  assert.deepEqual([mintermText(5, [..."ABC"]), maxtermText(5, [..."ABC"])], ["A·B'·C", "A' + B + C'"]);
  assert.deepEqual([literalCount({ mask: 0b1011, value: 0 }), text("AB", [0, 1, 2, 3]), text("AB", [])], [3, "1", "0"]);
});

test("a static hazard appears only on the falling edge and disappears with the consensus term", () => {
  for (const notDelay of [0, 1, 2, 3]) {
    const zeros = (consensus: boolean, rising: boolean) => hazardWaves({ notDelay, consensus, rising }).Y.filter((v) => v === 0).length;
    assert.deepEqual([zeros(false, false), zeros(false, true), zeros(true, false), zeros(true, true)], [notDelay, 0, 0, 0], `NOT delay ${notDelay}`);
  }
});

test("latches follow the enable signal while flip-flops store only at the rising edge", () => {
  const [set, reset] = [{ q: 1, nq: 0 }, { q: 0, nq: 1 }] as const;
  for (const before of [set, reset]) {
    assert.deepEqual([srLatch(before, 1, 0), srLatch(before, 0, 1), srLatch(before, 0, 0), srLatch(before, 1, 1)], [set, reset, before, { q: 0, nq: 0 }]);
  }
  assert.deepEqual(srLatch(srLatch(set, 1, 1), 0, 0), { q: null, nq: null });

  // 클록이 1인 동안 D가 바뀐다. 래치는 바뀐 값을 그대로 내보내고, 플립플롭은 상승 에지 바로 앞의 값 1, 0만 저장한다.
  const [d, clock] = [bits("0110001011"), bits("0011001100")];
  assert.equal(dLatchWave(d, clock).join(""), "0010001000");
  assert.equal(dFlipFlopWave(d, clock).join(""), "0011110000");
  assert.equal(dFlipFlopWave(bits("0000000000"), clock, 1).join(""), "1100000000");

  for (const q of [0, 1] as const) {
    assert.deepEqual(([0, 1] as const).map((v) => flipFlopNext("D", q, [v])), [0, 1]);
    assert.deepEqual(([0, 1] as const).map((v) => flipFlopNext("T", q, [v])), [q, 1 - q]);
    assert.deepEqual(rows(4).map((v) => flipFlopNext("JK", q, bitsOf(v, 2))), [q, 0, 1, 1 - q]);
  }
  assert.deepEqual(FLIP_FLOP_INPUTS, { D: ["D"], T: ["T"], JK: ["J", "K"] });
});

test("registers shift by one bit and synchronous counters wrap to zero", () => {
  for (const value of rows(16)) {
    for (const input of [0, 1] as const) {
      const right = shiftStep(bitsOf(value, 4), "오른쪽 이동", input, []);
      const left = shiftStep(bitsOf(value, 4), "왼쪽 이동", input, []);
      assert.deepEqual([unsignedValue(right.bits), right.out], [(value >> 1) | (input << 3), value & 1]);
      assert.deepEqual([unsignedValue(left.bits), left.out], [((value << 1) & 15) | input, value >> 3]);
    }
    assert.deepEqual(shiftStep(bitsOf(value, 4), "유지", 1, bits("1111")), { bits: bitsOf(value, 4), out: null });
    assert.equal(counterNext(value, 4), (value + 1) % 16);
  }
  assert.deepEqual(shiftStep(bits("0000"), "병렬 저장", 1, bits("1010")).bits, bits("1010"));
  assert.deepEqual([counterToggles(7, 4), counterToggles(4, 4)], [bits("1111"), bits("1000")]);
  assert.deepEqual(counterValues(6, 8), [0, 1, 2, 3, 4, 5, 0, 1]);
});

test("setup limits the clock period and hold does not depend on it", () => {
  const near = (value: number, want: number) => assert.ok(Math.abs(value - want) < 1e-9, `${value} ≠ ${want}`);
  const { needed, setupSlack, holdSlack, maxFrequencyMHz } = timingCheck(10, 6, 0.5);
  near(needed, 7.1);
  near(setupSlack, 2.9);
  near(holdSlack, 0.2);
  near(maxFrequencyMHz, 1000 / 7.1);
  near(timingCheck(7.1, 6, 0.5).setupSlack, 0);
  assert.ok(timingCheck(5, 4, 0.5).setupSlack < 0);
  // 유지 시간은 주기를 늘려도 지킬 수 없다.
  assert.deepEqual([5, 50].map((period) => timingCheck(period, 4, 0).holdSlack < 0), [true, true]);
});

test("both sequence detectors find 101 for every input, and the Moore output comes one clock later", () => {
  const { "무어 기계": moore, "밀리 기계": mealy } = DETECTORS;
  for (const value of rows(256)) {
    const input = bitsOf(value, 8);
    const found = input.map((_, i) => (input.slice(Math.max(0, i - 2), i + 1).join("") === "101" ? 1 : 0));
    assert.deepEqual(runMachine(mealy, input).map((s) => s.output), found);
    assert.deepEqual(runMachine(moore, input).map((s) => s.output), [0, ...found.slice(0, -1)]);
  }

  // 상태에 번호를 붙여 만든 식이 원래 상태표와 같은 다음 상태와 출력을 낸다.
  for (const machine of [moore, mealy]) {
    for (const encoding of ["이진", "그레이", "원핫"] as Encoding[]) {
      const { width, codes, functions, products } = encodeMachine(machine, encoding);
      machine.names.forEach((name, state) => {
        for (const x of [0, 1] as const) {
          const results = functions.map((f) => (f.terms.some((t) => covers(t, codes[state] * 2 + x)) ? 1 : 0));
          assert.deepEqual(results, [...bitsOf(codes[machine.next[state][x]], width), machine.output[state][x]], `${encoding} ${name} X=${x}`);
        }
      });
      assert.equal(products, functions.reduce((sum, f) => sum + f.terms.length, 0));
    }
  }
  assert.deepEqual((["이진", "그레이", "원핫"] as Encoding[]).map((e) => encodeMachine(moore, e).products), [4, 7, 5]);
});

test("a write changes only the addressed word, and a lookup table can hold any function", () => {
  const words = [3, 1, 4, 1];
  assert.deepEqual([ramStep(words, 2, 9, 1), ramStep(words, 2, 9, 0)], [[3, 1, 9, 1], words]);
  for (const f of rows(256)) {
    const config = lutConfig(3, (a, b, c) => ((f >> (4 * a + 2 * b + c)) & 1) === 1);
    assert.deepEqual(rows(8).map((row) => lutOutput(config, bitsOf(row, 3))), rows(8).map((row) => (f >> row) & 1));
  }
});
