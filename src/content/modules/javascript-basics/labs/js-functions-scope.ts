import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "수량 버튼의 계산",
    prompt: md`
장바구니 화면에는 수량을 바꾸는 + 버튼과 - 버튼이 있습니다. 이 버튼이 사용할 함수 두 개를 완성합니다. 수량은 1보다 작거나 10보다 클 수 없습니다.

**\`clamp(value, min, max)\`**: 수를 정해진 범위 안으로 제한합니다.

- 전달받는 값: 검사할 수 \`value\`, 최솟값 \`min\`(기본값 1), 최댓값 \`max\`(기본값 10)
- 반환하는 값: 아래 규칙으로 정한 수

1. \`value\`가 \`min\`보다 작으면 \`min\`을 반환합니다.
2. \`value\`가 \`max\`보다 크면 \`max\`를 반환합니다.
3. 둘 다 아니면 \`value\`를 그대로 반환합니다.

**\`changeCount(count, step)\`**: 버튼을 누른 뒤의 수량을 계산합니다.

- 전달받는 값: 지금 수량 \`count\`, 더할 수 \`step\`(기본값 1). 수량을 줄이는 \`-\` 버튼은 \`step\`에 \`-1\`을 전달합니다.
- 반환하는 값: \`count\`에 \`step\`을 더한 뒤 1과 10 사이로 제한한 수. 제한할 때는 \`clamp\`를 호출합니다.

호출과 반환값의 예입니다.

\`\`\`text
clamp(5)           → 5    범위 안이므로 그대로
clamp(0)           → 1    최솟값보다 작음
clamp(11)          → 10   최댓값보다 큼
clamp(15, 1, 20)   → 15   최댓값으로 20을 전달함
changeCount(3)     → 4    step을 전달하지 않아 1을 더함
changeCount(9, 5)  → 10   14를 10으로 제한함
changeCount(1, -1) → 1    0을 1로 제한함
\`\`\`
`,
    starter: js`
// TODO: min과 max의 기본값을 정하고, value가 범위를 벗어나면
// min이나 max를 반환합니다.
function clamp(value, min, max) {
  return value;
}

// TODO: step의 기본값을 정하고, 더한 결과를 clamp로 제한해 반환합니다.
function changeCount(count, step) {
  return count;
}

console.log(clamp(0), clamp(11), clamp(5));
console.log(changeCount(9, 5));
`,
    tests: js`
test("clamp: 범위 안의 값은 그대로 반환한다", () => {
  equal(clamp(5), 5);
  equal(clamp(1), 1);
  equal(clamp(10), 10);
});

test("clamp: 범위를 벗어나면 최솟값이나 최댓값을 반환한다", () => {
  equal(clamp(0), 1);
  equal(clamp(11), 10);
});

test("clamp: min과 max를 전달하면 그 범위로 제한한다", () => {
  equal(clamp(15, 1, 20), 15);
  equal(clamp(-5, -3, 3), -3);
  equal(clamp(9, -3, 3), 3);
});

test("clamp: min이나 max에 0을 전달해도 그 값으로 제한한다", () => {
  equal(clamp(-2, 0, 5), 0, "min에 0을 전달한 경우입니다.");
  equal(clamp(4, -5, 0), 0, "max에 0을 전달한 경우입니다.");
});

test("changeCount: 더한 결과를 1과 10 사이로 제한한다", () => {
  equal(changeCount(3, 2), 5);
  equal(changeCount(9, 5), 10);
  equal(changeCount(1, -1), 1);
});

test("changeCount: step을 전달하지 않으면 1을 더한다", () => {
  equal(changeCount(3), 4);
});
`,
    hints: [
      "`clamp`부터 완성합니다. `value`가 `min`보다 작은 경우와 `max`보다 큰 경우를 `if`로 하나씩 검사하고, 해당하면 바로 `return`으로 반환합니다. 두 경우가 모두 아니면 마지막 줄의 `return value;`가 실행됩니다. `changeCount`는 `clamp`가 맞게 동작하는 것을 확인한 뒤에 작성합니다.",
      "기본값은 함수를 정의하는 줄의 괄호 안에 `이름 = 값`으로 작성합니다. 함수 안에서 `max || 10`으로 기본값을 정하면 안 됩니다. `||`는 왼쪽이 거짓으로 취급되는 값이면 오른쪽을 사용하므로, `max`에 0을 전달했을 때도 10으로 바뀝니다. `changeCount`에서는 더한 결과를 `clamp`에 전달하고, 그 반환값을 다시 `return`으로 반환해야 합니다.",
      "`clamp`의 첫 줄은 `function clamp(value, min = 1, max = 10) {`입니다. 그 아래에 `if (value < min) return min;`과 `if (value > max) return max;`를 추가하고 `return value;`는 그대로 둡니다. `changeCount`의 첫 줄은 `function changeCount(count, step = 1) {`이고, 안쪽은 `return clamp(count + step);` 한 줄입니다.",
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
    title: "검사 함수를 전달해 비밀번호 확인하기",
    prompt: md`
비밀번호가 규칙에 맞는지 검사하는 함수를 완성합니다. 숫자의 개수와 공백의 개수를 세는 코드는 거의 같으므로, 문자를 세는 함수는 한 번만 작성합니다. **무엇을 셀지는 콜백 함수로 전달**합니다.

1. \`countIf(text, test)\`는 문자열 \`text\`와 검사 함수 \`test\`를 전달받습니다. \`text\`의 문자를 앞에서부터 하나씩 \`test\`에 전달해 호출하고, 결과가 참인 횟수를 반환합니다.
2. \`isDigit(ch)\`는 문자 하나를 전달받습니다. \`"0"\`부터 \`"9"\`까지의 숫자이면 \`true\`, 아니면 \`false\`를 반환합니다.
3. \`isStrong(password)\`는 비밀번호 문자열을 전달받습니다. 다음 세 조건을 모두 만족하면 \`true\`, 아니면 \`false\`를 반환합니다. 개수를 셀 때는 \`countIf\`를 호출합니다.
   - 문자가 8개 이상입니다.
   - 숫자가 2개 이상입니다.
   - 공백 \`" "\`이 없습니다.

필요한 문법은 두 가지입니다.

- \`for (const ch of text) { … }\`는 문자열 \`text\`의 문자를 앞에서부터 하나씩 \`ch\`에 저장하면서 중괄호 안을 반복합니다.
- \`password.length\`는 문자열에 들어 있는 문자의 개수입니다.

호출과 반환값의 예입니다.

\`\`\`text
countIf("banana", (ch) => ch === "a") → 3
countIf("a1b22", isDigit)             → 3
isDigit("7")                          → true
isStrong("sky2026blue")               → true
isStrong("abcde12")                   → false   문자가 7개
isStrong("abcdef 12")                 → false   공백이 있음
\`\`\`
`,
    starter: js`
function countIf(text, test) {
  let count = 0;
  // TODO: text의 문자를 하나씩 test에 전달하고, 결과가 참이면
  // count에 1을 더합니다.
  return count;
}

// TODO: ch가 "0"부터 "9"까지의 문자이면 true를 반환하도록 고칩니다.
const isDigit = (ch) => false;

function isStrong(password) {
  // TODO: 문자의 개수, 숫자의 개수, 공백의 개수를 검사합니다.
  return false;
}

console.log(countIf("a1b22", isDigit));
console.log(isStrong("sky2026blue"));
`,
    tests: js`
test("countIf: 전달받은 함수의 결과가 참인 횟수를 센다", () => {
  equal(countIf("banana", (ch) => ch === "a"), 3);
  equal(countIf("banana", (ch) => ch === "z"), 0);
  equal(countIf("", () => true), 0);
});

test("countIf: 문자마다 test를 한 번씩 차례로 호출한다", () => {
  let seen = "";
  countIf("웹 개발", (ch) => { seen += ch; return true; });
  equal(seen, "웹 개발", "test에 전달된 문자를 순서대로 이은 문자열입니다.");
});

test("isDigit: 0과 9도 숫자다", () => {
  equal(isDigit("0"), true);
  equal(isDigit("9"), true);
  equal(isDigit("5"), true);
});

test("isDigit: 숫자가 아닌 문자이면 false", () => {
  equal(isDigit("a"), false);
  equal(isDigit(" "), false, "공백은 Number()로 변환하면 0이 됩니다. 변환하지 말고 문자끼리 비교합니다.");
  equal(isDigit("-"), false);
});

test("isStrong: 세 조건을 모두 만족하면 true", () => {
  equal(isStrong("sky2026blue"), true);
  equal(isStrong("abcdef12"), true, "문자가 8개이고 숫자가 2개이면 조건을 만족합니다.");
});

test("isStrong: 조건을 하나라도 만족하지 않으면 false", () => {
  equal(isStrong("abcde12"), false, "문자가 7개입니다.");
  equal(isStrong("abcdefg1"), false, "숫자가 1개입니다.");
  equal(isStrong("abcdef 12"), false, "공백이 있습니다.");
});
`,
    hints: [
      "`countIf`부터 완성합니다. 문자를 하나씩 `ch`에 저장하면서 `test(ch)`를 호출하고, 결과가 참이면 `count`를 1 늘립니다. `countIf(\"banana\", (ch) => ch === \"a\")`를 출력해 3이 나오는지 확인합니다. `isStrong`이 `countIf`와 `isDigit`을 사용하므로 마지막에 작성합니다.",
      "숫자인지는 문자끼리 비교해 확인합니다. 문자 `\"0\"`부터 `\"9\"`까지는 순서대로 이어져 있으므로, `ch`가 `\"0\"`보다 크거나 같고 `\"9\"`보다 작거나 같으면 숫자입니다. `isStrong`에서 `countIf`에 `isDigit`을 전달할 때는 괄호를 붙이지 않습니다. 공백의 개수는 `ch`가 `\" \"`인지 검사하는 화살표 함수를 새로 만들어 셉니다.",
      "`countIf`에는 `for (const ch of text) { if (test(ch)) count++; }`를 추가합니다. `isDigit`은 `(ch) => ch >= \"0\" && ch <= \"9\"`입니다. `isStrong`의 세 조건은 `password.length >= 8`, `countIf(password, isDigit) >= 2`, `countIf(password, (ch) => ch === \" \") === 0`입니다. 세 조건을 `&&`로 이어 `return` 뒤에 작성합니다.",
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
