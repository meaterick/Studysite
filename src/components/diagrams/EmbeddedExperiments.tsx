"use client";

import { useState, type ReactNode } from "react";
import DiagramFrame, { cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { Axes, linear, linePath } from "./chart";
import { ControlRow, PresetButtons, Slider } from "./controls";

const numFmt = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3 });
const fmt = (value: number) => numFmt.format(value);
const qty = (value: number, unit: string) => `${fmt(value)} ${unit}`;
const toHex8 = (n: number) => "0x" + (n & 0xff).toString(16).toUpperCase().padStart(2, "0");
const toBin8 = (n: number) => "0b" + (n & 0xff).toString(2).padStart(8, "0");

function ExperimentPanel({ title, controls, children }: { title: string; controls: ReactNode; children: ReactNode }) {
  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <figcaption className="border-b border-[var(--border-hairline)] px-4 py-2.5 text-sm font-semibold text-ink">{title}</figcaption>
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">
        <ControlRow>{controls}</ControlRow>
      </div>
      <div className="space-y-4 px-4 py-4">{children}</div>
    </figure>
  );
}

function Measurements({ values }: { values: [label: string, value: string][] }) {
  return (
    <dl aria-live="polite" className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
      {values.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="mt-0.5 font-mono font-semibold tabular-nums text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ─── 0. 8비트 LED 이진수·16진수 전압 실험 ───────────────────────────────────

const ledPresets = [
  { label: "0x00 (모두 끔)", val: 0x00 },
  { label: "0x05 (5)", val: 0x05 },
  { label: "0x2D (45)", val: 0x2d },
  { label: "0xA5 (165)", val: 0xa5 },
  { label: "0xFF (255)", val: 0xff },
] as const;

export function BinaryLedsExperiment() {
  const [value, setValue] = useState<number>(0x2d);
  const bits = [7, 6, 5, 4, 3, 2, 1, 0];
  const highNibble = (value >> 4) & 0x0f;
  const lowNibble = value & 0x0f;
  const highBin = highNibble.toString(2).padStart(4, "0");
  const lowBin = lowNibble.toString(2).padStart(4, "0");
  const highHex = highNibble.toString(16).toUpperCase();
  const lowHex = lowNibble.toString(16).toUpperCase();

  const toggleBit = (b: number) => {
    setValue((prev) => (prev ^ (1 << b)) & 0xff);
  };

  return (
    <ExperimentPanel
      title="8개 LED 스위치로 보는 전압(3.3 V / 0 V) · 2진수 · 16진수 · 10진수"
      controls={
        <PresetButtons
          label="예제 값 불러오기"
          options={ledPresets.map((p) => p.val)}
          value={value}
          onChange={setValue}
          formatLabel={(v) => ledPresets.find((p) => p.val === v)?.label ?? toHex8(v)}
        />
      }
    >
      <p className="text-xs text-ink-secondary">
        아래 각 비트 카드를 클릭해 핀 전압을 0 V(LOW, 0)와 3.3 V(HIGH, 1) 사이에서 직접 전환해 보십시오.
      </p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {bits.map((b) => {
          const on = ((value >> b) & 1) === 1;
          const weight = 1 << b;
          const isHigh = b >= 4;
          const accent = isHigh ? colors.blue : colors.orange;
          return (
            <button
              key={b}
              type="button"
              onClick={() => toggleBit(b)}
              aria-pressed={on}
              className="flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-center transition hover:brightness-110"
              style={{
                borderColor: on ? accent : "var(--border-hairline)",
                background: on ? "var(--surface-card-2)" : "var(--surface-card)",
              }}
            >
              <span className="font-mono text-[10px] text-ink-muted">b{b}</span>
              <span
                className="h-3.5 w-3.5 rounded-full border"
                style={{
                  background: on ? accent : "transparent",
                  borderColor: on ? accent : "var(--border-hairline)",
                }}
              />
              <span className="font-mono text-base font-bold" style={{ color: on ? accent : "var(--ink-muted)" }}>
                {on ? "1" : "0"}
              </span>
              <span className="font-mono text-[10px] text-ink-secondary">{on ? "3.3V" : "0V"}</span>
              <span className="font-mono text-[10px] text-ink-muted">+{weight}</span>
            </button>
          );
        })}
      </div>
      <Measurements
        values={[
          ["10진수 (uint8)", `${value}`],
          ["2진수 (상위_하위)", `0b${highBin}_${lowBin}`],
          ["16진수 (4비트씩)", `0x${highHex}${lowHex} (${highBin}→${highHex}, ${lowBin}→${lowHex})`],
          ["켜진 LED 개수", `${bits.filter((b) => ((value >> b) & 1) === 1).length} / 8개`],
        ]}
      />
    </ExperimentPanel>
  );
}

// ─── 1. MMIO 레지스터 비트 마스크 실험 ────────────────────────────────────────

const regOps = ["SET (|=)", "CLEAR (&= ~)", "TOGGLE (^=)"] as const;
const regInitPresets = [0x25, 0xa0, 0x0f, 0xff] as const;

export function RegisterBitsExperiment() {
  const [initial, setInitial] = useState<number>(0x25);
  const [op, setOp] = useState<(typeof regOps)[number]>("SET (|=)");
  const [bitPos, setBitPos] = useState<number>(3);
  const mask = 1 << bitPos;
  const result =
    op === "SET (|=)" ? (initial | mask) & 0xff : op === "CLEAR (&= ~)" ? initial & ~mask & 0xff : (initial ^ mask) & 0xff;
  const expr =
    op === "SET (|=)"
      ? `REG |= (1U << ${bitPos});`
      : op === "CLEAR (&= ~)"
        ? `REG &= ~(1U << ${bitPos});`
        : `REG ^= (1U << ${bitPos});`;

  const bits = [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <ExperimentPanel
      title="8비트 MMIO 출력 레지스터(ODR) 비트 마스크 조작"
      controls={
        <>
          <PresetButtons label="초기 레지스터 값" options={regInitPresets} value={initial} onChange={setInitial} formatLabel={toHex8} />
          <PresetButtons label="비트 연산" options={regOps} value={op} onChange={setOp} />
          <Slider label="대상 비트 위치" min={0} max={7} step={1} value={bitPos} onChange={setBitPos} format={(v) => `bit ${v}`} />
        </>
      }
    >
      <p className="rounded-lg bg-[var(--code-bg)] px-3 py-2 font-mono text-xs text-ink">{expr}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">비트별 연산 전후 값</caption>
          <thead>
            <tr className="border-b border-[var(--border-hairline)] text-ink-muted">
              <th scope="col" className="py-1.5 text-left font-sans">단계</th>
              {bits.map((b) => (
                <th key={b} scope="col" className="px-2 py-1.5" style={{ color: b === bitPos ? colors.orange : undefined }}>
                  b{b}
                </th>
              ))}
              <th scope="col" className="px-2 py-1.5 text-right">16진수</th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: "변경 전", val: initial },
              { label: "마스크 (1<<k)", val: mask },
              { label: "변경 후", val: result },
            ].map((row) => (
              <tr key={row.label} className="border-b border-[var(--border-hairline)] last:border-0">
                <th scope="row" className="py-2 text-left font-sans font-medium text-ink-secondary">{row.label}</th>
                {bits.map((b) => {
                  const bit = (row.val >> b) & 1;
                  const changed = row.label === "변경 후" && ((initial >> b) & 1) !== bit;
                  return (
                    <td
                      key={b}
                      className="px-2 py-2 font-semibold"
                      style={{
                        color: changed ? colors.orange : b === bitPos ? colors.blue : undefined,
                      }}
                    >
                      {bit}
                    </td>
                  );
                })}
                <td className="px-2 py-2 text-right font-semibold text-ink">{toHex8(row.val)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Measurements
        values={[
          ["변경 전", `${toHex8(initial)} (${toBin8(initial)})`],
          ["마스크", `${toHex8(mask)} (${toBin8(mask)})`],
          ["변경 후", `${toHex8(result)} (${toBin8(result)})`],
        ]}
      />
    </ExperimentPanel>
  );
}

// ─── 2. 타이머 분주비와 PWM 파형 실험 ────────────────────────────────────────

const clockOptions = [8, 16, 48, 72] as const;

export function TimerPwmExperiment() {
  const [clkMhz, setClkMhz] = useState<(typeof clockOptions)[number]>(16);
  const [psc, setPsc] = useState<number>(15);
  const [arr, setArr] = useState<number>(999);
  const [dutyPct, setDutyPct] = useState<number>(25);

  const fClk = clkMhz * 1_000_000;
  const fTick = fClk / (psc + 1);
  const fPwm = fTick / (arr + 1);
  const ccr = Math.round(((arr + 1) * dutyPct) / 100);
  const actualDuty = (ccr / (arr + 1)) * 100;
  const vAvg = (actualDuty / 100) * 3.3;
  const periodMs = 1000 / fPwm;

  const left = 46;
  const width = 380;
  const yHigh = 44;
  const yLow = 136;
  const cycles = 2;
  const cw = width / cycles;
  const onW = (cw * actualDuty) / 100;

  let path = "";
  for (let i = 0; i < cycles; i++) {
    const x0 = left + i * cw;
    const xFall = x0 + onW;
    const xEnd = x0 + cw;
    if (actualDuty <= 0) {
      path += (i === 0 ? `M ${x0} ${yLow}` : "") + ` L ${xEnd} ${yLow}`;
    } else if (actualDuty >= 100) {
      path += (i === 0 ? `M ${x0} ${yHigh}` : "") + ` L ${xEnd} ${yHigh}`;
    } else {
      path += (i === 0 ? `M ${x0} ${yLow}` : "") + ` L ${x0} ${yHigh} L ${xFall} ${yHigh} L ${xFall} ${yLow} L ${xEnd} ${yLow}`;
    }
  }
  const yAvg = yLow - (yLow - yHigh) * (actualDuty / 100);

  return (
    <DiagramFrame
      title="하드웨어 타이머 분주비와 PWM 출력 파형 (3.3 V 논리)"
      viewBox="0 0 460 185"
      minWidth={0}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="시스템 클록" options={clockOptions} value={clkMhz} onChange={setClkMhz} formatLabel={(v) => `${v} MHz`} />
            <Slider label="프리스케일러 (PSC)" min={0} max={71} step={1} value={psc} onChange={setPsc} format={(v) => `${v} (÷${v + 1})`} />
          </ControlRow>
          <ControlRow>
            <Slider label="자동 재적재 (ARR)" min={99} max={999} step={100} value={arr} onChange={setArr} format={(v) => `${v} (${v + 1}틱)`} />
            <Slider label="듀티비 (CCR 비율)" min={0} max={100} step={5} value={dutyPct} onChange={setDutyPct} format={(v) => `${v}%`} color="var(--series-orange)" />
          </ControlRow>
          <Measurements
            values={[
              ["타이머 틱 주파수", fTick >= 1_000_000 ? qty(fTick / 1_000_000, "MHz") : qty(fTick / 1000, "kHz")],
              ["PWM 주파수", fPwm >= 1000 ? qty(fPwm / 1000, "kHz") : qty(fPwm, "Hz")],
              ["PWM 주기", qty(periodMs, "ms")],
              ["CCR 값", `${ccr} / ${arr + 1}`],
              ["평균 출력 전압", qty(vAvg, "V")],
            ]}
          />
        </div>
      }
      caption="파란 실선은 디지털 PWM 파형(0 V ↔ 3.3 V), 주황 점선은 저역통과 필터를 통과했을 때의 평균 전압이다. 두 주기를 보여 준다."
    >
      <line x1={left} y1={yHigh} x2={left + width} y2={yHigh} stroke={gridline} strokeDasharray="3 3" />
      <line x1={left} y1={yLow} x2={left + width} y2={yLow} stroke={gridline} />
      <line x1={left} y1={24} x2={left} y2={150} stroke={inkSecondary} strokeWidth="1.2" />
      <text x={left - 8} y={yHigh + 4} textAnchor="end" fontSize="10" fill={inkMuted}>3.3 V</text>
      <text x={left - 8} y={yLow + 4} textAnchor="end" fontSize="10" fill={inkMuted}>0 V</text>
      <line x1={left + cw} y1={32} x2={left + cw} y2={150} stroke={gridline} strokeDasharray="4 3" />
      <text x={left + cw / 2} y={168} textAnchor="middle" fontSize="10" fill={inkMuted}>1주기 ({fmt(periodMs)} ms)</text>
      <text x={left + cw * 1.5} y={168} textAnchor="middle" fontSize="10" fill={inkMuted}>2주기</text>
      <line x1={left} y1={yAvg} x2={left + width} y2={yAvg} stroke={colors.orange} strokeWidth="1.8" strokeDasharray="5 4" />
      <path d={path} fill="none" stroke={colors.blue} strokeWidth="2.8" strokeLinejoin="miter" />
      <text x={left + width + 4} y={yAvg + 4} fontSize="10" fontWeight="600" fill={colors.orange}>{fmt(vAvg)}V</text>
    </DiagramFrame>
  );
}

// ─── 3. ADC 분해능과 양자화 오차 실험 ────────────────────────────────────────

const bitOptions = [4, 8, 10, 12] as const;
const vrefOptions = [3.3, 5.0] as const;
const adcViewOptions = ["자동 확대 (고분해능)", "전체 범위 (0~Vref)"] as const;
const adcPlot = { left: 58, top: 24, width: 368, height: 158 };

export function AdcQuantizationExperiment() {
  const [bits, setBits] = useState<(typeof bitOptions)[number]>(4);
  const [vref, setVref] = useState<(typeof vrefOptions)[number]>(3.3);
  const [vinRatio, setVinRatio] = useState<number>(50);
  const [viewMode, setViewMode] = useState<(typeof adcViewOptions)[number]>("자동 확대 (고분해능)");

  const levels = 2 ** bits;
  const lsb = vref / levels;
  const vin = (vref * vinRatio) / 100;
  const code = Math.min(levels - 1, Math.floor(vin / lsb));
  const reconstructed = code * lsb;
  const quantError = vin - reconstructed;

  const isZoomed = bits >= 8 && viewMode === "자동 확대 (고분해능)";
  const windowSteps = 10;
  const startCode = isZoomed ? Math.max(0, Math.min(levels - windowSteps, code - Math.floor(windowSteps / 2))) : 0;
  const endCode = isZoomed ? startCode + windowSteps : levels;
  const vMin = isZoomed ? startCode * lsb : 0;
  const vMax = isZoomed ? endCode * lsb : vref;

  const x = linear(vMin, vMax, adcPlot.left, adcPlot.left + adcPlot.width);
  const y = linear(vMin, vMax, adcPlot.top + adcPlot.height, adcPlot.top);

  const stairPts: [number, number][] = [];
  if (isZoomed || levels <= 256) {
    for (let c = startCode; c < endCode; c++) {
      const v0 = c * lsb;
      const v1 = (c + 1) * lsb;
      const qv = c * lsb;
      stairPts.push([x(v0), y(qv)], [x(v1), y(qv)]);
    }
  } else {
    // Full-range view for 10/12-bit: evaluate exact quantization at sub-pixel intervals and include the sampled step
    const samples = 368;
    const vs: number[] = [];
    for (let i = 0; i <= samples; i++) vs.push((i / samples) * vref);
    vs.push(code * lsb, vin, Math.min(vref, (code + 1) * lsb));
    vs.sort((a, b) => a - b);
    for (const v of vs) {
      const c = Math.min(levels - 1, Math.floor(v / lsb));
      stairPts.push([x(v), y(c * lsb)]);
    }
  }
  const stairPath = linePath(stairPts);
  const tickFmt = (v: number) => (isZoomed ? v.toFixed(3) : Number(v.toFixed(2)).toString());
  const ticks = [vMin, (vMin + vMax) / 2, vMax];

  return (
    <DiagramFrame
      title="SAR ADC 분해능에 따른 양자화 전달 특성"
      viewBox="0 0 460 226"
      minWidth={0}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="분해능 (N비트)" options={bitOptions} value={bits} onChange={setBits} formatLabel={(v) => `${v}-bit`} />
            <PresetButtons label="기준 전압 (Vref)" options={vrefOptions} value={vref} onChange={setVref} formatLabel={(v) => `${v.toFixed(1)} V`} />
            <PresetButtons label="표시 구간" options={adcViewOptions} value={viewMode} onChange={setViewMode} />
          </ControlRow>
          <Slider
            label="아날로그 입력 전압 (Vin)"
            min={0}
            max={100}
            step={1}
            value={vinRatio}
            onChange={setVinRatio}
            format={(r) => `${((vref * r) / 100).toFixed(3)} V`}
            color="var(--series-orange)"
          />
          <Measurements
            values={[
              ["표현 단계 (2^N)", `${levels.toLocaleString("ko-KR")}단계`],
              ["1 LSB 크기", qty(lsb * 1000, "mV")],
              ["디지털 코드", `${code} (0x${code.toString(16).toUpperCase()})`],
              ["복원 전압", qty(reconstructed, "V")],
              ["양자화 오차", qty(quantError * 1000, "mV")],
            ]}
          />
        </div>
      }
      caption="점선은 이상적인 연속 직선이고 파란 계단선은 디지털 코드의 복원 전압이다. 8비트 이상에서는 선택한 입력 전압 주변 10 LSB 구간을 확대해 실제 계단 크기와 양자화 오차를 정밀하게 보여 준다."
    >
      <Axes
        {...adcPlot}
        sx={x}
        sy={y}
        xTicks={ticks}
        yTicks={ticks}
        fmtX={tickFmt}
        fmtY={tickFmt}
        xLabel="입력 전압 Vin (V)"
        yLabel="복원 전압 (V)"
      />
      <line x1={x(vMin)} y1={y(vMin)} x2={x(vMax)} y2={y(vMax)} stroke={inkMuted} strokeDasharray="4 3" />
      <path d={stairPath} fill="none" stroke={colors.blue} strokeWidth="2.2" />
      <line x1={x(vin)} y1={y(vMin)} x2={x(vin)} y2={y(reconstructed)} stroke={colors.orange} strokeDasharray="3 3" />
      {quantError > 0 && (
        <line x1={x(vin)} y1={y(reconstructed)} x2={x(vin)} y2={y(vin)} stroke={colors.red} strokeWidth="2.2" />
      )}
      <circle cx={x(vin)} cy={y(reconstructed)} r="4.5" fill={colors.orange} />
      <text x={adcPlot.left + 8} y={adcPlot.top + 13} fontSize="10" fontWeight="600" fill={inkSecondary}>
        {isZoomed
          ? `확대: 코드 ${startCode}~${endCode - 1} (10 LSB, 폭 ${fmt(lsb * windowSteps * 1000)} mV)`
          : `전체 범위: 0~${vref.toFixed(1)} V (${levels.toLocaleString("ko-KR")}단계)`}
      </text>
    </DiagramFrame>
  );
}

// ─── 4. UART 프레임 파형과 보드레이트 오차 실험 ───────────────────────────────

const bytePresets = [0x41, 0x55, 0xa3, 0x00] as const;
const baudPresets = [9600, 38400, 115200] as const;
const parityPresets = ["None", "Even", "Odd"] as const;

export function UartFrameExperiment() {
  const [byteVal, setByteVal] = useState<(typeof bytePresets)[number]>(0x41);
  const [baud, setBaud] = useState<(typeof baudPresets)[number]>(115200);
  const [parity, setParity] = useState<(typeof parityPresets)[number]>("None");
  const [driftPct, setDriftPct] = useState<number>(0);

  const dataBits = Array.from({ length: 8 }, (_, i) => (byteVal >> i) & 1);
  const ones = dataBits.reduce((a, b) => a + b, 0);
  const parityBit = parity === "Even" ? ones % 2 : parity === "Odd" ? (ones + 1) % 2 : null;

  const frame: { label: string; bit: number; kind: "start" | "data" | "parity" | "stop" }[] = [
    { label: "S", bit: 0, kind: "start" },
    ...dataBits.map((b, i) => ({ label: `D${i}`, bit: b, kind: "data" as const })),
    ...(parityBit !== null ? [{ label: "P", bit: parityBit, kind: "parity" as const }] : []),
    { label: "T", bit: 1, kind: "stop" },
  ];

  const totalBits = frame.length;
  const bitUs = 1_000_000 / baud;
  const frameUs = bitUs * totalBits;
  const throughput = baud / totalBits;
  // Sampling occurs at (k + 0.5) * T_rx relative to start falling edge; stop bit index is totalBits - 1
  const lastSamplePos = (totalBits - 0.5) * (1 + driftPct / 100);
  const phaseShiftPct = (lastSamplePos - (totalBits - 0.5)) * 100;
  const framingError = Math.abs(phaseShiftPct) >= 50;

  const left = 42;
  const bw = 36;
  const yH = 42;
  const yL = 110;
  const segments = [{ label: "Idle", bit: 1, kind: "idle" as const }, ...frame];

  let wavePath = `M ${left} ${yH}`;
  segments.forEach((seg, i) => {
    const x0 = left + i * bw;
    const x1 = x0 + bw;
    const y = seg.bit === 1 ? yH : yL;
    wavePath += ` L ${x0} ${y} L ${x1} ${y}`;
  });

  return (
    <DiagramFrame
      title={`UART 프레임 (${parity === "None" ? "8N1" : parity === "Even" ? "8E1" : "8O1"}, LSB 우선)과 수신 샘플링 시점`}
      viewBox={`0 0 ${left + segments.length * bw + 24} 165`}
      minWidth={460}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="전송 바이트" options={bytePresets} value={byteVal} onChange={setByteVal} formatLabel={toHex8} />
            <PresetButtons label="보드레이트" options={baudPresets} value={baud} onChange={setBaud} formatLabel={(v) => `${v} bps`} />
            <PresetButtons label="패리티" options={parityPresets} value={parity} onChange={setParity} />
          </ControlRow>
          <Slider
            label="수신 클록 오차"
            min={-6}
            max={6}
            step={1}
            value={driftPct}
            onChange={setDriftPct}
            format={(v) => `${v > 0 ? "+" : ""}${v}%`}
            color={framingError ? "var(--series-red)" : "var(--series-orange)"}
          />
          <Measurements
            values={[
              ["프레임 길이", `${totalBits}비트 (${qty(frameUs, "µs")})`],
              ["실효 데이터율", `${Math.round(throughput).toLocaleString("ko-KR")} B/s`],
              ["Stop 비트 위상 이탈", `${phaseShiftPct > 0 ? "+" : ""}${fmt(phaseShiftPct)}%`],
              ["수신 판정", framingError ? "프레이밍 오류 위험 (≥50%)" : "정상 샘플링 (<50%)"],
            ]}
          />
        </div>
      }
      caption="주황 세로선은 수신기가 각 비트를 읽는 샘플링 시점이다. 클록 오차가 누적되어 마지막 Stop 비트의 샘플링이 비트 중앙에서 50% 이상 벗어나면 프레이밍 오류가 발생한다."
    >
      <text x={left - 8} y={yH + 4} textAnchor="end" fontSize="10" fill={inkMuted}>HIGH</text>
      <text x={left - 8} y={yL + 4} textAnchor="end" fontSize="10" fill={inkMuted}>LOW</text>
      {segments.map((seg, i) => {
        const x0 = left + i * bw;
        return (
          <g key={`${seg.label}-${i}`}>
            <line x1={x0} y1={26} x2={x0} y2={122} stroke={gridline} strokeDasharray="2 3" />
            <text x={x0 + bw / 2} y={138} textAnchor="middle" fontSize="10" fontFamily="var(--font-mono-code)" fontWeight="600" fill={ink}>
              {seg.label}
            </text>
            <text x={x0 + bw / 2} y={153} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono-code)" fill={inkMuted}>
              {seg.bit}
            </text>
          </g>
        );
      })}
      <path d={wavePath} fill="none" stroke={colors.blue} strokeWidth="2.4" />
      {/* Receiver sampling ticks starting from Start bit (segment index 1) */}
      {frame.map((_, k) => {
        const sampleX = left + bw + (k + 0.5) * (1 + driftPct / 100) * bw;
        const isLast = k === frame.length - 1;
        return (
          <line
            key={`s-${k}`}
            x1={sampleX}
            y1={30}
            x2={sampleX}
            y2={120}
            stroke={isLast && framingError ? colors.red : colors.orange}
            strokeWidth={isLast ? 2.2 : 1.4}
            strokeDasharray="3 2"
          />
        );
      })}
    </DiagramFrame>
  );
}

// ─── 5. RTOS 선점 스케줄링과 우선순위 역전 실험 ───────────────────────────────

const piOptions = ["끄기 (일반 세마포어)", "켜기 (뮤텍스 우선순위 상속)"] as const;

type TaskName = "H" | "M" | "L" | "IDLE";

interface TickSlot {
  t: number;
  running: TaskName;
  inverted: boolean;
  inherited: boolean;
}

function simulatePriorityInversion(usePi: boolean, lowCsTotal: number, medWork: number) {
  // Scenario over 16 ms ticks:
  // t=0: L starts and acquires shared mutex (needs lowCsTotal ms inside critical section, then 1 ms outside)
  // t=1: H becomes ready, preempts L for 1 ms, then requests mutex at t=2 (blocked if L holds it)
  // t=2: M becomes ready (needs medWork ms, does not use mutex)
  // Once H gets mutex, H needs 2 ms to finish.
  let lCsRem = lowCsTotal;
  let lPostRem = 1;
  let hPreRem = 1;
  let hPostRem = 2;
  let mRem = medWork;
  let mutexHolder: "L" | "H" | null = "L";
  let hFinish: number | null = null;
  let inversionMs = 0;
  const slots: TickSlot[] = [];

  for (let t = 0; t < 16; t++) {
    const hArrived = t >= 1;
    const mArrived = t >= 2;
    const hNeedsMutex = hArrived && hPreRem === 0 && hPostRem > 0;
    const hBlocked = hNeedsMutex && mutexHolder !== "H" && mutexHolder !== null;

    if (hNeedsMutex && mutexHolder === null) {
      mutexHolder = "H";
    }

    const hReady = hArrived && (hPreRem > 0 || (hPostRem > 0 && mutexHolder === "H"));
    const mReady = mArrived && mRem > 0;
    const lReady = lCsRem > 0 || lPostRem > 0;
    const lBoosted = usePi && hBlocked && mutexHolder === "L";

    let running: TaskName = "IDLE";
    if (hReady) running = "H";
    else if (lBoosted && lReady) running = "L";
    else if (mReady) running = "M";
    else if (lReady) running = "L";

    const inverted = hBlocked && running === "M";
    if (inverted) inversionMs++;
    slots.push({ t, running, inverted, inherited: lBoosted && running === "L" });

    if (running === "H") {
      if (hPreRem > 0) {
        hPreRem--;
      } else if (hPostRem > 0) {
        hPostRem--;
        if (hPostRem === 0) {
          mutexHolder = null;
          hFinish = t + 1;
        }
      }
    } else if (running === "M") {
      mRem--;
    } else if (running === "L") {
      if (lCsRem > 0) {
        lCsRem--;
        if (lCsRem === 0) mutexHolder = null;
      } else if (lPostRem > 0) {
        lPostRem--;
      }
    }
  }
  return { slots, hFinish: hFinish ?? 16, inversionMs };
}

export function RtosScheduleExperiment() {
  const [piMode, setPiMode] = useState<(typeof piOptions)[number]>("끄기 (일반 세마포어)");
  const [lowCs, setLowCs] = useState<number>(3);
  const [medWork, setMedWork] = useState<number>(4);
  const [hDeadline, setHDeadline] = useState<number>(8);

  const usePi = piMode === "켜기 (뮤텍스 우선순위 상속)";
  const { slots, hFinish, inversionMs } = simulatePriorityInversion(usePi, lowCs, medWork);
  const missed = hFinish > hDeadline;

  const left = 66;
  const stepW = 24;
  const lanes: { id: "H" | "M" | "L"; label: string; y: number; color: string }[] = [
    { id: "H", label: "High (H)", y: 24, color: colors.red },
    { id: "M", label: "Mid (M)", y: 74, color: colors.orange },
    { id: "L", label: "Low (L)", y: 124, color: colors.blue },
  ];

  return (
    <DiagramFrame
      title="우선순위 역전과 뮤텍스 우선순위 상속 타임라인 (1틱 = 1 ms)"
      viewBox="0 0 470 198"
      minWidth={440}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="우선순위 상속" options={piOptions} value={piMode} onChange={setPiMode} />
          </ControlRow>
          <ControlRow>
            <Slider label="L 임계 구역 길이" min={2} max={4} step={1} value={lowCs} onChange={setLowCs} format={(v) => `${v} ms`} />
            <Slider label="M 실행 시간" min={2} max={6} step={1} value={medWork} onChange={setMedWork} format={(v) => `${v} ms`} color="var(--series-orange)" />
            <Slider label="H 마감 시한" min={6} max={11} step={1} value={hDeadline} onChange={setHDeadline} format={(v) => `${v} ms`} color="var(--series-red)" />
          </ControlRow>
          <Measurements
            values={[
              ["우선순위 역전 지연", `${inversionMs} ms`],
              ["High 완료 시각", `${hFinish} ms`],
              ["마감 시한 판정", missed ? `마감 초과 (${hFinish} > ${hDeadline} ms)` : `마감 충족 (${hFinish} ≤ ${hDeadline} ms)`],
            ]}
          />
        </div>
      }
      caption="t=0에 Low가 공유 자원 잠금을 획득하고, t=1에 High가 도착해 t=2에 같은 자원을 요청한다. 우선순위 상속을 켜면 Low가 일시적으로 High 우선순위를 이어받아 Mid의 선점을 막는다."
    >
      {/* Grid */}
      {Array.from({ length: 17 }, (_, t) => {
        const x = left + t * stepW;
        return (
          <g key={t}>
            <line x1={x} y1={18} x2={x} y2={164} stroke={gridline} strokeWidth="1" />
            {t % 2 === 0 && (
              <text x={x} y={180} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono-code)" fill={inkMuted}>
                {t}
              </text>
            )}
          </g>
        );
      })}
      <text x={left + 8 * stepW} y={194} textAnchor="middle" fontSize="9.5" fill={inkMuted}>시간 (ms)</text>

      {/* Deadline marker */}
      <line
        x1={left + hDeadline * stepW}
        y1={14}
        x2={left + hDeadline * stepW}
        y2={166}
        stroke={missed ? colors.red : colors.aqua}
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <text x={left + hDeadline * stepW + 3} y={20} fontSize="9.5" fontWeight="700" fill={missed ? colors.red : colors.aqua}>
        D={hDeadline}
      </text>

      {/* Lanes */}
      {lanes.map((lane) => (
        <g key={lane.id}>
          <text x={left - 8} y={lane.y + 20} textAnchor="end" fontSize="10.5" fontWeight="700" fill={ink}>
            {lane.label}
          </text>
          <rect x={left} y={lane.y} width={16 * stepW} height={30} rx="4" fill={cardBg} stroke={gridline} strokeWidth="1" />
          {slots.map((slot) => {
            if (slot.running !== lane.id) return null;
            const fill = slot.inverted ? colors.red : slot.inherited ? colors.aqua : lane.color;
            return (
              <g key={`${lane.id}-${slot.t}`}>
                <rect x={left + slot.t * stepW + 1} y={lane.y + 2} width={stepW - 2} height={26} rx="3" fill={fill} opacity={0.88} />
                <text x={left + slot.t * stepW + stepW / 2} y={lane.y + 19} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">
                  {slot.inverted ? "역전" : slot.inherited ? "상속" : lane.id}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </DiagramFrame>
  );
}
