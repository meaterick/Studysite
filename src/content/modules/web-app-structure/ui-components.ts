import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/ui-components";

export default defineLesson({
  id: "ui-components",
  title: "화면을 컴포넌트로 나누기",
  tier: "core",
  requires: ["pure-functions-modules", "state-driven-render"],
  goal: "화면을 자료와 함수를 받아 요소를 돌려주는 부품으로 나누고, 자료는 아래로 이벤트는 위로 전달한다.",
  why: "상품 카드가 첫 화면, 검색 결과, 추천 목록에 나온다. 세 곳에 복사해 두면 할인 표시 하나를 넣을 때 세 번 고치고 한 번은 빠뜨린다.",
  body: md`
### 컴포넌트는 함수다

**컴포넌트**는 필요한 자료를 인자로 받아 화면의 한 조각을 돌려주는 함수다. 받는 자료를 **속성(props)**이라 부른다.

요소를 만들 때마다 \`createElement\`를 여러 줄 적으면 모양이 눈에 들어오지 않는다. 태그, 속성, 자식을 한 번에 적는 작은 함수 \`h\`를 먼저 만든다.

\`\`\`html-run
<div id="app"></div>

<script>
  // 태그, 속성, 자식을 받아 요소를 만든다
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    for (const [name, value] of Object.entries(props ?? {})) {
      if (name === "onClick") el.addEventListener("click", value);
      else el.setAttribute(name, value);
    }
    el.append(...children);                       // 글은 글자로 들어간다
    return el;
  }

  function Badge({ text }) {
    return h("strong", { class: "badge" }, text);
  }
  function Card({ name, price, onBuy }) {
    return h("article", null,
      h("h3", null, name, " ", Badge({ text: "신상" })),
      h("button", { onClick: onBuy }, price.toLocaleString("ko-KR"), "원에 사기"));
  }

  document.querySelector("#app").append(
    Card({ name: "머그컵", price: 9000, onBuy: () => console.log("머그컵을 산다") }),
    Card({ name: "<접시>", price: 12000, onBuy: () => console.log("접시를 산다") }),
  );
  document.querySelector("button").click();
</script>
\`\`\`

\`\`\`output
머그컵을 산다
\`\`\`

React의 JSX는 이런 함수 호출을 태그처럼 적는 문법이다. \`<Card name="머그컵" price={9000} onBuy={buy} />\`는 \`Card\`에 객체 하나를 넘기는 코드로 바뀐다.

### 자료는 아래로, 이벤트는 위로

부모는 자식에게 자료와 함께 **"이런 일이 생기면 부를 함수"**를 넘긴다. 자식은 그 함수를 부르기만 하고, 상태가 어떻게 바뀌는지 모른다.

| | 자식이 하는 일 | 부모가 하는 일 |
| --- | --- | --- |
| 자료 | 받은 대로 보여 준다. 바꾸지 않는다 | 상태에서 꺼내 넘긴다 |
| 이벤트 | \`onBuy()\`를 부른다 | 상태를 바꾸고 다시 그린다 |

카드가 장바구니의 상태를 직접 바꾸면 장바구니가 없는 화면에서는 쓸 수 없다. \`onBuy\`를 받으면 첫 화면에서는 담기, 관리자 화면에서는 수정으로 쓸 수 있다.

### 상태를 어디에 두는가

같은 상태를 쓰는 컴포넌트가 둘 이상이면, **둘을 모두 품은 가장 가까운 부모**에 둔다. 상품 카드의 수량을 장바구니도 보여 주어야 하면 수량은 카드가 아니라 둘의 부모에 있어야 한다. 카드마다 따로 두면 어긋난다.

반대로 혼자만 쓰는 상태(메뉴가 펼쳐졌는지)는 위로 올리지 않는다. 올릴수록 다시 그리는 범위가 넓어지고 넘길 것이 늘어난다.

### 언제 나누는가

- 같은 모양이 두 곳 이상에서 쓰인다.
- 한 함수에서 서로 다른 까닭으로 고칠 일이 생긴다. 가격의 표시 방법과 목록의 정렬은 따로 바뀐다.
- 이름을 붙이면 읽기 쉬워진다. \`ProductCard\`, \`EmptyCart\`.

:::warn 흔한 오해: 작게 나눌수록 좋은 설계다
한 번만 쓰이고 이름을 붙여도 뜻이 분명해지지 않는 조각까지 나누면, 화면 하나를 이해하려고 파일 열 개를 오가게 된다. 설정을 열다섯 개 받는 만능 버튼도 마찬가지다. 두 번째로 필요해졌을 때 나누어도 늦지 않다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "컴포넌트가 글을 돌려준다고 할 때, 출력되는 두 줄을 적으십시오.",
      code: js`
let count = 0;

const Button = ({ label, onPress }) => ({ text: \`[\${label}]\`, press: onPress });
const Counter = ({ value, onAdd }) => Button({ label: \`\${value}번\`, onPress: onAdd });

const draw = () => Counter({ value: count, onAdd: () => { count += 1; } });

const first = draw();
first.press();
first.press();
console.log(first.text);
console.log(draw().text);
`,
      expected: "[0번]\n[2번]",
      explanation: "누르면 부모의 상태 `count`가 2가 되지만, 이미 만든 화면은 만들 때의 값을 보여 준다. 상태를 바꾼 뒤 다시 그려야 새 값이 나온다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "별점을 매기는 부품 `Rating`을 만든다. 상품 후기를 쓸 때는 누를 수 있고, 목록에서는 보여 주기만 한다. 이 부품이 받을 속성을 정하고, 고른 별점의 상태를 어디에 둘지 설명하라.",
      answer: md`
\`value\`(지금 별점, 0~5)와 \`onChange\`(별을 누르면 새 별점으로 부를 함수)를 받는다. \`onChange\`를 넘기지 않으면 누를 수 없는 모양으로 그린다. 낭독기를 위해 무엇의 별점인지 \`label\`도 받는다.

고른 별점은 \`Rating\`이 아니라 **후기 폼**에 둔다. 폼이 제출할 때 별점이 필요하고, "별점을 골라 주세요"라는 안내도 보여 주어야 하기 때문이다. \`Rating\`은 받은 \`value\`를 그리고, 누르면 \`onChange(4)\`를 부르기만 한다. 목록에서는 서버에서 받은 별점을 \`value\`로 넘긴다.
`,
      keyPoints: [
        "지금 값과 바뀔 때 부를 함수를 속성으로 정했다.",
        "보여 주기만 하는 경우를 구별하는 방법을 썼다.",
        "상태를 폼(부모)에 두고 그 까닭을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "상품 카드가 장바구니 배열을 직접 `import`해 `push`한다. 문제는?",
      choices: [
        "카드가 돌려주는 요소가 하나 더 늘어난다.",
        "장바구니가 없는 화면에서 이 카드를 쓸 수 없게 된다.",
        "카드를 눌러도 이벤트가 일어나지 않는다.",
        "`import`한 배열은 언제나 비어 있다.",
      ],
      answer: 1,
      explanation: "카드가 할 일을 정해 버려 다시 쓰기 어렵다. `onAdd` 같은 함수를 받아 부르면 무엇을 할지는 쓰는 쪽이 정한다. 배열만 바꾸면 화면이 다시 그려지지도 않는다.",
    },
    {
      key: "c2",
      question: "검색 칸과 결과 목록이 모두 검색어를 쓴다. 검색어의 상태를 둘 곳은?",
      choices: [
        "검색 칸과 결과 목록에 하나씩",
        "검색 칸에만",
        "결과 목록에만",
        "둘을 품은 가장 가까운 부모",
      ],
      answer: 3,
      explanation: "부모에 두고 둘에게 넘겨야 언제나 같은 값을 본다. 하나씩 두면 어긋나고, 한쪽에만 두면 다른 쪽이 알 방법이 없다.",
    },
    {
      key: "c3",
      question: "`Card({ product, onRemove })`에서 삭제 버튼을 눌렀을 때 카드가 할 일은?",
      choices: [
        "`onRemove`를 부른다.",
        "자기 요소를 화면에서 지운다.",
        "`product`의 속성에 `removed`를 넣는다.",
        "서버에 삭제를 요청하고 페이지를 새로 고친다.",
      ],
      answer: 0,
      explanation: "카드는 일어난 일을 알리기만 하고, 상태를 가진 부모가 지우고 다시 그린다. 스스로 요소를 지우면 상태에는 남아 있어 다음에 다시 그릴 때 되살아난다. 받은 자료는 바꾸지 않는다.",
    },
    {
      key: "c4",
      question: "컴포넌트로 나누기에 가장 알맞은 것은?",
      choices: [
        "한 번만 쓰이고 두 줄짜리인 문단",
        "페이지마다 다른 제목의 글",
        "세 화면에서 같은 모양으로 나오는 사용자 이름표",
        "함수의 첫 번째 줄과 두 번째 줄",
      ],
      answer: 2,
      explanation: "같은 모양이 여러 곳에 쓰이면 한 번 고쳐 모두에 반영된다. 나머지는 나누어도 다시 쓰거나 이해하는 데 도움이 되지 않는다.",
    },
    {
      key: "c5",
      question: "`h(\"p\", null, userName)`에서 `userName`이 `<b>민지</b>`이다. 화면에는?",
      choices: [
        "굵은 글씨로 민지",
        "아무것도 보이지 않는다.",
        "오류가 나서 화면이 그려지지 않는다.",
        "`<b>민지</b>`라는 글자 그대로",
      ],
      answer: 3,
      explanation: "`append`에 넣은 문자열은 글자로 들어간다. `innerHTML`로 이어 붙였다면 태그로 읽혔을 것이다. 사용자가 쓴 글을 안전하게 보여 주는 방법이다.",
    },
  ],
  references: [
    { title: "React · 컴포넌트에 props 전달하기", url: "https://ko.react.dev/learn/passing-props-to-a-component", note: "자료를 아래로 넘기는 방법" },
    { title: "React · 컴포넌트 간 State 공유하기", url: "https://ko.react.dev/learn/sharing-state-between-components", note: "상태를 부모로 올리는 과정" },
  ],
});
