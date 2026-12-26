"use client";

import { useState } from "react";
import { colors, ink, inkMuted } from "./DiagramFrame";
import { ControlRow, Measurements, PresetButtons, rowClass, thClass } from "./controls";
import { CIRCUITS, CIRCUIT_PAIRS, GATE_INFO, NAND_PAIRS, evaluateCircuit, sameOutputs, singleGate, truthTable, type CircuitName, type CircuitSpec, type Signals } from "./logicCircuits";
import { CircuitGraphic, Expr } from "./LogicCircuitView";
import { CMOS_GATES, GATE_TYPES, cmosSwitches, type Bit, type CmosGate, type GateType } from "./logicSimulations";

type InputValues = Record<string, Bit>;

/** 입력마다 0과 1을 바꾸는 단추 */
export function InputToggles({ names, values, onToggle, label = "입력" }: { names: readonly string[]; values: InputValues; onToggle: (name: string) => void; label?: string }) {
  return (
    <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-1.5 text-xs">
      <span className="font-semibold text-ink">{label}(누르면 0과 1이 바뀝니다)</span>
      <div className="flex flex-wrap gap-1.5">
        {names.map((name) => {
          const on = values[name] === 1;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              aria-label={`${label} ${name}, 현재 ${values[name]}`}
              onClick={() => onToggle(name)}
              className="min-w-14 rounded-md border px-2.5 py-1 font-mono text-[12.5px] font-bold transition"
              style={
                on
                  ? { background: "var(--series-orange)", borderColor: "var(--series-orange)", color: "#fff" }
                  : { background: "var(--surface-card)", borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }
              }
            >
              {name} = {values[name]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function useInputs(names: string[], initial: InputValues) {
  const [values, setValues] = useState<InputValues>(initial);
  const current = Object.fromEntries(names.map((name) => [name, values[name] ?? 0])) as InputValues;
  const toggle = (name: string) => setValues({ ...values, [name]: (current[name] ? 0 : 1) as Bit });
  return [current, toggle] as const;
}

interface Column {
  key: string;
  title: string;
  values: Bit[];
  strong?: boolean;
}

/** 진리표. 지금 입력에 해당하는 줄을 강조한다. */
export function TruthTable({ names, rows, columns, current, differs }: { names: string[]; rows: Signals[]; columns: Column[]; current: InputValues; differs?: (row: number) => boolean }) {
  const active = rows.findIndex((row) => names.every((name) => row[name] === current[name]));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-center font-mono text-xs tabular-nums">
        <caption className="sr-only">진리표</caption>
        <thead>
          <tr className={rowClass}>
            {names.map((name) => (
              <th key={name} scope="col" className={thClass}><Expr text={name} /></th>
            ))}
            {columns.map((c, i) => (
              <th key={c.key} scope="col" className={`${thClass} ${i === 0 ? "border-l border-[var(--border-hairline)]" : ""}`} style={c.strong ? { color: "var(--text-primary)", fontWeight: 700 } : undefined}>
                <Expr text={c.title} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr
              key={r}
              aria-current={r === active ? "true" : undefined}
              className={rowClass}
              style={r === active ? { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" } : undefined}
            >
              {names.map((name) => (
                <td key={name} className="px-2 py-1">{row[name]}</td>
              ))}
              {columns.map((c, i) => (
                <td key={c.key} className={`px-2 py-1 ${c.strong ? "font-bold" : ""} ${i === 0 ? "border-l border-[var(--border-hairline)]" : ""}`} style={differs?.(r) && c.strong ? { color: colors.red } : c.values[r] && c.strong ? { color: colors.orange } : undefined}>
                  {c.values[r]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 회로 그림 하나를 화면 폭에 맞춰 놓는다. */
export function CircuitFigure({ spec, values, title }: { spec: CircuitSpec; values: Signals; title: string }) {
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${spec.width} ${spec.height}`} role="img" aria-label={title} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: spec.width * 1.35 }}>
        <CircuitGraphic spec={spec} values={values} />
      </svg>
    </div>
  );
}

export function Panel({ title, controls, children, note }: { title: string; controls: React.ReactNode; children: React.ReactNode; note: string }) {
  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <figcaption className="border-b border-[var(--border-hairline)] px-4 py-2.5 text-sm font-semibold text-ink">{title}</figcaption>
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">
        <ControlRow>{controls}</ControlRow>
      </div>
      <div className="space-y-4 px-4 py-4">
        {children}
        <p className="text-xs text-ink-muted">{note}</p>
      </div>
    </figure>
  );
}

const WIRE_NOTE = "주황색 굵은 선은 값이 1인 전선이고 회색 선은 값이 0인 전선이다. 진리표에서 색칠한 줄이 지금 입력에 해당한다.";

// ─── 1. 게이트 하나 ───────────────────────────────────────────────────────────

const GATES = GATE_TYPES as readonly Exclude<GateType, "BUF">[];

export function GateExplorer() {
  const [type, setType] = useState<Exclude<GateType, "BUF">>("AND");
  const spec = singleGate(type);
  const names = spec.inputs.map((i) => i.id);
  const [values, toggle] = useInputs(names, { A: 1, B: 0 });
  const signals = evaluateCircuit(spec, values);
  const rows = truthTable(spec);
  return (
    <Panel
      title="논리 게이트의 입력과 출력"
      controls={
        <>
          <PresetButtons label="게이트" options={GATES} value={type} onChange={setType} />
          <InputToggles names={names} values={values} onToggle={toggle} />
        </>
      }
      note={WIRE_NOTE}
    >
      <CircuitFigure spec={spec} values={signals} title={`${type} 게이트`} />
      <p className="text-center text-sm text-ink">
        <span className="font-mono font-semibold">Y = <Expr text={GATE_INFO[type].expression} /></span>
        <span className="ml-3 text-xs text-ink-secondary">{GATE_INFO[type].rule}</span>
      </p>
      <TruthTable names={names} rows={rows} current={values} columns={[{ key: "Y", title: "Y", strong: true, values: rows.map((r) => r.g) }]} />
    </Panel>
  );
}

// ─── 2. 회로와 논리식 ─────────────────────────────────────────────────────────

export function CircuitExplorer({ title, circuits, note }: { title: string; circuits: Record<string, CircuitName>; note?: string }) {
  const options = Object.keys(circuits);
  const [name, setName] = useState(options[0]);
  const spec: CircuitSpec = CIRCUITS[circuits[name]];
  const names = spec.inputs.map((i) => i.id);
  const [values, toggle] = useInputs(names, { A: 1, B: 0, C: 1 });
  const rows = truthTable(spec);
  const middle = spec.gates.filter((g) => g.label);
  return (
    <Panel
      title={title}
      controls={
        <>
          <PresetButtons label="회로" options={options} value={name} onChange={setName} formatLabel={(v) => v} />
          <InputToggles names={names} values={values} onToggle={toggle} />
        </>
      }
      note={note ?? `${WIRE_NOTE} 게이트 옆의 작은 수는 그 게이트의 출력이다.`}
    >
      <CircuitFigure spec={spec} values={evaluateCircuit(spec, values)} title={`${name} 회로`} />
      <p className="flex flex-wrap justify-center gap-x-6 gap-y-1 font-mono text-sm font-semibold text-ink">
        {spec.outputs.map((o) => (
          <span key={o.label}><Expr text={o.label} /> = <Expr text={o.expression} /></span>
        ))}
      </p>
      <TruthTable
        names={names}
        rows={rows}
        current={values}
        columns={[
          ...middle.map((g) => ({ key: g.id, title: g.label!, values: rows.map((r) => r[g.id]) })),
          ...spec.outputs.map((o) => ({ key: o.label, title: o.label, strong: true, values: rows.map((r) => r[o.from]) })),
        ]}
      />
    </Panel>
  );
}

export const ExpressionCircuitExperiment = () => (
  <CircuitExplorer title="논리식과 회로의 값 추적하기" circuits={{ "A·(B + C)": "alarm", "A·B + C": "andOr", "A·S̄ + S·B": "select" }} />
);

export const AdderCircuitExperiment = () => (
  <CircuitExplorer title="반가산기와 전가산기의 회로" circuits={{ 반가산기: "halfAdder", 전가산기: "fullAdder" }} />
);

// ─── 3. 두 회로의 비교 ────────────────────────────────────────────────────────

function CircuitComparison({ title, pairs, note }: { title: string; pairs: Record<string, [CircuitName, CircuitName]>; note: string }) {
  const options = Object.keys(pairs);
  const [name, setName] = useState(options[0]);
  const specs = pairs[name].map((id) => CIRCUITS[id] as CircuitSpec);
  const names = specs[0].inputs.map((i) => i.id);
  const [values, toggle] = useInputs(names, { A: 1, B: 0, C: 1 });
  const tables = specs.map(truthTable);
  const outputs = specs.map((spec, k) => tables[k].map((row) => row[spec.outputs[0].from]));
  const different = outputs[0].filter((v, i) => v !== outputs[1][i]).length;
  return (
    <Panel
      title={title}
      controls={
        <>
          <PresetButtons label="비교할 식" options={options} value={name} onChange={setName} />
          <InputToggles names={names} values={values} onToggle={toggle} />
        </>
      }
      note={note}
    >
      <div className="grid gap-4">
        {specs.map((spec, k) => (
          <div key={k}>
            <p className="mb-1 text-center font-mono text-sm font-semibold text-ink"><Expr text={spec.outputs[0].label} /> = <Expr text={spec.outputs[0].expression} /></p>
            <CircuitFigure spec={spec} values={evaluateCircuit(spec, values)} title={`${name} ${k + 1}번 회로`} />
          </div>
        ))}
      </div>
      <Measurements
        values={[
          ["출력이 다른 입력", `${different}가지 / ${tables[0].length}가지`],
          ["두 식의 관계", sameOutputs(specs[0], specs[1]) ? "모든 입력에서 같다" : "서로 다른 식이다"],
        ]}
      />
      <TruthTable
        names={names}
        rows={tables[0]}
        current={values}
        differs={(r) => outputs[0][r] !== outputs[1][r]}
        columns={specs.map((spec, k) => ({ key: String(k), title: spec.outputs[0].label, strong: true, values: outputs[k] }))}
      />
    </Panel>
  );
}

export const EquivalenceExperiment = () => (
  <CircuitComparison title="두 논리식이 같은지 모든 입력으로 비교하기" pairs={CIRCUIT_PAIRS} note={`${WIRE_NOTE} 두 출력이 다른 줄은 빨간색으로 표시한다.`} />
);

export const NandConversionExperiment = () => (
  <CircuitComparison title="같은 기능을 NAND 게이트만으로 구성하기" pairs={NAND_PAIRS} note={`${WIRE_NOTE} 위는 처음 회로, 아래는 NAND 게이트만 사용한 회로다.`} />
);

// ─── 4. CMOS 게이트의 스위치 ───────────────────────────────────────────────────

const OFF = "var(--border-strong)";

/** 세로로 놓인 트랜지스터 하나. 켜지면 위아래가 이어지고, 꺼지면 가운데가 끊긴다. */
function Transistor({ x, y, kind, input, on, live }: { x: number; y: number; kind: "pMOS" | "nMOS"; input: string; on: boolean; live: string }) {
  const color = on ? live : OFF;
  return (
    <g>
      <line x1={x} x2={x} y1={y} y2={y + 14} stroke={color} strokeWidth={on ? 3 : 1.6} />
      <line x1={x} x2={x} y1={y + 40} y2={y + 54} stroke={color} strokeWidth={on ? 3 : 1.6} />
      <line x1={x} y1={y + 40} x2={on ? x : x - 13} y2={y + (on ? 14 : 17)} stroke={color} strokeWidth={on ? 3 : 2} />
      <circle cx={x} cy={y + 14} r={3} fill={color} />
      <circle cx={x} cy={y + 40} r={3} fill={color} />
      <text x={x + 9} y={y + 24} fontSize="11" fontWeight="700" fill={ink}>{kind} {input}</text>
      <text x={x + 9} y={y + 38} fontSize="10.5" fill={on ? colors.green : inkMuted}>{on ? "연결됨" : "끊어짐"}</text>
    </g>
  );
}

export function CmosSwitchExperiment() {
  const [gate, setGate] = useState<CmosGate>("NAND");
  const names = gate === "NOT" ? ["A"] : ["A", "B"];
  const [values, toggle] = useInputs(names, { A: 1, B: 0 });
  const { pmos, nmos, up, down, output } = cmosSwitches(gate, names.map((n) => values[n]));
  const two = names.length === 2;
  const upSeries = gate === "NOR";
  const downSeries = gate === "NAND";
  const top = 34;
  const node = upSeries ? 164 : 110;
  const bottom = node + (downSeries ? 130 : 76);
  const mid = 150;
  const xs = [mid - 62, mid + 28];
  const high = colors.orange;
  const low = colors.blue;
  // 직렬에서 일부만 켜지면 전원이나 0 V까지 이어지지 않으므로 색을 넣지 않는다.
  const upLive = up ? high : inkMuted;
  const downLive = down ? low : inkMuted;
  const wire = (on: boolean, color: string) => ({ stroke: on ? color : OFF, strokeWidth: on ? 3 : 1.6 });
  return (
    <Panel
      title="입력에 따라 연결되는 CMOS 트랜지스터"
      controls={
        <>
          <PresetButtons label="게이트" options={CMOS_GATES} value={gate} onChange={setGate} />
          <InputToggles names={names} values={values} onToggle={toggle} />
        </>
      }
      note="굵은 선은 켜진 트랜지스터를 지나는 연결이고, 전원이나 0 V까지 이어진 연결에만 색을 넣었다. 출력이 위의 전원과 연결되면 1, 아래의 0 V와 연결되면 0이다. pMOS는 입력이 0일 때, nMOS는 입력이 1일 때 연결된다."
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 320 ${bottom + 34}`} role="img" aria-label={`${gate} 게이트의 트랜지스터`} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 430 }}>
          <text x={mid} y={16} textAnchor="middle" fontSize="12" fontWeight="700" fill={high}>전원 3.3 V</text>
          <line x1={60} x2={240} y1={24} y2={24} stroke={high} strokeWidth={3} />
          {two && !upSeries ? (
            <>
              <line x1={xs[0]} x2={xs[0]} y1={24} y2={top} {...wire(pmos[0], high)} />
              <line x1={xs[1]} x2={xs[1]} y1={24} y2={top} {...wire(pmos[1], high)} />
              {names.map((n, i) => <Transistor key={n} x={xs[i]} y={top} kind="pMOS" input={n} on={pmos[i]} live={high} />)}
              {names.map((n, i) => <path key={n} d={`M${xs[i]},${top + 54} V${node} H${mid}`} fill="none" {...wire(pmos[i], high)} />)}
            </>
          ) : (
            <>
              <line x1={mid} x2={mid} y1={24} y2={top} {...wire(pmos[0], upLive)} />
              {names.map((n, i) => <Transistor key={n} x={mid} y={top + i * 54} kind="pMOS" input={n} on={pmos[i]} live={upLive} />)}
              <line x1={mid} x2={mid} y1={top + names.length * 54} y2={node} {...wire(up, high)} />
            </>
          )}
          {two && !downSeries ? (
            <>
              {names.map((n, i) => <path key={n} d={`M${mid},${node} H${xs[i]} V${node + 14}`} fill="none" {...wire(nmos[i], low)} />)}
              {names.map((n, i) => <Transistor key={n} x={xs[i]} y={node + 14} kind="nMOS" input={n} on={nmos[i]} live={low} />)}
              {names.map((n, i) => <line key={n} x1={xs[i]} x2={xs[i]} y1={node + 68} y2={bottom} {...wire(nmos[i], low)} />)}
            </>
          ) : (
            <>
              <line x1={mid} x2={mid} y1={node} y2={node + 14} {...wire(nmos[0], downLive)} />
              {names.map((n, i) => <Transistor key={n} x={mid} y={node + 14 + i * 54} kind="nMOS" input={n} on={nmos[i]} live={downLive} />)}
              <line x1={mid} x2={mid} y1={node + 14 + names.length * 54} y2={bottom} {...wire(nmos.at(-1)!, downLive)} />
            </>
          )}
          <line x1={mid} x2={272} y1={node} y2={node} stroke={output ? high : low} strokeWidth={3} />
          <circle cx={mid} cy={node} r={4} fill={output ? high : low} />
          <text x={278} y={node + 5} fontSize="13" fontWeight="700" fill={output ? high : low}>Y = {output}</text>
          <line x1={60} x2={240} y1={bottom} y2={bottom} stroke={low} strokeWidth={3} />
          <text x={mid} y={bottom + 17} textAnchor="middle" fontSize="12" fontWeight="700" fill={low}>0 V</text>
        </svg>
      </div>
      <Measurements values={[["전원과 출력", up ? "연결됨" : "끊어짐"], ["출력과 0 V", down ? "연결됨" : "끊어짐"], ["출력 Y", String(output)], ["트랜지스터의 수", `${names.length * 2}개`]]} />
    </Panel>
  );
}
