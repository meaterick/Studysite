import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "정렬된 배열에서 범위에 속한 값 세기",
    prompt: md`
작은 수부터 정렬된 배열에서 값을 찾는 함수 세 개를 완성합니다. 배열을 처음부터 끝까지 읽지 않고 이진 탐색으로 답을 구해야 합니다. 채점할 때 배열의 원소를 읽은 횟수를 셉니다.

**전달받는 값**

- \`sorted\`: 작은 수부터 정렬된 정수 배열입니다. 같은 수가 여러 번 나올 수 있고, 빈 배열일 수도 있습니다.
- \`target\`, \`from\`, \`to\`: 찾는 기준이 되는 정수입니다.

**반환하는 값**

1. \`lowerBound(sorted, target)\`: \`target\` **이상**인 값이 처음 나오는 인덱스를 반환합니다. 모든 값이 \`target\`보다 작으면 배열의 길이를 반환합니다.
2. \`countBetween(sorted, from, to)\`: \`from\` 이상 \`to\` **이하**인 값의 개수를 반환합니다.
3. \`nearest(sorted, target)\`: \`target\`과의 차이가 가장 작은 값을 반환합니다. 차이가 같은 값이 둘이면 작은 값을, 빈 배열이면 \`null\`을 반환합니다.

다음은 \`ages\`가 \`[18, 19, 19, 23, 31, 31, 31, 45]\`일 때의 예입니다.

| 호출 | 결과 | 이유 |
| --- | --- | --- |
| \`lowerBound(ages, 31)\` | \`4\` | 31이 처음 나오는 인덱스입니다. |
| \`lowerBound(ages, 20)\` | \`3\` | 20은 없으므로, 20 이상인 첫 값 23의 인덱스입니다. |
| \`countBetween(ages, 19, 31)\` | \`6\` | 19가 두 개, 23이 한 개, 31이 세 개입니다. |
| \`nearest(ages, 26)\` | \`23\` | 26과의 차이가 23은 3, 31은 5입니다. |
| \`nearest(ages, 27)\` | \`23\` | 23과 31 모두 차이가 4이므로 작은 값입니다. |
`,
    starter: js`
function lowerBound(sorted, target) {
  let low = 0, high = sorted.length;
  // TODO: 아래 반복은 앞에서부터 하나씩 확인합니다. 이진 탐색으로 바꿉니다.
  while (low < high && sorted[low] < target) low++;
  return low;
}

function countBetween(sorted, from, to) {
  // TODO: 배열을 반복하지 않고, lowerBound를 두 번
  // 호출한 결과로 계산합니다.
  return sorted.filter((x) => x >= from && x <= to).length;
}

function nearest(sorted, target) {
  // TODO: lowerBound가 반환한 인덱스의 값과 바로 앞의 값만 비교합니다.
  return sorted[0];
}

const ages = [18, 19, 19, 23, 31, 31, 31, 45];
console.log(lowerBound(ages, 31), countBetween(ages, 19, 31), nearest(ages, 26));
`,
    tests: js`
const ages = [18, 19, 19, 23, 31, 31, 31, 45];

/** 원소를 읽은 횟수를 세는 배열 */
function watch(list) {
  const box = { reads: 0 };
  box.list = new Proxy(list, { get(t, key, r) { if (typeof key === "string" && /^\d+$/.test(key)) box.reads++; return Reflect.get(t, key, r); } });
  return box;
}
const big = Array.from({ length: 100000 }, (_, i) => i * 2);

test("lowerBound: 처음 나오는 인덱스", () => {
  equal([lowerBound(ages, 31), lowerBound(ages, 19), lowerBound(ages, 18), lowerBound(ages, 45)], [4, 1, 0, 7]);
});

test("lowerBound: 배열에 없는 값이면 target 이상인 첫 값의 인덱스", () => {
  equal([lowerBound(ages, 20), lowerBound(ages, 1), lowerBound(ages, 99), lowerBound([], 5), lowerBound([3], 3), lowerBound([3], 4)], [3, 0, 8, 0, 0, 1]);
});

test("lowerBound: 100,000개에서 원소를 40번 이하로 읽는다", () => {
  for (const target of [0, 199998, 77777, 300000]) {
    const box = watch(big);
    equal(lowerBound(box.list, target), Math.min(100000, Math.ceil(target / 2)), "target이 " + target + "일 때 반환할 인덱스입니다.");
    ok(box.reads <= 40, "원소를 " + box.reads + "번 읽었습니다. 찾을 범위를 절반씩 줄이고 있는지 확인하십시오.");
  }
});

test("countBetween: from과 to에 해당하는 값도 센다", () => {
  equal([countBetween(ages, 19, 31), countBetween(ages, 31, 31), countBetween(ages, 24, 30), countBetween(ages, 0, 99), countBetween([], 0, 9)], [6, 3, 0, 8, 0]);
});

test("countBetween: 배열을 모두 읽지 않는다", () => {
  const box = watch(big);
  equal(countBetween(box.list, 1000, 180000), 89501);
  ok(box.reads <= 90, "원소를 " + box.reads + "번 읽었습니다. lowerBound로 두 인덱스를 구한 뒤 빼서 계산하십시오.");
});

test("nearest: 가장 가까운 값, 차이가 같으면 작은 값", () => {
  equal([nearest(ages, 26), nearest(ages, 28), nearest(ages, 27), nearest(ages, 21), nearest(ages, 31)], [23, 31, 23, 19, 31], "차례로 26, 28, 27, 21, 31에 가장 가까운 값입니다.");
});

test("nearest: 모든 값보다 작거나 큰 target, 빈 배열, 읽은 횟수", () => {
  equal([nearest(ages, 1), nearest(ages, 99), nearest([7], 3), nearest([], 3)], [18, 45, 7, null]);
  const box = watch(big);
  equal(nearest(box.list, 77777), 77776);
  ok(box.reads <= 45, "원소를 " + box.reads + "번 읽었습니다. 배열을 반복하지 말고 lowerBound의 결과를 사용하십시오.");
});
`,
    hints: [
      "`lowerBound`부터 완성합니다. 반복할 때마다 `low`와 `high`의 가운데 인덱스 `mid`를 구하고, `sorted[mid]`와 `target`을 비교해 `low`나 `high` 가운데 하나를 바꿉니다. `low`와 `high`가 같아지면 그 값이 답입니다. 나머지 두 함수는 배열을 반복하지 않고 `lowerBound`가 반환한 인덱스로 계산합니다.",
      "`sorted[mid]`가 `target` 이상이면 `mid`도 답일 수 있으므로 `high`에 `mid - 1`이 아니라 `mid`를 대입합니다. 배열의 값은 모두 정수이므로 `to` 이하인 값은 `to + 1` 이상인 값이 처음 나오는 인덱스의 바로 앞까지 있습니다. `nearest`에서 비교할 값은 `lowerBound`가 반환한 인덱스의 값과 바로 앞의 값, 두 개입니다. 인덱스가 0이면 앞의 값이 없고, 배열의 길이와 같으면 그 인덱스의 값이 없으므로 두 경우를 먼저 처리합니다.",
      "`lowerBound`의 반복 안에서는 먼저 `const mid = Math.floor((low + high) / 2);`를 실행합니다. 이어서 `if (sorted[mid] < target) low = mid + 1; else high = mid;`를 실행합니다. `countBetween`은 `lowerBound(sorted, to + 1) - lowerBound(sorted, from)`을 반환합니다. `nearest`는 앞의 값 `before`와 뒤의 값 `after`를 읽고 `target - before <= after - target ? before : after`를 반환합니다.",
    ],
    solution: js`
function lowerBound(sorted, target) {
  let low = 0, high = sorted.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (sorted[mid] < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

function countBetween(sorted, from, to) {
  return lowerBound(sorted, to + 1) - lowerBound(sorted, from);
}

function nearest(sorted, target) {
  if (sorted.length === 0) return null;
  const at = lowerBound(sorted, target);
  if (at === 0) return sorted[0];
  if (at === sorted.length) return sorted[at - 1];
  const before = sorted[at - 1], after = sorted[at];
  return target - before <= after - target ? before : after;
}

const ages = [18, 19, 19, 23, 31, 31, 31, 45];
console.log(lowerBound(ages, 31), countBetween(ages, 19, 31), nearest(ages, 26));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "중첩 반복을 반복 한 번으로 바꾸기",
    prompt: md`
중첩 반복으로 답을 구하는 함수 두 개를, 배열을 **한 번만** 반복하는 코드로 바꿉니다. 채점할 때 배열의 원소를 읽은 횟수를 셉니다.

**1. \`findRepeated(list)\`**: 여러 번 나온 값을 찾습니다.

- 전달받는 값: 배열 \`list\`입니다.
- 반환하는 값: 두 번 이상 나온 값을 한 번씩만 저장한 새 배열입니다. 순서는 **두 번째로 나온 순서**입니다. 그런 값이 없으면 빈 배열입니다.
- 예: \`["가", "나", "나", "가", "나"]\`에서 "나"는 인덱스 2에서, "가"는 인덱스 3에서 두 번째로 나옵니다. 그래서 \`["나", "가"]\`를 반환합니다.

**2. \`pairWithSum(numbers, sum)\`**: 더해서 \`sum\`이 되는 두 수를 찾습니다.

- 전달받는 값: 수의 배열 \`numbers\`와 수 \`sum\`입니다.
- 반환하는 값: 두 수의 인덱스를 저장한 배열 \`[앞, 뒤]\`입니다. 그런 두 수가 없으면 \`null\`입니다.
- 규칙:
  1. 같은 인덱스를 두 번 쓸 수 없습니다. \`[5, 1]\`에서 합이 10인 두 수를 찾으면 \`null\`입니다.
  2. 여러 쌍이 있으면 **뒤의 인덱스가 가장 작은 쌍**을 반환합니다.
  3. 앞의 수와 같은 값이 여러 번 나오면 처음 나온 인덱스를 씁니다. \`[4, 4, 6]\`에서 합이 10이면 \`[0, 2]\`입니다.
- 예: \`pairWithSum([8, 3, 5, 7, 2], 10)\`에서 3과 7의 인덱스는 1과 3이고, 8과 2의 인덱스는 0과 4입니다. 뒤의 인덱스가 더 작은 \`[1, 3]\`을 반환합니다.
`,
    starter: js`
function findRepeated(list) {
  // TODO: 확인한 값을 Set에 저장하면서 배열을 한 번만 반복하도록 바꿉니다.
  return [...new Set(list.filter((x, i) => list.indexOf(x) !== i))];
}

function pairWithSum(numbers, sum) {
  // TODO: 더해서 sum이 되는 수가 앞에 있었는지 Map으로 확인하도록 바꿉니다.
  for (let i = 0; i < numbers.length; i++) {
    for (let j = i + 1; j < numbers.length; j++) {
      if (numbers[i] + numbers[j] === sum) return [i, j];
    }
  }
  return null;
}

console.log(findRepeated(["가", "나", "나", "가", "나"]));
console.log(pairWithSum([8, 3, 5, 7, 2], 10));
`,
    tests: js`
function watch(list) {
  const box = { reads: 0 };
  box.list = new Proxy(list, { get(t, key, r) { if (typeof key === "string" && /^\d+$/.test(key)) box.reads++; return Reflect.get(t, key, r); } });
  return box;
}

test("findRepeated: 두 번째로 나온 순서", () => {
  equal([findRepeated(["가", "나", "나", "가", "나"]), findRepeated([3, 1, 3, 1, 3, 3])], [["나", "가"], [3, 1]]);
});

test("findRepeated: 여러 번 나온 값이 없으면 빈 배열", () => {
  equal([findRepeated([1, 2, 3]), findRepeated([]), findRepeated([1, "1"])], [[], [], []]);
});

test("findRepeated: 배열을 한 번만 반복한다", () => {
  const box = watch(Array.from({ length: 2000 }, (_, i) => i % 1500));
  equal(findRepeated(box.list).length, 500);
  ok(box.reads <= 6000, "원소가 2,000개인 배열에서 원소를 " + box.reads + "번 읽었습니다. 반복 안에서 배열을 다시 확인하는 코드가 있는지 찾으십시오.");
});

test("pairWithSum: 두 수의 인덱스", () => {
  equal([pairWithSum([1, 4, 6, 9], 10), pairWithSum([5, 1, 5], 10), pairWithSum([-3, 8, 3], 0)], [[1, 2], [0, 2], [0, 2]]);
});

test("pairWithSum: 여러 쌍이면 뒤의 인덱스가 가장 작은 쌍", () => {
  equal(pairWithSum([8, 3, 5, 7, 2], 10), [1, 3], "3과 7의 뒤 인덱스는 3이고, 8과 2의 뒤 인덱스는 4입니다. 더 작은 쪽을 반환합니다.");
});

test("pairWithSum: 같은 인덱스를 두 번 쓰지 않는다", () => {
  equal([pairWithSum([5, 1], 10), pairWithSum([], 10), pairWithSum([1, 2], 10)], [null, null, null]);
});

test("pairWithSum: 인덱스가 0인 경우와 값이 0인 경우", () => {
  equal([pairWithSum([0, 4, 7], 7), pairWithSum([0, 0], 0)], [[0, 2], [0, 1]]);
});

test("pairWithSum: 같은 수가 여러 번 나오면 처음 나온 인덱스", () => {
  equal(pairWithSum([4, 4, 6], 10), [0, 2]);
});

test("pairWithSum: 배열을 한 번만 반복한다", () => {
  const box = watch(Array.from({ length: 2000 }, (_, i) => i));
  equal(pairWithSum(box.list, 3997), [1998, 1999]);
  ok(box.reads <= 6000, "원소가 2,000개인 배열에서 원소를 " + box.reads + "번 읽었습니다. 확인한 수와 인덱스를 Map에 저장하십시오.");
});
`,
    hints: [
      "두 함수 모두 반복문 하나와, 지금까지 확인한 값을 저장하는 Set이나 Map 하나로 해결합니다. 반복할 때마다 먼저 필요한 값이 이미 저장되어 있는지 확인하고, 그다음에 지금 값을 저장합니다. `pairWithSum`에서 지금 수가 `n`이면 필요한 값은 `sum - n`입니다.",
      "지금 값을 먼저 저장하면 자기 자신을 찾게 되므로 확인과 저장의 순서를 지킵니다. `findRepeated`는 결과도 Set에 저장합니다. Set은 같은 값을 한 번만 저장하고 추가한 순서를 유지합니다. `pairWithSum`은 수를 키로, 인덱스를 값으로 하는 Map을 씁니다. 인덱스 0은 조건문에서 거짓으로 취급되므로 `get`의 결과가 아니라 `has`의 결과로 확인합니다.",
      "`findRepeated`는 `for (const x of list)` 안에서 `if (seen.has(x)) repeated.add(x);`와 `seen.add(x);`를 차례로 실행합니다. 마지막에 `[...repeated]`를 반환합니다. `pairWithSum`은 인덱스와 값을 함께 읽는 `for (const [i, n] of numbers.entries())`를 씁니다. 그 안에서 `if (at.has(sum - n)) return [at.get(sum - n), i];`를 실행합니다. 이어서 `if (!at.has(n)) at.set(n, i);`로 처음 나온 인덱스만 저장합니다.",
    ],
    solution: js`
function findRepeated(list) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of list) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function pairWithSum(numbers, sum) {
  const at = new Map();
  for (const [i, n] of numbers.entries()) {
    if (at.has(sum - n)) return [at.get(sum - n), i];
    if (!at.has(n)) at.set(n, i);
  }
  return null;
}

console.log(findRepeated(["가", "나", "나", "가", "나"]));
console.log(pairWithSum([8, 3, 5, 7, 2], 10));
`,
  },
]);
