// 컴퓨터 구조론 CA-3 실험의 계산. 화면과 분리해 두어 tests/content/architecture.test.ts에서 값을 확인한다.
import { josa } from "../../lib/companion/rules";

/** 하위 bits비트를 이진수로 적는다. 음수는 2의 보수로 나타낸다. */
export const binary = (value: number, bits: number) => ((value >>> 0) % 2 ** bits).toString(2).padStart(bits, "0");

/** 하위 bits비트를 부호 있는 정수로 읽는다. */
export const signed = (value: number, bits: number) => {
  const rest = (value >>> 0) % 2 ** bits;
  return rest >= 2 ** (bits - 1) ? rest - 2 ** bits : rest;
};

// ─── ALU ──────────────────────────────────────────────────────────────────

export const ALU_OPS = ["and", "or", "add", "sub", "slt"] as const;
export type AluOp = (typeof ALU_OPS)[number];

/** 연산마다 필요한 제어 신호. m이 1이면 뺄셈을 하고, s는 멀티플렉서가 고를 결과의 번호다. */
export const ALU_CONTROL: Record<AluOp, { m: 0 | 1; s: 0 | 1 | 2 | 3 }> = {
  and: { m: 0, s: 0 },
  or: { m: 0, s: 1 },
  add: { m: 0, s: 2 },
  sub: { m: 1, s: 2 },
  slt: { m: 1, s: 3 },
};

/** 네 연산 회로가 동시에 낸 결과와, 그 가운데 고른 결과. 값은 모두 bits비트의 부호 없는 정수다. */
export function aluOutputs(a: number, b: number, op: AluOp, bits = 4) {
  const { m, s } = ALU_CONTROL[op];
  const mask = 2 ** bits - 1;
  const top = 2 ** (bits - 1);
  const x = a & mask;
  const y = (m ? ~b : b) & mask;
  const total = x + y + m;
  const sum = total & mask;
  const n = sum & top ? 1 : 0;
  const v = ~(x ^ y) & (x ^ sum) & top ? 1 : 0;
  const units = [x & b & mask, (x | b) & mask, sum, n ^ v] as const;
  const result = units[s];
  return { m, s, units, result, z: result === 0 ? 1 : 0, n, c: total > mask ? 1 : 0, v };
}

// ─── 곱셈기와 나눗셈기 ──────────────────────────────────────────────────────

export interface StepRow {
  step: string;
  action: string;
  cells: string[];
}

export interface StepTable {
  columns: string[];
  rows: StepRow[];
  result: string;
}

/** 덧셈과 오른쪽 이동을 반복하는 곱셈기. 곱 레지스터의 하위 절반에 승수를 저장하고 시작한다. */
export function multiplySteps(a: number, b: number, bits = 4): StepTable {
  let high = 0;
  let low = b;
  const rows: StepRow[] = [{ step: "시작", action: "하위에 승수를 저장한다", cells: ["0", binary(0, bits), binary(low, bits)] }];
  for (let i = 1; i <= bits; i++) {
    const add = low & 1;
    if (add) high += a;
    rows.push({ step: String(i), action: add ? "하위의 0번 비트가 1이므로 피승수를 더한다" : "하위의 0번 비트가 0이므로 더하지 않는다", cells: [String(high >> bits), binary(high, bits), binary(low, bits)] });
    low = (low >> 1) | ((high & 1) << (bits - 1));
    high >>= 1;
    rows.push({ step: "", action: "오른쪽으로 1비트 이동한다", cells: ["0", binary(high, bits), binary(low, bits)] });
  }
  const product = (high << bits) | low;
  return { columns: ["자리올림", "곱의 상위", "곱의 하위"], rows, result: `${a} × ${b} = ${product}, 이진수로 ${binary(product, 2 * bits)}` };
}

/** 왼쪽 이동과 뺄셈을 반복하는 나눗셈기 */
export function divideSteps(n: number, d: number, bits = 4): StepTable {
  let rest = 0;
  let quotient = n;
  const rows: StepRow[] = [{ step: "시작", action: "몫 레지스터에 나누어지는 수를 저장한다", cells: [binary(0, bits), binary(quotient, bits)] }];
  for (let i = 1; i <= bits; i++) {
    rest = (rest << 1) | (quotient >> (bits - 1));
    quotient = (quotient << 1) & (2 ** bits - 1);
    rows.push({ step: String(i), action: "두 레지스터를 왼쪽으로 1비트 이동한다", cells: [binary(rest, bits), binary(quotient, bits)] });
    const enough = rest >= d;
    if (enough) {
      rest -= d;
      quotient |= 1;
    }
    rows.push({ step: "", action: enough ? "나누는 수를 빼고 몫의 0번 비트를 1로 바꾼다" : "나머지가 나누는 수보다 작으므로 빼지 않는다", cells: [binary(rest, bits), binary(quotient, bits)] });
  }
  return { columns: ["나머지", "몫"], rows, result: `${n} ÷ ${d} = ${quotient}, 나머지 ${rest}` };
}

/** 부스 알고리즘. 이웃한 두 비트를 보고 더하거나 뺀 뒤 부호를 유지하며 이동한다. */
export function boothSteps(a: number, b: number, bits = 4): StepTable & { operations: number; simple: number } {
  let high = 0;
  let low = (b >>> 0) % 2 ** bits;
  let previous = 0;
  let operations = 0;
  const show = () => [binary(high, bits), binary(low, bits), String(previous)];
  const rows: StepRow[] = [{ step: "시작", action: "하위에 승수를 저장하고 이전 비트를 0으로 둔다", cells: show() }];
  for (let i = 1; i <= bits; i++) {
    const pair = `${low & 1}${previous}`;
    const change = pair === "10" ? -1 : pair === "01" ? 1 : 0;
    high = signed(high + change * a, bits);
    if (change) operations++;
    rows.push({ step: String(i), action: `두 비트가 ${pair}이므로 ${change < 0 ? "피승수를 뺀다" : change > 0 ? "피승수를 더한다" : "계산하지 않는다"}`, cells: show() });
    previous = low & 1;
    low = (low >> 1) | ((high & 1) << (bits - 1));
    high >>= 1;
    rows.push({ step: "", action: "부호를 유지하며 오른쪽으로 1비트 이동한다", cells: show() });
  }
  const product = signed(((high & (2 ** bits - 1)) << bits) | low, 2 * bits);
  const simple = [...binary(b, bits)].filter((c) => c === "1").length;
  return { columns: ["상위", "하위", "이전 비트"], rows, result: `${a} × ${b < 0 ? `(${b})` : b} = ${product}`, operations, simple };
}

// ─── IEEE 754 단정밀도 ──────────────────────────────────────────────────────

const view = new DataView(new ArrayBuffer(4));

/** 가장 가까운 단정밀도 수의 32비트 */
export const floatBits = (x: number) => {
  view.setFloat32(0, x);
  return view.getUint32(0);
};

export type FloatKind = "0" | "비정규수" | "정규수" | "무한대" | "NaN";

export function floatFields(bits: number) {
  view.setUint32(0, bits);
  const value = view.getFloat32(0);
  const exponent = (bits >>> 23) & 255;
  const fraction = bits & 0x7fffff;
  const kind: FloatKind = exponent === 255 ? (fraction ? "NaN" : "무한대") : exponent ? "정규수" : fraction ? "비정규수" : "0";
  /** 실제 지수. 비정규수와 0에서는 -126으로 정해져 있다. */
  const power = exponent === 255 ? null : Math.max(exponent, 1) - 127;
  return {
    sign: bits >>> 31,
    exponent,
    fraction,
    kind,
    value,
    power,
    /** 유효숫자. 정규수에서는 1을 더한다. */
    significand: exponent === 255 ? null : (exponent ? 1 : 0) + fraction / 2 ** 23,
    /** 절댓값이 바로 다음으로 큰 수와의 차이 */
    gap: power === null ? null : 2 ** (power - 23),
  };
}

// ─── 유효숫자가 4비트인 수의 덧셈 ─────────────────────────────────────────────

/** sig × 2^(exp - 3). sig는 8 이상 15 이하다. */
export interface SmallFloat {
  sign: 1 | -1;
  sig: number;
  exp: number;
}

export const smallValue = ({ sign, sig, exp }: SmallFloat) => sign * sig * 2 ** (exp - 3);

/** 소수점 아래가 places자리인 이진수 */
const point = (value: number, places: number) => {
  const digits = value.toString(2).padStart(places + 1, "0");
  return places ? `${digits.slice(0, -places)}.${digits.slice(-places)}` : digits;
};

export interface AdditionStep {
  title: string;
  /** [부호와 유효숫자, 지수] 형태의 줄 */
  lines: { text: string; exp: number }[];
  note: string;
}

/** 지수 맞추기, 덧셈, 정규화, 반올림의 순서로 두 수를 더한다. 첫 수의 절댓값이 둘째 수 이상이어야 한다. */
export function addSmallFloats(a: SmallFloat, b: SmallFloat) {
  const shift = a.exp - b.exp;
  const places = 3 + shift;
  const line = (sign: number, value: number, p: number, exp: number) => ({ text: `${sign < 0 ? "-" : ""}${point(value, p)}`, exp });
  const steps: AdditionStep[] = [
    { title: "더할 두 수", lines: [line(a.sign, a.sig, 3, a.exp), line(b.sign, b.sig, 3, b.exp)], note: `${smallValue(a)} ${b.sign < 0 ? "-" : "+"} ${josa(String(Math.abs(smallValue(b))), "을/를")} 계산한다.` },
    {
      title: "1. 지수 맞추기",
      lines: [line(a.sign, a.sig << shift, places, a.exp), line(b.sign, b.sig, places, a.exp)],
      note: shift ? `지수가 작은 수의 유효숫자를 오른쪽으로 ${shift}비트 이동해 지수를 ${josa(String(a.exp), "(으)로")} 맞춘다.` : "두 지수가 같으므로 이동하지 않는다.",
    },
  ];
  const total = a.sign * (a.sig << shift) + b.sign * b.sig;
  const sign = total < 0 ? -1 : 1;
  const size = Math.abs(total);
  steps.push({ title: "2. 유효숫자 더하기", lines: [line(sign, size, places, a.exp)], note: "소수점의 위치가 같으므로 정수처럼 더한다." });
  if (!size) return { steps, result: 0, exact: 0 };
  const length = size.toString(2).length;
  const exp = a.exp + length - 1 - places;
  const moved = exp - a.exp;
  steps.push({
    title: "3. 정규화",
    lines: [length < 4 ? line(sign, size << (4 - length), 3, exp) : line(sign, size, length - 1, exp)],
    note: moved === 0 ? "이미 1.xxx의 형태이므로 바꾸지 않는다." : `소수점을 ${moved > 0 ? "왼쪽" : "오른쪽"}으로 ${Math.abs(moved)}자리 옮기고 지수를 ${josa(String(exp), "(으)로")} 바꾼다.`,
  });
  // 유효숫자 4비트 아래에 남은 비트를 반올림한다.
  const extra = Math.max(0, length - 4);
  const kept = extra ? size >> extra : size << (4 - length);
  const cut = size & (2 ** extra - 1);
  const half = extra ? 2 ** (extra - 1) : 0;
  const up = extra > 0 && (cut > half || (cut === half && kept % 2 === 1));
  const rounded = kept + (up ? 1 : 0);
  const final: SmallFloat = rounded === 16 ? { sign, sig: 8, exp: exp + 1 } : { sign, sig: rounded, exp };
  const removed = extra ? cut.toString(2).padStart(extra, "0") : "";
  const why = !cut
    ? "버릴 비트가 없으므로 결과가 정확하다."
    : `버릴 비트 ${josa(removed, "이/가")} 가운데 값${cut === half ? "과 같으므로 마지막 비트가 0이 되는 쪽으로 반올림한다." : cut > half ? "보다 크므로 올린다." : "보다 작으므로 버린다."}`;
  steps.push({
    title: "4. 반올림",
    lines: [line(sign, final.sig, 3, final.exp)],
    note: `${why}${rounded === 16 ? " 10.000이 되었으므로 다시 정규화한다." : ""}`,
  });
  return { steps, result: smallValue(final), exact: smallValue(a) + smallValue(b) };
}
