import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "정렬된 목록에서 범위 세기",
    prompt: md`
작은 것부터 정렬된 수의 배열에서 찾습니다. 채점할 때 배열의 항목을 읽은 횟수를 셉니다.

- \`lowerBound(sorted, target)\`: \`target\` **이상**인 값이 처음 나오는 자리입니다. 모두 작으면 배열의 길이입니다.
- \`countBetween(sorted, from, to)\`: \`from\` 이상 \`to\` **이하**인 값의 수입니다. 값은 모두 정수입니다.
- \`nearest(sorted, target)\`: \`target\`에 가장 가까운 값입니다. 거리가 같으면 작은 쪽, 빈 배열이면 \`null\`입니다.
`,
    starter: js`
function lowerBound(sorted, target) {
  let low = 0, high = sorted.length;
  // TODO: 가운데 값을 보고 절반씩 버립니다.
  while (low < high && sorted[low] < target) low++;
  return low;
}

function countBetween(sorted, from, to) {
  // TODO: lowerBound를 두 번 씁니다.
  return sorted.filter((x) => x >= from && x <= to).length;
}

function nearest(sorted, target) {
  // TODO: 들어갈 자리의 앞뒤만 봅니다.
  return sorted[0];
}

const ages = [18, 19, 19, 23, 31, 31, 31, 45];
console.log(lowerBound(ages, 31), countBetween(ages, 19, 31), nearest(ages, 26));
`,
    tests: js`
const ages = [18, 19, 19, 23, 31, 31, 31, 45];

/** 항목을 읽은 횟수를 세는 배열 */
function watch(list) {
  const box = { reads: 0 };
  box.list = new Proxy(list, { get(t, key, r) { if (typeof key === "string" && /^\d+$/.test(key)) box.reads++; return Reflect.get(t, key, r); } });
  return box;
}
const big = Array.from({ length: 100000 }, (_, i) => i * 2);

test("lowerBound: 처음 나오는 자리", () => {
  equal([lowerBound(ages, 31), lowerBound(ages, 19), lowerBound(ages, 18), lowerBound(ages, 45)], [4, 1, 0, 7]);
});

test("lowerBound: 없는 값은 들어갈 자리", () => {
  equal([lowerBound(ages, 20), lowerBound(ages, 1), lowerBound(ages, 99), lowerBound([], 5), lowerBound([3], 3), lowerBound([3], 4)], [3, 0, 8, 0, 0, 1]);
});

test("lowerBound: 100,000개에서 스무 번 안에 찾는다", () => {
  for (const target of [0, 199998, 77777, 300000]) {
    const box = watch(big);
    equal(lowerBound(box.list, target), Math.min(100000, Math.ceil(target / 2)), target + "이 들어갈 자리입니다.");
    ok(box.reads <= 40, "항목을 " + box.reads + "번 읽었습니다. 절반씩 버리고 있는지 확인하십시오.");
  }
});

test("countBetween: 두 끝을 모두 넣는다", () => {
  equal([countBetween(ages, 19, 31), countBetween(ages, 31, 31), countBetween(ages, 24, 30), countBetween(ages, 0, 99), countBetween([], 0, 9)], [6, 3, 0, 8, 0]);
});

test("countBetween: 배열을 모두 읽지 않는다", () => {
  const box = watch(big);
  equal(countBetween(box.list, 1000, 180000), 89501);
  ok(box.reads <= 90, "항목을 " + box.reads + "번 읽었습니다. lowerBound로 두 자리를 찾아 빼면 됩니다.");
});

test("nearest: 가까운 값, 같으면 작은 쪽", () => {
  equal([nearest(ages, 26), nearest(ages, 28), nearest(ages, 27), nearest(ages, 21), nearest(ages, 31)], [23, 31, 23, 19, 31], "차례로 26, 28, 27, 21, 31에 가장 가까운 값입니다.");
});

test("nearest: 양 끝과 빈 배열", () => {
  equal([nearest(ages, 1), nearest(ages, 99), nearest([7], 3), nearest([], 3)], [18, 45, 7, null]);
  const box = watch(big);
  equal(nearest(box.list, 77777), 77776);
  ok(box.reads <= 45, "항목을 " + box.reads + "번 읽었습니다.");
});
`,
    hints: [
      "`lowerBound`가 완성되면 나머지 둘은 배열을 돌지 않고 그 결과로 계산합니다.",
      "값이 정수이므로 `to` 이하의 개수는 `to + 1` 이상이 처음 나오는 자리와 같습니다. `nearest`에서 후보는 들어갈 자리의 값과 바로 앞의 값 둘뿐입니다.",
      "`const mid = Math.floor((low + high) / 2); if (sorted[mid] < target) low = mid + 1; else high = mid;`를 되풀이합니다. `countBetween`은 `lowerBound(sorted, to + 1) - lowerBound(sorted, from)`입니다.",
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
    title: "겹친 반복 없애기",
    prompt: md`
배열을 **한 번만** 훑어 답을 구합니다. 채점할 때 배열의 항목을 읽은 횟수를 셉니다.

- \`findRepeated(list)\`: 두 번 이상 나온 값을 한 번씩만 담은 배열입니다. 순서는 **두 번째로 나온 순서**입니다. \`["가", "나", "나", "가", "나"]\`이면 \`["나", "가"]\`입니다.
- \`pairWithSum(numbers, sum)\`: 더해서 \`sum\`이 되는 두 수의 자리 \`[앞, 뒤]\`입니다. 여러 쌍이면 **뒤의 자리가 가장 앞인 것**을, 없으면 \`null\`을 돌려줍니다. 같은 자리를 두 번 쓸 수 없습니다. 값이 같은 수가 여럿이면 앞의 자리는 처음 나온 자리입니다.
`,
    starter: js`
function findRepeated(list) {
  // TODO: 이미 본 값을 Set에 담으며 한 번만 훑습니다.
  return [...new Set(list.filter((x, i) => list.indexOf(x) !== i))];
}

function pairWithSum(numbers, sum) {
  // TODO: 짝이 될 수를 이미 봤는지 확인합니다.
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

test("findRepeated: 겹치지 않으면 빈 배열", () => {
  equal([findRepeated([1, 2, 3]), findRepeated([]), findRepeated([1, "1"])], [[], [], []]);
});

test("findRepeated: 한 번만 훑는다", () => {
  const box = watch(Array.from({ length: 2000 }, (_, i) => i % 1500));
  equal(findRepeated(box.list).length, 500);
  ok(box.reads <= 6000, "2,000개의 항목을 " + box.reads + "번 읽었습니다. 반복 안에서 배열을 다시 찾고 있는지 확인하십시오.");
});

test("pairWithSum: 두 수의 자리", () => {
  equal([pairWithSum([1, 4, 6, 9], 10), pairWithSum([5, 1, 5], 10), pairWithSum([-3, 8, 3], 0)], [[1, 2], [0, 2], [0, 2]]);
});

test("pairWithSum: 뒤의 자리가 가장 앞인 쌍", () => {
  equal(pairWithSum([8, 3, 5, 7, 2], 10), [1, 3], "3과 7은 3번 자리에서, 8과 2는 4번 자리에서 완성됩니다.");
});

test("pairWithSum: 같은 자리를 두 번 쓰지 않는다", () => {
  equal([pairWithSum([5, 1], 10), pairWithSum([], 10), pairWithSum([1, 2], 10)], [null, null, null]);
});

test("pairWithSum: 0번 자리와 값이 0인 수", () => {
  equal([pairWithSum([0, 4, 7], 7), pairWithSum([0, 0], 0)], [[0, 2], [0, 1]]);
});

test("pairWithSum: 같은 수가 여럿이면 처음 나온 자리", () => {
  equal(pairWithSum([4, 4, 6], 10), [0, 2]);
});

test("pairWithSum: 한 번만 훑는다", () => {
  const box = watch(Array.from({ length: 2000 }, (_, i) => i));
  equal(pairWithSum(box.list, 3997), [1998, 1999]);
  ok(box.reads <= 6000, "2,000개의 항목을 " + box.reads + "번 읽었습니다. 지나온 수를 Map에 담으십시오.");
});
`,
    hints: [
      "두 함수 모두 \"지나온 값\"을 담는 자료 하나와 반복문 하나로 풉니다. 담기 전에 먼저 확인합니다.",
      "`findRepeated`의 결과도 Set에 모으면 세 번 나온 값이 두 번 들어가지 않고 순서도 지켜집니다. `pairWithSum`에서 자리 0은 거짓으로 취급되므로 `get`의 결과를 조건으로 쓰지 말고 `has`를 씁니다.",
      "`for (const x of list) { if (seen.has(x)) repeated.add(x); seen.add(x); }`로 훑습니다. `pairWithSum`은 `for (const [i, n] of numbers.entries())` 안에서 `if (at.has(sum - n)) return [at.get(sum - n), i]; if (!at.has(n)) at.set(n, i);`를 씁니다.",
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
