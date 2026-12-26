import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/state-driven-render";

export default defineLesson({
  id: "state-driven-render",
  title: "상태와 화면 그리기",
  tier: "core",
  requires: ["list-rendering-delegation", "js-arrays"],
  goal: "화면에 필요한 값을 상태에 저장할 것과 계산할 것으로 구분하고, 상태만 읽어 화면을 다시 그리는 함수를 작성한다.",
  why: "할 일 앱에 \"남은 일 3개\"라고 표시되는데 목록에는 두 개만 보일 때가 있다. 목록과 남은 일의 수를 따로 저장하고, 할 일을 지울 때 한쪽만 바꾸었기 때문이다. 화면에 필요한 데이터를 한곳에 모으고 항상 그 데이터로 화면을 만들면 이런 차이가 생기지 않는다.",
  body: md`
### 화면의 여러 곳을 따로 고칠 때 생기는 문제

할 일 앱에서 할 일 하나를 삭제하면 다음 다섯 곳을 바꾸어야 한다.

1. 목록에서 그 항목을 지운다.
2. "2개 남음"처럼 표시한 남은 일의 수를 고친다.
3. 할 일을 모두 끝냈으면 "모두 끝냈습니다"라는 안내를 표시한다.
4. 메뉴 옆에 표시한 할 일의 개수를 고친다.
5. \`localStorage\`에 저장한 데이터를 고친다.

추가, 완료, 수정 같은 기능도 이 다섯 곳을 각각 고친다면, 기능이 열 개일 때 고치는 코드는 쉰 곳에 생긴다. 그중 하나만 빠뜨려도 화면의 두 곳이 서로 다른 내용을 표시한다.

다음 코드는 삭제 버튼을 누르면 화면에 표시된 수를 읽어 1을 뺀다. \`removeButton\`은 삭제 버튼, \`li\`는 지울 항목, \`count\`는 남은 일의 수를 \`2\`처럼 숫자로만 표시하는 요소다.

\`\`\`js
// 잘못된 방법: 화면에 표시된 수를 읽어 다음 수를 정한다
removeButton.addEventListener("click", () => {
  li.remove();
  count.textContent = Number(count.textContent) - 1;   // 무엇을 지우든 1을 뺀다
});
\`\`\`

예를 들어 남은 일이 2개, 끝낸 일이 1개일 때 끝낸 일을 지우면 남은 일은 그대로 2개다. 그런데 이 코드는 1을 빼서 1개로 표시한다. 화면에 표시된 수를 다음 계산에 다시 쓰므로, 한 번 틀린 수는 그 뒤에도 계속 틀린다.

### 상태와 렌더링 함수

화면에 표시할 데이터를 한곳에 저장하고, 화면을 항상 그 데이터로 만들면 이 문제가 생기지 않는다.

**상태(state)**는 시간이 지나면서 바뀌고, 화면에 표시할 내용을 정하는 데이터다. 할 일 앱에서는 할 일의 배열과 선택한 필터가 상태다. 필터는 전체, 남은 일, 끝낸 일 가운데 무엇을 보여 줄지 정하는 값이다. 상태는 객체 하나에 모아 변수 하나에 저장한다.

**렌더링 함수(render function)**는 상태를 읽어 화면을 만드는 함수다. 이름은 보통 \`render\`로 정한다. 상태와 렌더링 함수를 쓰는 앱에는 두 가지 규칙이 있다.

1. 이벤트 리스너는 상태만 바꾸고 \`render()\`를 호출한다. 화면을 직접 고치지 않는다.
2. \`render()\`는 상태만 읽어 화면을 다시 그린다. 화면에 표시된 값을 읽지 않는다.

다음 표는 할 일 세 개로 시작해 삭제와 완료를 한 번씩 했을 때 상태와 화면이 바뀌는 순서다. 남은 일의 수를 따로 고치지 않아도 항상 맞는지 확인한다.

| 사용자의 동작 | 바뀐 뒤의 상태 | \`render()\`가 그린 화면 |
| --- | --- | --- |
| 없음(처음) | 장보기(남음), 운동하기(끝냄), 책 읽기(남음) | 항목 세 개, "2개 남음" |
| 운동하기를 삭제 | 장보기(남음), 책 읽기(남음) | 항목 두 개, "2개 남음" |
| 장보기를 완료 | 장보기(끝냄), 책 읽기(남음) | 항목 두 개, "1개 남음" |

다음 그림은 이벤트가 발생한 뒤 화면이 바뀌기까지의 순서를 나타낸다. 이벤트가 화면을 바로 바꾸지 않고 상태를 거치는 점을 확인한다.

[[diagram:web-state-flow]]

이 방식에서는 어떤 순서로 무엇을 눌렀든 **상태가 같으면 화면도 같다.** 화면이 잘못되었을 때 원인을 찾기도 쉽다. \`console.log(state)\`로 상태를 출력해 상태가 틀렸으면 상태를 바꾸는 코드를 확인한다. 상태가 맞으면 \`render\`를 확인한다.

### 상태에 저장할 값과 계산할 값

남은 일의 수는 할 일의 배열에서 세면 구할 수 있다. 이런 값까지 상태에 저장하면 할 일을 바꿀 때마다 두 값을 함께 바꾸어야 한다. 한쪽을 빠뜨리면 두 값이 서로 달라진다.

그래서 **다른 값에서 계산할 수 있는 값은 상태에 저장하지 않고 필요할 때마다 계산한다.** 이런 값을 **상태에서 계산하는 값(derived value)**이라 한다.

다음 코드에서 \`shown\`은 필터에 맞는 할 일의 배열을, \`left\`는 남은 일의 수를 계산한다. 필터를 바꾸면 두 값이 각각 어떻게 되는지 확인한다.

- \`function shown({ todos, filter })\`: 전달받은 객체에서 \`todos\`와 \`filter\` 속성을 읽어 같은 이름의 변수로 쓴다.
- \`todos.filter(함수)\`: 함수가 \`true\`를 반환한 원소만 모은 새 배열을 반환한다. 상태의 속성 \`filter\`와는 이름만 같다.
- \`!t.done\`: \`done\`이 \`false\`이면 \`true\`, \`true\`이면 \`false\`다.

\`\`\`js-run
const state = {
  todos: [
    { id: 1, text: "장보기", done: false },
    { id: 2, text: "운동하기", done: true },
    { id: 3, text: "책 읽기", done: false },
  ],
  filter: "all",          // "all"(전체), "active"(남은 일), "done"(끝낸 일)
};

// 필터에 맞는 할 일의 배열
function shown({ todos, filter }) {
  if (filter === "active") return todos.filter((t) => !t.done);
  if (filter === "done") return todos.filter((t) => t.done);
  return todos;
}

// 남은 일의 수
function left({ todos }) {
  return todos.filter((t) => !t.done).length;
}

console.log(shown(state).length, left(state));
state.filter = "done";
console.log(shown(state).map((t) => t.text), left(state));
\`\`\`

\`\`\`output
3 2
["운동하기"] 2
\`\`\`

첫 줄은 필터가 \`"all"\`일 때의 결과다. \`shown\`은 할 일 세 개를 모두 반환하고, \`left\`는 \`done\`이 \`false\`인 장보기와 책 읽기를 세어 2를 반환한다. 둘째 줄은 필터를 \`"done"\`으로 바꾼 뒤의 결과다. \`shown\`은 끝낸 일인 운동하기만 반환하고, \`left\`는 필터와 상관없이 전체에서 세므로 그대로 2다.

렌더링 함수는 이렇게 계산한 값을 화면에 표시한다. 다음 \`render\`는 할 일마다 \`li\` 요소를 만들어 목록에 넣고, 남은 일의 수를 표시한다. \`replaceChildren(...items)\`는 요소의 기존 자식을 모두 지우고 \`items\` 배열의 요소를 새 자식으로 추가한다.

\`\`\`js
function render() {
  const items = shown(state).map((todo) => {
    const li = document.createElement("li");
    li.textContent = todo.text;
    return li;
  });
  document.querySelector("#todos").replaceChildren(...items);
  document.querySelector("#left").textContent = \`\${left(state)}개 남음\`;
}
\`\`\`

다음 표는 화면에 필요한 값을 둘로 나눈 예다. 같은 줄의 오른쪽 값은 왼쪽 값에서 계산한다.

| 상태에 저장하는 값 | 상태에서 계산하는 값 |
| --- | --- |
| 할 일의 배열 | 남은 일의 수, 모두 끝냈는지 여부 |
| 항목의 배열, 선택한 필터, 검색어 | 조건에 맞는 항목의 배열 |
| 상품의 배열, 선택한 상품의 id | 선택한 상품의 이름과 가격 |
| 데이터를 불러오는 중인지 여부, 오류의 내용 | 버튼을 비활성화할지 여부 |

선택한 상품은 객체가 아니라 **id만** 저장한다. id는 상품마다 다르게 붙인 식별 번호다. 상품 객체를 복사해 저장하면, 목록에서 가격을 바꾸어도 복사본에는 이전 가격이 남는다. id로 목록에서 찾으면 항상 현재 가격을 읽는다.

:::warn 흔한 오해: 상태가 바뀔 때마다 화면을 다시 그리면 느려서 쓸 수 없다
항목이 수백 개 이하이면 보통 몇 밀리초 안에 끝난다. 처음부터 바뀐 부분만 고치는 코드를 쓰면, 속도보다 고칠 곳을 빠뜨리는 실수가 더 큰 문제가 된다. 먼저 전체를 다시 그리는 단순한 코드를 작성하고, 느리면 걸리는 시간을 **측정한 다음** 느린 부분만 고친다.

다만 사용자가 입력 중인 입력 칸은 다시 만들지 않는다. 입력 칸을 새 요소로 바꾸면 초점이 사라져 입력이 끊긴다. 초점은 키보드 입력을 받을 요소로 지정된 상태를 말한다. 입력 칸은 그대로 두고 목록만 다시 그린다.
:::

### 상태를 바꾸는 함수 하나 만들기

이벤트 리스너마다 상태를 바꾸고, 저장하고, \`render()\`를 호출하면 그중 하나를 빠뜨리기 쉽다. 그래서 세 작업을 처리하는 함수 \`setState\`를 하나 만들고, 모든 이벤트 리스너가 이 함수를 호출하게 한다. \`setState\`를 호출할 때는 바꿀 속성만 있는 객체를 \`changes\`로 전달한다.

\`\`\`js
function setState(changes) {
  state = { ...state, ...changes };     // 바꿀 속성만 새 값인 새 객체를 만든다
  localStorage.setItem("todos", JSON.stringify(state.todos));
  render();
}

filterButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) setState({ filter: button.dataset.filter });
});
\`\`\`

- \`{ ...state, ...changes }\`는 \`state\`의 속성을 모두 복사한 뒤 \`changes\`의 속성으로 덮어쓴 새 객체다. \`{ filter: "done" }\`을 전달하면 \`todos\`는 그대로이고 \`filter\`만 \`"done"\`이 된다.
- \`state\`에 새 객체를 대입하므로, 이때 \`state\`는 \`const\`가 아니라 \`let\`으로 선언한다.
- \`filterButtons\`는 필터 버튼 세 개를 포함하는 요소다. \`event.target.closest("button")\`은 누른 위치를 포함하는 버튼을 찾고, \`button.dataset.filter\`는 그 버튼의 \`data-filter\` 속성 값을 읽는다.
- 버튼 사이의 빈 공간을 누르면 \`button\`이 \`null\`이므로 상태를 바꾸지 않는다.

React, Vue, Svelte는 화면을 만드는 코드를 미리 작성해 둔 도구다. 이렇게 다른 프로그램에서 가져와 쓰도록 만든 코드를 **라이브러리(library)** 또는 프레임워크라 한다. 이 도구들도 상태로 화면을 만드는 방식을 쓴다. 개발자가 상태를 바꾸면, 달라진 부분을 찾아 실제 화면에 반영하는 작업은 도구가 처리한다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "상품 목록에서 id가 2인 상품을 선택한 뒤, 그 상품의 가격을 1,500원으로 바꾸는 코드입니다. 출력되는 두 줄을 순서대로 쓰십시오.",
      code: js`
let products = [{ id: 1, price: 1000 }, { id: 2, price: 2000 }];
const copied = { ...products[1] };     // 선택한 상품의 객체를 복사해 저장한다
const selectedId = 2;                  // 선택한 상품의 id만 저장한다

products = products.map((p) => (p.id === 2 ? { ...p, price: 1500 } : p));

console.log(copied.price);
console.log(products.find((p) => p.id === selectedId).price);
`,
      expected: "2000\n1500",
      explanation: "`{ ...products[1] }`은 속성을 복사한 별도의 객체다. 그래서 나중에 `products`의 가격을 바꾸어도 `copied.price`는 2000으로 남는다. `map`은 id가 2인 상품만 `price`를 1500으로 바꾼 새 배열을 만든다. 둘째 줄은 이 새 배열에서 id가 2인 상품을 `find`로 찾으므로 1500을 읽는다. 같은 데이터를 두 곳에 저장하면 이렇게 서로 달라진다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "장바구니 화면의 상태를 `{ items, totalPrice, itemCount, isEmpty, selectedItem, couponCode }`로 정했다. `items`는 담은 상품의 배열이고, 상품마다 id·가격·수량이 있다. `totalPrice`는 합계 금액, `itemCount`는 담은 개수, `isEmpty`는 비어 있는지 여부다. `selectedItem`은 선택한 상품의 객체를 복사한 것이고, `couponCode`는 사용자가 입력한 쿠폰 번호다. 상태에 남길 것과 뺄 것을 나누고 이유를 쓰라.",
      answer: md`
**남길 것:** \`items\`와 \`couponCode\`다. 둘 다 다른 값에서 계산할 수 없다. 선택한 상품은 객체 대신 id만 저장하는 \`selectedId\`로 바꾸어 남긴다.

**뺄 것:** \`totalPrice\`, \`itemCount\`, \`isEmpty\`는 모두 \`items\`에서 계산할 수 있다. 상태에 따로 저장하면 수량을 바꿀 때마다 함께 바꾸어야 한다. 하나라도 빠뜨리면 목록과 합계가 서로 달라진다.

\`selectedItem\`도 뺀다. \`items\`에 있는 객체를 복사한 것이므로, 수량을 바꾸면 복사본에는 이전 수량이 남는다. id로 \`items\`에서 찾으면 항상 현재 값을 읽는다.
`,
      keyPoints: [
        "합계·개수·비어 있는지 여부는 `items`에서 계산할 수 있으므로 뺀다고 썼다.",
        "같은 데이터를 두 곳에 저장하면 서로 달라질 수 있다는 이유를 썼다.",
        "선택한 상품은 객체가 아니라 `id`만 저장한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "할 일 앱의 화면에 필요한 값이다. 이 가운데 상태에 저장하지 않고 계산해야 하는 것은?",
      choices: [
        "할 일의 배열",
        "선택한 필터의 이름",
        "남은 할 일의 수",
        "서버에서 할 일을 불러오는 중인지 여부",
      ],
      answer: 2,
      explanation: "남은 할 일의 수는 할 일의 배열에서 끝내지 않은 항목을 세면 언제든 구할 수 있다. 상태에 따로 저장하면 추가·삭제·완료 때마다 함께 바꾸어야 하고, 하나를 빠뜨리면 목록과 달라진다. 할 일의 배열, 선택한 필터, 불러오는 중인지 여부는 다른 값에서 계산할 수 없으므로 상태에 저장한다.",
    },
    {
      key: "c2",
      question: "요소 `countEl`에는 남은 일의 수만 표시되어 있다. 할 일을 지울 때 `render()`가 `Number(countEl.textContent)`로 이 수를 읽어 1을 뺀다. 문제가 되는 이유는?",
      choices: [
        "화면의 텍스트로 계산하므로, 앞에서 빠뜨린 변경이 있으면 결과도 틀린다.",
        "`textContent`를 읽으면 화면이 다시 그려진다.",
        "화면의 텍스트는 수로 바꿀 수 없어 항상 NaN이 된다.",
        "`render`는 화면을 바꿀 수 없는 함수이기 때문이다.",
      ],
      answer: 0,
      explanation: "`render`는 상태만 읽어 화면을 만들어야 한다. 화면의 텍스트로 계산하면 한 번 틀린 수가 다음 계산에도 쓰여 계속 틀린다. 남은 일의 수는 상태의 배열에서 매번 새로 센다. `textContent`를 읽기만 해서는 화면이 바뀌지 않는다. `Number(\"3\")`은 3이므로 항상 NaN이 되지도 않는다. `render`는 화면을 바꾸는 함수다.",
    },
    {
      key: "c3",
      question: "남은 일은 2개인데 화면에는 3개로 표시된다. `console.log`로 상태를 출력해 보니 상태는 맞다. 어디를 확인해야 하는가?",
      choices: [
        "이벤트 리스너에서 상태를 바꾸는 코드",
        "서버에서 받은 응답",
        "`localStorage`에서 데이터를 읽는 코드",
        "상태를 읽어 화면을 그리는 `render`",
      ],
      answer: 3,
      explanation: "상태가 맞는데 화면이 틀렸으므로, 상태를 읽어 화면을 그리는 `render`가 잘못되었다. 이벤트 리스너, 서버의 응답, `localStorage`를 읽는 코드는 모두 상태의 값을 정하는 코드다. 이 셋 가운데 하나가 잘못되었다면 상태도 틀렸을 것이다. 상태를 한곳에 모으면 이렇게 상태를 기준으로 원인을 둘로 나누어 찾을 수 있다.",
    },
    {
      key: "c4",
      question: "목록 위에 검색어 입력 칸이 있다. 문자를 입력할 때마다 입력 칸까지 포함해 화면 전체를 새 요소로 만들었더니, 한 문자를 입력하면 입력이 끊긴다. 이유는?",
      choices: [
        "`render`가 오래 걸려 다음 입력이 무시된다.",
        "입력 칸이 새 요소로 바뀌어 초점이 사라진다.",
        "상태가 바뀌면 등록한 이벤트 리스너가 모두 제거된다.",
        "입력 칸의 값은 상태에 저장할 수 없다.",
      ],
      answer: 1,
      explanation: "초점은 키보드 입력을 받을 요소로 지정된 상태이며, 그 요소를 지우면 함께 사라진다. 새로 만든 입력 칸에는 초점이 없으므로 다음 문자가 입력되지 않는다. 입력 칸은 그대로 두고 목록만 다시 그린다. `render`가 아무리 빨리 끝나도 초점은 사라지므로 속도 때문이 아니다. 상태를 바꾸는 것만으로 이벤트 리스너가 제거되지는 않으며, 입력 칸의 값도 상태에 저장할 수 있다. 목록 안에 입력 칸이 있는 경우는 '목록 비교와 key' 레슨에서 다룬다.",
    },
    {
      key: "c5",
      question: "상태와 `render`를 나눈 앱에서 버튼의 이벤트 리스너가 할 일로 알맞은 것은?",
      choices: [
        "누른 요소를 화면에서 바로 지운다.",
        "관련된 수와 안내 문구를 화면에서 하나씩 고친다.",
        "상태를 새 값으로 바꾸고 `render`를 호출한다.",
        "화면의 텍스트를 읽어 다음에 표시할 내용을 정한다.",
      ],
      answer: 2,
      explanation: "이벤트 리스너는 상태만 바꾸고, 화면을 그리는 작업은 `render`에 맡긴다. 요소를 바로 지우거나 수와 안내 문구를 하나씩 고치면 고칠 곳을 빠뜨리기 쉽다. 화면의 텍스트를 읽어 다음 내용을 정하면, 화면이 한 번 틀렸을 때 다음 결과까지 틀린다.",
    },
  ],
  references: [
    { title: "React · 상태 구조 선택하기", url: "https://ko.react.dev/learn/choosing-the-state-structure", note: "중복되거나 모순되는 상태를 피하는 원칙. React를 쓰지 않아도 똑같이 적용된다" },
    { title: "React · State를 사용해 Input 다루기", url: "https://ko.react.dev/learn/reacting-to-input-with-state", note: "화면에 나타날 수 있는 상태를 먼저 나열하는 방법" },
  ],
});
