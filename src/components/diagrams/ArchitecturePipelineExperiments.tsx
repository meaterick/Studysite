"use client";

import { useState, type ReactNode } from "react";
import { josa } from "../../lib/companion/rules";
import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { DELAYS, PREDICTORS, SIGNAL_NAMES, clockDatapath, controlSignals, describeChange, issueSchedule, latencyOf, pipelineChart, pipelineTime, predictBranches, unitsOf, type Bit, type MachineState, type SignalName, type Signals } from "./architecturePipeline";
import { mono } from "./chart";
import { Bars, Measurements, PresetButtons, Slider, SmallButton, StepButtons, rowClass, thClass } from "./controls";
import { InputToggles, Panel } from "./LogicCircuitExperiments";
import { REGISTER_NAMES, SPECS, assemble, encode, hex, startCpu, type Instruction } from "./riscv";
import { StateGraph, type GraphEdge, type GraphNode } from "./StateGraph";

// 컴퓨터 구조론 CA-4 프로세서의 구조와 파이프라인 실험

const HIGHLIGHT = { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" };

// ─── 1. 단일 사이클 데이터패스 ───────────────────────────────────────────────────

/** 전선마다의 경로. 이름은 activeWires가 고른다. */
const WIRES: Record<string, string> = {
  pc: "M42,162 H68",
  pcAdd4: "M54,162 V30 H96",
  pcTarget: "M54,76 H312",
  next4: "M124,42 H376",
  target: "M340,88 H376",
  nextPc: "M390,65 H404 V8 H8 V162 H22",
  bus: "M124,162 H148 V128 M148,162 V239",
  rs1: "M148,128 H172",
  rs2: "M148,150 H172",
  rd: "M148,172 H172",
  immBits: "M148,239 H172",
  value1: "M244,134 H312",
  value2: "M244,180 H276",
  storeData: "M258,180 V230 H374 V198 H384",
  imm: "M244,239 H266 V200 H276",
  immTarget: "M266,200 V100 H312",
  operand: "M290,190 H312",
  address: "M352,159 H384",
  aluBack: "M366,159 V220 H452 V192 H462",
  load: "M440,159 H462",
  writeBack: "M476,175 H490 V280 H158 V194 H172",
};

const DOTS: [number, number][] = [[54, 162], [54, 76], [148, 150], [148, 162], [148, 172], [258, 180], [266, 200], [366, 159]];

/** 명령어와 제어 신호에 따라 값을 사용하는 전선 */
function activeWires(ins: Instruction, s: Signals, taken: boolean): Set<string> {
  const { format } = SPECS[ins.op];
  const on = ["pc", "pcAdd4", "nextPc", "bus", "rs1", "value1", "operand"];
  if (format !== "I") on.push("rs2");
  if (taken) on.push("pcTarget", "target", "immBits", "immTarget", "imm");
  else on.push("next4");
  if (s.ALUSrc) on.push("immBits", "imm");
  else on.push("value2");
  if (s.MemWrite) on.push("address", "storeData");
  if (s.RegWrite) on.push("rd", "writeBack", ...(s.MemToReg ? ["address", "load"] : ["aluBack"]));
  return new Set(on);
}

function DatapathGraphic({ ins, signals, taken = false, z }: { ins?: Instruction; signals?: Signals; taken?: boolean; z?: number }) {
  const active = ins && signals ? activeWires(ins, signals, taken) : null;
  const names = Object.keys(WIRES).sort((a, b) => Number(active?.has(a) ?? false) - Number(active?.has(b) ?? false));
  const text = (x: number, y: number, content: string, extra: { color?: string; anchor?: "start" | "middle" | "end"; size?: number; bold?: boolean; code?: boolean } = {}) => (
    <text key={`${x}-${y}`} x={x} y={y} textAnchor={extra.anchor ?? "middle"} fontSize={extra.size ?? 10.5} fontWeight={extra.bold === false ? 500 : 700} fontFamily={extra.code ? mono : undefined} fill={extra.color ?? ink}>{content}</text>
  );
  const port = (x: number, y: number, content: string, anchor: "start" | "end" = "start") => text(x, y, content, { anchor, size: 8.5, bold: false, color: inkSecondary });
  const box = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={5} fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.2} />;
  const mux = (x: number, y: number, h: number) => <path d={`M${x},${y} L${x + 14},${y + 9} V${y + h - 9} L${x},${y + h} Z`} fill={cardBg} stroke={ink} strokeWidth={1.3} />;
  const signal = (x: number, y: number, name: SignalName, label: string = name) => {
    const on = signals?.[name] === 1;
    return text(x, y, signals ? `${label}=${signals[name]}` : label, { size: 9, color: on ? colors.orange : colors.blue, code: true });
  };
  return (
    <g>
      {names.map((name) => <path key={name} d={WIRES[name]} fill="none" stroke={active?.has(name) ? colors.orange : inkMuted} strokeWidth={active?.has(name) ? 2.4 : 1.3} strokeOpacity={active && !active.has(name) ? 0.55 : 1} />)}
      {DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2.3} fill={inkMuted} />)}
      {box(22, 140, 20, 44)}
      {text(32, 165, "PC", { size: 10 })}
      {box(68, 130, 56, 64)}
      {text(96, 159, "명령어")}
      {text(96, 173, "메모리")}
      {box(172, 112, 72, 94)}
      {port(176, 131, "rs1")}
      {port(176, 153, "rs2")}
      {port(176, 175, "rd")}
      {port(176, 197, "쓰기")}
      {port(240, 137, "값 1", "end")}
      {port(240, 183, "값 2", "end")}
      {text(215, 157, "레지스터")}
      {text(215, 170, "파일")}
      {box(172, 226, 72, 26)}
      {text(208, 243, "즉시값 생성기", { size: 9.5 })}
      {/* 덧셈기 두 개 */}
      {[["M96,20 L124,33 V51 L96,64 V48 L104,42 L96,36 Z", 114, 45], ["M312,66 L340,79 V97 L312,110 V94 L320,88 L312,82 Z", 331, 91]].map(([d, x, y]) => (
        <g key={String(d)}>
          <path d={String(d)} fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.2} />
          {text(Number(x), Number(y) + 1, "+", { size: 13 })}
        </g>
      ))}
      <path d="M80,54 H96" stroke={inkMuted} strokeWidth={1.3} />
      {text(74, 58, "4", { size: 11 })}
      {/* ALU */}
      <path d="M312,112 L352,136 V182 L312,206 V168 L322,159 L312,150 Z" fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.2} />
      {text(338, 163, "ALU")}
      {box(384, 134, 56, 76)}
      {text(415, 175, "데이터")}
      {text(415, 188, "메모리")}
      {port(388, 156, "주소")}
      {port(388, 204, "쓰기")}
      {port(436, 156, "읽기", "end")}
      {mux(276, 164, 50)}
      {mux(462, 146, 58)}
      {mux(376, 28, 74)}
      {[[279, 183, "0"], [279, 203, "1"], [465, 162, "1"], [465, 195, "0"], [379, 45, "0"], [379, 91, "1"]].map(([x, y, t]) => text(Number(x), Number(y), String(t), { anchor: "start", size: 8.5, bold: false }))}
      {signal(208, 107, "RegWrite")}
      {signal(289, 158, "ALUSrc")}
      {signal(412, 128, "MemWrite")}
      {signal(462, 140, "MemToReg")}
      {signal(390, 116, "Branch")}
      {signals?.Branch === 1 && text(368, 149, `Z=${z}`, { size: 9, color: z ? colors.orange : colors.blue, code: true })}
      {text(334, 218, signals ? `M=${signals.m} S=${signals.s.toString(2).padStart(2, "0")}` : "M, S", { size: 9, color: colors.blue, code: true })}
    </g>
  );
}

const DATAPATH_VIEW = "0 0 500 288";

export const SingleCycleDatapath = () => (
  <DiagramFrame title="단일 사이클 데이터패스" viewBox={DATAPATH_VIEW} minWidth={470} caption="파란색 이름은 제어 장치가 정하는 신호다. 사다리꼴은 멀티플렉서이며, 신호의 값과 같은 번호의 입력을 고른다.">
    <DatapathGraphic />
  </DiagramFrame>
);

/** 그림 아래에 놓는 데이터패스. 좁은 화면에서는 상자의 여백까지 쓰고 옆으로 밀어 본다. */
const DatapathView = ({ label, ...props }: { label: string; ins: Instruction; signals: Signals; taken: boolean; z: number }) => (
  <div className="scroll-x max-sm:-mx-4 max-sm:px-2">
    <svg viewBox={DATAPATH_VIEW} role="img" aria-label={label} className="mx-auto block w-full" style={{ minWidth: 440, maxWidth: 640 }}><DatapathGraphic {...props} /></svg>
  </div>
);

const one = (text: string): Instruction => assemble(text).code[0];
const branch = (rs2: number, text: string): Instruction => ({ op: "beq", rd: 0, rs1: 11, rs2, imm: 12, text, line: 0 });

const DATAPATH_CODE = {
  "add t0, a1, a2": one("add t0, a1, a2"),
  "addi t0, a1, -2": one("addi t0, a1, -2"),
  "lw t0, 8(a0)": one("lw t0, 8(a0)"),
  "sw a1, 4(a0)": one("sw a1, 4(a0)"),
  "beq a1, a2, +12": branch(12, "beq a1, a2, +12"),
  "beq a1, a1, +12": branch(11, "beq a1, a1, +12"),
};
type DatapathCode = keyof typeof DATAPATH_CODE;
const DATAPATH_NAMES = Object.keys(DATAPATH_CODE) as DatapathCode[];

/** 실험에서 쓰는 시작 상태. 0x0008번지의 명령어를 실행한다. */
const DATAPATH_START: MachineState = { ...startCpu({ code: [], labels: {}, data: [], lines: [] }, { a0: 0x1000, a1: 7, a2: 5 }, { 0x1000: [3, 9, 4] }), pc: 8 };
const START_NOTE = "시작할 때 PC = 0x0008, a0 = 0x1000, a1 = 7, a2 = 5이고, 0x1000번지부터 3, 9, 4를 차례로 저장했다.";

const paren = (n: number) => (n < 0 ? `(${n})` : String(n));

export function DatapathExperiment() {
  const [name, setName] = useState<DatapathCode>("add t0, a1, a2");
  const ins = DATAPATH_CODE[name];
  const signals = controlSignals(encode(ins));
  const { values: v, next } = clockDatapath(ins, DATAPATH_START, signals);
  const { format } = SPECS[ins.op];
  const store = format === "S";
  const actions: Record<string, string> = {
    "명령어 메모리": `0x0008번지에서 ${josa(hex(v.word, 8), "을/를")} 읽는다`,
    "레지스터 읽기": `${REGISTER_NAMES[ins.rs1]} = ${ins.rs1 === 10 ? hex(v.value1) : v.value1}${format === "I" ? `, 즉시값 ${v.imm}` : `, ${REGISTER_NAMES[ins.rs2]} = ${v.value2}${format === "R" ? "" : `, 즉시값 ${v.imm}`}`}`,
    ALU: format === "B" ? `${v.value1} - ${v.b} = ${v.alu}이므로 Z = ${v.z}` : ins.rs1 === 10 ? `${hex(v.value1)} + ${v.b} = ${hex(v.alu)}` : `${v.value1} + ${paren(v.b)} = ${v.alu}`,
    "데이터 메모리": store ? `${hex(v.alu)}번지에 ${josa(String(v.value2), "을/를")} 쓴다` : `${hex(v.alu)}번지에서 ${josa(String(v.read), "을/를")} 읽는다`,
    "레지스터 쓰기": `${REGISTER_NAMES[v.rd]}에 ${josa(String(v.write), "을/를")} 쓴다`,
  };
  const units = unitsOf(ins);
  const finish = units.map((_, i) => units.slice(0, i + 1).reduce((sum, u) => sum + DELAYS[u], 0));
  return (
    <Panel title="명령어마다 값이 지나는 경로" controls={<PresetButtons label="명령어" options={DATAPATH_NAMES} value={name} onChange={setName} />} note={`${START_NOTE} 주황색은 이 명령어의 결과를 정하는 경로다.`}>
      <DatapathView label={`${name}을 실행할 때 값이 지나는 경로`} ins={ins} signals={signals} taken={v.taken} z={v.z} />
      <div className="scroll-x">
        <table className="w-full text-left text-xs tabular-nums">
          <caption className="sr-only">부품마다 하는 일과 끝나는 시각</caption>
          <thead><tr className={rowClass}>{["부품", "하는 일", "지연", "끝나는 시각"].map((h, i) => <th key={h} scope="col" className={`${thClass} ${i > 1 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody aria-live="polite">
            {units.map((unit, i) => (
              <tr key={unit} className={rowClass}>
                <th scope="row" className="whitespace-nowrap px-1 py-1 font-semibold text-ink sm:px-2">{unit}</th>
                <td className="px-1 py-1 text-ink-secondary sm:px-2">{actions[unit]}</td>
                <td className="whitespace-nowrap px-1 py-1 text-right font-mono sm:px-2">{DELAYS[unit]} ps</td>
                <td className="whitespace-nowrap px-1 py-1 text-right font-mono font-semibold sm:px-2">{finish[i]} ps</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Measurements values={[["다음 PC", hex(next.pc)], ["필요한 시간", `${finish[finish.length - 1]} ps`]]} />
    </Panel>
  );
}

// ─── 2. 제어 신호 ─────────────────────────────────────────────────────────────

const CONTROL_NAMES = DATAPATH_NAMES.filter((n) => n !== "beq a1, a2, +12");

export function ControlSignalExperiment() {
  const [name, setName] = useState<DatapathCode>("lw t0, 8(a0)");
  const [flipped, setFlipped] = useState<readonly SignalName[]>([]);
  const ins = DATAPATH_CODE[name];
  const right = controlSignals(encode(ins));
  const signals: Signals = { ...right, ...Object.fromEntries(flipped.map((n) => [n, (1 - right[n]) as Bit])) };
  const expected = describeChange(DATAPATH_START, clockDatapath(ins, DATAPATH_START, right).next);
  const { values, next } = clockDatapath(ins, DATAPATH_START, signals);
  const actual = describeChange(DATAPATH_START, next);
  const same = expected.join() === actual.join();
  const toggle = (n: string) => setFlipped(flipped.includes(n as SignalName) ? flipped.filter((f) => f !== n) : [...flipped, n as SignalName]);
  return (
    <Panel
      title="제어 신호를 바꾸었을 때의 결과"
      controls={
        <>
          <PresetButtons label="명령어" options={CONTROL_NAMES} value={name} onChange={(v) => { setName(v); setFlipped([]); }} />
          <InputToggles label="제어 신호" names={SIGNAL_NAMES} values={Object.fromEntries(SIGNAL_NAMES.map((n) => [n, signals[n]]))} onToggle={toggle} />
          <SmallButton onClick={() => setFlipped([])} disabled={flipped.length === 0}>올바른 신호로</SmallButton>
        </>
      }
      note={`${START_NOTE} 명령어를 고르면 올바른 신호로 시작한다.`}
    >
      <DatapathView label={`${name}을 지금의 제어 신호로 실행한 경로`} ins={ins} signals={signals} taken={values.taken} z={values.z} />
      <div className="scroll-x">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">다음 상승 에지에서 바뀌는 값</caption>
          <thead><tr className={rowClass}>{["", "다음 상승 에지에서 저장되는 값"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody aria-live="polite">
            {([["올바른 신호", expected], ["지금 신호", actual]] as const).map(([label, changes]) => (
              <tr key={label} className={rowClass}>
                <th scope="row" className="whitespace-nowrap px-1 py-1.5 font-semibold text-ink sm:px-2">{label}</th>
                <td className="px-1 py-1.5 font-mono text-ink sm:px-2">{changes.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm font-semibold" aria-live="polite" style={{ color: same ? colors.green : colors.red }}>
        {flipped.length === 0 ? "모든 신호가 올바르다." : same ? `${josa(flipped.join(", "), "을/를")} 바꾸었지만 결과가 같다.` : `${josa(flipped.join(", "), "을/를")} 바꾸어 결과가 달라졌다.`}
      </p>
    </Panel>
  );
}

// ─── 3. 파이프라인의 시간 ─────────────────────────────────────────────────────────

const STAGES = ["IF", "ID", "EX", "MEM", "WB"] as const;
type Stage = (typeof STAGES)[number];
const STAGE_COLOR: Record<Stage, string> = { IF: colors.blue, ID: colors.aqua, EX: colors.orange, MEM: colors.violet, WB: colors.green };
const STAGE_DELAY: Record<Stage, number> = { IF: 200, ID: 100, EX: 200, MEM: 200, WB: 100 };

function StageCell({ x, y, w, h, stage, label = stage, waiting = false, size = 9.5 }: { x: number; y: number; w: number; h: number; stage: Stage; label?: string; waiting?: boolean; size?: number }) {
  return (
    <g>
      <rect x={x + 0.8} y={y} width={w - 1.6} height={h} rx={3} fill={waiting ? cardBg : STAGE_COLOR[stage]} stroke={STAGE_COLOR[stage]} strokeWidth={1.2} strokeDasharray={waiting ? "3 2" : undefined} />
      <text x={x + w / 2} y={y + h / 2 + size * 0.36} textAnchor="middle" fontSize={size} fontWeight="700" fill={waiting ? inkSecondary : "#fff"}>{label}</text>
    </g>
  );
}

export function PipelineOverlap() {
  const x = (ps: number) => 66 + ps * 0.156;
  const label = (y: number, i: number) => <text x={60} y={y + 13} textAnchor="end" fontSize="10.5" fontWeight="600" fill={ink}>명령어 {i + 1}</text>;
  return (
    <DiagramFrame title="적재 명령어 세 개를 실행하는 시간" viewBox="0 0 462 246" minWidth={330} maxWidth={600} caption="파이프라인에서는 모든 단계가 200 ps의 클록에 맞추어 진행한다. ID와 WB의 옅은 부분은 계산이 끝난 뒤 또는 시작하기 전에 남는 시간이다.">
      {[0, 400, 800, 1200, 1600, 2000, 2400].map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={22} y2={228} stroke={gridline} strokeWidth={1} />
          <text x={x(t)} y={241} textAnchor="middle" fontSize="9.5" fill={inkMuted}>{t}</text>
        </g>
      ))}
      <text x={8} y={14} fontSize="11.5" fontWeight="700" fill={ink}>단일 사이클: 800 ps마다 명령어 하나를 시작한다</text>
      {[0, 1, 2].map((i) => {
        const y = 26 + i * 26;
        let at = i * 800;
        return (
          <g key={i}>
            {label(y, i)}
            {STAGES.map((stage) => {
              const from = at;
              at += STAGE_DELAY[stage];
              return <StageCell key={stage} x={x(from)} y={y} w={x(at) - x(from)} h={19} stage={stage} size={STAGE_DELAY[stage] < 200 ? 7.5 : 9.5} />;
            })}
          </g>
        );
      })}
      <text x={8} y={122} fontSize="11.5" fontWeight="700" fill={ink}>파이프라인: 200 ps마다 명령어 하나를 시작한다</text>
      {[0, 1, 2].map((i) => {
        const y = 134 + i * 26;
        return (
          <g key={i}>
            {label(y, i)}
            {STAGES.map((stage, k) => {
              const from = (i + k) * 200;
              const half = STAGE_DELAY[stage] < 200;
              return (
                <g key={stage}>
                  {half && <rect x={x(from) + 0.8} y={y} width={x(200) - x(0) - 1.6} height={19} rx={3} fill={STAGE_COLOR[stage]} opacity={0.22} />}
                  <StageCell x={x(from + (stage === "ID" ? 100 : 0))} y={y} w={x(STAGE_DELAY[stage]) - x(0)} h={19} stage={stage} size={half ? 7.5 : 9.5} />
                </g>
              );
            })}
          </g>
        );
      })}
      <text x={x(2400)} y={226} textAnchor="end" fontSize="9.5" fill={inkMuted}>시간(ps)</text>
    </DiagramFrame>
  );
}

const SPLITS = {
  "1단계": [["모든 일", 800]],
  "2단계": [["IF·ID", 300], ["EX·MEM·WB", 500]],
  "5단계": STAGES.map((s): [string, number] => [s, STAGE_DELAY[s]]),
  "8단계": ["IF 앞", "IF 뒤", "ID", "EX 앞", "EX 뒤", "MEM 앞", "MEM 뒤", "WB"].map((s): [string, number] => [s, 100]),
} satisfies Record<string, [string, number][]>;
type Split = keyof typeof SPLITS;

const picoseconds = (ps: number) => (ps >= 1e6 ? `${(ps / 1e6).toLocaleString("ko-KR", { maximumFractionDigits: 1 })} µs` : `${ps.toLocaleString("ko-KR")} ps`);

export function PipelineStagesExperiment() {
  const [split, setSplit] = useState<Split>("5단계");
  const [n, setN] = useState(3);
  const [register, setRegister] = useState(0);
  const stages = SPLITS[split] as [string, number][];
  const delays = stages.map(([, d]) => d);
  const { clock, clocks, total, latency } = pipelineTime(n, delays, register);
  const overhead = stages.length > 1 ? register : 0;
  return (
    <Panel
      title="단계를 나누는 방법과 실행 시간"
      controls={
        <>
          <PresetButtons label="단계의 수" options={Object.keys(SPLITS) as Split[]} value={split} onChange={setSplit} />
          <PresetButtons label="명령어의 수" options={[1, 3, 100, 1_000_000]} value={n} onChange={setN} formatLabel={(v) => v.toLocaleString("ko-KR")} />
          <Slider label="파이프라인 레지스터의 지연" value={register} min={0} max={60} step={10} onChange={setRegister} format={(v) => `${v} ps`} color="var(--series-orange)" />
        </>
      }
      note="정지가 없는 경우의 시간이다. 단계가 하나이면 파이프라인 레지스터가 없으므로 그 지연을 더하지 않는다."
    >
      <Bars
        max={Math.max(...delays) + 60}
        rows={stages.map(([label, d]) => ({
          label,
          text: `${d} ps`,
          parts: [
            { value: d, color: colors.blue, name: "계산" },
            { value: overhead, color: colors.orange, name: "파이프라인 레지스터" },
            { value: clock - overhead - d, color: "color-mix(in srgb, var(--text-muted) 32%, transparent)", name: "남는 시간" },
          ],
        }))}
      />
      <Measurements values={[["클록 주기", `${clock} ps`], ["클록 수", clocks.toLocaleString("ko-KR")], ["전체 실행 시간", picoseconds(total)], ["단일 사이클의 몇 배", `${((n * 800) / total).toFixed(2)}배`], ["명령어 하나의 응답 시간", picoseconds(latency)]]} />
    </Panel>
  );
}

// ─── 4. 데이터 해저드 ───────────────────────────────────────────────────────────

const LABEL_W = 106;
const CELL_W = 30;
const ROW_H = 26;

/** 클록마다 명령어가 있는 단계를 그린 시간표. cells는 (클록, 단계, 글, 대기 여부)의 목록이다. */
function ClockChart({ rows, clocks, label, children }: { rows: { name: string; cells: { clock: number; stage: Stage; label?: string; waiting?: boolean }[] }[]; clocks: number; label: string; children?: ReactNode }) {
  const height = 22 + rows.length * ROW_H + 4;
  const width = LABEL_W + clocks * CELL_W + 4;
  return (
    <div className="scroll-x">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="block" style={{ width: "100%", minWidth: width * 0.86, maxWidth: width * 1.25 }}>
        {Array.from({ length: clocks }, (_, i) => (
          <g key={i}>
            <text x={LABEL_W + (i + 0.5) * CELL_W} y={13} textAnchor="middle" fontSize="10" fill={inkMuted}>{i + 1}</text>
            <line x1={LABEL_W + i * CELL_W} x2={LABEL_W + i * CELL_W} y1={18} y2={height - 2} stroke={gridline} strokeWidth={1} />
          </g>
        ))}
        <text x={LABEL_W - 8} y={13} textAnchor="end" fontSize="10" fill={inkMuted}>클록</text>
        {rows.map((row, i) => {
          const y = 22 + i * ROW_H;
          return (
            <g key={i}>
              <text x={LABEL_W - 8} y={y + 14} textAnchor="end" fontSize="10" fontWeight="600" fontFamily={mono} fill={ink}>{row.name}</text>
              {row.cells.map((c) => <StageCell key={c.clock} x={LABEL_W + (c.clock - 1) * CELL_W} y={y} w={CELL_W} h={20} {...c} />)}
            </g>
          );
        })}
        {children}
      </svg>
    </div>
  );
}

const HAZARD_CODE = {
  "계산 결과 사용": "add t0, a0, a1\nsub t1, t0, a2\nand t2, t0, a3\nor t3, t0, a4",
  "적재 직후 사용": "lw t0, 0(a0)\nadd t1, t0, a1\nsub t2, t0, a2",
  "재배치 전": "lw t1, 0(a0)\nlw t2, 4(a0)\nadd t3, t1, t2\nsw t3, 12(a0)\nlw t4, 8(a0)\nadd t5, t1, t4\nsw t5, 16(a0)",
  "재배치 후": "lw t1, 0(a0)\nlw t2, 4(a0)\nlw t4, 8(a0)\nadd t3, t1, t2\nsw t3, 12(a0)\nadd t5, t1, t4\nsw t5, 16(a0)",
};
type HazardCode = keyof typeof HAZARD_CODE;

export function PipelineHazardExperiment() {
  const [name, setName] = useState<HazardCode>("계산 결과 사용");
  const [method, setMethod] = useState<"정지" | "전달">("정지");
  const { code } = assemble(HAZARD_CODE[name]);
  const { rows, forwards, clocks, stalls } = pipelineChart(code, method === "전달");
  const chart = rows.map((r) => ({
    name: r.ins.text,
    cells: [
      ...Array.from({ length: r.ID - r.IF }, (_, k) => ({ clock: r.IF + k, stage: "IF" as const, waiting: k < r.ID - r.IF - 1 })),
      ...Array.from({ length: r.EX - r.ID }, (_, k) => ({ clock: r.ID + k, stage: "ID" as const, waiting: k < r.EX - r.ID - 1 })),
      ...(["EX", "MEM", "WB"] as const).map((stage, k) => ({ clock: r.EX + k, stage })),
    ],
  }));
  const reasons = rows.flatMap((r, i) => (r.stalls ? [`${i + 1}번 명령어는 ${josa(REGISTER_NAMES[r.waits!], "이/가")} 나올 때까지 ${r.stalls}클록 기다린다.`] : []));
  return (
    <Panel
      title="데이터 해저드와 정지, 전달"
      controls={
        <>
          <PresetButtons label="프로그램" options={Object.keys(HAZARD_CODE) as HazardCode[]} value={name} onChange={setName} />
          <PresetButtons label="해결 방법" options={["정지", "전달"] as const} value={method} onChange={setMethod} />
        </>
      }
      note="점선 테두리는 다음 단계로 가지 못하고 기다리는 클록이다. 화살표는 전달을 나타내며, 주황색은 EX/MEM에서, 보라색은 MEM/WB에서 보낸 값이다. 레지스터 파일은 클록의 앞 절반에 쓰고 뒤 절반에 읽는다."
    >
      <ClockChart rows={chart} clocks={clocks} label={`${name} 프로그램을 ${josa(method, "(으)로")} 처리한 파이프라인의 시간표. ${clocks}클록이 걸린다.`}>
        {forwards.map((f, k) => {
          const x = LABEL_W + (rows[f.to].EX - 1) * CELL_W;
          const color = f.source === "EX/MEM" ? colors.orange : colors.violet;
          const y1 = 22 + f.from * ROW_H + 10;
          const y2 = 22 + f.to * ROW_H + 10;
          return (
            <g key={k} stroke={cardBg} strokeWidth={0.8}>
              <path d={`M${x},${y1} L${x},${y2 - 8}`} fill="none" stroke={cardBg} strokeWidth={5} />
              <path d={`M${x},${y1} L${x},${y2 - 6}`} fill="none" stroke={color} strokeWidth={2.2} />
              <circle cx={x} cy={y1} r={3.4} fill={color} />
              <path d={`M${x},${y2 + 2} L${x - 5},${y2 - 7} H${x + 5} Z`} fill={color} />
            </g>
          );
        })}
      </ClockChart>
      <p className="min-h-[2.5rem] text-sm text-ink-secondary" aria-live="polite">{reasons.length ? reasons.join(" ") : "기다리는 명령어가 없다."}</p>
      <Measurements values={[["클록 수", String(clocks)], ["정지한 클록", String(stalls)], ["정지가 없을 때", `${code.length + 4}클록`]]} />
    </Panel>
  );
}

export function ForwardingPaths() {
  const wire = (d: string, color: string = inkMuted, width = 1.5) => <path d={d} fill="none" stroke={color} strokeWidth={width} />;
  const tip = (x: number, y: number, color: string = inkMuted) => <path d={`M${x},${y} l-7,-3.6 v7.2 Z`} fill={color} />;
  const register = (x: number, name: string) => (
    <g key={name}>
      <rect x={x} y={26} width={20} height={132} rx={3} fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.3} />
      <text x={x + 10} y={18} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={ink}>{name}</text>
    </g>
  );
  const mux = (y: number) => <path d={`M92,${y} L104,${y + 8} V${y + 38} L92,${y + 46} Z`} fill={cardBg} stroke={ink} strokeWidth={1.3} />;
  return (
    <DiagramFrame title="ALU의 입력으로 값을 전달하는 경로" viewBox="0 0 400 214" minWidth={320} maxWidth={560} caption="주황색은 바로 앞 명령어의 결과를, 보라색은 두 번째 앞 명령어의 결과나 적재한 값을 전달하는 경로다. 멀티플렉서는 레지스터에서 읽은 값과 두 전달 값 가운데 하나를 고른다.">
      {wire("M36,50 H92")}
      {wire("M36,118 H92")}
      {tip(92, 50)}
      {tip(92, 118)}
      {/* 앞 명령어의 결과(EX/MEM) */}
      {wire("M222,86 H238 V176 H66 V66 H92 M66,134 H92", colors.orange, 2.2)}
      {tip(92, 66, colors.orange)}
      {tip(92, 134, colors.orange)}
      {/* 두 번째 앞 명령어의 결과(MEM/WB) */}
      {wire("M390,86 V200 H52 V80 H92 M52,148 H92", colors.violet, 2.2)}
      {tip(92, 80, colors.violet)}
      {tip(92, 148, colors.violet)}
      {[[66, 134], [52, 148]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={2.6} fill={i ? colors.violet : colors.orange} />)}
      <circle cx={238} cy={86} r={2.6} fill={colors.orange} />
      {wire("M104,66 H130 M104,134 H130")}
      {wire("M174,100 H188 V86 H202")}
      {tip(202, 86)}
      {wire("M222,86 H256")}
      {tip(256, 86)}
      {wire("M314,86 H330")}
      {tip(330, 86)}
      {wire("M350,86 H390", colors.violet, 2.2)}
      {register(16, "ID/EX")}
      {mux(42)}
      {mux(110)}
      <path d="M130,48 L174,76 V124 L130,152 V110 L140,100 L130,90 Z" fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.3} />
      <text x={156} y={104} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={ink}>ALU</text>
      {register(202, "EX/MEM")}
      <rect x={256} y={58} width={58} height={56} rx={5} fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.3} />
      <text x={285} y={83} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={ink}>데이터</text>
      <text x={285} y={97} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={ink}>메모리</text>
      {register(330, "MEM/WB")}
      <text x={150} y={171} textAnchor="middle" fontSize="10" fontWeight="600" fill={colors.orange}>EX/MEM에서 전달</text>
      <text x={290} y={195} textAnchor="middle" fontSize="10" fontWeight="600" fill={colors.violet}>MEM/WB에서 전달</text>
    </DiagramFrame>
  );
}

// ─── 5. 제어 해저드와 분기 예측 ─────────────────────────────────────────────────────

export function BranchFlush() {
  const line = (start: number, count: number, name: string) => ({ name, cells: STAGES.slice(0, count).map((stage, k) => ({ clock: start + k, stage })) });
  const cancel = (start: number, count: number, name: string) => {
    const row = line(start, count, name);
    return { name, cells: [...row.cells, { clock: start + count, stage: STAGES[count], label: "취소", waiting: true }] };
  };
  const clocks = 8;
  const width = LABEL_W + clocks * CELL_W + 4;
  return (
    <figure className="diagram-frame not-prose bleed my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <div className="border-b border-[var(--border-hairline)] px-4 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted max-sm:hidden">그림 · Diagram</p>
        <h4 className="text-sm font-semibold text-ink">분기가 이동할 때 취소되는 명령어</h4>
      </div>
      <div className="flex justify-center p-4">
        <div className="w-full" style={{ maxWidth: width * 1.25 }}>
          <ClockChart clocks={clocks} label="분기 명령어가 클록 3에서 이동을 정하면, 그동안 인출한 두 명령어를 취소하고 클록 4에 이동할 곳의 명령어를 인출한다." rows={[line(1, 5, "beq"), cancel(2, 2, "다음 명령어"), cancel(3, 1, "그다음 명령어"), line(4, 5, "이동할 곳")]}>
            <line x1={LABEL_W + 3 * CELL_W} x2={LABEL_W + 3 * CELL_W} y1={18} y2={22 + 4 * ROW_H} stroke={colors.red} strokeWidth={1.6} strokeDasharray="4 3" />
          </ClockChart>
        </div>
      </div>
      <figcaption className="border-t border-[var(--border-hairline)] px-4 py-2.5 text-xs text-ink-secondary">beq는 클록 3의 EX에서 조건을 확인한다. 빨간 점선에서 이동이 정해지고, 그때까지 인출한 두 명령어는 레지스터와 메모리를 바꾸기 전에 취소된다.</figcaption>
    </figure>
  );
}

const repeat = (pattern: string, times: number) => Array.from({ length: times }, () => [...pattern]).flat().map((c) => c === "T");
const OUTCOMES = {
  "반복문(5회)": repeat("TTTTN", 4),
  "번갈아 이동": repeat("TN", 10),
  "대부분 이동 안 함": repeat("NNNTNNNNTN", 2),
  "규칙 없음": repeat("TNNTTNTTNTNNTTTNTNNT", 1),
};
type Outcome = keyof typeof OUTCOMES;

const COUNTER_NODES: GraphNode[] = ["이동 안 함", "이동 안 함", "이동", "이동"].map((detail, i) => ({ id: String(i), x: 54 + i * 102, y: 88, label: i.toString(2).padStart(2, "0"), detail }));
const COUNTER_EDGES: GraphEdge[] = [
  { from: "0", to: "0", label: "N", bend: 90 },
  ...[0, 1, 2].flatMap((i): GraphEdge[] => [{ from: String(i), to: String(i + 1), label: "T", bend: 13 }, { from: String(i + 1), to: String(i), label: "N", bend: 13 }]),
  { from: "3", to: "3", label: "T", bend: 90 },
];

export function BranchPredictorExperiment() {
  const [name, setName] = useState<Outcome>("반복문(5회)");
  const [done, setDone] = useState(0);
  const outcomes = OUTCOMES[name];
  const records = Object.fromEntries(PREDICTORS.map((p) => [p, predictBranches(outcomes, p)])) as Record<(typeof PREDICTORS)[number], ReturnType<typeof predictBranches>>;
  const two = records["2비트"];
  const state = done ? two[done - 1].next : 0;
  const last = done ? two[done - 1] : null;
  const edge = last ? COUNTER_EDGES.findIndex((e) => e.from === String(last.state) && e.to === String(last.next) && e.label === (last.actual ? "T" : "N")) : undefined;
  const hits = (p: (typeof PREDICTORS)[number]) => records[p].slice(0, done).filter((r) => r.predicted === r.actual).length;
  return (
    <Panel
      title="분기 예측기의 상태와 정확도"
      controls={
        <>
          <PresetButtons label="분기의 결과" options={Object.keys(OUTCOMES) as Outcome[]} value={name} onChange={(v) => { setName(v); setDone(0); }} />
          <div className="flex flex-wrap gap-1.5">
            <StepButtons onNext={() => setDone(done + 1)} onReset={() => setDone(0)} done={done >= outcomes.length} />
            <SmallButton onClick={() => setDone(outcomes.length)} disabled={done >= outcomes.length}>끝까지 실행</SmallButton>
          </div>
        </>
      }
      note="T는 이동한 분기, N은 이동하지 않은 분기다. 그림은 2비트 예측기의 상태이며, 상태 10과 11에서 이동한다고 예측한다. 표에서 ✕는 예측이 틀린 분기다. 두 예측기 모두 이동하지 않는다고 예측하는 상태에서 시작한다."
    >
      <div className="scroll-x">
        <svg viewBox="0 0 414 136" role="img" aria-label={`2비트 예측기의 상태 전이도. 지금 상태는 ${state.toString(2).padStart(2, "0")}`} className="mx-auto block w-full" style={{ minWidth: 300, maxWidth: 520 }}>
          <StateGraph nodes={COUNTER_NODES} edges={COUNTER_EDGES} current={String(state)} lastEdge={edge} radius={31} fontSize={10} />
        </svg>
      </div>
      <div className="scroll-x">
        <table className="w-full text-center font-mono text-xs">
          <caption className="sr-only">분기마다의 실제 결과와 예측 결과</caption>
          <tbody>
            <tr className={rowClass}>
              <th scope="row" className="whitespace-nowrap px-1 py-1 text-left font-sans font-medium text-ink-muted">실제 결과</th>
              {outcomes.map((o, i) => <td key={i} className="py-1 font-bold" style={{ ...(i === done - 1 ? HIGHLIGHT : {}), color: i < done ? ink : inkMuted }}>{i < done ? (o ? "T" : "N") : "·"}</td>)}
            </tr>
            {PREDICTORS.map((p) => (
              <tr key={p} className={rowClass}>
                <th scope="row" className="whitespace-nowrap px-1 py-1 text-left font-sans font-medium text-ink-muted">{p}</th>
                {records[p].map((r, i) => <td key={i} className="py-1 font-bold" style={{ ...(i === done - 1 ? HIGHLIGHT : {}), color: i >= done ? inkMuted : r.predicted === r.actual ? inkSecondary : colors.red }}>{i < done ? (r.predicted === r.actual ? (r.predicted ? "T" : "N") : "✕") : "·"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Measurements values={PREDICTORS.map((p) => [p === "항상 이동" ? "항상 이동한다고 예측" : `${p} 예측기`, `${hits(p)} / ${done}번 맞음`])} />
    </Panel>
  );
}

// ─── 6. 여러 명령어의 동시 발행 ───────────────────────────────────────────────────

const ISSUE_CODE = assemble("lw t0, 0(a0)\nadd t1, t0, a1\nsub t2, a2, a3\nmul t3, t2, a4\nadd t4, t1, t3\nlw t0, 4(a0)\nadd t5, t0, a1").code;

export function IssueScheduleExperiment() {
  const [width, setWidth] = useState(1);
  const [order, setOrder] = useState<"프로그램 순서" | "비순차">("프로그램 순서");
  const [renaming, setRenaming] = useState<"사용 안 함" | "사용">("사용 안 함");
  const { start, clocks } = issueSchedule(ISSUE_CODE, { width, outOfOrder: order === "비순차", renaming: renaming === "사용" });
  const stageOf = (ins: Instruction): Stage => (ins.op === "lw" ? "MEM" : ins.op === "mul" ? "ID" : "EX");
  const rows = ISSUE_CODE.map((ins, i) => ({ name: ins.text, cells: Array.from({ length: latencyOf(ins) }, (_, k) => ({ clock: start[i] + k, stage: stageOf(ins), label: ins.op === "lw" ? "적재" : ins.op === "mul" ? "곱셈" : "계산" })) }));
  return (
    <Panel
      title="발행 폭과 실행 순서에 따른 클록 수"
      controls={
        <>
          <PresetButtons label="발행 폭" options={[1, 2, 4]} value={width} onChange={setWidth} />
          <PresetButtons label="실행 순서" options={["프로그램 순서", "비순차"] as const} value={order} onChange={setOrder} />
          <PresetButtons label="레지스터 이름 바꾸기" options={["사용 안 함", "사용"] as const} value={renaming} onChange={setRenaming} />
        </>
      }
      note="실행 단계만 그렸다. 적재와 곱셈은 3클록, 나머지는 1클록 뒤에 결과가 나온다. 연산 장치는 충분히 많다고 가정한다."
    >
      <ClockChart rows={rows} clocks={13} label={`발행 폭 ${width}, ${order}로 실행한 시간표. ${clocks}클록이 걸린다.`} />
      <Measurements values={[["클록 수", String(clocks)], ["클록당 명령어 수(IPC)", (ISSUE_CODE.length / clocks).toFixed(2)]]} />
    </Panel>
  );
}
