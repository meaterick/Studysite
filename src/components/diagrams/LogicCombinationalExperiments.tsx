"use client";

import { useState } from "react";
import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { Measurements, PresetButtons, Slider } from "./controls";
import { CircuitExplorer, InputToggles, Panel, useInputs } from "./LogicCircuitExperiments";
import { wireColor } from "./LogicCircuitView";
import { SEGMENT_NAMES, addBits, bitsOf, hazardWaves, litSegments, signedValue, unsignedValue, type Bit } from "./logicSimulations";
import { WAVE_COLORS, Waveforms, type WaveRow } from "./Waveforms";

const minus = (value: number) => (value < 0 ? `−${-value}` : String(value));

/** 값을 적은 작은 네모. onClick이 있으면 눌러서 0과 1을 바꾼다. */
function BitCell({ x, y, value, label, onClick }: { x: number; y: number; value: Bit; label: string; onClick?: () => void }) {
  const press = onClick && {
    role: "button",
    tabIndex: 0,
    "aria-label": `${label}, 현재 ${value}`,
    className: "cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--series-blue)] [&:focus-visible>rect]:[stroke-width:3]",
    onClick,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      onClick();
    },
  };
  return (
    <g {...press}>
      <rect x={x - 11} y={y - 11} width={22} height={22} rx={5} fill={value ? colors.orange : cardBg} stroke={wireColor(value)} strokeWidth={1.5} />
      <text x={x} y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily={mono} fill={value ? "#fff" : ink}>{value}</text>
    </g>
  );
}

const Wire = ({ d, value }: { d: string; value: Bit }) => <path d={d} fill="none" stroke={wireColor(value)} strokeWidth={value ? 2.6 : 1.6} />;

function Name({ x, y, text, index }: { x: number; y: number; text: string; index?: number | string }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={ink}>
      {text}
      {index !== undefined && <tspan dy="2.5" fontSize="8.5">{index}</tspan>}
    </text>
  );
}

// ─── 1. 4비트 가감산기 ─────────────────────────────────────────────────────────

const COLUMN = 86;
const columnX = (i: number) => 84 + i * COLUMN;

function RippleGraphic({ a, b, subtract, withControl, onA, onB }: { a: number; b: number; subtract: boolean; withControl: boolean; onA?: (bit: number) => void; onB?: (bit: number) => void }) {
  const result = addBits(a, b, 4, subtract);
  const rawB = bitsOf(b, 4);
  const sub: Bit = subtract ? 1 : 0;
  const boxTop = withControl ? 116 : 78;
  const mid = boxTop + 20;
  const right = columnX(3) + 46;
  return (
    <g>
      {withControl && (
        <>
          <Wire value={sub} d={`M${right + 16},62 H${columnX(0) + 32}`} />
          <Wire value={sub} d={`M${right + 2},62 V${mid} H${columnX(3) + 26}`} />
          <circle cx={right + 2} cy={62} r={3} fill={wireColor(sub)} />
          <text x={right + 20} y={66} fontSize="11" fontWeight="700" fontFamily={mono} fill={ink}>M={sub}</text>
        </>
      )}
      {!withControl && <><Wire value={0} d={`M${right},${mid} H${columnX(3) + 26}`} /><text x={right + 4} y={mid + 4} fontSize="11" fontFamily={mono} fill={ink}>0</text></>}
      {result.columns.map((c, i) => {
        const x = columnX(i);
        const bit = 3 - i;
        return (
          <g key={bit}>
            <Name x={x - 14} y={11} text="A" index={bit} />
            <Name x={x + 14} y={11} text="B" index={bit} />
            <Wire value={c.a} d={`M${x - 14},38 V${boxTop}`} />
            <Wire value={rawB[i]} d={`M${x + 14},38 V${withControl ? 74 : boxTop}`} />
            {withControl && (
              <>
                <Wire value={sub} d={`M${x + 32},62 V84 H${x + 24}`} />
                {i > 0 && <circle cx={x + 32} cy={62} r={2.6} fill={wireColor(sub)} />}
                <Wire value={c.b} d={`M${x + 14},94 V${boxTop}`} />
                <circle cx={x + 14} cy={84} r={10} fill={cardBg} stroke={ink} strokeWidth={1.6} />
                <path d={`M${x + 8},84 H${x + 20} M${x + 14},78 V90`} stroke={ink} strokeWidth={1.5} />
              </>
            )}
            <BitCell x={x - 14} y={27} value={c.a} label={`A의 ${bit}번 비트`} onClick={onA && (() => onA(bit))} />
            <BitCell x={x + 14} y={27} value={rawB[i]} label={`B의 ${bit}번 비트`} onClick={onB && (() => onB(bit))} />
            <rect x={x - 26} y={boxTop} width={52} height={40} rx={7} fill={card2Bg} stroke={ink} strokeWidth={1.6} />
            <text x={x} y={mid + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>FA</text>
            <Wire value={c.carryOut} d={`M${x - 26},${mid} H${i === 0 ? x - 48 : columnX(i - 1) + 26}`} />
            <text x={i === 0 ? x - 56 : x - 43} y={i === 0 ? mid + 4.5 : mid - 6} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily={mono} fill={c.carryOut ? colors.orange : inkSecondary}>{c.carryOut}</text>
            {i === 0 && <Name x={x - 56} y={mid - 12} text="C" index={4} />}
            <Wire value={c.sum} d={`M${x},${boxTop + 40} V${boxTop + 58}`} />
            <BitCell x={x} y={boxTop + 69} value={c.sum} label={`S의 ${bit}번 비트`} />
            <Name x={x} y={boxTop + 94} text="S" index={bit} />
          </g>
        );
      })}
    </g>
  );
}

export const RippleAdderDiagram = () => (
  <DiagramFrame title="4비트 리플 캐리 가산기: 6 + 3" viewBox="0 0 410 182" minWidth={300} maxWidth={560} caption="FA는 전가산기다. 각 자리의 자리올림이 왼쪽 전가산기의 입력이 된다. 0번 자리에서 시작한 계산이 3번 자리까지 차례로 전달된다.">
    <RippleGraphic a={6} b={3} subtract={false} withControl={false} />
  </DiagramFrame>
);

export function AdderSubtractorExperiment() {
  const [a, setA] = useState(6);
  const [b, setB] = useState(3);
  const [mode, setMode] = useState<"덧셈(M = 0)" | "뺄셈(M = 1)">("덧셈(M = 0)");
  const subtract = mode === "뺄셈(M = 1)";
  const r = addBits(a, b, 4, subtract);
  const sign = subtract ? "−" : "+";
  return (
    <Panel
      title="4비트 가감산기의 신호 관찰하기"
      controls={
        <>
          <PresetButtons label="연산" options={["덧셈(M = 0)", "뺄셈(M = 1)"] as const} value={mode} onChange={setMode} />
          <Slider label="A" value={a} min={0} max={15} step={1} onChange={setA} format={(v) => `${v} (${minus(signedValue(bitsOf(v, 4)))})`} />
          <Slider label="B" value={b} min={0} max={15} step={1} onChange={setB} format={(v) => `${v} (${minus(signedValue(bitsOf(v, 4)))})`} />
        </>
      }
      note="A와 B의 비트를 직접 눌러도 값이 바뀐다. ⊕는 XOR 게이트이고 M이 1이면 B의 비트를 모두 반대로 바꾼다. M은 0번 자리의 자리올림 입력에도 연결된다. 괄호 안은 부호 있는 수로 읽은 값이다."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 430 222" role="group" aria-label="4비트 가감산기" className="mx-auto block w-full" style={{ minWidth: 330, maxWidth: 580 }}>
          <RippleGraphic a={a} b={b} subtract={subtract} withControl onA={(bit) => setA(a ^ (1 << bit))} onB={(bit) => setB(b ^ (1 << bit))} />
        </svg>
      </div>
      <Measurements
        values={[
          ["부호 없는 수", `${a} ${sign} ${b} → ${r.unsigned}`],
          ["부호 있는 수", `${minus(signedValue(bitsOf(a, 4)))} ${sign} (${minus(signedValue(bitsOf(b, 4)))}) → ${minus(r.signed)}`],
          ["C (자리올림)", String(r.carry)],
          ["V (오버플로)", String(r.overflow)],
          ["Z (결과가 0)", r.unsigned === 0 ? "1" : "0"],
          ["N (부호 비트)", String(r.bits[0])],
        ]}
      />
    </Panel>
  );
}

// ─── 2. 디코더와 7세그먼트 ─────────────────────────────────────────────────────

export const DecoderExperiment = () => (
  <CircuitExplorer
    title="2:4 디코더의 출력"
    circuits={{ "2:4 디코더": "decoder" }}
    note="입력 조합마다 출력 하나만 1이다. 주황색 굵은 선은 값이 1인 전선이다. 진리표에서 색칠한 줄이 지금 입력에 해당한다."
  />
);

const SEGMENT_SHAPES: Record<string, { points: string; x: number; y: number }> = {
  a: { points: "26,8 86,8 78,20 34,20", x: 56, y: 4 },
  b: { points: "90,12 90,64 84,70 78,64 78,24", x: 100, y: 44 },
  c: { points: "84,74 90,80 90,132 78,120 78,80", x: 100, y: 108 },
  d: { points: "34,124 78,124 86,136 26,136", x: 56, y: 149 },
  e: { points: "28,74 34,80 34,120 22,132 22,80", x: 12, y: 108 },
  f: { points: "22,12 34,24 34,64 28,70 22,64", x: 12, y: 44 },
  g: { points: "32,72 38,66 74,66 80,72 74,78 38,78", x: 56, y: 76 },
};

export function SevenSegmentExperiment() {
  const names = ["A", "B", "C", "D"];
  const [values, toggle] = useInputs(names, { A: 0, B: 0, C: 1, D: 0 });
  const value = unsignedValue(names.map((n) => values[n]));
  const lit = litSegments(value);
  return (
    <Panel
      title="네 비트 입력과 7세그먼트 표시 장치"
      controls={<InputToggles names={names} values={values} onToggle={toggle} />}
      note="선분의 이름은 맨 위부터 시계 방향으로 a, b, c, d, e, f이고 가운데가 g다. 십진수 한 자리만 표시하므로 10부터 15까지는 모든 선분을 끈다."
    >
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        <svg viewBox="0 0 112 156" role="img" aria-label={value < 10 ? `숫자 ${value}, 켜진 선분 ${[...lit].join(", ")}` : "표시할 숫자가 없어 모두 꺼짐"} className="w-32">
          {SEGMENT_NAMES.map((name) => {
            const on = lit.includes(name);
            return (
              <g key={name}>
                <polygon points={SEGMENT_SHAPES[name].points} fill={on ? colors.orange : gridline} />
                <text x={SEGMENT_SHAPES[name].x} y={SEGMENT_SHAPES[name].y + (name === "a" ? 1 : 0)} textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily={mono} fill={name === "g" ? (on ? "#fff" : inkMuted) : inkMuted}>{name}</text>
              </g>
            );
          })}
        </svg>
        <table className="text-center font-mono text-sm tabular-nums">
          <caption className="sr-only">선분의 출력</caption>
          <thead><tr>{SEGMENT_NAMES.map((n) => <th key={n} scope="col" className="px-2 py-1 font-semibold text-ink-muted">{n}</th>)}</tr></thead>
          <tbody><tr>{SEGMENT_NAMES.map((n) => <td key={n} className="px-2 py-1 font-bold" style={{ color: lit.includes(n) ? colors.orange : inkMuted }}>{lit.includes(n) ? 1 : 0}</td>)}</tr></tbody>
        </table>
      </div>
      <Measurements values={[["입력 ABCD", names.map((n) => values[n]).join("")], ["숫자", value < 10 ? String(value) : `${value}(입력되지 않는 값)`], ["켜진 선분의 수", `${lit.length}개`]]} />
    </Panel>
  );
}

// ─── 3. 4:1 멀티플렉서 ─────────────────────────────────────────────────────────

const MUX_PRESETS = { "교대로 0과 1": [0, 1, 0, 1], AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0], NAND: [1, 1, 1, 0] } satisfies Record<string, Bit[]>;
type MuxPreset = keyof typeof MUX_PRESETS;

function MuxGraphic({ data, select, onData, onSelect }: { data: Bit[]; select: number; onData?: (i: number) => void; onSelect?: (bit: number) => void }) {
  const y = (i: number) => 32 + i * 42;
  const out = data[select];
  const s = bitsOf(select, 2);
  return (
    <g>
      <path d="M130,8 L222,44 V146 L130,182 Z" fill={card2Bg} stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
      {data.map((v, i) => {
        const chosen = i === select;
        return (
          <g key={i}>
            <Name x={18} y={y(i) + 4} text="D" index={i} />
            <Wire value={v} d={`M55,${y(i)} H130`} />
            <path d={`M130,${y(i)} L222,95`} stroke={chosen ? wireColor(v) : gridline} strokeWidth={chosen ? 3 : 1} strokeDasharray={chosen ? undefined : "3 3"} />
            <text x={138} y={y(i) - 6} fontSize="10.5" fontWeight={chosen ? 700 : 400} fontFamily={mono} fill={chosen ? ink : inkMuted}>{bitsOf(i, 2).join("")}</text>
            <BitCell x={44} y={y(i)} value={v} label={`데이터 입력 D${i}`} onClick={onData && (() => onData(i))} />
          </g>
        );
      })}
      <Wire value={out} d="M222,95 H290" />
      <BitCell x={301} y={95} value={out} label="출력 Y" />
      <Name x={326} y={99} text="Y" />
      {s.map((v, i) => {
        const x = 160 + i * 36;
        return (
          <g key={i}>
            <Wire value={v} d={`M${x},${182 - (x - 130) * 0.39} V200`} />
            <BitCell x={x} y={211} value={v} label={`선택 입력 S${1 - i}`} onClick={onSelect && (() => onSelect(1 - i))} />
            <Name x={x} y={236} text="S" index={1 - i} />
          </g>
        );
      })}
    </g>
  );
}

export const MuxDiagram = () => (
  <DiagramFrame title="4:1 멀티플렉서" viewBox="0 0 345 242" minWidth={250} maxWidth={420} caption="선택 입력이 10이므로 데이터 입력 가운데 D2가 출력으로 연결된다. 나머지 데이터 입력은 출력에 영향을 주지 않는다.">
    <MuxGraphic data={[0, 0, 1, 0]} select={2} />
  </DiagramFrame>
);

export function MuxExperiment() {
  const [data, setData] = useState<Bit[]>(MUX_PRESETS["교대로 0과 1"]);
  const [select, setSelect] = useState(2);
  const options = Object.keys(MUX_PRESETS) as MuxPreset[];
  const current = options.find((k) => MUX_PRESETS[k].join() === data.join());
  return (
    <Panel
      title="선택 입력으로 데이터 고르기"
      controls={<PresetButtons<string> label="데이터 입력 D0 D1 D2 D3" options={options} value={current ?? ""} onChange={(k) => setData(MUX_PRESETS[k as MuxPreset])} formatLabel={(k) => `${k} (${MUX_PRESETS[k as MuxPreset].join("")})`} />}
      note="네모를 누르면 0과 1이 바뀐다. 굵은 선은 선택된 데이터 입력이 출력으로 연결된 경로다."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 345 242" role="group" aria-label="4:1 멀티플렉서" className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 420 }}>
          <MuxGraphic data={data} select={select} onData={(i) => setData(data.map((v, k) => (k === i ? 1 - v : v)) as Bit[])} onSelect={(bit) => setSelect(select ^ (1 << bit))} />
        </svg>
      </div>
      <Measurements values={[["선택 입력 S1 S0", bitsOf(select, 2).join("")], ["선택된 데이터 입력", `D${select}`], ["출력 Y", String(data[select])]]} />
    </Panel>
  );
}

// ─── 4. 전파 지연과 해저드 ─────────────────────────────────────────────────────

export function HazardExperiment() {
  const [notDelay, setNotDelay] = useState(2);
  const [change, setChange] = useState<"1에서 0으로" | "0에서 1로">("1에서 0으로");
  const [term, setTerm] = useState<"넣지 않음" | "A·C를 더함">("넣지 않음");
  const consensus = term === "A·C를 더함";
  const waves = hazardWaves({ notDelay, consensus, rising: change === "0에서 1로" });
  const zero = waves.Y.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  const rows: WaveRow[] = [
    { id: "B", label: "B", values: waves.B, color: WAVE_COLORS.input },
    { id: "n", label: "B̅", values: waves.n },
    { id: "g1", label: "A·B̅", values: waves.g1 },
    { id: "g2", label: "B·C", values: waves.g2 },
    ...(consensus ? [{ id: "g3", label: "A·C", values: waves.g3 }] : []),
    { id: "Y", label: "Y", values: waves.Y, color: WAVE_COLORS.output },
  ];
  return (
    <Panel
      title="게이트의 지연이 만드는 짧은 출력 변화"
      controls={
        <>
          <PresetButtons label="B의 변화 (A = C = 1)" options={["1에서 0으로", "0에서 1로"] as const} value={change} onChange={setChange} />
          <PresetButtons label="더하는 항" options={["넣지 않음", "A·C를 더함"] as const} value={term} onChange={setTerm} />
          <Slider label="NOT의 지연" value={notDelay} min={1} max={4} step={1} onChange={setNotDelay} format={(v) => `${v} ns`} />
        </>
      }
      note="AND와 OR의 지연은 2 ns다. 가로축은 시간이고 숫자의 단위는 ns다. 붉은 구간에서는 Y가 잠시 0이 된다."
    >
      <Waveforms
        label="입력 B가 바뀔 때의 파형"
        rows={rows}
        slot={20}
        guides={[3]}
        ticks={[0, 3, 6, 9, 12, 15].map((t) => ({ at: t, text: String(t) }))}
        bands={zero.length ? [{ row: "Y", from: zero[0], to: zero.at(-1)! + 1, color: colors.red }] : []}
      />
      <Measurements values={[["Y가 0이 된 시간", zero.length ? `${zero.length} ns (${zero[0]} ns부터 ${zero.at(-1)! + 1} ns까지)` : "없음"], ["진리표의 출력", "바뀌기 전 1, 바뀐 뒤 1"]]} />
    </Panel>
  );
}

