import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "정렬 기준 조립하기",
    prompt: md`
표의 정렬 단추에 쓸 비교 함수를 만듭니다. 결과는 모두 \`toSorted\`에 넘깁니다.

- \`by(pick, order)\`: \`pick(항목)\`의 값으로 비교하는 함수를 돌려줍니다. \`order\`는 \`"asc"\`(생략했을 때)나 \`"desc"\`입니다.
  - 글은 준비된 \`collator.compare\`로 비교합니다. \`파일2\`가 \`파일10\`보다 앞입니다. 수는 크기로 비교합니다.
  - 값이 \`null\`이거나 \`undefined\`이면 **방향과 관계없이 맨 뒤**입니다.
- \`chain(...compares)\`: 앞의 기준에서 같을 때만 다음 기준으로 비교하는 함수를 돌려줍니다.
`,
    starter: js`
const collator = new Intl.Collator("ko", { numeric: true });

function by(pick, order = "asc") {
  return (a, b) => {
    // TODO: 빈 값, 글, 수를 나누어 비교하고 방향을 맞춥니다.
    return pick(a) - pick(b);
  };
}

function chain(...compares) {
  // TODO: 처음으로 0이 아닌 결과를 돌려주는 함수를 만듭니다.
  return compares[0];
}

const files = [
  { name: "파일10", size: 5 },
  { name: "파일2", size: null },
  { name: "파일1", size: 5 },
];
console.log(files.toSorted(by((f) => f.name)).map((f) => f.name));
console.log(files.toSorted(chain(by((f) => f.size, "desc"), by((f) => f.name))).map((f) => f.name));
`,
    tests: js`
const names = (list, compare) => list.toSorted(compare).map((x) => x.name);
const files = [{ name: "파일10", size: 5, at: 3 }, { name: "파일2", size: null, at: 1 }, { name: "파일1", size: 40, at: 2 }, { name: "파일3", at: 2 }];

test("by: 글은 사람이 읽는 순서로", () => {
  equal(names(files, by((f) => f.name)), ["파일1", "파일2", "파일3", "파일10"]);
});

test("by: 수는 크기로", () => {
  equal(names([{ name: "가", n: 10 }, { name: "나", n: 9 }, { name: "다", n: -1 }], by((x) => x.n)), ["다", "나", "가"]);
});

test("by: desc는 큰 것부터", () => {
  equal(names(files, by((f) => f.name, "desc")), ["파일10", "파일3", "파일2", "파일1"]);
  equal(names([{ name: "가", n: 10 }, { name: "나", n: 9 }, { name: "다", n: 100 }], by((x) => x.n, "desc")), ["다", "가", "나"]);
});

test("by: 빈 값은 어느 방향이든 맨 뒤", () => {
  equal(names(files, by((f) => f.size)), ["파일10", "파일1", "파일2", "파일3"], "작은 것부터 정렬했습니다. 파일2와 파일3에는 크기가 없습니다.");
  equal(names(files, by((f) => f.size, "desc")), ["파일1", "파일10", "파일2", "파일3"], "큰 것부터 정렬했습니다. 파일2와 파일3에는 크기가 없습니다.");
});

test("by: 0과 빈 글은 빈 값이 아니다", () => {
  equal(names([{ name: "가", n: 1 }, { name: "나", n: 0 }, { name: "다", n: null }], by((x) => x.n)), ["나", "가", "다"]);
});

test("chain: 같을 때만 다음 기준", () => {
  equal(names(files, chain(by((f) => f.at, "desc"), by((f) => f.name))), ["파일10", "파일1", "파일3", "파일2"]);
});

test("chain: 기준이 셋이어도, 하나도 없어도", () => {
  const list = [{ name: "가", a: 1, b: 1, c: 2 }, { name: "나", a: 1, b: 1, c: 1 }, { name: "다", a: 1, b: 0, c: 9 }, { name: "라", a: 0, b: 5, c: 5 }];
  equal(names(list, chain(by((x) => x.a), by((x) => x.b), by((x) => x.c))), ["라", "다", "나", "가"]);
  equal(names(list, chain()), ["가", "나", "다", "라"], "기준이 없으면 원래 순서입니다.");
});
`,
    hints: [
      "`by`가 돌려주는 함수에서 빈 값부터 처리합니다. 빈 값의 순서에는 방향을 적용하지 않습니다.",
      "두 값이 모두 비어 있으면 0, 앞의 것만 비어 있으면 양수, 뒤의 것만 비어 있으면 음수입니다. `null`과 `undefined`를 한 번에 확인하려면 `x == null`이나 `(x ?? null) === null`을 씁니다.",
      "빈 값이 아니면 `const result = typeof x === \"string\" ? collator.compare(x, y) : x - y;`를 구하고 `order === \"desc\" ? -result : result`를 돌려줍니다. `chain`은 `(a, b) => { for (const c of compares) { const r = c(a, b); if (r !== 0) return r; } return 0; }`입니다.",
    ],
    solution: js`
const collator = new Intl.Collator("ko", { numeric: true });
const isEmpty = (value) => value === null || value === undefined;

function by(pick, order = "asc") {
  const sign = order === "desc" ? -1 : 1;
  return (a, b) => {
    const x = pick(a), y = pick(b);
    if (isEmpty(x) || isEmpty(y)) return Number(isEmpty(x)) - Number(isEmpty(y));
    return sign * (typeof x === "string" ? collator.compare(x, y) : x - y);
  };
}

function chain(...compares) {
  return (a, b) => {
    for (const compare of compares) {
      const result = compare(a, b);
      if (result !== 0) return result;
    }
    return 0;
  };
}

const files = [
  { name: "파일10", size: 5 },
  { name: "파일2", size: null },
  { name: "파일1", size: 5 },
];
console.log(files.toSorted(by((f) => f.name)).map((f) => f.name));
console.log(files.toSorted(chain(by((f) => f.size, "desc"), by((f) => f.name))).map((f) => f.name));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "검사 규칙과 결과 기억",
    prompt: md`
**검사 규칙**은 값을 받아 문제가 있으면 안내하는 글을, 없으면 \`null\`을 돌려주는 함수입니다.

- \`minLength(n)\`: 앞뒤 빈칸을 뺀 글자가 \`n\`보다 적으면 \`"8글자 이상 적으십시오."\`처럼 답하는 규칙을 만듭니다.
- \`mustMatch(pattern, message)\`: 글이 정규식 \`pattern\`과 맞지 않으면 \`message\`를 답하는 규칙을 만듭니다.
- \`validator(...rules)\`: 규칙을 차례로 적용해 **처음 나온 안내**를 돌려주는 함수를 만듭니다. 모두 통과하면 \`null\`입니다. 안내가 나온 뒤의 규칙은 실행하지 않습니다.
- \`memoize(fn, keyOf)\`: 결과를 기억하는 함수를 만듭니다. 키는 \`keyOf(...args)\`이고, \`keyOf\`를 생략하면 첫 인자입니다. 결과가 \`undefined\`여도 다시 계산하지 않습니다.
`,
    starter: js`
function minLength(n) {
  // TODO: 규칙 함수를 돌려줍니다.
  return (value) => null;
}

function mustMatch(pattern, message) {
  return (value) => null;
}

function validator(...rules) {
  // TODO: 처음 나온 안내를 돌려주는 함수를 만듭니다.
  return (value) => null;
}

function memoize(fn, keyOf = (first) => first) {
  // TODO: Map에 결과를 담습니다.
  return fn;
}

const checkPassword = validator(minLength(8), mustMatch(/\d/, "숫자를 하나 이상 넣으십시오."));
console.log(checkPassword("abc"), checkPassword("abcdefgh"), checkPassword("abcdefg1"));
`,
    tests: js`
test("minLength: 만들 때의 수로 검사한다", () => {
  const eight = minLength(8), two = minLength(2);
  equal([eight("1234567"), eight("12345678"), two("가"), two("가나")], ["8글자 이상 적으십시오.", null, "2글자 이상 적으십시오.", null]);
});

test("minLength: 앞뒤 빈칸은 세지 않는다", () => {
  equal([minLength(3)("  가  "), minLength(3)(" 가나다 ")], ["3글자 이상 적으십시오.", null]);
});

test("mustMatch: 맞지 않을 때 안내를 돌려준다", () => {
  const digit = mustMatch(/\d/, "숫자를 넣으십시오.");
  equal([digit("abc"), digit("abc1"), digit("abc1")], ["숫자를 넣으십시오.", null, null]);
});

test("validator: 처음 나온 안내만 돌려준다", () => {
  const check = validator(minLength(4), mustMatch(/\d/, "숫자"), mustMatch(/[A-Z]/, "대문자"));
  equal([check("ab"), check("abcd"), check("abc1"), check("Abc1")], ["4글자 이상 적으십시오.", "숫자", "대문자", null]);
});

test("validator: 안내가 나온 뒤의 규칙은 실행하지 않는다", () => {
  let runs = 0;
  const counting = (value) => { runs++; return null; };
  equal(validator(() => "멈춤", counting)("글"), "멈춤");
  equal(runs, 0, "뒤의 규칙이 실행된 횟수입니다.");
  equal(validator()("글"), null, "규칙이 없으면 통과합니다.");
});

test("memoize: 같은 인자는 한 번만 계산한다", () => {
  let runs = 0;
  const square = memoize((n) => { runs++; return n * n; });
  equal([square(3), square(3), square(4), square(3)], [9, 9, 16, 9]);
  equal(runs, 2, "계산한 횟수입니다.");
});

test("memoize: undefined인 결과도 기억한다", () => {
  let runs = 0;
  const find = memoize((id) => { runs++; return undefined; });
  equal([find(1), find(1)], [undefined, undefined]);
  equal(runs, 1, "계산한 횟수입니다.");
});

test("memoize: keyOf로 키를 정하고 모든 인자를 넘긴다", () => {
  let runs = 0;
  const label = memoize((user, unit) => { runs++; return user.name + unit; }, (user, unit) => user.id + "/" + unit);
  equal([label({ id: 1, name: "하나" }, "님"), label({ id: 1, name: "하나" }, "님"), label({ id: 1, name: "하나" }, "씨")], ["하나님", "하나님", "하나씨"]);
  equal(runs, 2, "계산한 횟수입니다.");
});

test("memoize: 만든 함수마다 따로 기억한다", () => {
  const plus = memoize((n) => n + 1), minus = memoize((n) => n - 1);
  equal([plus(5), minus(5)], [6, 4]);
});
`,
    hints: [
      "네 함수 모두 `return (…) => { … }`로 끝납니다. 바깥에서 받은 값은 안쪽 함수가 그대로 씁니다.",
      "`memoize`의 Map은 바깥 함수 안에 두어야 만든 함수마다 따로 생깁니다. 이미 계산했는지는 `get`의 결과가 아니라 `has`로 확인해야 `undefined`를 구분합니다.",
      "`validator`는 `(value) => { for (const rule of rules) { const message = rule(value); if (message !== null) return message; } return null; }`를 돌려줍니다. `memoize`는 `(...args) => { const key = keyOf(...args); if (!saved.has(key)) saved.set(key, fn(...args)); return saved.get(key); }`입니다.",
    ],
    solution: js`
function minLength(n) {
  return (value) => (value.trim().length < n ? \`\${n}글자 이상 적으십시오.\` : null);
}

function mustMatch(pattern, message) {
  return (value) => (pattern.test(value) ? null : message);
}

function validator(...rules) {
  return (value) => {
    for (const rule of rules) {
      const message = rule(value);
      if (message !== null) return message;
    }
    return null;
  };
}

function memoize(fn, keyOf = (first) => first) {
  const saved = new Map();
  return (...args) => {
    const key = keyOf(...args);
    if (!saved.has(key)) saved.set(key, fn(...args));
    return saved.get(key);
  };
}

const checkPassword = validator(minLength(8), mustMatch(/\d/, "숫자를 하나 이상 넣으십시오."));
console.log(checkPassword("abc"), checkPassword("abcdefgh"), checkPassword("abcdefg1"));
`,
  },
]);
