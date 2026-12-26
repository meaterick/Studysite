// 게이트로 이루어진 조합 논리회로의 구조와 좌표. 화면과 무관한 자료와 순수 함수만 두고
// tests/content/logic.test.ts에서 진리표를 확인한다. 그리는 코드는 LogicCircuitView.tsx에 있다.
import { bitsOf, gateOutput, type Bit, type GateType } from "./logicSimulations";

export interface GateSpec {
  id: string;
  type: GateType;
  /** 연결된 입력이나 앞에 나온 게이트의 id */
  inputs: string[];
  /** 입력 쪽 변의 가운데 좌표 */
  x: number;
  y: number;
  /** 이 게이트가 계산하는 식. 진리표의 중간 열에 쓴다. */
  label?: string;
}

export interface CircuitSpec {
  width: number;
  height: number;
  inputs: { id: string; y: number }[];
  /** 입력에 가까운 게이트부터 적는다. */
  gates: GateSpec[];
  outputs: { from: string; label: string; expression: string }[];
  /** 신호마다 세로로 지나가는 배선의 x 좌표. 없으면 출발점과 도착점의 가운데다. */
  trunks?: Record<string, number>;
}

export type Signals = Record<string, Bit>;

export function evaluateCircuit(spec: CircuitSpec, inputs: Signals): Signals {
  const values = { ...inputs };
  for (const gate of spec.gates) values[gate.id] = gateOutput(gate.type, gate.inputs.map((id) => values[id]));
  return values;
}

/** 입력의 모든 조합을 이진수 순서로 계산한 표 */
export function truthTable(spec: CircuitSpec): Signals[] {
  const names = spec.inputs.map((input) => input.id);
  return Array.from({ length: 2 ** names.length }, (_, row) => {
    const bits = bitsOf(row, names.length);
    return evaluateCircuit(spec, Object.fromEntries(names.map((name, i) => [name, bits[i]])));
  });
}

// ─── 게이트와 배선의 좌표 ─────────────────────────────────────────────────────

export type Point = { x: number; y: number };

const BUBBLED: readonly GateType[] = ["NOT", "NAND", "NOR", "XNOR"];

export function gateGeometry(gate: Pick<GateSpec, "type" | "x" | "y"> & { inputs: readonly unknown[] }) {
  const triangle = gate.type === "NOT" || gate.type === "BUF";
  const n = gate.inputs.length;
  const height = triangle ? 22 : Math.max(30, n * 14);
  const body = triangle ? 21 : 38;
  const bubble = BUBBLED.includes(gate.type);
  // OR 계열은 입력 쪽 변이 안쪽으로 휘어 있어 배선이 조금 더 들어간다.
  const inset = gate.type === "OR" || gate.type === "NOR" ? 4 : 0;
  return {
    height,
    body,
    bubble,
    pins: gate.inputs.map((_, i): Point => ({ x: gate.x + inset - (gate.type === "XOR" || gate.type === "XNOR" ? 2 : 0), y: gate.y - height / 2 + (height * (i + 0.5)) / n })),
    out: { x: gate.x + body + (bubble ? 8 : 0), y: gate.y } as Point,
  };
}

export const INPUT_X = 46;

/** 출발점 하나에서 도착점 여러 개로 가는 꺾은선과, 세 갈래로 나뉘는 연결점 */
export function routeNet(source: Point, targets: Point[], trunk?: number) {
  const x = trunk ?? (source.x + Math.min(...targets.map((t) => t.x))) / 2;
  const paths = targets.map((t) =>
    t.y === source.y ? `M${source.x},${source.y} H${t.x}` : `M${source.x},${source.y} H${x} V${t.y} H${t.x}`,
  );
  const ys = targets.map((t) => t.y);
  const top = Math.min(source.y, ...ys);
  const bottom = Math.max(source.y, ...ys);
  const joints = [...new Set([source.y, ...ys])].filter((y) => {
    const branches = (y === source.y ? 1 : 0) + ys.filter((v) => v === y).length + (y > top ? 1 : 0) + (y < bottom ? 1 : 0);
    return branches > 2;
  });
  return { paths, joints: joints.map((y): Point => ({ x, y })) };
}

export function circuitWires(spec: CircuitSpec) {
  const sources = new Map<string, Point>(spec.inputs.map((input) => [input.id, { x: INPUT_X, y: input.y }]));
  const targets = new Map<string, Point[]>();
  const connect = (id: string, point: Point) => targets.set(id, [...(targets.get(id) ?? []), point]);
  for (const gate of spec.gates) {
    const { pins, out } = gateGeometry(gate);
    gate.inputs.forEach((id, i) => connect(id, pins[i]));
    sources.set(gate.id, out);
  }
  for (const output of spec.outputs) connect(output.from, { x: spec.width - INPUT_X, y: sources.get(output.from)!.y });
  return [...targets].map(([id, points]) => ({ id, ...routeNet(sources.get(id)!, points, spec.trunks?.[id]) }));
}

// ─── 게이트 하나 ─────────────────────────────────────────────────────────────

export const GATE_INFO: Record<Exclude<GateType, "BUF">, { korean: string; expression: string; rule: string }> = {
  NOT: { korean: "부정", expression: "A'", rule: "입력을 반대로 바꾼다" },
  AND: { korean: "논리곱", expression: "A·B", rule: "입력이 모두 1일 때만 1이다" },
  OR: { korean: "논리합", expression: "A + B", rule: "입력이 하나라도 1이면 1이다" },
  NAND: { korean: "부정 논리곱", expression: "(A·B)'", rule: "입력이 모두 1일 때만 0이다" },
  NOR: { korean: "부정 논리합", expression: "(A + B)'", rule: "입력이 모두 0일 때만 1이다" },
  XOR: { korean: "배타적 논리합", expression: "A ⊕ B", rule: "두 입력이 다르면 1이다" },
  XNOR: { korean: "부정 배타적 논리합", expression: "(A ⊕ B)'", rule: "두 입력이 같으면 1이다" },
};

export function singleGate(type: Exclude<GateType, "BUF">): CircuitSpec {
  const one = type === "NOT";
  return {
    width: 270,
    height: 92,
    inputs: one ? [{ id: "A", y: 46 }] : [{ id: "A", y: 28 }, { id: "B", y: 64 }],
    gates: [{ id: "g", type, inputs: one ? ["A"] : ["A", "B"], x: 114, y: 46 }],
    outputs: [{ from: "g", label: "Y", expression: GATE_INFO[type].expression }],
    trunks: { A: 84, B: 84 },
  };
}

// ─── 식과 회로 ───────────────────────────────────────────────────────────────

export const CIRCUITS = {
  /** 경비 설정 A, 문 B, 창문 C */
  alarm: {
    width: 340,
    height: 128,
    inputs: [{ id: "A", y: 24 }, { id: "B", y: 66 }, { id: "C", y: 104 }],
    gates: [
      { id: "g1", type: "OR", inputs: ["B", "C"], x: 104, y: 85, label: "B + C" },
      { id: "g2", type: "AND", inputs: ["A", "g1"], x: 196, y: 56 },
    ],
    outputs: [{ from: "g2", label: "Y", expression: "A·(B + C)" }],
    trunks: { A: 172, B: 78, C: 78, g1: 172 },
  },
  andOr: {
    width: 340,
    height: 128,
    inputs: [{ id: "A", y: 24 }, { id: "B", y: 62 }, { id: "C", y: 104 }],
    gates: [
      { id: "g1", type: "AND", inputs: ["A", "B"], x: 104, y: 43, label: "A·B" },
      { id: "g2", type: "OR", inputs: ["g1", "C"], x: 196, y: 72 },
    ],
    outputs: [{ from: "g2", label: "Y", expression: "A·B + C" }],
    trunks: { A: 78, B: 78, C: 172, g1: 172 },
  },
  /** S가 0이면 A, 1이면 B: 2:1 멀티플렉서와 같은 구조 */
  select: {
    width: 350,
    height: 150,
    inputs: [{ id: "A", y: 24 }, { id: "S", y: 74 }, { id: "B", y: 126 }],
    gates: [
      { id: "n", type: "NOT", inputs: ["S"], x: 92, y: 50, label: "S'" },
      { id: "g1", type: "AND", inputs: ["A", "n"], x: 158, y: 38, label: "A·S'" },
      { id: "g2", type: "AND", inputs: ["S", "B"], x: 158, y: 112, label: "S·B" },
      { id: "g3", type: "OR", inputs: ["g1", "g2"], x: 236, y: 75 },
    ],
    outputs: [{ from: "g3", label: "Y", expression: "A·S' + S·B" }],
    trunks: { A: 138, S: 74, B: 138, n: 138, g1: 216, g2: 216 },
  },
  deMorganNand: {
    width: 300,
    height: 92,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 64 }],
    gates: [{ id: "g", type: "NAND", inputs: ["A", "B"], x: 132, y: 46 }],
    outputs: [{ from: "g", label: "Y1", expression: "(A·B)'" }],
    trunks: { A: 100, B: 100 },
  },
  invertedOr: {
    width: 300,
    height: 100,
    inputs: [{ id: "A", y: 26 }, { id: "B", y: 74 }],
    gates: [
      { id: "na", type: "NOT", inputs: ["A"], x: 78, y: 26, label: "A'" },
      { id: "nb", type: "NOT", inputs: ["B"], x: 78, y: 74, label: "B'" },
      { id: "g", type: "OR", inputs: ["na", "nb"], x: 162, y: 50 },
    ],
    outputs: [{ from: "g", label: "Y2", expression: "A' + B'" }],
    trunks: { na: 136, nb: 136 },
  },
  nor: {
    width: 300,
    height: 92,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 64 }],
    gates: [{ id: "g", type: "NOR", inputs: ["A", "B"], x: 132, y: 46 }],
    outputs: [{ from: "g", label: "Y1", expression: "(A + B)'" }],
    trunks: { A: 100, B: 100 },
  },
  invertedAnd: {
    width: 300,
    height: 100,
    inputs: [{ id: "A", y: 26 }, { id: "B", y: 74 }],
    gates: [
      { id: "na", type: "NOT", inputs: ["A"], x: 78, y: 26, label: "A'" },
      { id: "nb", type: "NOT", inputs: ["B"], x: 78, y: 74, label: "B'" },
      { id: "g", type: "AND", inputs: ["na", "nb"], x: 162, y: 50 },
    ],
    outputs: [{ from: "g", label: "Y2", expression: "A'·B'" }],
    trunks: { na: 136, nb: 136 },
  },
  distributed: {
    width: 340,
    height: 148,
    inputs: [{ id: "A", y: 22 }, { id: "B", y: 64 }, { id: "C", y: 126 }],
    gates: [
      { id: "g1", type: "AND", inputs: ["A", "B"], x: 124, y: 43, label: "A·B" },
      { id: "g2", type: "AND", inputs: ["A", "C"], x: 124, y: 107, label: "A·C" },
      { id: "g3", type: "OR", inputs: ["g1", "g2"], x: 212, y: 75 },
    ],
    outputs: [{ from: "g3", label: "Y2", expression: "A·B + A·C" }],
    trunks: { A: 72, B: 96, C: 96, g1: 188, g2: 188 },
  },
  factored: {
    width: 340,
    height: 128,
    inputs: [{ id: "A", y: 24 }, { id: "B", y: 66 }, { id: "C", y: 104 }],
    gates: [
      { id: "g1", type: "OR", inputs: ["B", "C"], x: 104, y: 85, label: "B + C" },
      { id: "g2", type: "AND", inputs: ["A", "g1"], x: 212, y: 56 },
    ],
    outputs: [{ from: "g2", label: "Y1", expression: "A·(B + C)" }],
    trunks: { A: 188, B: 78, C: 78, g1: 188 },
  },
  absorbed: {
    width: 300,
    height: 100,
    inputs: [{ id: "A", y: 24 }, { id: "B", y: 72 }],
    gates: [
      { id: "g1", type: "AND", inputs: ["A", "B"], x: 102, y: 64, label: "A·B" },
      { id: "g2", type: "OR", inputs: ["A", "g1"], x: 184, y: 44 },
    ],
    outputs: [{ from: "g2", label: "Y1", expression: "A + A·B" }],
    trunks: { A: 74, B: 74, g1: 162 },
  },
  wireA: {
    width: 300,
    height: 84,
    inputs: [{ id: "A", y: 26 }, { id: "B", y: 60 }],
    gates: [{ id: "g", type: "BUF", inputs: ["A"], x: 140, y: 26 }],
    outputs: [{ from: "g", label: "Y2", expression: "A" }],
  },
  // ─── NAND만으로 만든 회로 ───
  notGate: {
    width: 300,
    height: 60,
    inputs: [{ id: "A", y: 30 }],
    gates: [{ id: "g", type: "NOT", inputs: ["A"], x: 136, y: 30 }],
    outputs: [{ from: "g", label: "Y1", expression: "A'" }],
  },
  notByNand: {
    width: 300,
    height: 72,
    inputs: [{ id: "A", y: 36 }],
    gates: [{ id: "g", type: "NAND", inputs: ["A", "A"], x: 128, y: 36 }],
    outputs: [{ from: "g", label: "Y2", expression: "(A·A)'" }],
    trunks: { A: 98 },
  },
  andGate: {
    width: 300,
    height: 92,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 64 }],
    gates: [{ id: "g", type: "AND", inputs: ["A", "B"], x: 132, y: 46 }],
    outputs: [{ from: "g", label: "Y1", expression: "A·B" }],
    trunks: { A: 100, B: 100 },
  },
  andByNand: {
    width: 300,
    height: 92,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 64 }],
    gates: [
      { id: "g1", type: "NAND", inputs: ["A", "B"], x: 92, y: 46, label: "(A·B)'" },
      { id: "g2", type: "NAND", inputs: ["g1", "g1"], x: 178, y: 46 },
    ],
    outputs: [{ from: "g2", label: "Y2", expression: "((A·B)')'" }],
    trunks: { A: 72, B: 72, g1: 160 },
  },
  orGate: {
    width: 300,
    height: 92,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 64 }],
    gates: [{ id: "g", type: "OR", inputs: ["A", "B"], x: 132, y: 46 }],
    outputs: [{ from: "g", label: "Y1", expression: "A + B" }],
    trunks: { A: 100, B: 100 },
  },
  orByNand: {
    width: 300,
    height: 112,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 84 }],
    gates: [
      { id: "na", type: "NAND", inputs: ["A", "A"], x: 86, y: 28, label: "A'" },
      { id: "nb", type: "NAND", inputs: ["B", "B"], x: 86, y: 84, label: "B'" },
      { id: "g", type: "NAND", inputs: ["na", "nb"], x: 178, y: 56 },
    ],
    outputs: [{ from: "g", label: "Y2", expression: "(A'·B')'" }],
    trunks: { A: 68, B: 68, na: 158, nb: 158 },
  },
  twoLevelAndOr: {
    width: 330,
    height: 160,
    inputs: [{ id: "A", y: 20 }, { id: "B", y: 58 }, { id: "C", y: 102 }, { id: "D", y: 140 }],
    gates: [
      { id: "g1", type: "AND", inputs: ["A", "B"], x: 104, y: 39, label: "A·B" },
      { id: "g2", type: "AND", inputs: ["C", "D"], x: 104, y: 121, label: "C·D" },
      { id: "g3", type: "OR", inputs: ["g1", "g2"], x: 204, y: 80 },
    ],
    outputs: [{ from: "g3", label: "Y1", expression: "A·B + C·D" }],
    trunks: { A: 78, B: 78, C: 78, D: 78, g1: 180, g2: 180 },
  },
  twoLevelNand: {
    width: 330,
    height: 160,
    inputs: [{ id: "A", y: 20 }, { id: "B", y: 58 }, { id: "C", y: 102 }, { id: "D", y: 140 }],
    gates: [
      { id: "g1", type: "NAND", inputs: ["A", "B"], x: 104, y: 39, label: "(A·B)'" },
      { id: "g2", type: "NAND", inputs: ["C", "D"], x: 104, y: 121, label: "(C·D)'" },
      { id: "g3", type: "NAND", inputs: ["g1", "g2"], x: 204, y: 80 },
    ],
    outputs: [{ from: "g3", label: "Y2", expression: "((A·B)'·(C·D)')'" }],
    trunks: { A: 78, B: 78, C: 78, D: 78, g1: 180, g2: 180 },
  },
  // ─── 덧셈 회로 ───
  halfAdder: {
    width: 330,
    height: 132,
    inputs: [{ id: "A", y: 28 }, { id: "B", y: 66 }],
    gates: [
      { id: "s", type: "XOR", inputs: ["A", "B"], x: 156, y: 40 },
      { id: "c", type: "AND", inputs: ["A", "B"], x: 156, y: 100 },
    ],
    outputs: [
      { from: "s", label: "S", expression: "A ⊕ B" },
      { from: "c", label: "C", expression: "A·B" },
    ],
    trunks: { A: 98, B: 122 },
  },
  fullAdder: {
    width: 420,
    height: 176,
    inputs: [{ id: "A", y: 24 }, { id: "B", y: 60 }, { id: "Cin", y: 98 }],
    gates: [
      { id: "p", type: "XOR", inputs: ["A", "B"], x: 128, y: 36, label: "A ⊕ B" },
      { id: "s", type: "XOR", inputs: ["p", "Cin"], x: 240, y: 46 },
      { id: "t", type: "AND", inputs: ["p", "Cin"], x: 240, y: 98, label: "(A ⊕ B)·Cin" },
      { id: "g", type: "AND", inputs: ["A", "B"], x: 128, y: 150, label: "A·B" },
      { id: "c", type: "OR", inputs: ["t", "g"], x: 316, y: 124 },
    ],
    outputs: [
      { from: "s", label: "S", expression: "A ⊕ B ⊕ Cin" },
      { from: "c", label: "Cout", expression: "(A ⊕ B)·Cin + A·B" },
    ],
    trunks: { A: 76, B: 98, Cin: 216, p: 192, t: 298, g: 298 },
  },
  // ─── 디코더와 인코더 ───
  decoder: {
    width: 350,
    height: 268,
    inputs: [{ id: "A1", y: 24 }, { id: "A0", y: 64 }],
    gates: [
      { id: "n1", type: "NOT", inputs: ["A1"], x: 86, y: 24 },
      { id: "n0", type: "NOT", inputs: ["A0"], x: 86, y: 64 },
      { id: "y0", type: "AND", inputs: ["n1", "n0"], x: 206, y: 106 },
      { id: "y1", type: "AND", inputs: ["n1", "A0"], x: 206, y: 152 },
      { id: "y2", type: "AND", inputs: ["A1", "n0"], x: 206, y: 198 },
      { id: "y3", type: "AND", inputs: ["A1", "A0"], x: 206, y: 244 },
    ],
    outputs: [
      { from: "y0", label: "Y0", expression: "A1'·A0'" },
      { from: "y1", label: "Y1", expression: "A1'·A0" },
      { from: "y2", label: "Y2", expression: "A1·A0'" },
      { from: "y3", label: "Y3", expression: "A1·A0" },
    ],
    trunks: { A1: 60, A0: 73, n1: 150, n0: 172 },
  },
} satisfies Record<string, CircuitSpec>;

export type CircuitName = keyof typeof CIRCUITS;

/** 같은 입력을 넣고 출력을 비교하는 두 회로. same은 모든 입력에서 출력이 같은지를 뜻한다. */
export const CIRCUIT_PAIRS = {
  "드모르간 ①": ["deMorganNand", "invertedOr"],
  "드모르간 ②": ["nor", "invertedAnd"],
  "분배 법칙": ["factored", "distributed"],
  "흡수 법칙": ["absorbed", "wireA"],
  "틀린 변환": ["deMorganNand", "invertedAnd"],
} satisfies Record<string, [CircuitName, CircuitName]>;

export const NAND_PAIRS = {
  "NOT": ["notGate", "notByNand"],
  "AND": ["andGate", "andByNand"],
  "OR": ["orGate", "orByNand"],
  "A·B + C·D": ["twoLevelAndOr", "twoLevelNand"],
} satisfies Record<string, [CircuitName, CircuitName]>;

export function sameOutputs(a: CircuitSpec, b: CircuitSpec) {
  const other = truthTable(b);
  return truthTable(a).every((row, i) => row[a.outputs[0].from] === other[i][b.outputs[0].from]);
}
