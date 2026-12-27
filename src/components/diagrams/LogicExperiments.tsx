"use client";

import { useState } from "react";
import DiagramFrame, { card2Bg, colors, gridline, ink, inkSecondary } from "./DiagramFrame";
import { linePath, linear, mono } from "./chart";
import { ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider, rowClass, thClass } from "./controls";
import { LEVELS, addBits, bitsOf, noisyTransmission, signedValue, unsignedValue, type Bit } from "./logicSimulations";

const hex = (value: number, digits: number) => `0x${value.toString(16).toUpperCase().padStart(digits, "0")}`;
const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));

/** 누를 때마다 0과 1이 바뀌는 단추 */
function BitButton({ value, label, onClick }: { value: Bit; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={value === 1}
      aria-label={label}
      onClick={onClick}
      className="h-10 w-full min-w-7 rounded-md border font-mono text-base font-bold transition"
      style={
        value
          ? { background: "var(--series-blue)", borderColor: "var(--series-blue)", color: "#fff" }
          : { background: "var(--surface-card)", borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }
      }
    >
      {value}
    </button>
  );
}

// ─── 1. 잡음이 더해진 전압을 해석하기 ─────────────────────────────────────────

const SENT_BITS = ["10110", "11010"] as const;

export function NoiseWaveformExperiment() {
  const [pattern, setPattern] = useState<(typeof SENT_BITS)[number]>("10110");
  const [amplitude, setAmplitude] = useState(0.2);
  const sent = [...pattern].map((b) => Number(b) as Bit);
  const { samples, reads } = noisyTransmission(sent, amplitude);
  const x = linear(0, sent.length, 44, 520);
  const y = linear(4.4, -1.6, 12, 214);
  const unknown = reads.filter((r) => r.read === null).length;
  const wrong = reads.filter((r) => r.read !== null && r.read !== r.sent).length;

  return (
    <DiagramFrame
      title="잡음이 더해진 전압을 0과 1로 해석하기"
      viewBox="0 0 540 262"
      minWidth={430}
      interactive
      controls={
        <div className="space-y-4">
          <ControlRow>
            <PresetButtons label="보내는 비트" options={SENT_BITS} value={pattern} onChange={setPattern} />
            <Slider label="잡음의 최대 크기" min={0} max={2} step={0.1} value={amplitude} onChange={setAmplitude} format={(v) => `±${v.toFixed(1)} V`} />
          </ControlRow>
          <Measurements
            values={[
              ["읽은 비트", reads.map((r) => r.read ?? "?").join(" ")],
              ["판정할 수 없는 비트", `${unknown}개`],
              ["반대로 해석한 비트", `${wrong}개`],
            ]}
          />
        </div>
      }
      caption="선은 전선의 전압이고, 점은 비트를 읽는 시각의 전압이다. 위쪽 띠에 있으면 1, 아래쪽 띠에 있으면 0으로 해석한다. 두 띠 사이에서는 값이 정해지지 않으므로 물음표로 표시한다. 회로가 내보내는 전압은 규칙이 허용하는 가장 불리한 값인 2.4 V와 0.4 V로 가정했다."
    >
      <rect x={44} y={y(4.4)} width={476} height={y(LEVELS.inHigh) - y(4.4)} fill={colors.blue} fillOpacity={0.12} />
      <rect x={44} y={y(LEVELS.inLow)} width={476} height={y(-1.6) - y(LEVELS.inLow)} fill={colors.aqua} fillOpacity={0.14} />
      {[0, 0.8, 2, 3.3].map((v) => (
        <g key={v}>
          <line x1={44} x2={520} y1={y(v)} y2={y(v)} stroke={v === 0.8 || v === 2 ? inkSecondary : gridline} strokeDasharray={v === 0.8 || v === 2 ? "5 4" : undefined} />
          <text x={38} y={y(v) + 3.5} textAnchor="end" fontSize="10" fontFamily={mono} fill={inkSecondary}>{v.toFixed(1)}</text>
        </g>
      ))}
      <text x={516} y={y(4.4) + 14} textAnchor="end" fontSize="10.5" fontWeight="700" fill={colors.blue}>1로 해석(2.0 V 이상)</text>
      <text x={516} y={y(-1.6) - 6} textAnchor="end" fontSize="10.5" fontWeight="700" fill={colors.aqua}>0으로 해석(0.8 V 이하)</text>
      <path d={linePath(samples.map((s) => [x(s.t), y(s.volt)]))} fill="none" stroke={ink} strokeWidth={1.5} />
      {reads.map((r, i) => {
        const ok = r.read === r.sent;
        const color = ok ? colors.green : colors.red;
        return (
          <g key={i}>
            <circle cx={x(r.t)} cy={y(r.volt)} r={5} fill={color} />
            <text x={x(i + 0.5)} y={232} textAnchor="middle" fontSize="11" fontFamily={mono} fill={inkSecondary}>보냄 {r.sent}</text>
            <text x={x(i + 0.5)} y={250} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily={mono} fill={color}>읽음 {r.read ?? "?"}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 2. 이진수·16진수·십진수 변환 ──────────────────────────────────────────────

const READINGS = ["부호 없는 수", "2의 보수"] as const;

export function NumberConverterExperiment() {
  const [value, setValue] = useState(0b0010_1101);
  const [reading, setReading] = useState<(typeof READINGS)[number]>("부호 없는 수");
  const bits = bitsOf(value, 8);
  const weights = bits.map((_, i) => 2 ** (7 - i) * (reading === "2의 보수" && i === 0 ? -1 : 1));
  const terms = weights.filter((_, i) => bits[i]);
  const decimal = reading === "2의 보수" ? signedValue(bits) : unsignedValue(bits);

  return (
    <ExperimentPanel
      title="비트 여덟 개의 가중치와 값"
      controls={
        <>
          <PresetButtons label="읽는 방법" options={READINGS} value={reading} onChange={setReading} />
          <PresetButtons label="값 불러오기" options={[45, 165, 200, 255] as const} value={value as 45} onChange={setValue} formatLabel={(v) => hex(v, 2)} />
        </>
      }
    >
      <div className="grid grid-cols-8 gap-1 text-center sm:gap-2">
        {bits.map((bit, i) => (
          <div key={i} className="min-w-0">
            <div className="mb-1 font-mono text-[10.5px] max-md:text-2xs tabular-nums text-ink-secondary sm:text-xs" style={weights[i] < 0 ? { color: colors.red, fontWeight: 700 } : undefined}>
              {signed(weights[i])}
            </div>
            <BitButton value={bit} label={`가중치 ${weights[i]} 자리, 현재 ${bit}`} onClick={() => setValue(value ^ (1 << (7 - i)))} />
          </div>
        ))}
      </div>
      <p className="grid grid-cols-2 text-center font-mono text-sm font-semibold text-ink" aria-hidden="true">
        <span className="mx-1 border-t-2 pt-1" style={{ borderColor: colors.orange }}>{(value >> 4).toString(16).toUpperCase()}</span>
        <span className="mx-1 border-t-2 pt-1" style={{ borderColor: colors.aqua }}>{(value & 15).toString(16).toUpperCase()}</span>
      </p>
      <Measurements
        values={[
          ["1인 자리의 가중치 합", terms.length ? `${terms.map(signed).join(" + ")} = ${signed(decimal)}` : "0"],
          ["십진수", signed(decimal)],
          ["16진수", hex(value, 2)],
        ]}
      />
      <p className="text-xs text-ink-muted">비트를 누르면 0과 1이 바뀐다. 위의 수는 각 자리의 가중치다. 네 비트씩 묶은 값이 16진수 한 자리다.</p>
    </ExperimentPanel>
  );
}

// ─── 3. 4비트 덧셈의 자리올림과 오버플로 ────────────────────────────────────────

const ADD_MODES = ["A + B", "A − B"] as const;

export function AdditionOverflowExperiment() {
  const [a, setA] = useState(6);
  const [b, setB] = useState(5);
  const [mode, setMode] = useState<(typeof ADD_MODES)[number]>("A + B");
  const subtract = mode === "A − B";
  const r = addBits(a, b, 4, subtract);
  const sa = signedValue(bitsOf(a, 4));
  const sb = signedValue(bitsOf(b, 4));
  const exactUnsigned = subtract ? a - b : a + b;
  const exactSigned = subtract ? sa - sb : sa + sb;
  const four = (n: number) => bitsOf(n, 4).join("");
  const rows: [string, (string | number)[], string?][] = [
    ["들어온 자리올림", r.columns.map((c) => c.carryIn), colors.orange],
    ["A", r.columns.map((c) => c.a)],
    [subtract ? "B를 반전한 값" : "B", r.columns.map((c) => c.b)],
    ["합", r.bits, colors.blue],
    ["나가는 자리올림", r.columns.map((c) => c.carryOut), colors.orange],
  ];

  return (
    <ExperimentPanel
      title="4비트 덧셈과 뺄셈의 캐리와 오버플로"
      controls={
        <>
          <PresetButtons label="연산" options={ADD_MODES} value={mode} onChange={setMode} />
          <Slider label="A" min={0} max={15} step={1} value={a} onChange={setA} format={four} />
          <Slider label="B" min={0} max={15} step={1} value={b} onChange={setB} format={four} />
        </>
      }
    >
      <div className="scroll-x">
        <table className="w-full text-center font-mono text-sm tabular-nums">
          <caption className="sr-only">자리별 계산</caption>
          <thead>
            <tr className={rowClass}>
              <th scope="col" className={`${thClass} text-left text-xs`}>자리의 가중치</th>
              {[8, 4, 2, 1].map((w) => (
                <th key={w} scope="col" className={`${thClass} text-xs`}>{w}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, cells, color]) => (
              <tr key={name} className={rowClass} style={name === "합" ? { background: card2Bg } : undefined}>
                <th scope="row" className="px-2 py-1.5 text-left font-sans text-xs font-semibold text-ink">{name}</th>
                {cells.map((v, i) => (
                  <td key={i} className="px-2 py-1.5 font-semibold" style={{ color: color ?? ink }}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Measurements values={[["캐리(가장 높은 자리에서 나감)", String(r.carry)], ["오버플로", String(r.overflow)]]} />
      <div className="scroll-x">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">해석 방법별 결과</caption>
          <thead>
            <tr className={rowClass}>
              <th scope="col" className={`${thClass} text-left`}>읽는 방법</th>
              {["A", "B", "정확한 값", "4비트 결과", "판정"].map((h) => (
                <th key={h} scope="col" className={thClass}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                ["부호 없는 수", a, b, exactUnsigned, r.unsigned],
                ["2의 보수", sa, sb, exactSigned, r.signed],
              ] as const
            ).map(([name, va, vb, exact, got]) => (
              <tr key={name} className={rowClass}>
                <th scope="row" className="px-2 py-1.5 text-left font-sans font-semibold text-ink">{name}</th>
                {[va, vb, exact, got].map((v, i) => (
                  <td key={i} className="px-2 py-1.5">{signed(v)}</td>
                ))}
                <td className="px-2 py-1.5 font-sans font-semibold" style={{ color: exact === got ? colors.green : colors.red }}>{exact === got ? "정확함" : "범위를 벗어남"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">뺄셈은 B의 모든 비트를 반전하고 가장 낮은 자리에 1을 더해 계산한다. 두 해석은 같은 비트를 사용하고, 값을 읽는 방법만 다르다.</p>
    </ExperimentPanel>
  );
}

