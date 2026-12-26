import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "합계가 맞도록 금액 나누기",
    prompt: md`
여러 사람이 금액을 나누어 낼 때 합계가 1원도 어긋나지 않게 계산하는 함수 세 개를 완성합니다. 전달받는 금액은 모두 원 단위의 정수이고, 반환하는 금액도 모두 정수여야 합니다.

\`splitEvenly(total, people)\`는 금액을 똑같이 나눕니다.

- **전달받는 값**: 전체 금액 \`total\`과 사람 수 \`people\`
- **반환하는 값**: 한 사람씩 낼 금액을 차례로 저장한 배열

1. 두 사람의 금액 차이는 1원을 넘지 않습니다.
2. 1원을 더 내는 사람이 배열의 앞에 옵니다.
3. 배열의 합은 언제나 \`total\`입니다.

예: \`splitEvenly(10000, 3)\`은 \`[3334, 3333, 3333]\`을 반환합니다.

\`splitByRatio(total, ratios)\`는 금액을 비율에 따라 나눕니다.

- **전달받는 값**: 전체 금액 \`total\`과 각자의 비율을 저장한 배열 \`ratios\`
- **반환하는 값**: \`ratios\`와 같은 순서로 각자의 금액을 저장한 배열

1. 각자의 몫은 \`total\`에 자신의 비율을 곱하고 비율의 합으로 나눈 값입니다. 소수점 아래는 버립니다.
2. 버린 뒤 남은 금액은 배열의 앞에서부터 1원씩 더합니다.
3. 배열의 합은 언제나 \`total\`입니다.

예: \`splitByRatio(100, [3, 3, 1])\`에서 각자의 몫은 42원, 42원, 14원이고 2원이 남습니다. 앞의 두 사람에게 1원씩 더한 \`[43, 43, 14]\`를 반환합니다.

\`addTax(price)\`는 부가세 10%를 계산합니다.

- **전달받는 값**: 부가세를 더하기 전의 가격 \`price\`
- **반환하는 값**: 가격 \`price\`, 부가세 \`tax\`, 둘의 합 \`total\`을 속성으로 저장한 객체

부가세는 \`price\`의 10%를 원 단위로 **한 번만** 반올림한 정수입니다. 예: \`addTax(1235)\`는 \`{ price: 1235, tax: 124, total: 1359 }\`를 반환합니다.
`,
    starter: js`
function splitEvenly(total, people) {
  // TODO: 한 사람의 몫을 정수로 구하고, 남은 금액을
  // 앞사람부터 1원씩 더합니다.
  // Array(3).fill(x)는 x가 세 번 들어 있는 배열 [x, x, x]를 만듭니다.
  return Array(people).fill(total / people);
}

function splitByRatio(total, ratios) {
  // TODO: 비율에 따라 나눈 몫을 버림하고, 남은 금액을
  // 앞에서부터 1원씩 더합니다.
  return ratios;
}

function addTax(price) {
  // TODO: 부가세를 정수로 반올림하고, total은 반올림한 부가세로 계산합니다.
  return { price, tax: price * 0.1, total: price * 1.1 };
}

console.log(splitEvenly(10000, 3));
console.log(splitByRatio(1000, [1, 1, 1]), splitByRatio(9999, [2, 1]));
console.log(addTax(1235));
`,
    tests: js`
const sum = (list) => list.reduce((a, b) => a + b, 0);

test("splitEvenly: 앞사람이 1원 더 낸다", () => {
  equal([splitEvenly(10000, 3), splitEvenly(11, 4), splitEvenly(9000, 3)], [[3334, 3333, 3333], [3, 3, 3, 2], [3000, 3000, 3000]]);
});

test("splitEvenly: 금액이 사람 수보다 적어도 합이 맞다", () => {
  equal([splitEvenly(2, 3), splitEvenly(0, 2)], [[1, 1, 0], [0, 0]]);
});

test("splitByRatio: 비율에 따라 나누고 남은 금액을 앞에서부터 1원씩 더한다", () => {
  equal([splitByRatio(9999, [2, 1]), splitByRatio(1000, [1, 1, 1]), splitByRatio(100, [3, 3, 1])], [[6666, 3333], [334, 333, 333], [43, 43, 14]]);
});

test("splitByRatio: 비율이 소수여도 합이 맞는 정수이다", () => {
  for (const [total, ratios] of [[10007, [0.1, 0.2, 0.7]], [1, [5, 5]], [999999, [33.3, 33.3, 33.4]]]) {
    const parts = splitByRatio(total, ratios);
    ok(parts.length === ratios.length && parts.every((p) => Number.isInteger(p) && p >= 0), "정수가 아닌 금액이 있습니다: " + show(parts));
    equal(sum(parts), total, "splitByRatio(" + total + ", " + show(ratios) + ")의 합입니다.");
  }
});

test("addTax: 부가세를 반올림한 정수", () => {
  equal([addTax(1235), addTax(12000), addTax(4)], [{ price: 1235, tax: 124, total: 1359 }, { price: 12000, tax: 1200, total: 13200 }, { price: 4, tax: 0, total: 4 }]);
});
`,
    hints: [
      "`splitEvenly`부터 완성합니다. 본문의 예처럼 `Math.floor`로 한 사람의 몫을 구합니다. 전체 금액에서 몫의 합을 빼 남은 금액을 구하고, 그만큼 앞에서부터 1원씩 더합니다. `splitByRatio`도 몫을 구하는 식만 다르고 순서는 같습니다.",
      "남은 금액은 나머지 연산이 아니라 `total`에서 버림한 몫의 합을 빼서 구합니다. 비율이 소수이면 몫의 계산에 오차가 생길 수 있지만, 이렇게 구하면 합이 맞습니다. `addTax`의 `total`은 `price * 1.1`이 아니라 `price`에 반올림한 `tax`를 더한 값입니다.",
      "비율의 합은 `const whole = ratios.reduce((a, b) => a + b, 0);`으로 구합니다. 몫은 `const parts = ratios.map((r) => Math.floor((total * r) / whole));`입니다. 남은 금액은 `let rest = total - parts.reduce((a, b) => a + b, 0);`입니다. 마지막으로 `parts.map((p) => (rest-- > 0 ? p + 1 : p))`를 반환합니다. `rest-- > 0`은 `rest`를 0과 비교한 다음 `rest`를 1 줄입니다. `splitEvenly`는 `splitByRatio(total, Array(people).fill(1))`을 반환하면 됩니다.",
    ],
    solution: js`
function splitEvenly(total, people) {
  // 모든 사람의 비율이 1입니다.
  return splitByRatio(total, Array(people).fill(1));
}

function splitByRatio(total, ratios) {
  const whole = ratios.reduce((a, b) => a + b, 0);   // 비율의 합
  const parts = ratios.map((ratio) => Math.floor((total * ratio) / whole));
  let rest = total - parts.reduce((a, b) => a + b, 0);
  // rest-- > 0은 rest를 0과 비교한 다음 rest를 1 줄입니다.
  return parts.map((part) => (rest-- > 0 ? part + 1 : part));
}

function addTax(price) {
  const tax = Math.round(price * 0.1);
  return { price, tax, total: price + tax };
}

console.log(splitEvenly(10000, 3));
console.log(splitByRatio(1000, [1, 1, 1]), splitByRatio(9999, [2, 1]));
console.log(addTax(1235));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "금액의 형식을 확인하고 수로 바꾸기",
    prompt: md`
사용자가 입력한 금액을 정수로 바꾸는 함수와, 계산할 때 틀리기 쉬운 경우를 처리하는 함수 두 개를 완성합니다. 금액의 뜻이 분명하지 않으면 추측하지 않고 \`null\`을 반환합니다.

\`readWon(text)\`는 금액을 나타낸 문자열을 정수로 바꿉니다.

- **전달받는 값**: 사용자가 입력한 문자열 \`text\`
- **반환하는 값**: 원 단위의 정수. 아래 규칙에 맞지 않으면 \`null\`

1. 숫자 뒤에 \`원\`이 있어도 되고, 문자열의 앞뒤와 \`원\` 앞에 공백이 있어도 됩니다. \`12000\`, \`12,000\`, \`12,000원\`, \` 12,000 원 \`은 모두 \`12000\`입니다.
2. 쉼표는 하나도 없거나, 뒤에서부터 세 자리마다 있어야 합니다. \`12,00\`, \`1,2000\`, \`,100\`은 \`null\`입니다.
3. 빈 문자열, 소수, 음수, \`1e3\`, 다른 문자가 섞인 문자열은 \`null\`입니다.
4. \`Number.MAX_SAFE_INTEGER\`보다 커서 정확히 저장할 수 없는 수도 \`null\`입니다.

\`average(numbers)\`는 수의 배열 \`numbers\`를 전달받아 평균을 반환합니다. 빈 배열이면 \`null\`을 반환합니다. 예: \`average([1, 2, 6])\`은 \`3\`입니다.

\`sameNumber(a, b)\`는 두 수의 차이가 $10^{-9}$보다 작으면 \`true\`, 아니면 \`false\`를 반환합니다. 예: \`sameNumber(0.1 + 0.2, 0.3)\`은 \`true\`입니다.
`,
    starter: js`
function readWon(text) {
  // TODO: 정규식으로 형식을 확인한 뒤 수로 바꿉니다.
  return Number(text);
}

function average(numbers) {
  // TODO: 빈 배열이면 먼저 null을 반환합니다.
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

function sameNumber(a, b) {
  // TODO: 두 수의 차이가 1e-9보다 작은지 확인합니다.
  return a === b;
}

console.log(readWon("12,000원"), readWon(""), readWon("12,00"));
console.log(average([]), sameNumber(0.1 + 0.2, 0.3));
`,
    tests: js`
test("readWon: 여러 형식의 금액을 읽는다", () => {
  equal(["12000", "12,000", "12,000원", " 12,000 원 ", "0", "1,234,567", "999"].map(readWon), [12000, 12000, 12000, 12000, 0, 1234567, 999]);
});

test("readWon: 쉼표의 위치가 틀리면 null", () => {
  equal(["12,00", "1,2000", ",100", "1,,000", "1234,567", "100,"].map(readWon), Array(6).fill(null), "차례로 12,00 / 1,2000 / ,100 / 1,,000 / 1234,567 / 100,의 결과입니다.");
});

test("readWon: 비었거나 금액이 아니면 null", () => {
  equal(["", "  ", "원", "12.5", "-500", "1e3", "0x10", "약 1000원", "12px"].map(readWon), Array(9).fill(null), "차례로 빈 문자열, 공백, 원, 12.5, -500, 1e3, 0x10, 약 1000원, 12px의 결과입니다.");
});

test("readWon: 정확히 저장할 수 없으면 null", () => {
  equal([readWon("9007199254740991"), readWon("9007199254740993")], [9007199254740991, null]);
});

test("average: 평균과 빈 배열", () => {
  equal([average([1, 2, 6]), average([5]), average([0, 0]), average([])], [3, 5, 0, null]);
});

test("sameNumber: 작은 오차를 무시한다", () => {
  equal([sameNumber(0.1 + 0.2, 0.3), sameNumber(-0.3, -0.1 - 0.2), sameNumber(1, 1.001), sameNumber(5, 3), sameNumber(3, 5)], [true, true, false, false, false], "차례로 0.1 + 0.2와 0.3, -0.3과 -0.1 - 0.2, 1과 1.001, 5와 3, 3과 5의 결과입니다.");
});
`,
    hints: [
      "`readWon`은 네 단계로 완성합니다. 먼저 정규식으로 형식을 확인하고, 맞지 않으면 바로 `null`을 반환합니다. 그다음 쉼표를 지우고, 수로 바꾸고, 정확히 저장할 수 있는 범위인지 확인합니다.",
      "쉼표가 없는 형식은 `\\d+`, 세 자리마다 쉼표가 있는 형식은 `\\d{1,3}(?:,\\d{3})+`입니다. 두 형식을 '또는'을 뜻하는 `|`로 잇고 괄호로 묶습니다. `(?:…)`는 찾은 내용을 저장하지 않고 묶기만 하는 그룹입니다. `sameNumber`에서 `a - b`만 비교하면 `a`가 `b`보다 작을 때 언제나 참이 되므로 `Math.abs`를 씁니다.",
      "형식은 `const m = text.trim().match(/^(\\d+|\\d{1,3}(?:,\\d{3})+)\\s*원?$/);`로 확인합니다. 형식이 맞지 않으면 `m`이 `null`이므로 `if (!m) return null;`을 실행합니다. 첫째 그룹 `m[1]`에서 쉼표를 지운 값을 `const n = Number(m[1].replaceAll(\",\", \"\"));`로 변환합니다. 마지막으로 `Number.isSafeInteger(n) ? n : null`을 반환합니다.",
    ],
    solution: js`
function readWon(text) {
  const m = text.trim().match(/^(\d+|\d{1,3}(?:,\d{3})+)\s*원?$/);
  if (!m) return null;
  const n = Number(m[1].replaceAll(",", ""));
  return Number.isSafeInteger(n) ? n : null;
}

function average(numbers) {
  if (numbers.length === 0) return null;
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

function sameNumber(a, b) {
  return Math.abs(a - b) < 1e-9;
}

console.log(readWon("12,000원"), readWon(""), readWon("12,00"));
console.log(average([]), sameNumber(0.1 + 0.2, 0.3));
`,
  },
]);
