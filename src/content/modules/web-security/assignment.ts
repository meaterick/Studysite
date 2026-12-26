import { css, defineAssignment, html, js, md } from "../../kit";

export default defineAssignment({
  key: "web-todo-app",
  kind: "module",
  title: "할 일 앱",
  summary: md`
할 일 앱은 해야 할 일을 목록에 추가하고, 끝낸 일을 표시하고, 필요 없는 일을 삭제하는 프로그램입니다. 지금까지 배운 HTML과 CSS, 상태와 이벤트, 입력한 텍스트를 안전하게 표시하는 방법을 함께 사용하여 만듭니다.

파일은 다섯 개이며, 다음 순서로 완성합니다.

1. **핵심 과제** \`index.html\`, \`style.css\`: 화면의 구조와 모양을 만듭니다.
2. **핵심 과제** \`state.js\`: 상태를 변경하는 규칙을 함수로 작성합니다.
3. **핵심 과제** \`app.js\`: 상태를 화면에 표시하고 이벤트를 처리합니다.
4. **추가 과제** \`storage.js\`: 새로고침해도 할 일이 남도록 저장하고, 앱의 설계를 설명합니다.

핵심 과제 세 개를 모두 완료하면 할 일을 추가하고, 끝낸 일로 표시하고, 삭제할 수 있습니다. 다섯 파일을 합쳐 실행한 화면은 이 설명의 바로 아래에 나타납니다.
`,
  requirements: [
    "마우스 없이 키보드만으로 할 일을 추가하고, 끝낸 일로 표시하고, 삭제할 수 있다.",
    "상태를 변경하는 규칙은 `reducer` 함수에만 있고, 화면은 항상 상태를 읽어 표시한다.",
    "할 일에 HTML 태그를 입력하면 태그의 문자가 그대로 표시되고 코드로 실행되지 않는다.",
    "화면의 너비가 320px이어도 내용이 옆으로 넘치지 않는다.",
    "모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "markup",
      title: "화면의 구조와 모양",
      tier: "core",
      instructions: md`
첫째 과제에서는 앱의 화면을 만듭니다. \`index.html\`에서 의미에 맞는 요소를 사용하고, \`style.css\`에서 배치와 모양을 정합니다. 버튼을 눌렀을 때의 동작은 셋째 과제에서 만듭니다.

관련 레슨은 [[lesson:html-structure-semantics]], [[lesson:forms-validation]], [[lesson:css-flex-grid]], [[lesson:css-responsive]]입니다.

시작 코드의 \`id\`와 \`data-filter\`는 바꾸지 않습니다. 뒤의 과제와 자동 테스트가 이 값으로 요소를 찾습니다. 아래에서 \`#add-form\`은 \`id\`가 \`add-form\`인 요소를 뜻합니다.

**index.html에서 할 일**
1. \`할 일\`을 감싼 \`<div>\`를 \`<h1>\`으로 바꿉니다.
2. \`#add-form\`을 \`<div>\`에서 \`<form>\`으로 바꿉니다.
3. \`추가\`를 감싼 \`<div>\`를 \`<button type="submit">\`으로 바꿉니다. 이 버튼을 누르면 폼이 제출됩니다.
4. 입력 칸 \`#new-todo\`에 \`<label>\` 요소를 연결합니다. \`새 할 일\`처럼 무엇을 입력하는지 알리는 텍스트를 쓰고, 화면에 보이게 합니다.
5. \`#filters\`에 \`role="group"\`과 \`aria-label="보기"\`를 추가합니다. 스크린 리더는 버튼 세 개를 \`보기\`라는 이름의 묶음으로 알립니다.
6. \`#summary\`에 \`role="status"\`를 추가합니다. \`#summary\`는 셋째 과제에서 전체 할 일의 수와 남은 수를 표시할 요소입니다. \`role="status"\`가 있으면 텍스트가 바뀔 때마다 스크린 리더가 새 텍스트를 읽습니다.

**style.css에서 할 일**
1. \`row\` 클래스가 있는 요소는 안의 요소를 한 줄에 8px 간격으로 놓습니다. 너비가 부족하면 다음 줄로 넘깁니다.
2. \`#new-todo\`와 추가 버튼은 같은 줄에 놓습니다. 입력 칸은 버튼을 놓고 남는 너비를 모두 차지합니다.
3. 모든 버튼의 높이는 44px 이상으로 합니다.
4. \`#todos\`의 \`<li>\`마다 삭제 버튼을 오른쪽 끝에 놓습니다.
5. 띄어쓰기가 없는 긴 텍스트도 줄을 바꿉니다. 화면의 너비가 320px일 때도 내용이 옆으로 넘치지 않아야 합니다.
6. \`<li>\`에 \`done\` 클래스가 있으면 그 안의 \`<span>\`에 취소선을 표시합니다.

**완성한 화면의 배치**

\`\`\`text
할 일
새 할 일
[ 입력 칸                      ] [추가]
[모두] [남은 것] [끝낸 것]
[v] 모양을 볼 예시               [삭제]
\`\`\`

첫 줄은 \`<h1>\`, 둘째 줄은 \`<label>\`의 텍스트이고, \`[v]\`는 선택된 체크박스입니다. 목록에 있는 \`모양을 볼 예시\`는 배치를 확인하기 위한 할 일입니다. 셋째 과제를 완료하면 이 예시는 사라지고 상태에 있는 할 일이 표시됩니다.
`,
      cells: [
        {
          kind: "code",
          id: "markup-html",
          label: "index.html",
          lang: "html",
          starter: html`
<main>
  <!-- TODO: 아래의 div를 h1으로 바꿉니다. -->
  <div>할 일</div>

  <!-- TODO: 바깥쪽 div는 form으로, 추가를 감싼 div는 제출 버튼으로
       바꿉니다. 입력 칸에는 화면에 보이는 label을 연결합니다. -->
  <div id="add-form" class="row">
    <input id="new-todo" type="text" maxlength="100" autocomplete="off">
    <div>추가</div>
  </div>

  <!-- TODO: 버튼 묶음의 역할(role)과 이름(aria-label)을 추가합니다. -->
  <div id="filters" class="row">
    <button type="button" data-filter="all">모두</button>
    <button type="button" data-filter="active">남은 것</button>
    <button type="button" data-filter="done">끝낸 것</button>
  </div>

  <!-- TODO: 텍스트가 바뀔 때마다 스크린 리더가 읽도록
       역할(role)을 추가합니다. -->
  <p id="summary"></p>

  <ul id="todos">
    <li class="done">
      <label><input type="checkbox" checked> <span>모양을 볼 예시</span></label>
      <button type="button" aria-label="모양을 볼 예시 삭제">삭제</button>
    </li>
  </ul>
  <p id="empty" hidden>보여 줄 할 일이 없습니다.</p>
</main>
`,
        },
        {
          kind: "code",
          id: "markup-css",
          label: "style.css",
          lang: "css",
          starter: css`
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; line-height: 1.5; }
main { max-width: 560px; margin: 0 auto; padding: 16px; }
input, button { font: inherit; }
#todos { padding: 0; list-style: none; }

/* TODO: .row 안의 요소를 한 줄에 8px 간격으로 놓습니다.
   너비가 부족하면 다음 줄로 넘깁니다. */

/* TODO: 입력 칸(#new-todo)이 줄에서 남는 너비를 모두 차지하게 합니다. */

/* TODO: 모든 버튼의 높이를 44px 이상으로 합니다. */

/* TODO: #todos의 li마다 삭제 버튼을 오른쪽 끝에 놓고, 긴 텍스트의 줄을
   바꾸고, 끝낸 일에 취소선을 표시합니다. */
`,
        },
      ],
    },
    {
      id: "state",
      title: "상태를 변경하는 규칙",
      tier: "core",
      instructions: md`
둘째 과제에서는 상태를 다루는 순수 함수 세 개를 \`state.js\`에 완성합니다. 세 함수는 화면의 요소를 찾거나 바꾸지 않고, 전달받은 값만으로 결과를 만듭니다.

관련 레슨은 [[lesson:state-driven-render]], [[lesson:pure-functions-modules]], [[lesson:reducer-undo]]입니다.

**상태의 형식**

상태는 \`{ todos, filter }\` 형식의 객체입니다. 처음 상태는 시작 코드의 \`initialState\`입니다.

| 속성 | 값 |
| --- | --- |
| \`todos\` | 할 일의 배열입니다. 할 일 하나는 \`{ id, text, done }\` 객체입니다. |
| \`filter\` | 목록에 표시할 할 일의 종류입니다. \`"all"\`(모두), \`"active"\`(남은 것), \`"done"\`(끝낸 것) 가운데 하나입니다. |

\`id\`는 할 일을 구별하는 값이고 \`text\`는 할 일의 내용입니다. \`done\`은 끝낸 일이면 \`true\`, 남은 일이면 \`false\`입니다. 이 프로젝트에서 **보기**는 \`filter\`로 정한 표시 방법을 뜻합니다.

**함수 1. \`reducer(state, action)\`**

- 전달받는 값: \`state\`는 현재 상태이고, \`action\`은 무슨 일이 일어났는지를 나타내는 액션 객체입니다.
- 반환하는 값: 액션을 반영한 다음 상태입니다.

규칙은 다음과 같습니다.

1. 전달받은 \`state\`와 그 안의 배열, 객체를 수정하지 않습니다. 변경할 때는 새 배열과 새 객체를 만듭니다.
2. \`action.type\`의 값에 따라 아래 표의 일을 합니다. 표에 적혀 있지 않은 속성은 그대로 둡니다.

| 액션 | 하는 일 |
| --- | --- |
| \`{ type: "added", id, text }\` | \`text\`의 앞뒤 공백을 없애고, 새 할 일을 \`todos\`의 끝에 추가합니다. 새 할 일의 \`done\`은 \`false\`입니다. 공백을 없앤 결과가 빈 문자열이면 **전달받은 \`state\`를 그대로** 반환합니다. |
| \`{ type: "toggled", id }\` | \`id\`가 같은 할 일의 \`done\`을 반대 값으로 바꿉니다. |
| \`{ type: "removed", id }\` | \`id\`가 같은 할 일을 \`todos\`에서 제외합니다. |
| \`{ type: "filterChanged", filter }\` | 상태의 \`filter\`를 액션의 \`filter\`로 바꿉니다. |
| \`{ type: "loaded", todos }\` | 상태의 \`todos\` 전체를 액션의 \`todos\`로 바꿉니다. |
| 그 밖의 \`type\` | \`throw\`로 오류를 던집니다. 오류 메시지는 \`모르는 동작: \` 뒤에 \`type\`을 붙인 문자열입니다. |

**함수 2. \`visibleTodos(state)\`**

- 전달받는 값: 현재 상태입니다.
- 반환하는 값: 현재 보기에 맞는 할 일만 담은 배열입니다. 순서는 \`state.todos\`와 같습니다.

**함수 3. \`summaryText(state)\`**

- 전달받는 값: 현재 상태입니다.
- 반환하는 값: 화면에 표시할 요약 문자열입니다.

규칙은 다음과 같습니다.

1. 할 일이 하나도 없으면 빈 문자열 \`""\`을 반환합니다.
2. 모두 끝낸 일이면 \`"모두 끝냈습니다."\`를 반환합니다.
3. 남은 일이 있으면 \`"전체 3개 가운데 2개 남았습니다."\`처럼 전체 수와 남은 수를 적은 문자열을 반환합니다.
4. 수를 셀 때는 **보기와 관계없이** \`state.todos\` 전체를 셉니다.

**입력과 결과의 예**

\`state\`가 \`{ todos: [{ id: 1, text: "장보기", done: false }], filter: "all" }\`일 때의 결과입니다.

| 호출 | 결과 |
| --- | --- |
| \`reducer(state, { type: "added", id: 2, text: " 운동하기 " })\` | \`todos\`의 끝에 \`{ id: 2, text: "운동하기", done: false }\`가 추가된 새 상태 |
| \`reducer(state, { type: "toggled", id: 1 })\` | 장보기의 \`done\`이 \`true\`인 새 상태 |
| \`reducer(state, { type: "add" })\` | 메시지가 \`모르는 동작: add\`인 오류 |
| \`visibleTodos({ ...state, filter: "done" })\` | \`[]\` |
| \`summaryText(state)\` | \`"전체 1개 가운데 1개 남았습니다."\` |
`,
      cells: [
        {
          kind: "code",
          id: "state-code",
          label: "state.js",
          lang: "javascript",
          starter: js`
const initialState = { todos: [], filter: "all" };

function reducer(state, action) {
  // TODO: action.type에 따라 다음 상태를 만들어 반환합니다.
  return state;
}

function visibleTodos(state) {
  // TODO: state.filter에 맞는 할 일만 담은 배열을 반환합니다.
  return state.todos;
}

function summaryText(state) {
  // TODO: 전체 수와 남은 수를 세어 요약 문자열을 반환합니다.
  return "";
}

console.log(reducer(initialState, { type: "added", id: 1, text: " 장보기 " }));
`,
        },
      ],
    },
    {
      id: "view",
      title: "화면 표시와 이벤트 처리",
      tier: "core",
      instructions: md`
셋째 과제에서는 \`app.js\`를 완성합니다. 상태를 화면에 표시하고, 사용자가 폼이나 버튼을 사용하면 상태를 변경합니다. \`state.js\`에서 만든 함수는 \`import\` 없이 \`app.js\`에서 바로 호출할 수 있습니다.

관련 레슨은 [[lesson:ui-components]], [[lesson:list-rendering-delegation]], [[lesson:xss-escaping]]입니다.

**앱이 동작하는 순서**

1. 사용자가 버튼을 누르면 이벤트 리스너가 액션을 만들어 \`dispatch(action)\`을 호출합니다.
2. \`dispatch\`는 \`reducer\`로 다음 상태를 만들어 \`state\`에 저장하고 \`render()\`를 호출합니다.
3. \`render()\`는 \`state\`를 읽어 화면을 바꿉니다.

\`dispatch\`는 시작 코드에 완성되어 있습니다. 상태는 \`dispatch(action)\`으로만 변경합니다. 이 과제에서 액션을 전달한다는 말은 그 액션으로 \`dispatch\`를 호출한다는 뜻입니다. 아래의 세 부분을 차례로 작성합니다.

**1. \`TodoItem(todo)\`: 할 일 하나를 표시하는 요소 만들기**

- 전달받는 값: 할 일 객체 \`{ id, text, done }\`입니다.
- 반환하는 값: 그 할 일을 표시하는 \`<li>\` 요소입니다.

규칙은 다음과 같습니다.

1. \`index.html\`의 예시와 같은 구조로 만듭니다. \`<li>\` 안에 \`<label>\`과 삭제 버튼이 있고, \`<label>\` 안에 체크박스와 \`<span>\`이 있습니다.
2. \`<span>\`에는 \`todo.text\`를 **입력한 그대로** 표시합니다. 태그가 있어도 요소로 만들지 않고 문자로 표시합니다.
3. 삭제 버튼의 \`aria-label\`은 \`장보기 삭제\`처럼 할 일의 텍스트 뒤에 \` 삭제\`를 붙인 문자열입니다.
4. 끝낸 일이면 \`<li>\`에 \`done\` 클래스를 추가하고 체크박스를 선택된 상태로 만듭니다.

**2. \`render()\`: 상태에 맞게 화면 바꾸기**

전달받는 값과 반환하는 값은 없습니다. 규칙은 다음과 같습니다.

1. \`#todos\`의 내용을 \`visibleTodos(state)\`의 할 일마다 만든 \`<li>\`로 바꿉니다. \`index.html\`에 있던 예시는 남지 않습니다.
2. \`#summary\`의 텍스트를 \`summaryText(state)\`의 결과로 바꿉니다.
3. \`#empty\`는 표시할 할 일이 하나도 없을 때만 보이게 합니다. \`hidden\` 속성을 사용합니다.
4. \`#filters\`의 버튼 가운데 현재 보기의 버튼만 \`aria-pressed\`를 \`"true"\`로 지정합니다. 나머지는 \`"false"\`로 지정합니다.

\`aria-pressed\`는 버튼이 눌린 상태인지를 스크린 리더에 알리는 속성입니다.

**3. 이벤트 리스너 등록하기**

| 사용자의 조작 | 이벤트 | 처리할 일 |
| --- | --- | --- |
| 폼을 제출한다 | \`submit\` | 페이지가 새로 열리지 않게 기본 동작을 막고 \`added\` 액션을 전달합니다. 그다음 입력 칸을 비우고 초점을 입력 칸으로 옮깁니다. |
| 체크박스를 누른다 | \`change\` | \`toggled\` 액션을 전달합니다. |
| 삭제 버튼을 누른다 | \`click\` | \`removed\` 액션을 전달하고 초점을 입력 칸으로 옮깁니다. |
| 보기 버튼을 누른다 | \`click\` | 버튼의 \`data-filter\` 값을 담은 \`filterChanged\` 액션을 전달합니다. |

새 할 일의 \`id\`는 \`added\` 액션을 만들 때 정합니다. 서로 겹치지 않으면 숫자와 문자열 가운데 어느 것이든 됩니다. 예를 들어 값이 1인 변수를 만들어 \`id\`로 사용하고, 할 일을 추가할 때마다 1씩 늘립니다.

**조작과 결과의 예**

| 순서 | 조작 | 목록 | 요약 |
| --- | --- | --- | --- |
| 1 | \`장보기\`를 입력하고 Enter 키를 누른다 | 장보기 | 전체 1개 가운데 1개 남았습니다. |
| 2 | \`운동하기\`를 입력하고 추가 버튼을 누른다 | 장보기, 운동하기 | 전체 2개 가운데 2개 남았습니다. |
| 3 | 운동하기의 체크박스를 누른다 | 장보기, 운동하기(취소선) | 전체 2개 가운데 1개 남았습니다. |
| 4 | 남은 것 버튼을 누른다 | 장보기 | 전체 2개 가운데 1개 남았습니다. |
| 5 | 장보기의 삭제 버튼을 누른다 | 없음(\`#empty\`가 보임) | 모두 끝냈습니다. |
`,
      cells: [
        {
          kind: "code",
          id: "view-code",
          label: "app.js",
          lang: "javascript",
          starter: js`
let state = initialState;
// 상태가 바뀔 때마다 호출할 함수의 배열(넷째 과제에서 사용합니다)
const listeners = [];

function dispatch(action) {
  state = reducer(state, action);
  render();
  for (const listen of listeners) listen(state);
}

function TodoItem(todo) {
  const li = document.createElement("li");
  // TODO: 체크박스, 할 일의 텍스트, 삭제 버튼을 만들어 li에 추가합니다.
  return li;
}

function render() {
  // TODO: 목록, 요약, 할 일이 없다는 안내(#empty), 보기 버튼을
  // 현재 상태에 맞게 바꿉니다.
}

// TODO: 폼, 목록, 보기 버튼에 이벤트 리스너를 등록합니다.

render();
`,
        },
      ],
    },
    {
      id: "storage",
      title: "할 일을 저장하고 설계 설명하기",
      tier: "supplement",
      instructions: md`
지금까지 만든 앱은 새로고침하면 할 일이 모두 사라집니다. 넷째 과제에서는 \`storage.js\`에서 할 일을 \`localStorage\`에 저장하고, 앱을 다시 열 때 읽습니다. 마지막으로 앱의 설계를 세 가지 질문에 맞추어 설명합니다.

관련 레슨은 [[lesson:browser-storage]]입니다.

**저장하는 형식**

키는 \`web-todo-app\`이고 시작 코드의 \`STORAGE_KEY\`에 들어 있습니다. 값은 다음과 같은 JSON 문자열입니다. \`version\`은 저장 형식의 번호이며 이 과제에서는 항상 1입니다. 나중에 형식을 바꾸면 번호를 올려 이전 형식의 데이터와 구별합니다. 보기(\`filter\`)는 저장하지 않습니다.

\`\`\`text
{"version":1,"todos":[{"id":1,"text":"장보기","done":false}]}
\`\`\`

**함수 1. \`save({ todos })\`**

- 전달받는 값: 상태 객체입니다. 매개변수 \`{ todos }\`는 그 객체에서 \`todos\` 속성만 읽어 변수 \`todos\`에 저장합니다.
- 반환하는 값: 없습니다. \`version\`과 \`todos\`를 위의 형식으로 저장합니다.

**함수 2. \`load()\`**

- 전달받는 값: 없습니다.
- 반환하는 값: 저장된 할 일의 배열입니다.

규칙은 다음과 같습니다.

1. 저장된 값이 없거나 올바른 JSON이 아니면 빈 배열을 반환합니다.
2. \`version\`이 1이 아니거나 \`todos\`가 배열이 아니면 빈 배열을 반환합니다.
3. \`todos\`의 원소 가운데 형식이 맞지 않는 것은 제외합니다. 제외할 원소는 \`null\`이거나, \`id\`가 없거나, \`text\`가 문자열이 아니거나, \`done\`이 \`true\`나 \`false\`가 아닌 것입니다.

| 저장된 값 | \`load()\`의 결과 |
| --- | --- |
| 없음 | \`[]\` |
| \`{"version":2,"todos":[]}\` | \`[]\` |
| \`{"version":1,"todos":[null,{"id":1,"text":"장보기","done":false}]}\` | \`[{ id: 1, text: "장보기", done: false }]\` |

**앱과 연결하기**

두 함수를 완성한 뒤 \`storage.js\`의 끝에 다음 일을 하는 코드를 작성합니다.

1. \`save\`를 \`listeners\` 배열에 추가합니다. \`dispatch\`는 상태를 변경할 때마다 이 배열의 함수에 상태를 전달하여 호출합니다.
2. \`load()\`가 반환한 배열을 \`loaded\` 액션에 담아 \`dispatch\`로 전달합니다.

**\`id\`가 겹치지 않는지 확인하기**

새로고침하면 \`app.js\`의 변수는 초깃값으로 돌아갑니다. \`id\`를 1부터 차례로 정했다면 새 할 일의 \`id\`가 저장된 할 일의 \`id\`와 같아질 수 있습니다. 그러면 체크박스 하나를 눌러도 \`id\`가 같은 할 일이 모두 바뀝니다. 이 경우에만 \`app.js\`에서 \`id\`를 정하는 코드를 고칩니다. 그 밖의 \`app.js\` 코드는 고치지 않습니다.
`,
      cells: [
        {
          kind: "code",
          id: "storage-code",
          label: "storage.js",
          lang: "javascript",
          starter: js`
const STORAGE_KEY = "web-todo-app";

function load() {
  // TODO: 저장된 문자열을 읽고, 형식이 맞는 할 일만 담은 배열을 반환합니다.
  return [];
}

function save({ todos }) {
  // TODO: version과 todos를 JSON 문자열로 변환하여 저장합니다.
}

// TODO: save를 listeners에 추가하고, load()의 결과를
// dispatch로 전달합니다.
`,
        },
        {
          kind: "text",
          id: "storage-answer",
          prompt: "완성한 앱의 설계를 다음 세 가지로 나누어 설명해 주십시오. 자신이 작성한 코드의 함수나 변수의 이름을 사용하여 구체적으로 작성합니다.\n\n(1) 상태에 저장하지 않고 상태에서 계산하여 표시한 값 두 가지와, 그 값을 상태에 저장하지 않은 이유를 설명합니다.\n\n(2) 할 일에 `<img src=x onerror=…>`를 입력해도 `onerror`의 코드가 실행되지 않는 이유를 설명합니다. 자신의 코드에서 어느 줄이 실행을 막는지 밝힙니다.\n\n(3) 키보드로 체크박스를 누르면 화면을 다시 표시하면서 초점이 사라질 수 있습니다. 초점이 사라지는 이유와 고치는 방법을 설명합니다.",
          minChars: 250,
          template: "1. 상태에서 계산하여 표시한 값 두 가지와 이유:\n\n2. 태그가 실행되지 않는 이유와 실행을 막는 줄:\n\n3. 초점이 사라지는 이유와 고치는 방법:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "화면의 구조와 모양", points: 20, guide: "의미에 맞는 요소와 입력 칸의 `<label>`을 사용하고, 너비 320px의 화면과 긴 텍스트에서도 배치가 유지된다." },
    { id: "r2", label: "상태를 변경하는 규칙", points: 25, guide: "모든 액션을 순수 함수로 처리하고, 보기에 맞는 목록과 요약을 상태에서 계산한다." },
    { id: "r3", label: "화면 표시와 이벤트 처리", points: 30, guide: "화면이 항상 상태와 일치하고, 키보드만으로 모든 기능을 사용할 수 있으며, 입력한 텍스트가 코드로 실행되지 않는다." },
    { id: "r4", label: "할 일의 저장", points: 10, guide: "새로고침해도 할 일이 남고, 저장된 데이터가 JSON이 아니거나 형식이 달라도 앱이 실행된다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "값을 상태에 저장하지 않고 계산한 이유, 태그의 실행을 막는 줄, 초점이 사라지는 이유와 고치는 방법을 자신의 코드를 근거로 구체적으로 작성한다." },
  ],
  autoTests: [
    {
      id: "t-markup",
      taskId: "markup",
      title: "제목, 폼, 입력 칸의 label, 역할",
      code: js`
equal($$("h1").map(text), ["할 일"], "h1의 텍스트입니다.");
equal($("#add-form").tagName, "FORM", "#add-form의 요소입니다.");
equal($("#add-form button").type, "submit", "추가 버튼의 type입니다.");
equal($$("#add-form button").map(text), ["추가"]);
const label = $("#new-todo").labels[0];
ok(label && text(label) !== "" && visible(label), "입력 칸에 연결된, 화면에 보이는 레이블이 없습니다.");
equal([$("#filters").getAttribute("role"), $("#filters").getAttribute("aria-label")], ["group", "보기"], "#filters의 [role, aria-label]입니다.");
equal($("#summary").getAttribute("role"), "status", "#summary의 role입니다.");
`,
      hint: "`<label for=\"new-todo\">`처럼 `for`에 입력 칸의 `id`를 지정하면 `<label>`과 입력 칸이 연결됩니다. 자동 테스트의 결과에 나오는 '레이블'은 이 `<label>`을 뜻합니다. 요소를 바꿀 때는 여는 태그와 닫는 태그를 함께 바꿉니다.",
    },
    {
      id: "t-style",
      taskId: "markup",
      title: "요소의 배치와 너비 320px 화면",
      code: js`
const sample = document.createElement("div");
sample.innerHTML = '<ul id="todos"><li class="done"><label><input type="checkbox"> <span></span></label><button type="button">삭제</button></li></ul>';
sample.querySelector("span").textContent = "longwordwithoutspaces".repeat(8);
$("#todos").replaceWith(sample.firstChild);
for (const width of [600, 320]) {
  await resize(width);
  ok(document.documentElement.scrollWidth <= width, "너비 " + width + "px에서 화면이 옆으로 넘칩니다. 내용의 너비: " + document.documentElement.scrollWidth + "px");
  const input = box("#new-todo");
  const add = box("#add-form button");
  ok(add.top < input.bottom && add.bottom > input.top && add.left >= input.right, "너비 " + width + "px에서 입력 칸과 추가 버튼이 한 줄이 아닙니다.");
  ok(input.width > add.width * 1.5, "너비 " + width + "px에서 입력 칸이 남는 너비를 차지하지 않습니다.");
  ok(box("#todos").right - box("#todos li button").right < 24, "너비 " + width + "px에서 삭제 버튼이 오른쪽 끝에 있지 않습니다.");
}
ok($$("button").every((b) => box(b).height >= 44), "높이가 44px보다 작은 버튼이 있습니다.");
ok(css("#todos li.done span", "text-decoration-line").includes("line-through"), "끝낸 일에 취소선이 없습니다.");
`,
      hint: "먼저 `.row`와 `#todos li`에 `display: flex`를 지정합니다. 긴 텍스트의 줄을 바꾸려면 `overflow-wrap: anywhere`를 지정합니다. flex 항목은 기본적으로 내용보다 좁아지지 않으므로, 좁아져야 하는 항목에는 `min-width: 0`도 지정합니다. 입력 칸의 `<label>`을 폼 안에 두었다면 `flex-basis: 100%`로 한 줄을 모두 차지하게 합니다. 그러면 입력 칸과 추가 버튼이 다음 줄에 함께 놓입니다.",
    },
    {
      id: "t-reducer",
      taskId: "state",
      title: "reducer: 추가, done 변경, 삭제, 보기 변경, 전체 바꾸기",
      code: js`
const freeze = (s) => Object.freeze({ ...s, todos: Object.freeze(s.todos.map(Object.freeze)) });
const s = freeze({ todos: [{ id: 1, text: "장보기", done: false }, { id: 2, text: "운동하기", done: true }], filter: "all" });
equal(reducer(s, { type: "added", id: 3, text: "  책 읽기 " }).todos.at(-1), { id: 3, text: "책 읽기", done: false });
ok(reducer(s, { type: "added", id: 3, text: "   " }) === s, "공백만 있는 텍스트를 추가하면 전달받은 상태를 그대로 반환해야 합니다.");
equal(reducer(s, { type: "toggled", id: 2 }).todos.map((t) => t.done), [false, false], "2번을 바꾼 뒤의 done입니다.");
equal(reducer(s, { type: "removed", id: 1 }).todos.map((t) => t.id), [2]);
equal(reducer(s, { type: "filterChanged", filter: "done" }), { todos: s.todos, filter: "done" });
equal(reducer({ ...s, filter: "active" }, { type: "loaded", todos: [] }), { todos: [], filter: "active" }, "loaded는 보기를 바꾸지 않습니다.");
throws(() => reducer(s, { type: "add" }), "모르는 동작: add");
`,
      hint: "이 테스트는 수정할 수 없게 만든 상태를 전달합니다. `push`나 `todo.done = …`으로 전달받은 값을 직접 수정하면 오류가 나거나 값이 바뀌지 않습니다. `{ ...state, todos: 새 배열 }`로 새 상태를 만듭니다. 새 배열을 만들 때 추가는 `[...state.todos, 새 할 일]`, `done` 변경은 `map`, 삭제는 `filter`를 사용할 수 있습니다.",
    },
    {
      id: "t-derive",
      taskId: "state",
      title: "visibleTodos와 summaryText",
      code: js`
const todos = [{ id: 1, text: "가", done: false }, { id: 2, text: "나", done: true }, { id: 3, text: "다", done: false }];
const ids = (filter) => visibleTodos({ todos, filter }).map((t) => t.id);
equal([ids("all"), ids("active"), ids("done")], [[1, 2, 3], [1, 3], [2]], "[모두, 남은 것, 끝낸 것]의 id입니다.");
equal(summaryText({ todos, filter: "done" }), "전체 3개 가운데 2개 남았습니다.", "보기가 done이어도 전체를 셉니다.");
equal(summaryText({ todos: todos.filter((t) => t.done), filter: "all" }), "모두 끝냈습니다.");
equal(summaryText({ todos: [], filter: "all" }), "");
`,
      hint: "`summaryText`에서는 `visibleTodos(state)`가 아니라 `state.todos`의 할 일을 셉니다. 할 일이 하나도 없는 경우를 먼저 확인합니다. 이때도 남은 수가 0이므로, 먼저 확인하지 않으면 `모두 끝냈습니다.`를 반환하게 됩니다.",
    },
    {
      id: "t-add",
      taskId: "view",
      title: "할 일을 이어서 추가하기",
      code: js`
equal($$("#todos li").length, 0, "처음에는 예시가 지워지고 빈 목록이어야 합니다.");
ok(visible("#empty"), "할 일이 없을 때 안내가 보이지 않습니다.");
await type("#new-todo", "장보기");
await press("#new-todo", "Enter");
ok(!left(), "폼을 제출할 때 페이지가 새로 열립니다.");
equal([$("#new-todo").value, document.activeElement === $("#new-todo")], ["", true], "추가한 뒤 [입력 칸의 값, 초점이 입력 칸에 있는가]입니다.");
await type("#new-todo", "   ");
await submit("#add-form");
await type("#new-todo", "운동하기");
await click("#add-form button");
equal($$("#todos li span").map(text), ["장보기", "운동하기"]);
equal(text("#summary"), "전체 2개 가운데 2개 남았습니다.");
ok(!visible("#empty"), "할 일이 있는데 할 일이 없다는 안내(#empty)가 보입니다.");
`,
      hint: "폼의 `submit` 이벤트에 리스너를 등록하고, 리스너에서 `event.preventDefault()`를 가장 먼저 호출합니다. 호출하지 않으면 페이지가 새로 열려 상태가 사라집니다. `submit` 이벤트는 추가 버튼을 누를 때와 입력 칸에서 Enter 키를 누를 때 모두 발생합니다.",
    },
    {
      id: "t-change",
      taskId: "view",
      title: "끝낸 일로 바꾸기와 삭제하기",
      code: js`
for (const value of ["장보기", "운동하기", "책 읽기"]) { await type("#new-todo", value); await submit("#add-form"); }
const shown = () => $$("#todos li").map((li) => [text(li.querySelector("span")), li.querySelector("input").checked, li.classList.contains("done")]);
await click("#todos li:nth-child(2) input");
equal(shown(), [["장보기", false, false], ["운동하기", true, true], ["책 읽기", false, false]], "운동하기를 끝낸 일로 바꾼 뒤 [텍스트, 체크박스가 선택되었는가, done 클래스가 있는가]입니다.");
equal(text("#summary"), "전체 3개 가운데 2개 남았습니다.");
await click('#todos button[aria-label="장보기 삭제"]');
equal(shown().map((x) => x[0]), ["운동하기", "책 읽기"], "장보기를 지운 뒤입니다.");
ok(document.activeElement === $("#new-todo"), "지운 뒤 초점이 입력 칸에 없습니다.");
await click("#todos li:nth-child(1) input");
equal(shown()[0], ["운동하기", false, false], "한 번 더 누르면 되돌아와야 합니다.");
`,
      hint: "`<li>`마다 리스너를 등록하거나, 이벤트 위임으로 `#todos`에 리스너를 한 번만 등록합니다. 이벤트 위임을 사용하면 `TodoItem`에서 `li.dataset.id`에 `id`를 저장하고, 리스너에서 이 값으로 할 일을 찾습니다. `dataset`에서 읽은 값은 항상 문자열이므로 숫자 `id`와 `===`로 비교하면 같지 않습니다. `String(todo.id) === li.dataset.id`인 할 일을 `state.todos`에서 찾아 그 할 일의 `id`를 액션에 넣습니다.",
    },
    {
      id: "t-filter",
      taskId: "view",
      title: "보기 바꾸기",
      code: js`
for (const value of ["가", "나", "다"]) { await type("#new-todo", value); await submit("#add-form"); }
await click("#todos li:nth-child(1) input");
const pressed = () => $$("#filters button").map((b) => b.getAttribute("aria-pressed"));
const names = () => $$("#todos li span").map(text);
equal(pressed(), ["true", "false", "false"], "처음의 aria-pressed입니다.");
await click('[data-filter="active"]');
equal([names(), pressed()], [["나", "다"], ["false", "true", "false"]], "남은 것을 볼 때 [텍스트, aria-pressed]입니다.");
await click("#todos li:nth-child(1) input");
equal(names(), ["다"], "남은 것을 보면서 하나를 끝내면 목록에서 빠져야 합니다.");
await click('[data-filter="done"]');
equal(names(), ["가", "나"]);
equal(text("#summary"), "전체 3개 가운데 1개 남았습니다.");
await click("#todos li:nth-child(1) button");
await click("#todos li:nth-child(1) button");
ok(visible("#empty"), "끝낸 것을 모두 삭제했을 때 할 일이 없다는 안내(#empty)가 보이지 않습니다.");
`,
      hint: "`render`에서 `#filters`의 버튼마다 `button.dataset.filter === state.filter`인지 비교합니다. 비교한 결과를 `String()`으로 문자열로 변환하고, `button.setAttribute(\"aria-pressed\", 변환한 값)`으로 지정합니다.",
    },
    {
      id: "t-safe",
      taskId: "view",
      title: "입력한 텍스트를 그대로 표시하기",
      code: js`
const evil = '<img src=x onerror="window.hacked=1">"\'<b>굵게</b>&amp;';
await type("#new-todo", evil);
await submit("#add-form");
await wait(120);
equal(window.hacked, undefined, "할 일에 입력한 코드가 실행되었습니다.");
equal($("#todos li span").textContent, evil, "화면에 표시된 텍스트입니다.");
equal($("#todos li button").getAttribute("aria-label"), evil + " 삭제", "삭제 버튼의 이름입니다.");
equal($$("#todos img, #todos b").length, 0);
`,
      hint: "할 일의 텍스트를 `innerHTML`에 대입하면 브라우저가 텍스트 안의 태그를 요소로 만듭니다. 요소는 `document.createElement`로 만들고, 할 일의 텍스트는 `textContent`로, `aria-label`은 `setAttribute`로 지정합니다.",
    },
    {
      id: "t-state-view",
      taskId: "view",
      title: "화면이 항상 상태와 일치하기",
      code: js`
dispatch({ type: "loaded", todos: [{ id: 7, text: "불러온 일", done: true }, { id: 9, text: "남은 일", done: false }] });
equal($$("#todos li").map((li) => [text(li.querySelector("span")), li.querySelector("input").checked]), [["불러온 일", true], ["남은 일", false]], "dispatch로 상태를 바꾼 뒤의 화면입니다.");
await click("#todos li:nth-child(1) input");
equal(state.todos, [{ id: 7, text: "불러온 일", done: false }, { id: 9, text: "남은 일", done: false }], "체크박스를 누른 뒤의 상태입니다.");
dispatch({ type: "loaded", todos: [] });
equal([$$("#todos li").length, text("#summary"), visible("#empty")], [0, "", true], "할 일이 없을 때 [li의 수, 요약, #empty가 보이는가]입니다.");
`,
      hint: "이벤트 리스너에서 목록이나 요약을 직접 바꾸지 말고 `dispatch`를 호출합니다. `dispatch`가 상태를 변경한 뒤 `render`를 호출하므로, 목록과 요약은 `render`에서만 바꿉니다.",
    },
    {
      id: "t-save",
      taskId: "storage",
      title: "새로고침해도 할 일이 남기",
      code: js`
for (const value of ["장보기", "운동하기"]) { await type("#new-todo", value); await submit("#add-form"); }
await click("#todos li:nth-child(2) input");
const saved = JSON.parse(storage.getItem("web-todo-app"));
equal([saved?.version, saved?.todos?.map((t) => [t.text, t.done])], [1, [["장보기", false], ["운동하기", true]]], "저장한 [version, 할 일]입니다.");
await reload();
equal($$("#todos li").map((li) => [text(li.querySelector("span")), li.querySelector("input").checked]), [["장보기", false], ["운동하기", true]], "새로고침한 뒤의 화면입니다.");
for (const value of ["가", "나", "다"]) { await type("#new-todo", value); await submit("#add-form"); }
await click("#todos li:nth-child(5) input");
equal($$("#todos li input").map((el) => el.checked), [false, true, false, false, true], "새로고침한 뒤 할 일 세 개를 추가하고 마지막 체크박스를 누른 화면입니다. 다른 할 일도 바뀌었으면 id가 겹친 것입니다.");
`,
      hint: "`listeners.push(save)`로 저장 함수를 추가하고, `dispatch({ type: \"loaded\", todos: load() })`로 저장된 할 일을 상태에 반영합니다. `id`가 겹치면 현재 있는 가장 큰 번호보다 1 큰 수로 정합니다. `crypto.randomUUID()`가 반환하는 문자열을 `id`로 사용해도 됩니다. 이 함수는 호출할 때마다 다른 문자열을 만듭니다.",
    },
    {
      id: "t-broken",
      taskId: "storage",
      title: "형식이 잘못된 데이터가 있어도 실행되기",
      code: js`
const good = { id: 1, text: "남길 것", done: false };
for (const value of ["{깨진 글", "null", "[]", '{"version":2,"todos":[]}', '{"version":1,"todos":"글"}']) {
  storage.setItem("web-todo-app", value);
  equal(load(), [], "저장된 문자열이 " + value + "일 때 load()의 결과입니다.");
}
storage.removeItem("web-todo-app");
equal(load(), [], "저장된 것이 없을 때입니다.");
storage.setItem("web-todo-app", JSON.stringify({ version: 1, todos: [good, null, { id: 2, text: 3, done: false }, { text: "id 없음", done: true }, { id: 4, text: "done 없음" }] }));
equal(load().map((t) => t.text), ["남길 것"], "형식이 맞는 할 일만 남겨야 합니다.");
await reload();
equal($$("#todos li span").map(text), ["남길 것"], "새로고침한 뒤의 화면입니다.");
`,
      hint: "`JSON.parse`는 JSON이 아닌 문자열을 전달받으면 오류를 던지므로 `try`와 `catch`로 처리합니다. `null`도 올바른 JSON이므로 변환한 결과가 `null`일 수 있습니다. `saved?.version`처럼 `?.`를 사용하면 `saved`가 `null`이어도 오류 없이 `undefined`가 됩니다. 배열의 원소도 `null`일 수 있으므로 `t?.id`로 확인합니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "javascript",
      title: "검색어와 일치하는 부분을 안전하게 강조하기",
      prompt: md`
검색 결과에서 검색어와 일치하는 부분을 강조하는 함수 \`highlight(element, text, query)\`를 완성합니다. 일치하는 부분은 강조할 텍스트를 나타내는 \`<mark>\` 요소로 표시합니다.

**전달받는 값**
- \`element\`: 결과를 표시할 요소입니다.
- \`text\`: 표시할 전체 문자열입니다.
- \`query\`: 검색어 문자열입니다.

**반환하는 값**은 없습니다. \`element\`의 내용을 바꿉니다.

**규칙**
1. \`text\` 전체를 표시하고, \`query\`와 일치하는 부분은 모두 \`<mark>\`로 감쌉니다.
2. 대문자와 소문자를 구별하지 않고 찾습니다. 화면에는 \`text\`에 있는 **원래 문자**를 표시합니다.
3. \`query\`의 앞뒤 공백은 없앱니다. 남은 문자열이 비어 있으면 강조하지 않고 \`text\`만 표시합니다.
4. \`query\`에 있는 \`.\`, \`*\`, \`(\` 같은 기호도 문자 그대로 찾습니다.
5. \`text\`와 \`query\`에 있는 태그는 요소로 만들지 않고 문자로 표시합니다. \`<mark>\` 외의 요소가 생기면 안 됩니다.

**입력과 결과의 예**

| \`text\` | \`query\` | \`<mark>\`로 감싸는 부분 |
| --- | --- | --- |
| \`JavaScript와 java\` | \`JAVA\` | \`Java\`, \`java\` |
| \`사과와 풋사과\` | \`사과\` | \`사과\` 두 곳 |
| \`a.b a+b\` | \`.\` | \`.\` 한 곳 |
| \`a<b>c\` | \`<b>\` | 문자로 표시한 \`<b>\` |
| \`사과\` | 공백만 있는 문자열 | 없음 |

시작 코드는 처음 일치하는 부분 하나만 바꾸고, \`innerHTML\`을 사용하여 \`text\`의 태그를 요소로 만듭니다. 이 줄을 지우고 규칙에 맞는 코드를 작성합니다.
`,
      starter: js`
function highlight(element, text, query) {
  // TODO: 아래 줄을 지우고, 일치하지 않는 부분은 문자열로, 일치하는 부분은
  // <mark> 요소로 차례로 추가합니다.
  element.innerHTML = text.replace(query, "<mark>" + query + "</mark>");
}

const input = document.querySelector("#q");
const show = () => highlight(document.querySelector("#result"), "JavaScript와 Java는 다른 언어이다. <b>java</b>", input.value);
input.addEventListener("input", show);
show();
`,
      page: {
        html: `<label>찾을 글 <input id="q" value="java"></label>
<p id="result"></p>
`,
        css: `mark { background: gold; }
`,
      },
      tests: js`
const p = document.createElement("p");
document.body.append(p);
const go = (textValue, query) => { highlight(p, textValue, query); return [p.textContent, [...p.querySelectorAll("mark")].map((m) => m.textContent)]; };

test("맞는 부분을 모두 감싼다", () => {
  equal(go("사과와 풋사과", "사과"), ["사과와 풋사과", ["사과", "사과"]], "[글 전체, 강조한 글자]입니다.");
  equal(go("사과", "배"), ["사과", []]);
});

test("대소문자를 구별하지 않고 원래 글자를 보여 준다", () => {
  equal(go("JavaScript와 java", "JAVA"), ["JavaScript와 java", ["Java", "java"]]);
});

test("빈 검색어", () => {
  equal([go("사과", ""), go("사과", "   ")], [["사과", []], ["사과", []]]);
  equal(go("사과", " 사 "), ["사과", ["사"]], "앞뒤에 공백이 있는 검색어입니다.");
});

test("특별한 글자도 글자 그대로 찾는다", () => {
  equal(go("a.b a+b (c) $&", "."), ["a.b a+b (c) $&", ["."]]);
  equal(go("a.b a+b (c) $&", "(c"), ["a.b a+b (c) $&", ["(c"]]);
  equal(go("a.b a+b (c) $&", "$&"), ["a.b a+b (c) $&", ["$&"]]);
});

test("태그를 만들지 않는다", async () => {
  equal(go('<img src=x onerror="window.bad=1">', "img"), ['<img src=x onerror="window.bad=1">', ["img"]]);
  equal(go("a<b>c", "<b>"), ["a<b>c", ["<b>"]]);
  await wait(100);
  equal([window.bad, p.querySelectorAll(":not(mark)").length], [undefined, 0], "[실행된 흔적, mark가 아닌 요소의 수]입니다.");
});

test("입력할 때마다 화면이 바뀐다", async () => {
  await type("#q", "다른");
  equal($$("#result mark").map(text), ["다른"]);
});
`,
      hints: [
        "`innerHTML`에 문자열을 대입하면 `text`의 태그가 요소가 되므로 사용하지 않습니다. 대신 `text`를 앞에서부터 읽으며 일치하지 않는 부분과 일치하는 부분으로 나눕니다. 일치하지 않는 부분은 문자열 그대로, 일치하는 부분은 `textContent`를 지정한 `mark` 요소로 만들어 차례로 추가합니다.",
        "일치하는 위치는 `text`와 검색어를 모두 소문자로 바꾸고 `indexOf(검색어, 찾기 시작할 위치)`로 찾습니다. 일치하는 곳이 없으면 `indexOf`는 -1을 반환합니다. 표시할 부분은 소문자로 바꾼 문자열이 아니라 원래 `text`에서 `slice`로 추출합니다. 검색어가 빈 문자열이면 `indexOf`가 항상 위치를 찾아 반복이 끝나지 않습니다. 그래서 이 경우에는 먼저 `text`만 표시하고 함수를 끝냅니다.",
        "`q`는 앞뒤 공백을 없애고 소문자로 바꾼 검색어, `lower`는 소문자로 바꾼 `text`입니다. `from`은 아직 처리하지 않은 부분의 시작 위치이며 0부터 시작합니다. `while ((at = lower.indexOf(q, from)) >= 0)`은 일치하는 위치를 `at`에 저장하고, 그 값이 0 이상인 동안 반복합니다. 반복할 때마다 배열 `parts`에 `text.slice(from, at)`과 `mark` 요소를 추가합니다. `mark`의 `textContent`는 `text.slice(at, at + q.length)`입니다. 그다음 `from = at + q.length;`로 시작 위치를 바꿉니다. 반복이 끝나면 `element.replaceChildren(...parts, text.slice(from));`을 호출합니다. `replaceChildren`은 요소의 내용을 전달받은 값으로 바꾸며, 문자열에 있는 태그는 요소로 만들지 않습니다.",
      ],
      solution: js`
function highlight(element, text, query) {
  const q = query.trim().toLowerCase();
  if (q === "") {
    element.textContent = text;
    return;
  }
  const lower = text.toLowerCase();
  const parts = [];
  let from = 0;
  let at;
  while ((at = lower.indexOf(q, from)) >= 0) {
    const mark = document.createElement("mark");
    mark.textContent = text.slice(at, at + q.length);
    parts.push(text.slice(from, at), mark);
    from = at + q.length;
  }
  element.replaceChildren(...parts, text.slice(from));
}

const input = document.querySelector("#q");
const show = () => highlight(document.querySelector("#result"), "JavaScript와 Java는 다른 언어이다. <b>java</b>", input.value);
input.addEventListener("input", show);
show();
`,
    },
    {
      key: "ch2",
      lang: "javascript",
      title: "먼저 변경하고 실패하면 되돌리기(낙관적 업데이트)",
      prompt: md`
할 일을 서버에 저장하는 앱에서 응답을 기다린 뒤 화면을 바꾸면 사용자는 결과를 늦게 확인합니다. 그래서 목록을 먼저 변경하고, 요청이 실패하면 그 변경을 되돌립니다. 이 방식으로 할 일 목록을 관리하는 객체를 만드는 함수 \`createTodoStore(todos, api, onError)\`를 완성합니다.

**전달받는 값**
- \`todos\`: 처음 할 일의 배열 \`[{ id, text, done }]\`입니다. 이 배열과 그 안의 객체는 수정하지 않습니다.
- \`api\`: 서버에 요청하는 함수 \`save\`와 \`remove\`가 있는 객체입니다. 두 함수는 Promise를 반환하며, 요청이 실패하면 그 Promise가 거부됩니다.
- \`onError\`: 요청이 실패했을 때 오류를 전달하여 호출할 함수입니다.

**반환하는 값**은 다음 함수 세 개가 있는 객체입니다.

| 함수 | 하는 일 |
| --- | --- |
| \`list()\` | 현재 할 일의 배열을 반환합니다. |
| \`toggle(id)\` | \`done\`을 **바로** 반대 값으로 바꾸고 \`api.save(id, { done })\`을 호출합니다. 이때 \`done\`은 바꾼 뒤의 값입니다. |
| \`remove(id)\` | 할 일을 목록에서 **바로** 제외하고 \`api.remove(id)\`를 호출합니다. |

\`toggle\`과 \`remove\`는 Promise를 반환합니다. 이 Promise는 서버의 응답을 처리한 뒤 이행되며, 요청이 실패해도 거부되지 않습니다.

**규칙**
1. \`id\`가 같은 할 일이 없으면 목록을 바꾸지 않고 \`api\`의 함수도 호출하지 않습니다.
2. 요청이 실패하면 **그 변경만** 되돌리고 \`onError(오류)\`를 호출합니다. 기다리는 동안 이루어진 다른 변경은 유지합니다.
3. \`toggle\`의 요청이 실패하면 \`done\`을 원래 값으로 되돌립니다. 기다리는 동안 그 할 일이 삭제되었으면 다시 추가하지 않습니다.
4. \`remove\`의 요청이 실패하면 삭제한 할 일을 **원래 위치**에 다시 추가합니다. 기다리는 동안 앞에 있던 할 일이 삭제되었으면 그 수만큼 앞 위치에 추가해도 됩니다.

**동작의 예**

처음에 1번, 2번, 3번 할 일이 모두 남은 일입니다. \`toggle(1)\`, \`toggle(3)\`, \`remove(2)\`를 응답을 기다리지 않고 차례로 호출합니다.

| 시점 | 목록 |
| --- | --- |
| 처음 | 1번(남은 일), 2번(남은 일), 3번(남은 일) |
| 세 함수를 호출한 직후 | 1번(끝낸 일), 3번(끝낸 일) |
| \`toggle(1)\`과 \`remove(2)\`의 요청만 실패한 뒤 | 1번(남은 일), 2번(남은 일), 3번(끝낸 일) |
`,
      starter: js`
function createTodoStore(todos, api, onError) {
  let items = todos;
  return {
    list: () => items,
    async toggle(id) {
      // TODO: 목록의 done을 먼저 바꾸고 api.save를 호출합니다.
      // 실패하면 이 변경만 되돌립니다.
    },
    async remove(id) {
      // TODO: 목록에서 먼저 제외하고 api.remove를 호출합니다.
      // 실패하면 원래 위치에 다시 추가합니다.
    },
  };
}

const api = { save: async () => {}, remove: async () => { throw new Error("서버가 거절했습니다."); } };
const store = createTodoStore([{ id: 1, text: "장보기", done: false }], api, (error) => console.log("되돌림:", error.message));
await store.toggle(1);
await store.remove(1);
console.log(store.list());
`,
      tests: js`
const start = () => Object.freeze([1, 2, 3].map((id) => Object.freeze({ id, text: "일" + id, done: false })));
const setup = () => {
  const calls = [];
  const errors = [];
  const make = (name) => (...args) => new Promise((resolve, reject) => { calls.push({ name, args, ok: () => resolve(), fail: () => reject(new Error(name + " 실패")) }); });
  const store = createTodoStore(start(), { save: make("save"), remove: make("remove") }, (error) => errors.push(error.message));
  return { store, calls, errors, view: () => store.list().map((t) => t.id + (t.done ? "끝" : "")).join(" ") };
};

test("toggle: 기다리지 않고 바꾼다", async () => {
  const { store, calls, view } = setup();
  const done = store.toggle(2);
  equal(view(), "1 2끝 3", "서버가 답하기 전의 목록입니다.");
  equal([calls.length, calls[0]?.args], [1, [2, { done: true }]], "[부른 횟수, api.save가 받은 값]입니다.");
  calls[0].ok();
  await done;
  equal(view(), "1 2끝 3");
});

test("remove: 기다리지 않고 뺀다", async () => {
  const { store, calls, view } = setup();
  const done = store.remove(1);
  equal([view(), calls[0]?.name, calls[0]?.args], ["2 3", "remove", [1]]);
  calls[0].ok();
  await done;
  equal(view(), "2 3");
});

test("실패하면 되돌리고 알린다", async () => {
  const { store, calls, errors, view } = setup();
  const a = store.toggle(2);
  calls[0].fail();
  await a;
  equal([view(), errors], ["1 2 3", ["save 실패"]], "끝내기에 실패한 뒤입니다.");
  const b = store.remove(2);
  calls[1].fail();
  await b;
  equal([view(), errors], ["1 2 3", ["save 실패", "remove 실패"]], "지우기에 실패한 뒤입니다. 원래 자리에 있어야 합니다.");
});

test("그동안 한 다른 변경은 남긴다", async () => {
  const { store, calls, view } = setup();
  const a = store.toggle(1);
  const b = store.toggle(3);
  const c = store.remove(2);
  equal(view(), "1끝 3끝");
  calls[0].fail();
  calls[1].ok();
  calls[2].fail();
  await Promise.all([a, b, c]);
  equal(view(), "1 2 3끝", "1번 끝내기와 2번 지우기만 실패한 뒤입니다.");
});

test("그동안 지운 것을 다시 만들지 않는다", async () => {
  const { store, calls, view } = setup();
  const a = store.toggle(2);
  const b = store.remove(2);
  calls[1].ok();
  await b;
  calls[0].fail();
  await a;
  equal(view(), "1 3");
});

test("없는 id이면 부르지 않는다", async () => {
  const { store, calls, errors, view } = setup();
  await store.toggle(99);
  await store.remove(99);
  equal([calls.length, errors.length, view()], [0, 0, "1 2 3"]);
});
`,
      hints: [
        "두 함수 모두 `items`에서 `id`가 같은 할 일을 찾고, 없으면 끝냅니다. 있으면 목록을 변경한 뒤 `api`의 함수를 호출합니다. 실패했을 때 변경하기 전의 목록 전체를 다시 대입하면 기다리는 동안 이루어진 다른 변경까지 사라집니다. 현재 목록에서 실패한 할 일 하나만 되돌립니다.",
        "되돌릴 때 필요한 값을 목록을 변경하기 전에 저장합니다. `toggle`은 원래의 `done`을, `remove`는 삭제할 객체와 그 인덱스를 저장합니다. `await`로 `api`의 함수를 기다리는 코드는 `try` 안에 작성합니다. Promise가 거부되면 `catch`의 코드가 실행되므로, 그 안에서 변경을 되돌리고 `onError`를 호출합니다.",
        "`toggle`을 되돌리는 코드는 `items = items.map((t) => (t.id === id ? { ...t, done: before } : t));`입니다. `before`는 원래의 `done`입니다. 삭제된 할 일은 현재 배열에 없으므로 `map`을 실행해도 다시 추가되지 않습니다. `remove`를 되돌리는 코드는 `items = items.toSpliced(index, 0, removed);`입니다. `toSpliced`는 원래 배열을 수정하지 않고, `index` 위치에 `removed`를 추가한 새 배열을 반환합니다. 둘째 인자 0은 제거할 원소의 수입니다.",
      ],
      solution: js`
function createTodoStore(todos, api, onError) {
  let items = todos;
  return {
    list: () => items,
    async toggle(id) {
      const target = items.find((t) => t.id === id);
      if (!target) return;
      const setDone = (done) => { items = items.map((t) => (t.id === id ? { ...t, done } : t)); };
      setDone(!target.done);
      try {
        await api.save(id, { done: !target.done });
      } catch (error) {
        setDone(target.done);
        onError(error);
      }
    },
    async remove(id) {
      const index = items.findIndex((t) => t.id === id);
      if (index < 0) return;
      const removed = items[index];
      items = items.toSpliced(index, 1);
      try {
        await api.remove(id);
      } catch (error) {
        items = items.toSpliced(index, 0, removed);
        onError(error);
      }
    },
  };
}

const api = { save: async () => {}, remove: async () => { throw new Error("서버가 거절했습니다."); } };
const store = createTodoStore([{ id: 1, text: "장보기", done: false }], api, (error) => console.log("되돌림:", error.message));
await store.toggle(1);
await store.remove(1);
console.log(store.list());
`,
    },
  ],
  gradingNotes: md`
- 자동 테스트가 확인하지 않는 것: 초점이 있는 요소의 테두리가 보이는지, 텍스트와 배경의 대비, 코드의 이름과 함수를 나눈 방법.
- 키보드만으로 추가(Tab, Enter), 끝낸 일로 표시(Space), 삭제(Enter)를 해 봅니다. 체크박스를 누른 뒤 초점이 사라지는 것은 감점하지 않되, 설계 설명의 3번에서 이유를 알고 있는지 봅니다.
- 설계 설명 1번의 예: 남은 수, 보기에 맞는 목록, \`#empty\`의 표시 여부. 상태에 함께 저장하면 두 값이 서로 달라질 수 있다는 이유가 있어야 합니다.
- 설계 설명 2번은 \`textContent\`와 \`setAttribute\`를 사용한 줄을 밝혀야 합니다. "태그를 지웠다"는 답은 틀린 이해입니다.
- 설계 설명 3번은 요소를 새로 만들어 바꾸는 것이 원인이라는 설명과, 화면을 표시한 뒤 초점을 되돌리거나 key로 같은 요소를 다시 사용하는 방법 가운데 하나가 있으면 됩니다.
`,
});
