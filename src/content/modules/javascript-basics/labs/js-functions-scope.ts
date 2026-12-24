import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "수량 단추의 계산",
    prompt: md`
장바구니의 + 단추와 - 단추에 쓸 함수 두 개를 만듭니다.

1. \`clamp(value, min, max)\`: \`value\`가 \`min\`보다 작으면 \`min\`, \`max\`보다 크면 \`max\`, 그 밖에는 \`value\`를 돌려줍니다. \`min\`의 기본값은 1, \`max\`의 기본값은 10입니다.
2. \`changeCount(count, step)\`: \`count\`에 \`step\`을 더한 값을 1과 10 사이로 맞춰 돌려줍니다. \`step\`을 주지 않으면 1을 더합니다. \`clamp\`를 불러 씁니다.
`,
    starter: js`
// TODO: min과 max에 기본값을 주고, 범위를 벗어난 값을 맞춥니다.
function clamp(value, min, max) {
  return value;
}

// TODO: step의 기본값을 정하고 clamp를 불러 씁니다.
function changeCount(count, step) {
  return count;
}

console.log(clamp(0), clamp(11), clamp(5));
console.log(changeCount(9, 5));
`,
    tests: js`
test("clamp: 범위 안의 값은 그대로", () => {
  equal(clamp(5), 5);
  equal(clamp(1), 1);
  equal(clamp(10), 10);
});

test("clamp: 범위를 벗어나면 끝의 값", () => {
  equal(clamp(0), 1);
  equal(clamp(11), 10);
});

test("clamp: 범위를 직접 정한다", () => {
  equal(clamp(15, 1, 20), 15);
  equal(clamp(-5, -3, 3), -3);
  equal(clamp(9, -3, 3), 3);
});

test("clamp: 범위의 끝이 0이어도 지킨다", () => {
  equal(clamp(-2, 0, 5), 0, "min이 0인 경우입니다.");
  equal(clamp(4, -5, 0), 0, "max가 0인 경우입니다.");
});

test("changeCount: 더한 뒤 범위를 맞춘다", () => {
  equal(changeCount(3, 2), 5);
  equal(changeCount(9, 5), 10);
  equal(changeCount(1, -1), 1);
});

test("changeCount: step을 주지 않으면 1을 더한다", () => {
  equal(changeCount(3), 4);
});
`,
    hints: [
      "먼저 기본값 없이 `clamp(value, min, max)`의 조건 두 개를 완성합니다. 처리가 끝난 경우는 바로 `return`으로 돌려보냅니다.",
      "기본값은 매개변수 자리에 `이름 = 값`으로 적습니다. 함수 안에서 `max || 10`으로 처리하면 0을 준 경우까지 10으로 바뀝니다.",
      "`function clamp(value, min = 1, max = 10)`으로 적고 `if (value < min) return min;`과 `if (value > max) return max;`를 넣습니다. `changeCount`는 `return clamp(count + step);`입니다.",
    ],
    solution: js`
function clamp(value, min = 1, max = 10) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function changeCount(count, step = 1) {
  return clamp(count + step);
}

console.log(clamp(0), clamp(11), clamp(5));
console.log(changeCount(9, 5));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "검사 함수를 넘겨 비밀번호 확인하기",
    prompt: md`
글자를 세는 함수를 한 번만 만들고, **무엇을 셀지는 함수로 넘겨** 정합니다.

1. \`countIf(text, test)\`: \`text\`를 한 글자씩 꺼내 \`test(글자)\`를 부르고, 결과가 참인 횟수를 돌려줍니다.
2. \`isDigit(ch)\`: 글자가 \`"0"\`부터 \`"9"\` 사이이면 \`true\`를 돌려줍니다.
3. \`isStrong(password)\`: 다음 세 조건을 모두 만족하면 \`true\`를 돌려줍니다. 글자를 셀 때는 \`countIf\`를 씁니다.
   - 길이가 8 이상입니다.
   - 숫자가 2개 이상입니다.
   - 빈칸(\`" "\`)이 없습니다.
`,
    starter: js`
function countIf(text, test) {
  let count = 0;
  // TODO: 한 글자씩 꺼내 test를 부릅니다.
  return count;
}

// TODO: 숫자인지 검사하는 화살표 함수로 고칩니다.
const isDigit = (ch) => false;

function isStrong(password) {
  // TODO: 세 조건을 검사합니다.
  return false;
}

console.log(countIf("a1b22", isDigit));
console.log(isStrong("sky2026blue"));
`,
    tests: js`
test("countIf: 넘겨받은 함수로 센다", () => {
  equal(countIf("banana", (ch) => ch === "a"), 3);
  equal(countIf("banana", (ch) => ch === "z"), 0);
  equal(countIf("", () => true), 0);
});

test("countIf: 글자마다 한 번씩 차례로 부른다", () => {
  let seen = "";
  countIf("웹 개발", (ch) => { seen += ch; return true; });
  equal(seen, "웹 개발", "test를 부른 글자를 차례로 이은 값입니다.");
});

test("isDigit: 0과 9도 숫자다", () => {
  equal(isDigit("0"), true);
  equal(isDigit("9"), true);
  equal(isDigit("5"), true);
});

test("isDigit: 다른 글자는 숫자가 아니다", () => {
  equal(isDigit("a"), false);
  equal(isDigit(" "), false, "빈칸은 Number로 바꾸면 0이 되므로 주의합니다.");
  equal(isDigit("-"), false);
});

test("isStrong: 세 조건을 모두 만족하면 true", () => {
  equal(isStrong("sky2026blue"), true);
  equal(isStrong("abcdef12"), true, "길이 8, 숫자 2개는 만족하는 경계입니다.");
});

test("isStrong: 하나라도 어기면 false", () => {
  equal(isStrong("abcde12"), false, "길이가 7입니다.");
  equal(isStrong("abcdefg1"), false, "숫자가 1개입니다.");
  equal(isStrong("abcdef 12"), false, "빈칸이 있습니다.");
});
`,
    hints: [
      "`countIf`부터 완성하고 `countIf(\"banana\", (ch) => ch === \"a\")`를 출력해 확인합니다. 나머지 두 함수는 이것이 맞아야 맞습니다.",
      "숫자인지는 글자끼리 비교합니다. `\"0\"`보다 크거나 같고 `\"9\"`보다 작거나 같으면 됩니다. `isStrong`에서 빈칸은 새 화살표 함수를 만들어 셉니다.",
      "`for (const ch of text) { if (test(ch)) count++; }`를 넣습니다. `isDigit`은 `(ch) => ch >= \"0\" && ch <= \"9\"`입니다. 마지막 함수는 `return password.length >= 8 && countIf(password, isDigit) >= 2 && countIf(password, (ch) => ch === \" \") === 0;`입니다.",
    ],
    solution: js`
function countIf(text, test) {
  let count = 0;
  for (const ch of text) {
    if (test(ch)) count++;
  }
  return count;
}

const isDigit = (ch) => ch >= "0" && ch <= "9";

function isStrong(password) {
  return password.length >= 8 && countIf(password, isDigit) >= 2 && countIf(password, (ch) => ch === " ") === 0;
}

console.log(countIf("a1b22", isDigit));
console.log(isStrong("sky2026blue"));
`,
  },
]);
