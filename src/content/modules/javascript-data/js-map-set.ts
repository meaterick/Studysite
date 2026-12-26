import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-map-set";

export default defineLesson({
  id: "js-map-set",
  title: "Map과 Set으로 모으고 비교하기",
  tier: "core",
  requires: ["js-arrays", "js-objects-references"],
  goal: "단어의 수처럼 키로 값을 찾는 자료를 Map으로, 중복 없는 목록을 Set으로 만들고, 항목별로 세고 묶거나 두 목록을 비교할 수 있다.",
  why: "행사에 5,000명이 신청했고 참석자 명단에도 5,000명이 있다. 신청자마다 참석자 배열을 처음부터 찾으면 최대 2,500만 번을 비교한다. 있는지 바로 확인할 수 있는 형태로 명단을 저장하면 신청자마다 한 번씩만 확인하면 된다. 이 레슨에서는 자료를 빨리 찾고, 항목별로 세고, 두 명단을 비교하는 방법을 배운다.",
  body: md`
### 객체로 단어를 셀 때 생기는 문제

문장에 나온 단어가 몇 번씩 나왔는지 세려면 단어마다 횟수를 저장해야 한다. 이때 단어처럼 값을 찾는 데 쓰는 이름이나 번호를 **키(key)**라 한다. 객체에서는 속성의 이름이 키다.

키를 미리 알 수 없는 자료를 객체에 저장하면 예상과 다른 결과가 나올 수 있다. 아래 코드는 배열의 단어를 하나씩 읽어 횟수를 1씩 늘린다. \`counts[word] ?? 0\`은 아직 세지 않은 단어의 횟수를 0으로 정한다. \`Object.keys(객체)\`는 객체의 키를 배열로 반환한다. 키의 순서와 \`constructor\`의 자료형을 확인한다.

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

- **순서가 바뀐다**: \`"10"\`을 먼저 저장했는데 \`"2"\`가 앞에 나왔다. 객체는 정수 형식의 키를 저장한 순서가 아니라 작은 수부터 나열한다.
- **이미 있는 이름과 겹친다**: \`{}\`로 만든 객체는 \`constructor\`라는 속성을 상속받는다. 그래서 \`counts["constructor"]\`는 \`undefined\`가 아니라 함수이고, \`?? 0\`이 적용되지 않는다. 함수에 1을 더한 결과는 문자열이므로 횟수가 저장되지 않는다.
- **키가 문자열로 바뀐다**: 수 \`1\`을 키로 써도 \`"1"\`이 된다. 객체를 키로 쓰면 모두 \`"[object Object]"\`가 되어 나중에 저장한 값이 앞의 값을 대체한다.

### Map: 키와 값을 저장한다

**Map**은 키와 값의 짝을 저장하는 객체다. 키를 저장한 순서대로 유지하고, 수나 객체도 바꾸지 않고 키로 쓴다. 상속받은 속성을 키로 취급하지 않으므로 앞의 세 문제가 생기지 않는다.

\`new Map()\`은 빈 Map을 만든다. \`new Map([["a", 1], ["b", 2]])\`처럼 \`[키, 값]\` 배열을 모은 배열을 전달하면 그 짝이 들어 있는 Map을 만든다. 자주 쓰는 메서드와 속성은 다음과 같다.

| 표기 | 하는 일 |
| --- | --- |
| \`map.set(키, 값)\` | 짝을 저장하고 Map 자신을 반환한다. 이미 있는 키이면 값만 바꾼다 |
| \`map.get(키)\` | 키의 값을 반환한다. 없는 키이면 \`undefined\`를 반환한다 |
| \`map.has(키)\` | 키가 있으면 \`true\`, 없으면 \`false\`를 반환한다 |
| \`map.delete(키)\` | 키와 값을 지운다 |
| \`map.keys()\` | 키를 차례로 읽을 수 있는 객체를 반환한다. \`[...map.keys()]\`는 키의 배열이다 |
| \`map.size\` | 저장한 짝의 개수. 속성이므로 괄호를 쓰지 않는다 |

같은 단어를 Map으로 센다. \`for (const [word, count] of counts)\`는 짝을 하나씩 읽어 키를 \`word\`에, 값을 \`count\`에 저장한다. 결과에서 순서와 \`constructor\`의 횟수를 앞의 결과와 비교한다.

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

첫 줄에서 키가 처음 저장한 순서대로 나오고 \`constructor\`의 횟수도 1이다. 세지 않은 \`"배"\`를 읽으면 \`undefined\`이므로 \`?? 0\`이 적용되어 0부터 센다.

Map을 쓸 때 주의할 점은 두 가지다.

- 키는 자료형까지 비교한다. \`1\`과 \`"1"\`은 다른 키다.
- \`counts["사과"] = 3\`은 Map에 짝을 저장하지 않고 객체의 속성을 만든다. \`size\`와 \`get\`의 결과에 나타나지 않으므로 반드시 \`set\`과 \`get\`을 쓴다.

횟수가 많은 순서로 정렬하려면 \`[...counts]\`로 \`[키, 값]\` 배열을 모은 배열을 만든 뒤 배열의 메서드를 쓴다. 다음 코드에서 \`a[1]\`과 \`b[1]\`은 두 짝의 값, 곧 횟수다. \`toSorted\`는 원본을 바꾸지 않고 정렬한 새 배열을 반환한다.

\`\`\`js
const sorted = [...counts].toSorted((a, b) => b[1] - a[1]);   // 횟수가 많은 짝부터
\`\`\`

### Set: 중복 없는 값을 저장한다

**Set**은 중복 없는 값을 저장하는 객체다. 이미 있는 값을 추가하면 아무것도 바뀌지 않는다. 중복을 없애거나, 값이 있는지 확인하거나, 두 목록을 비교할 때 쓴다.

\`new Set(배열)\`은 배열의 값에서 중복을 뺀 Set을 만든다. \`add(값)\`으로 추가하고 \`has(값)\`으로 있는지 확인하며, \`delete\`와 \`size\`는 Map과 같다. 배열의 \`includes\`는 원소를 앞에서부터 비교하므로 원소가 많을수록 오래 걸린다. Set의 \`has\`는 값이 많아져도 걸리는 시간이 거의 늘지 않는다.

두 Set을 비교하는 메서드는 새 Set을 반환한다. 아래 코드는 신청자 \`registered\`와 참석자 \`attended\`를 비교한다.

| 표기 | 결과에 들어가는 값 | 이 예에서의 뜻 |
| --- | --- | --- |
| \`a.intersection(b)\` | \`a\`와 \`b\`에 모두 있는 값(교집합) | 신청하고 참석한 사람 |
| \`a.difference(b)\` | \`a\`에만 있는 값(차집합) | 신청하고 참석하지 않은 사람 |
| \`a.union(b)\` | \`a\`나 \`b\`에 있는 값(합집합) | 신청하거나 참석한 모든 사람 |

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

\`"하나"\`를 두 번 전달했지만 첫 줄의 Set에는 한 번만 있다. 마지막 줄은 합집합을 배열로 바꿔 개수를 구한 값이다. 하나, 두리, 세찬, 나래의 네 명이다.

\`intersection\`이 반환하는 값의 순서는 두 Set의 크기에 따라 달라질 수 있다. 신청한 순서처럼 정해진 순서가 필요하면 배열에서 \`filter\`로 선택한다. \`["하나", "두리"].filter((name) => attended.has(name))\`의 결과는 배열의 순서를 유지한다.

### 같은 항목끼리 묶기

판매 기록을 가격대별로 나누려면 기록마다 어느 묶음에 속하는지 정해야 한다. \`Map.groupBy(배열, 함수)\`는 원소마다 함수를 호출하고, 반환값이 같은 원소를 한 배열에 모은다. 결과는 함수의 반환값이 키이고 원소의 배열이 값인 Map이다.

아래 함수는 가격이 10,000원 이상인지에 따라 두 문자열 가운데 하나를 반환한다.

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

컵(9,000원)과 수저(7,000원)에서는 함수가 \`"만 원 미만"\`을 반환하므로 두 기록이 한 배열에 들어간다. 묶음의 순서는 키가 처음 나온 순서다.

### 자료에 맞는 형태 선택하기

객체, Map, Set, 배열 가운데 무엇을 쓸지는 자료를 어떻게 찾는지에 따라 정한다.

| 자료 | 형태 |
| --- | --- |
| 항목의 이름이 정해진 자료. 상품 하나의 \`name\`과 \`price\` | 객체 |
| 실행하면서 키가 늘어나는 자료. 단어의 횟수, 번호로 찾는 상품 | Map |
| 있는지만 확인하는 자료. 선택한 항목, 이미 처리한 번호 | Set |
| 순서와 중복을 유지해야 하는 목록 | 배열 |

### JSON으로 저장하기

프로그램의 값을 파일에 저장하거나 서버로 보내려면 문자열로 바꿔야 한다. **JSON(JavaScript Object Notation)**은 객체와 배열을 문자열로 나타내는 형식이다. \`JSON.stringify(값)\`은 값을 JSON 문자열로 바꾸고, \`JSON.parse(문자열)\`은 JSON 문자열을 읽어 객체나 배열을 만든다.

\`JSON.stringify\`는 Map과 Set의 내용을 포함하지 않고 \`{}\`로 바꾼다. 그래서 저장하기 전에 배열로 바꾸고, 읽은 뒤에 \`new Map(배열)\`로 다시 만든다. 아래 코드의 첫 줄에서 두 결과를 비교한다.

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

\`JSON.stringify(stock)\`의 결과 \`{}\`에는 재고가 없다. \`[...stock]\`을 바꾼 결과에는 짝이 모두 있으므로, 다시 만든 Map에서 컵의 재고 3을 읽을 수 있다. Set은 \`[...집합]\`으로 바꾸고 \`new Set(배열)\`로 다시 만든다.

:::warn 흔한 오해: Set에 넣으면 내용이 같은 객체도 하나로 합쳐진다
객체는 내용이 아니라 **같은 객체인지**로 비교한다. 따로 만든 두 객체는 내용이 같아도 다른 값이므로 \`new Set([{ id: 1 }, { id: 1 }]).size\`는 2다. \`id\`가 같은 객체를 하나만 남기려면 \`new Map(list.map((x) => [x.id, x]))\`처럼 \`id\`를 키로 쓴다. 키가 같으면 나중에 저장한 객체가 남는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "다음 코드가 출력하는 한 줄을 그대로 입력하십시오. 값과 값 사이에는 공백이 하나씩 있습니다.",
      code: js`
const m = new Map([["a", 1], ["b", 2]]);
m.set("a", 5).set("c", 3);
m.delete("b");

console.log(m.size, m.get("a"), m.get("b"), [...m.keys()].join(""), new Set([1, "1", 1]).size);
`,
      expected: "2 5 undefined ac 2",
      explanation: "`m`에는 처음에 `a`와 `b`가 있다. `set(\"a\", 5)`는 이미 있는 키의 값만 5로 바꾸고 순서는 바꾸지 않는다. `set`은 Map 자신을 반환하므로 이어서 `c`를 저장할 수 있다. `b`를 지우면 `a`와 `c`가 남아 `size`는 2, `m.get(\"b\")`는 `undefined`, 키를 이은 문자열은 `ac`다. Set은 자료형까지 비교하므로 수 1과 문자열 `\"1\"`을 따로 저장하고, 중복된 1은 하나만 남겨 크기가 2다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "주문 기록의 배열 `rows`에는 상품 번호 `id`와 수량 `qty`가 있는 객체가 들어 있다. 다음 코드로 상품 번호마다 수량을 더하고 `Object.keys(total)`을 화면에 보여 준다.\n\n```js\nconst total = {};\nfor (const { id, qty } of rows) {\n  total[id] = (total[id] ?? 0) + qty;\n}\n```\n\n상품 번호가 정수일 때 키의 순서와 자료형에 생기는 문제를 설명하고, Map으로 고친 코드를 작성하라.",
      answer: md`
객체는 정수 형식의 키를 저장한 순서가 아니라 작은 수부터 나열한다. 그래서 화면에 나오는 순서가 주문 기록에 나온 순서와 달라진다. 또한 객체의 키는 모두 문자열로 바뀐다. \`Object.keys(total)\`에서 읽은 \`"10"\`을 원래 번호 \`10\`과 \`===\`로 비교하면 \`false\`다.

\`\`\`js
const total = new Map();
for (const { id, qty } of rows) {
  total.set(id, (total.get(id) ?? 0) + qty);
}
for (const [id, qty] of total) console.log(id, qty);   // 처음 나온 순서, id는 수 그대로
\`\`\`

Map은 키를 저장한 순서대로 유지하고 자료형도 바꾸지 않으므로 두 문제가 모두 생기지 않는다.
`,
      keyPoints: [
        "정수 형식의 키가 작은 수부터 나열되어 순서가 바뀐다고 설명했다.",
        "키가 문자열로 바뀐다고 설명했다.",
        "Map의 `get`과 `set`으로 수량을 더하는 코드를 작성했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "수 1을 키로 저장한 `const m = new Map([[1, \"가\"]]);`에서 `m.get(\"1\")`의 값은?",
      choices: ["\"가\"", "`undefined`", "`null`", "`TypeError`가 발생한다"],
      answer: 1,
      explanation: "Map은 키의 자료형까지 비교하므로 수 `1`과 문자열 `\"1\"`은 다른 키다. `\"1\"`이라는 키는 저장한 적이 없으므로 `undefined`를 반환한다. 객체라면 키가 모두 문자열 `\"1\"`이 되어 `\"가\"`를 읽는다. 없는 키를 읽어도 `null`을 반환하거나 오류가 발생하지는 않는다.",
    },
    {
      key: "c2",
      question: "내용이 같은 객체 두 개로 Set을 만들었다. `new Set([{ id: 1 }, { id: 1 }]).size`의 값은?",
      choices: ["`1`", "`0`", "`undefined`", "`2`"],
      answer: 3,
      explanation: "객체는 내용이 아니라 같은 객체인지로 비교한다. 중괄호를 두 번 써서 따로 만든 두 객체는 내용이 같아도 다른 값이므로 Set에 모두 저장되어 크기가 2다. 내용을 비교한다고 생각하면 1을 선택하기 쉽다. `id`가 같은 객체를 하나만 남기려면 `id`를 키로 쓰는 Map을 만든다.",
    },
    {
      key: "c3",
      question: "문장에 나온 단어의 횟수를 저장할 때 객체 대신 Map을 쓰는 이유로 맞는 것은?",
      choices: [
        "상속받은 속성의 이름과 겹치지 않고 저장한 순서를 유지한다.",
        "`JSON.stringify`만으로 내용이 모두 저장된다.",
        "키를 자동으로 가나다순으로 정렬한다.",
        "값으로 수만 저장할 수 있어 안전하다.",
      ],
      answer: 0,
      explanation: "객체에서는 `constructor`처럼 상속받은 속성이 단어와 겹치고, 정수 형식의 키는 순서가 바뀐다. Map에서는 두 문제가 모두 생기지 않는다. `JSON.stringify`는 Map을 `{}`로 바꾸므로 먼저 배열로 바꿔야 한다. Map은 키를 정렬하지 않으며, 값으로 어떤 자료형이든 저장한다.",
    },
    {
      key: "c4",
      question: "재고를 저장하려고 `const stock = new Map(); stock[\"컵\"] = 3;`을 실행했다. `stock.size`의 값은?",
      choices: ["`1`", "`3`", "`0`", "`undefined`"],
      answer: 2,
      explanation: "대괄호로 대입하면 Map에 짝을 저장하지 않고 객체의 속성 `컵`을 만든다. Map에 저장한 짝은 없으므로 `size`는 0이고, `get`과 반복문의 결과에도 나타나지 않는다. `stock.set(\"컵\", 3)`으로 저장하면 `size`가 1이 된다. `size`는 값 3이 아니라 짝의 개수다.",
    },
    {
      key: "c5",
      question: "`registered`는 신청자의 배열, `attended`는 참석자의 배열, `attendedSet`은 참석자로 만든 Set이다. 신청했지만 참석하지 않은 사람을 신청한 순서대로 구하는 코드는?",
      choices: [
        "`attended.filter((name) => !registered.includes(name))`",
        "`registered.filter((name) => !attendedSet.has(name))`",
        "`[...new Set([...registered, ...attended])]`",
        "`registered.map((name) => attendedSet.get(name))`",
      ],
      answer: 1,
      explanation: "신청자 배열을 앞에서부터 읽으며 참석자 Set에 없는 이름만 남기면 신청한 순서가 유지된다. 첫째 코드는 반대로 신청하지 않고 참석한 사람을 구한다. 셋째 코드는 두 배열을 합쳐 중복을 없앤 전체 명단이다. 넷째 코드에서 쓴 `get`은 Set에 없는 메서드이므로 오류가 발생한다.",
    },
  ],
  references: [
    { title: "MDN · Map", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Map", note: "객체와 비교한 표" },
    { title: "MDN · Set", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Set", note: "합집합, 교집합, 차집합 메서드" },
    { title: "MDN · Map.groupBy()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy", note: "반환값이 같은 원소를 묶는 방법 (영문)" },
  ],
});
