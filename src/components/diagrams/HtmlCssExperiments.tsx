"use client";

import { useState } from "react";
import DiagramFrame, { colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { CodeLines, ControlRow, ExperimentPanel, Measurements, PresetButtons, Slider, rowClass, thClass } from "./controls";
import {
  BACKGROUNDS,
  CASCADE_SELECTORS,
  IMAGE_CANDIDATES,
  TEXT_COLORS,
  compareDeclarations,
  contrastRatio,
  formBody,
  formFields,
  hslToRgb,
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
          <PresetButtons label="지금 주소의 경로" options={PAGES} value={page} onChange={setPage} />
          <PresetButtons label="링크의 href" options={HREFS} value={href} onChange={setHref} />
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
const SIZES = ["적음", "적지 않음"] as const;

export function SrcsetExperiment() {
  const [viewport, setViewport] = useState(1280);
  const [dpr, setDpr] = useState<(typeof RATIOS)[number]>(1);
  const [sizes, setSizes] = useState<(typeof SIZES)[number]>("적음");
  const { shown, needed, chosen } = pickImage({ viewport, dpr, sizes: sizes === "적음" });

  const max = Math.max(1300, needed * 1.06);
  const x = linear(0, max, 96, 560);
  const top = 40;
  const rowH = 34;
  const bottom = top + IMAGE_CANDIDATES.length * rowH;
  const tick = [200, 500, 1000].find((t) => max / t <= 7) ?? 1000;

  return (
    <DiagramFrame
      title="브라우저가 고르는 이미지"
      viewBox={`0 0 600 ${bottom + 34}`}
      minWidth={440}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <Slider label="화면 폭" min={320} max={1440} step={10} value={viewport} onChange={setViewport} format={(v) => `${fmt(v)} px`} />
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
      caption={'후보는 srcset="cup-400.jpg 400w, cup-800.jpg 800w, cup-1200.jpg 1200w"이고, 적을 때의 sizes는 "(min-width: 700px) 340px, 100vw"다. 필요한 픽셀을 채우는 가장 작은 파일을 고르고, 모두 모자라면 가장 큰 파일을 고른다고 가정했다.'}
    >
      {Array.from({ length: Math.floor(max / tick) + 1 }, (_, i) => i * tick).map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={top - 6} x2={x(t)} y2={bottom} stroke={gridline} />
          <text x={x(t)} y={bottom + 16} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{fmt(t)}</text>
        </g>
      ))}
      <text x={x(max)} y={bottom + 30} textAnchor="end" fontSize="10" fill={inkMuted}>가로 픽셀 수</text>
      {IMAGE_CANDIDATES.map((c, i) => {
        const y = top + i * rowH;
        const picked = c === chosen;
        return (
          <g key={c.file}>
            <text x="90" y={y + 17} textAnchor="end" fontSize="11" fontFamily={mono} fontWeight={picked ? 700 : 400} fill={picked ? ink : inkSecondary}>{c.width}w</text>
            <rect x={x(0)} y={y + 4} width={x(c.width) - x(0)} height="19" rx="3" fill={picked ? colors.blue : gridline} />
            <text x={x(0) + 7} y={y + 17.5} fontSize="10.5" fill={picked ? "#fff" : inkSecondary}>{c.kb} KB{picked ? " · 고른 파일" : ""}</text>
          </g>
        );
      })}
      <line x1={x(needed)} y1={top - 10} x2={x(needed)} y2={bottom} stroke={colors.orange} strokeWidth="2" strokeDasharray="5 3" />
      <text x={x(needed)} y={top - 15} textAnchor={x(needed) > 500 ? "end" : x(needed) < 150 ? "start" : "middle"} fontSize="11" fontWeight="700" fill={colors.orange}>필요한 픽셀 {fmt(needed)}</text>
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
          <PresetButtons label="이름에 적은 글" options={USERS} value={user} onChange={setUser} />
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
        <p className="text-xs text-ink-muted">요청에 실리는 글</p>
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
  const x = linear(0, 100, 52, 356);
  const y = (r: number) => linear(0, Math.log(21), 214, 30)(Math.log(r));
  const curve = Array.from({ length: 101 }, (_, l) => `${x(l).toFixed(1)},${y(ratioAt(l)).toFixed(1)}`).join(" ");

  return (
    <DiagramFrame
      title="글자색의 명도와 대비"
      viewBox="0 0 600 260"
      minWidth={460}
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
              ["본문 글자(4.5)", ratio >= 4.5 ? "넘는다" : "모자란다"],
              ["큰 글자(3)", ratio >= 3 ? "넘는다" : "모자란다"],
            ]}
          />
        </div>
      }
      caption="왼쪽 곡선은 고른 계열의 명도를 0%에서 100%까지 바꿀 때의 대비다. 세로 눈금은 로그 눈금이다. 오른쪽 상자는 고른 색을 실제로 칠한 것이다."
    >
      {[1, 2, 3, 4.5, 7, 21].map((r) => (
        <text key={r} x="44" y={y(r) + 3.5} textAnchor="end" fontSize="10" fontFamily={mono} fill={inkMuted}>{r}</text>
      ))}
      {[0, 25, 50, 75, 100].map((l) => (
        <g key={l}>
          <line x1={x(l)} y1={y(21)} x2={x(l)} y2={y(1)} stroke={gridline} />
          <text x={x(l)} y={y(1) + 16} textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>{l}%</text>
        </g>
      ))}
      <text x={x(100)} y={y(1) + 32} textAnchor="end" fontSize="10" fill={inkMuted}>명도</text>
      {LIMITS.map((limit) => (
        <g key={limit.value}>
          <line x1={x(0)} y1={y(limit.value)} x2={x(100)} y2={y(limit.value)} stroke={inkSecondary} strokeDasharray="4 3" />
          <text x={backgroundName === "흰색" ? x(100) : x(0) + 4} y={y(limit.value) - 4} textAnchor={backgroundName === "흰색" ? "end" : "start"} fontSize="10" fill={inkSecondary}>{limit.label}</text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={colors.blue} strokeWidth="2.5" />
      <circle cx={x(lightness)} cy={y(ratio)} r="5.5" fill={colors.orange} stroke="var(--surface-card)" strokeWidth="2" />

      <rect x="392" y="30" width="192" height="184" rx="8" fill={background.css} stroke={gridline} />
      <text x="408" y="74" fontSize="24" fontWeight="700" fill={text}>큰 글자 24px</text>
      <text x="408" y="112" fontSize="16" fill={text}>본문 글자는 16px다.</text>
      <text x="408" y="138" fontSize="16" fill={text}>주문을 받았습니다.</text>
      <rect x="409" y="160" width="158" height="34" rx="6" fill="none" stroke={text} strokeWidth="1.5" />
      <text x="421" y="182" fontSize="14" fill={text}>입력 칸의 테두리</text>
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
    <fieldset className="flex min-w-0 flex-1 basis-[260px] flex-col gap-3">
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
      title="두 선언 가운데 이기는 쪽"
      controls={
        <>
          <DeclarationControls name="선언 A(먼저 적음)" value={a} onChange={setA} selectors={CASCADE_SELECTORS.map((s) => s.text)} />
          <DeclarationControls name="선언 B(나중에 적음)" value={b} onChange={setB} selectors={RULE_SELECTORS} />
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
                {s.winner === undefined ? "보지 않는다" : s.winner === null ? "같다" : `${s.winner}가 이긴다`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Measurements values={[["갈린 비교", decidedBy], ["글자색", winner === "A" ? "teal(A)" : "crimson(B)"]]} />
    </ExperimentPanel>
  );
}
