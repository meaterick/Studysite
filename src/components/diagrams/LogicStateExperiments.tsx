"use client";

import { useState } from "react";
import DiagramFrame, { card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { Measurements, PresetButtons, rowClass, thClass } from "./controls";
import { InputToggles, Panel, useInputs } from "./LogicCircuitExperiments";
import { Expr } from "./LogicCircuitView";
import { minimalCover, sumOfProducts } from "./logicMinimize";
import { bitsOf, unsignedValue, type Bit } from "./logicSimulations";
import { DETECTORS, ENCODINGS, encodeMachine, lutConfig, lutOutput, ramStep, runMachine, type Encoding, type StateMachine } from "./logicStateMachines";
import { StateGraph, type GraphEdge, type GraphNode } from "./StateGraph";

const HIGHLIGHT = { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" };
const binary = (value: number, width: number) => value.toString(2).padStart(width, "0");

/** 실험의 작은 단추 */
function SmallButton({ children, onClick, plain = false }: { children: React.ReactNode; onClick: () => void; plain?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={plain ? "rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted underline-offset-2 hover:underline" : "rounded-md border border-[var(--border-hairline)] bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[var(--border-strong)]"}
    >
      {children}
    </button>
  );
}

// ─── 1. 상태 기계의 구조 ─────────────────────────────────────────────────────────

const wire = { stroke: inkSecondary, strokeWidth: 1.6, fill: "none" } as const;

function Block({ x, y, w, h = 50, lines, fill = card2Bg }: { x: number; y: number; w: number; h?: number; lines: string[]; fill?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} stroke={ink} strokeWidth={1.7} />
      {lines.map((text, i) => (
        <text key={text} x={x + w / 2} y={y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 15} textAnchor="middle" fontSize="12" fontWeight="600" fill={ink}>{text}</text>
      ))}
    </g>
  );
}

const Head = ({ x, y, up = false }: { x: number; y: number; up?: boolean }) => <path d={up ? `M${x},${y} L${x - 4},${y + 8} L${x + 4},${y + 8} Z` : `M${x},${y} L${x - 8},${y - 4} L${x - 8},${y + 4} Z`} fill={inkSecondary} />;

export const FsmStructureDiagram = () => (
  <DiagramFrame title="유한 상태 기계를 이루는 세 부분" viewBox="0 0 400 190" minWidth={300} maxWidth={560} caption="상태 레지스터만 값을 저장하고 양쪽은 조합 논리회로다. 점선은 밀리 기계에만 있는 배선으로, 입력이 출력 논리에 직접 연결된다.">
    <path d="M22,62 H64 M154,75 H172 M244,75 H284 M374,75 H392" {...wire} />
    <path d="M262,75 V140 H48 V88 H64" {...wire} />
    <path d="M36,62 V24 H329 V50" {...wire} strokeDasharray="4 3" />
    <circle cx={262} cy={75} r={3} fill={inkSecondary} />
    <circle cx={36} cy={62} r={3} fill={inkSecondary} />
    <Head x={64} y={62} /><Head x={64} y={88} /><Head x={172} y={75} /><Head x={284} y={75} /><Head x={394} y={75} />
    <path d="M329,50 L325,42 L333,42 Z" fill={inkSecondary} />
    <Block x={64} y={50} w={90} lines={["다음 상태", "논리"]} />
    <Block x={172} y={50} w={72} lines={["상태", "레지스터"]} fill={cardBg} />
    <Block x={284} y={50} w={90} lines={["출력 논리"]} />
    <path d="M202,100 L208,91 L214,100" fill="none" stroke={ink} strokeWidth={1.5} />
    <path d="M208,100 V122" {...wire} />
    <text x={208} y={166} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>현재 상태</text>
    <text x={216} y={119} fontSize="11.5" fontWeight="700" fill={ink}>CLK</text>
    <text x={18} y={66} textAnchor="end" fontSize="13" fontWeight="700" fill={ink}>X</text>
    <text x={388} y={64} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>Z</text>
  </DiagramFrame>
);

// ─── 2. 비트열 101을 찾는 상태 기계 ───────────────────────────────────────────────

type DetectorName = keyof typeof DETECTORS;

const GRAPHS: Record<DetectorName, { nodes: GraphNode[]; edges: GraphEdge[] }> = {
  "무어 기계": {
    nodes: [
      { id: "S0", x: 58, y: 62, label: "S0", detail: "0" },
      { id: "S1", x: 168, y: 62, label: "S1", detail: "0" },
      { id: "S2", x: 278, y: 62, label: "S2", detail: "0" },
      { id: "S3", x: 223, y: 158, label: "S3", detail: "1" },
    ],
    edges: [
      { from: "S0", to: "S0", label: "0", bend: 90 },
      { from: "S0", to: "S1", label: "1" },
      { from: "S1", to: "S2", label: "0" },
      { from: "S1", to: "S1", label: "1", bend: 90 },
      { from: "S2", to: "S0", label: "0", bend: 32, labelAt: 0.72 },
      { from: "S2", to: "S3", label: "1", bend: 9 },
      { from: "S3", to: "S2", label: "0", bend: 9 },
      { from: "S3", to: "S1", label: "1", bend: 4, labelAt: 0.35 },
    ],
  },
  "밀리 기계": {
    nodes: [
      { id: "S0", x: 58, y: 72, label: "S0" },
      { id: "S1", x: 168, y: 72, label: "S1" },
      { id: "S2", x: 278, y: 72, label: "S2" },
    ],
    edges: [
      { from: "S0", to: "S0", label: "0/0", bend: 90 },
      { from: "S0", to: "S1", label: "1/0" },
      { from: "S1", to: "S2", label: "0/0", bend: 11 },
      { from: "S1", to: "S1", label: "1/0", bend: 90 },
      { from: "S2", to: "S0", label: "0/0", bend: 38 },
      { from: "S2", to: "S1", label: "1/1", bend: 11 },
    ],
  },
};
export const StateDiagram = () => (
  <DiagramFrame title="비트열 101을 찾는 상태 전이도" viewBox="0 0 320 190" minWidth={260} maxWidth={460} caption="원은 상태이고 원 안의 아래쪽 수는 그 상태의 출력이다. 화살표는 상태 전이이고 화살표 옆의 수는 입력이다. 왼쪽의 짧은 화살표는 처음 상태를 가리킨다.">
    <StateGraph nodes={GRAPHS["무어 기계"].nodes} edges={GRAPHS["무어 기계"].edges} start="S0" />
  </DiagramFrame>
);

/** 상태와 입력에 해당하는 선의 번호 */
const edgeOf = (name: DetectorName, state: number, input: Bit) => GRAPHS[name].edges.findIndex((e) => e.from === `S${state}` && Number(e.label[0]) === input);

const MEANING = ["아직 일치한 비트가 없다", "1까지 일치했다", "10까지 일치했다", "101이 모두 들어왔다"];

export function FsmDetectorExperiment() {
  const [name, setName] = useState<DetectorName>("무어 기계");
  const [inputs, setInputs] = useState<Bit[]>([]);
  const machine: StateMachine = DETECTORS[name];
  const steps = runMachine(machine, inputs);
  const last = steps.at(-1);
  const state = last?.next ?? 0;
  const shown = steps.map((s, i) => ({ ...s, cycle: i + 1 })).slice(-8);
  const graph = GRAPHS[name];
  return (
    <Panel
      title="비트열 101을 찾는 상태 기계"
      controls={
        <>
          <PresetButtons label="종류" options={Object.keys(DETECTORS) as DetectorName[]} value={name} onChange={setName} />
          <div className="flex flex-col gap-1.5 text-xs">
            <span className="font-semibold text-ink">다음 클록의 입력 X</span>
            <div className="flex gap-1.5">
              <SmallButton onClick={() => setInputs([...inputs, 0])}>X = 0</SmallButton>
              <SmallButton onClick={() => setInputs([...inputs, 1])}>X = 1</SmallButton>
              <SmallButton plain onClick={() => setInputs([])}>처음부터</SmallButton>
            </div>
          </div>
        </>
      }
      note={name === "무어 기계" ? "원 안의 아래쪽 수가 그 상태의 출력이다. 선 위의 수는 입력이다. 101이 들어온 다음 클록에서 출력이 1이 된다." : "선 위에는 입력/출력을 적었다. 마지막 1이 들어온 바로 그 클록에서 출력이 1이 된다."}
    >
      <div className="overflow-x-auto">
        <svg viewBox={name === "무어 기계" ? "0 0 320 190" : "0 0 320 160"} role="img" aria-label={`${name}의 상태 전이도, 현재 상태 S${state}`} className="mx-auto block w-full" style={{ minWidth: 260, maxWidth: 460 }}>
          <StateGraph nodes={graph.nodes} edges={graph.edges} current={`S${state}`} lastEdge={last && edgeOf(name, last.state, last.input)} start="S0" />
        </svg>
      </div>
      <Measurements values={[["현재 상태", `S${state}`], ["뜻", MEANING[state]], ["지금까지의 입력", inputs.slice(-12).join("") || "없음"], ["출력이 1인 횟수", `${steps.filter((s) => s.output).length + (name === "무어 기계" && machine.output[state][0] ? 1 : 0)}번`]]} />
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums" aria-live="polite">
          <caption className="sr-only">클록마다의 상태와 출력</caption>
          <thead><tr className={rowClass}>{["클록", "현재 상태", "X", "Z", "다음 상태"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.cycle} className={rowClass}>
                <td className="px-2 py-1 text-ink-muted">{s.cycle}</td>
                <td className="px-2 py-1">S{s.state}</td>
                <td className="px-2 py-1">{s.input}</td>
                <td className="px-2 py-1 font-bold" style={s.output ? { color: colors.orange } : undefined}>{s.output}</td>
                <td className="px-2 py-1">S{s.next}</td>
              </tr>
            ))}
            <tr className={rowClass} style={HIGHLIGHT}>
              <td className="px-2 py-1 text-ink-muted">{steps.length + 1}</td>
              <td className="px-2 py-1">S{state}</td>
              <td className="px-2 py-1">–</td>
              <td className="px-2 py-1 font-bold">{name === "무어 기계" ? machine.output[state][0] : "–"}</td>
              <td className="px-2 py-1">–</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 3. 상태 할당과 논리식 ───────────────────────────────────────────────────────

export function FsmEncodingExperiment() {
  const [name, setName] = useState<DetectorName>("무어 기계");
  const [encoding, setEncoding] = useState<Encoding>("이진");
  const machine: StateMachine = DETECTORS[name];
  const encoded = encodeMachine(machine, encoding);
  const { width, codes, variables, functions } = encoded;
  return (
    <Panel
      title="상태 할당에 따른 논리식"
      controls={
        <>
          <PresetButtons label="상태 기계" options={Object.keys(DETECTORS) as DetectorName[]} value={name} onChange={setName} />
          <PresetButtons label="상태 할당" options={Object.keys(ENCODINGS) as Encoding[]} value={encoding} onChange={setEncoding} />
        </>
      }
      note="사용하지 않는 상태 번호는 무관항으로 두고 식을 줄였다. 리터럴은 식에 나타난 변수의 개수이며 게이트 입력의 수와 비슷하다."
    >
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">상태표</caption>
          <thead><tr className={rowClass}>{["상태", "번호", "X=0의 다음", "X=1의 다음", "Z (X=0, 1)"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {machine.names.map((s, i) => (
              <tr key={s} className={rowClass}>
                <td className="px-2 py-1">{s}</td>
                <td className="px-2 py-1 font-bold" style={{ color: colors.blue }}>{binary(codes[i], width)}</td>
                {machine.next[i].map((n, x) => <td key={x} className="px-2 py-1">{binary(codes[n], width)}</td>)}
                <td className="px-2 py-1">{machine.output[i].join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-1.5 overflow-x-auto text-center font-mono text-sm font-semibold text-ink">
        {functions.map((f) => (
          <p key={f.name}><Expr text={f.name} /> = <Expr text={sumOfProducts(f.terms, variables)} /></p>
        ))}
      </div>
      <Measurements values={[["플립플롭", `${width}개`], ["곱항", `${encoded.products}개`], ["리터럴", `${encoded.literals}개`]]} />
    </Panel>
  );
}

// ─── 4. 메모리 셀 ───────────────────────────────────────────────────────────────

/** 게이트가 위쪽에 있는 트랜지스터. 가로로 놓인 두 전선 사이를 잇는다. */
function Transistor({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke={ink} strokeWidth={1.7}>
      <path d={`M${x - 16},${y} H${x - 9} V${y - 8} H${x + 9} V${y} H${x + 16}`} />
      <path d={`M${x - 9},${y - 13} H${x + 9}`} />
    </g>
  );
}

const Inverter = ({ x, y, left = false }: { x: number; y: number; left?: boolean }) => (
  <g fill={cardBg} stroke={ink} strokeWidth={1.6} strokeLinejoin="round">
    <path d={left ? `M${x + 11},${y - 9} L${x - 7},${y} L${x + 11},${y + 9} Z` : `M${x - 11},${y - 9} L${x + 7},${y} L${x - 11},${y + 9} Z`} />
    <circle cx={left ? x - 10 : x + 10} cy={y} r={3} />
  </g>
);

export const MemoryCellsDiagram = () => (
  <DiagramFrame title="1비트를 저장하는 두 가지 메모리 셀" viewBox="0 0 390 190" minWidth={300} maxWidth={580} caption="SRAM 셀은 NOT 게이트 두 개가 서로의 값을 유지하고, DRAM 셀은 커패시터에 전하를 저장한다. 워드선이 1이면 셀이 비트선에 연결된다.">
    <text x={112} y={16} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={ink}>SRAM 셀</text>
    <path d="M12,38 H214 M24,50 V160 M200,50 V160" {...wire} />
    <path d="M56,38 V84 M168,38 V84" {...wire} />
    <path d="M24,97 H40 M72,97 H80 V80 H101 M123,80 H144 V97 H152 M184,97 H200 M80,97 V118 H101 M123,118 H144 V97" {...wire} />
    <circle cx={56} cy={38} r={3} fill={inkSecondary} /><circle cx={168} cy={38} r={3} fill={inkSecondary} />
    <circle cx={80} cy={97} r={3} fill={inkSecondary} /><circle cx={144} cy={97} r={3} fill={inkSecondary} />
    <Transistor x={56} y={97} /><Transistor x={168} y={97} />
    <Inverter x={112} y={80} /><Inverter x={112} y={118} left />
    <text x={24} y={176} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>비트선</text>
    <text x={200} y={176} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>반대 비트선</text>
    <text x={112} y={33} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>워드선</text>
    <text x={76} y={74} textAnchor="end" fontSize="11.5" fontWeight="700" fill={colors.blue}>Q</text>
    <path d="M240,14 V178" stroke={inkMuted} strokeWidth={1} strokeDasharray="3 4" />
    <text x={318} y={16} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={ink}>DRAM 셀</text>
    <path d="M256,38 H382 M272,50 V160 M312,38 V84 M272,97 H296 M328,97 H350 V116 M350,124 V142" {...wire} />
    <circle cx={312} cy={38} r={3} fill={inkSecondary} />
    <Transistor x={312} y={97} />
    <path d="M337,116 H363 M337,124 H363" stroke={ink} strokeWidth={2.2} />
    <path d="M340,142 H360 M344,147 H356 M348,152 H352" stroke={ink} strokeWidth={1.6} />
    <text x={272} y={176} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>비트선</text>
    <text x={346} y={33} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>워드선</text>
    <text x={350} y={168} textAnchor="middle" fontSize="11" fontWeight="600" fill={inkSecondary}>커패시터</text>
  </DiagramFrame>
);

// ─── 5. 8 × 4 RAM ──────────────────────────────────────────────────────────────

const FIRST_WORDS = [0b0000, 0b1010, 0b0111, 0b0000, 0b1100, 0b0001, 0b0000, 0b1111];
const ADDRESS_NAMES = ["A2", "A1", "A0"];
const DATA_NAMES = ["D3", "D2", "D1", "D0"];

export function RamExperiment() {
  const [words, setWords] = useState(FIRST_WORDS);
  const [log, setLog] = useState<{ write: Bit; address: number; before: number; after: number }[]>([]);
  const [values, toggle] = useInputs([...ADDRESS_NAMES, ...DATA_NAMES, "WE"], { A2: 0, A1: 1, A0: 0, D3: 1, D2: 0, D1: 0, D0: 1, WE: 0 });
  const address = unsignedValue(ADDRESS_NAMES.map((n) => values[n]));
  const data = unsignedValue(DATA_NAMES.map((n) => values[n]));
  const tick = () => {
    const after = ramStep(words, address, data, values.WE);
    setLog([...log.slice(-3), { write: values.WE, address, before: words[address], after: after[address] }]);
    setWords(after);
  };
  return (
    <Panel
      title="워드 8개를 저장하는 4비트 RAM"
      controls={
        <>
          <InputToggles names={[...ADDRESS_NAMES, "WE"]} values={values} onToggle={toggle} />
          <InputToggles names={DATA_NAMES} values={values} onToggle={toggle} />
          <div className="flex gap-1.5">
            <SmallButton onClick={tick}>클록 1번</SmallButton>
            <SmallButton plain onClick={() => { setWords(FIRST_WORDS); setLog([]); }}>처음부터</SmallButton>
          </div>
        </>
      }
      note="WE는 쓰기 신호다. 주소를 바꾸면 출력이 바로 바뀌지만, 저장된 값은 WE가 1일 때의 상승 에지에서만 바뀐다."
    >
      <div className="overflow-x-auto">
        <table className="mx-auto w-full max-w-md text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">메모리의 내용</caption>
          <thead><tr className={rowClass}>{["주소", "디코더 출력", "저장된 4비트", "십진수"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {words.map((w, i) => (
              <tr key={i} className={rowClass} style={i === address ? HIGHLIGHT : undefined} aria-current={i === address ? "true" : undefined}>
                <td className="px-2 py-1">{i} ({binary(i, 3)})</td>
                <td className="px-2 py-1" style={i === address ? { color: colors.orange, fontWeight: 700 } : undefined}>{i === address ? 1 : 0}</td>
                <td className="px-2 py-1 font-bold tracking-[0.3em]">{binary(w, 4)}</td>
                <td className="px-2 py-1">{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Measurements
        values={[
          ["선택한 주소", String(address)],
          ["읽은 값(출력)", binary(words[address], 4)],
          ["마지막 클록의 동작", log.length ? (log.at(-1)!.write ? `${log.at(-1)!.address}번 워드에 ${binary(log.at(-1)!.after, 4)} 저장` : "쓰기 없음") : "아직 없음"],
        ]}
      />
    </Panel>
  );
}

// ─── 6. 참조표(LUT) ─────────────────────────────────────────────────────────────

const LUT_NAMES = ["A", "B", "C"];
const LUT_PRESETS: Record<string, Bit[]> = {
  "A·B·C": lutConfig(3, (a, b, c) => Boolean(a && b && c)),
  다수결: lutConfig(3, (a, b, c) => a + b + c >= 2),
  "A ⊕ B ⊕ C": lutConfig(3, (a, b, c) => (a + b + c) % 2 === 1),
  멀티플렉서: lutConfig(3, (a, b, c) => Boolean(a ? c : b)),
};

export function LutExperiment() {
  const [config, setConfig] = useState(LUT_PRESETS["다수결"]);
  const [values, toggle] = useInputs(LUT_NAMES, { A: 1, B: 0, C: 1 });
  const row = unsignedValue(LUT_NAMES.map((n) => values[n]));
  const preset = Object.keys(LUT_PRESETS).find((k) => LUT_PRESETS[k].join() === config.join()) ?? "";
  const ones = config.flatMap((v, i) => (v ? [i] : []));
  return (
    <Panel
      title="설정 비트를 바꾸어 만드는 3입력 논리 함수"
      controls={
        <>
          <PresetButtons<string> label="함수 불러오기" options={Object.keys(LUT_PRESETS)} value={preset} onChange={(k) => setConfig(LUT_PRESETS[k])} />
          <InputToggles names={LUT_NAMES} values={values} onToggle={toggle} />
        </>
      }
      note="설정 비트를 누르면 0과 1이 바뀐다. 입력 A, B, C는 설정 비트 여덟 개 가운데 하나를 고르는 선택 입력으로 쓰인다."
    >
      <div className="overflow-x-auto">
        <table className="mx-auto w-full max-w-md text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">참조표의 설정 비트</caption>
          <thead><tr className={rowClass}>{["번호", "A B C", "설정 비트"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {config.map((bit, i) => (
              <tr key={i} className={rowClass} style={i === row ? HIGHLIGHT : undefined} aria-current={i === row ? "true" : undefined}>
                <td className="px-2 py-0.5">{i}</td>
                <td className="px-2 py-0.5">{bitsOf(i, 3).join(" ")}</td>
                <td className="px-2 py-0.5">
                  <button
                    type="button"
                    aria-pressed={bit === 1}
                    aria-label={`설정 비트 ${i}, 현재 ${bit}`}
                    onClick={() => setConfig(config.map((v, k) => (k === i ? 1 - v : v)) as Bit[])}
                    className="min-w-9 rounded border px-2 py-0.5 font-bold"
                    style={bit ? { background: colors.orange, borderColor: colors.orange, color: "#fff" } : { borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}
                  >
                    {bit}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-center font-mono text-sm font-semibold text-ink">Y = <Expr text={sumOfProducts(minimalCover(3, ones), LUT_NAMES)} /></p>
      <Measurements values={[["선택된 번호", String(row)], ["출력 Y", String(lutOutput(config, LUT_NAMES.map((n) => values[n])))], ["만들 수 있는 함수", "256가지"]]} />
    </Panel>
  );
}
