"use client";

import { useState } from "react";
import { colors, inkMuted } from "./DiagramFrame";
import { Axes, linear, linePath, sample } from "./chart";
import { Bars, Measurements, PresetButtons, Slider, SmallButton, StepButtons, rowClass, thClass } from "./controls";
import { InputToggles, Panel, useInputs } from "./LogicCircuitExperiments";
import { signedValue, unsignedValue } from "./logicSimulations";
import { TINY_CODE_LENGTH, TINY_PROGRAMS, amdahl, amdahlLimit, cpuTime, powerModel, tinyDecode, tinyStart, tinyStep, type Machine } from "./architectureSimulations";

const HIGHLIGHT = { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" };
const binary = (value: number, width: number) => value.toString(2).padStart(width, "0");
/** 8비트를 네 자리씩 나누어 적는다. */
const byte = (value: number) => `${binary(value >> 4, 4)} ${binary(value & 15, 4)}`;

// ─── 1. 같은 8비트의 여러 해석 ───────────────────────────────────────────────────

const WORD_BITS = ["B7", "B6", "B5", "B4", "B3", "B2", "B1", "B0"];

export function WordMeaningExperiment() {
  const [values, toggle] = useInputs(WORD_BITS, { B7: 0, B6: 1, B5: 0, B4: 0, B3: 1, B2: 1, B1: 0, B0: 1 });
  const bits = WORD_BITS.map((n) => values[n]);
  const word = unsignedValue(bits);
  const rows: [string, string, string][] = [
    ["부호 없는 정수", String(word), "비트마다 가중치를 더한다"],
    ["부호 있는 정수", String(signedValue(bits)), "2의 보수로 읽는다"],
    ["문자(ASCII)", word >= 33 && word <= 126 ? String.fromCharCode(word) : word === 32 ? "공백" : word < 128 ? "제어 문자" : "정해지지 않음", "문자 번호로 읽는다"],
    ["예제 컴퓨터의 명령어", tinyDecode(word).text, `연산 코드 ${binary(word >> 4, 4)}, 주소 ${word & 15}`],
  ];
  return (
    <Panel title="같은 8비트를 해석하는 네 가지 방법" controls={<InputToggles names={WORD_BITS} values={values} onToggle={toggle} />} note="메모리에는 비트만 저장된다. 그 비트를 어떤 규칙으로 읽는지는 프로그램과 프로세서가 정한다.">
      <p className="text-center font-mono text-lg font-semibold tabular-nums tracking-wider text-ink">{byte(word)}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums" aria-live="polite">
          <caption className="sr-only">8비트의 해석</caption>
          <thead><tr className={rowClass}>{["읽는 방법", "결과", "규칙"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(([name, result, rule]) => (
              <tr key={name} className={rowClass}>
                <th scope="row" className="px-1 py-1.5 font-medium text-ink sm:px-2">{name}</th>
                <td className="px-1 py-1.5 font-mono font-bold text-ink sm:px-2">{result}</td>
                <td className="px-1 py-1.5 text-ink-secondary sm:px-2">{rule}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 2. 명령어 실행 과정 ──────────────────────────────────────────────────────────

type ProgramName = keyof typeof TINY_PROGRAMS;

export function InstructionCycleExperiment() {
  const [name, setName] = useState<ProgramName>("5 + 3 계산");
  const [state, setState] = useState(tinyStart(TINY_PROGRAMS["5 + 3 계산"]));
  const load = (next: ProgramName) => { setName(next); setState(tinyStart(TINY_PROGRAMS[next])); };
  // 인출, 해독, 실행을 이어서 처리해 명령어 하나를 끝낸다.
  const finish = () => {
    let s = state;
    do s = tinyStep(s); while (s.phase !== "인출" && !s.halted);
    setState(s);
  };
  const codeLength = TINY_CODE_LENGTH[name];
  const instruction = state.ir === null ? null : tinyDecode(state.ir);
  const cells = "px-1.5 py-0.5";
  return (
    <Panel
      title="예제 컴퓨터의 명령어 실행 과정"
      controls={
        <>
          <PresetButtons label="프로그램" options={Object.keys(TINY_PROGRAMS) as ProgramName[]} value={name} onChange={load} />
          <div className="flex flex-wrap gap-1.5">
            <StepButtons onNext={() => setState(tinyStep(state))} onReset={() => load(name)} done={state.halted} />
            <SmallButton onClick={finish} disabled={state.halted}>명령어 하나 실행</SmallButton>
          </div>
        </>
      }
      note="색칠한 줄은 방금 읽거나 쓴 주소다. 메모리의 오른쪽 칸에는 명령어로 읽은 뜻이나 데이터의 십진수를 적었다."
    >
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-3 py-2 text-sm text-ink" aria-live="polite">
        <span className="mr-2 font-semibold" style={{ color: colors.blue }}>{state.halted ? "종료" : `다음 단계: ${state.phase}`}</span>
        <span className="text-ink-secondary">{state.note}</span>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-[150px]">
          <Measurements
            values={[
              ["PC(다음 명령어의 주소)", `${state.pc} (${binary(state.pc, 4)})`],
              ["IR(실행 중인 명령어)", state.ir === null ? "비어 있음" : `${byte(state.ir)}`],
              ["IR의 뜻", state.phase === "해독" || !instruction ? "해독 전" : instruction.text],
              ["누산기 A", String(state.a)],
              ["끝난 명령어", `${state.count}개`],
            ]}
          />
        </div>
        <div className="min-w-0 flex-1 basis-[230px] overflow-x-auto">
          <table className="w-full text-center font-mono text-xs tabular-nums">
            <caption className="sr-only">메모리의 내용</caption>
            <thead><tr className={rowClass}>{["주소", "저장된 비트", "뜻"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
            <tbody>
              {state.memory.map((w, i) => (i < codeLength || i >= 13) && (
                <tr key={i} className={rowClass} style={i === state.touched ? HIGHLIGHT : undefined}>
                  <td className={cells}>{i}</td>
                  <td className={cells}>{byte(w)}</td>
                  <td className={`${cells} font-semibold`}>{i < codeLength ? tinyDecode(w).text : w}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

// ─── 3. CPU 시간 ────────────────────────────────────────────────────────────────

type MachineName = "컴퓨터 A" | "컴퓨터 B";

export function CpuTimeExperiment() {
  const [machines, setMachines] = useState<Record<MachineName, Machine>>({
    "컴퓨터 A": { instructions: 10, cpi: 2, ghz: 4 },
    "컴퓨터 B": { instructions: 10, cpi: 1.2, ghz: 3 },
  });
  const [edited, setEdited] = useState<MachineName>("컴퓨터 B");
  const m = machines[edited];
  const set = (part: Partial<Machine>) => setMachines({ ...machines, [edited]: { ...m, ...part } });
  const times = { a: cpuTime(machines["컴퓨터 A"]), b: cpuTime(machines["컴퓨터 B"]) };
  const ratio = times.a / times.b;
  return (
    <Panel
      title="두 컴퓨터의 CPU 시간 비교"
      controls={
        <>
          <PresetButtons label="값을 바꿀 컴퓨터" options={["컴퓨터 A", "컴퓨터 B"] as MachineName[]} value={edited} onChange={setEdited} />
          <Slider label="명령어 수" value={m.instructions} min={2} max={20} step={0.5} onChange={(v) => set({ instructions: v })} format={(v) => `${v * 10}억 개`} />
          <Slider label="CPI" value={m.cpi} min={0.4} max={4} step={0.1} onChange={(v) => set({ cpi: v })} format={(v) => v.toFixed(1)} />
          <Slider label="클록 주파수" value={m.ghz} min={1} max={5} step={0.1} onChange={(v) => set({ ghz: v })} format={(v) => `${v.toFixed(1)} GHz`} />
        </>
      }
      note="CPU 시간 = 명령어 수 × CPI ÷ 클록 주파수. 막대가 짧을수록 빠르다."
    >
      <Bars
        max={Math.max(times.a, times.b, 5)}
        rows={(["컴퓨터 A", "컴퓨터 B"] as MachineName[]).map((n, i) => ({
          label: `${n}: ${machines[n].instructions * 10}억 × ${machines[n].cpi.toFixed(1)} ÷ ${machines[n].ghz.toFixed(1)} GHz`,
          text: `${cpuTime(machines[n]).toFixed(2)}초`,
          parts: [{ value: cpuTime(machines[n]), color: i ? colors.orange : colors.blue }],
        }))}
      />
      <Measurements values={[["더 빠른 컴퓨터", Math.abs(ratio - 1) < 0.005 ? "같다" : ratio > 1 ? "컴퓨터 B" : "컴퓨터 A"], ["성능의 비", `${Math.max(ratio, 1 / ratio).toFixed(2)}배`], ["클록 수(A, B)", `${(machines["컴퓨터 A"].instructions * machines["컴퓨터 A"].cpi * 10).toFixed(0)}억, ${(machines["컴퓨터 B"].instructions * machines["컴퓨터 B"].cpi * 10).toFixed(0)}억`]]} />
    </Panel>
  );
}

// ─── 4. 암달의 법칙 ──────────────────────────────────────────────────────────────

export function AmdahlExperiment() {
  const [percent, setPercent] = useState(80);
  const [factor, setFactor] = useState(5);
  const p = percent / 100;
  const total = amdahl(p, factor);
  const limit = amdahlLimit(p);
  const plot = { left: 52, top: 12, width: 290, height: 130 };
  // 눈금이 여섯 칸을 넘지 않게 간격을 정하고, 상한의 점선이 맨 위에 붙지 않게 한 칸을 남긴다.
  const step = [0.5, 1, 2, 5].find((v) => (limit * 1.05) / v <= 6) ?? 10;
  const top = Math.ceil((limit * 1.05) / step) * step;
  const sx = linear(1, 50, plot.left, plot.left + plot.width);
  const sy = linear(0, top, plot.top + plot.height, plot.top);
  const yTicks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => step * i);
  return (
    <Panel
      title="일부만 빠르게 했을 때의 전체 속도 향상"
      controls={
        <>
          <Slider label="빠르게 할 부분의 비율" value={percent} min={10} max={95} step={5} onChange={setPercent} format={(v) => `${v}%`} />
          <Slider label="그 부분의 속도 향상" value={factor} min={1} max={50} step={1} onChange={setFactor} format={(v) => `${v}배`} color="var(--series-orange)" />
        </>
      }
      note="그래프의 점선은 그 부분의 시간이 0이 되었을 때의 속도 향상이다. 곡선은 이 값을 넘지 못한다."
    >
      <Bars
        max={100}
        rows={[
          { label: "개선 전", text: "100초", parts: [{ value: 100 - percent, color: inkMuted, name: "그대로인 부분" }, { value: percent, color: colors.orange, name: "빠르게 할 부분" }] },
          { label: "개선 후", text: `${(100 / total).toFixed(1)}초`, parts: [{ value: 100 - percent, color: inkMuted }, { value: percent / factor, color: colors.orange }] },
        ]}
      />
      <div className="overflow-x-auto">
        <svg viewBox="0 0 356 184" role="img" aria-label="부분의 속도 향상에 따른 전체 속도 향상 그래프" className="mx-auto block w-full" style={{ minWidth: 280, maxWidth: 480 }}>
          <Axes {...plot} sx={sx} sy={sy} xTicks={[1, 10, 20, 30, 40, 50]} yTicks={yTicks} xLabel="부분의 속도 향상(배)" yLabel="전체 속도 향상(배)" />
          <path d={`M${plot.left},${sy(limit)} H${plot.left + plot.width}`} stroke={colors.blue} strokeWidth={1.6} strokeDasharray="5 4" />
          <path d={linePath(sample((x) => amdahl(p, x), 1, 50, 98).map(([x, y]) => [sx(x), sy(y)]))} fill="none" stroke={colors.orange} strokeWidth={2.4} />
          <circle cx={sx(factor)} cy={sy(total)} r={4.5} fill={colors.orange} />
        </svg>
      </div>
      <Measurements values={[["전체 속도 향상", `${total.toFixed(2)}배`], ["상한", `${limit.toFixed(2)}배`], ["개선 후의 시간", `${(100 / total).toFixed(1)}초`]]} />
    </Panel>
  );
}

// ─── 5. 전압과 주파수 ─────────────────────────────────────────────────────────────

export function PowerExperiment() {
  const [v, setV] = useState(1);
  const [f, setF] = useState(1);
  const [cores, setCores] = useState(1);
  const possible = f <= v + 1e-9;
  const now = powerModel(v, f, cores);
  const row = (label: string, value: number, color: string) => ({ label, text: `${value.toFixed(2)}배`, parts: [{ value, color }] });
  return (
    <Panel
      title="전압, 주파수, 코어 수에 따른 전력과 시간"
      controls={
        <>
          <Slider label="전원 전압" value={v} min={0.6} max={1.2} step={0.05} onChange={setV} format={(x) => `${x.toFixed(2)}배`} />
          <Slider label="클록 주파수" value={f} min={0.5} max={1.2} step={0.05} onChange={setF} format={(x) => `${x.toFixed(2)}배`} color="var(--series-orange)" />
          <PresetButtons label="코어 수" options={[1, 2, 4]} value={cores} onChange={setCores} formatLabel={(n) => `${n}개`} />
        </>
      }
      note="전압 1, 주파수 1, 코어 1개일 때를 1로 둔 값이다. 스위칭 전력만 계산하고, 사용할 수 있는 최대 주파수가 전압에 비례하며 작업을 코어에 고르게 나눌 수 있다고 가정했다."
    >
      <Bars max={4} rows={[row("전력", now.power, colors.red), row("실행 시간", now.time, colors.blue), row("에너지(전력 × 시간)", now.energy, colors.aqua)]} />
      <p className="text-sm font-medium" aria-live="polite" style={{ color: possible ? "var(--text-secondary)" : colors.red }}>
        {possible ? "이 전압에서 동작할 수 있는 주파수다." : "주파수가 너무 높다. 전압을 높이거나 주파수를 낮추어야 동작한다."}
      </p>
    </Panel>
  );
}
