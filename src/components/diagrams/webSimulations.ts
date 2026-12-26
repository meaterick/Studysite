// 웹 개발 분야 실험의 계산 규칙. 화면(WebExperiments.tsx)과 콘텐츠 테스트가 함께 쓴다.

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

// ─── 첫 화면이 나오기까지 ─────────────────────────────────────────────

export interface LoadOptions {
  /** 서버까지 다녀오는 시간(ms) */
  rtt: number;
  /** 스크립트를 실행하는 시간(ms) */
  script: number;
  /** <script defer>인가. 아니면 <head>의 스크립트가 HTML 해석을 멈춘다. */
  defer: boolean;
  /** 같은 서버와 맺은 연결이 살아 있는가 */
  connected: boolean;
}

export interface LoadStep {
  name: string;
  start: number;
  end: number;
}

/** 본문의 표와 같은 가정: 서버가 HTML을 만드는 시간, 파일을 받는 데 더 걸리는 시간(ms) */
const LOAD = { dns: 20, server: 50, css: 10, js: 100 };

export function pageLoad({ rtt, script, defer, connected }: LoadOptions) {
  const steps: LoadStep[] = [];
  const add = (name: string, start: number, ms: number) => {
    steps.push({ name, start, end: start + ms });
    return start + ms;
  };
  let t = 0;
  if (!connected) {
    t = add("DNS 조회", t, LOAD.dns);
    t = add("TCP 연결", t, rtt);
    t = add("TLS 협상", t, rtt);
  }
  const html = add("HTML", t, rtt + LOAD.server);
  const css = add("CSS", html, rtt + LOAD.css);
  const js = add("JavaScript", html, rtt + LOAD.js);
  // 스크립트는 화면의 모양을 읽을 수 있으므로, 앞에 적은 CSS가 도착한 뒤에 실행한다.
  const ready = add("스크립트 실행", Math.max(css, js), script);
  return { steps, html, firstPaint: defer ? css : ready, ready };
}

// ─── 박스 모델 ─────────────────────────────────────────────────────────

export type BoxSizing = "content-box" | "border-box";

/** width로 정한 값에서 내용 영역과 테두리까지의 너비를 구한다. */
export function boxSize({ width, padding, border, sizing }: { width: number; padding: number; border: number; sizing: BoxSizing }) {
  const edge = 2 * (padding + border);
  const content = sizing === "border-box" ? Math.max(0, width - edge) : width;
  return { content, box: content + edge };
}

// ─── Flexbox ───────────────────────────────────────────────────────────

export interface FlexItem {
  basis: number;
  grow: number;
  shrink: number;
}

/** 남는 너비는 grow의 비율로 나누고, 모자란 너비는 shrink × basis의 비율로 줄인다. */
export function flexWidths(container: number, gap: number, items: FlexItem[]): number[] {
  const free = container - gap * (items.length - 1) - sum(items.map((i) => i.basis));
  if (free >= 0) {
    const grow = sum(items.map((i) => i.grow));
    return items.map((i) => i.basis + (grow > 0 ? (free * i.grow) / Math.max(grow, 1) : 0));
  }
  const weight = sum(items.map((i) => i.shrink * i.basis));
  return items.map((i) => (weight > 0 ? Math.max(0, i.basis + (free * i.shrink * i.basis) / weight) : i.basis));
}

// ─── 참조와 복사 ───────────────────────────────────────────────────────

export type CopyKind = "assign" | "spread" | "deep";
export const COPY_CODE: Record<CopyKind, string> = { assign: "a", spread: "{ ...a }", deep: "structuredClone(a)" };

interface Person {
  name: string;
  tags: string[];
}

export interface ReferenceStep {
  /** 방금 실행한 줄(0부터) */
  line: number;
  /** 변수가 가리키는 객체의 번호 */
  vars: { name: string; id: number }[];
  objects: { id: number; kind: "객체" | "배열"; fields: { name: string; text?: string; ref?: number }[] }[];
}

/** 코드를 한 줄씩 실제로 실행하고, 실행할 때마다 변수와 객체의 모습을 적는다. */
export function referenceSteps(kind: CopyKind): { lines: string[]; steps: ReferenceStep[]; result: string } {
  const lines = [`const a = { name: "민지", tags: ["웹"] };`, `const b = ${COPY_CODE[kind]};`, `b.name = "준호";`, `b.tags.push("CSS");`];
  const ids = new Map<object, number>();
  const idOf = (o: object) => ids.get(o) ?? ids.set(o, ids.size + 1).size;
  const copy = { assign: (p: Person) => p, spread: (p: Person) => ({ ...p }), deep: (p: Person) => ({ ...p, tags: [...p.tags] }) }[kind];

  let a!: Person;
  let b: Person | undefined;
  const run = [() => (a = { name: "민지", tags: ["웹"] }), () => (b = copy(a)), () => (b!.name = "준호"), () => b!.tags.push("CSS")];
  const steps = run.map((execute, line): ReferenceStep => {
    execute();
    const people = [a, b].filter((p) => p !== undefined);
    // 사람 객체에 먼저 번호를 매겨, 화면에서 a와 b가 위에 오게 한다.
    for (const p of people) idOf(p);
    const owners = [...new Set(people)];
    return {
      line,
      vars: [{ name: "a", id: idOf(a) }, ...(b ? [{ name: "b", id: idOf(b) }] : [])],
      objects: [
        ...owners.map((p) => ({ id: idOf(p), kind: "객체" as const, fields: [{ name: "name", text: JSON.stringify(p.name) }, { name: "tags", ref: idOf(p.tags) }] })),
        ...[...new Set(owners.map((p) => p.tags))].map((tags) => ({ id: idOf(tags), kind: "배열" as const, fields: tags.map((t, i) => ({ name: String(i), text: JSON.stringify(t) })) })),
      ],
    };
  });
  return { lines, steps, result: `a.name은 ${JSON.stringify(a.name)}, a.tags는 ${JSON.stringify(a.tags).replaceAll(",", ", ")}` };
}

// ─── 이벤트가 올라가는 길 ─────────────────────────────────────────────

export const BUBBLE_PARENT = { button: "li", span: "li", li: "ul", ul: "body", body: null } as const;
export type BubbleNode = keyof typeof BUBBLE_PARENT;

/** 누른 요소에서 시작해 부모로 올라가며 이벤트를 받는 요소들. stopAt에서 stopPropagation을 부르면 거기서 끝난다. */
export function bubblePath(target: BubbleNode, stopAt: BubbleNode | null): BubbleNode[] {
  const path: BubbleNode[] = [];
  for (let node: BubbleNode | null = target; node; node = BUBBLE_PARENT[node]) {
    path.push(node);
    if (node === stopAt) break;
  }
  return path;
}

/** event.target.closest(찾는 요소): 자신부터 부모로 올라가며 처음 만나는 요소 */
export function closestNode(target: BubbleNode, wanted: BubbleNode): BubbleNode | null {
  return bubblePath(target, null).includes(wanted) ? wanted : null;
}

// ─── 이벤트 루프 ───────────────────────────────────────────────────────

/** 실험에서 한 줄씩 따라가는 코드. task는 타이머, micro는 약속 뒤에 이어지는 코드다. */
export interface LoopOp {
  line: number;
  kind: "log" | "task" | "micro" | "call";
  text: string;
  body?: LoopOp[];
}

export interface LoopStep {
  line: number | null;
  running: string;
  micro: string[];
  tasks: string[];
  output: string[];
  note: string;
}

export function eventLoopSteps(program: LoopOp[]): LoopStep[] {
  const steps: LoopStep[] = [];
  const micro: LoopOp[] = [];
  const tasks: LoopOp[] = [];
  const output: string[] = [];
  const record = (line: number | null, running: string, note: string) =>
    steps.push({ line, running, note, micro: micro.map((m) => m.text), tasks: tasks.map((t) => t.text), output: [...output] });

  const run = (ops: LoopOp[], name: string) => {
    for (const op of ops) {
      if (op.kind === "log") {
        output.push(op.text);
        record(op.line, name, "출력한다.");
      } else if (op.kind === "task") {
        tasks.push(op);
        record(op.line, name, "나중에 실행할 콜백을 태스크 큐에 추가한다.");
      } else if (op.kind === "micro") {
        micro.push(op);
        record(op.line, name, "나중에 이어서 실행할 코드를 마이크로태스크 큐에 추가한다.");
      } else {
        record(op.line, name, `${op.text} 함수를 호출한다.`);
        run(op.body ?? [], op.text);
      }
    }
  };
  const drain = () => {
    while (micro.length > 0) {
      const next = micro.shift()!;
      record(null, next.text, "호출 스택이 비었으므로 마이크로태스크를 하나 꺼내 실행한다. 큐가 빌 때까지 반복한다.");
      run(next.body ?? [], next.text);
    }
  };

  run(program, "스크립트");
  drain();
  while (tasks.length > 0) {
    const next = tasks.shift()!;
    record(null, next.text, "마이크로태스크가 없으므로 태스크를 하나 꺼내 실행한다.");
    run(next.body ?? [], next.text);
    drain();
  }
  record(null, "", "두 큐가 모두 비었다. 새 이벤트가 발생할 때까지 대기한다.");
  return steps;
}

export const LOOP_PROGRAMS = {
  "타이머와 then": {
    code: `console.log("1 시작");
setTimeout(() => {
  console.log("2 타이머");
}, 0);
Promise.resolve().then(() => {
  console.log("3 then");
});
console.log("4 끝");`,
    ops: [
      { line: 0, kind: "log", text: "1 시작" },
      { line: 1, kind: "task", text: "타이머 콜백", body: [{ line: 2, kind: "log", text: "2 타이머" }] },
      { line: 4, kind: "micro", text: "then 콜백", body: [{ line: 5, kind: "log", text: "3 then" }] },
      { line: 7, kind: "log", text: "4 끝" },
    ],
  },
  await: {
    code: `async function load() {
  console.log("A 요청");
  await null;
  console.log("B 응답");
}
load();
console.log("C 다음 줄");`,
    ops: [
      { line: 5, kind: "call", text: "load()", body: [{ line: 1, kind: "log", text: "A 요청" }, { line: 2, kind: "micro", text: "load()의 남은 코드", body: [{ line: 3, kind: "log", text: "B 응답" }] }] },
      { line: 6, kind: "log", text: "C 다음 줄" },
    ],
  },
  "콜백 안에서 예약": {
    code: `setTimeout(() => {
  console.log("타이머 1");
  Promise.resolve().then(() => console.log("then 1"));
}, 0);
setTimeout(() => console.log("타이머 2"), 0);
Promise.resolve().then(() => {
  console.log("then 2");
  setTimeout(() => console.log("타이머 3"), 0);
});`,
    ops: [
      { line: 0, kind: "task", text: "타이머 1 콜백", body: [{ line: 1, kind: "log", text: "타이머 1" }, { line: 2, kind: "micro", text: "then 1 콜백", body: [{ line: 2, kind: "log", text: "then 1" }] }] },
      { line: 4, kind: "task", text: "타이머 2 콜백", body: [{ line: 4, kind: "log", text: "타이머 2" }] },
      { line: 5, kind: "micro", text: "then 2 콜백", body: [{ line: 6, kind: "log", text: "then 2" }, { line: 7, kind: "task", text: "타이머 3 콜백", body: [{ line: 7, kind: "log", text: "타이머 3" }] }] },
    ],
  },
} satisfies Record<string, { code: string; ops: LoopOp[] }>;
export type LoopProgram = keyof typeof LOOP_PROGRAMS;

// ─── 요청을 차례로 또는 한꺼번에 ──────────────────────────────────────

/** 한 번에 limit개까지 보낼 때 요청마다 시작하고 끝나는 시각 */
export function requestTimeline(durations: number[], limit: number): { start: number; end: number }[] {
  const lanes = Array.from({ length: Math.max(1, Math.min(limit, durations.length)) }, () => 0);
  return durations.map((ms) => {
    const lane = lanes.indexOf(Math.min(...lanes));
    const start = lanes[lane];
    lanes[lane] = start + ms;
    return { start, end: start + ms };
  });
}

// ─── 목록 비교 ─────────────────────────────────────────────────────────

export interface DiffCount {
  created: number;
  removed: number;
  /** 글을 바꿔 쓴 요소 */
  updated: number;
  moved: number;
}

/** 같은 자리끼리 비교한다. */
export function diffByIndex(prev: string[], next: string[]): DiffCount {
  const shared = Math.min(prev.length, next.length);
  return {
    created: next.length - shared,
    removed: prev.length - shared,
    updated: next.slice(0, shared).filter((item, i) => item !== prev[i]).length,
    moved: 0,
  };
}

/** 가장 길게 이어지는 증가 부분 수열의 길이. 순서를 지킨 요소의 수다. */
function longestIncreasing(values: number[]): number {
  const tails: number[] = [];
  for (const v of values) {
    const i = tails.findIndex((t) => t >= v);
    if (i < 0) tails.push(v);
    else tails[i] = v;
  }
  return tails.length;
}

/** key가 같은 것끼리 비교한다. 순서가 어긋난 요소만 옮긴다. */
export function diffByKey(prev: string[], next: string[]): DiffCount {
  const kept = next.filter((item) => prev.includes(item));
  return {
    created: next.length - kept.length,
    removed: prev.length - kept.length,
    updated: 0,
    moved: kept.length - longestIncreasing(kept.map((item) => prev.indexOf(item))),
  };
}

// ─── 쿠키를 보내는 조건 ───────────────────────────────────────────────

export type SameSite = "Strict" | "Lax" | "None";
export const COOKIE_REQUESTS = [
  { name: "같은 사이트 안에서 이동하거나 fetch로 요청", crossSite: false, topLevelGet: true },
  { name: "다른 사이트의 링크를 눌러 이 사이트로 이동", crossSite: true, topLevelGet: true },
  { name: "다른 사이트의 폼을 POST로 제출", crossSite: true, topLevelGet: false },
  { name: "다른 사이트에서 이미지나 fetch로 요청", crossSite: true, topLevelGet: false },
] as const;

/** 브라우저가 쿠키를 저장하는가. SameSite=None은 Secure가 있어야 한다. */
export const cookieStored = ({ sameSite, secure }: { sameSite: SameSite; secure: boolean }) => sameSite !== "None" || secure;

export function cookieSent(cookie: { sameSite: SameSite; secure: boolean }, request: { crossSite: boolean; topLevelGet: boolean }): boolean {
  if (!cookieStored(cookie)) return false;
  if (!request.crossSite || cookie.sameSite === "None") return true;
  return cookie.sameSite === "Lax" && request.topLevelGet;
}

// ─── CORS 판정 ─────────────────────────────────────────────────────────

export interface CorsCase {
  sameOrigin: boolean;
  method: "GET" | "POST" | "DELETE";
  /** Content-Type: application/json을 붙이는가 */
  json: boolean;
  credentials: boolean;
  /** 응답의 Access-Control-Allow-Origin */
  allowOrigin: "없음" | "*" | "이 페이지의 출처";
  /** Access-Control-Allow-Credentials: true */
  allowCredentials: boolean;
  /** 사전 요청에 필요한 메서드와 헤더를 허락하는가 */
  allowRest: boolean;
}

export interface CorsVerdict {
  preflight: boolean;
  /** 본 요청이 서버에 도착하는가 */
  sent: boolean;
  /** 스크립트가 응답을 읽을 수 있는가 */
  readable: boolean;
  reason: string;
}

export function corsVerdict(c: CorsCase): CorsVerdict {
  if (c.sameOrigin) return { preflight: false, sent: true, readable: true, reason: "출처가 같으므로 CORS 검사를 하지 않는다." };
  const preflight = c.method === "DELETE" || (c.method === "POST" && c.json);
  const denied =
    c.allowOrigin === "없음"
      ? "응답에 Access-Control-Allow-Origin 헤더가 없다."
      : c.credentials && c.allowOrigin === "*"
        ? "쿠키를 함께 보내는 요청에는 *를 사용할 수 없다. 허용할 출처를 정확히 지정해야 한다."
        : c.credentials && !c.allowCredentials
          ? "쿠키를 함께 보내는 요청에는 Access-Control-Allow-Credentials: true 응답 헤더도 필요하다."
          : null;
  if (preflight && (denied || !c.allowRest))
    return { preflight, sent: false, readable: false, reason: `사전 요청이 거부되어 본 요청을 보내지 않는다. ${denied ?? "사전 요청의 응답이 이 메서드나 헤더를 허락하지 않았다."}` };
  if (denied) return { preflight, sent: true, readable: false, reason: `요청은 서버에 도착해 처리되지만 스크립트가 응답을 읽지 못한다. ${denied}` };
  return { preflight, sent: true, readable: true, reason: preflight ? "사전 요청이 허용된 뒤 본 요청을 보냈고, 응답도 읽을 수 있다." : "단순 요청이므로 사전 요청 없이 바로 보냈고, 서버가 이 출처를 허용했으므로 응답을 읽을 수 있다." };
}
