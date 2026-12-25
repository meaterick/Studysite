import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/state-driven-render";

export default defineLesson({
  id: "state-driven-render",
  title: "상태와 화면 그리기",
  tier: "core",
  requires: ["list-rendering-delegation", "js-arrays"],
  goal: "화면에 필요한 최소한의 값을 상태 하나에 모으고, 나머지는 상태에서 계산해 그린다.",
  why: "\"남은 일 3개\"라고 적혀 있는데 목록에는 두 개만 보인다. 같은 사실을 두 곳에 따로 적어 두고 한쪽만 고쳤기 때문이다.",
  body: md`
### 고칠 곳이 늘어날 때 생기는 일

할 일을 지우는 버튼 하나가 바꾸어야 할 것을 세어 본다. 목록의 항목, 남은 일의 수, "모두 끝냈습니다" 안내, 탭 옆의 숫자, 저장소. 기능마다 이 다섯 곳을 직접 고치면 기능이 열 개일 때 쉰 곳이다. 하나만 빠뜨려도 화면의 두 곳이 서로 다른 말을 한다.

\`\`\`js
// 화면을 읽어 화면을 고친다: 빠뜨리기 쉽다
removeButton.addEventListener("click", () => {
  li.remove();
  count.textContent = Number(count.textContent) - 1;   // 완료한 일을 지웠다면 틀린 수가 된다
});
\`\`\`

### 상태를 하나로, 그리는 함수를 하나로

- **상태**는 화면이 무엇을 보여 줄지 정하는 값이다. 변수 하나에 모은다.
- **이벤트**는 상태만 바꾸고 \`render()\`를 부른다. 화면을 직접 고치지 않는다.
- **\`render()\`**는 상태만 보고 화면 전체를 다시 그린다. 화면에서 값을 읽지 않는다.

[[diagram:web-state-flow]]

이렇게 하면 어떤 순서로 무엇을 눌렀든, **같은 상태에서는 언제나 같은 화면**이 나온다. 화면이 틀리면 상태를 출력해 본다. 상태가 틀렸으면 이벤트 쪽이, 상태가 맞으면 \`render\`가 잘못이다.

### 상태에 넣을 것과 계산할 것

다른 값에서 **계산할 수 있는 것은 상태에 넣지 않는다.** 두 곳에 두면 언젠가 어긋난다.

\`\`\`js-run
const state = {
  todos: [
    { id: 1, text: "장보기", done: false },
    { id: 2, text: "운동하기", done: true },
    { id: 3, text: "책 읽기", done: false },
  ],
  filter: "all",                                  // all, active, done
};

// 상태에서 계산하는 값
const shown = ({ todos, filter }) =>
  todos.filter((t) => filter === "all" || t.done === (filter === "done"));
const left = ({ todos }) => todos.filter((t) => !t.done).length;

console.log(shown(state).length, left(state));
state.filter = "done";
console.log(shown(state).map((t) => t.text), left(state));
\`\`\`

\`\`\`output
3 2
["운동하기"] 2
\`\`\`

| 상태에 둔다 | 계산한다 |
| --- | --- |
| 할 일의 배열 | 남은 일의 수, 모두 끝냈는지 |
| 고른 필터, 검색어 | 걸러진 목록 |
| 고른 상품의 id | 고른 상품의 이름과 가격 |
| 불러오는 중인지, 오류의 내용 | 버튼을 막을지 |

고른 상품은 객체를 통째로 두지 않고 **id만** 둔다. 객체를 따로 복사해 두면 목록의 가격을 고쳐도 옛 가격이 남는다.

:::warn 흔한 오해: 상태가 바뀔 때마다 전체를 다시 그리면 느려서 못 쓴다
항목이 수백 개까지는 몇 밀리초면 끝난다. 처음부터 부분만 고치는 코드를 쓰면 빠뜨리는 실수가 속도보다 큰 문제가 된다. 단순하게 만들고, 느린 것을 **재어 본 다음** 그 부분만 고친다. 입력 중인 칸까지 새로 만들면 초점이 사라지므로, 칸은 그대로 두고 목록만 다시 그린다.
:::

### 상태를 바꾸는 길을 하나로

상태를 바꾸는 곳이 흩어지면 저장과 \`render\`를 빠뜨리기 쉽다. 함수 하나를 거치게 한다.

\`\`\`js
function setState(changes) {
  state = { ...state, ...changes };     // 새 객체로 바꾼다
  localStorage.setItem("todos", JSON.stringify(state.todos));
  render();
}

filterButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) setState({ filter: button.dataset.filter });
});
\`\`\`

React, Vue, Svelte 같은 도구도 같은 생각에서 나왔다. 상태가 바뀌면 화면을 다시 계산하고, 바뀐 부분만 실제 화면에 반영하는 일을 도구가 맡는다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 두 줄을 적으십시오.",
      code: js`
let products = [{ id: 1, price: 1000 }, { id: 2, price: 2000 }];
const copied = { ...products[1] };     // 고른 상품을 통째로 복사해 둔다
const selectedId = 2;                  // 고른 상품의 id만 둔다

products = products.map((p) => (p.id === 2 ? { ...p, price: 1500 } : p));

console.log(copied.price);
console.log(products.find((p) => p.id === selectedId).price);
`,
      expected: "2000\n1500",
      explanation: "복사해 둔 객체에는 옛 가격이 남는다. `id`만 두고 필요할 때 찾으면 언제나 지금의 값이 나온다. 같은 사실을 두 곳에 두면 이렇게 어긋난다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "장바구니 화면의 상태를 `{ items, totalPrice, itemCount, isEmpty, selectedItem, couponCode }`로 정했다. 상태에 남길 것과 뺄 것을 나누고 까닭을 쓰라.",
      answer: md`
**남길 것:** \`items\`와 \`couponCode\`. 다른 값에서 계산할 수 없다. 고른 상품은 \`selectedId\`로 바꾸어 남긴다.

**뺄 것:** \`totalPrice\`, \`itemCount\`, \`isEmpty\`는 모두 \`items\`에서 계산할 수 있다. 따로 두면 수량을 바꿀 때마다 함께 고쳐야 하고, 하나를 빠뜨리면 목록과 합계가 달라진다. \`selectedItem\`은 \`items\` 안의 객체를 복사한 것이라, 수량을 바꾸면 옛 값이 남는다. id로 찾으면 언제나 지금의 값이다.
`,
      keyPoints: [
        "합계·개수·비어 있음은 `items`에서 계산하므로 뺀다고 썼다.",
        "두 곳에 두면 어긋난다는 까닭을 썼다.",
        "고른 상품은 `id`만 둔다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "상태에 넣지 않는 것이 알맞은 것은?",
      choices: [
        "할 일의 배열",
        "고른 필터의 이름",
        "남은 할 일의 수",
        "불러오는 중인지",
      ],
      answer: 2,
      explanation: "남은 수는 배열에서 언제든 셀 수 있다. 따로 두면 추가·삭제·완료마다 함께 고쳐야 하고 어긋날 수 있다. 나머지는 다른 값에서 알아낼 수 없다.",
    },
    {
      key: "c2",
      question: "`render()` 안에서 `Number(countEl.textContent)`를 읽어 1을 뺀다. 문제가 되는 까닭은?",
      choices: [
        "화면의 글에 기대므로 순서나 빠뜨린 갱신에 따라 결과가 달라진다.",
        "`textContent`를 읽으면 화면이 다시 그려진다.",
        "글을 수로 바꿀 수 없어 언제나 NaN이 된다.",
        "`render`는 화면을 바꿀 수 없는 함수이기 때문이다.",
      ],
      answer: 0,
      explanation: "화면은 상태의 결과여야 한다. 화면을 다시 재료로 쓰면 한 번 틀린 값이 계속 이어진다. 상태의 배열에서 새로 센다.",
    },
    {
      key: "c3",
      question: "화면의 수가 틀렸다. 상태를 출력해 보니 상태는 맞다. 어디를 보아야 하는가?",
      choices: [
        "이벤트에서 상태를 바꾸는 코드",
        "서버에서 받은 응답",
        "저장소에서 읽는 코드",
        "상태를 화면으로 바꾸는 `render`",
      ],
      answer: 3,
      explanation: "상태가 맞고 화면이 틀렸으면 그 사이에 있는 `render`가 잘못이다. 상태가 틀렸다면 이벤트나 응답, 저장소를 본다. 상태를 한 곳에 모으면 이렇게 절반씩 좁힐 수 있다.",
    },
    {
      key: "c4",
      question: "목록 위에 검색 칸이 있다. 글자를 칠 때마다 화면 전체를 새로 만들었더니 한 글자만 쳐진다. 까닭은?",
      choices: [
        "`render`가 느려 입력을 놓친다.",
        "입력 칸이 새 요소로 바뀌어 초점이 사라진다.",
        "상태가 바뀌면 이벤트 등록이 모두 풀린다.",
        "입력 칸의 값은 상태에 넣을 수 없다.",
      ],
      answer: 1,
      explanation: "초점은 요소에 붙어 있어 요소를 지우면 함께 사라진다. 칸은 그대로 두고 목록만 다시 그린다. 목록 안에 입력 칸이 있을 때의 방법은 목록 비교 레슨에서 다룬다.",
    },
    {
      key: "c5",
      question: "이벤트 처리 함수가 할 일로 알맞은 것은?",
      choices: [
        "누른 요소를 화면에서 바로 지운다.",
        "관련된 숫자와 안내를 하나씩 고친다.",
        "상태를 새 값으로 바꾸고 `render`를 부른다.",
        "화면의 글을 읽어 다음 화면을 정한다.",
      ],
      answer: 2,
      explanation: "이벤트는 상태만 바꾸고 화면은 `render`가 맡는다. 앞의 두 방법은 고칠 곳을 빠뜨리기 쉽고, 화면을 읽어 정하면 틀린 화면이 다음 결과까지 틀리게 한다.",
    },
  ],
  references: [
    { title: "React · 상태 구조 선택하기", url: "https://ko.react.dev/learn/choosing-the-state-structure", note: "겹치거나 모순되는 상태를 피하는 원칙. React를 쓰지 않아도 그대로 맞는다" },
    { title: "React · State를 사용해 Input 다루기", url: "https://ko.react.dev/learn/reacting-to-input-with-state", note: "화면의 상태를 먼저 나열하는 방법" },
  ],
});
