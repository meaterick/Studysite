// 운영체제 실험(OsExperiments.tsx)의 계산 부분. 화면과 떼어 두어 tests/content/curriculum.test.ts가 교과서 예제 값과 대조한다.

// ─── CPU 스케줄링 ─────────────────────────────────────────────────────────

export interface Job {
  id: string;
  arrival: number;
  burst: number;
}

export interface Slice {
  id: string;
  start: number;
  end: number;
}

export type ScheduleAlgo = "FCFS" | "SJF" | "SRTF" | "RR";

/**
 * 1 단위 시간씩 진행하는 단일 CPU 스케줄러. 같은 조건이면 준비 큐에 먼저 들어온 작업을 고른다.
 * RR에서 할당량을 다 쓴 작업은 같은 시각에 도착한 작업보다 뒤에 줄을 선다.
 */
export function simulateSchedule(jobs: readonly Job[], algo: ScheduleAlgo, quantum: number): Slice[] {
  const left = new Map(jobs.map((j) => [j.id, j.burst]));
  const incoming = [...jobs].sort((a, b) => a.arrival - b.arrival);
  const ready: Job[] = [];
  const slices: Slice[] = [];
  let current: Job | null = null;
  let used = 0;
  let t = 0;
  while ([...left.values()].some((r) => r > 0)) {
    while (incoming.length && incoming[0].arrival <= t) ready.push(incoming.shift()!);
    if (current) {
      const mine = left.get(current.id)!;
      const expired = algo === "RR" && used >= quantum;
      const beaten = algo === "SRTF" && ready.some((j) => left.get(j.id)! < mine);
      if (expired || beaten) {
        ready.push(current);
        current = null;
      }
    }
    if (!current) {
      if (!ready.length) {
        t++;
        continue;
      }
      const key = (j: Job) => (algo === "SJF" || algo === "SRTF" ? left.get(j.id)! : 0);
      let pick = 0;
      ready.forEach((j, i) => {
        if (key(j) < key(ready[pick])) pick = i;
      });
      current = ready.splice(pick, 1)[0];
      used = 0;
    }
    const last = slices[slices.length - 1];
    if (last && last.id === current.id && last.end === t) last.end = t + 1;
    else slices.push({ id: current.id, start: t, end: t + 1 });
    left.set(current.id, left.get(current.id)! - 1);
    used++;
    t++;
    if (left.get(current.id) === 0) current = null;
  }
  return slices;
}

export interface JobMetrics extends Job {
  completion: number;
  turnaround: number;
  waiting: number;
  response: number;
}

export function scheduleMetrics(jobs: readonly Job[], slices: readonly Slice[]): JobMetrics[] {
  return jobs.map((j) => {
    const mine = slices.filter((s) => s.id === j.id);
    const completion = mine[mine.length - 1].end;
    const turnaround = completion - j.arrival;
    return { ...j, completion, turnaround, waiting: turnaround - j.burst, response: mine[0].start - j.arrival };
  });
}

export const average = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

// ─── 두 스레드의 counter++ 끼어들기 ─────────────────────────────────────────

export const RACE_ORDERS = ["A가 끝난 뒤 B", "A가 읽은 직후 B로 전환", "한 단계씩 번갈아"] as const;
export type RaceOrder = (typeof RACE_ORDERS)[number];

export interface RaceStep {
  thread: "A" | "B";
  op: string;
  /** 잠금을 기다리느라 진행하지 못한 단계 */
  blocked: boolean;
  regA: number | null;
  regB: number | null;
  counter: number;
}

export function simulateRace(order: RaceOrder, locked: boolean): RaceStep[] {
  const program = locked ? ["lock()", "LOAD", "ADD", "STORE", "unlock()"] : ["LOAD", "ADD", "STORE"];
  const pc = { A: 0, B: 0 };
  const reg: { A: number | null; B: number | null } = { A: null, B: null };
  let holder: "A" | "B" | null = null;
  let counter = 0;
  let lastTurn: "A" | "B" = "B";
  const steps: RaceStep[] = [];
  const done = (t: "A" | "B") => pc[t] >= program.length;
  const stuck = (t: "A" | "B") => !done(t) && program[pc[t]] === "lock()" && holder !== null && holder !== t;
  const other = (t: "A" | "B") => (t === "A" ? "B" : "A");
  const loadIndex = program.indexOf("LOAD");
  while (!done("A") || !done("B")) {
    let turn: "A" | "B";
    if (order === "A가 끝난 뒤 B") turn = done("A") ? "B" : "A";
    else if (order === "A가 읽은 직후 B로 전환") turn = pc.A <= loadIndex || done("B") ? "A" : "B";
    else turn = other(lastTurn);
    if (done(turn)) turn = other(turn);
    // 잠금을 기다리는 스레드는 한 번 시도한 뒤 다른 스레드에 차례를 넘긴다.
    const lastStep = steps[steps.length - 1];
    if (stuck(turn) && lastStep?.blocked && lastStep.thread === turn) turn = other(turn);
    if (stuck(turn) && order === "A가 읽은 직후 B로 전환" && steps.some((s) => s.blocked && s.thread === turn)) turn = other(turn);
    lastTurn = turn;
    const op = program[pc[turn]];
    if (stuck(turn)) {
      steps.push({ thread: turn, op, blocked: true, regA: reg.A, regB: reg.B, counter });
      continue;
    }
    if (op === "lock()") holder = turn;
    else if (op === "unlock()") holder = null;
    else if (op === "LOAD") reg[turn] = counter;
    else if (op === "ADD") reg[turn] = reg[turn]! + 1;
    else counter = reg[turn]!;
    pc[turn]++;
    steps.push({ thread: turn, op, blocked: false, regA: reg.A, regB: reg.B, counter });
  }
  return steps;
}

// ─── 페이지 교체 ──────────────────────────────────────────────────────────

export type ReplaceAlgo = "FIFO" | "LRU" | "Clock" | "OPT";

export interface ReplaceColumn {
  page: number;
  fault: boolean;
  /** 이번에 내보낸 페이지(빈 프레임에 들어갔으면 null) */
  evicted: number | null;
  slots: (number | null)[];
}

export function simulateReplacement(refs: readonly number[], frames: number, algo: ReplaceAlgo): ReplaceColumn[] {
  const slots: (number | null)[] = Array.from({ length: frames }, () => null);
  const loadedAt = new Array<number>(frames).fill(-1);
  const usedAt = new Array<number>(frames).fill(-1);
  const refBit = new Array<boolean>(frames).fill(false);
  let hand = 0;
  return refs.map((page, now) => {
    const hit = slots.indexOf(page);
    if (hit >= 0) {
      usedAt[hit] = now;
      refBit[hit] = true;
      return { page, fault: false, evicted: null, slots: [...slots] };
    }
    let victim = slots.indexOf(null);
    if (algo === "Clock") {
      // 빈 프레임도 시곗바늘 순서대로 채운다.
      while (slots[hand] !== null && refBit[hand]) {
        refBit[hand] = false;
        hand = (hand + 1) % frames;
      }
      victim = hand;
      hand = (hand + 1) % frames;
    } else if (victim < 0) {
      const nextUse = (slot: number) => {
        const at = refs.indexOf(slots[slot]!, now + 1);
        return at < 0 ? Infinity : at;
      };
      const score = (slot: number) => (algo === "FIFO" ? loadedAt[slot] : algo === "LRU" ? usedAt[slot] : -nextUse(slot));
      victim = 0;
      for (let i = 1; i < frames; i++) if (score(i) < score(victim)) victim = i;
    }
    const evicted = slots[victim];
    slots[victim] = page;
    loadedAt[victim] = now;
    usedAt[victim] = now;
    refBit[victim] = true;
    return { page, fault: true, evicted, slots: [...slots] };
  });
}

export const faultCount = (columns: readonly ReplaceColumn[]) => columns.filter((c) => c.fault).length;

// ─── 디스크 스케줄링 ───────────────────────────────────────────────────────

export type DiskAlgo = "FCFS" | "SSTF" | "SCAN" | "C-LOOK";

export interface DiskStop {
  cylinder: number;
  /** 요청이 없는 끝 실린더에서 방향을 바꾼 지점 */
  edge: boolean;
}

/** 헤드가 멈추는 순서. 실린더 번호는 0부터 last까지다. */
export function diskOrder(requests: readonly number[], head: number, algo: DiskAlgo, upward: boolean, last = 199): DiskStop[] {
  const stop = (cylinder: number): DiskStop => ({ cylinder, edge: false });
  if (algo === "FCFS") return requests.map(stop);
  if (algo === "SSTF") {
    const left = [...requests];
    const out: DiskStop[] = [];
    let at = head;
    while (left.length) {
      let pick = 0;
      left.forEach((r, i) => {
        if (Math.abs(r - at) < Math.abs(left[pick] - at)) pick = i;
      });
      at = left.splice(pick, 1)[0];
      out.push(stop(at));
    }
    return out;
  }
  const above = requests.filter((r) => r >= head).sort((a, b) => a - b);
  const below = requests.filter((r) => r < head).sort((a, b) => b - a);
  const first = upward ? above : below;
  const second = upward ? below : above;
  if (algo === "C-LOOK") return [...first, ...[...second].reverse()].map(stop);
  const turn = second.length ? [{ cylinder: upward ? last : 0, edge: true }] : [];
  return [...first.map(stop), ...turn, ...second.map(stop)];
}

export function headMovement(head: number, stops: readonly DiskStop[]): number {
  let at = head;
  let total = 0;
  for (const s of stops) {
    total += Math.abs(s.cylinder - at);
    at = s.cylinder;
  }
  return total;
}
