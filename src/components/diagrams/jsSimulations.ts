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

// ─── 3. 재귀 ──────────────────────────────────────────────────────────

export interface FileNode {
  name: string;
  size?: number;
  children?: FileNode[];
}

export const TRIP: FileNode = {
  name: "여행",
  children: [
    { name: "사진", children: [{ name: "바다.jpg", size: 300 }, { name: "산.jpg", size: 200 }] },
    { name: "일정.txt", size: 5 },
  ],
};

export const TOTAL_CODE = [
  "function totalSize(node) {",
  "  if (!node.children) return node.size;",
  "  let sum = 0;",
  "  for (const child of node.children)",
  "    sum += totalSize(child);",
  "  return sum;",
  "}",
];

/** 수를 읽는 소리에 맞는 조사(300을, 5를). 2, 4, 5, 9로 끝나면 받침이 없다. */
const withNumber = (n: number, pair: "을/를" | "이/가") => `${n}${pair.split("/")[/[2459]$/.test(String(n)) ? 1 : 0]}`;

export interface RecursionStep {
  /** 방금 실행한 줄(0부터) */
  line: number;
  /** 쌓여 있는 부름. 뒤가 지금 실행 중인 함수다. sum이 null이면 파일이라 변수를 만들지 않는다. */
  frames: { name: string; sum: number | null }[];
  /** 답이 정해진 항목과 그 값 */
  answers: Record<string, number>;
  note: string;
}

/** 폴더의 크기를 재귀로 더하는 과정을 부름이 쌓이고 사라지는 순서대로 적는다. */
export function recursionSteps(root: FileNode): RecursionStep[] {
  const steps: RecursionStep[] = [];
  const frames: RecursionStep["frames"] = [];
  const answers: Record<string, number> = {};
  const mark = (line: number, note: string) => steps.push({ line, note, frames: frames.map((f) => ({ ...f })), answers: { ...answers } });

  const total = (node: FileNode): number => {
    const frame = { name: node.name, sum: null as number | null };
    frames.push(frame);
    if (!node.children) {
      mark(1, `totalSize(${node.name}) 호출을 시작했다. 파일이므로 재귀 호출 없이 파일 크기 ${withNumber(node.size ?? 0, "을/를")} 반환한다.`);
      frames.pop();
      answers[node.name] = node.size ?? 0;
      return node.size ?? 0;
    }
    frame.sum = 0;
    mark(2, `totalSize(${node.name}) 호출을 시작했다. 폴더이므로 이 호출에서만 쓰는 변수 sum을 만들고 0을 대입한다.`);
    for (const child of node.children) {
      const answer = total(child);
      frame.sum += answer;
      mark(4, `${child.name}의 반환값 ${withNumber(answer, "을/를")} ${node.name}의 sum에 더했다. sum은 ${withNumber(frame.sum, "이/가")} 됐다.`);
    }
    mark(5, `${node.name} 폴더의 항목을 모두 더했으므로 합계 ${withNumber(frame.sum, "을/를")} 반환한다.`);
    frames.pop();
    answers[node.name] = frame.sum;
    return frame.sum;
  };

  const answer = total(root);
  mark(6, `실행이 처음 호출한 위치로 돌아왔다. 전체 크기는 ${answer}이다.`);
  return steps;
}

// ─── 4. 필요한 만큼만 처리하기 ────────────────────────────────────────

export type PipelineMode = "배열 메서드" | "제너레이터";

export interface PipelineRow {
  value: number;
  /** 몇 번째 일이었는가. 하지 않았으면 null */
  mapped: number | null;
  tested: number | null;
  square: number;
  kept: boolean;
}

/** 1부터 count까지의 수를 제곱하고 짝수만 골라 앞의 take개를 얻는다. 두 방법이 한 일의 순서를 적는다. */
export function pipelineWork(mode: PipelineMode, count: number, take: number): { rows: PipelineRow[]; result: number[]; work: number } {
  let work = 0;
  const rows: PipelineRow[] = Array.from({ length: count }, (_, i) => ({ value: i + 1, mapped: null, tested: null, square: (i + 1) ** 2, kept: false }));
  const square = (row: PipelineRow) => {
    row.mapped = ++work;
    return row;
  };
  const isEven = (row: PipelineRow) => {
    row.tested = ++work;
    return row.square % 2 === 0;
  };

  let picked: PipelineRow[];
  if (mode === "배열 메서드") {
    picked = rows.map(square).filter(isEven).slice(0, take);
  } else {
    picked = [];
    for (const row of rows) {
      if (picked.length === take) break;
      if (isEven(square(row))) picked.push(row);
    }
  }
  for (const row of picked) row.kept = true;
  return { rows, result: picked.map((row) => row.square), work };
}

// ─── 5. 찾는 횟수 ─────────────────────────────────────────────────────

/** 항목이 n개일 때 가장 많이 걸리는 경우의 횟수 */
export function searchCosts(n: number) {
  return {
    linear: n,
    binary: Math.floor(Math.log2(n)) + 1,
    pairs: (n * (n - 1)) / 2,
    set: n,
  };
}
