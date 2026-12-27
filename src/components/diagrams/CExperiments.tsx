"use client";

import { useState, type ReactNode } from "react";
import DiagramFrame, { NARROW, card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { CodeLines, ControlRow, ExperimentPanel, Measurements, PresetButtons, rowClass, Slider, StepButtons, thClass, TOUCH } from "./controls";
import {
  ARITHMETIC_BASE,
  BUILD_CASES,
  BUILD_STAGES,
  CACHE_LINE_INTS,
  CALL_CODE,
  ELEMENT_BYTES,
  GROWTHS,
  HASHES,
  HASH_WORDS,
  INT_KINDS,
  LIST_TASKS,
  POINTER_ADDRESS,
  POINTER_START,
  POINTER_STATEMENTS,
  SEARCH_VALUES,
  SORT_ALGOS,
  SORT_INPUTS,
  cacheHits,
  callSteps,
  convertInt,
  copyToBuffer,
  growthCost,
  hashBuckets,
  listSteps,
  pointerAt,
  runPointerStatement,
  searchSteps,
  sortComparisons,
  sortValues,
  structLayout,
  type CopyMethod,
  type ElementKind,
  type Growth,
  type HashKind,
  type IntKind,
  type ListTask,
  type Member,
  type PointerStatement,
  type SortInput,
  type Traversal,
} from "./cSimulations";

const fmt = (value: number, digits = 0) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: digits }).format(value);
const hex = (value: number) => `0x${value.toString(16).toUpperCase()}`;

const actionClass = "rounded-md border border-[var(--border-hairline)] bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[var(--border-strong)] disabled:opacity-45";
const codeBoxClass = "overflow-x-auto whitespace-pre rounded-lg bg-[var(--surface-card-2)] px-3 py-2 font-mono text-xs leading-6 text-ink";

/** 표 안에서 크기를 견주는 가로 막대 */
function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <span className="block h-2.5 min-w-16 rounded-sm bg-[var(--surface-card-2)]">
      <span className="block h-full rounded-sm" style={{ width: `${max === 0 ? 0 : Math.max(value > 0 ? 1 : 0, (value / max) * 100)}%`, background: color }} />
    </span>
  );
}

// ─── 1. 빌드 단계와 오류 ─────────────────────────────────────────────

const BUILD_NAMES = Object.keys(BUILD_CASES);

export function BuildStagesExperiment() {
  const [name, setName] = useState(BUILD_NAMES[0]);
  const now = BUILD_CASES[name];
  const last = BUILD_STAGES.length - 1;

  return (
    <ExperimentPanel title="오류가 발견되는 단계" controls={<PresetButtons label="코드에 넣은 오류" options={BUILD_NAMES} value={name} onChange={setName} />}>
      <CodeLines lines={now.lines} active={now.line ?? null} label="컴파일할 코드" />
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {BUILD_STAGES.map((stage, i) => {
          const state = now.stage === undefined || i < now.stage ? "ok" : i === now.stage ? "stop" : "skip";
          const color = { ok: colors.green, stop: colors.red, skip: inkMuted }[state];
          const text = { ok: i === last ? "맞음" : "통과", stop: i === last ? "틀림" : "멈춤", skip: "하지 않음" }[state];
          return (
            <li key={stage} className="rounded-lg border border-[var(--border-hairline)] p-2.5" style={{ borderTop: `3px solid ${color}` }}>
              <p className="text-xs text-ink-secondary">{i + 1}. {stage}</p>
              <p className="mt-0.5 text-sm font-semibold" style={{ color }}>{text}</p>
            </li>
          );
        })}
      </ol>
      <div aria-live="polite" className="space-y-2">
        <p className={codeBoxClass}>{now.message}</p>
        <p className="text-sm text-ink-secondary">{now.reason}</p>
      </div>
    </ExperimentPanel>
  );
}

// ─── 2. 정수의 형 변환 ───────────────────────────────────────────────

const CONVERT_VALUES = [65, 200, 300, -1, 70000] as const;
const CONVERT_KINDS = Object.keys(INT_KINDS) as IntKind[];

export function IntConversionExperiment() {
  const [value, setValue] = useState<(typeof CONVERT_VALUES)[number]>(300);
  const [kind, setKind] = useState<IntKind>("unsigned char");
  const { bits, signed } = INT_KINDS[kind];
  const { pattern, kept, result } = convertInt(value, kind);
  const unsigned = parseInt(kept, 2);
  const range = 2 ** bits;

  return (
    <ExperimentPanel
      title="int 값을 다른 정수형으로 변환하기"
      controls={
        <>
          <PresetButtons label="변환할 int 값" options={CONVERT_VALUES} value={value} onChange={setValue} />
          <PresetButtons label="변환한 뒤의 자료형" options={CONVERT_KINDS} value={kind} onChange={setKind} />
        </>
      }
    >
      <p className={codeBoxClass}>{`${kind} x = ${value};`}</p>
      <div>
        <p className="mb-1.5 text-xs text-ink-secondary">int의 32비트 중 색으로 표시한 비트만 {kind}에 저장된다.</p>
        <div className="flex flex-wrap gap-x-3 gap-y-2" aria-label={`int의 비트 ${pattern}, 저장되는 비트 ${kept}`}>
          {[0, 8, 16, 24].map((start) => (
            <span key={start} aria-hidden="true" className="flex">
              {[...pattern.slice(start, start + 8)].map((bit, i) => {
                const at = start + i;
                const inside = at >= 32 - bits;
                const sign = signed && at === 32 - bits;
                return (
                  <span
                    key={at}
                    className="flex h-7 w-[17px] items-center justify-center border border-[var(--border-hairline)] font-mono text-xs font-semibold"
                    style={inside ? { background: sign ? colors.orange : colors.blue, color: "#ffffff" } : { color: inkMuted }}
                  >
                    {bit}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      </div>
      <Measurements
        values={[
          ["변환할 int 값", String(value)],
          ["저장되는 비트", `${bits}개`],
          ["x의 값", String(result)],
        ]}
      />
      <p aria-live="polite" className="text-sm text-ink-secondary">
        {result === value
          ? "이 자료형으로 나타낼 수 있는 값이므로 그대로 저장된다."
          : result === unsigned
            ? `나타낼 수 있는 범위(0~${range - 1})를 벗어나므로 하위 ${bits}비트(색으로 표시한 비트)만 저장된다. ${range}의 배수를 더하거나 빼서 이 범위에 들게 한 값이 ${result}이다.`
            : `하위 ${bits}비트(색으로 표시한 비트)를 부호 없는 정수로 읽으면 ${unsigned}이지만, 부호 비트(주황색)가 1이면 여기에서 ${range}을 뺀 값이 된다. ${unsigned} − ${range} = ${result}`}
      </p>
    </ExperimentPanel>
  );
}

// ─── 3. 콜 스택 ───────────────────────────────────────────────────────

const CALL_STEPS = callSteps();

export function CallStackExperiment() {
  const [at, setAt] = useState(0);
  const now = CALL_STEPS[at];

  return (
    <ExperimentPanel title="함수 호출마다 생기고 사라지는 지역 변수" controls={<StepButtons onNext={() => setAt(at + 1)} onReset={() => setAt(0)} done={at === CALL_STEPS.length - 1} />}>
      <p aria-live="polite" className="min-h-10 text-sm text-ink-secondary">
        <span className="font-mono text-xs text-ink-muted">{at + 1}/{CALL_STEPS.length}</span> {now.note}
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <CodeLines lines={CALL_CODE} active={now.line} label="실행하는 코드" />
        <div>
          <p className="text-xs font-semibold text-ink">스택 (위쪽이 지금 실행 중인 함수)</p>
          <ol className="mt-2 flex min-h-52 flex-col justify-end gap-2">
            {[...now.frames].reverse().map((frame, i) => (
              <li key={`${frame.name}-${now.frames.length - i}`} className="rounded-lg border p-2.5" style={{ borderColor: i === 0 ? colors.orange : gridline, background: i === 0 ? card2Bg : cardBg }}>
                <p className="font-mono text-xs font-semibold text-ink">{frame.name}</p>
                <p className="mt-1.5 flex flex-wrap gap-1.5">
                  {frame.vars.map((v) => (
                    <span key={v.name} className="rounded border border-[var(--border-hairline)] bg-card px-2 py-0.5 font-mono text-xs text-ink">
                      {v.name} = {v.value ?? "?"}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-ink-secondary">
            출력: <span className="font-mono text-ink">{now.output || "없음"}</span>
          </p>
        </div>
      </div>
    </ExperimentPanel>
  );
}

// ─── 4. 문자열과 버퍼 ─────────────────────────────────────────────────

const BUFFER_TEXTS = ["C", "hello", "apple pie", "안녕"] as const;
const COPY_METHODS: CopyMethod[] = ["strcpy", "snprintf"];

export function StringBufferExperiment() {
  const [text, setText] = useState<(typeof BUFFER_TEXTS)[number]>("hello");
  const [size, setSize] = useState(6);
  const [method, setMethod] = useState<CopyMethod>("strcpy");
  const copy = copyToBuffer(text, size, method);

  return (
    <ExperimentPanel
      title="문자열을 복사한 뒤의 배열 원소"
      controls={
        <>
          <PresetButtons label="복사할 문자열" options={BUFFER_TEXTS} value={text} onChange={setText} formatLabel={(v) => `"${v}"`} />
          <Slider label="배열의 크기" min={2} max={12} step={1} value={size} onChange={setSize} format={(v) => `${v}바이트`} />
          <PresetButtons label="복사하는 함수" options={COPY_METHODS} value={method} onChange={setMethod} />
        </>
      }
    >
      <p className={codeBoxClass}>{`char name[${size}];\n${method === "strcpy" ? `strcpy(name, "${text}");` : `snprintf(name, sizeof name, "%s", "${text}");`}`}</p>
      <ol className="flex flex-wrap gap-1.5" aria-label="배열의 원소와 그 뒤의 메모리">
        {copy.cells.map((cell, i) => (
          <li key={i} className="w-11 text-center">
            <p className="font-mono text-[10.5px] max-md:text-2xs text-ink-muted">{i}</p>
            <p
              className="flex h-10 items-center justify-center rounded border-[1.5px] font-mono text-sm font-semibold"
              style={{
                borderColor: cell.inside ? (cell.written ? colors.blue : gridline) : colors.red,
                borderStyle: cell.inside ? "solid" : "dashed",
                color: cell.inside ? (cell.written ? ink : inkMuted) : colors.red,
                background: cell.byte === 0 ? card2Bg : cardBg,
              }}
            >
              {cell.shown === " " ? "␣" : cell.shown}
            </p>
            <p className="mt-0.5 font-mono text-[10.5px] max-md:text-2xs text-ink-muted">{cell.byte ?? "-"}</p>
          </li>
        ))}
      </ol>
      <Measurements
        values={[
          ["필요한 크기 (끝의 \\0 포함)", `${copy.needed}바이트`],
          ["배열의 크기", `${size}바이트`],
          ["배열 밖에 쓴 데이터", `${copy.overflow}바이트`],
        ]}
      />
      <p aria-live="polite" className="text-sm" style={{ color: copy.overflow > 0 ? colors.red : "var(--text-secondary)" }}>
        {copy.overflow > 0
          ? "strcpy는 배열의 크기를 전달받지 않으므로 배열의 끝을 넘어서도 계속 쓴다. 점선으로 표시한 위치에 다른 변수가 있으면 그 값이 바뀔 수 있다."
          : copy.truncated
            ? "snprintf는 배열의 크기만큼만 쓰고 문자열의 뒷부분은 저장하지 않는다. 배열의 마지막 원소에는 \\0을 저장한다."
            : `문자열이 모두 저장되었다. strlen(name)은 \\0 앞까지의 바이트 수인 ${copy.length}이다. ?로 표시한 원소에는 아무 값도 쓰지 않았다.`}
      </p>
    </ExperimentPanel>
  );
}

// ─── 5. 주소와 포인터 ─────────────────────────────────────────────────

const POINTER_CELLS = [
  { name: "a", x: 20 },
  { name: "b", x: 128 },
  { name: "p", x: 236 },
] as const;

export function PointerBoxesExperiment() {
  const [log, setLog] = useState<PointerStatement[]>([]);
  const state = log.reduce(runPointerStatement, POINTER_START);
  const target = POINTER_CELLS.find((c) => c.name === state.p);

  return (
    <DiagramFrame
      title="변수의 주소와 포인터"
      viewBox="0 0 328 172"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-ink">실행할 문장</p>
            <div className="flex flex-wrap gap-1.5">
              {POINTER_STATEMENTS.map((s) => (
                <button key={s} type="button" disabled={state.crashed} onClick={() => setLog([...log, s])} className={`${actionClass} font-mono`}>{s}</button>
              ))}
              <button type="button" onClick={() => setLog([])} className={`rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted underline-offset-2 hover:underline ${TOUCH}`}>처음부터</button>
            </div>
          </div>
          <CodeLines lines={["int a = 5, b = 9;", "int *p = NULL;", ...log]} active={log.length + 1} label="지금까지 실행한 코드" />
          <Measurements
            values={[
              ["p의 값", state.p ? hex(POINTER_ADDRESS[state.p]) : "NULL"],
              ["*p의 값", state.p ? String(state[state.p]) : "읽을 수 없음"],
              ["a, b의 값", `${state.a}, ${state.b}`],
            ]}
          />
          <p aria-live="polite" className="text-xs" style={{ color: state.crashed ? colors.red : "var(--text-secondary)" }}>
            {state.crashed ? "p가 NULL이므로 *p로 읽거나 쓸 변수가 없다. 대부분의 환경에서 프로그램 실행이 이 줄에서 중단된다. ‘처음부터’를 누르면 다시 시작한다." : state.p ? `p에는 ${state.p}의 주소가 저장되어 있다. *p로 ${state.p}의 값을 읽고 쓸 수 있다.` : "p는 아직 어떤 변수도 가리키지 않는다."}
          </p>
        </div>
      }
      caption="변수 위에 표시한 수는 그 변수의 주소다. 실제 주소는 실행할 때마다 달라질 수 있으므로 여기서는 간단한 값으로 표시했다."
    >
      <defs>
        <marker id="c-ptr-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
      </defs>
      {POINTER_CELLS.map(({ name, x }) => {
        const pointed = state.p === name;
        const value = name === "p" ? (state.p ? hex(POINTER_ADDRESS[state.p]) : "NULL") : state[name];
        return (
          <g key={name}>
            <text x={x + 42} y="24" textAnchor="middle" fontSize="11.5" fontFamily={mono} fill={inkMuted}>{hex(POINTER_ADDRESS[name])}</text>
            <rect x={x} y="32" width="84" height="56" rx="8" fill={card2Bg} stroke={name === "p" ? colors.orange : colors.blue} strokeWidth={pointed ? 3 : 1.5} />
            <text x={x + 42} y="66" textAnchor="middle" fontSize="16" fontWeight="700" fontFamily={mono} fill={name === "p" && state.crashed ? colors.red : ink}>{value}</text>
            <text x={x - 6} y="65" textAnchor="end" fontSize="14" fontWeight="700" fontFamily={mono} fill={ink}>{name}</text>
          </g>
        );
      })}
      {target && <path d={`M278,90 C278,156 ${target.x + 42},156 ${target.x + 42},94`} fill="none" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#c-ptr-arr)" />}
      <text x="164" y="164" textAnchor="middle" fontSize="12" fill={inkSecondary}>{target ? `p가 ${target.name}를 가리킨다` : "p가 가리키는 변수가 없다"}</text>
    </DiagramFrame>
  );
}

// ─── 6. 포인터 연산 ───────────────────────────────────────────────────

const ELEMENT_KINDS = Object.keys(ELEMENT_BYTES) as ElementKind[];

export function PointerArithmeticExperiment() {
  const [kind, setKind] = useState<ElementKind>("int");
  const [index, setIndex] = useState(2);
  const bytes = ELEMENT_BYTES[kind];
  const now = pointerAt(kind, index);
  const slotW = 40;
  const x = (i: number) => 6 + (i + 1) * slotW;

  return (
    <DiagramFrame
      title="p + i가 가리키는 원소"
      viewBox="0 0 332 146"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="원소의 자료형" options={ELEMENT_KINDS} value={kind} onChange={setKind} />
            <Slider label="i" min={-1} max={6} step={1} value={index} onChange={setIndex} />
          </ControlRow>
          <Measurements
            values={[
              ["주소 p + i", `${ARITHMETIC_BASE} ${index < 0 ? "−" : "+"} ${Math.abs(index)} × ${bytes} = ${now.address}`],
              ["*(p + i), p[i]", now.value === null ? "읽을 수 없음" : String(now.value)],
            ]}
          />
          <p aria-live="polite" className="text-xs" style={{ color: now.value === null && !now.end ? colors.red : "var(--text-secondary)" }}>
            {now.value !== null
              ? `p + i는 p보다 i × ${bytes}바이트 뒤의 주소다. 포인터에 1을 더하면 주소는 원소 하나의 크기만큼 커진다.`
              : now.end
                ? "마지막 원소의 바로 다음 주소다. 반복을 끝낼 조건으로 비교할 수 있지만 이 주소의 값을 읽거나 쓸 수는 없다."
                : "배열의 범위를 벗어난 주소다. 읽거나 쓰지 않더라도 이런 주소를 계산하는 것 자체가 정의되지 않은 동작이다."}
          </p>
        </div>
      }
      caption={`${kind} 배열의 첫 원소가 1000번지에 있고 p가 이 원소를 가리킨다고 가정했다. 점선으로 표시한 위치는 배열에 속하지 않는다.`}
    >
      <defs>
        <marker id="c-arith-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
      </defs>
      {Array.from({ length: 8 }, (_, k) => k - 1).map((i) => {
        const cell = pointerAt(kind, i);
        const on = i === index;
        const inside = cell.value !== null;
        return (
          <g key={i}>
            <rect x={x(i)} y="58" width={slotW} height="44" fill={on ? card2Bg : cardBg} stroke={inside ? colors.blue : inkMuted} strokeWidth={inside ? 1.5 : 1} strokeDasharray={inside ? undefined : "4 3"} />
            <text x={x(i) + slotW / 2} y="85" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily={mono} fill={inside ? ink : inkMuted}>{cell.value ?? "?"}</text>
            <text x={x(i) + slotW / 2} y="119" textAnchor="middle" fontSize="11" fontFamily={mono} fill={on ? ink : inkMuted} fontWeight={on ? 700 : 400}>{cell.address}</text>
            <text x={x(i) + slotW / 2} y="136" textAnchor="middle" fontSize="11" fontFamily={mono} fill={inkMuted}>{inside ? `p[${i}]` : ""}</text>
          </g>
        );
      })}
      <line x1={x(index) + slotW / 2} y1="26" x2={x(index) + slotW / 2} y2="55" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#c-arith-arr)" />
      <text x={x(index) + slotW / 2} y="19" textAnchor="middle" fontSize="12.5" fontWeight="700" fontFamily={mono} fill={colors.orange}>{index < 0 ? `p − ${-index}` : `p + ${index}`}</text>
    </DiagramFrame>
  );
}

// ─── 7. 구조체의 배치 ─────────────────────────────────────────────────

const member = (kind: Member["kind"], name: string): Member => ({ kind, name });
const STRUCT_ORDERS: Record<string, Member[]> = {
  "뒤섞인 순서": [member("char", "kind"), member("double", "price"), member("int", "count"), member("char", "used")],
  "큰 것부터": [member("double", "price"), member("int", "count"), member("char", "kind"), member("char", "used")],
  "char 둘을 앞에": [member("char", "kind"), member("char", "used"), member("int", "count"), member("double", "price")],
};
const STRUCT_NAMES = Object.keys(STRUCT_ORDERS);
const MEMBER_COLORS: Record<string, string> = { kind: colors.aqua, price: colors.blue, count: colors.violet, used: colors.magenta };

export function StructPaddingExperiment() {
  const [name, setName] = useState(STRUCT_NAMES[0]);
  const members = STRUCT_ORDERS[name];
  const { slots, size, padding } = structLayout(members);
  const cell = 37;
  const rowH = 40;
  const left = 28;
  const ownerOf = (at: number) => slots.find((s) => at >= s.offset && at < s.offset + s.bytes);

  return (
    <DiagramFrame
      title="구조체 멤버가 저장되는 위치"
      viewBox={`0 0 330 ${24 + 3 * rowH}`}
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="멤버를 선언한 순서" options={STRUCT_NAMES} value={name} onChange={setName} />
          </ControlRow>
          <CodeLines lines={["struct item {", ...members.map((m) => `    ${m.kind} ${m.name};`), "};"]} active={null} label="구조체의 정의" />
          <Measurements
            values={[
              ["sizeof(struct item)", `${size}바이트`],
              ["멤버 크기의 합", `${size - padding}바이트`],
              ["채움 바이트", `${padding}바이트`],
              ["구조체 1,000개", `${fmt(size * 1000)}바이트`],
            ]}
          />
        </div>
      }
      caption="그림의 한 줄은 8바이트다. double은 8의 배수, int는 4의 배수인 위치에서 시작해야 하므로 그 앞에 쓰지 않는 채움 바이트(padding)가 생기기도 한다. 전체 크기는 가장 큰 멤버 크기의 배수로 맞춘다."
    >
      {Array.from({ length: 8 }, (_, i) => (
        <text key={i} x={left + i * cell + cell / 2} y="16" textAnchor="middle" fontSize="11" fontFamily={mono} fill={inkMuted}>+{i}</text>
      ))}
      {Array.from({ length: size }, (_, at) => {
        const row = Math.floor(at / 8);
        const x = left + (at % 8) * cell;
        const y = 24 + row * rowH;
        const owner = ownerOf(at);
        return (
          <g key={at}>
            {at % 8 === 0 && <text x={left - 8} y={y + rowH / 2 + 4} textAnchor="end" fontSize="11" fontFamily={mono} fill={inkMuted}>{at}</text>}
            {owner ? (
              <rect x={x} y={y} width={cell} height={rowH - 4} fill={MEMBER_COLORS[owner.name]} />
            ) : (
              <rect x={x} y={y} width={cell} height={rowH - 4} fill={cardBg} stroke={inkMuted} strokeDasharray="3 3" />
            )}
            {/* 바이트의 경계. 멤버의 이름을 지나지 않도록 아래쪽에만 긋는다. */}
            {owner && at > owner.offset && <line x1={x} y1={y + rowH - 12} x2={x} y2={y + rowH - 4} stroke={cardBg} />}
          </g>
        );
      })}
      {slots.map((s) => (
        <rect key={`${s.name}-edge`} x={left + (s.offset % 8) * cell} y={24 + Math.floor(s.offset / 8) * rowH} width={s.bytes * cell} height={rowH - 4} fill="none" stroke={cardBg} strokeWidth="2" />
      ))}
      {slots.map((s) => (
        <text key={s.name} x={left + ((s.offset % 8) + s.bytes / 2) * cell} y={24 + Math.floor(s.offset / 8) * rowH + 22} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily={mono} fill="#ffffff">{s.name}</text>
      ))}
    </DiagramFrame>
  );
}

// ─── 8. 늘어나는 배열 ─────────────────────────────────────────────────

const GROWTH_NAMES = Object.keys(GROWTHS) as Growth[];

export function ArrayGrowthExperiment() {
  const [n, setN] = useState(200);
  const rows = GROWTH_NAMES.map((name) => ({ name, ...growthCost(n, name) }));
  const max = Math.max(...rows.map((r) => r.copies));

  return (
    <ExperimentPanel title="배열을 늘리는 방법과 옮긴 값의 수" controls={<Slider label="넣은 값의 수" min={10} max={1000} step={10} value={n} onChange={setN} format={(v) => `${fmt(v)}개`} />}>
      <div className="scroll-x">
        <table className="w-full text-right text-sm tabular-nums">
          <caption className="sr-only">배열을 늘리는 방법마다 할당한 횟수와 옮긴 값의 수</caption>
          <thead>
            <tr className={`${rowClass} text-xs`}>
              <th scope="col" className={`${thClass} text-left`}>방법</th>
              <th scope="col" className={thClass}>할당한 횟수</th>
              <th scope="col" className={thClass}>옮긴 값</th>
              <th scope="col" className={`${thClass} hidden w-1/4 sm:table-cell`}><span className="sr-only">그래프</span></th>
              <th scope="col" className={thClass}>남은 용량</th>
            </tr>
          </thead>
          <tbody aria-live="polite">
            {rows.map((r) => (
              <tr key={r.name} className={rowClass}>
                <th scope="row" className="px-1 py-2 text-left font-semibold text-ink sm:px-2">{r.name}</th>
                <td className="px-1 py-2 font-mono text-ink sm:px-2">{fmt(r.allocations)}</td>
                <td className="px-1 py-2 font-mono font-semibold text-ink sm:px-2">{fmt(r.copies)}</td>
                <td className="hidden px-1 py-2 sm:table-cell sm:px-2"><Bar value={r.copies} max={max} color={r.name === "두 배씩" ? colors.blue : colors.orange} /></td>
                <td className="px-1 py-2 font-mono text-ink sm:px-2">{fmt(r.unused)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">용량이 부족할 때마다 더 큰 배열을 할당하고 지금까지 저장한 값을 모두 옮긴다고 가정했다. 실제 realloc은 할당된 메모리 바로 뒤에 사용하지 않는 공간이 충분하면 값을 옮기지 않고 크기만 늘리기도 한다.</p>
    </ExperimentPanel>
  );
}

// ─── 9. 연결 리스트 ───────────────────────────────────────────────────

const NODE_STEP = 86;
const NODE_X: Record<number, number> = { 4: 4, 1: 90, 2: 176, 3: 262 };
const NODE_Y = 104;
const NODE_W = 70;
const NEXT_W = 32;
const VAR_X: Record<string, number> = { fresh: 39, prev: 103, head: 149, target: 211 };
const varW = (name: string) => name.length * 6.7 + 12;

export function LinkedListExperiment() {
  const [task, setTask] = useState<ListTask>(LIST_TASKS[0]);
  const [at, setAt] = useState(0);
  const steps = listSteps(task);
  const now = steps[at];

  const reachable = new Set<number>();
  for (const start of Object.values(now.vars)) {
    for (let id = start; id !== null && id !== undefined && !reachable.has(id); id = now.nodes[id].next ?? null) {
      reachable.add(id);
      if (now.nodes[id].freed) break;
    }
  }

  return (
    <DiagramFrame
      title="노드를 연결하는 순서"
      viewBox="0 0 336 200"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons
              label="작업"
              options={LIST_TASKS}
              value={task}
              onChange={(v) => {
                setTask(v);
                setAt(0);
              }}
            />
            <StepButtons onNext={() => setAt(at + 1)} onReset={() => setAt(0)} done={at === steps.length - 1} />
          </ControlRow>
          <CodeLines lines={steps.slice(1).map((s) => s.code)} active={at === 0 ? null : at - 1} label="실행하는 코드" />
          <p aria-live="polite" className="min-h-8 text-xs text-ink-secondary">
            {now.note} {now.error && <span className="font-semibold" style={{ color: colors.red }}>{now.error}</span>}
          </p>
        </div>
      }
      caption="노드의 왼쪽은 값, 오른쪽은 다음 노드를 가리키는 next다. 그림 위쪽은 프로그램의 포인터 변수다."
    >
      <defs>
        {[
          ["c-list-arr", inkSecondary],
          ["c-list-var", colors.orange],
        ].map(([id, color]) => (
          <marker key={id} id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill={color} />
          </marker>
        ))}
      </defs>
      {Object.entries(now.vars).map(([name, id]) => (
        <g key={name}>
          <rect x={VAR_X[name] - varW(name) / 2} y="10" width={varW(name)} height="24" rx="6" fill={cardBg} stroke={colors.orange} strokeWidth="1.5" />
          <text x={VAR_X[name]} y="26" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily={mono} fill={ink}>{name}</text>
          {id !== null && <line x1={VAR_X[name]} y1="35" x2={Math.min(NODE_X[id] + NODE_W - 14, Math.max(NODE_X[id] + 14, VAR_X[name]))} y2={NODE_Y - 4} stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#c-list-var)" />}
        </g>
      ))}
      {Object.entries(now.nodes).map(([key, node]) => {
        const id = Number(key);
        const x = NODE_X[id];
        const lost = !reachable.has(id);
        const from = x + NODE_W - NEXT_W / 2;
        const next = node.next;
        const stroke = node.freed || lost ? colors.red : colors.blue;
        return (
          <g key={id}>
            <rect x={x} y={NODE_Y} width={NODE_W} height="40" rx="6" fill={card2Bg} stroke={stroke} strokeWidth="1.5" strokeDasharray={node.freed || lost ? "5 3" : undefined} />
            <line x1={x + NODE_W - NEXT_W} y1={NODE_Y} x2={x + NODE_W - NEXT_W} y2={NODE_Y + 40} stroke={stroke} strokeWidth="1" />
            <text x={x + (NODE_W - NEXT_W) / 2} y={NODE_Y + 25} textAnchor="middle" fontSize="14" fontWeight="700" fontFamily={mono} fill={ink}>{node.value ?? "?"}</text>
            {next === null || next === undefined ? (
              <text x={from} y={NODE_Y + 24} textAnchor="middle" fontSize="10.5" fontFamily={mono} fill={inkMuted}>{next === null ? "NULL" : "?"}</text>
            ) : (
              <>
                <circle cx={from} cy={NODE_Y + 20} r="3.5" fill={inkSecondary} />
                <path
                  d={
                    next === id
                      ? `M${from},${NODE_Y + 20} C${from + 8},${NODE_Y + 84} ${x + 14},${NODE_Y + 84} ${x + 22},${NODE_Y + 44}`
                      : NODE_X[next] - x === NODE_STEP
                        ? `M${from},${NODE_Y + 20} L${NODE_X[next] - 3},${NODE_Y + 20}`
                        : `M${from},${NODE_Y + 20} C${from + 10},${NODE_Y + 96} ${NODE_X[next] - 28},${NODE_Y + 96} ${NODE_X[next] + 14},${NODE_Y + 44}`
                  }
                  fill="none"
                  stroke={inkSecondary}
                  strokeWidth="1.8"
                  markerEnd="url(#c-list-arr)"
                />
              </>
            )}
            {(node.freed || lost) && <text x={x + 2} y={NODE_Y - 8} fontSize="10.5" fontWeight="700" fill={colors.red}>{node.freed ? "해제됨" : "접근할 수 없음"}</text>}
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 10. 정렬의 비교 횟수 ─────────────────────────────────────────────

const SORT_SIZES = [10, 100, 1000] as const;

export function SortingExperiment() {
  const [n, setN] = useState<(typeof SORT_SIZES)[number]>(100);
  const [input, setInput] = useState<SortInput>("무작위");
  const values = sortValues(input, n);
  const rows = SORT_ALGOS.map((algo) => ({ algo, count: sortComparisons(algo, values).comparisons }));
  const max = Math.max(...rows.map((r) => r.count));
  const least = Math.min(...rows.map((r) => r.count));

  return (
    <ExperimentPanel
      title="정렬하면서 두 값을 비교한 횟수"
      controls={
        <>
          <PresetButtons label="값의 수" options={SORT_SIZES} value={n} onChange={setN} formatLabel={(v) => `${fmt(v)}개`} />
          <PresetButtons label="처음의 순서" options={SORT_INPUTS} value={input} onChange={setInput} />
        </>
      }
    >
      <p className="text-xs text-ink-secondary">
        앞의 여섯 값: <span className="font-mono text-ink">{values.slice(0, 6).join(", ")}, …</span>
      </p>
      <table className="w-full text-right text-sm tabular-nums">
        <caption className="sr-only">정렬 방법마다 비교한 횟수</caption>
        <thead>
          <tr className={`${rowClass} text-xs`}>
            <th scope="col" className={`${thClass} text-left`}>방법</th>
            <th scope="col" className={thClass}>비교 횟수</th>
            <th scope="col" className={`${thClass} w-1/2`}><span className="sr-only">그래프</span></th>
          </tr>
        </thead>
        <tbody aria-live="polite">
          {rows.map((r) => (
            <tr key={r.algo} className={rowClass}>
              <th scope="row" className="px-1 py-2 text-left font-semibold text-ink sm:px-2">{r.algo}</th>
              <td className="px-1 py-2 font-mono font-semibold text-ink sm:px-2">{fmt(r.count)}</td>
              <td className="px-1 py-2 sm:px-2"><Bar value={r.count} max={max} color={r.count === least ? colors.blue : colors.orange} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-ink-muted">퀵 정렬은 정렬할 범위의 마지막 값을 기준으로 작은 값과 큰 값을 나눈다. 파란 막대는 비교 횟수가 가장 적은 방법이다.</p>
    </ExperimentPanel>
  );
}

// ─── 11. 이분 탐색 ─────────────────────────────────────────────────────

const SEARCH_TARGETS = [35, 3, 59, 77, 40] as const;

export function BinarySearchExperiment() {
  const [target, setTarget] = useState<(typeof SEARCH_TARGETS)[number]>(59);
  const [at, setAt] = useState(0);
  const { steps, index } = searchSteps(SEARCH_VALUES, target);
  const now = steps[at];
  const done = at === steps.length - 1;
  const linear = index >= 0 ? index + 1 : SEARCH_VALUES.length;

  return (
    <ExperimentPanel
      title="남은 범위의 가운데 값과 비교하기"
      controls={
        <>
          <PresetButtons
            label="찾는 값"
            options={SEARCH_TARGETS}
            value={target}
            onChange={(v) => {
              setTarget(v);
              setAt(0);
            }}
            formatLabel={(v) => (v === 40 ? "40 (없는 값)" : String(v))}
          />
          <StepButtons onNext={() => setAt(at + 1)} onReset={() => setAt(0)} done={done} />
        </>
      }
    >
      <ol className="grid gap-0.5 sm:gap-1" style={{ gridTemplateColumns: `repeat(${SEARCH_VALUES.length}, minmax(0, 1fr))` }} aria-label="정렬된 배열">
        {SEARCH_VALUES.map((v, i) => {
          const inside = i >= now.lo && i < now.hi;
          const mid = i === now.mid;
          return (
            <li key={v} className="text-center">
              <p className="font-mono text-[10.5px] max-md:text-2xs text-ink-muted">{i}</p>
              <p
                className="flex h-9 items-center justify-center rounded border font-mono text-2xs font-semibold sm:text-[13px]"
                style={mid ? { background: colors.orange, borderColor: colors.orange, color: "#ffffff" } : inside ? { background: card2Bg, borderColor: colors.blue, color: ink } : { borderColor: gridline, color: inkMuted, opacity: 0.6 }}
              >
                {v}
              </p>
            </li>
          );
        })}
      </ol>
      <Measurements
        values={[
          ["남은 범위", `lo = ${now.lo}, hi = ${now.hi}`],
          ["가운데", `인덱스 ${now.mid}의 값 ${SEARCH_VALUES[now.mid]}`],
          ["비교한 횟수", `${at + 1}번`],
          ["앞에서부터 찾으면", `${linear}번`],
        ]}
      />
      <p aria-live="polite" className="text-sm text-ink-secondary">
        {now.result === "찾음"
          ? `가운데 원소의 값이 찾는 값과 같다. 인덱스 ${now.mid}에서 찾았다.`
          : `${now.result === "오른쪽으로" ? `${SEARCH_VALUES[now.mid]} < ${target}이므로 인덱스 ${now.mid}까지 범위에서 제외한다: lo = ${now.mid + 1}` : `${SEARCH_VALUES[now.mid]} > ${target}이므로 인덱스 ${now.mid}부터 범위에서 제외한다: hi = ${now.mid}`}.${done ? " 남은 원소가 없다. 찾는 값은 이 배열에 없다." : ""}`}
      </p>
    </ExperimentPanel>
  );
}

// ─── 12. 해시 테이블 ───────────────────────────────────────────────────

export function HashBucketsExperiment() {
  const [count, setCount] = useState(8);
  const [kind, setKind] = useState<HashKind>(HASHES[0]);
  const { buckets, longest, average } = hashBuckets(HASH_WORDS, count, kind);

  return (
    <ExperimentPanel
      title="단어 12개를 버킷에 나누어 저장하기"
      controls={
        <>
          <PresetButtons label="해시 함수" options={HASHES} value={kind} onChange={setKind} />
          <Slider label="버킷의 수" min={4} max={16} step={1} value={count} onChange={setCount} format={(v) => `${v}개`} />
        </>
      }
    >
      <Measurements
        values={[
          ["가장 긴 버킷", `${longest}개`],
          ["빈 버킷", `${buckets.filter((b) => b.length === 0).length}개`],
          ["단어 하나를 찾을 때 평균 비교 횟수", `${fmt(average, 2)}번`],
        ]}
      />
      <ol className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2" aria-label="버킷마다 들어 있는 단어">
        {buckets.map((words, i) => (
          <li key={i} className="flex min-h-8 items-center gap-2 border-b border-[var(--border-hairline)] py-1 text-xs">
            <span className="w-6 shrink-0 text-right font-mono text-ink-muted">{i}</span>
            <span className="flex flex-wrap gap-1">
              {words.map((w, k) => (
                <span key={w} className="rounded px-1.5 py-0.5 font-mono font-semibold" style={k === 0 ? { background: colors.blue, color: "#ffffff" } : { background: colors.orange, color: "#ffffff" }}>{w}</span>
              ))}
              {words.length === 0 && <span className="text-ink-muted">비어 있음</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-ink-muted">버킷 번호는 해시 값을 버킷의 수로 나눈 나머지다. 주황색 단어를 찾으려면 같은 버킷의 앞 단어와 먼저 비교해야 한다.</p>
    </ExperimentPanel>
  );
}

// ─── 13. 캐시와 배열을 훑는 순서 ──────────────────────────────────────

const GRID_SIZES = [4, 8, 16] as const;
const LINE_COUNTS = [2, 4, 8, 16] as const;
const TRAVERSALS: Record<Traversal, ReactNode> = {
  "행을 따라": "for (i) for (j) sum += a[i][j];",
  "열을 따라": "for (j) for (i) sum += a[i][j];",
};
const TRAVERSAL_NAMES = Object.keys(TRAVERSALS) as Traversal[];

export function CacheOrderExperiment() {
  const [n, setN] = useState<(typeof GRID_SIZES)[number]>(8);
  const [order, setOrder] = useState<Traversal>("행을 따라");
  const [lines, setLines] = useState<(typeof LINE_COUNTS)[number]>(4);
  const { hit, misses, accesses } = cacheHits(n, order, lines);
  const side = 168 / n;

  return (
    <DiagramFrame
      title="배열을 읽는 순서와 캐시"
      viewBox="0 0 334 188"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="읽는 순서" options={TRAVERSAL_NAMES} value={order} onChange={setOrder} />
            <PresetButtons label="배열의 크기" options={GRID_SIZES} value={n} onChange={setN} formatLabel={(v) => `${v}×${v}`} />
            <PresetButtons label="캐시 라인의 수" options={LINE_COUNTS} value={lines} onChange={setLines} formatLabel={(v) => `${v}개`} />
          </ControlRow>
          <p className={codeBoxClass}>{TRAVERSALS[order]}</p>
          <Measurements
            values={[
              ["읽은 원소", `${accesses}개`],
              ["메모리에서 가져온 횟수", `${misses}번`],
              ["캐시에서 바로 읽은 비율", `${fmt((1 - misses / accesses) * 100)}%`],
            ]}
          />
        </div>
      }
      caption={`메모리에서 가져올 때는 이웃한 int ${CACHE_LINE_INTS}개(캐시 라인 하나)를 함께 가져온다. 캐시가 가득 차면 가장 오래 사용하지 않은 캐시 라인을 새 라인으로 바꾼다. 실제 CPU의 캐시 라인은 보통 64바이트이고 캐시는 훨씬 크다.`}
    >
      {hit.map((row, i) =>
        row.map((ok, j) => <rect key={`${i}-${j}`} x={10 + j * side} y={10 + i * side} width={side - 1.5} height={side - 1.5} rx="2" fill={ok ? colors.blue : colors.orange} opacity={ok ? 0.35 : 1} />),
      )}
      <g fontSize="11.5" fill={ink}>
        <rect x="194" y="20" width="12" height="12" rx="2" fill={colors.orange} />
        <text x="211" y="30">메모리에서 읽은 원소</text>
        <rect x="194" y="44" width="12" height="12" rx="2" fill={colors.blue} opacity="0.35" />
        <text x="211" y="54">캐시에서 읽은 원소</text>
        <text x="194" y="86" fill={inkSecondary}>읽는 방향</text>
      </g>
      <defs>
        <marker id="c-cache-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={inkSecondary} />
        </marker>
      </defs>
      <line x1="198" y1="101" x2={order === "행을 따라" ? 268 : 198} y2={order === "행을 따라" ? 101 : 168} stroke={inkSecondary} strokeWidth="2.2" markerEnd="url(#c-cache-arr)" />
    </DiagramFrame>
  );
}
