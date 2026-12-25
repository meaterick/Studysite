import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "이름표와 종류가 맞는 가입 폼",
    prompt: md`
이름표가 이어지지 않고 모든 칸이 글자 칸인 가입 폼을 고칩니다. 칸의 \`name\`은 그대로 둡니다.

| 이름표 | \`name\` | 받을 값 |
| --- | --- | --- |
| 이름 | \`user\` | 짧은 글 |
| 이메일 | \`email\` | 메일 주소 |
| 휴대폰 번호 | \`phone\` | 전화번호. 앞자리 0을 지킵니다 |
| 생일 | \`birth\` | 날짜 |
| 인원 | \`people\` | 더하고 비교할 수 |
| 비밀번호 | \`pw\` | 글자를 가립니다 |

- 이름표를 누르면 그 칸에 초점이 가야 합니다.
- "소식 받기"는 체크박스입니다. 글을 눌러도 켜지고 꺼져야 합니다.
- 비밀번호가 주소에 실리지 않는 방법으로 \`/join\`에 보냅니다.
`,
    starter: html`
<!-- TODO: 보내는 방법을 정합니다. -->
<form action="/join">
  <!-- TODO: 이름표를 잇고 종류를 고릅니다. -->
  <p>이름 <input name="user"></p>
  <p>이메일 <input name="email"></p>
  <p>휴대폰 번호 <input name="phone"></p>
  <p>생일 <input name="birth"></p>
  <p>인원 <input name="people"></p>
  <p>비밀번호 <input name="pw"></p>
  <p><input name="news"> 소식 받기</p>
  <button>가입</button>
</form>
`,
    tests: js`
const field = (name) => { const el = document.querySelector('[name="' + name + '"]'); ok(el, 'name이 "' + name + '"인 칸이 없습니다.'); return el; };
const label = (name) => Array.from(field(name).labels || []).map(text).join(" ");

test("이름표: 여섯 칸에 모두 이어져 있다", () => {
  const names = ["user", "email", "phone", "birth", "people", "pw"];
  equal(names.map(label), ["이름", "이메일", "휴대폰 번호", "생일", "인원", "비밀번호"], "칸마다 이어진 label의 글입니다. for와 id를 같게 적거나 label로 감쌉니다.");
});

test("종류: 이메일, 생일, 인원, 비밀번호", () => {
  equal(["email", "birth", "people", "pw"].map((name) => field(name).type), ["email", "date", "number", "password"], "차례로 email, birth, people, pw의 type입니다.");
});

test("휴대폰 번호: 앞자리 0을 지키고 숫자 자판을 띄운다", () => {
  const phone = field("phone");
  phone.value = "010-1234-5678";
  equal(phone.value, "010-1234-5678", "number로 받으면 이 값을 담지 못합니다.");
  ok(phone.type === "tel" || /^(numeric|tel)$/.test(phone.inputMode), "휴대폰에서 숫자 자판을 띄우는 종류를 고르십시오. 지금 type: " + phone.type);
});

test("소식 받기: 글을 눌러 켜고 끈다", async () => {
  const news = field("news");
  equal(news.type, "checkbox");
  const words = $$("label").find((el) => text(el) === "소식 받기");
  ok(words, "'소식 받기'라는 글이 label 안에 있어야 합니다.");
  await click(words);
  equal(news.checked, true, "글을 한 번 누른 뒤의 체크 상태");
  await click(words);
  equal(news.checked, false, "글을 다시 누른 뒤의 체크 상태");
});

test("폼: 값을 주소에 싣지 않고 /join으로 보낸다", () => {
  equal($("form").method, "post", "폼이 보내는 방법입니다.");
  equal($("form").getAttribute("action"), "/join");
});
`,
    hints: [
      "먼저 이름표를 모두 잇고, 그다음 칸마다 종류를 고릅니다. 글과 칸을 함께 `<label>`로 감싸면 `id`를 정하지 않아도 됩니다.",
      "휴대폰 번호를 `number`로 받으면 `010`의 0과 `-`를 담을 수 없습니다. 비밀번호의 글자를 가리는 것과 주소에 싣지 않는 것은 서로 다른 속성이 정합니다.",
      "칸은 `<label>이메일 <input name=\"email\" type=\"email\"></label>` 모양이고, 체크박스는 `<label><input type=\"checkbox\" name=\"news\"> 소식 받기</label>`, 폼은 `<form action=\"/join\" method=\"post\">`입니다.",
    ],
    solution: html`
<form action="/join" method="post">
  <p><label>이름 <input name="user"></label></p>
  <p><label>이메일 <input name="email" type="email"></label></p>
  <p><label>휴대폰 번호 <input name="phone" type="tel"></label></p>
  <p><label>생일 <input name="birth" type="date"></label></p>
  <p><label>인원 <input name="people" type="number"></label></p>
  <p><label>비밀번호 <input name="pw" type="password"></label></p>
  <p><label><input name="news" type="checkbox"> 소식 받기</label></p>
  <button>가입</button>
</form>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "주문 폼이 보내는 값 맞추기",
    prompt: md`
서버는 음료 주문을 다음과 같은 값으로 받습니다. 아무것도 고치지 않고 처음 상태에서 제출하면 이렇게 가야 합니다.

\`\`\`text
menu=latte&size=m&shop=gangnam&member=silver
\`\`\`

- **음료**: 라디오 단추 두 개입니다. \`라떼\`는 \`latte\`, \`녹차\`는 \`greentea\`를 보내고, 처음에 라떼가 골라져 있습니다.
- **크기**: \`select\`입니다. \`보통\`은 \`m\`, \`크게\`는 \`l\`을 보냅니다.
- **시럽**: 체크박스입니다. 켜면 \`syrup=yes\`를 보냅니다. 처음에는 꺼져 있습니다.
- **매장**: 화면에 보이지 않지만 \`shop=gangnam\`을 보냅니다.
- **등급**: 고칠 수 없지만 \`member=silver\`를 보냅니다.
- 음료를 고르는 라디오 단추 두 개는 \`음료\`라는 이름의 묶음으로 만듭니다.
- "매장 바꾸기" 버튼은 주문을 제출하지 않습니다.
`,
    starter: html`
<form action="/order" method="post">
  <!-- TODO: 한 묶음으로 만들고, 하나만 골라지게 합니다. -->
  <p>음료</p>
  <label><input type="radio" name="latte"> 라떼</label>
  <label><input type="radio" name="greentea"> 녹차</label>

  <p>
    <label>크기
      <select name="size">
        <option>보통</option>
        <option>크게</option>
      </select>
    </label>
  </p>

  <p><label><input type="checkbox" name="syrup"> 시럽 넣기</label></p>

  <!-- TODO: 화면에 보이지 않지만 값은 가게 합니다. -->
  <input name="shop" value="gangnam" disabled>

  <!-- TODO: 고칠 수 없지만 값은 가게 합니다. -->
  <p><label>등급 <input name="member" value="silver" disabled></label></p>

  <button>매장 바꾸기</button>
  <button>주문하기</button>
</form>
`,
    tests: js`
const sent = () => new URLSearchParams(new FormData($("form"))).toString();
const radio = (words) => $$('input[type="radio"]').find((el) => el.closest("label") && text(el.closest("label")) === words);

test("처음 상태에서 보내는 값", () => {
  equal(sent(), "menu=latte&size=m&shop=gangnam&member=silver", "폼이 지금 보내는 값입니다.");
});

test("녹차와 큰 크기를 고르면 값이 바뀐다", async () => {
  await click(radio("녹차"));
  await choose('[name="size"]', "l");
  equal(sent(), "menu=greentea&size=l&shop=gangnam&member=silver");
  equal(radio("라떼").checked, false, "녹차를 고르면 라떼는 꺼져야 합니다. name이 같아야 하나만 골라집니다.");
});

test("시럽: 켜면 yes를 보내고 끄면 보내지 않는다", async () => {
  await click('[name="syrup"]');
  equal(new FormData($("form")).get("syrup"), "yes", "켰을 때 보내는 값");
  await click('[name="syrup"]');
  equal(new FormData($("form")).has("syrup"), false, "껐을 때 syrup을 보내는지");
});

test("음료: 라디오 단추가 이름 있는 묶음 안에 있다", () => {
  const group = radio("라떼").closest("fieldset");
  ok(group, "라디오 단추가 fieldset 안에 있어야 합니다.");
  equal(text(group.querySelector("legend")), "음료", "묶음의 이름(legend)");
});

test("매장은 보이지 않고, 등급은 고칠 수 없다", () => {
  equal(visible('[name="shop"]'), false, "매장 칸이 화면에 보이는지");
  equal($('[name="member"]').readOnly, true, "등급 칸이 읽기 전용인지");
});

test("버튼: 주문하기만 폼을 제출한다", async () => {
  const button = (words) => $$("button").find((el) => text(el) === words);
  await click(button("매장 바꾸기"));
  equal(left(), false, "매장 바꾸기를 누른 뒤 폼이 제출되었는지");
  await click(button("주문하기"));
  equal(left(), true, "주문하기를 누른 뒤 폼이 제출되었는지");
});
`,
    hints: [
      "보내는 글의 `=` 왼쪽이 `name`, 오른쪽이 `value`입니다. 음료 두 개는 이름이 같고 값이 다릅니다.",
      "`disabled`인 칸은 보내지 않습니다. 숨긴 채 보내는 종류와, 보이지만 고칠 수 없게 하는 속성이 따로 있습니다.",
      "음료는 `<input type=\"radio\" name=\"menu\" value=\"latte\" checked>`, 크기는 `<option value=\"m\">보통</option>`, 매장은 `<input type=\"hidden\" name=\"shop\" value=\"gangnam\">`, 등급은 `readonly`, 버튼은 `type=\"button\"`입니다.",
    ],
    solution: html`
<form action="/order" method="post">
  <fieldset>
    <legend>음료</legend>
    <label><input type="radio" name="menu" value="latte" checked> 라떼</label>
    <label><input type="radio" name="menu" value="greentea"> 녹차</label>
  </fieldset>

  <p>
    <label>크기
      <select name="size">
        <option value="m">보통</option>
        <option value="l">크게</option>
      </select>
    </label>
  </p>

  <p><label><input type="checkbox" name="syrup" value="yes"> 시럽 넣기</label></p>

  <input type="hidden" name="shop" value="gangnam">

  <p><label>등급 <input name="member" value="silver" readonly></label></p>

  <button type="button">매장 바꾸기</button>
  <button>주문하기</button>
</form>
`,
  },
]);
