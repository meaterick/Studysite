"use client";

import { useState } from "react";
import DiagramFrame, { NARROW, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { CodeLines, ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider, rowClass, thClass } from "./controls";
import {
  BACKGROUNDS,
  CASCADE_SELECTORS,
  EASINGS,
  IMAGE_CANDIDATES,
  TEXT_COLORS,
  compareDeclarations,
  contrastRatio,
  easingProgress,
  formBody,
  formFields,
  gridTracks,
  hslToRgb,
  paintOrder,
  pickImage,
  resolveSteps,
  type CascadeLayer,
  type CascadeSelector,
  type Declaration,
  type FieldLock,
} from "./htmlCssSimulations";

const fmt = (value: number, digits = 0) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: digits }).format(value);

const cellClass = "px-1 py-2 align-top sm:px-2";

// ─── 1. 상대 경로 ─────────────────────────────────────────────────────

const ORIGIN = "https://shop.example";
const PAGES = ["/guide/start.html", "/guide/", "/guide"] as const;
const HREFS = ["delivery.html", "img/box.png", "../index.html", "../../img/logo.png", "/cart", "?page=2", "#faq"] as const;

export function UrlResolveExperiment() {
  const [page, setPage] = useState<(typeof PAGES)[number]>("/guide/start.html");
  const [href, setHref] = useState<(typeof HREFS)[number]>("delivery.html");
  const { steps, result } = resolveSteps(ORIGIN, page, href);

  return (
    <ExperimentPanel
      title="상대 경로가 가리키는 주소"
      controls={
        <>
          <div className="basis-full">
            <PresetButtons label="지금 주소의 경로" options={PAGES} value={page} onChange={setPage} />
          </div>
          <div className="basis-full">
            <PresetButtons label="링크의 href 값" options={HREFS} value={href} onChange={setHref} />
          </div>
        </>
      }
    >
      <table className="w-full text-left text-sm">
        <caption className="sr-only">상대 경로를 절대 주소로 바꾸는 단계</caption>
        <thead>
          <tr className={`${rowClass} text-xs`}>
            <th scope="col" className={thClass}>단계</th>
            <th scope="col" className={thClass}>경로</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={s.name} className={rowClass}>
              <th scope="row" className={`${cellClass} whitespace-nowrap font-normal text-ink`}>{i + 1}. {s.name}</th>
              <td className={cellClass}>
                <code className="font-mono text-ink [overflow-wrap:anywhere]">{s.path}</code>
                <span className="mt-0.5 block text-xs text-ink-muted">{s.note}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Measurements values={[["가리키는 주소", result]]} />
    </ExperimentPanel>
  );
}

// ─── 2. 이미지 후보 고르기 ──────────────────────────────────────────────

const RATIOS = [1, 2, 3] as const;
const SIZES = ["지정함", "지정 안 함"] as const;

export function SrcsetExperiment() {
  const [viewport, setViewport] = useState(1280);
  const [dpr, setDpr] = useState<(typeof RATIOS)[number]>(1);
  const [sizes, setSizes] = useState<(typeof SIZES)[number]>("지정함");
  const { shown, needed, chosen } = pickImage({ viewport, dpr, sizes: sizes === "지정함" });

  const max = Math.max(1300, needed * 1.06);
  const x = linear(0, max, 42, 322);
  const top = 34;
  const rowH = 32;
  const bottom = top + IMAGE_CANDIDATES.length * rowH;
  const tick = [200, 500, 1000].find((t) => max / t <= 7) ?? 1000;

  return (
    <DiagramFrame
      title="브라우저가 고르는 이미지"
      viewBox={`0 0 336 ${bottom + 32}`}
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="화면 너비" min={320} max={1440} step={10} value={viewport} onChange={setViewport} format={(v) => `${fmt(v)} px`} />
            <PresetButtons label="배율(DPR)" options={RATIOS} value={dpr} onChange={setDpr} />
            <PresetButtons label="sizes" options={SIZES} value={sizes} onChange={setSizes} />
          </ControlRow>
          <Measurements
            values={[
              ["보일 너비", `${fmt(shown)} px`],
              ["필요한 픽셀", `${fmt(shown)} × ${dpr} = ${fmt(needed)}`],
              ["고른 파일", chosen.file],
              ["받는 양", `${chosen.kb} KB`],
            ]}
          />
        </div>
      }
      caption={"후보는 srcset=\"cup-400.jpg 400w, cup-800.jpg 800w, cup-1200.jpg 1200w\"의 세 파일이고, w 앞의 수는 파일의 가로 픽셀 수다. sizes를 지정할 때의 값은 \"(min-width: 700px) 340px, 100vw\"이고, 지정하지 않으면 100vw로 계산한다. 필요한 픽셀 이상인 파일 가운데 가장 작은 것을 고르고, 모두 모자라면 가장 큰 파일을 고른다고 가정했다."}
    >
      {Array.from({ length: Math.floor(max / tick) + 1 }, (_, i) => i * tick).map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={top - 6} x2={x(t)} y2={bottom} stroke={gridline} />
          <text x={x(t)} y={bottom + 14} textAnchor="middle" fontSize="9.5" fontFamily={mono} fill={inkMuted}>{fmt(t)}</text>
        </g>
      ))}
      <text x={x(max)} y={bottom + 28} textAnchor="end" fontSize="9.5" fill={inkMuted}>가로 픽셀 수</text>
      {IMAGE_CANDIDATES.map((c, i) => (
        <g key={c.file}>
          <text x="37" y={top + i * rowH + 17} textAnchor="end" fontSize="10" fontFamily={mono} fontWeight={c === chosen ? 700 : 400} fill={c === chosen ? ink : inkSecondary}>{c.width}w</text>
          <rect x={x(0)} y={top + i * rowH + 4} width={x(c.width) - x(0)} height="19" rx="3" fill={c === chosen ? colors.blue : gridline} />
        </g>
      ))}
      <line x1={x(needed)} y1={top - 8} x2={x(needed)} y2={bottom} stroke={colors.orange} strokeWidth="2" strokeDasharray="5 3" />
      {/* 막대가 짧으면 글을 막대의 오른쪽에 적는다. */}
      {IMAGE_CANDIDATES.map((c, i) => {
        const inside = x(c.width) - x(0) > 150;
        return (
          <text key={c.file} x={inside ? x(0) + 6 : x(c.width) + 6} y={top + i * rowH + 17} fontSize="10" fill={c !== chosen ? inkSecondary : inside ? "#fff" : ink} fontWeight={c === chosen ? 600 : 400} stroke={inside ? "none" : cardBg} strokeWidth="4" paintOrder="stroke">
            {c.kb} KB{c === chosen ? " · 고른 파일" : ""}
          </text>
        );
      })}
      <text x={x(needed)} y={top - 13} textAnchor={x(needed) > 280 ? "end" : x(needed) < 90 ? "start" : "middle"} fontSize="10.5" fontWeight="700" fill={colors.orange}>필요한 픽셀 {fmt(needed)}</text>
    </DiagramFrame>
  );
}

// ─── 3. 폼이 보내는 값 ─────────────────────────────────────────────────

const USERS = ["민지", "김 민지", "Kim"] as const;
const CHECKED = ["끔", "켬"] as const;
const VALUE_ATTR = ["없음", 'value="yes"'] as const;
const LOCKS: FieldLock[] = ["없음", "readonly", "disabled"];

export function FormDataExperiment() {
  const [user, setUser] = useState<(typeof USERS)[number]>("민지");
  const [gift, setGift] = useState<(typeof CHECKED)[number]>("끔");
  const [giftValue, setGiftValue] = useState<(typeof VALUE_ATTR)[number]>("없음");
  const [lock, setLock] = useState<FieldLock>("없음");
  const fields = formFields({ user, gift: gift === "켬", giftValue: giftValue !== "없음", lock });

  return (
    <ExperimentPanel
      title="폼이 보내는 값"
      controls={
        <>
          <PresetButtons label="이름 칸의 입력값" options={USERS} value={user} onChange={setUser} />
          <PresetButtons label="선물 포장" options={CHECKED} value={gift} onChange={setGift} />
          <PresetButtons label="선물 포장의 value 속성" options={VALUE_ATTR} value={giftValue} onChange={setGiftValue} />
          <PresetButtons label="회원 등급에 더한 속성" options={LOCKS} value={lock} onChange={setLock} />
        </>
      }
    >
      <table className="w-full text-left text-sm">
        <caption className="sr-only">입력 칸마다 보내는 이름과 값</caption>
        <thead>
          <tr className={`${rowClass} text-xs`}>
            <th scope="col" className={thClass}>입력 칸</th>
            <th scope="col" className={`${thClass} text-right`}>보내는 것</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((f) => (
            <tr key={f.label} className={rowClass}>
              <th scope="row" className={`${cellClass} font-normal text-ink`}>
                {f.label}
                <code className="mt-0.5 block font-mono text-[11px] text-ink-muted [overflow-wrap:anywhere]">{f.html}</code>
              </th>
              <td className={`${cellClass} text-right`}>
                <span className="whitespace-nowrap font-mono font-semibold" style={{ color: f.sent ? colors.blue : "var(--text-muted)" }}>{f.sent ? `${f.name}=${f.value}` : "보내지 않는다"}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{f.note}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        <p className="text-xs text-ink-muted">요청에 포함된 문자열</p>
        <p className="mt-1 rounded-lg bg-[var(--surface-card-2)] px-3 py-2 font-mono text-xs leading-5 text-ink [overflow-wrap:anywhere]">{formBody(fields)}</p>
      </div>
    </ExperimentPanel>
  );
}

// ─── 4. 명도와 대비 ───────────────────────────────────────────────────

const LIMITS = [
  { value: 4.5, label: "본문 4.5" },
  { value: 3, label: "큰 글자 3" },
];

export function ContrastExperiment() {
  const [backgroundName, setBackground] = useState(BACKGROUNDS[0].name);
  const [family, setFamily] = useState<(typeof TEXT_COLORS)[number]["name"]>("회색");
  const [lightness, setLightness] = useState(50);
  const background = BACKGROUNDS.find((b) => b.name === backgroundName)!;
  const { hue, saturation } = TEXT_COLORS.find((c) => c.name === family)!;
  const ratioAt = (l: number) => contrastRatio(hslToRgb(hue, saturation, l), background.color);
  const ratio = ratioAt(lightness);
  const text = `rgb(${hslToRgb(hue, saturation, lightness).join(" ")})`;

  // 대비는 1에서 21까지라 로그 눈금으로 그린다.
  const x = linear(0, 100, 30, 324);
  const y = (r: number) => linear(0, Math.log(21), 162, 12)(Math.log(r));
  const curve = Array.from({ length: 101 }, (_, l) => `${x(l).toFixed(1)},${y(ratioAt(l)).toFixed(1)}`).join(" ");

  return (
    <DiagramFrame
      title="글자색의 명도와 대비"
      viewBox="0 0 336 194"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="바탕" options={BACKGROUNDS.map((b) => b.name)} value={backgroundName} onChange={setBackground} />
            <PresetButtons label="글자색의 계열" options={TEXT_COLORS.map((c) => c.name)} value={family} onChange={setFamily} />
            <Slider label="명도" min={0} max={100} step={1} value={lightness} onChange={setLightness} format={(v) => `${v}%`} />
          </ControlRow>
          <Measurements
            values={[
              ["글자색", `hsl(${hue} ${saturation}% ${lightness}%)`],
              ["대비", ratio.toFixed(2)],
              ["본문 기준 4.5", ratio >= 4.5 ? "넘는다" : "모자란다"],
              ["큰 글자 기준 3", ratio >= 3 ? "넘는다" : "모자란다"],
            ]}
          />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 rounded-lg border border-[var(--border-hairline)] px-4 py-3" style={{ background: background.css, color: text }}>
            <span className="text-2xl font-bold">큰 글자 24px</span>
            <span>본문 글자는 16px다.</span>
            <span className="rounded-md border-[1.5px] px-3 py-1 text-sm" style={{ borderColor: text }}>입력 칸의 테두리</span>
          </div>
        </div>
      }
      caption="곡선은 선택한 계열의 명도를 0%에서 100%까지 바꿀 때 글자색과 바탕의 대비다. 세로축은 같은 간격이 같은 배수를 나타내는 로그 눈금이다. 곡선 위의 상자는 선택한 색을 실제로 칠한 것이다."
    >
      {[1, 2, 3, 4.5, 7, 21].map((r) => (
        <text key={r} x="24" y={y(r) + 3.5} textAnchor="end" fontSize="9.5" fontFamily={mono} fill={inkMuted}>{r}</text>
      ))}
      {[0, 25, 50, 75, 100].map((l) => (
        <g key={l}>
          <line x1={x(l)} y1={y(21)} x2={x(l)} y2={y(1)} stroke={gridline} />
          <text x={x(l)} y={y(1) + 14} textAnchor={l === 100 ? "end" : "middle"} fontSize="9.5" fontFamily={mono} fill={inkMuted}>{l}%</text>
        </g>
      ))}
      <text x={x(100)} y={y(1) + 28} textAnchor="end" fontSize="9.5" fill={inkMuted}>명도</text>
      {LIMITS.map((limit) => (
        <g key={limit.value}>
          <line x1={x(0)} y1={y(limit.value)} x2={x(100)} y2={y(limit.value)} stroke={inkSecondary} strokeDasharray="4 3" />
          <text x={backgroundName === "흰색" ? x(100) : x(0) + 4} y={y(limit.value) - 4} textAnchor={backgroundName === "흰색" ? "end" : "start"} fontSize="10" fill={inkSecondary}>{limit.label}</text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={colors.blue} strokeWidth="2.5" />
      <circle cx={x(lightness)} cy={y(ratio)} r="5.5" fill={colors.orange} stroke="var(--surface-card)" strokeWidth="2" />
    </DiagramFrame>
  );
}

// ─── 5. 겹친 선언 ─────────────────────────────────────────────────────

const LAYERS: CascadeLayer[] = ["밖", "lib", "app"];
const IMPORTANT = ["없음", "!important"] as const;
const RULE_SELECTORS = CASCADE_SELECTORS.map((s) => s.text).filter((s) => s !== "style 속성");

function declarationCode({ selector, layer, important }: Declaration, color: string) {
  const declaration = `color: ${color}${important ? " !important" : ""}`;
  if (selector === "style 속성") return `<h2 class="title" style="${declaration}">`;
  const rule = `${selector} { ${declaration}; }`;
  return layer === "밖" ? rule : `@layer ${layer} { ${rule} }`;
}

function DeclarationControls({ name, value, onChange, selectors }: { name: string; value: Declaration; onChange: (next: Declaration) => void; selectors: readonly CascadeSelector[] }) {
  return (
    <fieldset className="min-w-0 flex-1 basis-[260px] space-y-3">
      <legend className="mb-2 text-sm font-semibold text-ink">{name}</legend>
      <PresetButtons label="선택자" options={selectors} value={value.selector} onChange={(selector) => onChange({ ...value, selector })} />
      <PresetButtons label="레이어" options={LAYERS} value={value.layer} onChange={(layer) => onChange({ ...value, layer })} />
      <PresetButtons label="!important" options={IMPORTANT} value={IMPORTANT[Number(value.important)]} onChange={(v) => onChange({ ...value, important: v !== "없음" })} />
    </fieldset>
  );
}

export function CascadeExperiment() {
  const [a, setA] = useState<Declaration>({ selector: "#main .title", layer: "밖", important: false });
  const [b, setB] = useState<Declaration>({ selector: ".title", layer: "밖", important: false });
  const { steps, winner, decidedBy } = compareDeclarations(a, b);

  return (
    <ExperimentPanel
      title="두 선언 가운데 적용되는 쪽"
      controls={
        <>
          <DeclarationControls name="선언 A(먼저 작성)" value={a} onChange={setA} selectors={CASCADE_SELECTORS.map((s) => s.text)} />
          <DeclarationControls name="선언 B(나중에 작성)" value={b} onChange={setB} selectors={RULE_SELECTORS} />
        </>
      }
    >
      <CodeLines label="두 선언의 코드" lines={["@layer lib, app;", declarationCode(a, "teal"), declarationCode(b, "crimson")]} active={winner === "A" ? 1 : 2} />
      <table className="w-full text-left text-sm">
        <caption className="sr-only">두 선언을 비교하는 순서와 결과</caption>
        <thead>
          <tr className={`${rowClass} text-xs`}>
            <th scope="col" className={thClass}>비교</th>
            <th scope="col" className={thClass}>A</th>
            <th scope="col" className={thClass}>B</th>
            <th scope="col" className={thClass}>결과</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={s.name} className={rowClass} style={s.winner === undefined ? { opacity: 0.55 } : undefined}>
              <th scope="row" className={`${cellClass} font-normal text-ink`}>{i + 1}. {s.name}</th>
              <td className={`${cellClass} font-mono text-xs leading-5 text-ink`}>{s.a}</td>
              <td className={`${cellClass} font-mono text-xs leading-5 text-ink`}>{s.b}</td>
              <td className={`${cellClass} ${s.winner ? "font-semibold text-ink" : "text-ink-muted"}`}>
                {s.winner === undefined ? "비교하지 않는다" : s.winner === null ? "같다" : `${s.winner}가 적용된다`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Measurements values={[["결정 기준", decidedBy], ["글자색", winner === "A" ? "teal(A)" : "crimson(B)"]]} />
    </ExperimentPanel>
  );
}

// ─── 6. 쌓임 맥락 ─────────────────────────────────────────────────────

const PARENT_Z = ["auto", 1, 3] as const;
const OPACITY = [1, 0.9] as const;
const CHILD_Z = [1, 10, 999] as const;
const SIBLING_Z = 2;

const BOXES = {
  부모: { x: 6, y: 6, width: 206, height: 138, color: colors.blue },
  자식: { x: 78, y: 54, width: 158, height: 72, color: colors.orange },
  "옆 상자": { x: 178, y: 80, width: 152, height: 92, color: colors.aqua },
};

export function StackingExperiment() {
  const [parentZ, setParentZ] = useState<(typeof PARENT_Z)[number]>("auto");
  const [parentOpacity, setParentOpacity] = useState<(typeof OPACITY)[number]>(1);
  const [childZ, setChildZ] = useState<(typeof CHILD_Z)[number]>(1);
  const { order, context } = paintOrder({ parentZ, parentOpacity, childZ, siblingZ: SIBLING_Z });
  const notes = { 부모: `z-index: ${parentZ}`, 자식: `z-index: ${childZ}`, "옆 상자": `z-index: ${SIBLING_Z}` };
  const top = order.at(-1)!;

  return (
    <DiagramFrame
      title="부모의 순서와 자식의 순서"
      viewBox="0 0 336 234"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="부모의 z-index" options={PARENT_Z} value={parentZ} onChange={setParentZ} />
            <PresetButtons label="부모의 opacity" options={OPACITY} value={parentOpacity} onChange={setParentOpacity} />
            <PresetButtons label="자식의 z-index" options={CHILD_Z} value={childZ} onChange={setChildZ} />
          </ControlRow>
          <Measurements
            values={[
              ["부모의 쌓임 맥락", context ? "만든다" : "만들지 않는다"],
              ["옆 상자(2)와 비교하는 값", context ? `부모의 ${parentZ === "auto" ? 0 : parentZ}` : `자식의 ${childZ}`],
              ["겹친 곳의 맨 위", top],
            ]}
          />
        </div>
      }
      caption="세 상자 모두 position을 지정했고, 옆 상자의 z-index는 2다. 아래의 번호는 그려지는 순서이고, 나중에 그린 상자가 위에 보인다."
    >
      {order.map((name) => {
        const b = BOXES[name];
        return (
          <g key={name}>
            <rect x={b.x} y={b.y} width={b.width} height={b.height} rx="8" fill="var(--surface-card)" />
            <rect x={b.x} y={b.y} width={b.width} height={b.height} rx="8" fill={b.color} fillOpacity="0.28" stroke={b.color} strokeWidth="2" />
            <text x={name === "옆 상자" ? b.x + b.width - 10 : b.x + 10} y={name === "옆 상자" ? b.y + b.height - 25 : b.y + 19} textAnchor={name === "옆 상자" ? "end" : "start"} fontSize="12" fontWeight="700" fill={ink}>{name}</text>
            <text x={name === "옆 상자" ? b.x + b.width - 10 : b.x + 10} y={name === "옆 상자" ? b.y + b.height - 10 : b.y + 34} textAnchor={name === "옆 상자" ? "end" : "start"} fontSize="10" fontFamily={mono} fill={inkSecondary}>{notes[name]}</text>
          </g>
        );
      })}
      <text x="6" y="194" fontSize="10.5" fontWeight="700" fill={inkSecondary}>그려지는 순서</text>
      {order.map((name, i) => (
        <g key={name}>
          <rect x={6 + i * 104} y="202" width={i === 2 ? 116 : 96} height="26" rx="6" fill="none" stroke={i === 2 ? BOXES[name].color : gridline} strokeWidth={i === 2 ? 2 : 1} />
          <text x={15 + i * 104} y="219" fontSize="11" fill={ink} fontWeight={i === 2 ? 700 : 400}>{i + 1}. {name}</text>
          {i === 2 && <text x="321" y="219" textAnchor="end" fontSize="10" fill={inkMuted}>맨 위</text>}
        </g>
      ))}
    </DiagramFrame>
  );
}

// ─── 7. 격자의 열 ─────────────────────────────────────────────────────

const FITS = ["auto-fill", "auto-fit"] as const;

export function GridTracksExperiment() {
  const [width, setWidth] = useState(900);
  const [min, setMin] = useState(200);
  const [gap, setGap] = useState(20);
  const [items, setItems] = useState(2);
  const [mode, setMode] = useState<(typeof FITS)[number]>("auto-fill");
  const { columns, track, rows, overflow } = gridTracks({ width, min, gap, items, fit: mode === "auto-fit" });

  const scale = 320 / 1000;
  const x = (v: number) => 8 + v * scale;
  const rowH = 30;
  const top = 30;
  // 줄이 바뀔 때마다 그림의 높이가 달라지지 않게 가장 많은 줄의 자리를 잡아 둔다.
  const shownRows = Math.min(rows, 4);

  return (
    <DiagramFrame
      title="열의 수와 열의 너비"
      viewBox={`0 0 336 ${top + 4 * rowH + 20}`}
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="부모의 너비" min={240} max={1000} step={10} value={width} onChange={setWidth} format={(v) => `${fmt(v)} px`} />
            <Slider label="열의 최소 너비" min={120} max={300} step={10} value={min} onChange={setMin} format={(v) => `${v} px`} />
            <Slider label="간격" min={0} max={40} step={5} value={gap} onChange={setGap} format={(v) => `${v} px`} />
            <Slider label="항목의 수" min={1} max={8} step={1} value={items} onChange={setItems} format={(v) => `${v}개`} />
            <PresetButtons label="열을 만드는 방법" options={FITS} value={mode} onChange={setMode} />
          </ControlRow>
          <Measurements
            values={[
              ["열의 수", `${columns}`],
              ["열의 너비", `${fmt(track, 1)} px`],
              ["부모를 넘는 너비", overflow > 0 ? `${fmt(overflow, 1)} px` : "없음"],
            ]}
          />
        </div>
      }
      caption="점선은 부모의 너비이고, 색이 없는 셀은 항목이 없는 열이다. 항목은 네 행까지만 그린다."
    >
      <rect x={x(0)} y={top - 7} width={width * scale} height={shownRows * rowH + 7} fill="none" stroke={colors.orange} strokeWidth="1.5" strokeDasharray="5 3" />
      <text x={x(0)} y={top - 14} fontSize="10.5" fontWeight="700" fill={colors.orange}>부모 {fmt(width)} px</text>
      {Array.from({ length: shownRows * columns }, (_, i) => {
        const left = x((i % columns) * (track + gap));
        const y = top + Math.floor(i / columns) * rowH;
        const filled = i < items;
        return (
          <g key={i}>
            <rect x={left} y={y} width={track * scale} height={rowH - 7} rx="3" fill={filled ? colors.blue : "none"} fillOpacity={filled ? 0.85 : 1} stroke={filled ? colors.blue : inkMuted} strokeOpacity={filled ? 1 : 0.7} strokeDasharray={filled ? undefined : "3 3"} />
            {filled && <text x={left + (track * scale) / 2} y={y + 15.5} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">{i + 1}</text>}
          </g>
        );
      })}
      <text x="8" y={top + 4 * rowH + 13} fontSize="10" fontFamily={mono} fill={inkMuted}>repeat({mode}, minmax({min}px, 1fr))</text>
    </DiagramFrame>
  );
}

// ─── 8. 시간 곡선 ─────────────────────────────────────────────────────

export function EasingExperiment() {
  const [name, setName] = useState<(typeof EASINGS)[number]["name"]>("linear");
  const [percent, setPercent] = useState(50);
  const { points } = EASINGS.find((e) => e.name === name)!;
  const progress = easingProgress(points, percent / 100);

  const x = linear(0, 100, 36, 322);
  const y = linear(0, 100, 148, 20);
  const curve = (p: readonly [number, number, number, number]) => Array.from({ length: 51 }, (_, i) => `${x(i * 2).toFixed(1)},${y(easingProgress(p, i / 50) * 100).toFixed(1)}`).join(" ");
  const track = linear(0, 1, 8, 308);

  return (
    <DiagramFrame
      title="시간에 따라 움직인 거리"
      viewBox="0 0 336 228"
      {...NARROW}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="시간 함수" options={EASINGS.map((e) => e.name)} value={name} onChange={setName} />
            <Slider label="지난 시간" min={0} max={100} step={5} value={percent} onChange={setPercent} format={(v) => `${v}%`} />
          </ControlRow>
          <Measurements
            values={[
              ["움직인 거리", `${fmt(progress * 100, 1)}%`],
              ["같은 값의 다른 표기", `cubic-bezier(${points.join(", ")})`],
            ]}
          />
        </div>
      }
      caption="위쪽 그래프는 지난 시간(가로)과 움직인 거리(세로)의 관계이고, 옅은 점선은 속도가 일정한 linear다. 아래쪽은 전체 시간의 10%가 지날 때마다 상자의 위치를 표시한 것이다. 간격이 넓은 구간에서 빠르게 움직인다. '같은 값의 다른 표기'는 선택한 시간 함수를 숫자 네 개로 나타낸 CSS 표기다."
    >
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={y(0)} x2={x(v)} y2={y(100)} stroke={gridline} />
          <line x1={x(0)} y1={y(v)} x2={x(100)} y2={y(v)} stroke={gridline} />
          <text x={x(v)} y={y(0) + 13} textAnchor={v === 100 ? "end" : "middle"} fontSize="9.5" fontFamily={mono} fill={inkMuted}>{v}%</text>
          <text x={x(0) - 5} y={y(v) + 3.5} textAnchor="end" fontSize="9.5" fontFamily={mono} fill={inkMuted}>{v}%</text>
        </g>
      ))}
      <text x={x(100)} y={y(0) + 26} textAnchor="end" fontSize="9.5" fill={inkMuted}>지난 시간</text>
      <text x={x(0)} y={y(100) - 8} fontSize="9.5" fill={inkMuted}>움직인 거리</text>
      <polyline points={curve(EASINGS[0].points)} fill="none" stroke={inkMuted} strokeWidth="1.2" strokeDasharray="3 3" />
      <polyline points={curve(points)} fill="none" stroke={colors.blue} strokeWidth="2.5" />
      <line x1={x(percent)} y1={y(0)} x2={x(percent)} y2={y(progress * 100)} stroke={colors.orange} strokeDasharray="4 3" />
      <line x1={x(0)} y1={y(progress * 100)} x2={x(percent)} y2={y(progress * 100)} stroke={colors.orange} strokeDasharray="4 3" />
      <circle cx={x(percent)} cy={y(progress * 100)} r="5.5" fill={colors.orange} stroke="var(--surface-card)" strokeWidth="2" />

      <text x="8" y="192" fontSize="10.5" fontWeight="700" fill={inkSecondary}>시간 10%마다의 상자 위치</text>
      <text x="328" y="192" textAnchor="end" fontSize="10.5" fontWeight="700" fill={colors.orange}>선택한 시간의 위치</text>
      <line x1={track(0)} y1="224" x2={track(1) + 20} y2="224" stroke={gridline} />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={track(easingProgress(points, i / 10))} y="201" width="20" height="20" rx="4" fill={colors.blue} fillOpacity="0.16" stroke={colors.blue} strokeOpacity="0.5" />
      ))}
      <rect x={track(progress)} y="201" width="20" height="20" rx="4" fill={colors.orange} />
    </DiagramFrame>
  );
}
