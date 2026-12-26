"use client";

import { useState, type ReactNode } from "react";
import { josa } from "../../lib/companion/rules";
import DiagramFrame, { card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { ACCESS_ORDERS, averageAccessTime, binary, missKinds, simulateCache, type CacheShape, type CacheStep, type Policy } from "./architectureCache";
import { mono } from "./chart";
import { Bars, Measurements, PresetButtons, Slider, SmallButton, StepButtons, rowClass, thClass } from "./controls";
import { Panel } from "./LogicCircuitExperiments";
import { ArrowDefs, Box } from "./primitives";
import { hex } from "./riscv";

// 컴퓨터 구조론 CA-5 메모리 계층과 캐시 실험

const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
const HIGHLIGHT = { background: tint(colors.orange, 16) };
const MISS = colors.orange;
const HIT = colors.blue;
const rate = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1).replace(/\.0$/, "")}%` : "-");

/** 접근 단계를 앞으로 옮기는 단추들. jump를 주면 여러 번을 한꺼번에 진행한다. */
function RunButtons({ done, total, onChange, jump }: { done: number; total: number; onChange: (done: number) => void; jump?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <StepButtons onNext={() => onChange(done + 1)} onReset={() => onChange(0)} done={done >= total} />
      {jump && <SmallButton onClick={() => onChange(Math.min(total, done + jump))} disabled={done >= total}>{jump}번 접근</SmallButton>}
      <SmallButton onClick={() => onChange(total)} disabled={done >= total}>끝까지 실행</SmallButton>
    </div>
  );
}

const summary = (steps: readonly CacheStep[]): [string, string][] => {
  const misses = steps.filter((s) => !s.hit).length;
  return [["접근", `${steps.length}번`], ["적중", `${steps.length - misses}번`], ["실패", `${misses}번`], ["실패율", rate(misses, steps.length)]];
};

function Legend({ items }: { items: [name: string, style: React.CSSProperties][] }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
      {items.map(([name, style]) => (
        <span key={name} className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm border border-[var(--border-hairline)]" style={style} aria-hidden="true" />{name}</span>
      ))}
    </p>
  );
}

// ─── 1. 메모리 계층과 지역성 ──────────────────────────────────────────────────────

const LEVELS: [name: string, size: string, time: string, color: string][] = [
  ["레지스터", "256바이트", "1클록 이내", colors.violet],
  ["1차 캐시", "32~64 KiB", "약 4클록", colors.blue],
  ["2차 캐시", "0.25~2 MiB", "약 14클록", colors.aqua],
  ["3차 캐시", "8~64 MiB", "약 50클록", colors.green],
  ["주기억장치", "8~64 GiB", "약 300클록", colors.yellow],
  ["보조기억장치", "0.5~4 TB", "약 20만 클록", colors.orange],
];

export function MemoryHierarchy() {
  return (
    <DiagramFrame title="메모리 계층의 용량과 접근 시간" viewBox="0 0 400 226" minWidth={300} maxWidth={560} caption="용량과 시간은 3 GHz 프로세서를 사용하는 컴퓨터의 대표적인 크기다. 제품마다 다르므로 단계 사이의 비율만 비교한다.">
      <text x={104} y={13} textAnchor="middle" fontSize="10.5" fill={inkMuted}>장치</text>
      <text x={262} y={13} textAnchor="middle" fontSize="10.5" fill={inkMuted}>용량</text>
      <text x={352} y={13} textAnchor="middle" fontSize="10.5" fill={inkMuted}>읽는 시간</text>
      {LEVELS.map(([name, size, time, color], i) => {
        const w = 78 + i * 25;
        const y = 22 + i * 34;
        return (
          <g key={name}>
            <rect x={104 - w / 2} y={y} width={w} height={29} rx={5} fill={tint(color, 22)} stroke={color} strokeWidth={1.3} />
            <text x={104} y={y + 18.5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={ink}>{name}</text>
            <text x={262} y={y + 18.5} textAnchor="middle" fontSize="10.5" fill={inkSecondary}>{size}</text>
            <text x={352} y={y + 18.5} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={ink}>{time}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

const ORDER_NAMES = Object.keys(ACCESS_ORDERS) as (keyof typeof ACCESS_ORDERS)[];
const CAPACITY = 128;

export function LocalityExperiment() {
  const [name, setName] = useState<keyof typeof ACCESS_ORDERS>("행을 따라");
  const [block, setBlock] = useState(16);
  const [done, setDone] = useState(0);
  const order = ACCESS_ORDERS[name];
  const steps = simulateCache({ sets: 1, ways: CAPACITY / block, block }, order.map((i) => 4 * i)).slice(0, done);
  const last = steps.at(-1);
  const stored = new Set(last?.lines[0].flatMap((line) => (line ? [line.block] : [])));
  const result = new Map(steps.map((s) => [s.address / 4, s.hit]));
  const size = 31;
  return (
    <Panel
      title="배열을 읽는 순서와 블록의 크기"
      controls={
        <>
          <PresetButtons label="읽는 순서" options={ORDER_NAMES} value={name} onChange={(v) => { setName(v); setDone(0); }} />
          <PresetButtons label="블록의 크기" options={[4, 16, 32, 64]} value={block} onChange={(v) => { setBlock(v); setDone(0); }} formatLabel={(v) => `${v}바이트`} />
          <RunButtons done={done} total={order.length} onChange={setDone} jump={8} />
        </>
      }
      note={`원소가 4바이트인 8행 8열 배열을 읽는다. 캐시의 용량은 ${CAPACITY}바이트이므로 지금은 블록 ${CAPACITY / block}개를 저장할 수 있다. 가득 차면 가장 오래전에 사용한 블록을 버린다.`}
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${8 * size + 34} ${8 * size + 20}`} role="img" aria-label={`8행 8열 배열의 원소마다 적중과 실패를 나타낸 그림. ${done}번 접근했다.`} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 360 }}>
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i}>
              <text x={32 + (i + 0.5) * size} y={11} textAnchor="middle" fontSize="9.5" fill={inkMuted}>{i}열</text>
              <text x={26} y={18 + (i + 0.5) * size + 3} textAnchor="end" fontSize="9.5" fill={inkMuted}>{i}행</text>
            </g>
          ))}
          {Array.from({ length: 64 }, (_, i) => {
            const cached = stored.has(Math.floor((4 * i) / block));
            const hit = result.get(i);
            const color = hit === undefined ? colors.green : hit ? HIT : MISS;
            const now = last?.address === 4 * i;
            return (
              <g key={i}>
                <rect x={32 + (i % 8) * size + 1} y={18 + Math.floor(i / 8) * size + 1} width={size - 2} height={size - 2} rx={4} fill={cached ? (hit === undefined ? tint(color, 26) : color) : hit === undefined ? card2Bg : tint(color, 18)} stroke={now ? ink : cached ? color : "var(--border-strong)"} strokeWidth={now ? 2.4 : 1} />
                <text x={32 + ((i % 8) + 0.5) * size} y={18 + (Math.floor(i / 8) + 0.5) * size + 3.6} textAnchor="middle" fontSize="10" fontWeight={now ? 700 : 500} fontFamily={mono} fill={cached && hit !== undefined ? "#fff" : inkSecondary}>{i}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <Legend items={[["실패한 원소", { background: MISS }], ["적중한 원소", { background: HIT }], ["함께 가져온 원소", { background: tint(colors.green, 26) }], ["캐시에서 버린 원소", { background: tint(MISS, 18) }]]} />
      <Measurements values={summary(steps)} />
    </Panel>
  );
}

// ─── 2. 직접 사상 캐시 ────────────────────────────────────────────────────────────

const FIELD_COLOR = { 태그: colors.violet, 인덱스: colors.orange, 오프셋: colors.blue };

export function CacheStructure() {
  const row = (i: number) => 84 + i * 15;
  const wire = (d: string, color: string, arrow = true) => <path d={d} fill="none" stroke={color} strokeWidth={1.8} markerEnd={arrow ? "url(#arrowhead)" : undefined} />;
  const field = (x: number, w: number, name: keyof typeof FIELD_COLOR, bits: number) => (
    <g>
      <rect x={x} y={18} width={w} height={26} fill={tint(FIELD_COLOR[name], 20)} stroke={FIELD_COLOR[name]} strokeWidth={1.3} />
      <text x={x + w / 2} y={35} textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>{name} {bits}비트</text>
    </g>
  );
  return (
    <DiagramFrame title="직접 사상 캐시의 회로" viewBox="0 0 420 300" minWidth={330} maxWidth={580} caption="블록이 16바이트이고 블록 8개를 저장하는 캐시다. 인덱스로 한 줄을 고르고, 저장된 태그가 주소의 태그와 같으며 유효 비트가 1이면 적중이다.">
      <ArrowDefs color={inkSecondary} />
      <text x={40} y={12} fontSize="10.5" fill={inkMuted}>32비트 주소</text>
      {field(40, 160, "태그", 25)}
      {field(200, 96, "인덱스", 3)}
      {field(296, 96, "오프셋", 4)}
      {[["유효", 145, 34], ["태그", 179, 70], ["데이터(16바이트)", 249, 126]].map(([name, x, w]) => (
        <text key={name} x={Number(x) + Number(w) / 2} y={78} textAnchor="middle" fontSize="10" fill={inkMuted}>{name}</text>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          {[[145, 34], [179, 70], [249, 126]].map(([x, w]) => <rect key={x} x={x} y={row(i)} width={w} height={15} fill={i === 3 ? tint(colors.orange, 24) : cardBg} stroke="var(--border-strong)" strokeWidth={1} />)}
          <text x={139} y={row(i) + 11} textAnchor="end" fontSize="9.5" fontFamily={mono} fill={i === 3 ? colors.orange : inkMuted}>{i}</text>
        </g>
      ))}
      {wire(`M248,44 V60 H112 V${row(3) + 7.5} H126`, FIELD_COLOR.인덱스)}
      {/* 태그 비교 */}
      {wire("M62,44 V231 H199", FIELD_COLOR.태그)}
      {wire("M214,204 V215", inkSecondary)}
      <circle cx={214} cy={231} r={13} fill={card2Bg} stroke={ink} strokeWidth={1.4} />
      <text x={214} y={236} textAnchor="middle" fontSize="15" fontWeight="700" fill={ink}>=</text>
      {wire("M214,244 V262", inkSecondary)}
      {wire("M162,204 V262", inkSecondary)}
      <Box x={146} y={264} w={86} h={24} label="AND" fontSize={11.5} rx={5} />
      {wire("M146,276 H108", inkSecondary)}
      <text x={102} y={280} textAnchor="end" fontSize="12" fontWeight="700" fill={ink}>적중</text>
      {/* 데이터 고르기 */}
      {wire("M312,204 V217", inkSecondary)}
      <Box x={262} y={219} w={100} h={24} label="멀티플렉서" fontSize={11} rx={5} />
      {wire("M344,44 V60 H396 V231 H364", FIELD_COLOR.오프셋)}
      {wire("M312,243 V262", inkSecondary)}
      <text x={312} y={280} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>읽은 값</text>
    </DiagramFrame>
  );
}

const DIRECT: CacheShape = { sets: 8, ways: 1, block: 16 };
const pair = (gap: number) => Array.from({ length: 12 }, (_, i) => 0x1000 + 4 * (i >> 1) + (i & 1) * gap);
const DIRECT_ACCESSES = {
  "배열 하나": Array.from({ length: 12 }, (_, i) => 0x1000 + 4 * i),
  "128바이트 떨어진 두 배열": pair(0x80),
  "144바이트 떨어진 두 배열": pair(0x90),
};
type DirectName = keyof typeof DIRECT_ACCESSES;

/** 접근한 주소마다의 결과를 나열한 표 */
function History({ items, done, children }: { items: string[]; done: number; children: (index: number) => { hit: boolean } }) {
  return (
    <ol className="flex flex-wrap gap-1.5 font-mono text-xs" aria-label="접근마다의 결과">
      {items.map((text, i) => {
        const hit = i < done ? children(i).hit : null;
        return (
          <li key={i} aria-current={i === done - 1 ? "step" : undefined} className="rounded border px-1.5 py-0.5" style={{ borderColor: i === done - 1 ? ink : "var(--border-hairline)", background: hit === null ? undefined : tint(hit ? HIT : MISS, 18), color: hit === null ? inkMuted : ink }}>
            {text} {hit === null ? "" : hit ? "적중" : "실패"}
          </li>
        );
      })}
    </ol>
  );
}

export function DirectMappedExperiment() {
  const [name, setName] = useState<DirectName>("배열 하나");
  const [done, setDone] = useState(0);
  const accesses = DIRECT_ACCESSES[name];
  const steps = simulateCache(DIRECT, accesses);
  const last = done ? steps[done - 1] : null;
  const before = done > 1 ? steps[done - 2].lines : null;
  const lines = last?.lines ?? Array.from({ length: 8 }, () => [null]);
  const next = last ?? steps[0];
  const old = last && before ? before[last.set][0] : null;
  const message = !last
    ? "다음 단계를 누르면 첫 주소에 접근한다."
    : last.hit
      ? `인덱스 ${last.set}의 유효 비트가 1이고 태그가 ${josa(String(last.tag), "(으)로")} 같다. 적중이다.`
      : old
        ? `인덱스 ${last.set}에 저장된 태그 ${josa(String(old.tag), "이/가")} 찾는 태그 ${josa(String(last.tag), "와/과")} 다르다. 실패이므로 블록을 바꾼다.`
        : `인덱스 ${last.set}의 유효 비트가 0이다. 실패이므로 블록을 가져와 저장한다.`;
  const fields: [keyof typeof FIELD_COLOR, string, number][] = [["태그", binary(next.tag, 9), next.tag], ["인덱스", binary(next.set, 3), next.set], ["오프셋", binary(next.offset, 4), next.offset]];
  return (
    <Panel
      title="직접 사상 캐시의 접근 기록"
      controls={
        <>
          <PresetButtons label="접근하는 데이터" options={Object.keys(DIRECT_ACCESSES) as DirectName[]} value={name} onChange={(v) => { setName(v); setDone(0); }} />
          <RunButtons done={done} total={accesses.length} onChange={setDone} />
        </>
      }
      note="블록은 16바이트이고 블록 8개를 저장한다. 주소의 상위 16비트는 모두 0이므로 아래 16비트만 나타냈다. 두 배열은 첫째 배열과 둘째 배열의 원소를 번갈아 읽는다."
    >
      <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
        <div><p className="text-xs text-ink-muted">{last ? "접근한 주소" : "처음에 접근할 주소"}</p><p className="font-mono text-base font-bold text-ink">{hex(next.address, 4)}</p></div>
        {fields.map(([label, bits, value]) => (
          <div key={label}>
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="rounded px-1.5 font-mono text-base font-bold text-ink" style={{ background: tint(FIELD_COLOR[label], 20) }}>{bits}<span className="ml-1.5 text-xs font-medium text-ink-secondary">= {value}</span></p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className={rowClass}>{["인덱스", "유효", "태그", "저장된 주소"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {lines.map(([line], i) => (
              <tr key={i} className={rowClass} style={i === last?.set ? { background: tint(last.hit ? HIT : MISS, 16) } : undefined}>
                <td className="px-1 py-1 font-mono sm:px-2">{i}</td>
                <td className="px-1 py-1 font-mono sm:px-2">{line ? 1 : 0}</td>
                <td className="px-1 py-1 font-mono sm:px-2">{line ? line.tag : "-"}</td>
                <td className="whitespace-nowrap px-1 py-1 font-mono sm:px-2">{line ? `${hex(line.block * 16, 4)}~${hex(line.block * 16 + 15, 4)}` : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="min-h-10 text-sm text-ink-secondary" aria-live="polite">{message}</p>
      <History items={accesses.map((a) => hex(a, 4))} done={done}>{(i) => steps[i]}</History>
      <Measurements values={summary(steps.slice(0, done))} />
    </Panel>
  );
}

// ─── 3. 집합 연관 캐시 ────────────────────────────────────────────────────────────

export function CacheOrganizations() {
  const rows: { name: string; ways: number; rule: string }[] = [
    { name: "직접 사상", ways: 1, rule: "12를 8로 나눈 나머지 4번" },
    { name: "2웨이 집합 연관", ways: 2, rule: "12를 4로 나눈 나머지 0번 집합" },
    { name: "완전 연관", ways: 8, rule: "집합이 하나이므로 어느 위치나" },
  ];
  const cell = 27;
  return (
    <DiagramFrame title="블록 12를 저장할 수 있는 위치" viewBox="0 0 400 214" minWidth={320} maxWidth={560} caption="세 캐시는 모두 블록 8개를 저장한다. 주황색이 블록 12를 저장할 수 있는 위치다. 굵은 테두리는 집합을 나타낸다.">
      {rows.map(({ name, ways, rule }, r) => {
        const y = 24 + r * 70;
        const sets = 8 / ways;
        const gap = 6;
        return (
          <g key={name}>
            <text x={8} y={y + 12} fontSize="11.5" fontWeight="700" fill={ink}>{name}</text>
            <text x={118} y={y - 7} fontSize="10" fill={inkSecondary}>{rule}</text>
            {Array.from({ length: sets }, (_, set) => {
              const x = 118 + set * (ways * cell + gap);
              const chosen = 12 % sets === set;
              return (
                <g key={set}>
                  {Array.from({ length: ways }, (_, way) => <rect key={way} x={x + way * cell} y={y} width={cell} height={24} fill={chosen ? tint(colors.orange, 45) : cardBg} stroke="var(--border-strong)" strokeWidth={0.8} />)}
                  <rect x={x} y={y} width={ways * cell} height={24} rx={2} fill="none" stroke={chosen ? colors.orange : ink} strokeWidth={1.7} />
                  <text x={x + (ways * cell) / 2} y={y + 36} textAnchor="middle" fontSize="9.5" fontFamily={mono} fill={chosen ? colors.orange : inkMuted}>{set}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </DiagramFrame>
  );
}

const SET_ACCESSES = {
  "두 배열을 번갈아": [0, 8, 1, 9, 2, 10, 3, 11, 0, 8, 1, 9, 2, 10, 3, 11],
  "블록 9개를 반복": Array.from({ length: 27 }, (_, i) => i % 9),
  "블록 0을 자주": [0, 8, 0, 16, 0, 24, 0, 8, 0, 16, 0, 24],
};
type SetName = keyof typeof SET_ACCESSES;
const shapeOf = (ways: number): CacheShape => ({ sets: 8 / ways, ways, block: 1 });

export function SetAssociativeExperiment() {
  const [name, setName] = useState<SetName>("두 배열을 번갈아");
  const [ways, setWays] = useState(1);
  const [policy, setPolicy] = useState<Policy>("LRU");
  const [done, setDone] = useState(0);
  const blocks = SET_ACCESSES[name];
  const shape = shapeOf(ways);
  const steps = simulateCache(shape, blocks, policy);
  const kinds = missKinds(shape, blocks, policy);
  const last = done ? steps[done - 1] : null;
  const lines = last?.lines ?? Array.from({ length: shape.sets }, () => Array.from({ length: ways }, () => null));
  const count = (kind: string) => kinds.slice(0, done).filter((k) => k === kind).length;
  const misses = steps.slice(0, done).filter((s) => !s.hit).length;
  const finished = done >= blocks.length;
  const message = !last
    ? "다음 단계를 누르면 첫 블록에 접근한다."
    : last.hit
      ? `블록 ${josa(String(last.block), "은/는")} 집합 ${last.set}에 있다. 적중이다.`
      : `블록 ${josa(String(last.block), "은/는")} 집합 ${last.set}에 없다. ${last.evicted === null ? "비어 있는 위치에 저장한다." : `블록 ${josa(String(last.evicted), "을/를")} 버리고 저장한다.`} ${kinds[done - 1]} 실패다.`;
  return (
    <Panel
      title="웨이의 수와 교체 정책에 따른 실패"
      controls={
        <>
          <PresetButtons label="접근 순서" options={Object.keys(SET_ACCESSES) as SetName[]} value={name} onChange={(v) => { setName(v); setDone(0); }} />
          <PresetButtons label="웨이의 수" options={[1, 2, 4, 8]} value={ways} onChange={(v) => { setWays(v); setDone(0); }} />
          <PresetButtons label="교체 정책" options={["LRU", "FIFO"] as const} value={policy} onChange={(v) => { setPolicy(v); setDone(0); }} />
          <RunButtons done={done} total={blocks.length} onChange={setDone} />
        </>
      }
      note="캐시는 항상 블록 8개를 저장한다. 표의 숫자는 저장된 블록의 번호이고, 아래의 목록은 접근한 블록의 번호와 결과다."
    >
      <div className="overflow-x-auto">
        <table className="mx-auto text-center font-mono text-xs">
          <thead><tr><th scope="col" className={thClass}>집합</th>{Array.from({ length: ways }, (_, k) => <th key={k} scope="col" className={thClass}>웨이 {k}</th>)}</tr></thead>
          <tbody>
            {lines.map((row, set) => (
              <tr key={set}>
                <th scope="row" className="px-2 py-1 font-medium text-ink-muted">{set}</th>
                {row.map((line, way) => {
                  const now = last?.set === set && last.way === way;
                  return <td key={way} className="min-w-11 border border-[var(--border-hairline)] px-2 py-1 font-bold" style={now ? { background: last.hit ? HIT : MISS, color: "#fff" } : last?.set === set ? HIGHLIGHT : { color: line ? ink : inkMuted }}>{line ? line.block : "-"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="min-h-10 text-sm text-ink-secondary" aria-live="polite">{message}</p>
      <History items={blocks.map(String)} done={done}>{(i) => steps[i]}</History>
      <Measurements values={[["실패", `${misses} / ${done}번`], ["강제 실패", String(count("강제"))], ["용량 실패", String(count("용량"))], ["충돌 실패", String(count("충돌"))]]} />
      {finished && (
        <Bars
          max={blocks.length}
          rows={[1, 2, 4, 8].map((w) => {
            const n = simulateCache(shapeOf(w), blocks, policy).filter((s) => !s.hit).length;
            return { label: w === 1 ? "1웨이(직접 사상)" : w === 8 ? "8웨이(완전 연관)" : `${w}웨이`, text: `${n}번 실패`, parts: [{ value: n, color: w === ways ? MISS : tint(MISS, 45) }] };
          })}
        />
      )}
    </Panel>
  );
}

// ─── 4. 평균 메모리 접근 시간 ─────────────────────────────────────────────────────

export function AccessTimeExperiment() {
  const [first, setFirst] = useState(5);
  const [second, setSecond] = useState(20);
  const [memory, setMemory] = useState(100);
  const m1 = first / 100;
  const m2 = second / 100;
  const single = averageAccessTime([{ time: 1, miss: m1 }], memory);
  const double = averageAccessTime([{ time: 1, miss: m1 }, { time: 10, miss: m2 }], memory);
  const cpi = (time: number) => (1 + 0.3 * (time - 1)).toFixed(2);
  const parts = (l2: number, main: number) => [
    { value: 1, color: colors.blue, name: "1차 캐시" },
    { value: l2, color: colors.aqua, name: "2차 캐시" },
    { value: main, color: colors.orange, name: "주기억장치" },
  ];
  return (
    <Panel
      title="실패율과 평균 메모리 접근 시간"
      controls={
        <>
          <Slider label="1차 캐시의 실패율" value={first} min={0} max={20} step={1} onChange={setFirst} format={(v) => `${v}%`} />
          <Slider label="2차 캐시의 실패율" value={second} min={0} max={100} step={5} onChange={setSecond} format={(v) => `${v}%`} />
          <Slider label="주기억장치의 접근 시간" value={memory} min={50} max={400} step={10} onChange={setMemory} format={(v) => `${v}클록`} />
        </>
      }
      note="1차 캐시의 적중 시간은 1클록, 2차 캐시는 10클록이다. 2차 캐시의 실패율은 1차 캐시에서 실패한 접근 가운데 2차 캐시에서도 실패한 비율이다. CPI는 명령어의 30%가 메모리에 접근하고 다른 정지가 없을 때의 값이다."
    >
      <Bars
        max={Math.max(single, double)}
        rows={[
          { label: "1차 캐시만 사용", text: `${single.toFixed(2)}클록`, parts: parts(0, m1 * memory) },
          { label: "1차와 2차 캐시 사용", text: `${double.toFixed(2)}클록`, parts: parts(m1 * 10, m1 * m2 * memory) },
        ]}
      />
      <Measurements values={[["1차 캐시만 있을 때의 CPI", cpi(single)], ["2차 캐시도 있을 때의 CPI", cpi(double)], ["주기억장치까지 가는 접근", `1,000번 가운데 ${(m1 * m2 * 1000).toFixed(1).replace(/\.0$/, "")}번`]]} />
    </Panel>
  );
}

// ─── 5. 가상 메모리와 캐시 ────────────────────────────────────────────────────────

export function TlbCachePath() {
  const wire = (d: string, color: string) => <path d={d} fill="none" stroke={color} strokeWidth={1.8} markerEnd="url(#arrowhead)" />;
  const part = (x: number, w: number, y: number, h: number, label: string, color: string, size = 10.5) => (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={tint(color, 20)} stroke={color} strokeWidth={1.3} />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={size} fontWeight="700" fill={ink}>{label}</text>
    </g>
  );
  return (
    <DiagramFrame title="TLB와 캐시를 동시에 읽는 구조" viewBox="0 0 420 268" minWidth={330} maxWidth={580} caption="페이지 오프셋은 변환해도 바뀌지 않는다. 인덱스가 이 부분에 들어 있으면, TLB가 프레임 번호를 찾는 동안 캐시에서도 집합 하나를 읽을 수 있다.">
      <ArrowDefs color={inkSecondary} />
      <text x={20} y={12} fontSize="10.5" fill={inkMuted}>가상 주소</text>
      {part(20, 176, 18, 26, "가상 페이지 번호", colors.violet)}
      {part(196, 204, 18, 26, "페이지 오프셋(12비트)", colors.aqua)}
      {part(196, 118, 48, 20, "인덱스", colors.orange, 10)}
      {part(314, 86, 48, 20, "블록 오프셋", colors.blue, 10)}
      <Box x={58} y={92} w={100} h={44} label="TLB" sub="주소 변환" fontSize={12.5} rx={6} />
      <Box x={222} y={92} w={166} h={44} label="캐시" sub="집합 하나의 태그와 데이터" fontSize={12.5} rx={6} />
      {wire("M108,44 V90", colors.violet)}
      {wire("M255,68 V90", colors.orange)}
      {wire("M108,136 V190 H180", inkSecondary)}
      <text x={104} y={158} textAnchor="end" fontSize="10" fill={inkSecondary}>프레임 번호</text>
      {wire("M255,136 V190 H212", inkSecondary)}
      <text x={250} y={158} textAnchor="end" fontSize="10" fill={inkSecondary}>태그</text>
      <circle cx={196} cy={190} r={14} fill={card2Bg} stroke={ink} strokeWidth={1.4} />
      <text x={196} y={195.5} textAnchor="middle" fontSize="16" fontWeight="700" fill={ink}>=</text>
      {wire("M196,204 V230", inkSecondary)}
      <text x={196} y={246} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>적중</text>
      <path d="M357,68 V78 H404 V190 H372" fill="none" stroke={colors.blue} strokeWidth={1.8} markerEnd="url(#arrowhead)" />
      {wire("M322,136 V176", inkSecondary)}
      <Box x={274} y={178} w={96} h={24} label="멀티플렉서" fontSize={11} rx={5} />
      {wire("M322,202 V230", inkSecondary)}
      <text x={322} y={246} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>읽은 값</text>
    </DiagramFrame>
  );
}

const KIB = 1024;

export function TlbBitsExperiment() {
  const [size, setSize] = useState(32);
  const [ways, setWays] = useState(2);
  const [page, setPage] = useState(4);
  const offset = 6;
  const sets = (size * KIB) / (64 * ways);
  const index = Math.log2(sets);
  const pageBits = Math.log2(page * KIB);
  const extra = Math.max(0, offset + index - pageBits);
  const cell = 14;
  const top = 19; // 그림에 나타내는 가장 높은 비트
  const x = (bit: number) => 6 + (top - bit) * cell; // bit의 왼쪽 끝
  // 경계 양쪽의 비트 번호는 서로 붙어 보이지 않게 조금 벌린다.
  const bits = (borders: number[], y: number) =>
    [[top, 0], ...borders.flatMap((bit) => [[bit, -2.5], [bit - 1, 2.5]]), [0, 0]].map(([bit, shift]) => (
      <text key={bit} x={x(bit) + cell / 2 + shift} y={y} textAnchor="middle" fontSize="9" fontFamily={mono} fill={inkMuted}>{bit}</text>
    ));
  const bar = (high: number, low: number, y: number, label: string, color: string, key: string): ReactNode => {
    if (high < low) return null;
    const w = (high - low + 1) * cell;
    return (
      <g key={key}>
        <rect x={x(high)} y={y} width={w} height={26} fill={tint(color, 24)} stroke={color} strokeWidth={1.3} />
        <text x={x(high) + w / 2} y={y + 17} textAnchor="middle" fontSize="10" fontWeight="700" fill={ink}>{w > label.length * 9 ? label : ""}</text>
      </g>
    );
  };
  return (
    <Panel
      title="인덱스와 페이지 오프셋의 위치"
      controls={
        <>
          <PresetButtons label="캐시의 용량" options={[16, 32, 64, 128]} value={size} onChange={setSize} formatLabel={(v) => `${v} KiB`} />
          <PresetButtons label="웨이의 수" options={[1, 2, 4, 8, 16]} value={ways} onChange={setWays} />
          <PresetButtons label="페이지의 크기" options={[4, 16]} value={page} onChange={setPage} formatLabel={(v) => `${v} KiB`} />
        </>
      }
      note="주소의 아래 20비트만 나타냈다. 블록의 크기는 64바이트다. 빨간색은 페이지 오프셋에 들어가지 않아 주소를 변환한 뒤에야 알 수 있는 인덱스 비트다."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 292 104" role="img" aria-label={`32비트 주소에서 페이지 오프셋은 ${pageBits}비트, 인덱스는 ${index}비트, 블록 오프셋은 ${offset}비트다.`} className="mx-auto block w-full" style={{ minWidth: 250, maxWidth: 520 }}>
          {bits([pageBits], 11)}
          {bar(top, pageBits, 16, "페이지 번호", colors.violet, "vpn")}
          {bar(pageBits - 1, 0, 16, "페이지 오프셋", colors.aqua, "page")}
          <line x1={x(pageBits - 1)} x2={x(pageBits - 1)} y1={14} y2={94} stroke={ink} strokeWidth={1.3} strokeDasharray="4 3" />
          {bar(top, offset + index, 58, "태그", inkMuted, "tag")}
          {bar(offset + index - 1, Math.max(offset, pageBits), 58, "변환 필요", colors.red, "extra")}
          {bar(Math.min(offset + index, pageBits) - 1, offset, 58, "인덱스", colors.orange, "index")}
          {bar(offset - 1, 0, 58, "블록 오프셋", colors.blue, "offset")}
          {bits([offset + index, offset], 96)}
        </svg>
      </div>
      <p className="text-sm font-semibold" style={{ color: extra ? colors.red : colors.green }} aria-live="polite">
        {extra ? `인덱스 ${extra}비트를 알려면 주소를 먼저 변환해야 한다.` : "주소를 변환하는 동안 캐시의 집합을 고를 수 있다."}
      </p>
      <Measurements values={[["집합의 수", sets.toLocaleString("ko-KR")], ["인덱스", `${index}비트`], ["웨이 하나의 용량", `${size / ways} KiB`], ["페이지의 크기", `${page} KiB`]]} />
    </Panel>
  );
}
