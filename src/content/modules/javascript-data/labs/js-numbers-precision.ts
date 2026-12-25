import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "한 푼도 사라지지 않는 나누기",
    prompt: md`
금액은 모두 원 단위의 정수입니다. 계산한 결과도 정수여야 합니다.

- \`splitEvenly(total, people)\`: \`total\`원을 \`people\`명에게 나눈 금액의 배열을 돌려줍니다. 차이는 1원을 넘지 않고, 더 내는 사람이 앞에 옵니다. 합은 언제나 \`total\`입니다.
- \`splitByRatio(total, ratios)\`: \`ratios\`의 비율대로 나눕니다. 먼저 각자의 몫을 버림하고, 남은 돈을 앞에서부터 1원씩 더합니다. 합은 언제나 \`total\`입니다.
- \`addTax(price)\`: 부가세 10%를 원 단위로 **한 번** 반올림해 \`{ price, tax, total }\`을 돌려줍니다.
`,
    starter: js`
function splitEvenly(total, people) {
  // TODO: 남은 돈을 앞사람부터 1원씩 더합니다.
  return Array(people).fill(total / people);
}

function splitByRatio(total, ratios) {
  // TODO: 비율대로 나누고 남은 돈을 더합니다.
  return ratios;
}

function addTax(price) {
  // TODO: 부가세를 반올림합니다.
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

test("splitEvenly: 돈이 사람보다 적어도 합이 맞다", () => {
  equal([splitEvenly(2, 3), splitEvenly(0, 2)], [[1, 1, 0], [0, 0]]);
});

test("splitByRatio: 비율대로 나누고 남은 돈을 앞에서부터 더한다", () => {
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
      "세 단계입니다. 버림한 몫을 구하고, 전체에서 몫의 합을 빼 남은 돈을 구하고, 남은 만큼 앞에서부터 1원씩 더합니다.",
      "남은 돈은 `total % people`로도 구합니다. 비율이 소수이면 오차가 생기지만, 버림한 정수의 합을 빼서 남은 돈을 구하면 합은 언제나 맞습니다. `addTax`의 `total`은 반올림한 세금을 더한 값입니다.",
      "`const parts = ratios.map((r) => Math.floor(total * r / whole)); let rest = total - 합;`을 구한 뒤 `parts.map((p) => (rest-- > 0 ? p + 1 : p))`를 돌려줍니다. `splitEvenly`는 비율이 모두 1인 경우입니다.",
    ],
    solution: js`
function splitEvenly(total, people) {
  return splitByRatio(total, Array(people).fill(1));
}

function splitByRatio(total, ratios) {
  const whole = ratios.reduce((a, b) => a + b, 0);
  const parts = ratios.map((ratio) => Math.floor((total * ratio) / whole));
  let rest = total - parts.reduce((a, b) => a + b, 0);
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
    title: "금액 엄격하게 읽기",
    prompt: md`
입력 칸에 적은 금액을 정수로 읽습니다. 뜻이 분명하지 않으면 추측하지 않고 \`null\`을 돌려줍니다.

- \`readWon(text)\`: \`12000\`, \`12,000\`, \`12,000원\`, \` 12,000 원 \`은 모두 \`12000\`입니다.
  - 쉼표는 없거나, 있으면 세 자리마다 바르게 있어야 합니다. \`12,00\`, \`1,2000\`, \`,100\`은 \`null\`입니다.
  - 빈 글, 소수, 음수, \`1e3\`, 다른 글이 섞인 것은 \`null\`입니다.
  - 정확히 담을 수 없는 큰 수(\`Number.MAX_SAFE_INTEGER\` 초과)도 \`null\`입니다.
- \`average(numbers)\`: 평균을 돌려줍니다. 빈 배열이면 \`null\`입니다.
- \`sameNumber(a, b)\`: 차이가 $10^{-9}$보다 작으면 같다고 답합니다.
`,
    starter: js`
function readWon(text) {
  // TODO: 모양을 확인한 뒤 수로 바꿉니다.
  return Number(text);
}

function average(numbers) {
  // TODO: 빈 배열을 먼저 처리합니다.
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

function sameNumber(a, b) {
  // TODO: 차이로 비교합니다.
  return a === b;
}

console.log(readWon("12,000원"), readWon(""), readWon("12,00"));
console.log(average([]), sameNumber(0.1 + 0.2, 0.3));
`,
    tests: js`
test("readWon: 여러 모양의 금액을 읽는다", () => {
  equal(["12000", "12,000", "12,000원", " 12,000 원 ", "0", "1,234,567", "999"].map(readWon), [12000, 12000, 12000, 12000, 0, 1234567, 999]);
});

test("readWon: 쉼표의 자리가 틀리면 null", () => {
  equal(["12,00", "1,2000", ",100", "1,,000", "1234,567", "100,"].map(readWon), Array(6).fill(null), "차례로 12,00 / 1,2000 / ,100 / 1,,000 / 1234,567 / 100,의 결과입니다.");
});

test("readWon: 비었거나 금액이 아니면 null", () => {
  equal(["", "  ", "원", "12.5", "-500", "1e3", "0x10", "약 1000원", "12px"].map(readWon), Array(9).fill(null), "차례로 빈 글, 빈칸, 원, 12.5, -500, 1e3, 0x10, 약 1000원, 12px의 결과입니다.");
});

test("readWon: 정확히 담을 수 없으면 null", () => {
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
      "`readWon`은 모양을 정규식으로 확인하고, 쉼표를 지우고, 수로 바꾸고, 범위를 확인하는 네 단계입니다.",
      "쉼표가 없는 모양 `\\d+`와 세 자리마다 있는 모양 `\\d{1,3}(?:,\\d{3})+`를 `|`로 나누어 적습니다. `sameNumber`에서 `a - b`만 비교하면 a가 작을 때 언제나 참이 됩니다.",
      "`const m = text.trim().match(/^(\\d+|\\d{1,3}(?:,\\d{3})+)\\s*원?$/);`로 찾고 `Number(m[1].replaceAll(\",\", \"\"))`로 바꾼 뒤 `Number.isSafeInteger(n) ? n : null`을 돌려줍니다.",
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
