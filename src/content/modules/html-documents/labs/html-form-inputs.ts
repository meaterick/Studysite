import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "레이블과 종류가 맞는 가입 폼",
    prompt: md`
회원 가입 폼의 HTML을 완성합니다. 시작 코드의 입력 칸 일곱 개는 레이블이 연결되어 있지 않고, 종류도 모두 \`text\`입니다. 입력 칸마다 레이블을 연결하고 받을 값에 맞는 \`type\`을 지정합니다. 입력 칸의 \`name\`은 바꾸지 않습니다.

다음 표의 레이블은 화면에 표시할 텍스트입니다. 받을 값을 보고 \`type\`을 정합니다.

| 레이블 | \`name\` | 받을 값 |
| --- | --- | --- |
| 이름 | \`user\` | 짧은 텍스트 |
| 이메일 | \`email\` | 이메일 주소 |
| 휴대폰 번호 | \`phone\` | 전화번호. 앞자리 0이 유지되어야 합니다 |
| 생일 | \`birth\` | 날짜 |
| 인원 | \`people\` | 크기를 비교하거나 계산하는 수 |
| 비밀번호 | \`pw\` | 화면에서 문자를 가려야 하는 값 |
| 소식 받기 | \`news\` | 켜거나 끄는 선택 |

1. 레이블의 텍스트를 누르면 연결된 입력 칸에 초점이 가야 합니다.
2. "소식 받기"는 체크박스로 만듭니다. 텍스트를 눌러도 켜지고 꺼져야 합니다.
3. 폼은 \`/join\`으로 값을 보냅니다. 비밀번호가 주소에 포함되지 않는 \`method\`를 지정합니다.

완성한 폼에서 "이메일"이라는 텍스트를 누르면 이메일 입력 칸에 커서가 나타납니다. "소식 받기"를 한 번 누르면 체크박스가 켜지고, 다시 누르면 꺼집니다.
`,
    starter: html`
<!-- TODO: 값을 보내는 방식(method)을 지정합니다. -->
<form action="/join">
  <!-- TODO: 입력 칸마다 레이블을 연결하고 종류(type)를 지정합니다. -->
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
const field = (name) => { const el = document.querySelector('[name="' + name + '"]'); ok(el, 'name이 "' + name + '"인 입력 칸이 없습니다.'); return el; };
const label = (name) => Array.from(field(name).labels || []).map(text).join(" ");

test("레이블: 입력 칸 여섯 개에 모두 연결되어 있다", () => {
  const names = ["user", "email", "phone", "birth", "people", "pw"];
  equal(names.map(label), ["이름", "이메일", "휴대폰 번호", "생일", "인원", "비밀번호"], "입력 칸마다 연결된 레이블의 텍스트입니다. for와 id에 같은 값을 지정하거나, label로 텍스트와 입력 칸을 함께 감쌉니다.");
});

test("종류: 이메일, 생일, 인원, 비밀번호", () => {
  equal(["email", "birth", "people", "pw"].map((name) => field(name).type), ["email", "date", "number", "password"], "email, birth, people, pw 입력 칸의 type을 차례로 표시한 것입니다.");
});

test("휴대폰 번호: 앞자리 0을 유지하고 숫자 자판을 표시한다", () => {
  const phone = field("phone");
  phone.value = "010-1234-5678";
  equal(phone.value, "010-1234-5678", "type이 number이면 이 값을 저장할 수 없습니다.");
  ok(phone.type === "tel" || /^(numeric|tel)$/.test(phone.inputMode), "휴대폰에서 숫자 자판을 표시하는 종류를 선택하십시오. 현재 type: " + phone.type);
});

test("소식 받기: 텍스트를 누르면 켜지고 꺼진다", async () => {
  const news = field("news");
  equal(news.type, "checkbox");
  const words = $$("label").find((el) => text(el) === "소식 받기");
  ok(words, "'소식 받기'라는 텍스트가 label 안에 있어야 합니다.");
  await click(words);
  equal(news.checked, true, "텍스트를 한 번 누른 뒤의 체크 상태");
  await click(words);
  equal(news.checked, false, "텍스트를 다시 누른 뒤의 체크 상태");
});

test("폼: 값을 주소에 포함하지 않고 /join으로 보낸다", () => {
  equal($("form").method, "post", "폼이 값을 보내는 방식(method)입니다.");
  equal($("form").getAttribute("action"), "/join");
});
`,
    hints: [
      "먼저 입력 칸 일곱 개에 레이블을 모두 연결합니다. 텍스트와 입력 칸을 함께 `<label>`로 감싸면 `id`를 정하지 않아도 됩니다. 그다음 표의 '받을 값'을 보고 입력 칸마다 `type`을 지정합니다. 마지막으로 `<form>`의 `method`를 지정합니다.",
      "휴대폰 번호를 `number`로 받으면 `010`의 앞자리 0이 사라질 수 있고, `-`를 넣은 번호는 수가 아니어서 받지 않습니다. 전화번호를 받는 종류를 선택합니다. 비밀번호를 화면에서 가리는 것은 입력 칸의 `type`이 정합니다. 비밀번호를 주소에 포함하지 않는 것은 `<form>`의 `method`가 정합니다.",
      "입력 칸은 `<label>이메일 <input name=\"email\" type=\"email\"></label>`처럼 작성합니다. 휴대폰 번호는 `type=\"tel\"`, 생일은 `type=\"date\"`입니다. 인원은 `type=\"number\"`, 비밀번호는 `type=\"password\"`입니다. 체크박스는 `<label><input type=\"checkbox\" name=\"news\"> 소식 받기</label>`로 작성합니다. 폼은 `<form action=\"/join\" method=\"post\">`로 시작합니다.",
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
음료 주문 폼의 HTML을 고쳐, 서버가 정한 이름과 값이 전송되게 합니다. 서버가 받는 이름은 \`menu\`(음료), \`size\`(크기), \`syrup\`(시럽), \`shop\`(매장), \`member\`(등급)입니다.

사용자가 아무것도 바꾸지 않고 제출하면 다음 값이 전송되어야 합니다.

\`\`\`text
menu=latte&size=m&shop=gangnam&member=silver
\`\`\`

1. **음료**: 라디오 버튼 두 개입니다. "라떼"를 선택하면 \`menu=latte\`, "녹차"를 선택하면 \`menu=greentea\`를 보냅니다. 처음에는 라떼가 선택되어 있습니다.
2. **음료의 묶음**: 음료의 라디오 버튼 두 개를 "음료"라는 이름이 표시되는 묶음으로 만듭니다.
3. **크기**: \`<select>\`입니다. "보통"은 \`size=m\`, "크게"는 \`size=l\`을 보냅니다.
4. **시럽**: 체크박스입니다. 켜면 \`syrup=yes\`를 보내고, 끄면 보내지 않습니다. 처음에는 꺼져 있습니다.
5. **매장**: 화면에 표시하지 않고 \`shop=gangnam\`을 보냅니다.
6. **등급**: 화면에 표시하지만 사용자가 고칠 수 없습니다. \`member=silver\`를 보냅니다.
7. **"매장 바꾸기" 버튼**: 눌러도 폼이 제출되지 않아야 합니다.

예를 들어 "녹차"와 "크게"를 선택하고 제출하면 \`menu=greentea&size=l&shop=gangnam&member=silver\`가 전송됩니다.
`,
    starter: html`
<form action="/order" method="post">
  <!-- TODO: "음료"라는 이름의 묶음으로 만들고, 둘 가운데
       하나만 선택되게 합니다. -->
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

  <!-- TODO: 화면에 표시하지 않고 값만 전송되게 합니다. -->
  <input name="shop" value="gangnam" disabled>

  <!-- TODO: 사용자가 고칠 수 없지만 값은 전송되게 합니다. -->
  <p><label>등급 <input name="member" value="silver" disabled></label></p>

  <button>매장 바꾸기</button>
  <button>주문하기</button>
</form>
`,
    tests: js`
const sent = () => new URLSearchParams(new FormData($("form"))).toString();
const radio = (words) => $$('input[type="radio"]').find((el) => el.closest("label") && text(el.closest("label")) === words);

test("처음 상태에서 보내는 값", () => {
  equal(sent(), "menu=latte&size=m&shop=gangnam&member=silver", "폼이 현재 보내는 값입니다.");
});

test("녹차와 크게를 선택하면 전송되는 값이 바뀐다", async () => {
  await click(radio("녹차"));
  await choose('[name="size"]', "l");
  equal(sent(), "menu=greentea&size=l&shop=gangnam&member=silver");
  equal(radio("라떼").checked, false, "녹차를 선택하면 라떼의 선택이 해제되어야 합니다. name이 같아야 하나만 선택됩니다.");
});

test("시럽: 켜면 yes를 보내고 끄면 보내지 않는다", async () => {
  await click('[name="syrup"]');
  equal(new FormData($("form")).get("syrup"), "yes", "켰을 때 보내는 값");
  await click('[name="syrup"]');
  equal(new FormData($("form")).has("syrup"), false, "껐을 때 syrup을 보내는지");
});

test("음료: 라디오 버튼이 이름 있는 묶음 안에 있다", () => {
  const group = radio("라떼").closest("fieldset");
  ok(group, "라디오 버튼이 fieldset 안에 있어야 합니다.");
  equal(text(group.querySelector("legend")), "음료", "묶음의 이름(legend)");
});

test("매장은 화면에 표시되지 않고, 등급은 고칠 수 없다", () => {
  equal(visible('[name="shop"]'), false, "매장 입력 칸이 화면에 표시되는지");
  equal($('[name="member"]').readOnly, true, "등급 입력 칸이 읽기 전용(readonly)인지");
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
      "전송되는 값에서 `=`의 왼쪽은 입력 칸의 `name`이고 오른쪽은 `value`입니다. 먼저 `menu`, `size`, `shop`, `member`가 각각 어느 입력 칸의 이름인지 찾습니다. 음료의 라디오 버튼 두 개에는 같은 `name`과 서로 다른 `value`를 지정합니다.",
      "`disabled`를 지정한 입력 칸은 전송되지 않습니다. 화면에 표시하지 않고 값을 보내는 `type`과, 화면에 표시하지만 고칠 수 없게 하는 속성이 따로 있습니다. `<option>`에 `value`가 없으면 화면의 텍스트인 \"보통\"이 전송됩니다.",
      "음료는 `<input type=\"radio\" name=\"menu\" value=\"latte\" checked>`처럼 작성합니다. 두 라디오 버튼을 `<fieldset>`으로 감싸고, `<p>음료</p>` 대신 그 안의 첫 줄에 `<legend>음료</legend>`를 작성합니다. 크기는 `<option value=\"m\">보통</option>`처럼 작성하고, 시럽에는 `value=\"yes\"`를 추가합니다. 매장은 `<input type=\"hidden\" name=\"shop\" value=\"gangnam\">`입니다. 등급에는 `readonly`, \"매장 바꾸기\" 버튼에는 `type=\"button\"`을 지정합니다.",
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
