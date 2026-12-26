// 컴퓨터 구조론 CA-6(입출력과 병렬 처리) 그림과 실험에 쓰는 계산. 화면과 관계없는 순수 함수만 두고 tests/content/architecture.test.ts에서 값을 확인한다.

// ─── 버스 ─────────────────────────────────────────────────────────────────────

export type BusPhase = "주소" | "대기" | "데이터";

export interface BusSegment {
  phase: BusPhase;
  start: number;
  clocks: number;
}

/** 워드를 차례로 읽을 때 버스가 하는 일. 버스트 전송은 주소를 한 번만 보낸다. */
export function busTransfer(words: number, latency: number, burst: boolean): BusSegment[] {
  const segments: BusSegment[] = [];
  let clock = 0;
  const add = (phase: BusPhase, clocks: number) => {
    if (clocks) segments.push({ phase, start: clock, clocks });
    clock += clocks;
  };
  for (let done = 0; done < words; done += burst ? words : 1) {
    add("주소", 1);
    add("대기", latency);
    add("데이터", burst ? words : 1);
  }
  return segments;
}

export const totalClocks = (segments: readonly BusSegment[]) => segments.reduce((sum, s) => sum + s.clocks, 0);

// ─── 입출력 방법마다의 프로세서 시간 ─────────────────────────────────────────────

/** 처리 한 번에 드는 클록 수. 실험과 본문의 표가 함께 사용한다. */
export const IO_COST = { clock: 1e9, polling: 400, interrupt: 500, dmaSetup: 1000 };

/**
 * 프로세서 시간 가운데 입출력에 드는 비율.
 * rate는 장치가 데이터를 보내는 동안의 속도(바이트/초), active는 실제로 보내는 시간의 비율이다.
 */
export function ioShares({ rate, active, chunk, block }: { rate: number; active: number; chunk: number; block: number }) {
  const { clock, polling, interrupt, dmaSetup } = IO_COST;
  return {
    // 폴링은 데이터가 오지 않는 동안에도 가장 빠른 속도에 맞추어 확인한다.
    폴링: ((rate / chunk) * polling) / clock,
    인터럽트: (((rate * active) / chunk) * interrupt) / clock,
    DMA: (((rate * active) / block) * (dmaSetup + interrupt)) / clock,
  };
}

// ─── SIMD ─────────────────────────────────────────────────────────────────────

/** 원소 count개를 레인의 수만큼 나누어 계산하는 묶음마다의 [처음, 끝) */
export function vectorGroups(count: number, lanes: number): [start: number, end: number][] {
  return Array.from({ length: Math.ceil(count / lanes) }, (_, i) => [i * lanes, Math.min(count, (i + 1) * lanes)]);
}

/** 반복 한 번에 실행하는 명령어의 수: 본문에 적은 스칼라 반복문과 벡터 반복문의 명령어를 센 값이다. */
export const LOOP_INSTRUCTIONS = { scalar: 9, vector: 11 };

// ─── MESI ─────────────────────────────────────────────────────────────────────

export type Mesi = "M" | "E" | "S" | "I";

export interface CoherenceState {
  /** 코어마다 블록의 상태와 저장된 값 */
  caches: { state: Mesi; value: number }[];
  memory: number;
  /** 지금까지 버스에 보낸 요청과, 그 때문에 무효가 된 복사본의 수 */
  requests: number;
  invalidated: number;
}

export interface CoherenceEvent {
  core: number;
  op: "읽기" | "쓰기";
  hit: boolean;
  /** 버스에 보낸 요청. 보내지 않았으면 null */
  bus: "읽기 요청" | "무효화 요청" | "읽기와 무효화 요청" | null;
  /** 변경된 블록을 주기억장치에 쓴 코어 */
  wroteBack: number | null;
  changes: { core: number; from: Mesi; to: Mesi }[];
}

export const startCoherence = (cores: number): CoherenceState => ({
  caches: Array.from({ length: cores }, () => ({ state: "I", value: 0 })),
  memory: 0,
  requests: 0,
  invalidated: 0,
});

/** 코어 하나가 블록을 읽거나 쓴 뒤의 상태. 쓰기는 value를 저장한다. */
export function accessBlock(before: CoherenceState, core: number, op: "읽기" | "쓰기", value = 0): { state: CoherenceState; event: CoherenceEvent } {
  const caches = before.caches.map((c) => ({ ...c }));
  const own = caches[core];
  let { memory, requests, invalidated } = before;
  let wroteBack: number | null = null;
  const hit = own.state !== "I";
  const others = caches.filter((_, i) => i !== core);

  let bus: CoherenceEvent["bus"] = null;
  if (op === "읽기" && !hit) bus = "읽기 요청";
  if (op === "쓰기" && own.state === "S") bus = "무효화 요청";
  if (op === "쓰기" && !hit) bus = "읽기와 무효화 요청";

  if (bus) {
    requests++;
    const owner = caches.findIndex((c, i) => i !== core && c.state === "M");
    if (owner >= 0) {
      memory = caches[owner].value;
      wroteBack = owner;
    }
    const shared = others.some((c) => c.state !== "I");
    for (const other of others) {
      if (other.state === "I") continue;
      if (op === "읽기") other.state = "S";
      else {
        other.state = "I";
        invalidated++;
      }
    }
    if (!hit) own.value = memory;
    if (op === "읽기") own.state = shared ? "S" : "E";
  }
  if (op === "쓰기") {
    own.state = "M";
    own.value = value;
  }
  const changes = caches.flatMap((c, i) => (c.state === before.caches[i].state ? [] : [{ core: i, from: before.caches[i].state, to: c.state }]));
  return { state: { caches, memory, requests, invalidated }, event: { core, op, hit, bus, wroteBack, changes } };
}

// ─── RAID ─────────────────────────────────────────────────────────────────────

export type RaidLevel = "0" | "1" | "5" | "6" | "10";

/** 디스크마다 저장하는 블록의 이름. layout[줄][디스크]이고 P와 Q는 패리티다. */
export function raidLayout(level: RaidLevel, disks: number, rows: number): string[][] {
  let next = 0;
  const data = () => `D${next++}`;
  return Array.from({ length: rows }, (_, row) => {
    const cells = Array<string>(disks);
    if (level === "1") return cells.fill(data());
    if (level === "10") {
      for (let i = 0; i < disks; i += 2) cells[i] = cells[i + 1] = data();
      return cells;
    }
    // 패리티의 위치는 줄마다 왼쪽으로 한 칸씩 옮긴다.
    const p = level === "0" ? -1 : disks - 1 - (row % disks);
    const q = level === "6" ? (p + 1) % disks : -1;
    for (let i = 0; i < disks; i++) cells[i] = i === p ? `P${row}` : i === q ? `Q${row}` : data();
    return cells;
  });
}

/** 고장 난 디스크가 있어도 모든 데이터를 구할 수 있는가 */
export function raidSurvives(level: RaidLevel, disks: number, failed: readonly number[]): boolean {
  if (level === "0") return failed.length === 0;
  if (level === "1") return failed.length < disks;
  if (level === "5") return failed.length <= 1;
  if (level === "6") return failed.length <= 2;
  return Array.from({ length: disks / 2 }, (_, i) => i).every((i) => !(failed.includes(2 * i) && failed.includes(2 * i + 1)));
}

/** 디스크 하나의 용량을 1로 했을 때 데이터를 저장할 수 있는 용량 */
export function raidCapacity(level: RaidLevel, disks: number): number {
  return { "0": disks, "1": 1, "5": disks - 1, "6": disks - 2, "10": disks / 2 }[level];
}

/** 블록 하나를 바꿀 때 디스크에 접근하는 횟수(읽기, 쓰기) */
export const RAID_SMALL_WRITE: Record<RaidLevel, (disks: number) => [reads: number, writes: number]> = {
  "0": () => [0, 1],
  "1": (disks) => [0, disks],
  "5": () => [2, 2],
  "6": () => [3, 3],
  "10": () => [0, 2],
};
