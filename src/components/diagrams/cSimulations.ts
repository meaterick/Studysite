// C 언어 분야 실험의 계산 규칙. 화면(CExperiments.tsx)과 콘텐츠 테스트가 함께 쓴다.

// ─── 빌드 단계와 오류 ─────────────────────────────────────────────────

export const BUILD_STAGES = ["전처리", "컴파일", "링크", "실행", "결과 확인"] as const;

const BUILD_SOURCE = [
  "#include <stdio.h>",
  "",
  "int area(int width, int height) {",
  "    return width * height;",
  "}",
  "",
  "int main(void) {",
  '    printf("넓이: %d\\n", area(4, 5));',
  "    return 0;",
  "}",
];

export interface BuildCase {
  lines: string[];
  /** 고친 줄(0부터) */
  line?: number;
  /** 문제를 알아차리는 단계(0부터). 없으면 끝까지 맞게 끝난다. */
  stage?: number;
  /** 프로그램의 출력이나 도구가 알리는 내용 */
  message: string;
  reason: string;
}

const broken = (line: number, text: string | null, stage: number, message: string, reason: string): BuildCase => ({
  lines: text === null ? BUILD_SOURCE.map((l, i) => (i === 2 ? "int area(int width, int height);" : l)).filter((_, i) => i !== 3 && i !== 4) : BUILD_SOURCE.map((l, i) => (i === line ? text : l)),
  line,
  stage,
  message,
  reason,
});

export const BUILD_CASES: Record<string, BuildCase> = {
  "맞는 코드": { lines: BUILD_SOURCE, message: "넓이: 20", reason: "전처리부터 실행까지 네 단계가 모두 완료되었고 출력 결과도 맞다." },
  "헤더 이름 오타": broken(0, "#include <stdoi.h>", 0, "1번째 줄: stdoi.h 파일을 찾을 수 없다.", "전처리기는 #include가 있는 위치에 지정한 파일의 내용을 삽입한다. 파일을 찾지 못하면 이 단계에서 멈춘다."),
  "세미콜론 빠짐": broken(3, "    return width * height", 1, "4번째 줄: 문장 끝에 세미콜론(;)이 빠졌다.", "컴파일러는 문법과 자료형을 확인한다. 오류가 한 곳이라도 있으면 기계어를 만들지 않는다."),
  "이름 오타": broken(7, '    printf("넓이: %d\\n", aera(4, 5));', 1, "8번째 줄: aera라는 함수를 선언한 적이 없다.", "앞에서 선언하지 않은 이름을 사용하면 컴파일 오류가 발생한다."),
  "함수의 본문이 없음": broken(2, null, 2, "area의 정의를 찾을 수 없다.", "선언만 있어도 컴파일은 된다. 링커가 실행 파일을 만들 때 area의 기계어를 찾지 못해 실패한다."),
  "0으로 나누기": broken(3, "    return width / (height - 5);", 3, "4번째 줄에서 멈춤: 정수를 0으로 나누었다.", "문법에는 문제가 없으므로 프로그램이 만들어진다. 나누는 값이 0이라는 사실은 실행해야 드러난다."),
  "틀린 계산식": broken(3, "    return width + height;", 4, "넓이: 9", "어느 단계에서도 멈추지 않는다. 출력한 값 9를 기대한 값 20과 비교해야 계산식이 틀렸음을 알 수 있다."),
};

// ─── 정수의 형 변환 ───────────────────────────────────────────────────

export const INT_KINDS = {
  "unsigned char": { bits: 8, signed: false },
  "signed char": { bits: 8, signed: true },
  short: { bits: 16, signed: true },
  "unsigned int": { bits: 32, signed: false },
} as const;
export type IntKind = keyof typeof INT_KINDS;

/** int 값을 다른 정수형에 넣으면 아래쪽 비트만 남고, 부호가 있는 자료형은 남은 비트를 다시 부호 있는 수로 읽는다. */
export function convertInt(value: number, kind: IntKind) {
  const { bits, signed } = INT_KINDS[kind];
  const pattern = (value >>> 0).toString(2).padStart(32, "0");
  const kept = pattern.slice(32 - bits);
  const unsigned = parseInt(kept, 2);
  return { pattern, kept, result: signed && kept[0] === "1" ? unsigned - 2 ** bits : unsigned };
}

// ─── 콜 스택 ───────────────────────────────────────────────────────────

export const CALL_CODE = [
  "int square(int n) {",
  "    int result = n * n;",
  "    return result;",
  "}",
  "",
  "int sum_squares(int a, int b) {",
  "    int first = square(a);",
  "    int second = square(b);",
  "    return first + second;",
  "}",
  "",
  "int main(void) {",
  "    int total = sum_squares(3, 4);",
  '    printf("%d\\n", total);',
  "    return 0;",
  "}",
];

export interface CallFrame {
  name: string;
  vars: { name: string; value: number | null }[];
}

export interface CallStep {
  /** 방금 실행한 줄(0부터) */
  line: number;
  frames: CallFrame[];
  note: string;
  output: string;
}

/** 프로그램을 실제 순서대로 실행하며 줄마다 스택에 쌓인 함수와 변수를 적는다. */
export function callSteps(): CallStep[] {
  const steps: CallStep[] = [];
  const frames: CallFrame[] = [];
  let output = "";
  const mark = (line: number, note: string) => steps.push({ line, note, output, frames: frames.map((f) => ({ name: f.name, vars: f.vars.map((v) => ({ ...v })) })) });
  const enter = (name: string, params: Record<string, number>, locals: string[]) => {
    frames.push({ name, vars: [...Object.entries(params).map(([n, value]) => ({ name: n, value })), ...locals.map((n) => ({ name: n, value: null }))] });
  };
  const set = (name: string, value: number) => {
    frames.at(-1)!.vars.find((v) => v.name === name)!.value = value;
  };
  const leave = (value: number) => {
    frames.pop();
    return value;
  };

  const square = (n: number) => {
    enter("square", { n }, ["result"]);
    mark(0, `square가 시작되고 인자 ${n}의 값이 매개변수 n에 복사된다.`);
    set("result", n * n);
    mark(1, "n * n을 계산해 result에 대입한다.");
    mark(2, "result의 값을 반환하고 끝난다. n과 result는 다음 단계에서 사라진다.");
    return leave(n * n);
  };
  const sumSquares = (a: number, b: number) => {
    enter("sum_squares", { a, b }, ["first", "second"]);
    mark(5, "sum_squares가 시작된다. 아직 값을 대입하지 않은 변수의 값은 정해져 있지 않다.");
    set("first", square(a));
    mark(6, "square가 반환한 값을 first에 대입한다.");
    set("second", square(b));
    mark(7, "같은 함수를 다시 호출했지만 n과 result는 새로 만들어진 변수였다.");
    const value = frames.at(-1)!.vars[2].value! + frames.at(-1)!.vars[3].value!;
    mark(8, "두 값의 합을 반환하고 끝난다.");
    return leave(value);
  };

  enter("main", {}, ["total"]);
  mark(11, "프로그램은 main에서 시작한다.");
  const total = sumSquares(3, 4);
  set("total", total);
  mark(12, "반환받은 값을 total에 대입한다.");
  output = `${total}`;
  mark(13, "total의 값을 출력한다.");
  mark(14, "main이 끝나면 프로그램도 끝난다.");
  return steps;
}

// ─── 문자열과 버퍼 ─────────────────────────────────────────────────────

export type CopyMethod = "strcpy" | "snprintf";

export interface BufferCell {
  /** 칸에 든 바이트. null이면 아직 아무것도 쓰지 않아 정해지지 않은 값이다. */
  byte: number | null;
  shown: string;
  /** 버퍼 안의 칸인가 */
  inside: boolean;
  /** 이번 복사가 쓴 칸인가 */
  written: boolean;
}

const byteLabel = (byte: number) => (byte === 0 ? "\\0" : byte < 128 ? String.fromCharCode(byte) : byte.toString(16).toUpperCase());

/** 크기가 size인 배열에 text를 복사한 뒤의 메모리. strcpy는 크기를 모르고, snprintf는 끝의 \0을 포함해 size칸까지만 쓴다. */
export function copyToBuffer(text: string, size: number, method: CopyMethod) {
  const bytes = [...new TextEncoder().encode(text), 0];
  const written = method === "strcpy" ? bytes : bytes.length <= size ? bytes : [...bytes.slice(0, size - 1), 0];
  const cells = Array.from({ length: Math.max(size, written.length) }, (_, i): BufferCell => {
    const byte = i < written.length ? written[i] : null;
    return { byte, shown: byte === null ? "?" : byteLabel(byte), inside: i < size, written: i < written.length };
  });
  return {
    cells,
    /** 글과 끝의 \0을 모두 담는 데 필요한 칸 */
    needed: bytes.length,
    /** 배열 밖에 쓴 칸 */
    overflow: Math.max(0, written.length - size),
    /** 뒷부분이 잘렸는가 */
    truncated: written.length < bytes.length,
    length: written.length - 1,
  };
}

// ─── 주소와 포인터 ─────────────────────────────────────────────────────

/** 변수 a, b, p가 놓인 주소. p는 정수가 아니라 주소를 담는다. */
export const POINTER_ADDRESS = { a: 0x1000, b: 0x1004, p: 0x1008 } as const;

export interface PointerState {
  a: number;
  b: number;
  /** p가 가리키는 변수. null은 NULL이다. */
  p: "a" | "b" | null;
  /** NULL이 가리키는 곳을 읽거나 써서 멈췄는가 */
  crashed: boolean;
}

export const POINTER_START: PointerState = { a: 5, b: 9, p: null, crashed: false };
export const POINTER_STATEMENTS = ["p = &a;", "p = &b;", "*p = 7;", "*p = *p + 1;", "a = *p;", "p = NULL;"] as const;
export type PointerStatement = (typeof POINTER_STATEMENTS)[number];

export function runPointerStatement(state: PointerState, statement: PointerStatement): PointerState {
  if (state.crashed) return state;
  if (statement === "p = &a;") return { ...state, p: "a" };
  if (statement === "p = &b;") return { ...state, p: "b" };
  if (statement === "p = NULL;") return { ...state, p: null };
  if (state.p === null) return { ...state, crashed: true };
  if (statement === "a = *p;") return { ...state, a: state[state.p] };
  return { ...state, [state.p]: statement === "*p = 7;" ? 7 : state[state.p] + 1 };
}

// ─── 포인터 연산 ───────────────────────────────────────────────────────

export const ELEMENT_BYTES = { char: 1, int: 4, double: 8 } as const;
export type ElementKind = keyof typeof ELEMENT_BYTES;
export const ARITHMETIC_BASE = 1000;
export const ARITHMETIC_VALUES = [10, 20, 30, 40, 50];

/** p가 배열의 첫 칸을 가리킬 때 p + i의 주소와, 그 주소를 쓸 수 있는지 */
export function pointerAt(kind: ElementKind, index: number) {
  const length = ARITHMETIC_VALUES.length;
  return {
    address: ARITHMETIC_BASE + index * ELEMENT_BYTES[kind],
    value: index >= 0 && index < length ? ARITHMETIC_VALUES[index] : null,
    /** 마지막 칸 바로 다음의 주소. 만들고 비교할 수는 있지만 읽을 수는 없다. */
    end: index === length,
  };
}

// ─── 구조체의 배치 ─────────────────────────────────────────────────────

export const MEMBER_BYTES = { char: 1, short: 2, int: 4, double: 8 } as const;
export type MemberKind = keyof typeof MEMBER_BYTES;
export interface Member {
  kind: MemberKind;
  name: string;
}

/** 멤버는 적은 순서대로 놓이고, 각 멤버의 자리는 자기 크기의 배수에서 시작한다. 전체 크기는 가장 큰 멤버의 배수다. */
export function structLayout(members: Member[]) {
  let at = 0;
  const slots = members.map((m) => {
    const bytes = MEMBER_BYTES[m.kind];
    const offset = Math.ceil(at / bytes) * bytes;
    at = offset + bytes;
    return { ...m, offset, bytes };
  });
  const align = Math.max(1, ...slots.map((s) => s.bytes));
  const size = Math.ceil(at / align) * align;
  const used = slots.reduce((total, s) => total + s.bytes, 0);
  return { slots, size, padding: size - used };
}

// ─── 늘어나는 배열 ─────────────────────────────────────────────────────

export const GROWTHS = {
  "1개씩": (capacity: number) => capacity + 1,
  "100개씩": (capacity: number) => capacity + 100,
  "두 배씩": (capacity: number) => (capacity === 0 ? 1 : capacity * 2),
} as const;
export type Growth = keyof typeof GROWTHS;

/** 값을 n개 넣는 동안 배열을 다시 할당한 횟수와, 새 배열로 옮긴 값의 수 */
export function growthCost(n: number, growth: Growth) {
  let capacity = 0;
  let allocations = 0;
  let copies = 0;
  for (let count = 0; count < n; count++) {
    if (count === capacity) {
      capacity = GROWTHS[growth](capacity);
      allocations += 1;
      copies += count;
    }
  }
  return { allocations, copies, capacity, unused: capacity - n };
}

// ─── 연결 리스트 ───────────────────────────────────────────────────────

/** 노드의 next가 가리키는 노드 번호. null은 NULL, undefined는 아직 넣지 않은 값이다. */
export interface ListNode {
  value: number | undefined;
  next: number | null | undefined;
  freed: boolean;
}

export interface ListStep {
  code: string;
  note: string;
  nodes: Record<number, ListNode>;
  vars: Record<string, number | null>;
  /** 이 줄에서 일어난 문제 */
  error?: string;
}

export const LIST_TASKS = ["맨 앞에 삽입", "맨 앞에 삽입(순서가 틀림)", "가운데 삭제", "가운데 삭제(순서가 틀림)"] as const;
export type ListTask = (typeof LIST_TASKS)[number];

/** 10 → 20 → 30인 리스트에서 코드를 한 줄씩 실행한 모습. 번호 4는 새로 할당한 노드다. */
export function listSteps(task: ListTask): ListStep[] {
  const nodes: Record<number, ListNode> = { 1: { value: 10, next: 2, freed: false }, 2: { value: 20, next: 3, freed: false }, 3: { value: 30, next: null, freed: false } };
  const vars: Record<string, number | null> = { head: 1 };
  const steps: ListStep[] = [];
  const mark = (code: string, note: string, error?: string) => {
    steps.push({ code, note, error, nodes: Object.fromEntries(Object.entries(nodes).map(([id, n]) => [id, { ...n }])), vars: { ...vars } });
  };

  if (task === "맨 앞에 삽입" || task === "맨 앞에 삽입(순서가 틀림)") {
    mark("", "값이 5인 노드를 맨 앞에 삽입하려고 한다. head는 첫 노드를 가리킨다.");
    nodes[4] = { value: undefined, next: undefined, freed: false };
    vars.fresh = 4;
    mark("fresh = malloc(sizeof *fresh);", "새 노드를 할당한다. 값과 next는 아직 초기화하지 않았다.");
    nodes[4].value = 5;
    mark("fresh->value = 5;", "값 5를 저장한다.");
    if (task === "맨 앞에 삽입") {
      nodes[4].next = vars.head;
      mark("fresh->next = head;", "새 노드의 next가 지금의 첫 노드를 가리킨다.");
      vars.head = 4;
      mark("head = fresh;", "head가 새 노드를 가리킨다. 리스트는 5 → 10 → 20 → 30이 되었다.");
    } else {
      vars.head = 4;
      mark("head = fresh;", "head를 먼저 바꾸었다. 이제 값이 10인 노드를 가리키는 변수가 없다.");
      nodes[4].next = vars.head;
      mark("fresh->next = head;", "head가 이미 새 노드를 가리키므로 새 노드의 next가 새 노드 자신을 가리킨다.", "값이 10, 20, 30인 노드에 접근할 수 없고, 리스트를 차례로 읽으면 반복이 끝나지 않는다.");
    }
  } else {
    mark("", "값이 20인 노드를 삭제하려고 한다.");
    vars.prev = 1;
    vars.target = 2;
    mark("target = prev->next;", "prev는 삭제할 노드의 앞 노드를, target은 삭제할 노드를 가리킨다.");
    if (task === "가운데 삭제") {
      nodes[1].next = nodes[2].next;
      mark("prev->next = target->next;", "앞 노드의 next가 삭제할 노드의 다음 노드를 가리킨다. 이제 리스트를 차례로 읽어도 20은 나오지 않는다.");
      nodes[2].freed = true;
      mark("free(target);", "더는 사용하지 않는 노드를 해제한다. 리스트는 10 → 30이 되었다.");
    } else {
      nodes[2].freed = true;
      mark("free(target);", "노드를 먼저 해제했다. 앞 노드의 next는 이미 해제한 메모리를 가리킨다.");
      mark("prev->next = target->next;", "해제한 메모리에서 next를 읽는다.", "해제한 메모리를 읽었다. 이 사이트에서는 이 줄에서 실행이 중단되고, 다른 환경에서는 잘못된 값을 읽고 계속 실행될 수 있다.");
    }
  }
  return steps;
}

// ─── 정렬의 비교 횟수 ─────────────────────────────────────────────────

export const SORT_ALGOS = ["선택 정렬", "삽입 정렬", "병합 정렬", "퀵 정렬"] as const;
export type SortAlgo = (typeof SORT_ALGOS)[number];
export const SORT_INPUTS = ["무작위", "이미 정렬됨", "거꾸로"] as const;
export type SortInput = (typeof SORT_INPUTS)[number];

/** 레슨의 C 코드와 같은 난수: next = next * 1103515245 + 12345 (32비트) */
export function sortValues(kind: SortInput, n: number): number[] {
  if (kind === "이미 정렬됨") return Array.from({ length: n }, (_, i) => i);
  if (kind === "거꾸로") return Array.from({ length: n }, (_, i) => n - i);
  let next = 1;
  return Array.from({ length: n }, () => {
    next = (Math.imul(next, 1103515245) + 12345) >>> 0;
    return (next >>> 16) % 10000;
  });
}

/** 정렬하면서 두 값을 비교한 횟수 */
export function sortComparisons(algo: SortAlgo, input: readonly number[]): { sorted: number[]; comparisons: number } {
  const v = [...input];
  let comparisons = 0;
  const less = (a: number, b: number) => {
    comparisons += 1;
    return a < b;
  };
  const swap = (i: number, j: number) => {
    [v[i], v[j]] = [v[j], v[i]];
  };

  if (algo === "선택 정렬") {
    for (let i = 0; i < v.length - 1; i++) {
      let best = i;
      for (let j = i + 1; j < v.length; j++) if (less(v[j], v[best])) best = j;
      swap(i, best);
    }
  } else if (algo === "삽입 정렬") {
    for (let i = 1; i < v.length; i++) {
      const value = v[i];
      let j = i;
      while (j > 0 && less(value, v[j - 1])) {
        v[j] = v[j - 1];
        j -= 1;
      }
      v[j] = value;
    }
  } else if (algo === "병합 정렬") {
    const sort = (lo: number, hi: number) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid, hi);
      const left = v.slice(lo, mid);
      let [i, j, k] = [0, mid, lo];
      while (i < left.length && j < hi) v[k++] = less(v[j], left[i]) ? v[j++] : left[i++];
      while (i < left.length) v[k++] = left[i++];
    };
    sort(0, v.length);
  } else {
    // 마지막 값을 기준으로 나눈다. 이미 정렬된 배열에서는 한쪽이 늘 비어 비교가 가장 많다.
    const ranges: [number, number][] = [[0, v.length - 1]];
    while (ranges.length > 0) {
      const [lo, hi] = ranges.pop()!;
      if (lo >= hi) continue;
      let store = lo;
      for (let i = lo; i < hi; i++) if (less(v[i], v[hi])) swap(i, store++);
      swap(store, hi);
      ranges.push([lo, store - 1], [store + 1, hi]);
    }
  }
  return { sorted: v, comparisons };
}

// ─── 이분 탐색 ─────────────────────────────────────────────────────────

export const SEARCH_VALUES = [3, 8, 12, 17, 21, 26, 30, 35, 41, 48, 52, 59, 63, 70, 77];

export interface SearchStep {
  lo: number;
  hi: number;
  mid: number;
  result: "찾음" | "왼쪽으로" | "오른쪽으로";
}

/** 남은 범위 [lo, hi)의 가운데와 비교하며 절반을 버린다. */
export function searchSteps(values: readonly number[], target: number): { steps: SearchStep[]; index: number } {
  const steps: SearchStep[] = [];
  let lo = 0;
  let hi = values.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (values[mid] === target) {
      steps.push({ lo, hi, mid, result: "찾음" });
      return { steps, index: mid };
    }
    if (values[mid] < target) {
      steps.push({ lo, hi, mid, result: "오른쪽으로" });
      lo = mid + 1;
    } else {
      steps.push({ lo, hi, mid, result: "왼쪽으로" });
      hi = mid;
    }
  }
  return { steps, index: -1 };
}

// ─── 해시 테이블 ───────────────────────────────────────────────────────

export const HASHES = ["문자 코드의 합", "31을 곱하며 더하기"] as const;
export type HashKind = (typeof HASHES)[number];
export const HASH_WORDS = ["stop", "pots", "spot", "tops", "listen", "silent", "apple", "pear", "grape", "melon", "peach", "plum"];

/** 32비트 부호 없는 정수로 계산한 해시. C의 unsigned int와 값이 같다. */
export function hashWord(word: string, kind: HashKind): number {
  let hash = 0;
  for (const byte of new TextEncoder().encode(word)) hash = (Math.imul(hash, kind === "문자 코드의 합" ? 1 : 31) + byte) >>> 0;
  return hash;
}

/** 단어를 버킷에 차례로 붙인 모습과, 단어 하나를 찾을 때 비교하는 단어의 수(평균) */
export function hashBuckets(words: readonly string[], count: number, kind: HashKind) {
  const buckets: string[][] = Array.from({ length: count }, () => []);
  for (const word of words) buckets[hashWord(word, kind) % count].push(word);
  const visited = buckets.reduce((total, b) => total + (b.length * (b.length + 1)) / 2, 0);
  return { buckets, longest: Math.max(...buckets.map((b) => b.length)), average: visited / words.length };
}

// ─── 캐시와 배열을 훑는 순서 ───────────────────────────────────────────

/** 캐시 한 줄에 들어가는 int의 수 */
export const CACHE_LINE_INTS = 4;
export type Traversal = "행을 따라" | "열을 따라";

/** n × n 배열을 훑을 때 칸마다 캐시에 있었는지. 캐시가 가득 차면 가장 오래 쓰지 않은 줄을 버린다. */
export function cacheHits(n: number, order: Traversal, lines: number) {
  const cache: number[] = [];
  const hit = Array.from({ length: n }, () => Array.from({ length: n }, () => false));
  let misses = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const [row, col] = order === "행을 따라" ? [i, j] : [j, i];
      const line = Math.floor((row * n + col) / CACHE_LINE_INTS);
      const at = cache.indexOf(line);
      if (at >= 0) {
        cache.splice(at, 1);
        hit[row][col] = true;
      } else {
        misses += 1;
        if (cache.length === lines) cache.shift();
      }
      cache.push(line);
    }
  }
  return { hit, misses, accesses: n * n };
}
