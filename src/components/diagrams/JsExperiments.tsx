"use client";

import { useState } from "react";
import DiagramFrame, { NARROW, card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { CodeLines, ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider, StepButtons, rowClass, thClass } from "./controls";
import {
  TOTAL_CODE,
  TRIP,
  ZONES,
  localDays,
  parseDateText,
  pipelineWork,
  recursionSteps,
  regexFinds,
  searchCosts,
  wallClock,
  type FileNode,
  type PipelineMode,
  type RecursionStep,
  type ZoneId,
} from "./jsSimulations";

const two = (n: number) => String(n).padStart(2, "0");

// ─── 1. 정규식이 찾는 자리 ────────────────────────────────────────────

const TEXTS = ["302호, 1205호", "2027", "<b>굵게</b>와 <i>기울임</i>", "이름 kim_1"] as const;
const PATTERNS = ["\\d+", "\\d{3}", "^\\d+$", "\\w+", "[가-힣]+", "<.+>", "<.+?>", "<[^>]+>"] as const;
const FLAGS = ["있음", "없음"] as const;

export function RegexMatchExperiment() {
  const [text, setText] = useState<(typeof TEXTS)[number]>(TEXTS[0]);
  const [pattern, setPattern] = useState<(typeof PATTERNS)[number]>(PATTERNS[0]);
  const [flag, setFlag] = useState<(typeof FLAGS)[number]>("있음");
  const finds = regexFinds(pattern, flag === "있음", text);
  const groupAt = (i: number) => finds.findIndex((f) => i >= f.start && i < f.start + f.text.length);

  return (
    <ExperimentPanel
      title="정규식과 일치하는 부분"
      controls={
        <>
          <PresetButtons label="문자열" options={TEXTS} value={text} onChange={setText} />
          <PresetButtons label="정규식" options={PATTERNS} value={pattern} onChange={setPattern} formatLabel={(p) => `/${p}/`} />
          <PresetButtons label="g" options={FLAGS} value={flag} onChange={setFlag} />
        </>
      }
    >
      <ol aria-hidden className="flex flex-wrap gap-y-2 font-mono text-sm">
        {[...text].map((char, i) => {
          const group = groupAt(i);
          const color = group % 2 === 0 ? colors.blue : colors.orange;
          return (
            <li key={i} className="w-7 text-center">
              <span
                className="block border-y py-1 font-semibold"
                style={
                  group < 0
                    ? { borderColor: "transparent", color: "var(--text-secondary)" }
                    : { borderColor: color, background: `color-mix(in srgb, ${color} 18%, transparent)`, color: "var(--text-primary)" }
                }
              >
                {char === " " ? "\u00a0" : char}
              </span>
              <span className="mt-0.5 block text-[10px] max-md:text-2xs text-ink-muted">{i}</span>
            </li>
          );
        })}
      </ol>
      <Measurements
        values={[
          ["찾은 개수", `${finds.length}개`],
          ["찾은 문자열(시작 위치)", finds.length ? finds.map((f) => `${f.text} (${f.start})`).join(", ") : "없음"],
        ]}
      />
      <p className="text-xs leading-5 text-ink-secondary">문자 아래의 숫자는 위치 번호(인덱스)다. 색을 칠한 곳이 찾은 부분이며, 이웃한 부분이 구분되도록 색을 번갈아 칠했다.</p>
    </ExperimentPanel>
  );
}

// ─── 2. 날짜를 적은 글과 시간대 ───────────────────────────────────────

const DATE_TEXTS = ["2027-01-16", "2027-01-16T00:00", "2027-01-16T00:00Z", "2027-01-16T00:00+09:00"] as const;
const FROM = Date.UTC(2027, 0, 15);
const TO = Date.UTC(2027, 0, 17);

export function TimeZonesExperiment() {
  const [text, setText] = useState<(typeof DATE_TEXTS)[number]>(DATE_TEXTS[0]);
  const [computer, setComputer] = useState<ZoneId>("Asia/Seoul");
  const at = parseDateText(text, computer);
  const here = wallClock(at, computer);

  const x = linear(FROM, TO, 6, 330);
  const rowY = (row: number) => 38 + row * 52;

  return (
    <DiagramFrame
      title={`new Date("${text}")에 해당하는 시각`}
      viewBox="0 0 336 176"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <div className="basis-full">
              <PresetButtons label="날짜 문자열" options={DATE_TEXTS} value={text} onChange={setText} />
            </div>
            <PresetButtons label="코드 실행 컴퓨터의 시간대" options={ZONES.map((z) => z.id)} value={computer} onChange={setComputer} formatLabel={(id) => ZONES.find((z) => z.id === id)!.name} />
          </ControlRow>
          <Measurements
            values={[
              ["toISOString()", new Date(at).toISOString()],
              ["getDate()", String(here.day)],
              ["getHours()", String(here.hour)],
            ]}
          />
        </div>
      }
      caption="가로축은 시간이고 오른쪽이 더 늦은 시각이다. 각 줄은 한 도시의 현지 시간이며, 자정을 경계로 날짜를 나누었다. 주황색 선은 날짜 문자열이 나타내는 시각이다. 같은 시각이라도 도시마다 현지 시각이 다르고, 날짜도 다를 수 있다."
    >
      {ZONES.map((zone, row) => {
        const y = rowY(row);
        const wall = wallClock(at, zone.id);
        const active = zone.id === computer;
        return (
          <g key={zone.id}>
            <text x="6" y={y - 6} fontSize="11.5" fontWeight={active ? 700 : 500} fill={active ? ink : inkMuted}>{zone.name}</text>
            {localDays(FROM, TO, zone.id).map((d) => {
              const wide = x(d.end) - x(d.start) > 48;
              return (
                <g key={d.start}>
                  <rect x={x(d.start)} y={y} width={x(d.end) - x(d.start)} height="24" fill={d.day % 2 === 0 ? colors.blue : colors.aqua} fillOpacity={d.day % 2 === 0 ? 0.2 : 0.1} stroke={gridline} />
                  {wide && (
                    <text x={x(d.start) + 6} y={y + 16} fontSize="10" fill={inkSecondary}>{d.month}월 {d.day}일</text>
                  )}
                </g>
              );
            })}
            <text x="330" y={y - 6} textAnchor="end" fontSize="11" fontFamily={mono} fontWeight="700" fill={active ? colors.orange : inkSecondary}>
              {wall.month}/{wall.day} {two(wall.hour)}:{two(wall.minute)}
            </text>
          </g>
        );
      })}
      <line x1={x(at)} y1="17" x2={x(at)} y2={rowY(2) + 30} stroke={colors.orange} strokeWidth="2" />
      <text x={x(at)} y="12" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>이 시각</text>
      <text x="330" y="12" textAnchor="end" fontSize="9.5" fill={inkMuted}>현지 시각</text>
    </DiagramFrame>
  );
}

// ─── 3. 재귀가 쌓이고 돌아오는 순서 ───────────────────────────────────

const RECURSION = recursionSteps(TRIP);

function FileTree({ node, step }: { node: FileNode; step: RecursionStep }) {
  const active = step.frames.at(-1)?.name === node.name;
  const waiting = step.frames.some((f) => f.name === node.name);
  const answer = step.answers[node.name];
  return (
    <li>
      <p
        aria-current={active ? "step" : undefined}
        className="flex items-baseline justify-between gap-3 rounded-md border px-2.5 py-1 font-mono text-xs"
        style={{ borderColor: active ? colors.orange : waiting ? colors.blue : gridline, background: active ? card2Bg : cardBg }}
      >
        <span className="font-semibold text-ink">{node.name}{node.children ? "/" : ""}</span>
        <span className="text-ink-secondary">{answer !== undefined ? `반환값 ${answer}` : waiting ? "대기 중" : ""}</span>
      </p>
      {node.children && (
        <ul className="ml-3 mt-1.5 space-y-1.5 border-l border-[var(--border-hairline)] pl-3">
          {node.children.map((child) => (
            <FileTree key={child.name} node={child} step={step} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function RecursionExperiment() {
  const [at, setAt] = useState(0);
  const step = RECURSION[at];

  return (
    <ExperimentPanel title="재귀 함수의 호출과 반환 순서" controls={<StepButtons onNext={() => setAt(at + 1)} onReset={() => setAt(0)} done={at === RECURSION.length - 1} />}>
      <p aria-live="polite" className="min-h-10 text-sm text-ink-secondary">
        <span className="font-mono text-xs text-ink-muted">{at + 1}/{RECURSION.length}</span> {step.note}
      </p>
      <CodeLines lines={TOTAL_CODE} active={step.line} label="실행하는 코드" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-ink">합산할 폴더</p>
          <ul className="mt-2">
            <FileTree node={TRIP} step={step} />
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold text-ink">호출 스택(맨 위가 현재 실행 중)</p>
          <ol className="mt-2 flex min-h-40 flex-col justify-end gap-1.5">
            {[...step.frames].reverse().map((frame, i) => (
              <li key={frame.name} className="flex items-baseline justify-between gap-3 rounded-md border px-2.5 py-1.5 font-mono text-xs" style={{ borderColor: i === 0 ? colors.orange : gridline, background: i === 0 ? card2Bg : cardBg }}>
                <span className="font-semibold text-ink">totalSize({frame.name})</span>
                <span className="text-ink-secondary">{frame.sum === null ? "sum 없음" : `sum = ${frame.sum}`}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </ExperimentPanel>
  );
}

// ─── 4. 배열 메서드와 제너레이터가 하는 일 ────────────────────────────

const MODES: PipelineMode[] = ["배열 메서드", "제너레이터"];

export function LazyPipelineExperiment() {
  const [mode, setMode] = useState<PipelineMode>("배열 메서드");
  const [count, setCount] = useState(8);
  const [take, setTake] = useState(2);
  const { rows, result, work } = pipelineWork(mode, count, take);

  return (
    <ExperimentPanel
      title="짝수 몇 개만 필요할 때의 처리 과정"
      controls={
        <>
          <PresetButtons label="방법" options={MODES} value={mode} onChange={setMode} />
          <Slider label="수의 개수" min={4} max={12} step={1} value={count} onChange={setCount} format={(v) => `1~${v}`} />
          <Slider label="필요한 짝수" min={1} max={4} step={1} value={take} onChange={setTake} format={(v) => `${v}개`} />
        </>
      }
    >
      <Measurements
        values={[
          ["처리 횟수", `${work}번`],
          ["결과", `[${result.join(", ")}]`],
        ]}
      />
      <table className="w-full max-w-md text-left font-mono text-sm">
        <caption className="mb-2 text-left font-sans text-xs text-ink-secondary">셀의 숫자는 그 작업을 몇 번째로 처리했는지 나타낸다. 빈 셀은 처리하지 않은 작업이다.</caption>
        <thead>
          <tr className={`${rowClass} text-xs`}>
            <th scope="col" className={thClass}>수</th>
            <th scope="col" className={thClass}>제곱하기</th>
            <th scope="col" className={thClass}>짝수인지 확인</th>
            <th scope="col" className={thClass}>제곱한 값</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.value} className={rowClass} style={row.kept ? { background: `color-mix(in srgb, ${colors.blue} 14%, transparent)` } : undefined}>
              <th scope="row" className="px-1 py-1 font-semibold text-ink sm:px-2">{row.value}</th>
              <td className="px-1 py-1 text-ink-secondary sm:px-2">{row.mapped ?? <span className="sr-only">처리하지 않음</span>}</td>
              <td className="px-1 py-1 text-ink-secondary sm:px-2">{row.tested ?? <span className="sr-only">처리하지 않음</span>}</td>
              <td className="px-1 py-1 sm:px-2" style={{ color: row.kept ? "var(--text-primary)" : "var(--text-muted)", fontWeight: row.kept ? 700 : 400 }}>{row.mapped === null ? "" : row.square}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs leading-5 text-ink-secondary">색을 칠한 행의 제곱한 값이 결과에 포함된다.</p>
    </ExperimentPanel>
  );
}

// ─── 5. 자료가 늘 때 찾는 횟수 ────────────────────────────────────────

const SIZES = [10, 100, 1000, 10_000, 100_000] as const;
const PER_SECOND = 10_000_000;
const count = new Intl.NumberFormat("ko-KR");

function duration(times: number): string {
  const seconds = times / PER_SECOND;
  if (seconds < 0.001) return "1밀리초 미만";
  if (seconds < 1) return `${Math.round(seconds * 1000)}밀리초`;
  return seconds < 60 ? `${Math.round(seconds)}초` : `${count.format(Math.round(seconds / 60))}분`;
}

export function SearchStepsExperiment() {
  const [n, setN] = useState<(typeof SIZES)[number]>(100);
  const costs = searchCosts(n);
  const bars = [
    { name: "앞에서부터 차례로 찾기", code: "list.includes(x)", times: costs.linear, color: colors.blue },
    { name: "정렬된 목록에서 이진 탐색", code: "lowerBound(list, x)", times: costs.binary, color: colors.green },
    { name: "두 개씩 모두 비교하기", code: "중첩 for 문", times: costs.pairs, color: colors.red },
    { name: "Set에 추가하며 한 번씩 확인", code: "seen.has(x)", times: costs.set, color: colors.blue },
  ];
  const x = linear(0, 10, 6, 330);

  return (
    <DiagramFrame
      title={`항목이 ${count.format(n)}개일 때 비교 횟수`}
      viewBox="0 0 336 236"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="항목의 수" options={SIZES} value={n} onChange={setN} formatLabel={(v) => count.format(v)} />
          </ControlRow>
          <Measurements
            values={[
              ["이진 탐색", `${count.format(costs.binary)}번`],
              ["Set으로 중복 값 찾기", `${count.format(costs.set)}번`],
              ["두 개씩 비교해 중복 값 찾기", `${count.format(costs.pairs)}번`],
            ]}
          />
        </div>
      }
      caption="막대의 길이는 로그 눈금으로 표시했다. 세로선을 하나 지날 때마다 횟수가 10배로 늘어난다. 횟수는 비교를 가장 많이 하는 경우의 값이고, 시간은 1초에 천만 번 비교한다고 가정해 계산했다."
    >
      {bars.map((bar, i) => {
        const y = i * 62;
        return (
          <g key={bar.name}>
            <text x="6" y={y + 12} fontSize="11" fontWeight="600" fill={ink}>{bar.name}</text>
            <text x="330" y={y + 12} textAnchor="end" fontSize="11" fontFamily={mono} fontWeight="700" fill={ink}>{count.format(bar.times)}번</text>
            {Array.from({ length: 11 }, (_, k) => (
              <line key={k} x1={x(k)} y1={y + 17} x2={x(k)} y2={y + 34} stroke={gridline} />
            ))}
            <rect x={x(0)} y={y + 19} width={Math.max(3, x(Math.log10(bar.times)) - x(0))} height="13" rx="3" fill={bar.color} />
            <text x="6" y={y + 45} fontSize="9.5" fontFamily={mono} fill={inkMuted}>{bar.code}</text>
            <text x="330" y={y + 45} textAnchor="end" fontSize="10" fill={inkSecondary}>{duration(bar.times)}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}
