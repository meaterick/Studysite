import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-map-set";

export default defineLesson({
  id: "js-map-set",
  title: "Map과 Set으로 모으고 비교하기",
  tier: "core",
  requires: ["js-arrays", "js-objects-references"],
  goal: "키로 값을 찾는 자료와 겹치지 않는 자료를 Map과 Set으로 만들고, 세기·묶기·두 목록 비교에 쓴다.",
  why: "신청자 5,000명 가운데 온 사람을 배열의 `includes`로 하나씩 찾으면 최대 2,500만 번을 비교한다. Set에 담으면 사람마다 한 번씩만 찾는다.",
  body: md`
### 객체를 사전으로 쓸 때 생기는 일

단어의 수를 세는 표처럼 **키를 미리 알 수 없는 자료**를 객체에 담으면 세 가지 문제가 생긴다.

\`\`\`js-run
const counts = {};
for (const word of ["10", "사과", "2", "사과", "constructor"]) {
  counts[word] = (counts[word] ?? 0) + 1;
}

console.log(Object.keys(counts));
console.log(counts["사과"], typeof counts["constructor"]);
\`\`\`

\`\`\`output
["2", "10", "사과", "constructor"]
2 string
\`\`\`

- \`2\`가 \`10\`보다 앞에 왔다. 정수 모양의 키는 넣은 순서가 아니라 **작은 수부터** 나온다.
- \`constructor\`의 값이 수가 아니라 글이 됐다. 모든 객체가 물려받은 속성이 이미 있어 \`?? 0\`이 쓰이지 않았다.
- 키는 언제나 글이 된다. 객체를 키로 쓰면 모두 \`"[object Object]"\`가 되어 서로 덮는다.

### Map: 키로 값을 찾는 자료

**Map**은 넣은 순서를 지키고, 어떤 값이든 키로 쓰며, 물려받은 속성이 없다.

\`\`\`js-run
const counts = new Map();
for (const word of ["10", "사과", "2", "사과", "constructor"]) {
  counts.set(word, (counts.get(word) ?? 0) + 1);
}

console.log(counts);
console.log(counts.size, counts.get("배"), counts.has("사과"));
for (const [word, count] of counts) {
  if (count > 1) console.log(word, count);
}
\`\`\`

\`\`\`output
Map(4) { "10" => 1, "사과" => 2, "2" => 1, "constructor" => 1 }
4 undefined true
사과 2
\`\`\`

- 없는 키를 읽으면 \`undefined\`다. 처음 세는 단어를 \`?? 0\`으로 시작한다.
- 키는 형까지 비교한다. \`1\`과 \`"1"\`은 다른 키다.
- \`map["사과"] = 3\`은 Map에 넣는 것이 아니라 객체의 속성을 만드는 것이다. 반드시 \`set\`과 \`get\`을 쓴다.

배열로 바꾸면 정렬하고 고를 수 있다: \`[...counts].toSorted((a, b) => b[1] - a[1])\`

### Set: 겹치지 않는 자료

**Set**은 같은 값을 하나만 담는다. 중복을 없애고, 들어 있는지 빠르게 확인하고, 두 모음을 비교할 때 쓴다.

\`\`\`js-run
const registered = new Set(["하나", "두리", "세찬", "하나"]);
const attended = new Set(["두리", "나래", "하나"]);

console.log(registered, registered.has("세찬"));
console.log(registered.intersection(attended));   // 둘 다에 있다
console.log(registered.difference(attended));     // 앞에만 있다
console.log([...registered.union(attended)].length);
\`\`\`

\`\`\`output
Set(3) { "하나", "두리", "세찬" } true
Set(2) { "하나", "두리" }
Set(1) { "세찬" }
4
\`\`\`

\`intersection\`이 돌려주는 순서는 두 모음의 크기에 따라 달라질 수 있다. 순서가 중요하면 배열에서 \`filter\`와 \`has\`로 고른다.

### 묶기

\`Map.groupBy(배열, 함수)\`는 함수가 돌려준 값이 같은 것끼리 배열로 모은다.

\`\`\`js-run
const sales = [
  { item: "컵", price: 9000 },
  { item: "접시", price: 12000 },
  { item: "수저", price: 7000 },
];
const groups = Map.groupBy(sales, (s) => (s.price >= 10000 ? "만 원 이상" : "만 원 미만"));

for (const [label, list] of groups) {
  console.log(label, list.map((s) => s.item));
}
\`\`\`

\`\`\`output
만 원 미만 ["컵", "수저"]
만 원 이상 ["접시"]
\`\`\`

### 무엇을 쓸까

| 자료 | 쓰는 것 |
| --- | --- |
| 이름이 정해진 항목. \`{ name, price }\` | 객체 |
| 실행하면서 키가 늘어나는 표. 단어의 수, 번호로 찾는 상품 | Map |
| 있는지 없는지만 중요한 모음. 고른 항목, 이미 본 번호 | Set |
| 순서와 중복이 중요한 목록 | 배열 |

### JSON으로 바꾸기

\`JSON.stringify\`는 Map과 Set의 내용을 담지 못하고 \`{}\`로 바꾼다. 저장하거나 보낼 때는 배열로 바꾸고, 읽은 뒤에 되돌린다.

\`\`\`js-run
const stock = new Map([["컵", 3], ["접시", 0]]);
console.log(JSON.stringify(stock), JSON.stringify([...stock]));

const text = JSON.stringify([...stock]);
const restored = new Map(JSON.parse(text));
console.log(restored.get("컵"));
\`\`\`

\`\`\`output
{} [["컵",3],["접시",0]]
3
\`\`\`

:::warn 흔한 오해: Set에 넣으면 내용이 같은 객체도 하나로 합쳐진다
객체는 내용이 아니라 **같은 객체인지**로 비교한다. \`new Set([{ id: 1 }, { id: 1 }]).size\`는 2다. 내용으로 중복을 없애려면 \`new Map(list.map((x) => [x.id, x]))\`처럼 구분할 값을 키로 쓴다. 같은 키는 나중 것이 남는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const m = new Map([["a", 1], ["b", 2]]);
m.set("a", 5).set("c", 3);
m.delete("b");

console.log(m.size, m.get("a"), m.get("b"), [...m.keys()].join(""), new Set([1, "1", 1]).size);
`,
      expected: "2 5 undefined ac 2",
      explanation: "이미 있는 `a`에 넣으면 값만 바뀌고 자리는 그대로다. `b`를 지워 `a`와 `c`가 남는다. Set은 형까지 비교하므로 1과 `\"1\"`이 따로 남아 둘이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`const total = {}; for (const { id, qty } of rows) total[id] = (total[id] ?? 0) + qty;`로 상품 번호마다 수량을 더한 뒤 `Object.keys(total)`을 화면에 보여 준다. 번호가 정수일 때 생기는 일을 설명하고 Map으로 고친 코드를 쓰라.",
      answer: md`
정수 모양의 키는 넣은 순서가 아니라 작은 수부터 나오고, 모두 글로 바뀐다. 화면의 순서가 자료의 순서와 달라지고, 읽은 키를 원래 번호와 \`===\`로 비교하면 거짓이다.

\`\`\`js
const total = new Map();
for (const { id, qty } of rows) {
  total.set(id, (total.get(id) ?? 0) + qty);
}
for (const [id, qty] of total) console.log(id, qty);   // 처음 나온 순서, id는 수 그대로
\`\`\`
`,
      keyPoints: [
        "정수 키의 순서가 바뀐다고 썼다.",
        "키가 글이 된다고 썼다.",
        "`get`과 `set`으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const m = new Map([[1, \"가\"]]);`일 때 `m.get(\"1\")`의 값은?",
      choices: ["\"가\"", "`undefined`", "`null`", "`TypeError`가 난다"],
      answer: 1,
      explanation: "Map은 키의 형까지 비교하므로 수 1과 글 `\"1\"`은 다른 키다. 객체였다면 둘 다 `\"1\"`이 되어 \"가\"가 나온다. 없는 키는 오류가 아니라 `undefined`다.",
    },
    {
      key: "c2",
      question: "`new Set([{ id: 1 }, { id: 1 }]).size`는?",
      choices: ["`1`", "`0`", "`undefined`", "`2`"],
      answer: 3,
      explanation: "객체는 내용이 아니라 같은 객체인지로 비교한다. 따로 만든 두 객체는 모양이 같아도 다르다. `id`를 키로 한 Map을 쓰면 하나만 남는다.",
    },
    {
      key: "c3",
      question: "단어의 수를 세는 표로 객체 대신 Map을 쓰는 까닭으로 맞는 것은?",
      choices: [
        "물려받은 속성의 이름과 겹치지 않고 넣은 순서가 남는다.",
        "`JSON.stringify`만으로 내용이 그대로 저장된다.",
        "키를 자동으로 가나다순으로 정렬한다.",
        "값에 수만 담을 수 있어 안전하다.",
      ],
      answer: 0,
      explanation: "객체에는 `constructor` 같은 이름이 이미 있고 정수 키의 순서가 바뀐다. JSON은 오히려 배열로 바꿔야 하고, Map은 정렬하지 않으며 어떤 값이든 담는다.",
    },
    {
      key: "c4",
      question: "`const stock = new Map(); stock[\"컵\"] = 3;`을 실행한 뒤 `stock.size`는?",
      choices: ["`1`", "`3`", "`0`", "`undefined`"],
      answer: 2,
      explanation: "대괄호로 넣으면 Map의 항목이 아니라 객체의 속성이 된다. `size`와 `get`, 반복문에는 나오지 않는다. `stock.set(\"컵\", 3)`으로 넣는다.",
    },
    {
      key: "c5",
      question: "신청자 목록의 순서대로 오지 않은 사람을 고르는 코드로 알맞은 것은?",
      choices: [
        "`attended.filter((name) => !registered.includes(name))`",
        "`registered.filter((name) => !attendedSet.has(name))`",
        "`[...new Set([...registered, ...attended])]`",
        "`registered.map((name) => attendedSet.get(name))`",
      ],
      answer: 1,
      explanation: "신청자 배열을 앞에서부터 보며 참석자 Set에 없는 이름만 남기면 순서가 지켜진다. 첫째는 신청하지 않고 온 사람이고, 셋째는 모두를 합친 목록이다. Set에는 `get`이 없다.",
    },
  ],
  references: [
    { title: "MDN · Map", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Map", note: "객체와 비교한 표" },
    { title: "MDN · Set", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Set", note: "합집합, 교집합, 차집합" },
    { title: "MDN · Map.groupBy()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy", note: "묶는 함수의 쓰임 (영문)" },
  ],
});
