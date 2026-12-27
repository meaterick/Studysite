"use client";

import { useState } from "react";
import { ControlRow, Slider } from "./controls";

const maxVoltage = 12;
const minResistance = 6;
const maxResistance = 48;
const maxCurrent = maxVoltage / minResistance;
const maxPower = (maxVoltage * maxVoltage) / minResistance;
const ratedPower = 0.25;
const numberFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3 });

export default function OhmsLawExperiment() {
  const [voltage, setVoltage] = useState(6);
  const [resistance, setResistance] = useState(12);
  const current = voltage / resistance;
  const power = voltage * current;
  const overheated = power > ratedPower;

  return (
    <figure className="diagram-frame not-prose bleed my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5 text-sm font-semibold text-ink">
        <span>저항 하나가 연결된 직류 회로</span>
        {overheated ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
            style={{
              color: "var(--series-red)",
              borderColor: "var(--series-red)",
              background: "color-mix(in srgb, var(--series-red) 12%, transparent)",
            }}
          >
            <span aria-hidden="true">▲</span>
            0.25 W 정격 초과 · 과열 위험 ({numberFormat.format(power / ratedPower)}배)
          </span>
        ) : power > 0 ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
            style={{
              color: "var(--series-green)",
              borderColor: "var(--series-green)",
              background: "color-mix(in srgb, var(--series-green) 12%, transparent)",
            }}
          >
            0.25 W 정격 이내 · 안전
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-[var(--border-hairline)] px-2.5 py-0.5 text-xs font-medium text-ink-muted">
            대기 (0 W)
          </span>
        )}
      </figcaption>
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">
        <ControlRow>
          <Slider label="전압" value={voltage} min={0} max={maxVoltage} step={1} onChange={setVoltage} format={(value) => value + " V"} />
          <Slider label="저항" value={resistance} min={minResistance} max={maxResistance} step={6} onChange={setResistance} format={(value) => value + " Ω"} />
        </ControlRow>
      </div>
      <div className="space-y-4 px-4 py-3.5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <output className="text-sm font-semibold tabular-nums text-ink">
              전류 I = {numberFormat.format(current)} A
            </output>
            <span className="text-xs tabular-nums text-ink-muted">
              {numberFormat.format(current * 1000)} mA
            </span>
          </div>
          <div aria-hidden="true" className="space-y-1">
            <span className="meter block h-2">
              <span style={{ width: (current / maxCurrent) * 100 + "%" }} />
            </span>
            <div className="flex justify-between text-xs tabular-nums text-ink-muted">
              <span>0 A</span>
              <span>{maxCurrent} A</span>
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <output
              className="text-sm font-semibold tabular-nums"
              style={{ color: overheated ? "var(--series-red)" : "var(--text-primary)" }}
            >
              소비 전력 P = V · I = {numberFormat.format(power)} W
            </output>
            <span className="text-xs tabular-nums text-ink-muted">
              표준 탄소피막 저항 정격: 0.25 W
            </span>
          </div>
          <div aria-hidden="true" className="space-y-1">
            <span className="meter block h-2">
              <span
                style={{
                  width: Math.min(100, (power / maxPower) * 100) + "%",
                  background: overheated ? "var(--series-red)" : "var(--series-aqua)",
                }}
              />
            </span>
            <div className="flex justify-between text-xs tabular-nums text-ink-muted">
              <span>0 W</span>
              <span>{maxPower} W</span>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
