import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "정렬 기준을 조합하는 비교 함수",
    prompt: md`
파일 목록을 표로 표시하고, 이름이나 크기 버튼을 누르면 그 기준으로 정렬하려고 합니다. 정렬에 사용할 비교 함수를 만들어 반환하는 함수 두 개를 완성합니다. 반환한 비교 함수는 \`toSorted\`에 전달합니다.

**1. \`by(pick, order)\`**

- 전달받는 값: \`pick\`은 항목에서 비교할 값을 구하는 함수이며, 예를 들면 \`(f) => f.size\`입니다. \`order\`는 오름차순이면 \`"asc"\`, 내림차순이면 \`"desc"\`이고, 생략하면 \`"asc"\`입니다.
- 반환하는 값: 두 항목에서 \`pick\`으로 구한 값을 비교하는 함수입니다.

규칙은 다음과 같습니다.

1. 구한 값이 문자열이면 시작 코드의 \`collator.compare(x, y)\`로 비교합니다. \`collator\`는 언어의 규칙에 맞게 문자열의 순서를 비교하는 객체입니다. 문자열에 든 숫자를 수의 크기로 비교하므로 \`파일2\`가 \`파일10\`보다 앞입니다.
2. 구한 값이 수이면 크기로 비교합니다.
3. 구한 값이 \`null\`이거나 \`undefined\`인 항목은 **정렬 방향과 관계없이 맨 뒤**에 놓습니다. 0과 빈 문자열은 값이 있는 것으로 처리합니다.

**2. \`chain(...compares)\`**

- 전달받는 값: 비교 함수 여러 개입니다.
- 반환하는 값: 전달받은 비교 함수를 차례로 실행해 순서를 정하는 비교 함수입니다.

규칙은 다음과 같습니다.

1. 앞의 기준에서 결과가 0일 때만 다음 기준으로 비교합니다.
2. 모든 기준의 결과가 0이거나 전달받은 비교 함수가 없으면 0을 반환합니다.

**예**

시작 코드의 \`files\`를 정렬한 결과입니다.

- 이름의 오름차순 \`by((f) => f.name)\`: \`["파일1", "파일2", "파일10"]\`
- 크기의 내림차순, 크기가 같으면 이름의 오름차순 \`chain(by((f) => f.size, "desc"), by((f) => f.name))\`: \`["파일1", "파일10", "파일2"]\`

둘째 예에서 \`파일1\`과 \`파일10\`은 크기가 5로 같아 이름으로 비교합니다. \`파일2\`는 크기가 \`null\`이므로 맨 뒤입니다.
`,
    starter: js`
const collator = new Intl.Collator("ko", { numeric: true });

function by(pick, order = "asc") {
  return (a, b) => {
    // TODO: 빈 값(null, undefined), 문자열, 수를 나누어 비교하고
    // 정렬 방향을 적용합니다.
    return pick(a) - pick(b);
  };
}

function chain(...compares) {
  // TODO: 기준을 차례로 실행해 처음으로 0이 아닌 결과를 반환하는
  // 비교 함수를 반환합니다.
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

test("by: 문자열은 collator.compare로 비교한다", () => {
  equal(names(files, by((f) => f.name)), ["파일1", "파일2", "파일3", "파일10"]);
});

test("by: 수는 크기로 비교한다", () => {
  equal(names([{ name: "가", n: 10 }, { name: "나", n: 9 }, { name: "다", n: -1 }], by((x) => x.n)), ["다", "나", "가"]);
});

test("by: desc이면 내림차순으로 정렬한다", () => {
  equal(names(files, by((f) => f.name, "desc")), ["파일10", "파일3", "파일2", "파일1"]);
  equal(names([{ name: "가", n: 10 }, { name: "나", n: 9 }, { name: "다", n: 100 }], by((x) => x.n, "desc")), ["다", "가", "나"]);
});

test("by: null과 undefined는 정렬 방향과 관계없이 맨 뒤에 놓는다", () => {
  equal(names(files, by((f) => f.size)), ["파일10", "파일1", "파일2", "파일3"], "오름차순으로 정렬했습니다. 파일2와 파일3에는 크기가 없습니다.");
  equal(names(files, by((f) => f.size, "desc")), ["파일1", "파일10", "파일2", "파일3"], "내림차순으로 정렬했습니다. 파일2와 파일3에는 크기가 없습니다.");
});

test("by: 0은 값이 있는 것으로 처리한다", () => {
  equal(names([{ name: "가", n: 1 }, { name: "나", n: 0 }, { name: "다", n: null }], by((x) => x.n)), ["나", "가", "다"]);
});

test("chain: 앞의 기준에서 같을 때만 다음 기준으로 비교한다", () => {
  equal(names(files, chain(by((f) => f.at, "desc"), by((f) => f.name))), ["파일10", "파일1", "파일3", "파일2"]);
});

test("chain: 기준이 세 개일 때와 하나도 없을 때를 처리한다", () => {
  const list = [{ name: "가", a: 1, b: 1, c: 2 }, { name: "나", a: 1, b: 1, c: 1 }, { name: "다", a: 1, b: 0, c: 9 }, { name: "라", a: 0, b: 5, c: 5 }];
  equal(names(list, chain(by((x) => x.a), by((x) => x.b), by((x) => x.c))), ["라", "다", "나", "가"]);
  equal(names(list, chain()), ["가", "나", "다", "라"], "기준이 없으면 원래 순서를 유지해야 합니다.");
});
`,
    hints: [
      "`by`가 반환하는 비교 함수부터 완성합니다. 먼저 두 항목의 값을 `pick(a)`와 `pick(b)`로 구합니다. 그다음 빈 값(`null`, `undefined`)이 있는 경우를 처리하고, 남은 경우를 문자열과 수로 나누어 비교합니다. 정렬 방향은 마지막에 적용합니다. 빈 값의 순서에는 정렬 방향을 적용하지 않습니다.",
      "구한 값을 `x`와 `y`라 하면, 둘 다 비어 있을 때 0을 반환합니다. `x`만 비어 있으면 `a`가 뒤에 와야 하므로 양수를, `y`만 비어 있으면 음수를 반환합니다. 빈 값인지는 `x === null || x === undefined`로 확인합니다. `!x`로 확인하면 0과 빈 문자열까지 빈 값으로 처리하게 됩니다.",
      "빈 값이 없으면 `typeof x === \"string\"`으로 문자열인지 확인합니다. 문자열이면 `collator.compare(x, y)`, 수이면 `x - y`를 `result`에 저장합니다. `order === \"desc\" ? -result : result`를 반환하면 내림차순일 때 부호가 반대가 됩니다. `chain`은 `(a, b) => { … }` 형태의 함수를 반환합니다. 그 안에서 `for (const compare of compares)`로 반복하며 `const result = compare(a, b);`를 구합니다. `if (result !== 0) return result;`를 실행하고, 반복이 끝나면 0을 반환합니다.",
    ],
    solution: js`
const collator = new Intl.Collator("ko", { numeric: true });
const isEmpty = (value) => value === null || value === undefined;

function by(pick, order = "asc") {
  const sign = order === "desc" ? -1 : 1;
  return (a, b) => {
    const x = pick(a), y = pick(b);
    // 빈 값은 1, 아니면 0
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
    title: "입력 검사 규칙과 메모이제이션",
    prompt: md`
회원 가입 화면의 입력값을 검사하는 함수 세 개와, 계산한 결과를 저장해 다시 사용하는 함수 하나를 완성합니다. 네 함수는 모두 **함수를 반환합니다**.

이 실습에서 **검사 규칙**은 문자열을 전달받아, 문제가 있으면 안내 문장을 반환하고 문제가 없으면 \`null\`을 반환하는 함수입니다.

1. \`minLength(n)\`: 앞뒤 공백을 제외한 문자열의 길이가 \`n\`보다 작으면 \`"8글자 이상 적으십시오."\`를 반환하는 검사 규칙을 만들어 반환합니다. 8의 위치에는 \`n\`의 값이 들어갑니다.
2. \`mustMatch(pattern, message)\`: 문자열이 정규 표현식 \`pattern\`과 일치하지 않으면 \`message\`를 반환하는 검사 규칙을 만들어 반환합니다.
3. \`validator(...rules)\`: 검사 규칙을 여러 개 전달받아, 규칙을 차례로 적용하고 **처음 나온 안내 문장**을 반환하는 함수를 만들어 반환합니다. 안내 문장이 나온 뒤의 규칙은 실행하지 않습니다. 모두 통과하거나 규칙이 없으면 \`null\`입니다.
4. \`memoize(fn, keyOf)\`: 함수 \`fn\`의 결과를 Map에 저장해 다시 사용하는 함수를 만들어 반환합니다. 반환한 함수는 전달받은 모든 인자를 \`fn\`에 전달합니다. \`keyOf\`는 Map의 키를 구하는 함수입니다. 전달받은 모든 인자로 \`keyOf\`를 호출한 결과를 키로 사용하고, \`keyOf\`를 생략하면 첫 인자를 키로 사용합니다. \`fn\`의 결과가 \`undefined\`여도 저장하고 다시 계산하지 않습니다.

**예**

시작 코드의 \`checkPassword\`는 8글자 이상인지 검사한 다음, 숫자가 있는지 검사합니다.

- \`checkPassword("abc")\`의 결과는 \`"8글자 이상 적으십시오."\`입니다. 첫 규칙에서 안내 문장이 나왔으므로 둘째 규칙은 실행하지 않습니다.
- \`checkPassword("abcdefgh")\`의 결과는 \`"숫자를 하나 이상 넣으십시오."\`입니다.
- \`checkPassword("abcdefg1")\`의 결과는 \`null\`입니다.
- \`const square = memoize((n) => n * n);\`을 선언하고 \`square(3)\`을 두 번 호출하면 두 번 모두 \`9\`를 반환하지만, 계산은 한 번만 합니다.
`,
    starter: js`
function minLength(n) {
  // TODO: 길이를 검사해 안내 문장이나 null을 반환하는 함수를 반환합니다.
  return (value) => null;
}

function mustMatch(pattern, message) {
  return (value) => null;
}

function validator(...rules) {
  // TODO: 규칙을 차례로 적용해 처음 나온 안내 문장을
  // 반환하는 함수를 반환합니다.
  return (value) => null;
}

function memoize(fn, keyOf = (first) => first) {
  // TODO: 결과를 Map에 저장하고, 같은 키이면 저장한 결과를
  // 반환하는 함수를 반환합니다.
  return fn;
}

const checkPassword = validator(minLength(8), mustMatch(/\d/, "숫자를 하나 이상 넣으십시오."));
console.log(checkPassword("abc"), checkPassword("abcdefgh"), checkPassword("abcdefg1"));
`,
    tests: js`
test("minLength: 전달받은 n을 기준으로 길이를 검사한다", () => {
  const eight = minLength(8), two = minLength(2);
  equal([eight("1234567"), eight("12345678"), two("가"), two("가나")], ["8글자 이상 적으십시오.", null, "2글자 이상 적으십시오.", null]);
});

test("minLength: 앞뒤 공백은 길이에 포함하지 않는다", () => {
  equal([minLength(3)("  가  "), minLength(3)(" 가나다 ")], ["3글자 이상 적으십시오.", null]);
});

test("mustMatch: 일치하지 않을 때만 안내 문장을 반환한다", () => {
  const digit = mustMatch(/\d/, "숫자를 넣으십시오.");
  equal([digit("abc"), digit("abc1"), digit("abc1")], ["숫자를 넣으십시오.", null, null]);
});

test("validator: 처음 나온 안내 문장만 반환한다", () => {
  const check = validator(minLength(4), mustMatch(/\d/, "숫자"), mustMatch(/[A-Z]/, "대문자"));
  equal([check("ab"), check("abcd"), check("abc1"), check("Abc1")], ["4글자 이상 적으십시오.", "숫자", "대문자", null]);
});

test("validator: 안내 문장이 나온 뒤의 규칙은 실행하지 않는다", () => {
  let runs = 0;
  const counting = (value) => { runs++; return null; };
  equal(validator(() => "멈춤", counting)("글"), "멈춤");
  equal(runs, 0, "뒤의 규칙이 실행된 횟수입니다.");
  equal(validator()("글"), null, "규칙이 없으면 null을 반환해야 합니다.");
});

test("memoize: 같은 인자로는 한 번만 계산한다", () => {
  let runs = 0;
  const square = memoize((n) => { runs++; return n * n; });
  equal([square(3), square(3), square(4), square(3)], [9, 9, 16, 9]);
  equal(runs, 2, "계산한 횟수입니다.");
});

test("memoize: undefined인 결과도 저장한다", () => {
  let runs = 0;
  const find = memoize((id) => { runs++; return undefined; });
  equal([find(1), find(1)], [undefined, undefined]);
  equal(runs, 1, "계산한 횟수입니다.");
});

test("memoize: keyOf로 키를 정하고 fn에 모든 인자를 전달한다", () => {
  let runs = 0;
  const label = memoize((user, unit) => { runs++; return user.name + unit; }, (user, unit) => user.id + "/" + unit);
  equal([label({ id: 1, name: "하나" }, "님"), label({ id: 1, name: "하나" }, "님"), label({ id: 1, name: "하나" }, "씨")], ["하나님", "하나님", "하나씨"]);
  equal(runs, 2, "계산한 횟수입니다.");
});

test("memoize: 반환한 함수마다 결과를 따로 저장한다", () => {
  const plus = memoize((n) => n + 1), minus = memoize((n) => n - 1);
  equal([plus(5), minus(5)], [6, 4]);
});
`,
    hints: [
      "네 함수는 모두 함수를 반환하므로 `return (…) => { … };` 형태로 작성합니다. 바깥 함수가 전달받은 `n`, `pattern`, `rules`, `fn`은 반환한 함수 안에서도 사용할 수 있습니다. 가장 짧은 `minLength`부터 작성합니다. `value.trim().length`가 `n`보다 작은지 비교해 안내 문장이나 `null`을 반환합니다.",
      "`memoize`의 Map은 `memoize` 안에서, 반환할 함수의 바깥에 만듭니다. 반환할 함수 안에 만들면 호출할 때마다 빈 Map이 새로 만들어져 저장한 결과를 다시 사용할 수 없습니다. 이미 계산했는지는 `has`로 확인합니다. `get`의 결과로 확인하면 `undefined`를 저장한 경우와 저장하지 않은 경우를 구분할 수 없습니다.",
      "`mustMatch`는 `(value) => (pattern.test(value) ? null : message)`를 반환합니다. `validator`가 반환하는 함수에서는 `for (const rule of rules)`로 반복하며 `const message = rule(value);`를 구합니다. `if (message !== null) return message;`를 실행하고, 반복이 끝나면 `null`을 반환합니다. `memoize`가 반환하는 함수는 `(...args) => { … }` 형태입니다. 먼저 `const key = keyOf(...args);`로 키를 구합니다. `if (!saved.has(key)) saved.set(key, fn(...args));`를 실행한 뒤 `saved.get(key)`를 반환합니다.",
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
