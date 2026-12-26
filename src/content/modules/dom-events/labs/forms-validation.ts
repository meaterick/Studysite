import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "고치는 방법을 알려 주는 가입 폼",
    prompt: md`
가입 폼의 입력값을 검사하고, 잘못된 입력 칸마다 고치는 방법을 표시하는 코드를 완성합니다. 입력 칸은 이메일, 비밀번호, 비밀번호 확인 세 개입니다. 폼에 \`novalidate\`가 있으므로 브라우저는 검사하지 않습니다.

| 입력 칸 | \`id\`와 \`name\` | 안내를 표시할 요소의 \`id\` |
| --- | --- | --- |
| 이메일 | \`email\` | \`email-error\` |
| 비밀번호 | \`password\` | \`password-error\` |
| 비밀번호 확인 | \`again\` | \`again-error\` |

시작 코드의 \`FIELDS\`는 입력 칸의 이름 세 개를 화면의 순서대로 저장한 배열입니다.

**1. 검사하는 함수 \`validate(values)\`**

- 전달받는 값: \`values\`는 입력값을 저장한 객체입니다. 속성은 \`email\`, \`password\`, \`again\`이고 값은 모두 문자열입니다.
- 반환하는 값: 잘못된 입력 칸의 이름과 안내 문장을 저장한 객체입니다. 규칙에 맞는 입력 칸은 추가하지 않습니다. 모두 맞으면 빈 객체 \`{}\`를 반환합니다.

| 이름 | 잘못된 경우 | 안내 문장 |
| --- | --- | --- |
| \`email\` | \`@\`가 없다 | \`이메일에 @를 넣어 주세요.\` |
| \`password\` | 8자보다 짧다 | \`비밀번호는 8자 이상이어야 합니다.\` |
| \`again\` | \`password\`와 다르다 | \`비밀번호가 서로 다릅니다.\` |

예를 들어 다음과 같이 호출하면 비밀번호 확인만 다르므로 속성이 하나인 객체를 반환합니다.

\`\`\`js
validate({ email: "a@b.kr", password: "12345678", again: "1234567" });
// { again: "비밀번호가 서로 다릅니다." }
\`\`\`

**2. 폼을 제출할 때 할 일**

1. 페이지를 새로 불러오는 기본 동작을 취소합니다. 입력한 값은 지우지 않습니다.
2. 폼의 값을 모아 \`validate\`로 검사합니다.
3. 잘못된 입력 칸은 안내 요소에 안내 문장을 표시하고, 입력 칸에 \`aria-invalid="true"\`를 지정합니다.
4. 규칙에 맞는 입력 칸은 안내 요소의 텍스트를 비우고, 입력 칸의 \`aria-invalid\` 속성을 없앱니다.
5. 잘못된 입력 칸이 있으면 **그 가운데 첫 번째 칸으로 초점을 옮기고** \`#done\`의 텍스트를 비웁니다. 없으면 \`#done\`에 \`가입했습니다\`를 표시합니다.
`,
    starter: js`
const form = document.querySelector("#join");
const FIELDS = ["email", "password", "again"];

function validate(values) {
  const errors = {};
  // TODO: 잘못된 입력 칸의 안내 문장을 errors에 추가합니다.
  return errors;
}

form.addEventListener("submit", (event) => {
  // TODO: 기본 동작을 취소하고, 폼의 값을 검사해 안내를 표시합니다.
});
`,
    page: {
      html: `<form id="join" novalidate>
  <label for="email">이메일</label>
  <input id="email" name="email" type="email" aria-describedby="email-error">
  <p class="error" id="email-error"></p>

  <label for="password">비밀번호</label>
  <input id="password" name="password" type="password" aria-describedby="password-error">
  <p class="error" id="password-error"></p>

  <label for="again">비밀번호 확인</label>
  <input id="again" name="again" type="password" aria-describedby="again-error">
  <p class="error" id="again-error"></p>

  <button>가입</button>
</form>
<p id="done" role="status"></p>
`,
      css: `label { display: block; font-weight: 600; }
input { box-sizing: border-box; width: 260px; padding: 8px; border: 1px solid gray; border-radius: 6px; }
input[aria-invalid="true"] { border-color: firebrick; }
.error { min-height: 20px; margin: 2px 0 8px; color: firebrick; font-size: 14px; }
`,
    },
    tests: js`
const fill = async (email, password, again) => {
  await type("#email", email);
  await type("#password", password);
  await type("#again", again);
};
const messages = () => ["#email-error", "#password-error", "#again-error"].map(text);

test("validate: 잘못된 입력 칸의 안내만 반환한다", () => {
  equal(validate({ email: "minji", password: "1234", again: "12345" }), {
    email: "이메일에 @를 넣어 주세요.",
    password: "비밀번호는 8자 이상이어야 합니다.",
    again: "비밀번호가 서로 다릅니다.",
  });
  equal(validate({ email: "a@b.kr", password: "12345678", again: "1234567" }), { again: "비밀번호가 서로 다릅니다." });
});

test("validate: 모든 값이 규칙에 맞으면 빈 객체를 반환한다", () => {
  equal(validate({ email: "a@b.kr", password: "12345678", again: "12345678" }), {}, "비밀번호가 정확히 8자인 경우입니다.");
});

test("제출: 잘못된 입력 칸마다 안내와 aria-invalid를 표시한다", async () => {
  await fill("minji", "1234", "1234");
  await submit("#join");
  equal(messages(), ["이메일에 @를 넣어 주세요.", "비밀번호는 8자 이상이어야 합니다.", ""], "안내 요소 세 개의 텍스트를 위에서부터 나열한 값입니다.");
  equal($("#email").getAttribute("aria-invalid"), "true", "#email의 aria-invalid 값입니다.");
  equal($("#again").getAttribute("aria-invalid"), null, "규칙에 맞는 입력 칸 #again의 aria-invalid 값입니다.");
  equal(text("#done"), "", "잘못된 입력 칸이 있으면 #done은 비어 있어야 합니다.");
});

test("제출: 첫 번째 잘못된 입력 칸으로 초점을 옮긴다", async () => {
  await fill("a@b.kr", "1234", "9999");
  await submit("#join");
  equal(document.activeElement.id, "password", "초점이 있는 요소의 id입니다.");
});

test("제출: 값을 고쳐 다시 제출하면 이전 안내를 지운다", async () => {
  await fill("minji", "12345678", "12345678");
  await submit("#join");
  await type("#email", "minji@b.kr");
  await submit("#join");
  equal(messages(), ["", "", ""]);
  equal($("#email").getAttribute("aria-invalid"), null, "값을 고쳐 다시 제출한 뒤 #email의 aria-invalid 값입니다.");
  equal(text("#done"), "가입했습니다");
});

test("제출: 페이지를 새로 불러오지 않고 입력한 값을 유지한다", async () => {
  await fill("minji", "1234", "1234");
  await submit("#join");
  equal(left(), false, "폼이 브라우저의 기본 방식으로 제출되었습니다.");
  equal($("#email").value, "minji", "제출한 뒤 #email의 값입니다.");
});
`,
    hints: [
      "`validate`부터 완성합니다. 규칙이 세 개이므로 `if` 문도 세 개를 작성하고, 조건이 참일 때 `errors.email = \"안내 문장\"`처럼 속성을 추가합니다. 입력값은 `values.email`처럼 읽고, 비밀번호의 길이는 `values.password.length`로 확인합니다. 화면을 바꾸지 않는 함수이므로 값만 전달해 바로 확인할 수 있습니다. 예를 들어 `console.log(validate({ email: \"minji\", password: \"1234\", again: \"12345\" }))`를 실행합니다. 그다음 `submit`에 등록한 함수를 작성합니다.",
      "안내를 표시하는 작업은 입력 칸마다 같으므로 `for (const field of FIELDS)`로 반복합니다.\n\n틀리기 쉬운 점이 두 가지 있습니다.\n- 규칙에 맞는 입력 칸의 안내 요소에도 빈 문자열을 대입해야 합니다. 그러지 않으면 이전에 표시한 안내가 남습니다.\n- 초점은 반복이 끝난 뒤 첫 번째 잘못된 입력 칸으로 한 번만 옮깁니다. 반복하면서 옮기면 마지막 잘못된 칸에 초점이 놓입니다.",
      "제출을 처리하는 함수에서는 다음 코드를 차례로 사용합니다.\n\n1. `event.preventDefault();`로 기본 동작을 취소합니다.\n2. `const errors = validate(Object.fromEntries(new FormData(form)));`로 검사합니다.\n3. 반복문 안에서 `` document.querySelector(`#${field}-error`) ``로 안내 요소를 찾아 `textContent`에 `errors[field] ?? \"\"`를 대입합니다. `${field}` 자리에는 변수 `field`의 값이 들어갑니다. `??`는 왼쪽 값이 `undefined`나 `null`일 때만 오른쪽 값을 사용하는 연산자입니다.\n4. 입력 칸은 `form.elements[field]`로 찾습니다. 폼에서 `name`이 같은 입력 칸을 찾는 표기입니다. `errors[field]`가 있으면 `setAttribute(\"aria-invalid\", \"true\")`를 호출합니다. 없으면 `removeAttribute(\"aria-invalid\")`를 호출합니다.\n5. 반복이 끝나면 `const first = FIELDS.find((field) => errors[field]);`로 첫 번째 잘못된 입력 칸의 이름을 찾습니다. `find`는 조건이 참인 첫 번째 원소를 반환하고, 없으면 `undefined`를 반환합니다.\n6. `first`가 있으면 `form.elements[first].focus()`를 호출하고 `#done`의 텍스트를 비웁니다. 없으면 `#done`에 `가입했습니다`를 표시합니다.",
    ],
    solution: js`
const form = document.querySelector("#join");
const FIELDS = ["email", "password", "again"];

function validate(values) {
  const errors = {};
  if (!values.email.includes("@")) errors.email = "이메일에 @를 넣어 주세요.";
  if (values.password.length < 8) errors.password = "비밀번호는 8자 이상이어야 합니다.";
  if (values.again !== values.password) errors.again = "비밀번호가 서로 다릅니다.";
  return errors;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const errors = validate(Object.fromEntries(new FormData(form)));

  for (const field of FIELDS) {
    const input = form.elements[field];
    document.querySelector(\`#\${field}-error\`).textContent = errors[field] ?? "";
    if (errors[field]) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  const first = FIELDS.find((field) => errors[field]);
  if (first) form.elements[first].focus();
  document.querySelector("#done").textContent = first ? "" : "가입했습니다";
});
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "주문 폼의 값을 객체로 모으기",
    prompt: md`
주문 폼에 입력된 값을 읽어 서버에 보낼 객체로 만드는 함수 \`readOrder(form)\`과, 폼을 제출할 때 실행할 코드를 완성합니다.

**1. 값을 읽는 함수 \`readOrder(form)\`**

- 전달받는 값: \`form\`은 주문 폼인 \`<form>\` 요소입니다.
- 반환하는 값: 다음 다섯 가지 속성이 있는 객체입니다.

1. \`name\`: 입력한 이름에서 앞뒤의 공백을 없앤 문자열입니다.
2. \`count\`: 입력한 수량을 변환한 수입니다.
3. \`size\`: 크기 목록에서 선택한 항목의 \`value\`입니다. '작게'는 \`"small"\`, '크게'는 \`"large"\`입니다.
4. \`toppings\`: 선택한 토핑을 모두 저장한 배열입니다. 하나도 선택하지 않으면 빈 배열입니다.
5. \`gift\`: 선물 포장을 선택했으면 \`true\`, 선택하지 않았으면 \`false\`입니다.

예를 들어 처음 화면에서 크기를 '크게'로 바꾸고 올리브와 선물 포장을 더 선택하면, 다음 객체를 반환합니다.

\`\`\`js
{
  name: "민지", count: 2, size: "large",
  toppings: ["치즈", "올리브"], gift: true
}
\`\`\`

**2. 폼을 제출할 때 할 일**

1. 페이지를 새로 불러오는 기본 동작을 취소합니다.
2. \`readOrder(form)\`이 반환한 객체를 JSON 문자열로 바꾸어 \`#json\`에 표시합니다.

JSON(JavaScript Object Notation)은 객체와 배열을 문자열로 나타내는 형식입니다. \`JSON.stringify(객체)\`는 객체를 이 형식의 문자열로 바꾸어 반환합니다.
`,
    starter: js`
const form = document.querySelector("#order");

function readOrder(form) {
  const data = new FormData(form);
  // TODO: 다섯 가지 속성을 알맞은 자료형으로 저장한 객체를 반환합니다.
  return Object.fromEntries(data);
}

form.addEventListener("submit", (event) => {
  // TODO: 기본 동작을 취소하고, 주문 객체를 JSON 문자열로
  // 바꾸어 #json에 표시합니다.
});
`,
    page: {
      html: `<form id="order">
  <p><label>이름 <input name="name" value=" 민지 "></label></p>
  <p><label>수량 <input name="count" type="number" min="1" value="2"></label></p>
  <p><label>크기 <select name="size"><option value="small">작게</option><option value="large">크게</option></select></label></p>
  <p>토핑
    <label><input type="checkbox" name="toppings" value="치즈" checked> 치즈</label>
    <label><input type="checkbox" name="toppings" value="올리브"> 올리브</label>
    <label><input type="checkbox" name="toppings" value="버섯"> 버섯</label>
  </p>
  <p><label><input type="checkbox" name="gift"> 선물 포장</label></p>
  <button>주문</button>
</form>
<pre id="json"></pre>
`,
      css: `pre { white-space: pre-wrap; }
`,
    },
    tests: js`
const order = () => readOrder($("#order"));

test("name과 count: 앞뒤의 공백을 없애고 수로 변환한다", async () => {
  await type("[name=name]", "  서연 ");
  await type("[name=count]", "12");
  equal(order().name, "서연");
  equal(order().count, 12);
});

test("size: 선택한 값을 반환한다", async () => {
  await choose("[name=size]", "large");
  equal(order().size, "large");
});

test("toppings: 선택한 값을 모두 배열로 반환한다", async () => {
  await click('[value="버섯"]');
  equal(order().toppings, ["치즈", "버섯"], "치즈와 버섯을 선택한 경우입니다.");
});

test("toppings: 선택한 값이 하나이거나 없어도 배열을 반환한다", async () => {
  equal(order().toppings, ["치즈"], "치즈만 선택한 경우입니다.");
  await click('[value="치즈"]');
  equal(order().toppings, [], "하나도 선택하지 않은 경우입니다.");
});

test("gift: true나 false를 반환한다", async () => {
  equal(order().gift, false, "선물 포장을 선택하지 않은 경우입니다.");
  await click("[name=gift]");
  equal(order().gift, true, "선물 포장을 선택한 경우입니다.");
});

test("제출: 페이지를 새로 불러오지 않고 #json에 JSON을 표시한다", async () => {
  await submit("#order");
  equal(left(), false, "폼이 브라우저의 기본 방식으로 제출되었습니다.");
  equal(JSON.parse($("#json").textContent), { name: "민지", count: 2, size: "small", toppings: ["치즈"], gift: false }, "#json의 텍스트를 다시 객체로 변환한 값입니다.");
});
`,
    hints: [
      "시작 코드는 `Object.fromEntries(data)`를 그대로 반환합니다. `console.log(readOrder(form))`으로 이 객체를 먼저 출력해 요구하는 모양과 다른 속성을 찾습니다. `name`에는 공백이 있고, `count`는 문자열이며, `toppings`는 배열이 아니고, `gift`는 없습니다. 이 네 가지를 하나씩 고칩니다.",
      "`Object.fromEntries(data)` 대신 속성 다섯 개를 직접 지정한 객체를 만들어 반환합니다. 속성마다 사용할 함수가 다릅니다.\n\n- 이름이 같은 값을 모두 배열로 얻으려면 `getAll`을 사용합니다. `get`은 첫 번째 값 하나만 반환합니다.\n- 값이 있는지만 확인하려면 `has`를 사용합니다.\n- 문자열 앞뒤의 공백은 `trim()`으로 없앱니다.",
      "`readOrder`는 다음 다섯 속성을 지정한 객체를 반환합니다.\n\n- `name: data.get(\"name\").trim()`\n- `count: Number(data.get(\"count\"))`\n- `size: data.get(\"size\")`\n- `toppings: data.getAll(\"toppings\")`\n- `gift: data.has(\"gift\")`\n\n제출을 처리하는 함수에서는 `event.preventDefault()`를 먼저 호출합니다. 그다음 `document.querySelector(\"#json\").textContent`에 `JSON.stringify(readOrder(form))`을 대입합니다.",
    ],
    solution: js`
const form = document.querySelector("#order");

function readOrder(form) {
  const data = new FormData(form);
  return {
    name: data.get("name").trim(),
    count: Number(data.get("count")),
    size: data.get("size"),
    toppings: data.getAll("toppings"),
    gift: data.has("gift"),
  };
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#json").textContent = JSON.stringify(readOrder(form), null, 2);
});
`,
  },
]);
