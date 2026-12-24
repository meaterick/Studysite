"use client";

import { useState, type ReactNode } from "react";
import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider } from "./controls";
import {
  BUBBLE_PARENT,
  COOKIE_REQUESTS,
  COPY_CODE,
  LOOP_PROGRAMS,
  boxSize,
  bubblePath,
  closestNode,
  cookieSent,
  cookieStored,
  corsVerdict,
  diffByIndex,
  diffByKey,
  eventLoopSteps,
  flexWidths,
  pageLoad,
  referenceSteps,
  requestTimeline,
  type BoxSizing,
  type BubbleNode,
  type CopyKind,
  type CorsCase,
  type FlexItem,
  type LoopProgram,
  type SameSite,
} from "./webSimulations";

const fmt = (value: number, digits = 0) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: digits }).format(value);

const thClass = "px-1 py-1.5 font-sans font-medium text-ink-muted [overflow-wrap:normal] sm:px-2";
const rowClass = "border-b border-[var(--border-hairline)] last:border-0";

/** 한 걸음씩 진행하는 실험의 단추 */
function StepButtons({ onNext, onReset, done }: { onNext: () => void; onReset: () => void; done: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={onNext}
        disabled={done}
        className="rounded-md border border-[var(--border-hairline)] bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[var(--border-strong)] disabled:opacity-45"
      >
        다음 단계
      </button>
      <button type="button" onClick={onReset} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted underline-offset-2 hover:underline">
        처음부터
      </button>
    </div>
  );
}

/** 지금 실행한 줄을 표시하는 코드 */
function CodeLines({ lines, active, label }: { lines: string[]; active: number | null; label: string }) {
  return (
    <ol aria-label={label} className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card-2)] py-2 font-mono text-xs leading-6 text-ink">
      {lines.map((line, i) => (
        <li key={i} aria-current={i === active ? "step" : undefined} className="min-w-max whitespace-pre border-l-[3px] px-3" style={i === active ? { borderColor: colors.orange, background: cardBg } : { borderColor: "transparent" }}>
          {line || " "}
        </li>
      ))}
    </ol>
  );
}

// ─── 1. 첫 화면이 나오기까지 ─────────────────────────────────────────────

const SCRIPT_KINDS = ["<script>", "<script defer>"] as const;
const CONNECTIONS = ["새로 연결", "이미 연결됨"] as const;

export function PageLoadExperiment() {
  const [rtt, setRtt] = useState(50);
  const [script, setScript] = useState(100);
  const [kind, setKind] = useState<(typeof SCRIPT_KINDS)[number]>("<script>");
  const [connection, setConnection] = useState<(typeof CONNECTIONS)[number]>("새로 연결");

  const load = pageLoad({ rtt, script, defer: kind === "<script defer>", connected: connection === "이미 연결됨" });
  const end = Math.max(...load.steps.map((s) => s.end));
  const tick = [50, 100, 200, 500].find((t) => end / t <= 6) ?? 500;
  const max = Math.ceil(end / tick) * tick;
  const x = linear(0, max, 104, 584);
  const top = 30;
  const rowH = 24;
  const bottom = top + load.steps.length * rowH;

  return (
    <DiagramFrame
      title="주소를 연 뒤 첫 화면이 나오기까지"
      viewBox={`0 0 600 ${bottom + 30}`}
      minWidth={440}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="서버 왕복 시간(RTT)" min={10} max={200} step={10} value={rtt} onChange={setRtt} format={(v) => `${v} ms`} />
            <Slider label="스크립트 실행 시간" min={0} max={300} step={50} value={script} onChange={setScript} format={(v) => `${v} ms`} />
            <PresetButtons label="<head>의 스크립트" options={SCRIPT_KINDS} value={kind} onChange={setKind} />
            <PresetButtons label="서버와의 연결" options={CONNECTIONS} value={connection} onChange={setConnection} />
          </ControlRow>
          <Measurements
            values={[
              ["HTML 도착", `${fmt(load.html)} ms`],
              ["첫 화면", `${fmt(load.firstPaint)} ms`],
              ["단추가 동작", `${fmt(load.ready)} ms`],
            ]}
          />
        </div>
      }
      caption="서버가 HTML을 만드는 데 50 ms, CSS와 JavaScript를 받는 데 왕복 시간 말고도 10 ms와 100 ms가 더 걸린다고 가정했다. 두 파일은 HTML이 도착한 뒤 함께 요청한다."
    >
      {Array.from({ length: max / tick + 1 }, (_, i) => i * tick).map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={top - 6} x2={x(t)} y2={bottom + 4} stroke={gridline} />
          <text x={x(t)} y={bottom + 18} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{t}</text>
        </g>
      ))}
      {load.steps.map((s, i) => {
        const y = top + i * rowH;
        const color = s.name === "HTML" ? colors.blue : s.name === "CSS" ? colors.violet : s.name === "JavaScript" || s.name === "스크립트 실행" ? colors.orange : inkMuted;
        return (
          <g key={s.name}>
            <text x="98" y={y + 14} textAnchor="end" fontSize="11" fill={ink}>{s.name}</text>
            <rect x={x(s.start)} y={y + 3} width={Math.max(1.5, x(s.end) - x(s.start))} height="15" rx="3" fill={color} />
          </g>
        );
      })}
      <line x1={x(load.firstPaint)} y1={top - 8} x2={x(load.firstPaint)} y2={bottom + 4} stroke={colors.green} strokeWidth="2" strokeDasharray="5 3" />
      <text x={x(load.firstPaint)} y={top - 14} textAnchor={x(load.firstPaint) > 520 ? "end" : "middle"} fontSize="11" fontWeight="700" fill={colors.green}>
        첫 화면 {fmt(load.firstPaint)} ms
      </text>
    </DiagramFrame>
  );
}

// ─── 2. 박스 모델 ─────────────────────────────────────────────────────

const SIZINGS = ["content-box", "border-box"] as const;
const PARENT_WIDTH = 300;

export function BoxModelExperiment() {
  const [width, setWidth] = useState(200);
  const [padding, setPadding] = useState(20);
  const [border, setBorder] = useState(5);
  const [sizing, setSizing] = useState<BoxSizing>("content-box");

  const { content, box } = boxSize({ width, padding, border, sizing });
  const over = box - PARENT_WIDTH;
  const left = 40;
  const boxY = 46;
  const contentH = 44;
  const boxH = contentH + 2 * (padding + border);
  const parentH = boxH + 24;

  return (
    <DiagramFrame
      title="width, padding, border가 정하는 너비"
      viewBox={`0 0 480 ${boxY + parentH + 34}`}
      minWidth={400}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="width" min={100} max={300} step={20} value={width} onChange={setWidth} format={(v) => `${v}px`} />
            <Slider label="padding" min={0} max={40} step={5} value={padding} onChange={setPadding} format={(v) => `${v}px`} />
            <Slider label="border" min={0} max={20} step={5} value={border} onChange={setBorder} format={(v) => `${v}px`} />
            <PresetButtons label="box-sizing" options={SIZINGS} value={sizing} onChange={setSizing} />
          </ControlRow>
          <Measurements
            values={[
              ["내용의 너비", `${content}px`],
              ["테두리까지의 너비", `${box}px`],
              ["부모(300px)에서", over > 0 ? `${over}px 넘침` : "넘치지 않음"],
            ]}
          />
        </div>
      }
      caption={
        sizing === "content-box"
          ? `content-box: width는 내용의 너비다. 테두리까지의 너비는 ${width} + 2 × (${padding} + ${border}) = ${box}px이다.`
          : `border-box: width는 테두리까지의 너비다. 내용의 너비는 ${width} − 2 × (${padding} + ${border}) = ${content}px이다.`
      }
    >
      <rect x={left} y={boxY - 12} width={PARENT_WIDTH} height={parentH} fill="none" stroke={inkMuted} strokeDasharray="5 4" />
      <text x={left} y={boxY - 18} fontSize="10.5" fill={inkMuted}>부모 요소 300px</text>
      <rect x={left} y={boxY} width={box} height={boxH} fill={colors.orange} />
      <rect x={left + border} y={boxY + border} width={box - 2 * border} height={boxH - 2 * border} fill={cardBg} />
      <rect x={left + border} y={boxY + border} width={box - 2 * border} height={boxH - 2 * border} fill={colors.aqua} opacity="0.35" />
      <rect x={left + border + padding} y={boxY + border + padding} width={content} height={contentH} fill={cardBg} stroke={colors.blue} strokeWidth="1.5" />
      <text x={left + box / 2} y={boxY + boxH / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>내용 {content}px</text>
      <line x1={left} y1={boxY + parentH + 2} x2={left + box} y2={boxY + parentH + 2} stroke={over > 0 ? colors.red : inkSecondary} strokeWidth="1.5" />
      {[left, left + box].map((x) => (
        <line key={x} x1={x} y1={boxY + parentH - 3} x2={x} y2={boxY + parentH + 7} stroke={over > 0 ? colors.red : inkSecondary} strokeWidth="1.5" />
      ))}
      <text x={left + box / 2} y={boxY + parentH + 20} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={over > 0 ? colors.red : ink}>
        화면에서 차지하는 너비 {box}px
      </text>
    </DiagramFrame>
  );
}

// ─── 3. Flexbox의 너비 ─────────────────────────────────────────────────

const CONTENT_WIDTH = [80, 120, 160];
const FLEX_PRESETS: Record<string, { flex: string; item: (content: number, i: number) => FlexItem }> = {
  "flex 없음": { flex: "0 1 auto", item: (basis) => ({ basis, grow: 0, shrink: 1 }) },
  "flex: 1 1 auto": { flex: "1 1 auto", item: (basis) => ({ basis, grow: 1, shrink: 1 }) },
  "flex: 1": { flex: "1 1 0", item: () => ({ basis: 0, grow: 1, shrink: 1 }) },
  "B에만 flex: 1": { flex: "B만 1 1 0", item: (basis, i) => (i === 1 ? { basis: 0, grow: 1, shrink: 1 } : { basis, grow: 0, shrink: 1 }) },
};
const FLEX_NAMES = Object.keys(FLEX_PRESETS);
const GAPS = [0, 16] as const;
const FLEX_COLORS = [colors.blue, colors.orange, colors.aqua];

export function FlexboxExperiment() {
  const [container, setContainer] = useState(480);
  const [gap, setGap] = useState<(typeof GAPS)[number]>(16);
  const [preset, setPreset] = useState(FLEX_NAMES[0]);

  const items = CONTENT_WIDTH.map(FLEX_PRESETS[preset].item);
  const widths = flexWidths(container, gap, items);
  const basis = items.reduce((total, i) => total + i.basis, 0);
  const free = container - gap * 2 - basis;
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0) + gap * i);

  return (
    <DiagramFrame
      title="flex가 나누는 너비"
      viewBox="0 0 640 132"
      minWidth={440}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="컨테이너의 너비" min={200} max={600} step={20} value={container} onChange={setContainer} format={(v) => `${v}px`} />
            <PresetButtons label="gap" options={GAPS} value={gap} onChange={setGap} formatLabel={(v) => `${v}px`} />
            <PresetButtons label="요소에 적은 값" options={FLEX_NAMES} value={preset} onChange={setPreset} />
          </ControlRow>
          <Measurements
            values={[
              ["기준 너비의 합", `${items.map((i) => i.basis).join(" + ")} = ${basis}px`],
              [free >= 0 ? "남는 너비" : "모자란 너비", `${container} − ${gap * 2} − ${basis} = ${free}px`],
              ["A · B · C", widths.map((w) => `${fmt(w, 1)}px`).join(" · ")],
            ]}
          />
        </div>
      }
      caption="내용의 너비는 A 80px, B 120px, C 160px이다. 남는 너비는 flex-grow의 비율로 나누고, 모자란 너비는 flex-shrink × 기준 너비의 비율로 줄인다. 요소가 내용보다 좁아질 수 있도록 min-width: 0을 적었다고 가정했다."
    >
      <rect x="20" y="26" width={container} height="72" fill="none" stroke={inkMuted} strokeDasharray="5 4" />
      <text x="20" y="18" fontSize="10.5" fill={inkMuted}>컨테이너 {container}px</text>
      {widths.map((w, i) => (
        <g key={i}>
          <rect x={20 + starts[i]} y="36" width={Math.max(0, w)} height="52" rx="4" fill={FLEX_COLORS[i]} />
          <text x={20 + starts[i] + w / 2} y="58" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff">{"ABC"[i]}</text>
          <text x={20 + starts[i] + w / 2} y="76" textAnchor="middle" fontSize="11" fontFamily={mono} fill="#ffffff">{fmt(w)}</text>
        </g>
      ))}
      <text x="20" y="120" fontSize="11" fontFamily={mono} fill={inkSecondary}>flex: {FLEX_PRESETS[preset].flex}</text>
    </DiagramFrame>
  );
}

// ─── 4. 객체의 참조와 복사 ───────────────────────────────────────────

const COPY_KINDS: CopyKind[] = ["assign", "spread", "deep"];

export function ReferenceCopyExperiment() {
  const [kind, setKind] = useState<CopyKind>("assign");
  const [at, setAt] = useState(0);
  const { lines, steps, result } = referenceSteps(kind);
  const now = steps[at];
  const done = at === steps.length - 1;

  const people = now.objects.filter((o) => o.kind === "객체");
  const arrays = now.objects.filter((o) => o.kind === "배열");
  const rowY = (i: number) => 14 + i * 92;
  const personY = (id: number) => rowY(people.findIndex((o) => o.id === id));
  const arrayY = (id: number) => rowY(arrays.findIndex((o) => o.id === id));

  return (
    <DiagramFrame
      title="변수, 객체, 배열을 잇는 참조"
      viewBox="0 0 560 190"
      minWidth={440}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons
              label="b를 만드는 방법"
              options={COPY_KINDS}
              value={kind}
              onChange={(v) => {
                setKind(v);
                setAt(0);
              }}
              formatLabel={(v) => COPY_CODE[v]}
            />
            <StepButtons onNext={() => setAt(at + 1)} onReset={() => setAt(0)} done={done} />
          </ControlRow>
          <CodeLines lines={lines} active={now.line} label="실행하는 코드" />
          <p aria-live="polite" className="text-xs text-ink-secondary">
            {done ? `모두 실행했다. ${result}이다.` : `${now.line + 1}번째 줄까지 실행했다.`}
          </p>
        </div>
      }
      caption="화살표는 참조다. 화살표 두 개가 같은 상자를 가리키면, 한쪽에서 바꾼 내용이 다른 쪽에서도 보인다."
    >
      <defs>
        <marker id="web-ref-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={inkSecondary} />
        </marker>
      </defs>
      {now.vars.map((v, i) => {
        const y = 28 + i * 92;
        return (
          <g key={v.name}>
            <circle cx="36" cy={y + 12} r="16" fill={colors.blue} />
            <text x="36" y={y + 17} textAnchor="middle" fontSize="14" fontWeight="700" fontFamily={mono} fill="#ffffff">{v.name}</text>
            <line x1="54" y1={y + 12} x2="136" y2={personY(v.id) + 26} stroke={inkSecondary} strokeWidth="1.6" markerEnd="url(#web-ref-arr)" />
          </g>
        );
      })}
      {people.map((o) => {
        const y = personY(o.id);
        return (
          <g key={o.id}>
            <rect x="140" y={y} width="172" height="66" rx="8" fill={card2Bg} stroke={colors.orange} strokeWidth="1.4" />
            {o.fields.map((f, i) => (
              <g key={f.name}>
                <text x="152" y={y + 26 + i * 24} fontSize="12" fontFamily={mono} fill={ink}>
                  {f.name}: {f.text ?? ""}
                </text>
                {f.ref !== undefined && (
                  <>
                    <circle cx="206" cy={y + 22 + i * 24} r="3.5" fill={inkSecondary} />
                    <line x1="206" y1={y + 22 + i * 24} x2="372" y2={arrayY(f.ref) + 34} stroke={inkSecondary} strokeWidth="1.6" markerEnd="url(#web-ref-arr)" />
                  </>
                )}
              </g>
            ))}
          </g>
        );
      })}
      {arrays.map((o) => {
        const y = arrayY(o.id);
        return (
          <g key={o.id}>
            <rect x="376" y={y + 14} width="164" height="40" rx="8" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.4" />
            <text x="388" y={y + 39} fontSize="12" fontFamily={mono} fill={ink}>[{o.fields.map((f) => f.text).join(", ")}]</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 5. 이벤트 버블링 ─────────────────────────────────────────────────

const TARGETS: BubbleNode[] = ["button", "span", "li", "ul"];
const STOPS = ["없음", "li", "ul"] as const;
const NODE_BOX: Record<BubbleNode, { x: number; y: number; w: number; h: number; label: string }> = {
  body: { x: 8, y: 8, w: 524, h: 184, label: "body" },
  ul: { x: 28, y: 36, w: 484, h: 142, label: 'ul#todos' },
  li: { x: 50, y: 66, w: 440, h: 96, label: 'li (data-id="3")' },
  span: { x: 74, y: 100, w: 190, h: 42, label: "span 책 읽기" },
  button: { x: 312, y: 100, w: 150, h: 42, label: "button 삭제" },
};

export function EventBubblingExperiment() {
  const [target, setTarget] = useState<BubbleNode>("button");
  const [stop, setStop] = useState<(typeof STOPS)[number]>("없음");

  const path = bubblePath(target, stop === "없음" ? null : stop);
  const found = closestNode(target, "li");

  return (
    <DiagramFrame
      title="누른 요소에서 부모로 올라가는 이벤트"
      viewBox="0 0 540 200"
      minWidth={420}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="누른 요소" options={TARGETS} value={target} onChange={setTarget} />
            <PresetButtons label="stopPropagation()을 부르는 요소" options={STOPS} value={stop} onChange={setStop} />
          </ControlRow>
          <Measurements
            values={[
              ["이벤트를 받는 순서", path.join(" → ")],
              ["event.target", target],
              ['event.target.closest("li")', found ?? "null"],
            ]}
          />
        </div>
      }
      caption="번호는 click 리스너가 실행되는 순서다. event.target은 어디에서 듣든 실제로 누른 요소이고, event.currentTarget은 지금 리스너가 달린 요소다."
    >
      {(Object.keys(BUBBLE_PARENT) as BubbleNode[]).reverse().map((node) => {
        const b = NODE_BOX[node];
        const order = path.indexOf(node);
        const on = order >= 0;
        const leaf = node === "span" || node === "button";
        return (
          <g key={node}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill={leaf || node === "ul" ? cardBg : card2Bg} stroke={on ? colors.orange : gridline} strokeWidth={on ? 2.4 : 1.4} />
            <text x={b.x + 12} y={leaf ? b.y + 26 : b.y + 19} fontSize="12" fontFamily={mono} fontWeight={node === target ? 700 : 500} fill={ink}>{b.label}</text>
            {on && (
              <g>
                <circle cx={b.x + b.w - 16} cy={leaf ? b.y + 21 : b.y + 16} r="10" fill={colors.orange} />
                <text x={b.x + b.w - 16} y={(leaf ? b.y + 21 : b.y + 16) + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">{order + 1}</text>
              </g>
            )}
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 6. 이벤트 루프 ───────────────────────────────────────────────────

const PROGRAM_NAMES = Object.keys(LOOP_PROGRAMS) as LoopProgram[];

function QueueBox({ title, items, color, empty }: { title: string; items: string[]; color: string; empty: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-[var(--border-hairline)] p-2.5" style={{ borderTop: `3px solid ${color}` }}>
      <p className="text-xs font-semibold text-ink">{title}</p>
      <ol className="mt-1.5 min-h-12 space-y-1 text-xs text-ink">
        {items.length === 0 && <li className="text-ink-muted">{empty}</li>}
        {items.map((item, i) => (
          <li key={`${item}-${i}`} className="rounded bg-[var(--surface-card-2)] px-2 py-1 font-mono">{item}</li>
        ))}
      </ol>
    </div>
  );
}

export function EventLoopExperiment() {
  const [name, setName] = useState<LoopProgram>(PROGRAM_NAMES[0]);
  const [at, setAt] = useState(0);
  const program = LOOP_PROGRAMS[name];
  const steps = eventLoopSteps(program.ops);
  const now = steps[at];

  return (
    <ExperimentPanel
      title="콜 스택과 두 개의 큐"
      controls={
        <>
          <PresetButtons
            label="실행할 코드"
            options={PROGRAM_NAMES}
            value={name}
            onChange={(v) => {
              setName(v);
              setAt(0);
            }}
          />
          <StepButtons onNext={() => setAt(at + 1)} onReset={() => setAt(0)} done={at === steps.length - 1} />
        </>
      }
    >
      <CodeLines lines={program.code.split("\n")} active={now.line} label="실행하는 코드" />
      <p aria-live="polite" className="text-sm text-ink-secondary">
        <span className="font-mono text-xs text-ink-muted">{at + 1}/{steps.length}</span> {now.note}
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <QueueBox title="실행 중" items={now.running ? [now.running] : []} color={colors.orange} empty="비어 있음" />
        <QueueBox title="마이크로태스크 큐" items={now.micro} color={colors.violet} empty="비어 있음" />
        <QueueBox title="태스크 큐" items={now.tasks} color={colors.blue} empty="비어 있음" />
      </div>
      <div>
        <p className="text-xs font-semibold text-ink">출력</p>
        <pre className="mt-1.5 min-h-10 whitespace-pre-wrap rounded-lg bg-[var(--surface-card-2)] px-3 py-2 font-mono text-xs leading-6 text-ink">{now.output.join("\n") || " "}</pre>
      </div>
    </ExperimentPanel>
  );
}

// ─── 7. 요청을 차례로 또는 한꺼번에 ─────────────────────────────────

const REQUEST_SETS: Record<string, number[]> = {
  "시간이 비슷함": [300, 400, 300, 400, 300, 300],
  "하나만 느림": [200, 200, 1200, 200, 200, 200],
};
const REQUEST_NAMES = Object.keys(REQUEST_SETS);
const LIMITS = [1, 2, 3, 6] as const;
const limitLabel = (n: number) => (n === 1 ? "차례로 await" : n === 6 ? "Promise.all" : `한 번에 ${n}개`);

export function RequestTimelineExperiment() {
  const [set, setSet] = useState(REQUEST_NAMES[0]);
  const [limit, setLimit] = useState<(typeof LIMITS)[number]>(1);

  const durations = REQUEST_SETS[set];
  const rows = requestTimeline(durations, limit);
  const total = Math.max(...rows.map((r) => r.end));
  const serial = durations.reduce((a, b) => a + b, 0);
  const max = Math.ceil(serial / 500) * 500;
  const x = linear(0, max, 62, 588);
  const bottom = 14 + rows.length * 24;

  return (
    <DiagramFrame
      title="요청 여섯 개를 보내는 순서와 걸리는 시간"
      viewBox={`0 0 600 ${bottom + 26}`}
      minWidth={420}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="응답 시간" options={REQUEST_NAMES} value={set} onChange={setSet} />
            <PresetButtons label="보내는 방법" options={LIMITS} value={limit} onChange={setLimit} formatLabel={limitLabel} />
          </ControlRow>
          <Measurements
            values={[
              ["모두 끝나는 시각", `${fmt(total)} ms`],
              ["응답 시간의 합", `${fmt(serial)} ms`],
              ["가장 느린 요청", `${fmt(Math.max(...durations))} ms`],
            ]}
          />
        </div>
      }
      caption="앞 요청의 결과가 필요하지 않은 요청은 기다리지 않고 함께 보낼 수 있다. 동시에 보내는 수를 줄이면 서버의 부담이 줄고 전체 시간은 길어진다."
    >
      {Array.from({ length: max / 500 + 1 }, (_, i) => i * 500).map((t) => (
        <g key={t}>
          <line x1={x(t)} y1="8" x2={x(t)} y2={bottom + 2} stroke={gridline} />
          <text x={x(t)} y={bottom + 17} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{t}</text>
        </g>
      ))}
      {rows.map((r, i) => (
        <g key={i}>
          <text x="54" y={28 + i * 24} textAnchor="end" fontSize="11" fill={ink}>요청 {i + 1}</text>
          <rect x={x(r.start)} y={16 + i * 24} width={x(r.end) - x(r.start)} height="16" rx="3" fill={durations[i] > 1000 ? colors.orange : colors.blue} />
          <text x={x(r.start) + 6} y={28 + i * 24} fontSize="10" fontFamily={mono} fill="#ffffff">{durations[i]}</text>
        </g>
      ))}
      <line x1={x(total)} y1="8" x2={x(total)} y2={bottom + 2} stroke={colors.green} strokeWidth="2" strokeDasharray="5 3" />
    </DiagramFrame>
  );
}

// ─── 8. 목록 비교와 key ───────────────────────────────────────────────

const BEFORE = ["우유", "빵", "달걀"];
const MEMO: Record<string, string> = { 우유: "2개", 빵: "식빵", 달걀: "10구" };
const LIST_CHANGES: Record<string, string[]> = {
  "맨 뒤에 추가": ["우유", "빵", "달걀", "사과"],
  "맨 앞에 추가": ["사과", "우유", "빵", "달걀"],
  "첫 항목 삭제": ["빵", "달걀"],
  "마지막을 맨 앞으로": ["달걀", "우유", "빵"],
};
const CHANGE_NAMES = Object.keys(LIST_CHANGES);
const COMPARE = ["같은 자리끼리", "key가 같은 것끼리"] as const;

export function ListDiffExperiment() {
  const [change, setChange] = useState(CHANGE_NAMES[1]);
  const [mode, setMode] = useState<(typeof COMPARE)[number]>("같은 자리끼리");

  const next = LIST_CHANGES[change];
  const byKey = mode === "key가 같은 것끼리";
  const count = byKey ? diffByKey(BEFORE, next) : diffByIndex(BEFORE, next);
  const after = next.map((item, i) => {
    const own = MEMO[item] ?? "";
    const memo = byKey ? own : (MEMO[BEFORE[i]] ?? "");
    return { item, memo, problem: memo === own ? "" : memo ? "다른 항목의 메모" : "제 메모가 없음" };
  });
  const misplaced = after.filter((r) => r.problem && r.memo).length;

  return (
    <ExperimentPanel
      title="목록이 바뀔 때 다시 쓰는 요소"
      controls={
        <>
          <PresetButtons label="목록에 일어난 일" options={CHANGE_NAMES} value={change} onChange={setChange} />
          <PresetButtons label="비교하는 방법" options={COMPARE} value={mode} onChange={setMode} />
        </>
      }
    >
      <Measurements
        values={[
          ["새로 만든 요소", `${count.created}개`],
          ["없앤 요소", `${count.removed}개`],
          ["글을 고친 요소", `${count.updated}개`],
          ["옮긴 요소", `${count.moved}개`],
        ]}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { title: "바뀌기 전", rows: BEFORE.map((item) => ({ item, memo: MEMO[item], problem: "" })) },
          { title: "바뀐 뒤", rows: after },
        ].map(({ title, rows }) => (
          <table key={title} className="w-full text-left text-sm">
            <caption className="pb-1 text-left text-xs font-semibold text-ink">{title}</caption>
            <thead>
              <tr className={`${rowClass} text-xs`}>
                <th scope="col" className={thClass}>항목</th>
                <th scope="col" className={thClass}>입력 칸에 적어 둔 메모</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.item} className={rowClass}>
                  <th scope="row" className="px-1 py-1.5 font-semibold text-ink sm:px-2">{r.item}</th>
                  <td className="px-1 py-1.5 sm:px-2">
                    <span className="inline-block min-w-16 rounded border border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-2 py-0.5 font-mono text-xs text-ink">{r.memo || "\u00a0"}</span>
                    {r.problem && <span className="ml-2 text-xs font-semibold" style={{ color: colors.red }}>{r.problem}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      <p aria-live="polite" className="text-xs text-ink-muted">
        {misplaced > 0
          ? `항목의 이름만 고쳐 쓰고 입력 칸은 그 자리에 남기므로, 메모 ${misplaced}개가 다른 항목 옆에 남았다.`
          : "입력 칸이 제 항목을 따라갔다."}
      </p>
    </ExperimentPanel>
  );
}

// ─── 9. SameSite 쿠키 ─────────────────────────────────────────────────

const SAME_SITES: SameSite[] = ["Strict", "Lax", "None"];
const SECURE = ["없음", "있음"] as const;

export function CookieExperiment() {
  const [sameSite, setSameSite] = useState<SameSite>("Lax");
  const [secure, setSecure] = useState<(typeof SECURE)[number]>("있음");
  const cookie = { sameSite, secure: secure === "있음" };
  const stored = cookieStored(cookie);

  return (
    <ExperimentPanel
      title="SameSite에 따라 쿠키를 보내는 요청"
      controls={
        <>
          <PresetButtons label="SameSite" options={SAME_SITES} value={sameSite} onChange={setSameSite} />
          <PresetButtons label="Secure" options={SECURE} value={secure} onChange={setSecure} />
        </>
      }
    >
      <p className="overflow-x-auto whitespace-nowrap rounded-lg bg-[var(--surface-card-2)] px-3 py-2 font-mono text-xs text-ink">
        Set-Cookie: session=a1b2; HttpOnly; SameSite={sameSite}{cookie.secure ? "; Secure" : ""}
      </p>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">요청의 종류별로 쿠키를 보내는지 여부</caption>
        <thead>
          <tr className={`${rowClass} text-xs`}>
            <th scope="col" className={thClass}>브라우저가 보내는 요청</th>
            <th scope="col" className={`${thClass} text-right`}>세션 쿠키</th>
          </tr>
        </thead>
        <tbody>
          {COOKIE_REQUESTS.map((r) => {
            const sent = cookieSent(cookie, r);
            return (
              <tr key={r.name} className={rowClass}>
                <th scope="row" className="px-1 py-2 font-normal text-ink sm:px-2">{r.name}</th>
                <td className="whitespace-nowrap px-1 py-2 text-right font-semibold sm:px-2" style={{ color: sent ? colors.blue : "var(--text-muted)" }}>
                  {sent ? "보낸다" : "보내지 않는다"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p aria-live="polite" className="text-xs text-ink-muted">
        {stored
          ? "주소가 https인 사이트라고 가정했다. 서드파티 쿠키를 막는 브라우저는 SameSite=None이어도 다른 사이트의 요청에 쿠키를 보내지 않는다."
          : "SameSite=None은 Secure와 함께 적어야 한다. 이 쿠키는 저장되지 않으므로 어떤 요청에도 실리지 않는다."}
      </p>
    </ExperimentPanel>
  );
}

// ─── 10. CORS 판정 ─────────────────────────────────────────────────────

const REQUEST_KINDS: Record<string, Pick<CorsCase, "method" | "json">> = {
  GET: { method: "GET", json: false },
  "POST (폼 형식)": { method: "POST", json: false },
  "POST (JSON)": { method: "POST", json: true },
  DELETE: { method: "DELETE", json: false },
};
const KIND_NAMES = Object.keys(REQUEST_KINDS);
const ORIGINS = ["다른 출처", "같은 출처"] as const;
const YES_NO = ["아니요", "예"] as const;
const ALLOW: CorsCase["allowOrigin"][] = ["없음", "*", "이 페이지의 출처"];

function FlowStep({ order, title, state, children }: { order: number; title: string; state: "ok" | "stop" | "skip"; children: ReactNode }) {
  const color = { ok: colors.blue, stop: colors.red, skip: "var(--text-muted)" }[state];
  return (
    <li className="min-w-0 rounded-lg border border-[var(--border-hairline)] p-3" style={{ borderTop: `3px solid ${color}` }}>
      <p className="text-xs font-semibold text-ink">{order}. {title}</p>
      <p className="mt-1 text-sm font-semibold" style={{ color }}>{children}</p>
    </li>
  );
}

export function CorsExperiment() {
  const [origin, setOrigin] = useState<(typeof ORIGINS)[number]>("다른 출처");
  const [kind, setKind] = useState(KIND_NAMES[0]);
  const [credentials, setCredentials] = useState<(typeof YES_NO)[number]>("아니요");
  const [allowOrigin, setAllowOrigin] = useState<CorsCase["allowOrigin"]>("없음");
  const [allowCredentials, setAllowCredentials] = useState<(typeof YES_NO)[number]>("아니요");
  const [allowRest, setAllowRest] = useState<(typeof YES_NO)[number]>("아니요");

  const v = corsVerdict({
    ...REQUEST_KINDS[kind],
    sameOrigin: origin === "같은 출처",
    credentials: credentials === "예",
    allowOrigin,
    allowCredentials: allowCredentials === "예",
    allowRest: allowRest === "예",
  });

  return (
    <ExperimentPanel
      title="브라우저가 CORS를 판정하는 순서"
      controls={
        <>
          <PresetButtons label="요청을 받는 서버" options={ORIGINS} value={origin} onChange={setOrigin} />
          <PresetButtons label="요청" options={KIND_NAMES} value={kind} onChange={setKind} />
          <PresetButtons label="쿠키를 함께 보내는가" options={YES_NO} value={credentials} onChange={setCredentials} />
          <PresetButtons label="Access-Control-Allow-Origin" options={ALLOW} value={allowOrigin} onChange={setAllowOrigin} />
          <PresetButtons label="Allow-Credentials: true" options={YES_NO} value={allowCredentials} onChange={setAllowCredentials} />
          <PresetButtons label="사전 요청이 메서드·헤더를 허락" options={YES_NO} value={allowRest} onChange={setAllowRest} />
        </>
      }
    >
      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <FlowStep order={1} title="사전 요청(OPTIONS)" state={!v.preflight ? "skip" : v.sent ? "ok" : "stop"}>
          {!v.preflight ? "보내지 않는다" : v.sent ? "허락받았다" : "거절되었다"}
        </FlowStep>
        <FlowStep order={2} title="본 요청" state={v.sent ? "ok" : "stop"}>{v.sent ? "서버에 도착한다" : "보내지 않는다"}</FlowStep>
        <FlowStep order={3} title="스크립트가 응답을" state={v.readable ? "ok" : "stop"}>{v.readable ? "읽을 수 있다" : "읽지 못한다"}</FlowStep>
      </ol>
      <p aria-live="polite" className="text-sm text-ink-secondary">{v.reason}</p>
    </ExperimentPanel>
  );
}
