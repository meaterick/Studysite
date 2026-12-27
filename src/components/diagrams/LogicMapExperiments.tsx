"use client";

import { useState } from "react";
import { colors, ink, inkSecondary } from "./DiagramFrame";
import { ExperimentPanel, Measurements, PresetButtons, rowClass, thClass } from "./controls";
import { Expr } from "./LogicCircuitView";
import { KarnaughMap, GROUP_COLORS } from "./KarnaughMap";
import { covers, literalCount, maxtermText, minimalCover, mintermText, productText } from "./logicMinimize";
import { bitsOf } from "./logicSimulations";

const NAMES = ["A", "B", "C"];
const SAMPLES = { 다수결: [3, 5, 6, 7], "홀수 개의 1": [1, 2, 4, 7], "모두 0": [] } satisfies Record<string, number[]>;
type Sample = keyof typeof SAMPLES;

/** 출력을 0과 1로 바꾸면 최소항의 합과 최대항의 곱을 만든다. */
export function CanonicalFormExperiment() {
  const [ones, setOnes] = useState<number[]>(SAMPLES.다수결);
  const zeros = Array.from({ length: 8 }, (_, r) => r).filter((r) => !ones.includes(r));
  const selected = (Object.keys(SAMPLES) as Sample[]).find((name) => SAMPLES[name].join() === ones.join());
  const flip = (row: number) => setOnes(ones.includes(row) ? ones.filter((r) => r !== row) : [...ones, row].sort((a, b) => a - b));

  return (
    <ExperimentPanel
      title="진리표의 출력을 바꾸며 논리식 만들기"
      controls={<PresetButtons label="진리표 불러오기" options={Object.keys(SAMPLES) as Sample[]} value={selected ?? ("" as Sample)} onChange={(name) => setOnes(SAMPLES[name])} />}
    >
      <div className="scroll-x">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <caption className="sr-only">세 변수의 진리표와 최소항, 최대항</caption>
          <thead>
            <tr className={rowClass}>
              <th scope="col" className={thClass}>행</th>
              {NAMES.map((name) => <th key={name} scope="col" className={thClass}>{name}</th>)}
              <th scope="col" className={thClass}>Y</th>
              <th scope="col" className={thClass}>최소항</th>
              <th scope="col" className={thClass}>최대항</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }, (_, row) => {
              const on = ones.includes(row);
              return (
                <tr key={row} className={rowClass}>
                  <th scope="row" className="px-1 py-1 font-medium text-ink-muted sm:px-2">{row}</th>
                  {bitsOf(row, 3).map((bit, i) => <td key={i} className="px-1 py-1 sm:px-2">{bit}</td>)}
                  <td className="px-1 py-1 sm:px-2">
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${row}행의 출력, 현재 ${on ? 1 : 0}`}
                      onClick={() => flip(row)}
                      className="h-7 w-9 rounded-md border font-bold pointer-coarse:h-9 pointer-coarse:w-12"
                      style={on ? { background: colors.orange, borderColor: colors.orange, color: "#fff" } : { background: "var(--surface-card)", borderColor: "var(--border-hairline)", color: inkSecondary }}
                    >
                      {on ? 1 : 0}
                    </button>
                  </td>
                  <td className="px-1 py-1 sm:px-2" style={{ color: on ? ink : "var(--text-muted)", fontWeight: on ? 700 : 400, opacity: on ? 1 : 0.5 }}><Expr text={mintermText(row, NAMES)} /></td>
                  <td className="px-1 py-1 sm:px-2" style={{ color: on ? "var(--text-muted)" : ink, fontWeight: on ? 400 : 700, opacity: on ? 0.5 : 1 }}><Expr text={maxtermText(row, NAMES)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Measurements
        values={[
          ["출력이 1인 행", ones.length ? `Σm(${ones.join(", ")})` : "없음"],
          ["출력이 0인 행", zeros.length ? `ΠM(${zeros.join(", ")})` : "없음"],
        ]}
      />
      <div className="space-y-2 font-mono text-sm leading-7 text-ink">
        <p><span className="font-sans text-xs text-ink-muted">곱의 합 </span>Y = {ones.length ? ones.map((r, i) => <span key={r}>{i > 0 && " + "}<Expr text={mintermText(r, NAMES)} /></span>) : "0"}</p>
        <p><span className="font-sans text-xs text-ink-muted">합의 곱 </span>Y = {zeros.length ? zeros.map((r, i) => <span key={r}>{i > 0 && "·"}(<Expr text={maxtermText(r, NAMES)} />)</span>) : "1"}</p>
      </div>
      <p className="text-xs text-ink-muted">Y의 값을 누르면 0과 1이 바뀐다. 출력이 1인 행의 최소항을 더하면 곱의 합이 되고, 출력이 0인 행의 최대항을 곱하면 합의 곱이 된다.</p>
    </ExperimentPanel>
  );
}

// ─── 카르노 맵 ───────────────────────────────────────────────────────────────

interface MapSample {
  ones: number[];
  dontCares?: number[];
}

const THREE_SAMPLES = {
  다수결: { ones: [3, 5, 6, 7] },
  "양쪽 가장자리": { ones: [0, 2, 4, 6] },
  "홀수 개의 1": { ones: [1, 2, 4, 7] },
  "모두 0": { ones: [] },
} satisfies Record<string, MapSample>;

const FOUR_SAMPLES = {
  "네 모서리": { ones: [0, 2, 8, 10] },
  "세 묶음": { ones: [0, 1, 2, 5, 8, 9, 10] },
  "5 이상인 숫자": { ones: [5, 6, 7, 8, 9], dontCares: [10, 11, 12, 13, 14, 15] },
  "모두 0": { ones: [] },
} satisfies Record<string, MapSample>;

function KarnaughMapExperiment({ title, names, samples, allowDontCare, note }: { title: string; names: string[]; samples: Record<string, MapSample>; allowDontCare: boolean; note: string }) {
  const options = Object.keys(samples);
  const n = names.length as 3 | 4;
  const [ones, setOnes] = useState<number[]>(samples[options[0]].ones);
  const [dontCares, setDontCares] = useState<number[]>(samples[options[0]].dontCares ?? []);
  const terms = minimalCover(n, ones, dontCares);
  const key = (a: number[], b: number[] = []) => `${[...a].sort((x, y) => x - y)}|${[...b].sort((x, y) => x - y)}`;
  const selected = options.find((name) => key(samples[name].ones, samples[name].dontCares) === key(ones, dontCares));
  const toggle = (row: number) => {
    if (ones.includes(row)) {
      setOnes(ones.filter((r) => r !== row));
      if (allowDontCare) setDontCares([...dontCares, row]);
    } else if (dontCares.includes(row)) setDontCares(dontCares.filter((r) => r !== row));
    else setOnes([...ones, row]);
  };
  const before = ones.length * n;
  const after = terms.reduce((sum, t) => sum + literalCount(t), 0);

  return (
    <ExperimentPanel
      title={title}
      controls={
        <PresetButtons
          label="예 불러오기"
          options={options}
          value={selected ?? ""}
          onChange={(name) => {
            setOnes(samples[name].ones);
            setDontCares(samples[name].dontCares ?? []);
          }}
        />
      }
    >
      <KarnaughMap n={n} names={names} ones={ones} dontCares={dontCares} terms={terms} onToggle={toggle} label={title} />
      <p className="font-mono text-sm font-semibold leading-7 text-ink">
        Y = {terms.length ? terms.map((t, i) => (
          <span key={i}>{i > 0 && " + "}<span style={{ color: GROUP_COLORS[i % GROUP_COLORS.length] }}><Expr text={productText(t, names)} /></span></span>
        )) : "0"}
      </p>
      {terms.length > 0 && (
        <div className="scroll-x">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <caption className="sr-only">묶음과 곱항</caption>
            <thead>
              <tr className={rowClass}>
                {["묶음의 칸 번호", "칸의 수", "곱항"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {terms.map((t, i) => {
                const cells = Array.from({ length: 2 ** n }, (_, r) => r).filter((r) => covers(t, r));
                return (
                  <tr key={i} className={rowClass}>
                    <td className="px-1 py-1.5 sm:px-2" style={{ color: GROUP_COLORS[i % GROUP_COLORS.length], fontWeight: 700 }}>{cells.join(", ")}</td>
                    <td className="px-1 py-1.5 sm:px-2">{cells.length}</td>
                    <td className="px-1 py-1.5 sm:px-2"><Expr text={productText(t, names)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Measurements values={[["최소항을 그대로 더한 식", `항 ${ones.length}개, 변수 ${before}개`], ["묶은 뒤의 식", `항 ${terms.length}개, 변수 ${after}개`]]} />
      <p className="text-xs text-ink-muted">{note}</p>
    </ExperimentPanel>
  );
}

export const ThreeVariableMapExperiment = () => (
  <KarnaughMapExperiment
    title="세 변수 카르노 맵에서 1을 묶기"
    names={NAMES}
    samples={THREE_SAMPLES}
    allowDontCare={false}
    note="칸을 누르면 0과 1이 바뀐다. 칸 안의 작은 수는 진리표의 행 번호다. 색이 있는 테두리는 항의 수가 가장 적은 묶음이고, 가장자리에서 열린 테두리는 반대쪽 가장자리와 이어진 묶음이다."
  />
);

export const FourVariableMapExperiment = () => (
  <KarnaughMapExperiment
    title="네 변수 카르노 맵과 무관항"
    names={["A", "B", "C", "D"]}
    samples={FOUR_SAMPLES}
    allowDontCare
    note="칸을 누르면 0, 1, X의 순서로 바뀐다. X는 0과 1 가운데 어느 쪽이어도 되는 무관항이다. 묶음은 X를 포함할 수 있지만 0은 포함하지 않는다."
  />
);
