"use client";

import { useState } from "react";
import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider, rowClass, thClass } from "./controls";
import {
  RACE_ORDERS,
  average,
  diskOrder,
  faultCount,
  headMovement,
  scheduleMetrics,
  simulateRace,
  simulateReplacement,
  simulateSchedule,
  type DiskAlgo,
  type Job,
  type RaceOrder,
  type ReplaceAlgo,
  type ScheduleAlgo,
} from "./osSimulations";

const fmt = (value: number, digits = 2) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: digits }).format(value);

/** 나노초를 읽기 쉬운 단위로 바꾼다. */
function fmtNs(ns: number): string {
  if (ns >= 1e9) return `${fmt(ns / 1e9)} s`;
  if (ns >= 1e6) return `${fmt(ns / 1e6)} ms`;
  if (ns >= 1e3) return `${fmt(ns / 1e3)} µs`;
  return `${fmt(ns)} ns`;
}

// ─── 1. 버퍼 크기와 시스템 콜 비용 ──────────────────────────────────────────

const FILE_SIZES = [65536, 1048576, 16777216] as const;
const BUFFER_SIZES = [1, 64, 4096, 65536] as const;
const byteLabel = (n: number) => (n >= 1048576 ? `${n / 1048576} MiB` : n >= 1024 ? `${n / 1024} KiB` : `${n} B`);
/** 메모리 복사 속도 가정: 10 GB/s = 0.1 ns/바이트 */
const COPY_NS_PER_BYTE = 0.1;

export function SyscallBufferExperiment() {
  const [fileSize, setFileSize] = useState<(typeof FILE_SIZES)[number]>(1048576);
  const [buffer, setBuffer] = useState<(typeof BUFFER_SIZES)[number]>(1);
  const [callNs, setCallNs] = useState(300);

  const rows = BUFFER_SIZES.map((size) => {
    const calls = Math.ceil(fileSize / size) + 1;
    const callTime = calls * callNs;
    const copyTime = fileSize * COPY_NS_PER_BYTE;
    return { size, calls, callTime, copyTime, total: callTime + copyTime };
  });
  const now = rows.find((r) => r.size === buffer)!;
  const share = now.callTime / now.total;

  return (
    <ExperimentPanel
      title="버퍼 크기에 따른 read() 호출 수와 걸리는 시간"
      controls={
        <>
          <PresetButtons label="파일 크기" options={FILE_SIZES} value={fileSize} onChange={setFileSize} formatLabel={byteLabel} />
          <PresetButtons label="버퍼 크기" options={BUFFER_SIZES} value={buffer} onChange={setBuffer} formatLabel={byteLabel} />
          <Slider label="호출 1회의 고정 비용" min={100} max={1000} step={100} value={callNs} onChange={setCallNs} format={(v) => `${v} ns`} />
        </>
      }
    >
      <Measurements
        values={[
          ["read() 호출 수", `${fmt(now.calls)}회`],
          ["커널 진입·복귀 비용", fmtNs(now.callTime)],
          ["데이터 복사", fmtNs(now.copyTime)],
          ["합계", fmtNs(now.total)],
        ]}
      />
      <div>
        <div className="flex h-5 overflow-hidden rounded-md" role="img" aria-label={`전체 시간 중 진입·복귀 ${fmt(share * 100)}%`}>
          <div style={{ width: `${share * 100}%`, background: colors.orange }} />
          <div style={{ width: `${(1 - share) * 100}%`, background: colors.blue }} />
        </div>
        <p className="mt-1.5 text-xs text-ink-secondary">
          <span style={{ color: colors.orange }}>■</span> 커널 진입·복귀 {fmt(share * 100)}% · <span style={{ color: colors.blue }}>■</span> 데이터 복사 {fmt((1 - share) * 100)}%
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right font-mono text-xs tabular-nums">
          <caption className="sr-only">버퍼 크기별 호출 수와 시간</caption>
          <thead>
            <tr className={rowClass}>
              <th scope="col" className={`${thClass} text-left`}>버퍼</th>
              <th scope="col" className={thClass}>호출 수</th>
              <th scope="col" className={thClass}>진입·복귀</th>
              <th scope="col" className={thClass}>합계</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.size} className={rowClass} style={r.size === buffer ? { background: card2Bg } : undefined}>
                <th scope="row" className="px-2 py-1.5 text-left font-semibold text-ink">{byteLabel(r.size)}</th>
                <td className="px-2 py-1.5">{fmt(r.calls)}</td>
                <td className="px-2 py-1.5">{fmtNs(r.callTime)}</td>
                <td className="px-2 py-1.5 font-semibold text-ink">{fmtNs(r.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">호출 수에는 파일의 끝을 뜻하는 0을 반환하는 마지막 호출 1회가 포함된다. 복사 속도는 10 GB/s로 가정했고, 디스크에서 읽는 시간은 제외했다.</p>
    </ExperimentPanel>
  );
}

// ─── 2. 프로세스 상태 전이 ─────────────────────────────────────────────────

const PROC_STATES = ["생성", "준비", "실행", "대기", "종료"] as const;
type ProcState = (typeof PROC_STATES)[number];

const PROC_EVENTS = [
  { name: "승인", from: "생성", to: "준비", why: "승인은 생성 상태의 프로세스만 준비 상태로 바꾼다." },
  { name: "디스패치", from: "준비", to: "실행", why: "스케줄러는 준비 상태의 프로세스에만 CPU를 할당한다. 대기 상태의 프로세스는 기다리던 I/O가 먼저 완료되어야 한다." },
  { name: "타이머 인터럽트", from: "실행", to: "준비", why: "CPU에서 실행 중인 프로세스만 할당 시간이 끝나 준비 상태로 돌아간다." },
  { name: "I/O 요청", from: "실행", to: "대기", why: "I/O를 요청하는 코드는 실행 중인 프로세스만 실행할 수 있다." },
  { name: "I/O 완료", from: "대기", to: "준비", why: "I/O 완료는 대기 상태의 프로세스만 준비 상태로 바꾼다. 완료되어도 바로 실행 상태가 되지는 않는다." },
  { name: "종료(exit)", from: "실행", to: "종료", why: "exit를 호출하려면 CPU에서 실행 중이어야 한다." },
] as const;

const STATE_POS: Record<ProcState, { x: number; y: number }> = {
  생성: { x: 52, y: 70 },
  준비: { x: 190, y: 70 },
  실행: { x: 350, y: 70 },
  종료: { x: 488, y: 70 },
  대기: { x: 270, y: 176 },
};

const STATE_EDGES: { d: string; label: string; x: number; y: number; event: string }[] = [
  { d: "M 82 70 L 156 70", label: "승인", x: 119, y: 62, event: "승인" },
  { d: "M 214 50 C 246 30 294 30 324 48", label: "디스패치", x: 270, y: 27, event: "디스패치" },
  { d: "M 324 92 C 294 110 246 110 216 92", label: "타이머 인터럽트", x: 270, y: 120, event: "타이머 인터럽트" },
  { d: "M 350 98 C 350 150 330 172 306 176", label: "I/O 요청", x: 368, y: 152, event: "I/O 요청" },
  { d: "M 234 176 C 206 172 190 146 190 100", label: "I/O 완료", x: 172, y: 152, event: "I/O 완료" },
  { d: "M 384 70 L 454 70", label: "exit", x: 418, y: 62, event: "종료(exit)" },
];

export function ProcessStatesExperiment() {
  const [state, setState] = useState<ProcState>("생성");
  const [log, setLog] = useState<string[]>([]);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  const [message, setMessage] = useState("승인 버튼을 눌러 프로세스를 준비 큐에 추가하십시오.");

  const fire = (event: (typeof PROC_EVENTS)[number]) => {
    if (event.from !== state) {
      setLastEvent(null);
      setMessage(`일어날 수 없는 전이: ${event.why}`);
      return;
    }
    setState(event.to);
    setLastEvent(event.name);
    setLog((prev) => [...prev, `${event.from}→${event.to}`].slice(-8));
    setMessage(event.to === "종료" ? "프로세스가 종료되었다. 처음부터 버튼을 누르면 다시 시작한다." : `${event.name}: ${event.from} → ${event.to}`);
  };
  const reset = () => {
    setState("생성");
    setLog([]);
    setLastEvent(null);
    setMessage("승인 버튼을 눌러 프로세스를 준비 큐에 추가하십시오.");
  };

  return (
    <DiagramFrame
      title="프로세스의 다섯 상태와 전이"
      viewBox="0 0 540 214"
      minWidth={420}
      interactive
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="사건">
            {PROC_EVENTS.map((e) => (
              <button
                key={e.name}
                type="button"
                onClick={() => fire(e)}
                className="rounded-md border border-[var(--border-hairline)] bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[var(--border-strong)]"
              >
                {e.name}
              </button>
            ))}
            <button type="button" onClick={reset} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted underline-offset-2 hover:underline">
              처음부터
            </button>
          </div>
          <p aria-live="polite" className="text-xs text-ink-secondary">{message}</p>
          <Measurements values={[["현재 상태", state], ["지나온 전이", log.length ? log.join(", ") : "없음"]]} />
        </div>
      }
      caption="사건 버튼을 누르면 프로세스의 상태가 바뀐다. 현재 상태에서 일어날 수 없는 사건을 누르면 이유가 표시된다. 실행 상태가 되는 경우는 준비 상태에서 CPU를 할당받는 디스패치뿐이다."
    >
      <defs>
        <marker id="os-state-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={inkSecondary} />
        </marker>
      </defs>
      {STATE_EDGES.map((e) => {
        const active = e.event === lastEvent;
        return (
          <g key={e.event}>
            <path d={e.d} fill="none" stroke={active ? colors.orange : inkSecondary} strokeWidth={active ? 2.6 : 1.4} markerEnd="url(#os-state-arr)" />
            <text x={e.x} y={e.y} textAnchor="middle" fontSize="10" fontWeight={active ? 700 : 500} fill={active ? colors.orange : inkSecondary}>
              {e.label}
            </text>
          </g>
        );
      })}
      {PROC_STATES.map((name) => {
        const on = name === state;
        const p = STATE_POS[name];
        return (
          <g key={name}>
            <ellipse cx={p.x} cy={p.y} rx={32} ry={24} fill={on ? colors.blue : cardBg} stroke={on ? colors.blue : "var(--border-strong)"} strokeWidth={on ? 2 : 1.3} />
            <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={on ? "#ffffff" : ink}>
              {name}
            </text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 3. CPU 스케줄링 ──────────────────────────────────────────────────────

const WORKLOADS: Record<string, Job[]> = {
  "긴 작업이 맨 앞": [
    { id: "P1", arrival: 0, burst: 24 },
    { id: "P2", arrival: 0, burst: 3 },
    { id: "P3", arrival: 0, burst: 3 },
  ],
  "하나씩 도착": [
    { id: "P1", arrival: 0, burst: 8 },
    { id: "P2", arrival: 1, burst: 4 },
    { id: "P3", arrival: 2, burst: 9 },
    { id: "P4", arrival: 3, burst: 5 },
  ],
  "같은 길이": [
    { id: "P1", arrival: 0, burst: 6 },
    { id: "P2", arrival: 0, burst: 6 },
    { id: "P3", arrival: 0, burst: 6 },
  ],
};
const WORKLOAD_NAMES = Object.keys(WORKLOADS);
const SCHEDULE_ALGOS = ["FCFS", "SJF", "SRTF", "RR"] as const;
const PROC_COLORS: Record<string, string> = { P1: colors.blue, P2: colors.orange, P3: colors.aqua, P4: colors.violet };

export function CpuSchedulingExperiment() {
  const [workload, setWorkload] = useState(WORKLOAD_NAMES[0]);
  const [algo, setAlgo] = useState<ScheduleAlgo>("FCFS");
  const [quantum, setQuantum] = useState(4);

  const jobs = WORKLOADS[workload];
  const slices = simulateSchedule(jobs, algo, quantum);
  const metrics = scheduleMetrics(jobs, slices);
  const total = slices[slices.length - 1].end;
  const x = linear(0, total, 20, 520);
  const ticks = [...new Set([0, ...slices.map((s) => s.end)])];

  return (
    <DiagramFrame
      title="스케줄링 알고리즘별 간트 차트와 평균 시간"
      viewBox="0 0 540 96"
      minWidth={440}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="작업 묶음" options={WORKLOAD_NAMES} value={workload} onChange={setWorkload} />
            <PresetButtons label="알고리즘" options={SCHEDULE_ALGOS} value={algo} onChange={setAlgo} />
            <Slider label="RR 할당 시간(q)" min={1} max={8} step={1} value={quantum} onChange={setQuantum} format={(v) => (algo === "RR" ? `${v}` : `${v} (RR에서만 사용)`)} />
          </ControlRow>
          <Measurements
            values={[
              ["평균 대기 시간", fmt(average(metrics.map((m) => m.waiting)))],
              ["평균 반환 시간", fmt(average(metrics.map((m) => m.turnaround)))],
              ["평균 응답 시간", fmt(average(metrics.map((m) => m.response)))],
              ["문맥 교환", `${slices.length - 1}회`],
            ]}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-right font-mono text-xs tabular-nums">
              <caption className="sr-only">프로세스별 시간</caption>
              <thead>
                <tr className={rowClass}>
                  <th scope="col" className={`${thClass} text-left`}>프로세스</th>
                  {["도착", "실행", "완료", "반환", "대기", "응답"].map((h) => (
                    <th key={h} scope="col" className={thClass}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metrics.map((m) => (
                  <tr key={m.id} className={rowClass}>
                    <th scope="row" className="px-2 py-1.5 text-left font-semibold" style={{ color: PROC_COLORS[m.id] }}>{m.id}</th>
                    {[m.arrival, m.burst, m.completion, m.turnaround, m.waiting, m.response].map((v, i) => (
                      <td key={i} className="px-2 py-1.5">{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      }
      caption="간트 차트의 가로축은 시간이고, 막대는 그 시간에 실행된 프로세스다. 문맥 교환 비용은 0으로 가정했다. 조건이 같으면 준비 큐에 먼저 추가된 프로세스를 선택한다. RR에서 할당 시간을 다 쓴 프로세스는 같은 시각에 도착한 프로세스 다음에 추가된다."
    >
      {slices.map((s) => {
        const w = x(s.end) - x(s.start);
        return (
          <g key={`${s.id}-${s.start}`}>
            <rect x={x(s.start)} y={18} width={Math.max(w - 1, 1)} height={38} rx={3} fill={PROC_COLORS[s.id]} />
            {w >= 20 && (
              <text x={x(s.start) + w / 2} y={41} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">{s.id}</text>
            )}
          </g>
        );
      })}
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={x(t)} y1={56} x2={x(t)} y2={62} stroke={inkMuted} />
          {/* 눈금이 촘촘하면 숫자가 겹치지 않게 두 줄로 나누어 적는다. */}
          <text x={x(t)} y={i > 0 && x(t) - x(ticks[i - 1]) < 16 && i % 2 === 1 ? 86 : 74} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkSecondary}>{t}</text>
        </g>
      ))}
    </DiagramFrame>
  );
}

// ─── 4. 두 스레드의 끼어들기 ───────────────────────────────────────────────

export function RaceInterleavingExperiment() {
  const [order, setOrder] = useState<RaceOrder>("A가 읽은 직후 B로 전환");
  const [lockMode, setLockMode] = useState<"잠금 없음" | "잠금 사용">("잠금 없음");
  const [shown, setShown] = useState(0);

  const steps = simulateRace(order, lockMode === "잠금 사용");
  const k = Math.min(shown, steps.length);
  const at = k > 0 ? steps[k - 1] : null;
  const finished = k === steps.length;
  const reg = (v: number | null | undefined) => (v === null || v === undefined ? "–" : String(v));

  return (
    <ExperimentPanel
      title="두 스레드가 counter += 1을 한 번씩 실행할 때"
      controls={
        <>
          <PresetButtons label="실행 순서" options={RACE_ORDERS} value={order} onChange={(v) => { setOrder(v); setShown(0); }} />
          <PresetButtons label="잠금" options={["잠금 없음", "잠금 사용"] as const} value={lockMode} onChange={(v) => { setLockMode(v); setShown(0); }} />
          <Slider label="진행한 단계" min={0} max={steps.length} step={1} value={k} onChange={setShown} format={(v) => `${v} / ${steps.length}`} />
        </>
      }
    >
      <Measurements
        values={[
          ["A의 레지스터", reg(at?.regA)],
          ["B의 레지스터", reg(at?.regB)],
          ["메모리의 counter", String(at?.counter ?? 0)],
          ["최종 결과", finished ? (at!.counter === 2 ? "2 (올바름)" : `${at!.counter} (증가 1회가 누락됨)`) : "진행 중"],
        ]}
      />
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">단계별 레지스터와 공유 변수 값</caption>
          <thead>
            <tr className={rowClass}>
              <th scope="col" className={thClass}>단계</th>
              <th scope="col" className={thClass}>스레드 A</th>
              <th scope="col" className={thClass}>스레드 B</th>
              <th scope="col" className={thClass}>A 레지스터</th>
              <th scope="col" className={thClass}>B 레지스터</th>
              <th scope="col" className={thClass}>counter</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s, i) => {
              const text = s.blocked ? "lock() 대기" : s.op;
              const done = i < k;
              return (
                <tr key={i} className={rowClass} style={{ opacity: done ? 1 : 0.5, background: i === k - 1 ? card2Bg : undefined }}>
                  <td className="px-1 py-1.5 text-ink-muted sm:px-2">{i + 1}</td>
                  <td className="px-1 py-1.5 font-semibold [overflow-wrap:normal] sm:px-2" style={{ color: colors.blue }}>{s.thread === "A" ? text : ""}</td>
                  <td className="px-1 py-1.5 font-semibold [overflow-wrap:normal] sm:px-2" style={{ color: colors.orange }}>{s.thread === "B" ? text : ""}</td>
                  <td className="px-2 py-1.5">{done ? reg(s.regA) : ""}</td>
                  <td className="px-2 py-1.5">{done ? reg(s.regB) : ""}</td>
                  <td className="px-2 py-1.5 font-semibold text-ink">{done ? s.counter : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">아직 실행하지 않은 단계에는 명령만 표시된다. LOAD는 counter의 값을 레지스터로 읽고, ADD는 레지스터 값에 1을 더하고, STORE는 레지스터 값을 counter에 저장한다. counter의 초깃값은 0이고, 레지스터는 스레드마다 따로 있다.</p>
    </ExperimentPanel>
  );
}

// ─── 5. 페이징 주소 변환 ───────────────────────────────────────────────────

const PAGE_BITS = [8, 10, 12] as const;
const ADDRESS_PRESETS = [0x1a2f, 0x1fff, 0x2000, 0x3010] as const;
const hex = (n: number, digits: number) => "0x" + n.toString(16).toUpperCase().padStart(digits, "0");

export function PagingTranslationExperiment() {
  const [address, setAddress] = useState<number>(0x1a2f);
  const [offsetBits, setOffsetBits] = useState<(typeof PAGE_BITS)[number]>(12);

  const pageSize = 2 ** offsetBits;
  const vpnBits = 16 - offsetBits;
  const pages = 2 ** vpnBits;
  const vpn = Math.floor(address / pageSize);
  const offset = address % pageSize;
  // 실험용 페이지 테이블: 홀수 곱이라 서로 다른 페이지가 같은 프레임을 쓰지 않는다. 다섯 개마다 하나는 메모리에 없다.
  const frameOf = (p: number) => (p * 7 + 5) % pages;
  const present = (p: number) => p % 5 !== 3;
  const physical = frameOf(vpn) * pageSize + offset;
  const bits = address.toString(2).padStart(16, "0");
  const firstRow = Math.max(0, Math.min(pages - 5, vpn - 2));
  const digits = Math.ceil(vpnBits / 4);

  return (
    <ExperimentPanel
      title="16비트 가상 주소를 페이지 번호와 오프셋으로 나누어 물리 주소로 변환"
      controls={
        <>
          <PresetButtons label="가상 주소 예" options={ADDRESS_PRESETS} value={address as (typeof ADDRESS_PRESETS)[number]} onChange={setAddress} formatLabel={(v) => hex(v, 4)} />
          <Slider label="가상 주소" min={0} max={65535} step={1} value={address} onChange={setAddress} format={(v) => hex(v, 4)} />
          <PresetButtons label="페이지 크기" options={PAGE_BITS} value={offsetBits} onChange={setOffsetBits} formatLabel={(b) => byteLabel(2 ** b)} />
        </>
      }
    >
      <div className="overflow-x-auto">
        <div className="flex gap-0.5 font-mono text-sm font-semibold" role="img" aria-label={`이진수 ${bits}. 앞 ${vpnBits}비트가 페이지 번호`}>
          {[...bits].map((bit, i) => (
            <span key={i} className="w-6 rounded border py-1 text-center" style={{ borderColor: i < vpnBits ? colors.blue : colors.orange, color: i < vpnBits ? colors.blue : colors.orange, marginLeft: i === vpnBits ? 8 : 0 }}>
              {bit}
            </span>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-ink-secondary">
          <span style={{ color: colors.blue }}>■</span> 가상 페이지 번호 {vpnBits}비트 · <span style={{ color: colors.orange }}>■</span> 오프셋 {offsetBits}비트
        </p>
      </div>
      <Measurements
        values={[
          ["페이지 번호", `${vpn} (${hex(vpn, digits)})`],
          ["오프셋", `${offset} (${hex(offset, Math.ceil(offsetBits / 4))})`],
          ["물리 주소", present(vpn) ? hex(physical, 4) : "페이지 폴트"],
          ["페이지 테이블 항목 수", fmt(pages)],
        ]}
      />
      <div className="overflow-x-auto">
        <table className="w-full max-w-md text-center font-mono text-xs tabular-nums">
          <caption className="mb-1 text-left font-sans text-xs text-ink-muted">페이지 테이블(현재 페이지 주변의 항목 다섯 개)</caption>
          <thead>
            <tr className={rowClass}>
              <th scope="col" className={thClass}>페이지 번호</th>
              <th scope="col" className={thClass}>존재 비트</th>
              <th scope="col" className={thClass}>프레임 번호</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.min(5, pages) }, (_, i) => firstRow + i).map((p) => (
              <tr key={p} className={rowClass} style={p === vpn ? { background: card2Bg } : undefined}>
                <td className="px-2 py-1.5" style={p === vpn ? { color: colors.blue, fontWeight: 700 } : undefined}>{p}</td>
                <td className="px-2 py-1.5">{present(p) ? 1 : 0}</td>
                <td className="px-2 py-1.5">{present(p) ? `${frameOf(p)} (${hex(frameOf(p), digits)})` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-secondary">
        {present(vpn)
          ? `물리 주소 = 프레임 번호 ${frameOf(vpn)} × 페이지 크기 ${fmt(pageSize)} + 오프셋 ${fmt(offset)} = ${fmt(physical)}`
          : `페이지 ${vpn}의 존재 비트가 0이다. CPU는 물리 주소를 계산하지 못하고 페이지 폴트 예외를 발생시키며, 운영체제가 이 예외를 처리한다.`}
      </p>
    </ExperimentPanel>
  );
}

// ─── 6. 페이지 교체 ───────────────────────────────────────────────────────

const REFERENCE_STRINGS: Record<string, number[]> = {
  "벨레이디 예제": [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
  "지역성 있는 참조": [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1],
  "다섯 페이지 반복": [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5],
};
const REFERENCE_NAMES = Object.keys(REFERENCE_STRINGS);
const REPLACE_ALGOS = ["FIFO", "LRU", "Clock", "OPT"] as const;

export function PageReplacementExperiment() {
  const [name, setName] = useState(REFERENCE_NAMES[0]);
  const [algo, setAlgo] = useState<ReplaceAlgo>("FIFO");
  const [frames, setFrames] = useState(3);

  const refs = REFERENCE_STRINGS[name];
  const columns = simulateReplacement(refs, frames, algo);
  const faults = faultCount(columns);

  return (
    <ExperimentPanel
      title="참조열에 따른 페이지 교체 과정"
      controls={
        <>
          <PresetButtons label="참조열" options={REFERENCE_NAMES} value={name} onChange={setName} />
          <PresetButtons label="알고리즘" options={REPLACE_ALGOS} value={algo} onChange={setAlgo} />
          <Slider label="프레임 수" min={1} max={5} step={1} value={frames} onChange={setFrames} format={(v) => `${v}개`} />
        </>
      }
    >
      <Measurements
        values={[
          ["페이지 폴트", `${faults}회 / ${refs.length}회 참조`],
          ["폴트 비율", `${fmt((faults / refs.length) * 100, 1)}%`],
          ["알고리즘별 폴트 수", REPLACE_ALGOS.map((a) => `${a} ${faultCount(simulateReplacement(refs, frames, a))}`).join(" · ")],
        ]}
      />
      <div className="overflow-x-auto">
        <table className="text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">참조마다 프레임에 있는 페이지</caption>
          <thead>
            <tr>
              <th scope="row" className={`${thClass} text-left`}>참조</th>
              {refs.map((p, i) => (
                <th key={i} scope="col" className="min-w-8 px-1 py-1 text-sm font-bold text-ink">{p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: frames }, (_, f) => (
              <tr key={f}>
                <th scope="row" className={`${thClass} whitespace-nowrap text-left`}>프레임 {f}</th>
                {columns.map((c, i) => {
                  const loaded = c.fault && c.slots[f] === c.page;
                  return (
                    <td key={i} className="p-0.5">
                      <span
                        className="block rounded border py-1"
                        style={{
                          borderColor: loaded ? colors.orange : gridline,
                          background: loaded ? colors.orange : "transparent",
                          color: loaded ? "#ffffff" : c.slots[f] === c.page ? colors.blue : inkSecondary,
                          fontWeight: c.slots[f] === c.page ? 700 : 400,
                        }}
                      >
                        {c.slots[f] ?? "·"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th scope="row" className={`${thClass} text-left`}>결과</th>
              {columns.map((c, i) => (
                <td key={i} className="py-1 font-sans text-[11px]" style={{ color: c.fault ? colors.orange : inkMuted }}>{c.fault ? "폴트" : "적중"}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">숫자는 페이지 번호다. 주황색 셀은 이번 참조에서 메모리로 읽어 온 페이지이고, 파란색 숫자는 이미 메모리에 있어 적중한 페이지다.</p>
    </ExperimentPanel>
  );
}

// ─── 7. 디스크 헤드 이동 ───────────────────────────────────────────────────

const DISK_REQUESTS = [98, 183, 37, 122, 14, 124, 65, 67] as const;
const DISK_ALGOS = ["FCFS", "SSTF", "SCAN", "C-LOOK"] as const;

export function DiskSchedulingExperiment() {
  const [algo, setAlgo] = useState<DiskAlgo>("FCFS");
  const [head, setHead] = useState(53);
  const [direction, setDirection] = useState<"안쪽(0) 방향" | "바깥쪽(199) 방향">("안쪽(0) 방향");

  const stops = diskOrder(DISK_REQUESTS, head, algo, direction === "바깥쪽(199) 방향");
  const moved = headMovement(head, stops);
  const x = linear(0, 199, 36, 500);
  const rowH = 22;
  const points = [{ cylinder: head, edge: false }, ...stops].map((s, i) => ({ ...s, x: x(s.cylinder), y: 46 + i * rowH }));
  const height = 46 + stops.length * rowH + 20;

  return (
    <DiagramFrame
      title="디스크 요청 처리 순서와 헤드 이동"
      viewBox={`0 0 540 ${height}`}
      minWidth={440}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="알고리즘" options={DISK_ALGOS} value={algo} onChange={setAlgo} />
            <PresetButtons label="처음 방향(SCAN·C-LOOK)" options={["안쪽(0) 방향", "바깥쪽(199) 방향"] as const} value={direction} onChange={setDirection} />
            <Slider label="헤드 시작 위치" min={0} max={199} step={1} value={head} onChange={setHead} format={(v) => `${v}번 실린더`} />
          </ControlRow>
          <Measurements
            values={[
              ["헤드 이동 거리", `${moved} 실린더`],
              ["요청당 평균", `${fmt(moved / DISK_REQUESTS.length, 1)} 실린더`],
              ["처리 순서", stops.map((s) => (s.edge ? `(${s.cylinder} 끝)` : s.cylinder)).join(" → ")],
            ]}
          />
        </div>
      }
      caption="요청은 98, 183, 37, 122, 14, 124, 65, 67번 실린더 순서로 도착했다. 가로 위치가 실린더 번호이며, 가장 안쪽을 0, 가장 바깥쪽을 199로 가정했다. 아래로 갈수록 나중에 처리한 요청이고, 가로 이동 거리가 길수록 탐색 시간이 길다. 빈 원과 처리 순서의 괄호는 SCAN에서 헤드가 방향을 바꾸는 디스크의 끝이다."
    >
      <line x1={x(0)} y1={28} x2={x(199)} y2={28} stroke={inkMuted} />
      {[0, 50, 100, 150, 199].map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={24} x2={x(t)} y2={height - 12} stroke={gridline} />
          <text x={x(t)} y={18} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{t}</text>
        </g>
      ))}
      <path d={points.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ")} fill="none" stroke={colors.blue} strokeWidth="2" />
      {points.map((p, i) => {
        // 숫자는 이동선이 지나지 않는 쪽에 적는다. 방향을 바꾸는 점은 바깥쪽, 지나가는 점은 선 위쪽이다.
        const into = i > 0 ? Math.sign(p.x - points[i - 1].x) : 0;
        const out = i < points.length - 1 ? Math.sign(points[i + 1].x - p.x) : 0;
        const passing = into === out && i > 0;
        // 시작 위치가 그림의 가장자리에 가까우면 반대쪽 위에 적는다.
        const cramped = i === 0 && (out > 0 ? p.x < 90 : p.x > 470);
        const right = i === 0 ? out <= 0 !== cramped : into >= 0;
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={i === 0 ? 5.5 : 4.5} fill={p.edge ? cardBg : i === 0 ? colors.orange : colors.blue} stroke={i === 0 ? colors.orange : colors.blue} strokeWidth="1.8" />
            <text x={right ? p.x + 9 : p.x - 9} y={passing || cramped ? p.y - 6 : p.y + 4} textAnchor={right ? "start" : "end"} fontSize="10.5" fontFamily={mono} fontWeight="600" fill={i === 0 ? colors.orange : ink}>
              {i === 0 ? `시작 ${p.cylinder}` : p.cylinder}
            </text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}
