"use client";

import { useState, type ReactNode } from "react";
import DiagramFrame, { NARROW, card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { ALU_OPS, addSmallFloats, aluOutputs, binary, boothSteps, divideSteps, floatBits, floatFields, multiplySteps, signed, type AluOp, type SmallFloat, type StepTable } from "./architectureArithmetic";
import { Measurements, PresetButtons, Slider, SmallButton, StepButtons, rowClass, thClass } from "./controls";
import { Panel } from "./LogicCircuitExperiments";

// 컴퓨터 구조론 CA-3 컴퓨터의 산술 연산 실험

const HIGHLIGHT = { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" };

// ─── 1. ALU ───────────────────────────────────────────────────────────────

type AluValues = ReturnType<typeof aluOutputs> & { a: number; b: number };

const UNITS: { name: string; x: number; y: number; w: number; h: number }[] = [
  { name: "AND", x: 112, y: 24, w: 94, h: 36 },
  { name: "OR", x: 112, y: 74, w: 94, h: 36 },
  { name: "가감산기", x: 112, y: 124, w: 94, h: 52 },
  { name: "N ⊕ V", x: 144, y: 196, w: 62, h: 32 },
];

/** ALU의 내부. 값을 주면 전선에 적고, 멀티플렉서가 고른 경로를 색으로 표시한다. */
function AluGraphic({ values }: { values?: AluValues }) {
  const bits = (v: number, n = 4) => binary(v, n);
  const wire = (d: string, on = false) => <path d={d} fill="none" stroke={on ? colors.orange : inkMuted} strokeWidth={on ? 2.6 : 1.5} />;
  const text = (x: number, y: number, content: string, extra: { color?: string; anchor?: "start" | "middle" | "end"; size?: number; mono?: boolean } = {}) => (
    <text x={x} y={y} textAnchor={extra.anchor ?? "middle"} fontSize={extra.size ?? 11.5} fontWeight="600" fill={extra.color ?? ink} style={extra.mono ? { fontFamily: "var(--font-mono, monospace)" } : undefined}>{content}</text>
  );
  const s = values?.s;
  const inputs = [42, 92, 150, 212];
  return (
    <g>
      {/* 입력 A와 B를 세 회로에 연결한다 */}
      {wire("M34,50 H64 M64,34 V138 M64,34 H112 M64,84 H112 M64,138 H112")}
      {wire("M34,108 H84 M84,50 V162 M84,50 H112 M84,100 H112 M84,162 H112")}
      {[[64, 50], [64, 84], [84, 100], [84, 108]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill={inkMuted} />)}
      {text(20, 54, "A")}
      {text(20, 112, "B")}
      {values && text(8, 70, bits(values.a), { anchor: "start", mono: true, color: inkSecondary })}
      {values && text(8, 128, bits(values.b), { anchor: "start", mono: true, color: inkSecondary })}
      {/* 회로의 출력을 멀티플렉서에 연결한다 */}
      {wire("M206,42 H296", s === 0)}
      {wire("M206,92 H296", s === 1)}
      {wire("M206,150 H296", s === 2)}
      {wire("M175,176 V196", s === 3)}
      {wire("M206,212 H296", s === 3)}
      {UNITS.map((u, i) => (
        <g key={u.name}>
          <rect x={u.x} y={u.y} width={u.w} height={u.h} rx={6} fill={card2Bg} stroke={s === i ? colors.orange : "var(--border-strong)"} strokeWidth={s === i ? 2 : 1.2} />
          {text(u.x + u.w / 2, u.y + u.h / 2 + 4, u.name)}
        </g>
      ))}
      {values && values.units.map((v, i) => <g key={i}>{text(251, inputs[i] - 6, bits(v), { mono: true, color: s === i ? colors.orange : inkSecondary })}</g>)}
      <path d="M296,22 L330,46 V208 L296,232 Z" fill={cardBg} stroke={ink} strokeWidth={1.4} />
      {inputs.map((y, i) => <g key={y}>{text(301, y + 4, i.toString(2).padStart(2, "0"), { anchor: "start", size: 10, mono: true, color: s === i ? colors.orange : inkSecondary })}</g>)}
      {wire("M330,127 H366", s !== undefined)}
      {text(348, 112, values ? bits(values.result) : "", { mono: true, color: colors.orange })}
      {text(348, 146, "결과")}
      {/* 제어 신호 */}
      {wire("M126,252 V176")}
      {text(126, 266, values ? `M = ${values.m}` : "M", { color: colors.blue })}
      {wire("M313,252 V220")}
      {text(313, 266, values ? `S = ${values.s.toString(2).padStart(2, "0")}` : "S", { color: colors.blue })}
    </g>
  );
}

export const AluStructure = () => (
  <DiagramFrame title="ALU의 내부 구조" viewBox="0 0 376 274" {...NARROW} maxWidth={560} caption="네 회로가 같은 입력으로 동시에 계산하고, 멀티플렉서가 선택 신호 S에 따라 결과 하나를 내보낸다. M은 가감산기가 덧셈과 뺄셈 가운데 무엇을 할지 정한다.">
    <AluGraphic />
  </DiagramFrame>
);

export function AluExperiment() {
  const [op, setOp] = useState<AluOp>("add");
  const [a, setA] = useState(5);
  const [b, setB] = useState(3);
  const out = aluOutputs(a, b, op);
  const flags: [string, string][] = [["Z", String(out.z)], ["N", String(out.n)], ["C", String(out.c)], ["V", String(out.v)]];
  return (
    <Panel
      title="제어 신호로 ALU의 연산 고르기"
      controls={
        <>
          <PresetButtons label="명령어" options={ALU_OPS} value={op} onChange={setOp} />
          <Slider label="A" value={a} min={-8} max={7} step={1} onChange={setA} />
          <Slider label="B" value={b} min={-8} max={7} step={1} onChange={setB} />
        </>
      }
      note="4비트 ALU다. 주황색은 멀티플렉서가 고른 결과의 경로다. 고르지 않은 회로도 계산은 한다. N, C, V는 가감산기의 결과로 구하고 Z는 ALU의 결과로 구한다."
    >
      <div className="scroll-x">
        <svg viewBox="0 0 376 274" role="img" aria-label={`${op}을 실행하는 ALU. A는 ${a}, B는 ${b}, 결과는 ${signed(out.result, 4)}`} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 520 }}>
          <AluGraphic values={{ ...out, a, b }} />
        </svg>
      </div>
      <Measurements values={[["결과(부호 있는 정수)", `${signed(out.result, 4)}`], ...flags]} />
    </Panel>
  );
}

// ─── 2. 곱셈기, 나눗셈기, 부스 알고리즘 ─────────────────────────────────────────

/** 레지스터의 값을 한 단계씩 표에 추가한다. */
function StepTableExperiment<Name extends string>({ title, options, note, formatLabel, extra }: { title: string; options: Record<Name, () => StepTable>; note: string; formatLabel?: (v: Name) => string; extra?: (name: Name) => ReactNode }) {
  const names = Object.keys(options) as Name[];
  const [name, setName] = useState(names[0]);
  const [shown, setShown] = useState(1);
  const table = options[name]();
  const done = shown >= table.rows.length;
  return (
    <Panel
      title={title}
      controls={
        <>
          <PresetButtons label="계산" options={names} value={name} onChange={(v) => { setName(v); setShown(1); }} formatLabel={formatLabel} />
          <div className="flex flex-wrap gap-1.5">
            <StepButtons onNext={() => setShown(shown + 1)} onReset={() => setShown(1)} done={done} />
            <SmallButton onClick={() => setShown(table.rows.length)} disabled={done}>끝까지 실행</SmallButton>
          </div>
        </>
      }
      note={note}
    >
      <div className="scroll-x">
        <table className="w-full text-center text-xs">
          <caption className="sr-only">단계마다의 레지스터 값</caption>
          <thead>
            <tr className={rowClass}>
              {["단계", "동작", ...table.columns].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}
            </tr>
          </thead>
          <tbody aria-live="polite">
            {table.rows.slice(0, shown).map((row, i) => (
              <tr key={i} className={rowClass} style={i === shown - 1 ? HIGHLIGHT : undefined}>
                <td className="px-1 py-1 font-semibold text-ink">{row.step}</td>
                <td className="px-1 py-1 text-left text-ink-secondary">{row.action}</td>
                {row.cells.map((c, k) => <td key={k} className="whitespace-nowrap px-1 py-1 font-mono tabular-nums text-ink">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-ink" aria-live="polite">{done ? <>결과: <span className="font-mono font-semibold">{table.result}</span></> : `남은 동작 ${table.rows.length - shown}개`}</p>
      {extra?.(name)}
    </Panel>
  );
}

const MULTIPLY = { "13 × 11": () => multiplySteps(13, 11), "15 × 15": () => multiplySteps(15, 15), "9 × 4": () => multiplySteps(9, 4), "7 ÷ 2": () => divideSteps(7, 2), "13 ÷ 3": () => divideSteps(13, 3) };

export const MultiplierExperiment = () => (
  <StepTableExperiment
    title="곱셈기와 나눗셈기의 레지스터"
    options={MULTIPLY}
    note="4비트 수의 계산이다. 색칠한 줄이 방금 실행한 동작이다. 곱셈에서는 이동할 때 자리올림이 곱의 상위 레지스터의 가장 높은 비트로 들어간다."
  />
);

const BOOTH: Record<string, [number, number]> = { "3 × 7": [3, 7], "5 × 6": [5, 6], "7 × (-3)": [7, -3], "6 × (-1)": [6, -1] };

export const BoothExperiment = () => (
  <StepTableExperiment
    title="부스 알고리즘의 레지스터"
    options={Object.fromEntries(Object.entries(BOOTH).map(([k, [a, b]]) => [k, () => boothSteps(a, b)])) as Record<string, () => StepTable>}
    note="4비트 부호 있는 수의 계산이다. 두 비트는 하위 레지스터의 0번 비트와 이전 비트를 이어 적은 것이다."
    extra={(name) => {
      const { operations } = boothSteps(...BOOTH[name]);
      return <Measurements values={[["승수", binary(BOOTH[name][1], 4)], ["덧셈과 뺄셈의 횟수", `${operations}번`], ["승수에서 1인 비트", `${[...binary(BOOTH[name][1], 4)].filter((c) => c === "1").length}개`]]} />;
    }}
  />
);

// ─── 3. IEEE 754 ──────────────────────────────────────────────────────────

const PART = { sign: colors.magenta, exponent: colors.orange, fraction: colors.blue };
const partOf = (bit: number) => (bit === 31 ? "sign" : bit > 22 ? "exponent" : "fraction") as keyof typeof PART;

/** -6.75를 저장한 32비트 */
export function FloatFormat() {
  const bits = binary(floatBits(-6.75), 32);
  const cell = 11.4;
  const x = (i: number) => 8 + i * cell;
  const group = (from: number, count: number, part: keyof typeof PART, title: string, value: string) => (
    <g key={title}>
      <path d={`M${x(from) + 1},62 v6 H${x(from + count) - 1} v-6`} fill="none" stroke={PART[part]} strokeWidth={1.4} />
      <text x={x(from + count / 2)} y={84} textAnchor={from ? "middle" : "start"} dx={from ? 0 : -cell / 2} fontSize="11.5" fontWeight="700" fill={ink}>{title}</text>
      <text x={x(from + count / 2)} y={101} textAnchor={from ? "middle" : "start"} dx={from ? 0 : -cell / 2} fontSize="11" fill={inkSecondary}>{value}</text>
    </g>
  );
  return (
    <DiagramFrame title="단정밀도 32비트의 구성" viewBox="0 0 382 112" minWidth={330} maxWidth={620} caption="-6.75를 저장한 비트다. 지수의 필드에는 실제 지수 2에 127을 더한 129를 저장하고, 가수의 필드에는 유효숫자에서 소수점 앞의 1을 뺀 부분을 저장한다.">
      {[...bits].map((b, i) => (
        <g key={i}>
          <rect x={x(i)} y={30} width={cell - 1} height={24} rx={2} fill={`color-mix(in srgb, ${PART[partOf(31 - i)]} 16%, ${cardBg})`} stroke={PART[partOf(31 - i)]} strokeWidth={0.8} />
          <text x={x(i) + cell / 2 - 0.5} y={46} textAnchor="middle" fontSize="11" fontWeight="600" fill={ink} style={{ fontFamily: "var(--font-mono, monospace)" }}>{b}</text>
        </g>
      ))}
      {([["31", 0.5], ["30~23", 5], ["22~0", 20.5]] as const).map(([label, at]) => <text key={label} x={x(at)} y={22} textAnchor="middle" fontSize="10" fill={inkSecondary}>{label}</text>)}
      {group(0, 1, "sign", "부호", "음수")}
      {group(1, 8, "exponent", "지수 8비트", "129 − 127 = 2")}
      {group(9, 23, "fraction", "가수 23비트", "유효숫자 1.1011 (십진수 1.6875)")}
    </DiagramFrame>
  );
}

/** 유효숫자가 3비트인 수가 수직선에 놓이는 위치 */
export function FloatSpacing() {
  const values = [0, 1, 2, 3].flatMap((e) => [4, 5, 6, 7].map((s) => ({ e, v: (s / 4) * 2 ** e }))).concat([{ e: 4, v: 16 }]);
  const palette = [colors.blue, colors.orange, colors.green, colors.violet, colors.magenta];
  const x = (v: number) => 14 + (v - 1) * 21.4;
  return (
    <DiagramFrame title="부동소수점 수의 간격" viewBox="0 0 350 104" {...NARROW} maxWidth={600} caption="유효숫자가 3비트인 수를 1부터 16까지 표시했다. 2의 거듭제곱을 지날 때마다 이웃한 두 수의 간격이 두 배가 된다.">
      <path d={`M8,46 H342`} stroke={inkMuted} strokeWidth={1.4} />
      {values.map(({ e, v }) => (
        <g key={v}>
          <path d={`M${x(v)},${v === 2 ** e ? 32 : 38} V54`} stroke={palette[e]} strokeWidth={v === 2 ** e ? 2.6 : 1.8} />
          {v === 2 ** e && <text x={x(v)} y={24} textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>{v}</text>}
        </g>
      ))}
      {[["0.25", 1.5], ["0.5", 3], ["1", 6], ["2", 12]].map(([label, v]) => <text key={label} x={x(Number(v))} y={72} textAnchor="middle" fontSize="10.5" fill={inkSecondary}>{label}</text>)}
      <text x={175} y={92} textAnchor="middle" fontSize="11" fill={inkSecondary}>구간 안에서 이웃한 두 수의 간격</text>
    </DiagramFrame>
  );
}

const FLOAT_PRESETS = new Map([["-6.75", 0xc0d80000], ["1", 0x3f800000], ["0.1", 0x3dcccccd], ["16777216", 0x4b800000], ["가장 큰 수", 0x7f7fffff], ["비정규수", 0x00000001], ["무한대", 0x7f800000], ["NaN", 0x7fc00000]]);

const exact = (x: number) => (Number.isNaN(x) ? "NaN" : x === Infinity ? "+∞" : x === -Infinity ? "−∞" : Object.is(x, -0) ? "-0" : String(x));

export function FloatExplorer() {
  const [bits, setBits] = useState(0xc0d80000);
  const f = floatFields(bits);
  const preset = [...FLOAT_PRESETS].find(([, stored]) => stored === bits)?.[0] ?? "";
  const toggle = (i: number) => setBits((bits ^ (1 << i)) >>> 0);
  const row = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, k) => from - k);
  const group = (title: string, from: number, to: number) => (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-semibold" style={{ color: PART[partOf(from)] }}>{title}</p>
      <div className="flex flex-wrap gap-[3px]">
        {row(from, to).map((i) => {
          const on = (bits >>> i) & 1;
          const color = PART[partOf(i)];
          return (
            <button
              key={i}
              type="button"
              aria-pressed={on === 1}
              aria-label={`${i}번 비트, 현재 ${on}`}
              onClick={() => toggle(i)}
              className="h-7 w-[22px] rounded border font-mono text-xs font-bold transition pointer-coarse:h-11 pointer-coarse:text-sm"
              style={on ? { background: color, borderColor: color, color: "#fff" } : { background: "var(--surface-card)", borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}
            >
              {on}
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <Panel
      title="단정밀도 32비트의 값 읽기"
      controls={<PresetButtons label="저장한 값" options={[...FLOAT_PRESETS.keys()]} value={preset} onChange={(v) => setBits(FLOAT_PRESETS.get(v) ?? 0)} />}
      note="비트를 누르면 0과 1이 바뀐다. 간격은 절댓값이 바로 다음으로 큰 수와의 차이다. 값은 십진수 17자리까지 표시한다."
    >
      <div className="flex flex-wrap gap-x-5 gap-y-3">
        {group("부호", 31, 31)}
        {group("지수 8비트", 30, 23)}
        {group("가수 23비트", 22, 0)}
      </div>
      <Measurements
        values={[
          ["종류", f.kind],
          ["지수 필드", String(f.exponent)],
          ["실제 지수", f.power === null ? "없음" : String(f.power)],
          ["유효숫자", f.significand === null ? "없음" : String(Number(f.significand.toPrecision(8)))],
          ["16진수", `0x${bits.toString(16).toUpperCase().padStart(8, "0")}`],
        ]}
      />
      <Measurements values={[["값", exact(f.value)], ["다음 수와의 간격", f.gap === null ? "없음" : String(Number(f.gap.toPrecision(4)))]]} />
    </Panel>
  );
}

// ─── 4. 부동소수점 덧셈 ─────────────────────────────────────────────────────

const ADDITIONS: Record<string, [SmallFloat, SmallFloat]> = {
  "10 + 3": [{ sign: 1, sig: 10, exp: 3 }, { sign: 1, sig: 12, exp: 1 }],
  "13 + 2.75": [{ sign: 1, sig: 13, exp: 3 }, { sign: 1, sig: 11, exp: 1 }],
  "16 + 1": [{ sign: 1, sig: 8, exp: 4 }, { sign: 1, sig: 8, exp: 0 }],
  "10 - 9": [{ sign: 1, sig: 10, exp: 3 }, { sign: -1, sig: 9, exp: 3 }],
};

export function FloatAdditionExperiment() {
  const names = Object.keys(ADDITIONS);
  const [name, setName] = useState(names[0]);
  const [shown, setShown] = useState(1);
  const [a, b] = ADDITIONS[name];
  const { steps, result, exact: truth } = addSmallFloats(a, b);
  const done = shown >= steps.length;
  return (
    <Panel
      title="부동소수점 덧셈의 네 단계"
      controls={
        <>
          <PresetButtons label="계산" options={names} value={name} onChange={(v) => { setName(v); setShown(1); }} />
          <StepButtons onNext={() => setShown(shown + 1)} onReset={() => setShown(1)} done={done} />
        </>
      }
      note="유효숫자를 4비트로 줄인 형식이다. 실제 단정밀도에서는 유효숫자가 24비트이고 계산하는 순서는 같다."
    >
      <ol className="space-y-2" aria-live="polite">
        {steps.slice(0, shown).map((s, i) => (
          <li key={s.title} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm" style={i === shown - 1 ? HIGHLIGHT : undefined}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <span className="text-xs font-semibold text-ink">{s.title}</span>
              <span className="grid justify-items-end font-mono tabular-nums text-ink">
                {s.lines.map((l, k) => <span key={k}>{l.text} × 2<sup>{l.exp}</sup></span>)}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">{s.note}</p>
          </li>
        ))}
      </ol>
      <Measurements values={[["정확한 합", String(truth)], ["저장한 결과", done ? String(result) : "계산 중"], ["오차", done ? String(result - truth) : "계산 중"]]} />
    </Panel>
  );
}
