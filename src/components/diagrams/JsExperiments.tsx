"use client";

import { useState } from "react";
import DiagramFrame, { colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { linear, mono } from "./chart";
import { ControlRow, ExperimentPanel, Measurements, PresetButtons } from "./controls";
import { ZONES, localDays, parseDateText, regexFinds, wallClock, type ZoneId } from "./jsSimulations";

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
      title="정규식이 글에서 찾는 자리"
      controls={
        <>
          <PresetButtons label="글" options={TEXTS} value={text} onChange={setText} />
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
              <span className="mt-0.5 block text-[10px] text-ink-muted">{i}</span>
            </li>
          );
        })}
      </ol>
      <Measurements
        values={[
          ["찾은 개수", `${finds.length}개`],
          ["찾은 글(시작한 자리)", finds.length ? finds.map((f) => `${f.text} (${f.start})`).join(", ") : "없음"],
        ]}
      />
      <p className="text-xs leading-5 text-ink-secondary">글자 아래의 수는 자리 번호다. 이어 찾은 부분을 구분하도록 색을 번갈아 칠했다.</p>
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

  const x = linear(FROM, TO, 58, 470);
  const rowY = (row: number) => 46 + row * 46;

  return (
    <DiagramFrame
      title={`new Date("${text}")이 가리키는 시각`}
      viewBox="0 0 600 206"
      minWidth={480}
      interactive
      controls={
        <div className="space-y-3">
          <ControlRow>
            <PresetButtons label="날짜를 적은 글" options={DATE_TEXTS} value={text} onChange={setText} />
            <PresetButtons label="코드를 실행하는 컴퓨터" options={ZONES.map((z) => z.id)} value={computer} onChange={setComputer} formatLabel={(id) => ZONES.find((z) => z.id === id)!.name} />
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
      caption="가로는 흐르는 시간이고, 줄마다 그 도시의 달력으로 날짜를 나누었다. 주황색 선은 글이 가리키는 한 시각이다. 같은 시각이라도 도시마다 날짜와 시계가 다르다."
    >
      {ZONES.map((zone, row) => {
        const y = rowY(row);
        const wall = wallClock(at, zone.id);
        const active = zone.id === computer;
        return (
          <g key={zone.id}>
            <text x="48" y={y + 19} textAnchor="end" fontSize="12.5" fontWeight={active ? 700 : 500} fill={active ? ink : inkMuted}>{zone.name}</text>
            {localDays(FROM, TO, zone.id).map((d) => {
              const wide = x(d.end) - x(d.start) > 58;
              return (
                <g key={d.start}>
                  <rect x={x(d.start)} y={y} width={x(d.end) - x(d.start)} height="28" fill={d.day % 2 === 0 ? colors.blue : colors.aqua} fillOpacity={d.day % 2 === 0 ? 0.2 : 0.1} stroke={gridline} />
                  {wide && (
                    <text x={x(d.start) + 7} y={y + 18} fontSize="11" fill={inkSecondary}>{d.month}월 {d.day}일</text>
                  )}
                </g>
              );
            })}
            <text x="482" y={y + 18} fontSize="12" fontFamily={mono} fontWeight="700" fill={active ? colors.orange : inkSecondary}>
              {wall.month}/{wall.day} {two(wall.hour)}:{two(wall.minute)}
            </text>
          </g>
        );
      })}
      <line x1={x(at)} y1="34" x2={x(at)} y2={rowY(2) + 36} stroke={colors.orange} strokeWidth="2.5" />
      <text x={x(at)} y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.orange}>이 시각</text>
      <text x="482" y="26" fontSize="10.5" fill={inkMuted}>도시의 시계</text>
    </DiagramFrame>
  );
}
