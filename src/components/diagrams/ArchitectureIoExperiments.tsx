"use client";

import { useState } from "react";
import { josa } from "../../lib/companion/rules";
import DiagramFrame, { card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { StateGraph, type GraphEdge, type GraphNode } from "./StateGraph";
import { IO_COST, LOOP_INSTRUCTIONS, RAID_SMALL_WRITE, accessBlock, busTransfer, ioShares, raidCapacity, raidLayout, raidSurvives, startCoherence, totalClocks, vectorGroups, type BusPhase, type CoherenceEvent, type CoherenceState, type Mesi, type RaidLevel } from "./architectureIo";
import { mono } from "./chart";
import { Bars, Measurements, PresetButtons, Slider, SmallButton, StepButtons, rowClass, thClass } from "./controls";
import { Panel } from "./LogicCircuitExperiments";
import { ArrowDefs, Box } from "./primitives";

// 컴퓨터 구조론 CA-6 입출력과 병렬 처리 실험

const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
const cellClass = "whitespace-nowrap px-1 py-1.5 font-mono tabular-nums sm:px-2";
const headClass = "whitespace-nowrap px-1 py-1.5 text-left font-sans font-medium text-ink sm:px-2";

// ─── 1. 버스와 메모리 맵 입출력 ─────────────────────────────────────────────────────

export function IoMemoryMap() {
  const devices: [name: string, range: string, color: string][] = [
    ["주기억장치", "0x00000~0x07FFF", colors.blue],
    ["출력 장치", "0x10000~0x10007", colors.orange],
    ["저장 장치", "0x20000~0x2001F", colors.aqua],
  ];
  const buses: [name: string, y: number][] = [["주소", 78], ["데이터", 98], ["제어", 118]];
  return (
    <DiagramFrame title="같은 버스에 연결된 메모리와 장치" viewBox="0 0 400 214" minWidth={320} maxWidth={560} caption="프로세서가 주소를 보내면 그 주소가 할당된 장치 하나만 응답한다. 주소의 범위는 이 레슨에서 사용하는 예다.">
      <Box x={110} y={8} w={120} h={38} label="프로세서" fontSize={13} />
      {buses.map(([name, y], i) => (
        <g key={name}>
          <path d={`M${155 + i * 15},46 V${y}`} stroke={inkSecondary} strokeWidth={1.6} />
          <circle cx={155 + i * 15} cy={y} r={2.8} fill={inkSecondary} />
          <path d={`M52,${y} H384`} stroke={ink} strokeWidth={2.4} />
          <text x={46} y={y + 4} textAnchor="end" fontSize="10.5" fill={inkSecondary}>{name}</text>
        </g>
      ))}
      {devices.map(([name, range, color], i) => {
        const x = 64 + i * 112;
        return (
          <g key={name}>
            {buses.map(([bus, y], b) => (
              <g key={bus}>
                <path d={`M${x + 28 + b * 22},${y} V150`} stroke={inkSecondary} strokeWidth={1.4} />
                <circle cx={x + 28 + b * 22} cy={y} r={2.6} fill={inkSecondary} />
              </g>
            ))}
            <rect x={x} y={150} width={100} height={48} rx={7} fill={tint(color, 20)} stroke={color} strokeWidth={1.4} />
            <text x={x + 50} y={170} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>{name}</text>
            <text x={x + 50} y={187} textAnchor="middle" fontSize="9" fontFamily={mono} fill={inkSecondary}>{range}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

const PHASE_COLOR: Record<BusPhase, string> = { 주소: colors.violet, 대기: "var(--border-strong)", 데이터: colors.blue };
const BUS = { megahertz: 100, bytes: 4 };

export function BusExperiment() {
  const [words, setWords] = useState(4);
  const [latency, setLatency] = useState(8);
  const rows = [false, true].map((burst) => {
    const segments = busTransfer(words, latency, burst);
    const clocks = totalClocks(segments);
    return { name: burst ? "버스트 전송" : "한 워드씩", segments, clocks, rate: (words * BUS.bytes * BUS.megahertz) / clocks };
  });
  const longest = rows[0].clocks;
  const at = (clock: number) => 4 + (clock / longest) * 322;
  return (
    <Panel
      title="버스로 데이터를 읽는 시간"
      controls={
        <>
          <PresetButtons label="읽을 데이터" options={[1, 4, 8, 16]} value={words} onChange={setWords} formatLabel={(v) => `${v}워드`} />
          <Slider label="메모리의 대기 시간" value={latency} min={0} max={20} step={1} onChange={setLatency} format={(v) => `${v}클록`} />
        </>
      }
      note="버스는 100 MHz로 동작하고 한 클록에 4바이트를 보낸다. 주소를 보내는 데 1클록이 걸린다."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 330 118" role="img" aria-label={`한 워드씩 읽으면 ${rows[0].clocks}클록, 버스트 전송은 ${rows[1].clocks}클록이 걸린다.`} className="mx-auto block w-full" style={{ minWidth: 260, maxWidth: 560 }}>
          {rows.map((row, r) => (
            <g key={row.name}>
              <text x={4} y={14 + r * 56} fontSize="11" fontWeight="700" fill={ink}>{row.name}</text>
              <text x={326} y={14 + r * 56} textAnchor="end" fontSize="11" fontFamily={mono} fill={inkSecondary}>{row.clocks}클록</text>
              <rect x={4} y={21 + r * 56} width={322} height={22} rx={3} fill={card2Bg} />
              {row.segments.map((s, i) => {
                const width = at(s.start + s.clocks) - at(s.start);
                return <rect key={i} x={at(s.start)} y={21 + r * 56} width={Math.max(0.6, width - (width > 5 ? 0.8 : 0))} height={22} fill={PHASE_COLOR[s.phase]} />;
              })}
            </g>
          ))}
          <text x={4} y={114} fontSize="9.5" fill={inkMuted}>0</text>
          <text x={326} y={114} textAnchor="end" fontSize="9.5" fill={inkMuted}>{longest}클록</text>
        </svg>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
        {(Object.entries(PHASE_COLOR) as [BusPhase, string][]).map(([name, color]) => (
          <span key={name} className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: color }} aria-hidden="true" />{name === "대기" ? "메모리의 응답 대기" : `${name} 전송`}</span>
        ))}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className={rowClass}>{["방법", "클록 수", "대역폭", "데이터를 보낸 비율"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className={rowClass}>
                <th scope="row" className={headClass}>{row.name}</th>
                <td className={cellClass}>{row.clocks}</td>
                <td className={cellClass}>{row.rate.toFixed(1)} MB/s</td>
                <td className={cellClass}>{((words / row.clocks) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 2. 폴링, 인터럽트, DMA ───────────────────────────────────────────────────────

type Work = "다른 프로그램" | "입출력 처리" | "장치의 동작";
const WORK_COLOR: Record<Work, string> = { "다른 프로그램": colors.blue, "입출력 처리": colors.orange, "장치의 동작": colors.aqua };

export function IoTimeline() {
  const methods: { name: string; lanes: [name: string, blocks: [start: number, end: number, work: Work, text?: string][]][] }[] = [
    { name: "폴링", lanes: [["프로세서", [[0, 100, "입출력 처리", "상태를 반복해서 확인"], [100, 122, "입출력 처리", "복사"], [122, 222, "입출력 처리", "상태를 반복해서 확인"], [222, 244, "입출력 처리", "복사"]]], ["장치", [[0, 100, "장치의 동작", "데이터 준비"], [122, 222, "장치의 동작", "데이터 준비"]]]] },
    { name: "인터럽트", lanes: [["프로세서", [[0, 100, "다른 프로그램", "다른 프로그램"], [100, 130, "입출력 처리", "처리기"], [130, 222, "다른 프로그램", "다른 프로그램"], [222, 252, "입출력 처리", "처리기"]]], ["장치", [[0, 100, "장치의 동작", "데이터 준비"], [122, 222, "장치의 동작", "데이터 준비"]]]] },
    { name: "DMA", lanes: [["프로세서", [[0, 24, "입출력 처리", "설정"], [24, 222, "다른 프로그램", "다른 프로그램"], [222, 252, "입출력 처리", "처리기"]]], ["DMA 제어기", [[24, 222, "장치의 동작", "데이터를 차례로 메모리에 저장"]]]] },
  ];
  const X0 = 72;
  const scale = 1.27;
  return (
    <DiagramFrame title="장치를 기다리는 동안 프로세서가 하는 일" viewBox="0 0 400 262" minWidth={330} maxWidth={620} caption="주황색은 프로세서가 입출력에 사용한 시간, 파란색은 다른 프로그램을 실행한 시간이다. 화살표는 인터럽트 요청이다. 길이의 비율은 실제와 다르다.">
      <ArrowDefs color={ink} />
      {methods.map((method, m) => {
        const top = 8 + m * 82;
        return (
          <g key={method.name}>
            <text x={4} y={top + 10} fontSize="12" fontWeight="700" fill={ink}>{method.name}</text>
            {method.lanes.map(([lane, blocks], l) => {
              const y = top + 17 + l * 28;
              return (
                <g key={lane}>
                  <text x={X0 - 6} y={y + 14} textAnchor="end" fontSize="9.5" fill={inkSecondary}>{lane}</text>
                  <path d={`M${X0},${y + 21} H396`} stroke="var(--border-hairline)" strokeWidth={1} />
                  {blocks.map(([start, end, work, text]) => (
                    <g key={start}>
                      <rect x={X0 + start * scale} y={y} width={(end - start) * scale - 1} height={21} fill={tint(WORK_COLOR[work], work === "장치의 동작" ? 24 : 34)} stroke={WORK_COLOR[work]} strokeWidth={1.1} />
                      {text && <text x={X0 + ((start + end) / 2) * scale} y={y + 14} textAnchor="middle" fontSize="9" fill={ink}>{text}</text>}
                    </g>
                  ))}
                </g>
              );
            })}
            {method.name !== "폴링" && (method.name === "DMA" ? [222] : [100, 222]).map((x) => <path key={x} d={`M${X0 + x * scale + 3},${top + 62} V${top + 41}`} stroke={ink} strokeWidth={1.6} markerEnd="url(#arrowhead)" />)}
          </g>
        );
      })}
    </DiagramFrame>
  );
}

const DEVICES = {
  키보드: { rate: 100, active: 0.1, chunk: 1 },
  "저장 장치 64 MB/s": { rate: 64e6, active: 1, chunk: 16 },
  "저장 장치 3.2 GB/s": { rate: 3.2e9, active: 1, chunk: 16 },
};
type DeviceName = keyof typeof DEVICES;

const percent = (share: number) => {
  const value = share * 100;
  if (value >= 100) return `${Math.round(value).toLocaleString()}%`;
  if (value >= 1) return `${value.toFixed(1).replace(/\.0$/, "")}%`;
  if (value >= 0.001) return `${Number(value.toPrecision(2))}%`;
  return "0.001% 미만";
};
const times = (value: number) => (value >= 1 ? `${Math.round(value).toLocaleString()}번` : `${Number(value.toPrecision(2))}번`);

export function IoCostExperiment() {
  const [name, setName] = useState<DeviceName>("저장 장치 64 MB/s");
  const [active, setActive] = useState(100);
  const [block, setBlock] = useState(8000);
  const device = DEVICES[name];
  const shares = ioShares({ rate: device.rate, chunk: device.chunk, active: active / 100, block });
  const moved = device.rate * (active / 100);
  const rows = [
    { name: "폴링" as const, count: device.rate / device.chunk, cost: IO_COST.polling },
    { name: "인터럽트" as const, count: moved / device.chunk, cost: IO_COST.interrupt },
    { name: "DMA" as const, count: moved / block, cost: IO_COST.dmaSetup + IO_COST.interrupt },
  ];
  return (
    <Panel
      title="입출력에 사용하는 프로세서 시간"
      controls={
        <>
          <PresetButtons label="장치" options={Object.keys(DEVICES) as DeviceName[]} value={name} onChange={(v) => { setName(v); setActive(DEVICES[v].active * 100); }} />
          <Slider label="장치가 실제로 데이터를 보내는 시간" value={active} min={5} max={100} step={5} onChange={setActive} format={(v) => `${v}%`} />
          <PresetButtons label="DMA로 한 번에 보내는 양" options={[1000, 8000, 64000]} value={block} onChange={setBlock} formatLabel={(v) => `${v / 1000} KB`} />
        </>
      }
      note={`프로세서는 1 GHz로 동작한다. ${name === "키보드" ? "키보드는 1초에 최대 100글자를 보낸다고 보고 1바이트씩" : "데이터는 16바이트씩"} 처리한다. DMA의 한 번은 설정 1,000클록과 완료 인터럽트 500클록을 더한 값이다.`}
    >
      <Bars max={1} rows={rows.map((row) => ({ label: row.name, text: percent(shares[row.name]), parts: [{ value: shares[row.name], color: shares[row.name] > 1 ? colors.red : colors.orange }] }))} />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className={rowClass}>{["방법", "1초에 하는 횟수", "한 번의 클록", "판정"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className={rowClass}>
                <th scope="row" className={headClass}>{row.name}</th>
                <td className={cellClass}>{times(row.count)}</td>
                <td className={cellClass}>{row.cost.toLocaleString()}</td>
                <td className="px-1 py-1.5 sm:px-2" style={{ color: shares[row.name] > 1 ? colors.red : undefined }}>{shares[row.name] > 1 ? "처리할 수 없다" : "처리할 수 있다"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ─── 3. 병렬 처리의 종류와 SIMD ─────────────────────────────────────────────────────

export function FlynnTaxonomy() {
  const kinds: { name: string; korean: string; instructions: number; units: number; data: number }[] = [
    { name: "SISD", korean: "명령어 하나, 데이터 하나", instructions: 1, units: 1, data: 1 },
    { name: "SIMD", korean: "명령어 하나, 데이터 여러 개", instructions: 1, units: 3, data: 3 },
    { name: "MISD", korean: "명령어 여러 개, 데이터 하나", instructions: 3, units: 3, data: 1 },
    { name: "MIMD", korean: "명령어 여러 개, 데이터 여러 개", instructions: 3, units: 3, data: 3 },
  ];
  return (
    <DiagramFrame title="플린의 분류" viewBox="0 0 400 282" minWidth={330} maxWidth={600} caption="보라색은 명령어의 흐름, 파란색은 데이터의 흐름이다. 가운데 상자는 연산을 실행하는 장치다.">
      {kinds.map((kind, k) => {
        const x = 6 + (k % 2) * 198;
        const y = 6 + Math.floor(k / 2) * 139;
        const row = (count: number, i: number) => y + 90 + (i - (count - 1) / 2) * 26;
        const flow = (count: number, from: number, to: number, color: string, label: string, side: "start" | "end") =>
          Array.from({ length: kind.units }, (_, u) => {
            const source = count === 1 ? row(1, 0) : row(kind.units, u);
            const target = row(kind.units, u);
            const mid = (from + to) / 2;
            return <path key={`${label}${u}`} d={`M${from},${source} H${mid} V${target} H${to}`} fill="none" stroke={color} strokeWidth={1.7} strokeLinejoin="round" />;
          }).concat(
            <text key={label} x={from} y={y + 51} textAnchor={side} fontSize="9.5" fontWeight="600" fill={color}>{label}</text>,
          );
        return (
          <g key={kind.name}>
            <rect x={x} y={y} width={190} height={131} rx={8} fill={cardBg} stroke="var(--border-hairline)" />
            <text x={x + 12} y={y + 18} fontSize="13" fontWeight="700" fill={ink}>{kind.name}</text>
            <text x={x + 12} y={y + 33} fontSize="9.5" fill={inkSecondary}>{kind.korean}</text>
            {flow(kind.instructions, x + 14, x + 72, colors.violet, "명령어", "start")}
            {flow(kind.data, x + 176, x + 118, colors.blue, "데이터", "end")}
            {Array.from({ length: kind.units }, (_, u) => <rect key={u} x={x + 72} y={row(kind.units, u) - 10} width={46} height={20} rx={4} fill={card2Bg} stroke="var(--border-strong)" strokeWidth={1.2} />)}
            {Array.from({ length: kind.units }, (_, u) => <text key={u} x={x + 95} y={row(kind.units, u) + 3.5} textAnchor="middle" fontSize="9.5" fill={ink}>연산</text>)}
          </g>
        );
      })}
    </DiagramFrame>
  );
}

const VECTOR_A = [3, -1, 4, 1, -5, 9, 2, -6, 5, 3];
const VECTOR_B = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export function SimdExperiment() {
  const [lanes, setLanes] = useState(4);
  const [masked, setMasked] = useState<"모든 원소" | "a가 양수인 원소만">("모든 원소");
  const [done, setDone] = useState(0);
  const groups = vectorGroups(VECTOR_A.length, lanes);
  const current = done ? groups[done - 1] : null;
  const finished = done ? groups[done - 1][1] : 0;
  const active = (i: number) => masked === "모든 원소" || VECTOR_A[i] > 0;
  const used = Array.from({ length: finished }, (_, i) => i).filter(active).length;
  const rows: [name: string, value: (i: number) => string][] = [
    ["a", (i) => String(VECTOR_A[i])],
    ["b", (i) => String(VECTOR_B[i])],
    ["c", (i) => (i >= finished ? "" : active(i) ? String(VECTOR_A[i] + VECTOR_B[i]) : "0")],
  ];
  const w = 27;
  return (
    <Panel
      title="벡터 명령어로 배열 더하기"
      controls={
        <>
          <PresetButtons label="레인의 수" options={[2, 4, 8]} value={lanes} onChange={(v) => { setLanes(v); setDone(0); }} formatLabel={(v) => `${v}개`} />
          <PresetButtons label="더하는 원소" options={["모든 원소", "a가 양수인 원소만"] as const} value={masked} onChange={(v) => { setMasked(v); setDone(0); }} />
          <StepButtons onNext={() => setDone(done + 1)} onReset={() => setDone(0)} done={done >= groups.length} />
        </>
      }
      note={`원소 10개의 합 c = a + b를 구한다. 명령어 수는 본문의 두 반복문을 센 값이며, 스칼라 반복문은 원소마다 ${LOOP_INSTRUCTIONS.scalar}개, 벡터 반복문은 반복마다 ${LOOP_INSTRUCTIONS.vector}개다. 조건이 있을 때 비교에 필요한 명령어는 세지 않았다.`}
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 296 118" role="img" aria-label={`원소 10개 가운데 ${finished}개를 계산했다.`} className="mx-auto block w-full" style={{ minWidth: 262, maxWidth: 520 }}>
          {rows.map(([name, value], r) => (
            <g key={name}>
              <text x={8} y={33 + r * 32} fontSize="12" fontWeight="700" fontFamily={mono} fill={ink}>{name}</text>
              {VECTOR_A.map((_, i) => {
                const now = current !== null && i >= current[0] && i < current[1];
                const skipped = now && !active(i);
                const color = skipped ? inkMuted : colors.orange;
                return (
                  <g key={i}>
                    <rect x={22 + i * w} y={17 + r * 32} width={w - 2} height={24} rx={3} fill={now ? tint(color, skipped ? 14 : 30) : r === 2 && i < finished ? tint(colors.blue, 18) : cardBg} stroke={now ? color : "var(--border-strong)"} strokeWidth={now ? 1.6 : 1} />
                    <text x={22 + i * w + (w - 2) / 2} y={33 + r * 32} textAnchor="middle" fontSize="10" fontFamily={mono} fill={skipped ? inkMuted : ink}>{value(i)}</text>
                  </g>
                );
              })}
            </g>
          ))}
          {VECTOR_A.map((_, i) => <text key={i} x={22 + i * w + (w - 2) / 2} y={11} textAnchor="middle" fontSize="9" fill={inkMuted}>{i}</text>)}
        </svg>
      </div>
      <p className="min-h-10 text-sm text-ink-secondary" aria-live="polite">
        {current ? `원소 ${current[0]}번부터 ${current[1] - 1}번까지 ${current[1] - current[0]}개를 벡터 덧셈 명령어 하나로 계산했다.${masked === "모든 원소" ? "" : ` 이 가운데 a가 양수인 ${Array.from({ length: current[1] - current[0] }, (_, i) => current[0] + i).filter(active).length}개의 결과만 저장한다.`}` : "다음 단계를 누르면 첫 묶음을 계산한다."}
      </p>
      <Measurements values={[["벡터 반복", `${done}번`], ["벡터 명령어", `${done * LOOP_INSTRUCTIONS.vector}개`], ["스칼라 명령어", `${finished * LOOP_INSTRUCTIONS.scalar}개`], ["결과를 저장한 레인", done ? `${used}/${done * lanes}` : "-"]]} />
    </Panel>
  );
}

// ─── 4. 멀티코어와 캐시 일관성 ──────────────────────────────────────────────────────

const MESI_COLOR: Record<Mesi, string> = { M: colors.red, E: colors.violet, S: colors.blue, I: "var(--border-strong)" };
const MESI_NAME: Record<Mesi, string> = { M: "변경", E: "독점", S: "공유", I: "무효" };

export function MesiStates() {
  const node = (id: Mesi, x: number, y: number): GraphNode => ({ id, x, y, label: id, detail: MESI_NAME[id] });
  const place = (left: number): GraphNode[] => [node("I", left + 38, 108), node("M", left + 166, 108), node("E", left + 102, 52), node("S", left + 102, 164)];
  const own: GraphEdge[] = [
    { from: "I", to: "E", label: "읽기(없음)", shift: [-22, -6] },
    { from: "I", to: "S", label: "읽기(있음)", shift: [-35, 21] },
    { from: "I", to: "M", label: "쓰기" },
    { from: "E", to: "M", label: "쓰기", shift: [6, -5] },
    { from: "S", to: "M", label: "쓰기", shift: [19, 20] },
  ];
  const other: GraphEdge[] = [
    { from: "M", to: "S", label: "읽기", shift: [6, 5] },
    { from: "E", to: "S", label: "읽기", labelAt: 0.22, shift: [4, 0] },
    { from: "M", to: "I", label: "쓰기", labelAt: 0.2 },
    { from: "E", to: "I", label: "쓰기", shift: [-19, -20] },
    { from: "S", to: "I", label: "쓰기", shift: [-6, 5] },
  ];
  return (
    <DiagramFrame title="MESI 프로토콜의 상태 변화" viewBox="0 0 416 214" minWidth={340} maxWidth={640} caption="왼쪽은 이 코어가 접근했을 때, 오른쪽은 다른 코어가 접근했을 때의 변화다. 괄호 안은 다른 캐시에 복사본이 있는지를 나타낸다. 그리지 않은 접근은 상태를 바꾸지 않는다.">
      <text x={102} y={16} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>이 코어의 접근</text>
      <text x={314} y={16} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>다른 코어의 접근</text>
      <path d="M206,8 V206" stroke="var(--border-hairline)" strokeWidth={1} />
      <StateGraph nodes={place(0)} edges={own} radius={22} fontSize={10} />
      <StateGraph nodes={place(212)} edges={other} radius={22} fontSize={10} />
    </DiagramFrame>
  );
}

const CORES = 3;
interface MesiLog { state: CoherenceState; events: CoherenceEvent[]; next: number }
const MESI_START: MesiLog = { state: startCoherence(CORES), events: [], next: 1 };
const apply = (log: MesiLog, core: number, op: "읽기" | "쓰기"): MesiLog => {
  const { state, event } = accessBlock(log.state, core, op, log.next);
  return { state, events: [...log.events, event], next: op === "쓰기" ? log.next + 1 : log.next };
};

export function MesiExperiment() {
  const [log, setLog] = useState<MesiLog>(MESI_START);
  const last = log.events.at(-1);
  const { caches, memory, requests, invalidated } = log.state;
  const parts: string[] = [];
  if (last) {
    parts.push(`코어 ${last.core}의 ${last.op}: ${last.hit ? "적중" : "실패"}.`);
    parts.push(last.bus ? `버스에 ${josa(last.bus, "을/를")} 보냈다.` : "버스를 사용하지 않았다.");
    if (last.wroteBack !== null) parts.push(`코어 ${last.wroteBack}의 변경된 블록을 주기억장치에 썼다.`);
  }
  const several = (accesses: [number, "읽기" | "쓰기"][]) => setLog((before) => accesses.reduce((l, [core, op]) => apply(l, core, op), before));
  return (
    <Panel
      title="세 코어가 같은 블록에 접근할 때"
      controls={
        <>
          {Array.from({ length: CORES }, (_, core) => (
            <div key={core} className="flex flex-col gap-1.5 text-xs">
              <span className="font-semibold text-ink">코어 {core}</span>
              <div className="flex gap-1.5">
                {(["읽기", "쓰기"] as const).map((op) => <SmallButton key={op} onClick={() => setLog(apply(log, core, op))}>{op}</SmallButton>)}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5">
            <SmallButton onClick={() => several(Array.from({ length: 10 }, (_, i) => [i % 2, "쓰기"]))}>코어 0과 1이 번갈아 10번 쓰기</SmallButton>
            <SmallButton onClick={() => several(Array.from({ length: 10 }, () => [0, "쓰기"]))}>코어 0이 10번 쓰기</SmallButton>
            <SmallButton plain onClick={() => setLog(MESI_START)}>처음부터</SmallButton>
          </div>
        </>
      }
      note="쓰기를 할 때마다 1, 2, 3 순서의 새 값을 저장한다. 무효 상태의 블록에 남은 값은 사용하지 않으므로 표시하지 않았다."
    >
      <div className="grid grid-cols-3 gap-2">
        {caches.map((cache, core) => {
          const changed = last?.changes.find((c) => c.core === core);
          return (
            <div key={core} className="rounded-lg border-2 px-1 py-2 text-center" style={{ borderColor: last?.core === core ? ink : "var(--border-hairline)", background: tint(MESI_COLOR[cache.state], cache.state === "I" ? 8 : 16) }}>
              <p className="text-xs text-ink-muted">코어 {core}의 캐시</p>
              <p className="font-mono text-xl font-bold text-ink">{cache.state}</p>
              <p className="text-xs text-ink-secondary">{MESI_NAME[cache.state]}</p>
              <p className="mt-1 font-mono text-xs text-ink">값 {cache.state === "I" ? "-" : cache.value}</p>
              <p className="mt-0.5 h-4 font-mono text-[11px] text-ink-muted">{changed ? `${changed.from} → ${changed.to}` : ""}</p>
            </div>
          );
        })}
      </div>
      <p className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card-2)] py-1.5 text-center text-sm text-ink">주기억장치의 값 <span className="font-mono font-bold">{memory}</span></p>
      <p className="min-h-10 text-sm text-ink-secondary" aria-live="polite">{last ? parts.join(" ") : "모든 캐시가 무효 상태이고 주기억장치의 값은 0이다. 접근할 코어와 동작을 고른다."}</p>
      <Measurements values={[["접근", `${log.events.length}번`], ["버스 요청", `${requests}번`], ["무효가 된 복사본", `${invalidated}개`]]} />
    </Panel>
  );
}

export function FalseSharing() {
  const cases: { title: string; blocks: [string, string | null][][]; note: string }[] = [
    { title: "같은 블록에 있을 때", blocks: [[["x", "코어 0"], ["y", "코어 1"], ["", null], ["", null]]], note: "한 코어가 쓸 때마다 다른 코어의 복사본이 무효가 된다." },
    { title: "다른 블록에 있을 때", blocks: [[["x", "코어 0"], ["", null], ["", null], ["", null]], [["y", "코어 1"], ["", null], ["", null], ["", null]]], note: "블록마다 한 코어만 사용하므로 무효가 되지 않는다." },
  ];
  const w = 40;
  return (
    <DiagramFrame title="두 코어가 서로 다른 변수를 쓸 때" viewBox="0 0 400 202" minWidth={330} maxWidth={600} caption="블록 하나를 네 칸으로 나누어 나타냈다. 굵은 테두리가 블록의 경계다. 코어 0은 x만, 코어 1은 y만 쓴다.">
      {cases.map((item, c) => {
        const y = 28 + c * 106;
        return (
          <g key={item.title}>
            <text x={8} y={y - 12} fontSize="12" fontWeight="700" fill={ink}>{item.title}</text>
            {item.blocks.map((cells, b) => {
              const x = 8 + b * (4 * w + 22);
              return (
                <g key={b}>
                  {cells.map(([name, core], i) => (
                    <g key={i}>
                      <rect x={x + i * w} y={y} width={w} height={28} fill={core ? tint(core === "코어 0" ? colors.blue : colors.orange, 34) : cardBg} stroke="var(--border-strong)" strokeWidth={0.8} />
                      <text x={x + (i + 0.5) * w} y={y + 19} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily={mono} fill={ink}>{name}</text>
                      {core && <text x={x + (i + 0.5) * w} y={y + 41} textAnchor="middle" fontSize="9.5" fill={inkSecondary}>{core}</text>}
                    </g>
                  ))}
                  <rect x={x} y={y} width={4 * w} height={28} rx={2} fill="none" stroke={ink} strokeWidth={2} />
                </g>
              );
            })}
            <text x={8} y={y + 58} fontSize="10.5" fill={inkSecondary}>{item.note}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 5. RAID ──────────────────────────────────────────────────────────────────

const DISKS = 4;
const RAID_LEVELS: RaidLevel[] = ["0", "1", "5", "6", "10"];
const TOLERANCE: Record<RaidLevel, string> = { "0": "0개", "1": "3개", "5": "1개", "6": "2개", "10": "1개(위치에 따라 2개)" };

export function RaidExperiment() {
  const [level, setLevel] = useState<RaidLevel>("5");
  const [failed, setFailed] = useState<number[]>([]);
  const layout = raidLayout(level, DISKS, 4);
  const ok = raidSurvives(level, DISKS, failed);
  const [reads, writes] = RAID_SMALL_WRITE[level](DISKS);
  const lost = (name: string) => layout.every((row) => row.every((cell, disk) => cell !== name || failed.includes(disk)));
  const toggle = (disk: number) => setFailed(failed.includes(disk) ? failed.filter((d) => d !== disk) : [...failed, disk]);
  // 첫 줄에서 잃은 데이터를 구하는 식
  const first = layout[0];
  const missing = first.filter((name) => name.startsWith("D") && lost(name));
  const others = first.filter((name, disk) => !failed.includes(disk) && !name.startsWith("Q"));
  const names = failed.map((d) => `디스크 ${d}`).join(", ");
  const message = failed.length === 0
    ? "고장 난 디스크가 없다. 디스크를 눌러 고장 난 상태로 바꾼다."
    : !ok
      ? `${names}의 고장으로 일부 데이터를 구할 수 없다.`
      : level === "1" || level === "10"
        ? "같은 데이터를 저장한 다른 디스크에서 읽는다. 모든 데이터를 사용할 수 있다."
        : missing.length === 0
          ? `첫 줄에서는 데이터를 잃지 않았다. 다른 줄은 남은 블록으로 계산한다. 모든 데이터를 사용할 수 있다.`
          : missing.length === 1 && others.some((n) => n.startsWith("P"))
            ? `첫 줄의 ${josa(missing[0], "은/는")} ${josa(others.join(" ⊕ "), "(으)로")} 계산한다. 모든 데이터를 사용할 수 있다.`
            : `첫 줄의 ${josa(missing.join(", "), "은/는")} 두 패리티로 만든 식을 풀어 계산한다. 모든 데이터를 사용할 수 있다.`;
  return (
    <Panel
      title="RAID 단계와 디스크의 고장"
      controls={
        <>
          <PresetButtons label="RAID 단계" options={RAID_LEVELS} value={level} onChange={(v) => { setLevel(v); setFailed([]); }} formatLabel={(v) => `RAID ${v}`} />
          <SmallButton plain onClick={() => setFailed([])} disabled={failed.length === 0}>모두 정상으로</SmallButton>
        </>
      }
      note="디스크 4개에 저장한 처음 네 줄을 나타냈다. D는 데이터 블록, P와 Q는 패리티 블록이다. 이름이 같은 블록에는 같은 내용이 들어 있다."
    >
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: DISKS }, (_, disk) => {
          const broken = failed.includes(disk);
          return (
            <button key={disk} type="button" aria-pressed={broken} aria-label={`디스크 ${disk}, ${broken ? "고장" : "정상"}`} onClick={() => toggle(disk)} className="rounded-lg border-2 px-1 py-2 text-center transition" style={{ borderColor: broken ? colors.red : "var(--border-strong)", background: broken ? tint(colors.red, 10) : cardBg }}>
              <span className="block text-xs font-semibold text-ink">디스크 {disk}</span>
              <span className="block text-[11px]" style={{ color: broken ? colors.red : inkMuted }}>{broken ? "고장" : "정상"}</span>
              <span className="mt-1.5 flex flex-col gap-1">
                {layout.map((row, r) => {
                  const parity = !row[disk].startsWith("D");
                  return (
                    <span key={r} className="block rounded py-1 font-mono text-xs font-semibold" style={{ background: broken ? "transparent" : tint(parity ? colors.orange : colors.blue, parity ? 30 : 20), color: broken ? inkMuted : ink, textDecoration: broken ? "line-through" : undefined }}>
                      {row[disk]}
                    </span>
                  );
                })}
              </span>
            </button>
          );
        })}
      </div>
      <p className="min-h-10 text-sm" style={{ color: ok ? inkSecondary : colors.red }} aria-live="polite">{message}</p>
      <Measurements values={[["데이터를 저장하는 용량", `${raidCapacity(level, DISKS)}/${DISKS}`], ["견디는 고장", TOLERANCE[level]], ["블록 하나를 바꿀 때", reads ? `읽기 ${reads}번, 쓰기 ${writes}번` : `쓰기 ${writes}번`]]} />
    </Panel>
  );
}
