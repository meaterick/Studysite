"use client";

import { useState, type ReactNode } from "react";
import DiagramFrame, { NARROW, card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { CodeLines, ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider, StepButtons, rowClass, thClass } from "./controls";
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
  const tick = [50, 100, 200, 500].find((t) => end / t <= 5) ?? 500;
  const max = Math.ceil(end / tick) * tick;
  const x = linear(0, max, 72, 322);
  const top = 26;
  const rowH = 22;
  const bottom = top + load.steps.length * rowH;

  return (
    <DiagramFrame
      title="주소를 입력한 뒤 첫 화면까지의 시간"
      viewBox={`0 0 336 ${bottom + 24}`}
      {...NARROW}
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
              ["버튼이 동작", `${fmt(load.ready)} ms`],
            ]}
          />
        </div>
      }
      caption="서버가 HTML을 만드는 데 50 ms가 걸리고, CSS와 JavaScript를 받는 데는 왕복 시간 외에 각각 10 ms와 100 ms가 더 걸린다고 가정했다. 두 파일은 HTML이 도착한 뒤 동시에 요청한다. 1 ms는 1,000분의 1초다."
    >
      {Array.from({ length: max / tick + 1 }, (_, i) => i * tick).map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={top - 6} x2={x(t)} y2={bottom + 3} stroke={gridline} />
          <text x={x(t)} y={bottom + 16} textAnchor="middle" fontSize="9.5" fontFamily={mono} fill={inkMuted}>{t}</text>
        </g>
      ))}
      {load.steps.map((s, i) => {
        const y = top + i * rowH;
        const color = s.name === "HTML" ? colors.blue : s.name === "CSS" ? colors.violet : s.name === "JavaScript" || s.name === "스크립트 실행" ? colors.orange : inkMuted;
        return (
          <g key={s.name}>
            <text x="66" y={y + 14} textAnchor="end" fontSize="10" fill={ink}>{s.name}</text>
            <rect x={x(s.start)} y={y + 4} width={Math.max(1.5, x(s.end) - x(s.start))} height="13" rx="3" fill={color} />
          </g>
        );
      })}
      <line x1={x(load.firstPaint)} y1={top - 8} x2={x(load.firstPaint)} y2={bottom + 3} stroke={colors.green} strokeWidth="2" strokeDasharray="5 3" />
      <text x={x(load.firstPaint)} y={top - 13} textAnchor={x(load.firstPaint) > 280 ? "end" : "middle"} fontSize="10.5" fontWeight="700" fill={colors.green}>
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
  // 가장 넓은 420px도 들어오도록 줄여 그린다.
  const scale = 0.74;
  const left = 12;
  const boxY = 34;
  const edge = border * scale;
  const inset = (border + padding) * scale;
  const boxW = box * scale;
  const contentH = 34;
  const boxH = contentH + 2 * inset;
  const parentH = boxH + 20;

  return (
    <DiagramFrame
      title="width, padding, border와 요소의 너비"
      viewBox={`0 0 336 ${boxY + parentH + 28}`}
      {...NARROW}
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
              ["부모 너비(300px)", over > 0 ? `${over}px 넘침` : "넘치지 않음"],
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
      <rect x={left} y={boxY - 10} width={PARENT_WIDTH * scale} height={parentH} fill="none" stroke={inkMuted} strokeDasharray="5 4" />
      <text x={left} y={boxY - 17} fontSize="10" fill={inkMuted}>부모 요소 300px</text>
      <rect x={left} y={boxY} width={boxW} height={boxH} fill={colors.orange} />
      <rect x={left + edge} y={boxY + edge} width={boxW - 2 * edge} height={boxH - 2 * edge} fill={cardBg} />
      <rect x={left + edge} y={boxY + edge} width={boxW - 2 * edge} height={boxH - 2 * edge} fill={colors.aqua} opacity="0.35" />
      <rect x={left + inset} y={boxY + inset} width={content * scale} height={contentH} fill={cardBg} stroke={colors.blue} strokeWidth="1.5" />
      <text x={left + boxW / 2} y={boxY + boxH / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>내용 {content}px</text>
      <line x1={left} y1={boxY + parentH} x2={left + boxW} y2={boxY + parentH} stroke={over > 0 ? colors.red : inkSecondary} strokeWidth="1.5" />
      {[left, left + boxW].map((x) => (
        <line key={x} x1={x} y1={boxY + parentH - 5} x2={x} y2={boxY + parentH + 5} stroke={over > 0 ? colors.red : inkSecondary} strokeWidth="1.5" />
      ))}
      <text x={box < 180 ? left : left + boxW / 2} y={boxY + parentH + 18} textAnchor={box < 180 ? "start" : "middle"} fontSize="10.5" fontWeight="700" fill={over > 0 ? colors.red : ink}>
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
  // 가장 넓은 600px도 들어오도록 줄여 그린다.
  const scale = 0.52;
  const x = (px: number) => 12 + px * scale;
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0) + gap * i);

  return (
    <DiagramFrame
      title="flex 값과 요소의 너비"
      viewBox="0 0 336 116"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="컨테이너의 너비" min={200} max={600} step={20} value={container} onChange={setContainer} format={(v) => `${v}px`} />
            <PresetButtons label="gap" options={GAPS} value={gap} onChange={setGap} formatLabel={(v) => `${v}px`} />
            <PresetButtons label="요소의 flex 값" options={FLEX_NAMES} value={preset} onChange={setPreset} />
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
      caption="내용의 너비는 A 80px, B 120px, C 160px이다. 남는 너비는 flex-grow의 비율로 나누어 각 요소에 더하고, 모자란 너비는 flex-shrink와 기준 너비를 곱한 값의 비율로 나누어 뺀다. 요소가 내용보다 좁아질 수 있도록 min-width: 0을 지정했다고 가정했다."
    >
      <rect x={x(0)} y="22" width={container * scale} height="66" fill="none" stroke={inkMuted} strokeDasharray="5 4" />
      <text x={x(0)} y="15" fontSize="10" fill={inkMuted}>컨테이너 {container}px</text>
      {widths.map((w, i) => (
        <g key={i}>
          <rect x={x(starts[i])} y="31" width={Math.max(0, w) * scale} height="48" rx="4" fill={FLEX_COLORS[i]} />
          <text x={x(starts[i] + w / 2)} y="52" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff">{"ABC"[i]}</text>
          <text x={x(starts[i] + w / 2)} y="68" textAnchor="middle" fontSize="10" fontFamily={mono} fill="#ffffff">{fmt(w)}</text>
        </g>
      ))}
      <text x={x(0)} y="106" fontSize="10.5" fontFamily={mono} fill={inkSecondary}>flex: {FLEX_PRESETS[preset].flex}</text>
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
  const rowY = (i: number) => 8 + i * 76;
  const personY = (id: number) => rowY(people.findIndex((o) => o.id === id));
  const arrayY = (id: number) => rowY(arrays.findIndex((o) => o.id === id));

  return (
    <DiagramFrame
      title="변수, 객체, 배열을 잇는 참조"
      viewBox="0 0 336 148"
      {...NARROW}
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
      caption="화살표는 참조를 나타낸다. 화살표 두 개가 같은 객체나 배열을 가리키면, 한쪽에서 변경한 내용을 다른 쪽에서도 읽게 된다."
    >
      <defs>
        <marker id="web-ref-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={inkSecondary} />
        </marker>
      </defs>
      {now.vars.map((v, i) => {
        const y = 35 + i * 76;
        return (
          <g key={v.name}>
            <circle cx="20" cy={y} r="14" fill={colors.blue} />
            <text x="20" y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily={mono} fill="#ffffff">{v.name}</text>
            <line x1="36" y1={y} x2="72" y2={personY(v.id) + 27} stroke={inkSecondary} strokeWidth="1.5" markerEnd="url(#web-ref-arr)" />
          </g>
        );
      })}
      {people.map((o) => {
        const y = personY(o.id);
        return (
          <g key={o.id}>
            <rect x="75" y={y} width="106" height="54" rx="7" fill={card2Bg} stroke={colors.orange} strokeWidth="1.4" />
            {o.fields.map((f, i) => (
              <g key={f.name}>
                <text x="84" y={y + 22 + i * 20} fontSize="10.5" fontFamily={mono} fill={ink}>
                  {f.name}: {f.text ?? ""}
                </text>
                {f.ref !== undefined && (
                  <>
                    <circle cx="132" cy={y + 18.5 + i * 20} r="3" fill={inkSecondary} />
                    <line x1="132" y1={y + 18.5 + i * 20} x2="221" y2={arrayY(f.ref) + 27} stroke={inkSecondary} strokeWidth="1.5" markerEnd="url(#web-ref-arr)" />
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
            <rect x="224" y={y + 10} width="106" height="34" rx="7" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.4" />
            <text x="233" y={y + 31} fontSize="10.5" fontFamily={mono} fill={ink}>[{o.fields.map((f) => f.text).join(", ")}]</text>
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
  body: { x: 4, y: 4, w: 328, h: 172, label: "body" },
  ul: { x: 16, y: 32, w: 304, h: 132, label: "ul#todos" },
  li: { x: 28, y: 60, w: 280, h: 92, label: 'li (data-id="3")' },
  span: { x: 40, y: 94, w: 122, h: 42, label: "span 책 읽기" },
  button: { x: 174, y: 94, w: 122, h: 42, label: "button 삭제" },
};

export function EventBubblingExperiment() {
  const [target, setTarget] = useState<BubbleNode>("button");
  const [stop, setStop] = useState<(typeof STOPS)[number]>("없음");

  const path = bubblePath(target, stop === "없음" ? null : stop);
  const found = closestNode(target, "li");

  return (
    <DiagramFrame
      title="누른 요소에서 부모로 전달되는 이벤트"
      viewBox="0 0 336 180"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="누른 요소" options={TARGETS} value={target} onChange={setTarget} />
            <PresetButtons label="stopPropagation()을 호출하는 요소" options={STOPS} value={stop} onChange={setStop} />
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
      caption="번호는 click 이벤트 리스너가 실행되는 순서다. event.target은 어느 리스너에서 읽어도 실제로 누른 요소이고, event.currentTarget은 현재 실행 중인 리스너가 등록된 요소다."
    >
      {(Object.keys(BUBBLE_PARENT) as BubbleNode[]).reverse().map((node) => {
        const b = NODE_BOX[node];
        const order = path.indexOf(node);
        const on = order >= 0;
        const leaf = node === "span" || node === "button";
        return (
          <g key={node}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill={leaf || node === "ul" ? cardBg : card2Bg} stroke={on ? colors.orange : gridline} strokeWidth={on ? 2.4 : 1.4} />
            <text x={b.x + 9} y={leaf ? b.y + 25 : b.y + 18} fontSize="11" fontFamily={mono} fontWeight={node === target ? 700 : 500} fill={ink}>{b.label}</text>
            {on && (
              <g>
                <circle cx={b.x + b.w - 14} cy={leaf ? b.y + 21 : b.y + 14} r="9" fill={colors.orange} />
                <text x={b.x + b.w - 14} y={(leaf ? b.y + 21 : b.y + 14) + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">{order + 1}</text>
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
      title="호출 스택과 두 개의 큐"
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
  const x = linear(0, max, 46, 322);
  const bottom = 10 + rows.length * 23;

  return (
    <DiagramFrame
      title="요청 여섯 개를 보내는 순서와 걸리는 시간"
      viewBox={`0 0 336 ${bottom + 22}`}
      {...NARROW}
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
      caption="앞 요청의 결과가 필요하지 않은 요청은 앞 요청이 끝나기를 기다리지 않고 함께 보낼 수 있다. 동시에 보내는 요청의 수를 줄이면 서버의 부하는 줄지만 전체 시간은 길어질 수 있다."
    >
      {Array.from({ length: max / 500 + 1 }, (_, i) => i * 500).map((t) => (
        <g key={t}>
          <line x1={x(t)} y1="4" x2={x(t)} y2={bottom + 2} stroke={gridline} />
          <text x={x(t)} y={bottom + 15} textAnchor="middle" fontSize="9.5" fontFamily={mono} fill={inkMuted}>{t}</text>
        </g>
      ))}
      {rows.map((r, i) => (
        <g key={i}>
          <text x="40" y={23 + i * 23} textAnchor="end" fontSize="10" fill={ink}>요청 {i + 1}</text>
          <rect x={x(r.start)} y={12 + i * 23} width={x(r.end) - x(r.start)} height="15" rx="3" fill={durations[i] > 1000 ? colors.orange : colors.blue} />
          <text x={x(r.start) + 3} y={23 + i * 23} fontSize="9.5" fontFamily={mono} fill="#ffffff">{durations[i]}</text>
        </g>
      ))}
      <line x1={x(total)} y1="4" x2={x(total)} y2={bottom + 2} stroke={colors.green} strokeWidth="2" strokeDasharray="5 3" />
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
    return { item, memo, problem: memo === own ? "" : memo ? "다른 항목의 메모" : "메모가 사라짐" };
  });
  const misplaced = after.filter((r) => r.problem && r.memo).length;

  return (
    <ExperimentPanel
      title="목록이 바뀔 때 재사용하는 요소"
      controls={
        <>
          <PresetButtons label="목록의 변경 내용" options={CHANGE_NAMES} value={change} onChange={setChange} />
          <PresetButtons label="비교하는 방법" options={COMPARE} value={mode} onChange={setMode} />
        </>
      }
    >
      <Measurements
        values={[
          ["새로 만든 요소", `${count.created}개`],
          ["제거한 요소", `${count.removed}개`],
          ["텍스트를 고친 요소", `${count.updated}개`],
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
                <th scope="col" className={thClass}>입력 칸에 작성한 메모</th>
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
          ? `같은 위치의 요소를 재사용하면서 항목의 이름만 고치고 입력 칸은 그대로 두었으므로, 메모 ${misplaced}개가 다른 항목 옆에 남았다.`
          : "메모가 모두 원래 항목 옆에 있다."}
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
        <caption className="sr-only">요청 종류별 쿠키 전송 여부</caption>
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
          ? "사이트의 주소가 https로 시작한다고 가정했다. 다른 사이트에서 이미지나 fetch로 요청할 때 보내는 쿠키(서드파티 쿠키)를 차단하는 브라우저는 SameSite=None이어도 이 쿠키를 보내지 않는다."
          : "SameSite=None은 Secure와 함께 지정해야 한다. Secure가 없으면 브라우저가 쿠키를 저장하지 않으므로 어떤 요청에도 쿠키가 포함되지 않는다."}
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
      title="브라우저가 CORS를 검사하는 순서"
      controls={
        <>
          <PresetButtons label="요청을 받는 서버" options={ORIGINS} value={origin} onChange={setOrigin} />
          <PresetButtons label="요청" options={KIND_NAMES} value={kind} onChange={setKind} />
          <PresetButtons label="쿠키를 함께 보내는가" options={YES_NO} value={credentials} onChange={setCredentials} />
          <PresetButtons label="Access-Control-Allow-Origin" options={ALLOW} value={allowOrigin} onChange={setAllowOrigin} />
          <PresetButtons label="Allow-Credentials: true" options={YES_NO} value={allowCredentials} onChange={setAllowCredentials} />
          <PresetButtons label="사전 요청에서 메서드·헤더 허용" options={YES_NO} value={allowRest} onChange={setAllowRest} />
        </>
      }
    >
      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <FlowStep order={1} title="사전 요청(OPTIONS)" state={!v.preflight ? "skip" : v.sent ? "ok" : "stop"}>
          {!v.preflight ? "보내지 않는다" : v.sent ? "허용되었다" : "거부되었다"}
        </FlowStep>
        <FlowStep order={2} title="본 요청" state={v.sent ? "ok" : "stop"}>{v.sent ? "서버에 도착한다" : "보내지 않는다"}</FlowStep>
        <FlowStep order={3} title="스크립트가 응답을" state={v.readable ? "ok" : "stop"}>{v.readable ? "읽을 수 있다" : "읽지 못한다"}</FlowStep>
      </ol>
      <p aria-live="polite" className="text-sm text-ink-secondary">{v.reason}</p>
    </ExperimentPanel>
  );
}
