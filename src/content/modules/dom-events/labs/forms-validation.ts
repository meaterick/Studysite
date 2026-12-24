import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "고치는 방법을 알려 주는 가입 폼",
    prompt: md`
가입 폼의 검사와 안내를 완성합니다. 칸의 이름은 \`email\`, \`password\`, \`again\`이고 안내 자리의 id는 \`email-error\`처럼 칸의 이름 뒤에 \`-error\`가 붙습니다.

**1. \`validate(values)\`** 는 잘못된 칸만 담은 객체를 돌려줍니다. 안내의 글은 다음과 같습니다.

| 칸 | 잘못된 경우 | 안내 |
| --- | --- | --- |
| \`email\` | \`@\`가 없다 | \`이메일에 @를 넣어 주세요.\` |
| \`password\` | 8자보다 짧다 | \`비밀번호는 8자 이상이어야 합니다.\` |
| \`again\` | \`password\`와 다르다 | \`비밀번호가 서로 다릅니다.\` |

**2. 제출할 때** 다음을 처리합니다.
- 페이지를 새로 받지 않습니다.
- 안내를 자리에 쓰고, 잘못된 칸에는 \`aria-invalid="true"\`를 적습니다. 맞는 칸의 안내는 비우고 \`aria-invalid\`를 없앱니다.
- 잘못된 칸이 있으면 **첫 번째 칸으로 초점을 옮깁니다.** 없으면 \`#done\`에 \`가입했습니다\`라고 씁니다.
`,
    starter: js`
const form = document.querySelector("#join");
const FIELDS = ["email", "password", "again"];

function validate(values) {
  const errors = {};
  // TODO: 표의 규칙대로 errors를 채웁니다.
  return errors;
}

form.addEventListener("submit", (event) => {
  // TODO: 값을 읽어 검사하고 화면에 알립니다.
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

test("validate: 잘못된 칸만 담는다", () => {
  equal(validate({ email: "minji", password: "1234", again: "12345" }), {
    email: "이메일에 @를 넣어 주세요.",
    password: "비밀번호는 8자 이상이어야 합니다.",
    again: "비밀번호가 서로 다릅니다.",
  });
  equal(validate({ email: "a@b.kr", password: "12345678", again: "1234567" }), { again: "비밀번호가 서로 다릅니다." });
});

test("validate: 모두 맞으면 빈 객체", () => {
  equal(validate({ email: "a@b.kr", password: "12345678", again: "12345678" }), {}, "비밀번호가 정확히 8자인 경우입니다.");
});

test("제출: 안내를 칸마다 쓰고 표시한다", async () => {
  await fill("minji", "1234", "1234");
  await submit("#join");
  equal(messages(), ["이메일에 @를 넣어 주세요.", "비밀번호는 8자 이상이어야 합니다.", ""], "안내 자리의 글을 차례로 적은 값입니다.");
  equal($("#email").getAttribute("aria-invalid"), "true", "#email의 aria-invalid입니다.");
  equal($("#again").getAttribute("aria-invalid"), null, "맞는 칸인 #again의 aria-invalid입니다.");
  equal(text("#done"), "", "잘못된 칸이 있으면 #done은 비어 있어야 합니다.");
});

test("제출: 첫 번째 잘못된 칸으로 초점을 옮긴다", async () => {
  await fill("a@b.kr", "1234", "9999");
  await submit("#join");
  equal(document.activeElement.id, "password", "초점이 있는 요소의 id입니다.");
});

test("고쳐서 다시 제출하면 안내가 사라진다", async () => {
  await fill("minji", "12345678", "12345678");
  await submit("#join");
  await type("#email", "minji@b.kr");
  await submit("#join");
  equal(messages(), ["", "", ""]);
  equal($("#email").getAttribute("aria-invalid"), null, "고친 뒤 #email의 aria-invalid입니다.");
  equal(text("#done"), "가입했습니다");
});

test("페이지를 새로 받지 않고 입력한 값도 남긴다", async () => {
  await fill("minji", "1234", "1234");
  await submit("#join");
  equal(left(), false, "폼이 브라우저의 기본 방식으로 제출되었습니다.");
  equal($("#email").value, "minji", "제출한 뒤 #email의 값입니다.");
});
`,
    hints: [
      "`validate`부터 완성합니다. 화면을 만지지 않는 함수라서 `console.log(validate({ … }))`로 바로 확인할 수 있습니다.",
      "안내를 쓰는 일은 칸마다 똑같으므로 `FIELDS`를 돌며 처리합니다. 맞는 칸에서도 빈 글을 써야 이전 안내가 지워집니다. 초점은 다 돈 뒤 첫 번째 잘못된 칸 하나에만 줍니다.",
      "`const errors = validate(Object.fromEntries(new FormData(form)));`로 검사합니다. 칸마다 `` document.querySelector(`#${field}-error`) ``의 `textContent`에 `errors[field] ?? \"\"`를 넣습니다. 첫 번째 잘못된 칸은 `FIELDS.find((field) => errors[field])`입니다.",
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
주문 폼의 값을 서버에 보낼 객체로 바꿉니다.

\`readOrder(form)\`은 다음 모양의 객체를 돌려줍니다.

\`\`\`js
{ name: "민지", count: 2, size: "large", toppings: ["치즈", "올리브"], gift: true }
\`\`\`

- \`name\`: 앞뒤의 빈칸을 없앤 글입니다.
- \`count\`: 수로 바꿉니다.
- \`size\`: 고른 값입니다.
- \`toppings\`: 고른 것을 모두 담은 배열입니다. 하나도 고르지 않으면 빈 배열입니다.
- \`gift\`: 체크했으면 \`true\`, 아니면 \`false\`입니다.

폼을 제출하면 페이지를 새로 받지 않고, 이 객체를 \`JSON.stringify\`로 바꾼 글을 \`#json\`에 씁니다.
`,
    starter: js`
const form = document.querySelector("#order");

function readOrder(form) {
  const data = new FormData(form);
  // TODO: 자료형을 맞추고 toppings와 gift를 채웁니다.
  return Object.fromEntries(data);
}

form.addEventListener("submit", (event) => {
  // TODO: 제출을 처리해 #json에 씁니다.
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

test("name과 count: 빈칸을 없애고 수로 바꾼다", async () => {
  await type("[name=name]", "  서연 ");
  await type("[name=count]", "12");
  equal(order().name, "서연");
  equal(order().count, 12);
});

test("size: 고른 값", async () => {
  await choose("[name=size]", "large");
  equal(order().size, "large");
});

test("toppings: 고른 것을 모두 담는다", async () => {
  await click('[value="버섯"]');
  equal(order().toppings, ["치즈", "버섯"], "치즈와 버섯을 고른 경우입니다.");
});

test("toppings: 하나이거나 없어도 배열이다", async () => {
  equal(order().toppings, ["치즈"], "치즈만 고른 경우입니다.");
  await click('[value="치즈"]');
  equal(order().toppings, [], "하나도 고르지 않은 경우입니다.");
});

test("gift: 참과 거짓으로 나온다", async () => {
  equal(order().gift, false, "체크하지 않은 경우입니다.");
  await click("[name=gift]");
  equal(order().gift, true, "체크한 경우입니다.");
});

test("제출: 페이지를 새로 받지 않고 JSON을 쓴다", async () => {
  await submit("#order");
  equal(left(), false, "폼이 브라우저의 기본 방식으로 제출되었습니다.");
  equal(JSON.parse($("#json").textContent), { name: "민지", count: 2, size: "small", toppings: ["치즈"], gift: false }, "#json의 글을 다시 객체로 읽은 값입니다.");
});
`,
    hints: [
      "`Object.fromEntries(data)`의 결과를 먼저 출력해, 원하는 모양과 다른 곳을 찾습니다. `toppings`는 마지막 하나만 남고 `gift`는 있거나 없습니다.",
      "이름이 같은 값을 모두 얻으려면 `getAll`을, 있는지만 확인하려면 `has`를 씁니다. 객체를 직접 적어 속성마다 하나씩 채웁니다.",
      "`{ name: data.get(\"name\").trim(), count: Number(data.get(\"count\")), size: data.get(\"size\"), toppings: data.getAll(\"toppings\"), gift: data.has(\"gift\") }`를 돌려줍니다. 제출에서는 `event.preventDefault()` 다음에 `JSON.stringify(readOrder(form))`를 씁니다.",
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
