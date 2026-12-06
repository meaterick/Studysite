"use client";

import { useState } from "react";
import DiagramFrame, { cardBg, colors, ink, inkSecondary } from "./DiagramFrame";
import { Axes, linear, linePath, log10Scale, sample } from "./chart";
import { ControlRow, PresetButtons, Slider } from "./controls";

const resistanceKOhm = 1;
const capacitanceMicroFarad = 0.1;
const inputAmplitude = 5;
const cutoff = 1 / (2 * Math.PI * resistanceKOhm * 1000 * capacitanceMicroFarad * 1e-6);
const frequencyRatios = [0.1, 1, 10] as const;
const gainAt = (ratio: number) => 1 / Math.sqrt(1 + ratio ** 2);
const hz = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });

export function RcLowPassExperiment() {
  const [ratio, setRatio] = useState<(typeof frequencyRatios)[number]>(0.1);
  const gain = gainAt(ratio);
  const sx = log10Scale(0.1, 10, 59, 417);
  const sy = linear(0, 1, 182, 25);
  const curve = linePath(sample((power) => gainAt(10 ** power), -1, 1).map(([power, value]) => [sx(10 ** power), sy(value)]));

  return (
    <DiagramFrame
      title="RC 필터의 입력 주파수와 출력 진폭"
      viewBox="0 0 448 225"
      minWidth={320}
      interactive
      controls={
        <div className="space-y-3">
          <p className="text-xs text-ink-secondary">{resistanceKOhm} kΩ · {capacitanceMicroFarad} µF · 입력 {inputAmplitude} V · 차단 주파수 {hz.format(cutoff)} Hz</p>
          <ControlRow>
            <PresetButtons label="입력 주파수" options={frequencyRatios} value={ratio} onChange={setRatio} formatLabel={(v) => v + " × 차단 주파수"} />
          </ControlRow>
          <p role="status" className="text-sm font-medium tabular-nums text-ink">
            {hz.format(cutoff * ratio)} Hz · 전압 진폭비 {gain.toFixed(3)} · 출력 {(inputAmplitude * gain).toFixed(2)} V
          </p>
        </div>
      }
      caption="가로축은 입력 주파수를 차단 주파수로 나눈 로그 눈금이다. 점은 선택한 주파수에서의 진폭비를 가리킨다."
    >
      <Axes left={59} top={25} width={358} height={157} sx={sx} sy={sy} xTicks={[0.1, 1, 10]} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="주파수 배율 f/fc" yLabel="전압 진폭비" />
      <path d={curve} fill="none" stroke={colors.blue} strokeWidth={2.8} />
      <path d={`M${sx(ratio)} ${sy(0)} V${sy(gain)} H${sx(0.1)}`} fill="none" stroke={colors.orange} strokeDasharray="4 4" />
      <circle cx={sx(ratio)} cy={sy(gain)} r={5} fill={colors.orange} stroke={cardBg} strokeWidth={1.5} />
    </DiagramFrame>
  );
}

const electricField = 100;
const area = 0.04;

export function ElectricFluxExperiment() {
  const [angle, setAngle] = useState(0);
  const radians = angle * Math.PI / 180;
  const flux = angle === 90 ? 0 : electricField * area * Math.cos(radians);
  const fluxLabel = (flux > 0 ? "+" : "") + flux.toFixed(2);
  const arcRadius = 40;

  return (
    <DiagramFrame
      title="법선 각도로 전기선속 정하기"
      viewBox="0 0 440 210"
      minWidth={310}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="전기장과 법선 사이 각도" value={angle} min={0} max={180} step={15} onChange={setAngle} format={(v) => v + "°"} />
          </ControlRow>
          <p role="status" className="text-sm font-medium tabular-nums text-ink">전기선속 {fluxLabel} N·m²/C</p>
        </div>
      }
      caption="파란 화살표는 전기장, 주황 화살표는 면의 법선이다. 회전하는 굵은 선은 면을 옆에서 본 단면이다."
    >
      <text x="24" y="23" fontSize="13" fill={inkSecondary}>전기장 {electricField} N/C · 면적 {area} m²</text>
      {[52, 109, 166].map((y) => (
        <path key={y} d={`M48 ${y} H393 m-10 -5 l10 5 -10 5`} fill="none" stroke={colors.blue} strokeWidth={1.65} strokeLinecap="round" opacity={0.7} />
      ))}
      <g transform="translate(220 109)">
        <g transform={`rotate(${-angle})`} fill="none" strokeLinecap="round">
          <path d="M0 -66 V66" stroke={cardBg} strokeWidth="9" />
          <path d="M0 -66 V66" stroke={ink} strokeWidth="4" />
          <path d="M0 0 H78 M68 -6 L78 0 L68 6" stroke={colors.orange} strokeWidth="3" strokeLinejoin="round" />
        </g>
        {angle > 0 && <path d={`M${arcRadius} 0 A${arcRadius} ${arcRadius} 0 0 0 ${arcRadius * Math.cos(radians)} ${-arcRadius * Math.sin(radians)}`} fill="none" stroke={inkSecondary} strokeDasharray="3 3" />}
      </g>
      <text x="24" y="195" fontSize="13" fill={inkSecondary}>전기장과 법선 사이 각도 {angle}°</text>
    </DiagramFrame>
  );
}
