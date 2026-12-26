"use client";

import { useState } from "react";
import DiagramFrame, { card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { Measurements, PresetButtons, Slider, rowClass, thClass } from "./controls";
import { InputToggles, Panel } from "./LogicCircuitExperiments";
import { GateShape, wireColor } from "./LogicCircuitView";
import { unsignedValue, type Bit } from "./logicSimulations";
import {
  FLIP_FLOP_INPUTS,
  FLOP_TIMING,
  counterValues,
  dFlipFlopWave,
  dLatchWave,
  flipFlopAction,
  flipFlopNext,
  shiftStep,
  srLatch,
  timingCheck,
  type FlipFlopType,
  type LatchState,
  type ShiftMode,
} from "./logicSequential";
import { WAVE_COLORS, Waveforms, type WaveRow } from "./Waveforms";

const line = (value: Bit | null) => ({ stroke: value === null ? inkMuted : wireColor(value), strokeWidth: value ? 2.6 : 1.6, fill: "none", strokeDasharray: value === null ? "4 3" : undefined });

function Cell({ x, y, value, name, side = "start" }: { x: number; y: number; value: Bit | null; name: string; side?: "start" | "end" }) {
  return (
    <g>
      <rect x={x} y={y - 11} width={22} height={22} rx={5} fill={value ? colors.orange : cardBg} stroke={value === null ? inkMuted : wireColor(value)} strokeWidth={1.5} />
      <text x={x + 11} y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily={mono} fill={value ? "#fff" : ink}>{value ?? "?"}</text>
      <text x={side === "start" ? x + 28 : x - 6} y={y + 4.5} textAnchor={side} fontSize="13" fontWeight="700" fill={ink}>{name}</text>
    </g>
  );
}

// ─── 1. SR 래치 ───────────────────────────────────────────────────────────────

function SrLatchGraphic({ s, r, state }: { s: Bit; r: Bit; state: LatchState }) {
  const { q, nq } = state;
  return (
    <g>
      <path d="M52,40.5 H154" {...line(r)} />
      <path d="M52,129.5 H154" {...line(s)} />
      <path d="M196,48 H284" {...line(q)} />
      <path d="M196,122 H284" {...line(nq)} />
      <path d="M232,48 V72 L124,98 V114.5 H154" {...line(q)} />
      <path d="M232,122 V98 L124,72 V55.5 H154" {...line(nq)} />
      <circle cx={232} cy={48} r={3} fill={line(q).stroke} />
      <circle cx={232} cy={122} r={3} fill={line(nq).stroke} />
      <GateShape gate={{ type: "NOR", x: 150, y: 48, inputs: [0, 0] }} />
      <GateShape gate={{ type: "NOR", x: 150, y: 122, inputs: [0, 0] }} />
      <Cell x={30} y={40.5} value={r} name="R" side="end" />
      <Cell x={30} y={129.5} value={s} name="S" side="end" />
      <Cell x={284} y={48} value={q} name="Q" />
      <Cell x={284} y={122} value={nq} name="Q̅" />
    </g>
  );
}

export const SrLatchDiagram = () => (
  <DiagramFrame title="NOR 게이트로 만든 SR 래치" viewBox="0 0 335 168" minWidth={250} maxWidth={430} caption="두 NOR의 출력이 서로의 입력으로 연결된다. 두 입력이 모두 0인데도 Q는 1을 유지한다. 바로 전에 S가 1이었기 때문이다.">
    <SrLatchGraphic s={0} r={0} state={{ q: 1, nq: 0 }} />
  </DiagramFrame>
);

const SR_INPUTS = { "S=0, R=0": [0, 0], "S=1, R=0": [1, 0], "S=0, R=1": [0, 1], "S=1, R=1": [1, 1] } satisfies Record<string, [Bit, Bit]>;
type SrInput = keyof typeof SR_INPUTS;
const srAction = (s: Bit, r: Bit, q: Bit | null) => (s && r ? "사용하지 않는 입력" : s ? "1 저장" : r ? "0 저장" : q === null ? "결과를 정할 수 없음" : "유지");

export function SrLatchExperiment() {
  const [input, setInput] = useState<SrInput>("S=0, R=0");
  const [state, setState] = useState<LatchState>({ q: 0, nq: 1 });
  const [log, setLog] = useState<{ s: Bit; r: Bit; q: Bit | null; nq: Bit | null }[]>([{ s: 0, r: 0, q: 0, nq: 1 }]);
  const [s, r] = SR_INPUTS[input];
  const apply = (next: SrInput) => {
    const [ns, nr] = SR_INPUTS[next];
    const result = srLatch(state, ns, nr);
    setInput(next);
    setState(result);
    setLog([...log.slice(-5), { s: ns, r: nr, ...result }]);
  };
  return (
    <Panel
      title="SR 래치에 1비트 저장하기"
      controls={<PresetButtons label="입력" options={Object.keys(SR_INPUTS) as SrInput[]} value={input} onChange={apply} />}
      note="표의 아래쪽이 가장 최근의 입력이다. 같은 입력 S=0, R=0에서도 바로 전에 무엇을 저장했는지에 따라 Q가 다르다."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 335 168" role="img" aria-label={`S ${s}, R ${r}, Q ${state.q ?? "정해지지 않음"}`} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 430 }}>
          <SrLatchGraphic s={s} r={r} state={state} />
        </svg>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">입력 기록</caption>
          <thead><tr className={rowClass}>{["S", "R", "Q", "Q̅", "동작"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {log.map((v, i) => (
              <tr key={i} className={rowClass} style={i === log.length - 1 ? { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" } : undefined}>
                <td className="px-2 py-1">{v.s}</td>
                <td className="px-2 py-1">{v.r}</td>
                <td className="px-2 py-1 font-bold">{v.q ?? "?"}</td>
                <td className="px-2 py-1">{v.nq ?? "?"}</td>
                <td className="px-2 py-1 font-sans">{srAction(v.s, v.r, v.q)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 2. 래치와 플립플롭의 파형 ──────────────────────────────────────────────────

const PERIOD = 4;
const clockWave = (cycles: number): Bit[] => Array.from({ length: cycles * PERIOD }, (_, i) => (i % PERIOD < PERIOD / 2 ? 0 : 1));
const risingEdges = (cycles: number) => Array.from({ length: cycles }, (_, i) => i * PERIOD + PERIOD / 2);
const FIRST_D: Bit[] = [0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1];

export function LatchFlipFlopExperiment() {
  const [d, setD] = useState<Bit[]>(FIRST_D);
  const clock = clockWave(5);
  const latch = dLatchWave(d, clock);
  const flop = dFlipFlopWave(d, clock);
  const changes = (wave: Bit[]) => wave.filter((v, i) => i > 0 && v !== wave[i - 1]).length;
  return (
    <Panel
      title="같은 입력을 받은 래치와 플립플롭"
      controls={<PresetButtons<string> label="입력 D 불러오기" options={["처음 예", "클록이 1일 때만 변화", "계속 1"]} value={d.join() === FIRST_D.join() ? "처음 예" : ""} onChange={(k) => setD(k === "처음 예" ? FIRST_D : k === "계속 1" ? FIRST_D.map(() => 1) : ([0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0] as Bit[]))} />}
      note="D의 파형을 누르면 그 구간의 값이 바뀐다. 세로 점선은 클록이 0에서 1로 바뀌는 순간이다. 플립플롭은 점선 바로 앞의 D를 저장한다."
    >
      <Waveforms
        label="래치와 플립플롭의 파형"
        slot={18}
        left={74}
        guides={risingEdges(5)}
        rows={[
          { id: "clk", label: "CLK", values: clock, color: WAVE_COLORS.clock },
          { id: "d", label: "D", values: d, color: WAVE_COLORS.input, onToggle: (i) => setD(d.map((v, k) => (k === i ? 1 - v : v)) as Bit[]) },
          { id: "latch", label: "래치 Q", values: latch },
          { id: "ff", label: "플립플롭 Q", values: flop, color: WAVE_COLORS.output },
        ]}
      />
      <Measurements values={[["래치의 출력이 바뀐 횟수", `${changes(latch)}번`], ["플립플롭의 출력이 바뀐 횟수", `${changes(flop)}번`], ["상승 에지의 수", "5번"]]} />
    </Panel>
  );
}

/** 저장 장치 하나를 나타내는 네모. 왼쪽에 D와 클록, 오른쪽에 Q가 있다. */
function StorageBox({ x, y, title, clock = "edge", width = 62 }: { x: number; y: number; title?: string; clock?: "edge" | "level"; width?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={60} rx={6} fill={card2Bg} stroke={ink} strokeWidth={1.7} />
      <text x={x + 9} y={y + 20} fontSize="12" fontWeight="700" fill={ink}>D</text>
      <text x={x + width - 9} y={y + 20} textAnchor="end" fontSize="12" fontWeight="700" fill={ink}>Q</text>
      {clock === "edge" ? <path d={`M${x},${y + 37} L${x + 10},${y + 43} L${x},${y + 49}`} fill="none" stroke={ink} strokeWidth={1.5} /> : <text x={x + 9} y={y + 47} fontSize="12" fontWeight="700" fill={ink}>E</text>}
      {title && <text x={x + width / 2} y={y - 7} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={inkSecondary}>{title}</text>}
    </g>
  );
}

const plain = { stroke: inkSecondary, strokeWidth: 1.6, fill: "none" } as const;

export const MasterSlaveDiagram = () => (
  <DiagramFrame title="D 래치 두 개로 만든 D 플립플롭" viewBox="0 0 345 176" minWidth={260} maxWidth={470} caption="CLK가 0이면 첫째 래치가 D를 받아들이고, CLK가 1이면 둘째 래치가 그 값을 출력한다. 두 래치가 동시에 입력을 받아들이는 때는 없다.">
    <path d="M38,56 H78 M140,56 H200 M262,56 H306" {...plain} />
    <path d="M38,140 H180 V83 H200 M56,140 V83 H60 M76,83 H78" {...plain} />
    <circle cx={56} cy={140} r={3} fill={inkSecondary} />
    <path d="M58,75 L69,83 L58,91 Z" fill={cardBg} stroke={ink} strokeWidth={1.5} />
    <circle cx={72.5} cy={83} r={3.2} fill={cardBg} stroke={ink} strokeWidth={1.4} />
    <StorageBox x={78} y={40} title="첫째 래치" clock="level" />
    <StorageBox x={200} y={40} title="둘째 래치" clock="level" />
    <text x={30} y={60} textAnchor="end" fontSize="13" fontWeight="700" fill={ink}>D</text>
    <text x={32} y={144} textAnchor="end" fontSize="12" fontWeight="700" fill={ink}>CLK</text>
    <text x={170} y={49} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={inkSecondary}>M</text>
    <text x={314} y={60} fontSize="13" fontWeight="700" fill={ink}>Q</text>
  </DiagramFrame>
);

// ─── 3. 플립플롭의 종류 ─────────────────────────────────────────────────────────

const CYCLES = 7;
const FIRST_INPUTS: Record<FlipFlopType, Bit[][]> = {
  D: [[1, 1, 0, 1, 0, 0, 1]],
  T: [[1, 0, 1, 1, 0, 1, 1]],
  JK: [[1, 0, 0, 1, 1, 0, 1], [0, 0, 1, 1, 1, 1, 0]],
};

export function FlipFlopTypesExperiment() {
  const [type, setType] = useState<FlipFlopType>("JK");
  const [inputs, setInputs] = useState(FIRST_INPUTS);
  const names = FLIP_FLOP_INPUTS[type];
  const values = inputs[type];
  const states: Bit[] = [0];
  for (let c = 0; c < CYCLES; c++) states.push(flipFlopNext(type, states[c], values.map((v) => v[c])));
  const clock = clockWave(CYCLES);
  const q = clock.map((_, i) => states[Math.floor((i + PERIOD / 2) / PERIOD)]);
  const rows: WaveRow[] = [
    { id: "clk", label: "CLK", values: clock, color: WAVE_COLORS.clock },
    ...names.map((name, k) => ({
      id: name,
      label: name,
      values: clock.map((_, i) => values[k][Math.floor(i / PERIOD)]),
      color: WAVE_COLORS.input,
      onToggle: (slot: number) => {
        const cycle = Math.floor(slot / PERIOD);
        setInputs({ ...inputs, [type]: values.map((v, j) => (j === k ? v.map((b, c) => (c === cycle ? 1 - b : b)) : v)) as Bit[][] });
      },
    })),
    { id: "q", label: "Q", values: q, color: WAVE_COLORS.output },
  ];
  return (
    <Panel title="플립플롭의 종류와 출력" controls={<PresetButtons label="종류" options={["D", "T", "JK"] as const} value={type} onChange={setType} formatLabel={(t) => `${t} 플립플롭`} />} note="입력의 파형을 누르면 그 클록 주기의 값이 바뀐다. 점선은 상승 에지이고, Q는 상승 에지에서만 바뀐다. Q는 0에서 시작한다.">
      <Waveforms label={`${type} 플립플롭의 파형`} slot={14} left={46} rows={rows} guides={risingEdges(CYCLES)} ticks={risingEdges(CYCLES).map((at, i) => ({ at, text: String(i + 1) }))} />
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">상승 에지마다의 동작</caption>
          <thead><tr className={rowClass}>{["에지", ...names, "이전 Q", "동작", "다음 Q"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: CYCLES }, (_, c) => (
              <tr key={c} className={rowClass}>
                <td className="px-2 py-1 text-ink-muted">{c + 1}</td>
                {values.map((v, k) => <td key={k} className="px-2 py-1">{v[c]}</td>)}
                <td className="px-2 py-1">{states[c]}</td>
                <td className="px-2 py-1 font-sans">{flipFlopAction(type, values.map((v) => v[c]))}</td>
                <td className="px-2 py-1 font-bold" style={states[c + 1] !== states[c] ? { color: colors.orange } : undefined}>{states[c + 1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 4. 레지스터와 시프트 레지스터 ───────────────────────────────────────────────

/** 네모 네 개를 놓는 가로 위치. 레지스터는 입력과 출력의 이름을 모두 적으므로 간격이 더 넓다. */
const registerX = (i: number) => 52 + i * 108;
const shiftX = (i: number) => 52 + i * 88;

export const RegisterDiagram = () => (
  <DiagramFrame title="4비트 레지스터" viewBox="0 0 462 168" minWidth={280} maxWidth={560} caption="플립플롭 네 개가 같은 클록을 사용한다. 상승 에지에서 네 비트를 동시에 저장한다.">
    <path d={`M32,146 H${registerX(3) - 14}`} {...plain} />
    <text x={28} y={150} textAnchor="end" fontSize="11.5" fontWeight="700" fill={ink}>CLK</text>
    {[3, 2, 1, 0].map((bit, i) => {
      const x = registerX(i);
      return (
        <g key={bit}>
          <path d={`M${x - 14},24 V56 H${x} M${x - 14},146 V83 H${x} M${x + 62},56 H${x + 72} V24`} {...plain} />
          {i < 3 && <circle cx={x - 14} cy={146} r={3} fill={inkSecondary} />}
          <StorageBox x={x} y={40} />
          <text x={x - 14} y={18} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>D<tspan dy="2.5" fontSize="9">{bit}</tspan></text>
          <text x={x + 72} y={18} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>Q<tspan dy="2.5" fontSize="9">{bit}</tspan></text>
        </g>
      );
    })}
  </DiagramFrame>
);

export const ShiftRegisterDiagram = () => (
  <DiagramFrame title="오른쪽으로 이동하는 4비트 시프트 레지스터" viewBox="0 0 424 168" minWidth={290} maxWidth={520} caption="각 플립플롭의 출력이 오른쪽 플립플롭의 입력이다. 상승 에지마다 모든 비트가 한 칸씩 오른쪽으로 옮겨진다.">
    <path d={`M32,146 H${shiftX(3) - 14}`} {...plain} />
    <text x={28} y={150} textAnchor="end" fontSize="11.5" fontWeight="700" fill={ink}>CLK</text>
    <text x={14} y={46} fontSize="11" fontWeight="600" fill={inkSecondary}>입력</text>
    <text x={418} y={46} textAnchor="end" fontSize="11" fontWeight="600" fill={inkSecondary}>출력</text>
    {[3, 2, 1, 0].map((bit, i) => {
      const x = shiftX(i);
      return (
        <g key={bit}>
          <path d={`M${i === 0 ? 14 : x - 26},56 H${x} M${x - 14},146 V83 H${x} M${x + 62},56 H${i === 3 ? x + 102 : x + 62} M${x + 74},56 V24`} {...plain} />
          <circle cx={x + 74} cy={56} r={3} fill={inkSecondary} />
          {i < 3 && <circle cx={x - 14} cy={146} r={3} fill={inkSecondary} />}
          <StorageBox x={x} y={40} />
          <text x={x + 74} y={18} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>Q<tspan dy="2.5" fontSize="9">{bit}</tspan></text>
        </g>
      );
    })}
  </DiagramFrame>
);

const MODES: readonly ShiftMode[] = ["오른쪽 이동", "왼쪽 이동", "병렬 저장", "유지"];
const PARALLEL_NAMES = ["D3", "D2", "D1", "D0"];

export function ShiftRegisterExperiment() {
  const [mode, setMode] = useState<ShiftMode>("병렬 저장");
  const [serial, setSerial] = useState<Bit>(0);
  const [parallel, setParallel] = useState<Bit[]>([1, 0, 1, 1]);
  const start = { bits: [0, 0, 0, 0] as Bit[], out: null as Bit | null, action: "처음 상태" };
  const [log, setLog] = useState([start]);
  const current = log.at(-1)!;
  const moving = mode === "오른쪽 이동" || mode === "왼쪽 이동";
  return (
    <Panel
      title="클록마다 이동하는 비트 관찰하기"
      controls={
        <>
          <PresetButtons label="동작" options={MODES} value={mode} onChange={setMode} />
          {moving && <InputToggles names={["SI"]} values={{ SI: serial }} onToggle={() => setSerial((1 - serial) as Bit)} />}
          {mode === "병렬 저장" && <InputToggles names={PARALLEL_NAMES} values={Object.fromEntries(PARALLEL_NAMES.map((n, i) => [n, parallel[i]]))} onToggle={(n) => setParallel(parallel.map((v, i) => (PARALLEL_NAMES[i] === n ? 1 - v : v)) as Bit[])} />}
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = shiftStep(current.bits, mode, serial, parallel);
                setLog([...log.slice(-7), { ...next, action: moving ? `${mode} (SI = ${serial})` : mode }]);
              }}
              className="rounded-md border border-[var(--border-hairline)] bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[var(--border-strong)]"
            >
              클록 1번
            </button>
            <button type="button" onClick={() => setLog([start])} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted underline-offset-2 hover:underline">처음부터</button>
          </div>
        </>
      }
      note="SI는 이동할 때 새로 들어오는 비트다. 표의 마지막 줄이 현재 상태다. 나간 비트는 레지스터의 끝에서 밖으로 나온 값이다."
    >
      <div className="flex justify-center gap-2" aria-hidden="true">
        {current.bits.map((v, i) => (
          <div key={i} className="text-center">
            <p className="font-mono text-[11px] text-ink-muted">Q{3 - i}</p>
            <p className="mt-1 flex h-11 w-11 items-center justify-center rounded-lg border-2 font-mono text-lg font-bold" style={v ? { background: colors.orange, borderColor: colors.orange, color: "#fff" } : { borderColor: "var(--border-strong)", color: "var(--text-primary)" }}>{v}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums" aria-live="polite">
          <caption className="sr-only">클록마다의 상태</caption>
          <thead><tr className={rowClass}>{["동작", "Q3 Q2 Q1 Q0", "십진수", "나간 비트"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {log.map((v, i) => (
              <tr key={i} className={rowClass} style={i === log.length - 1 ? { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" } : undefined}>
                <td className="px-2 py-1 font-sans">{v.action}</td>
                <td className="px-2 py-1 font-bold">{v.bits.join(" ")}</td>
                <td className="px-2 py-1">{unsignedValue(v.bits)}</td>
                <td className="px-2 py-1">{v.out ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 5. 카운터 ─────────────────────────────────────────────────────────────────

export function CounterExperiment() {
  const [modulus, setModulus] = useState(16);
  const cycles = 17;
  const values = counterValues(modulus, cycles);
  const slots = (pick: (v: number, i: number) => Bit | string) => values.flatMap((v, i) => [pick(v, i), pick(v, i)]);
  const clock = values.flatMap(() => [1, 0] as Bit[]);
  const bit = (k: number) => slots((v) => ((v >> k) & 1) as Bit) as Bit[];
  return (
    <Panel
      title="동기식 카운터의 파형"
      controls={<Slider label="세는 상태의 수 N" value={modulus} min={2} max={16} step={1} onChange={setModulus} format={(v) => `${v} (0~${v - 1})`} />}
      note="모든 출력이 클록의 상승 에지에서 함께 바뀐다. 값이 N − 1이면 다음 상승 에지에서 0이 된다. 파란 구간은 0으로 돌아간 때다."
    >
      <Waveforms
        label="카운터의 파형"
        slot={12}
        left={44}
        rowHeight={32}
        minWidth={400}
        bands={values.flatMap((v, i) => (v === 0 && i > 0 ? [{ row: "값", from: 2 * i, to: 2 * i + 2, color: colors.blue }] : []))}
        rows={[
          { id: "clk", label: "CLK", values: clock, color: WAVE_COLORS.clock },
          ...[0, 1, 2, 3].map((k) => ({ id: `q${k}`, label: `Q${k}`, values: bit(k), color: WAVE_COLORS.output })),
          { id: "값", label: "값", values: slots((v) => String(v)) },
        ]}
      />
      <Measurements values={[["세는 순서", `0 → … → ${modulus - 1} → 0`], ["필요한 플립플롭", `${Math.ceil(Math.log2(modulus))}개`], ["0으로 돌아가는 간격", `클록 ${modulus}번`]]} />
    </Panel>
  );
}

// ─── 6. 설정 시간과 유지 시간 ────────────────────────────────────────────────────

const ns = (v: number) => `${v.toFixed(1)} ns`;

export function SetupTimingExperiment() {
  const [period, setPeriod] = useState(8);
  const [longest, setLongest] = useState(5);
  const [shortest, setShortest] = useState(1);
  const r = timingCheck(period, longest, shortest);
  const x = (t: number) => 30 + t * 25;
  const ok = r.setupSlack >= -1e-9;
  const holdOk = r.holdSlack >= -1e-9;
  const bar = (from: number, to: number, y: number, color: string, text: string) => (
    <g>
      <rect x={x(from)} y={y} width={Math.max(0, x(to) - x(from))} height={22} fill={color} opacity={0.85} rx={3} />
      {x(to) - x(from) > 34 && <text x={(x(from) + x(to)) / 2} y={y + 15} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">{text}</text>}
    </g>
  );
  return (
    <Panel
      title="클록 주기와 경로의 지연 비교하기"
      controls={
        <>
          <Slider label="클록 주기" value={period} min={2} max={12} step={0.5} onChange={setPeriod} format={ns} />
          <Slider label="최장 경로의 지연" value={longest} min={1} max={10} step={0.5} onChange={(v) => { setLongest(v); setShortest(Math.min(shortest, v)); }} format={ns} />
          <Slider label="최단 경로의 지연" value={shortest} min={0} max={2} step={0.1} onChange={(v) => setShortest(Math.min(v, longest))} format={ns} />
        </>
      }
      note={`플립플롭의 클록-출력 지연은 ${FLOP_TIMING.clockToQ} ns, 설정 시간은 ${FLOP_TIMING.setup} ns, 유지 시간은 ${FLOP_TIMING.hold} ns로 정했다. 첫째 점선은 값을 내보내는 상승 에지, 둘째 점선은 다음 상승 에지다.`}
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 345 176" role="img" aria-label="클록 주기 안에서 신호가 도착하는 시각" className="mx-auto block w-full" style={{ minWidth: 300, maxWidth: 560 }}>
          <path d={`M10,40 H${x(0)} V16 H${x(period / 2)} V40 H${x(period)} V16 H${Math.min(338, x(period * 1.5))}`} fill="none" stroke={inkSecondary} strokeWidth={2.2} />
          <text x={8} y={12} fontSize="10.5" fontWeight="700" fill={inkSecondary}>CLK</text>
          {[0, period].map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={16} y2={156} stroke={inkMuted} strokeDasharray="3 3" />)}
          <text x={x(0) + 4} y={62} fontSize="10.5" fontWeight="600" fill={inkSecondary}>최장 경로</text>
          {bar(0, FLOP_TIMING.clockToQ, 68, colors.violet, "")}
          {bar(FLOP_TIMING.clockToQ, r.arrival, 68, ok ? colors.blue : colors.red, "조합 회로")}
          {bar(period - FLOP_TIMING.setup, period, 94, colors.orange, "")}
          <text x={x(period - FLOP_TIMING.setup) - 4} y={109} textAnchor="end" fontSize="10.5" fontWeight="600" fill={inkSecondary}>설정 시간</text>
          <text x={x(0) + 4} y={126} fontSize="10.5" fontWeight="600" fill={inkSecondary}>최단 경로와 유지 시간</text>
          {bar(0, FLOP_TIMING.clockToQ + shortest, 131, holdOk ? colors.blue : colors.red, "")}
          <line x1={x(FLOP_TIMING.hold)} x2={x(FLOP_TIMING.hold)} y1={128} y2={157} stroke={colors.orange} strokeWidth={2.4} />
          {[0, 2, 4, 6, 8, 10, 12].map((t) => <text key={t} x={x(t)} y={171} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{t}</text>)}
        </svg>
      </div>
      <Measurements
        values={[
          ["설정 시간 조건", `${ok ? "만족" : "위반"} (${ok ? "남는 시간" : "부족한 시간"} ${ns(Math.abs(r.setupSlack))})`],
          ["유지 시간 조건", `${holdOk ? "만족" : "위반"} (${holdOk ? "남는 시간" : "부족한 시간"} ${ns(Math.abs(r.holdSlack))})`],
          ["가능한 가장 짧은 주기", ns(r.needed)],
          ["최대 클록 주파수", `${r.maxFrequencyMHz.toFixed(0)} MHz`],
        ]}
      />
    </Panel>
  );
}

