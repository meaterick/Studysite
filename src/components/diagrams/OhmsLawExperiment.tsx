"use client";

import { useState } from "react";
import { ControlRow, Slider } from "./controls";

const maxVoltage = 12;
const minResistance = 6;
const maxCurrent = maxVoltage / minResistance;
const currentFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3 });

export default function OhmsLawExperiment() {
  const [voltage, setVoltage] = useState(6);
  const [resistance, setResistance] = useState(12);
  const current = voltage / resistance;

  return (
    <figure className="diagram-frame not-prose my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <figcaption className="border-b border-[var(--border-hairline)] px-4 py-2.5 text-sm font-semibold text-ink">
        저항 하나가 연결된 직류 회로
      </figcaption>
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">
        <ControlRow>
          <Slider label="전압" value={voltage} min={0} max={maxVoltage} step={1} onChange={setVoltage} format={(value) => value + " V"} />
          <Slider label="저항" value={resistance} min={minResistance} max={24} step={6} onChange={setResistance} format={(value) => value + " Ω"} />
        </ControlRow>
      </div>
      <div className="space-y-2.5 px-4 py-3">
        <output className="block text-sm font-semibold tabular-nums text-ink">
          전류 {currentFormat.format(current)} A
        </output>
        <div aria-hidden="true" className="space-y-1.5">
          <span className="meter block h-2">
            <span style={{ width: (current / maxCurrent) * 100 + "%" }} />
          </span>
          <div className="flex justify-between text-xs tabular-nums text-ink-muted">
            <span>0 A</span>
            <span>{maxCurrent} A</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
