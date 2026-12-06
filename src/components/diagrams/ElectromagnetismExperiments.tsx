"use client";

import { useState, type ReactNode } from "react";
import DiagramFrame, { colors, inkSecondary } from "./DiagramFrame";
import { Axes, linear, linePath, sample } from "./chart";
import { ControlRow, PresetButtons, Slider } from "./controls";

const numberFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3 });
const format = (value: number) => numberFormat.format(value);
const quantity = (value: number, unit: string) => format(value) + " " + unit;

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
          <dd className="mt-0.5 font-semibold tabular-nums text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const chargeSigns = ["양전하", "음전하"] as const;

export function CoulombExperiment() {
  const [distance, setDistance] = useState(1);
  const [sign, setSign] = useState<(typeof chargeSigns)[number]>("양전하");
  // 진공에서 k ≈ 9×10⁹, |q₁| = |q₂| = 10 nC. 거리를 cm로 쓰면 힘은 9/r² mN이다.
  const force = 9 / distance ** 2;
  const repel = sign === "양전하";

  return (
    <ExperimentPanel
      title="크기가 각각 10 nC인 두 점전하"
      controls={
        <>
          <Slider label="전하 사이 거리" min={1} max={4} step={1} value={distance} onChange={setDistance} format={(v) => quantity(v, "cm")} />
          <PresetButtons label="오른쪽 전하의 부호" options={chargeSigns} value={sign} onChange={setSign} />
        </>
      }
    >
      <div aria-hidden="true" className="flex flex-wrap items-center justify-center gap-3 tabular-nums text-ink">
        <span className="text-2xl">{repel ? "←" : "→"}</span>
        <span className="grid size-9 place-items-center rounded-full border border-current text-xl font-bold" style={{ color: colors.orange }}>+</span>
        <span className="text-sm text-ink-muted">{quantity(distance, "cm")}</span>
        <span className="grid size-9 place-items-center rounded-full border border-current text-xl font-bold" style={{ color: repel ? colors.orange : colors.blue }}>{repel ? "+" : "−"}</span>
        <span className="text-2xl">{repel ? "→" : "←"}</span>
      </div>
      <Measurements values={[["각 전하가 받는 힘의 크기", quantity(force, "mN")], ["힘의 방향", repel ? "서로에게서 멀어짐" : "서로를 향함"]]} />
      <div aria-hidden="true" className="meter block">
        <span style={{ width: (force / 9) * 100 + "%" }} />
      </div>
    </ExperimentPanel>
  );
}

const connections = ["직렬", "병렬"] as const;

export function CircuitExperiment() {
  const voltage = 9;
  const [connection, setConnection] = useState<(typeof connections)[number]>("직렬");
  const [firstResistance, setFirstResistance] = useState(6);
  const [secondResistance, setSecondResistance] = useState(3);
  const series = connection === "직렬";
  const equivalent = series
    ? firstResistance + secondResistance
    : (firstResistance * secondResistance) / (firstResistance + secondResistance);
  const totalCurrent = voltage / equivalent;
  const resistors = [firstResistance, secondResistance].map((resistance) => ({
    voltage: series ? totalCurrent * resistance : voltage,
    current: series ? totalCurrent : voltage / resistance,
  }));

  return (
    <ExperimentPanel
      title="9 V 전원과 두 저항"
      controls={
        <>
          <PresetButtons label="연결 방식" options={connections} value={connection} onChange={setConnection} />
          <Slider label="첫째 저항" min={3} max={12} step={3} value={firstResistance} onChange={setFirstResistance} format={(v) => quantity(v, "Ω")} />
          <Slider label="둘째 저항" min={3} max={12} step={3} value={secondResistance} onChange={setSecondResistance} format={(v) => quantity(v, "Ω")} />
        </>
      }
    >
      <Measurements values={[["등가 저항", quantity(equivalent, "Ω")], ["전원 전류", quantity(totalCurrent, "A")]]} />
      <table className="w-full text-left text-sm tabular-nums text-ink">
        <caption className="sr-only">저항별 전압과 전류</caption>
        <thead className="border-b border-[var(--border-hairline)] text-xs text-ink-muted">
          <tr><th scope="col" className="pb-2">부품</th><th scope="col">전압</th><th scope="col">전류</th></tr>
        </thead>
        <tbody>
          {resistors.map((r, i) => (
            <tr key={i} className="border-b border-[var(--border-hairline)] last:border-0">
              <th scope="row" className="py-2 font-medium">{i + 1}번 저항</th>
              <td>{quantity(r.voltage, "V")}</td>
              <td>{quantity(r.current, "A")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ExperimentPanel>
  );
}

const plot = { left: 49, top: 28, width: 378, height: 160 };

export function RcExperiment() {
  const voltage = 6;
  const [resistance, setResistance] = useState(10);
  const [capacitance, setCapacitance] = useState(100);
  const [time, setTime] = useState(1);
  const timeConstant = resistance * capacitance / 1000;
  const capacitorVoltage = (seconds: number) => -voltage * Math.expm1(-seconds / timeConstant);
  const current = voltage / resistance * Math.exp(-time / timeConstant);
  const x = linear(0, 8, plot.left, plot.left + plot.width);
  const y = linear(0, voltage, plot.top + plot.height, plot.top);
  const curve = linePath(sample(capacitorVoltage, 0, 8).map(([t, v]) => [x(t), y(v)]));
  const measured = capacitorVoltage(time);

  return (
    <DiagramFrame
      title="6 V 전원에 연결한 축전기의 전압"
      viewBox="0 0 450 232"
      minWidth={0}
      controls={
        <div className="space-y-4">
          <ControlRow>
            <Slider label="저항" min={5} max={20} step={5} value={resistance} onChange={setResistance} format={(v) => quantity(v, "kΩ")} />
            <Slider label="전기용량" min={50} max={200} step={50} value={capacitance} onChange={setCapacitance} format={(v) => quantity(v, "µF")} />
            <Slider label="충전 후 지난 시간" min={0} max={8} step={0.5} value={time} onChange={setTime} format={(v) => quantity(v, "s")} />
          </ControlRow>
          <Measurements values={[["시정수", quantity(timeConstant, "s")], ["축전기 전압", quantity(measured, "V")], ["회로 전류", quantity(current, "mA")]]} />
        </div>
      }
      caption="축전기는 전압이 0 V인 상태에서 충전을 시작한다. 점은 선택한 시간의 축전기 전압이다. 위의 점선은 전원 전압 6 V를 표시한다."
    >
      <Axes {...plot} sx={x} sy={y} xTicks={[0, 2, 4, 6, 8]} yTicks={[0, 2, 4, 6]} xLabel="시간 (s)" yLabel="전압 (V)" />
      <line x1={x(0)} y1={y(voltage)} x2={x(8)} y2={y(voltage)} stroke={inkSecondary} strokeDasharray="5 4" />
      <path d={curve} fill="none" stroke={colors.blue} strokeWidth={3} />
      <line x1={x(time)} y1={y(0)} x2={x(time)} y2={y(measured)} stroke={colors.orange} strokeDasharray="4 3" />
      <circle cx={x(time)} cy={y(measured)} r={5} fill={colors.orange} />
    </DiagramFrame>
  );
}

const motions = ["접근", "정지", "멀어짐"] as const;
const magnetMotion = {
  접근: { flux: 0.002, field: "자석의 장과 반대 방향" },
  정지: { flux: 0, field: "유도 전류가 흐르지 않음" },
  멀어짐: { flux: -0.002, field: "자석의 장과 같은 방향" },
};
const signed = (value: number, unit: string) => (value > 0 ? "+" : "") + quantity(value, unit);

export function InductionExperiment() {
  const [motion, setMotion] = useState<(typeof motions)[number]>("접근");
  const [turns, setTurns] = useState(10);
  const [duration, setDuration] = useState(0.1);
  const { flux, field } = magnetMotion[motion];
  const emf = flux === 0 ? 0 : -turns * flux / duration;

  return (
    <ExperimentPanel
      title="자석의 N극과 닫힌 코일"
      controls={
        <>
          <PresetButtons label="자석의 움직임" options={motions} value={motion} onChange={setMotion} />
          <Slider label="코일을 감은 횟수" min={5} max={30} step={5} value={turns} onChange={setTurns} format={(v) => quantity(v, "회")} />
          <Slider label="변화에 걸린 시간" min={0.1} max={0.5} step={0.1} value={duration} onChange={setDuration} format={(v) => quantity(v, "s")} />
        </>
      }
    >
      <Measurements values={[
        ["한 바퀴의 자기선속 변화", signed(flux, "Wb")],
        ["평균 유도 기전력", signed(emf, "V")],
        ["유도 자기장 방향", field],
      ]} />
      <p className="text-xs leading-relaxed text-ink-muted">자석이 만드는 자기장이 코일을 통과하는 방향을 양으로 정했다.</p>
    </ExperimentPanel>
  );
}

export function WaveExperiment() {
  const [frequency, setFrequency] = useState(100);
  const wavelength = 300 / frequency;
  const x = linear(0, 6, plot.left, plot.left + plot.width);
  const y = linear(-1.35, 1.35, plot.top + plot.height, plot.top);
  const wave = linePath(sample((position) => Math.sin(position / wavelength * 2 * Math.PI), 0, 6, 180).map(([t, v]) => [x(t), y(v)]));

  return (
    <DiagramFrame
      title="한 순간에 본 전기장의 공간 분포"
      viewBox="0 0 450 232"
      minWidth={0}
      controls={
        <div className="space-y-4">
          <Slider label="주파수" min={50} max={300} step={50} value={frequency} onChange={setFrequency} format={(v) => quantity(v, "MHz")} />
          <Measurements values={[["진공에서의 파장", quantity(wavelength, "m")]]} />
        </div>
      }
      caption="두 점선 사이가 한 파장이다. 파란 곡선은 고정된 순간의 전기장이고 가로축은 위치다."
    >
      <Axes {...plot} sx={x} sy={y} xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={[-1, 0, 1]} xLabel="위치 (m)" yLabel="전기장 (상대값)" />
      {[0, wavelength].map((position) => (
        <line key={position} x1={x(position)} y1={y(-1.15)} x2={x(position)} y2={y(1.15)} stroke={colors.orange} strokeDasharray="4 3" />
      ))}
      <path d={wave} fill="none" stroke={colors.blue} strokeWidth={2.5} />
    </DiagramFrame>
  );
}
