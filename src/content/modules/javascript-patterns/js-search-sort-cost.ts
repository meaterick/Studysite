import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-search-sort-cost";

export default defineLesson({
  id: "js-search-sort-cost",
  title: "찾기와 정렬의 비용",
  tier: "core",
  requires: ["js-map-set", "js-control-flow"],
  goal: "자료가 늘 때 하는 일이 몇 배가 되는지 세어 보고, 이진 탐색과 Map으로 줄인다.",
  why: "회원 100명으로 시험할 때는 바로 나오던 화면이, 회원이 2만 명인 실제 사이트에서는 몇 초씩 멈춘다. 코드는 그대로인데 하는 일이 4만 배가 됐기 때문이다.",
  body: md`
### 시간 대신 횟수를 센다

걸리는 시간은 컴퓨터마다 다르다. 그래서 **자료가 n개일 때 같은 일을 몇 번 하는지**를 센다. 다음은 겹치는 이름을 찾는 두 방법의 횟수다.

\`\`\`js-run
const names = Array.from({ length: 1000 }, (_, i) => "회원" + i);

let pairs = 0;
for (let i = 0; i < names.length; i++) {
  for (let j = i + 1; j < names.length; j++) {
    pairs++;                                  // 두 이름씩 모두 비교한다
    if (names[i] === names[j]) console.log("겹침");
  }
}

let looks = 0;
const seen = new Set();
for (const name of names) {
  looks++;                                    // 이미 본 이름인지 한 번 묻는다
  if (seen.has(name)) console.log("겹침");
  seen.add(name);
}

console.log(pairs, looks);
\`\`\`

\`\`\`output
499500 1000
\`\`\`

첫 방법은 $n(n-1)/2$번이라 자료가 10배면 약 100배가 되고, 둘째는 $n$번이라 10배가 된다. 자료가 늘 때 어떻게 커지는지만 적은 것이 **$O$ 표기**다. 첫째는 $O(n^2)$, 둘째는 $O(n)$이다. 몇 배인지 정하는 상수와 작은 항은 적지 않는다.

| 하는 일 | n이 1,000 | n이 100,000 | 예 |
| --- | ---: | ---: | --- |
| $O(1)$ | 1 | 1 | \`list[i]\`, \`push\`, \`map.get\`, \`set.has\` |
| $O(\log n)$ | 10 | 17 | 이진 탐색 |
| $O(n)$ | 1,000 | 100,000 | \`includes\`, \`find\`, \`filter\`, \`[...list]\` |
| $O(n \log n)$ | 약 10,000 | 약 1,700,000 | \`toSorted\` |
| $O(n^2)$ | 1,000,000 | 10,000,000,000 | 반복 안의 반복 |

Map과 Set이 한 번에 찾는 것은 평균의 경우다. 키에서 넣을 자리를 바로 계산하기 때문이며, 원리는 C 분야의 [[lesson:c-hash-table]]에서 직접 만든다.

### 숨어 있는 반복을 찾는다

한 줄짜리 메서드도 안에서 배열을 끝까지 돈다. 반복 안에서 부르면 겹친 반복이 된다.

\`\`\`js
// 신청자마다 참석자 배열을 처음부터 찾는다: O(n × m)
const absent = registered.filter((name) => !attended.includes(name));

// Set을 한 번 만들고 바로 찾는다: O(n + m)
const come = new Set(attended);
const absentFast = registered.filter((name) => !come.has(name));
\`\`\`

\`reduce\` 안에서 \`[...acc, x]\`로 배열을 만드는 코드도 매번 앞의 항목을 모두 복사하므로 $O(n^2)$이다. \`push\`를 쓴다.

### 정렬된 배열에서는 절반씩 버린다

순서대로 놓인 목록에서는 가운데 값 하나로 절반을 버릴 수 있다. 이것을 **이진 탐색**이라 한다. 아래 함수는 \`target\` 이상인 값이 처음 나오는 자리를 찾는다.

\`\`\`js-run
function lowerBound(sorted, target) {
  let low = 0, high = sorted.length;          // 답은 low 이상 high 이하에 있다
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    console.log(\`\${low}~\${high}, 가운데 \${mid}번은 \${sorted[mid]}\`);
    if (sorted[mid] < target) low = mid + 1;  // mid까지는 모두 작다
    else high = mid;                          // mid도 답일 수 있어 남긴다
  }
  return low;
}

console.log("답:", lowerBound([10, 20, 20, 30, 40, 50, 60, 70], 25));
\`\`\`

\`\`\`output
0~8, 가운데 4번은 40
0~4, 가운데 2번은 20
3~4, 가운데 3번은 30
답: 3
\`\`\`

여덟 개에서 세 번 만에 끝난다. 백만 개라도 스무 번이면 된다. 찾는 값이 없어도 **들어갈 자리**가 나오므로 "20 이상 40 미만은 몇 개인가"를 두 번의 탐색으로 구한다.

정렬되지 않은 배열에 쓰면 오류 없이 틀린 답이 나온다. 글이라면 정렬할 때와 **같은 비교 방법**으로 찾아야 한다.

### 정렬은 언제 이득인가

정렬은 $O(n \log n)$이라 한 번 찾는 것보다 비싸다.

- 한 번만 찾는다면 앞에서부터 찾는다.
- 같은지로 여러 번 찾는다면 Map이나 Set을 만든다.
- 범위나 가까운 값, 순위를 여러 번 찾는다면 한 번 정렬해 두고 이진 탐색을 쓴다.

자료가 수십 개뿐이라면 어느 방법이든 차이를 느낄 수 없다. 읽기 쉬운 코드를 쓰고, 느릴 때 개발자 도구의 성능 탭으로 어디가 느린지 잰 다음에 고친다.

:::warn 흔한 오해: 짧은 코드가 빠르다
\`list.filter((x, i) => list.indexOf(x) === i)\`는 한 줄이지만 항목마다 처음부터 찾아 $O(n^2)$이다. 서로 다른 값이 1만 개면 약 5천만 번 비교한다. \`[...new Set(list)]\`는 같은 결과를 한 번 훑어 얻는다. 줄의 수가 아니라 **안에서 도는 횟수**를 센다.
:::
`,
  experiment: {
    title: "자료가 늘 때의 횟수",
    diagram: "js-search-steps",
    instructions: md`
1. 항목이 100개일 때와 1,000개일 때 네 방법의 횟수를 적고, 각각 몇 배가 됐는지 구하십시오.
2. 두 개씩 모두 비교하는 방법이 1초를 넘기 시작하는 크기를 찾으십시오.
3. 10개에서 100,000개로 만 배가 될 때 이진 탐색의 횟수는 얼마나 늘어납니까?
`,
    expected: md`
- 앞에서부터 찾기와 Set은 10배, 두 개씩 비교하기는 4,950번에서 499,500번으로 약 100배, 이진 탐색은 7번에서 10번으로 세 번 늘어난다.
- 1,000개에서는 50밀리초지만 10,000개에서는 5초다. 100,000개면 8분이 넘는다.
- 4번에서 17번이 된다. 두 배가 될 때마다 한 번씩만 늘어난다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
let calls = 0;
const list = [4, 8, 15, 16, 23, 42];
const target = 16;

const index = list.findIndex((x) => { calls++; return x === target; });
const missing = list.some((x) => { calls++; return x === 7; });
console.log(index, missing, calls);
`,
      expected: "3 false 10",
      explanation: "`findIndex`는 4, 8, 15, 16까지 네 번 확인하고 멈춘다. `some`은 없는 값을 찾으므로 여섯 개를 모두 본다. 더하면 열 번이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "주문 2만 건마다 `products.find((p) => p.id === order.productId)`로 상품 1만 개에서 이름을 찾는 화면이 몇 초씩 멈춘다. 가장 많이 걸릴 때의 비교 횟수를 계산하고, 고친 코드와 그때의 횟수를 쓰라.",
      answer: md`
주문마다 상품을 처음부터 찾으므로 많으면 $20{,}000 \times 10{,}000 = 200{,}000{,}000$번, 2억 번 비교한다.

\`\`\`js
const byId = new Map(products.map((p) => [p.id, p]));       // 1만 번
const names = orders.map((o) => byId.get(o.productId)?.name);  // 2만 번
\`\`\`

상품을 한 번 훑어 Map을 만들고 주문마다 한 번씩 찾으면 약 3만 번이다. Map을 \`orders.map\` 안에서 만들면 주문마다 다시 만들게 되므로 밖에서 한 번만 만든다.
`,
      keyPoints: [
        "두 수를 곱해 2억 번이라고 계산했다.",
        "Map을 반복 밖에서 한 번 만들었다.",
        "고친 뒤 횟수가 두 수의 합 정도라고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "회원이 100명일 때 겹친 반복(두 명씩 모두 비교)이 0.01초 걸렸다. 10,000명이면 약 얼마인가?",
      choices: ["0.1초", "1초", "100초", "10,000초"],
      answer: 2,
      explanation: "$n$이 100배면 $n^2$은 10,000배다. $0.01 \\times 10{,}000 = 100$초. 100배만 하면 1초라고 잘못 예상한다.",
    },
    {
      key: "c2",
      question: "다음 가운데 배열의 항목 수에 비례하는 일을 하는 것은?",
      choices: ["`list[500]`", "`list.push(x)`", "`set.has(x)`", "`list.includes(x)`"],
      answer: 3,
      explanation: "`includes`는 앞에서부터 같은 값을 찾는다. 번호로 꺼내기, 끝에 넣기, Set에서 찾기는 항목 수와 관계없이 거의 한 번이다.",
    },
    {
      key: "c3",
      question: "정렬되지 않은 `[30, 10, 20]`에서 이진 탐색으로 10을 찾으면?",
      choices: [
        "찾지 못하거나 틀린 자리가 나올 수 있다.",
        "`TypeError`가 난다.",
        "비교하는 횟수는 늘지만 맞는 답이 나온다.",
        "자동으로 정렬한 뒤 찾는다.",
      ],
      answer: 0,
      explanation: "가운데 값을 보고 절반을 버리는 것은 순서대로 놓여 있을 때만 맞다. 정렬됐는지 확인하지 않으므로 오류 없이 틀린다.",
    },
    {
      key: "c4",
      question: "정렬된 100만 개에서 이진 탐색이 비교하는 횟수에 가장 가까운 것은?",
      choices: ["1,000번", "20번", "500,000번", "6번"],
      answer: 1,
      explanation: "절반씩 버리므로 $2^{20} \\approx 1{,}000{,}000$에서 약 20번이다. 6은 10으로 나눈 횟수, 1,000은 제곱근, 500,000은 앞에서부터 찾을 때의 평균이다.",
    },
    {
      key: "c5",
      question: "상품 5천 개에서 '1만 원 이상 2만 원 이하는 몇 개인가'를 수천 번 물어본다. 알맞은 방법은?",
      choices: [
        "물을 때마다 `filter`로 센다.",
        "가격을 키로, 상품의 수를 값으로 한 Map을 만든다.",
        "가격순으로 한 번 정렬하고 이진 탐색을 두 번 한다.",
        "물을 때마다 정렬한 뒤 센다.",
      ],
      answer: 2,
      explanation: "정렬은 한 번이면 되고, 두 끝의 자리를 빼면 개수가 나온다. Map은 정확히 같은 가격만 찾으므로 범위에 쓸 수 없다. 첫째와 넷째는 물을 때마다 5천 개 이상을 본다.",
    },
  ],
  references: [
    { title: "Big-O Cheat Sheet", url: "https://www.bigocheatsheet.com/", note: "자료구조별 비용의 표 (영문)" },
    { title: "MDN · 키 기반 컬렉션", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Keyed_collections", note: "Map과 Set의 쓰임" },
    { title: "MDN · Array.prototype.sort()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/sort", note: "정렬의 안정성과 비교 함수" },
  ],
});
