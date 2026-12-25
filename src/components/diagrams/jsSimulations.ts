// JavaScript 분야 실험의 계산. 화면과 나누어 두고 테스트에서 직접 검산한다.

// ─── 1. 정규식 ────────────────────────────────────────────────────────

export interface RegexFind {
  start: number;
  text: string;
}

/** 정규식이 글에서 찾은 자리. g가 없으면 처음 하나만 찾는다. */
export function regexFinds(source: string, global: boolean, text: string): RegexFind[] {
  if (global) return Array.from(text.matchAll(new RegExp(source, "g")), (m) => ({ start: m.index, text: m[0] }));
  const m = new RegExp(source).exec(text);
  return m ? [{ start: m.index, text: m[0] }] : [];
}

// ─── 2. 시간대 ────────────────────────────────────────────────────────

export const ZONES = [
  { id: "Asia/Seoul", name: "서울" },
  { id: "Europe/London", name: "런던" },
  { id: "America/New_York", name: "뉴욕" },
] as const;
export type ZoneId = (typeof ZONES)[number]["id"];

const HOUR = 3_600_000;

/** 그 시각에 시간대의 시계와 달력이 가리키는 값 */
export function wallClock(epoch: number, zone: ZoneId) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(new Date(epoch));
  const read = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day"), hour: read("hour"), minute: read("minute") };
}

/** 세계 시각과 그 시간대의 시계가 몇 밀리초 다른가(서울은 9시간 앞선다) */
export function zoneOffset(epoch: number, zone: ZoneId): number {
  const w = wallClock(epoch, zone);
  return Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute) - Math.floor(epoch / 60_000) * 60_000;
}

/**
 * new Date(글)이 정하는 시각. 날짜만 적으면 세계 시각의 자정, 시간까지 적고 시간대를 빠뜨리면
 * 코드를 실행하는 컴퓨터의 시간대로 읽는다.
 */
export function parseDateText(text: string, computer: ZoneId): number {
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})?)?$/);
  if (!m) return NaN;
  const [, year, month, day, hour, minute, offset] = m;
  const wall = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour ?? 0), Number(minute ?? 0));
  if (hour === undefined || offset === "Z") return wall;
  if (offset) return wall - (offset[0] === "-" ? -1 : 1) * (Number(offset.slice(1, 3)) * HOUR + Number(offset.slice(4)) * 60_000);
  // 시계가 바뀌는 날에도 맞도록, 어림한 시각의 차이로 한 번 더 맞춘다.
  const guess = wall - zoneOffset(wall, computer);
  return wall - zoneOffset(guess, computer);
}

/** 두 시각 사이에서 그 시간대의 자정마다 나눈 날짜의 구간 */
export function localDays(from: number, to: number, zone: ZoneId): { start: number; end: number; month: number; day: number }[] {
  const days = [];
  let start = from;
  while (start < to) {
    const w = wallClock(start, zone);
    const midnight = start + 24 * HOUR - w.hour * HOUR - w.minute * 60_000;
    const end = Math.min(midnight, to);
    days.push({ start, end, month: w.month, day: w.day });
    start = end;
  }
  return days;
}
