import { defineExercises, html, js, md } from "../../../kit";

/** 값을 넣고 통과하는지 본다. 채점 코드에 넣어 쓴다. */
const CHECK = js`
const field = (name) => { const el = document.querySelector('[name="' + name + '"]'); ok(el, 'name이 "' + name + '"인 칸이 없습니다.'); return el; };
const passes = (name, value) => { const el = field(name); el.value = value; return el.checkValidity(); };
// 값마다 통과하는지 모아 한 번에 비교한다.
const table = (name, values) => Object.fromEntries(values.map((v) => [v === "" ? "(비움)" : v, passes(name, v) ? "통과" : "막힘"]));
`;

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "예약 폼에 입력 조건 지정하기",
    prompt: md`
전시 예약 폼의 입력 칸에 조건을 지정합니다. 조건은 모두 HTML 속성으로 지정하며 JavaScript는 쓰지 않습니다. 시작 코드에 있는 \`name\`과 \`type\`은 바꾸지 않습니다.

1. **이름**(\`user\`): 반드시 입력해야 합니다. 20자를 넘게 입력할 수 없습니다.
2. **인원**(\`people\`): 반드시 입력해야 합니다. 1명부터 6명까지 받습니다.
3. **방문일**(\`day\`): 반드시 입력해야 합니다. 2026년 4월 1일부터 4월 30일까지 받습니다.
4. **기부금(만 원)**(\`gift\`): 입력하지 않아도 됩니다. 입력한다면 0 이상이고 0, 0.5, 1처럼 \`0.5\` 단위여야 합니다.
5. **약관 동의**(\`agree\`): 체크하지 않으면 제출할 수 없습니다.
6. **"임시 저장" 버튼**: 입력 칸이 비어 있어도 제출되어야 합니다. "예약" 버튼은 조건을 모두 검사합니다.

완성한 폼은 다음과 같이 동작합니다.

| 동작 | 결과 |
| --- | --- |
| 인원에 7을 입력하고 "예약"을 누름 | 제출되지 않음 |
| 기부금에 0.3을 입력하고 "예약"을 누름 | 제출되지 않음 |
| 기부금에 1.5를 입력하고 나머지 조건도 지킨 뒤 "예약"을 누름 | 제출됨 |
| 아무것도 입력하지 않고 "임시 저장"을 누름 | 제출됨 |
`,
    starter: html`
<form action="/reserve" method="post">
  <!-- TODO: 입력 칸마다 조건을 속성으로 지정합니다. -->
  <p><label>이름 <input name="user"></label></p>
  <p><label>인원 <input name="people" type="number"></label></p>
  <p><label>방문일 <input name="day" type="date"></label></p>
  <p><label>기부금(만 원) <input name="gift" type="number"></label></p>
  <p><label><input name="agree" type="checkbox"> 약관에 동의합니다</label></p>

  <!-- TODO: "임시 저장" 버튼은 검사하지 않고 제출되게 합니다. -->
  <button name="save" value="draft">임시 저장</button>
  <button name="save" value="final">예약</button>
</form>
`,
    tests: js`
${CHECK}
const fill = (changes = {}) => {
  for (const [name, value] of Object.entries({ user: "김민지", people: "2", day: "2026-04-10", gift: "", ...changes })) field(name).value = value;
  field("agree").checked = changes.agree !== false;
};

test("이름: 비울 수 없고 20자까지 입력한다", () => {
  equal(table("user", ["", "김민지"]), { "(비움)": "막힘", 김민지: "통과" });
  equal(field("user").maxLength, 20, "입력할 수 있는 문자 수(maxlength)");
});

test("인원: 1명부터 6명까지", () => {
  equal(table("people", ["", "0", "1", "6", "7"]), { "(비움)": "막힘", 0: "막힘", 1: "통과", 6: "통과", 7: "막힘" });
});

test("방문일: 2026년 4월 안의 날짜", () => {
  equal(table("day", ["", "2026-03-31", "2026-04-01", "2026-04-30", "2026-05-01"]), { "(비움)": "막힘", "2026-03-31": "막힘", "2026-04-01": "통과", "2026-04-30": "통과", "2026-05-01": "막힘" });
});

test("기부금: 비워도 되고, 입력하면 0 이상이고 0.5 단위다", () => {
  equal(table("gift", ["", "0", "1.5", "0.3", "-0.5"]), { "(비움)": "통과", 0: "통과", 1.5: "통과", 0.3: "막힘", "-0.5": "막힘" });
});

test("약관: 동의해야 예약할 수 있다", async () => {
  fill({ agree: false });
  await click('button[value="final"]');
  equal(left(), false, "동의하지 않고 예약을 눌렀을 때 제출되는지");
  fill();
  await click('button[value="final"]');
  equal(left(), true, "모두 채우고 예약을 눌렀을 때 제출되는지");
});

test("임시 저장: 비어 있어도 제출된다", async () => {
  await click('button[value="draft"]');
  equal(left(), true, "아무것도 입력하지 않고 임시 저장을 눌렀을 때 제출되는지");
});

test("예약: 비어 있으면 제출되지 않는다", async () => {
  await click('button[value="final"]');
  equal(left(), false, "아무것도 입력하지 않고 예약을 눌렀을 때 제출되는지");
});
`,
    hints: [
      "입력 칸마다 비워도 되는지, 값의 범위가 어디부터 어디까지인지, 값의 간격이 얼마인지 차례로 확인합니다. 비울 수 없으면 `required`, 범위는 `min`과 `max`, 간격은 `step`으로 지정합니다. 이름의 문자 수는 `maxlength`로 제한합니다.",
      "기부금은 간격이 0.5이므로 `step`이 필요합니다. 지정하지 않으면 간격이 1이 되어 1.5가 통과하지 못합니다. `<form>`에 `novalidate`를 지정하면 \"예약\" 버튼을 눌러도 검사하지 않습니다. 검사하지 않게 하는 속성은 \"임시 저장\" 버튼에만 지정합니다.",
      "이름은 `required maxlength=\"20\"`, 약관 동의는 `required`입니다. 인원은 `required min=\"1\" max=\"6\"`입니다. 방문일은 `required min=\"2026-04-01\" max=\"2026-04-30\"`입니다. 기부금은 `min=\"0\" step=\"0.5\"`입니다. \"임시 저장\" 버튼에는 `formnovalidate`를 지정합니다.",
    ],
    solution: html`
<form action="/reserve" method="post">
  <p><label>이름 <input name="user" required maxlength="20"></label></p>
  <p><label>인원 <input name="people" type="number" required min="1" max="6"></label></p>
  <p><label>방문일 <input name="day" type="date" required min="2026-04-01" max="2026-04-30"></label></p>
  <p><label>기부금(만 원) <input name="gift" type="number" min="0" step="0.5"></label></p>
  <p><label><input name="agree" type="checkbox" required> 약관에 동의합니다</label></p>

  <button name="save" value="draft" formnovalidate>임시 저장</button>
  <button name="save" value="final">예약</button>
</form>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "배송지 폼의 형식 검사와 자동 완성",
    prompt: md`
배송지를 받는 폼의 HTML을 완성합니다. 입력 칸마다 형식 검사와 자동 완성을 지정하고, 우편번호를 설명하는 텍스트를 입력 칸에 연결합니다. 입력 칸의 \`name\`과 \`id\`는 바꾸지 않습니다.

| 입력 칸 | 형식 | 자동 완성으로 입력할 정보 |
| --- | --- | --- |
| 받는 사람(\`user\`) | 제한하지 않음 | 이름 |
| 우편번호(\`zip\`) | 숫자 다섯 자리 | 우편번호 |
| 휴대폰(\`phone\`) | \`010-\`, 숫자 네 자리, \`-\`, 숫자 네 자리 | 전화번호 |

1. 세 입력 칸은 모두 비울 수 없습니다.
2. 우편번호는 앞자리 0이 유지되도록 텍스트로 받고, 휴대폰에서는 숫자 자판을 표시합니다. 휴대폰 번호(\`phone\`)는 전화번호를 받는 \`type\`으로 지정합니다.
3. 우편번호를 설명하는 텍스트(\`id\`가 \`zip-help\`인 요소)를 우편번호 입력 칸과 연결해 스크린 리더가 함께 읽게 합니다.

형식 검사의 결과는 다음과 같아야 합니다.

| 입력 칸 | 통과하는 값 | 통과하지 못하는 값 |
| --- | --- | --- |
| 우편번호 | \`04524\` | \`4524\`, \`0452a\` |
| 휴대폰 | \`010-1234-5678\` | \`01012345678\`, \`02-1234-5678\` |
`,
    starter: html`
<form action="/address" method="post">
  <p>
    <label for="user">받는 사람</label>
    <input id="user" name="user">
  </p>

  <!-- TODO: 형식, 휴대폰 자판, 자동 완성을 지정하고
       아래의 설명을 연결합니다. -->
  <p>
    <label for="zip">우편번호</label>
    <input id="zip" name="zip">
  </p>
  <p id="zip-help">도로명주소의 새 우편번호 다섯 자리를 입력하십시오.</p>

  <!-- TODO: 010-1234-5678 형식인지 검사합니다. -->
  <p>
    <label for="phone">휴대폰</label>
    <input id="phone" name="phone" placeholder="예: 010-1234-5678">
  </p>

  <button>저장</button>
</form>
`,
    tests: js`
${CHECK}

test("세 칸 모두 비울 수 없다", () => {
  equal(["user", "zip", "phone"].map((name) => passes(name, "") ? "통과" : "막힘"), ["막힘", "막힘", "막힘"], "차례로 받는 사람, 우편번호, 휴대폰을 비웠을 때입니다.");
});

test("우편번호: 숫자 다섯 자리만 통과한다", () => {
  equal(table("zip", ["04524", "4524", "045240", "0452a", "04 524"]), { "04524": "통과", 4524: "막힘", "045240": "막힘", "0452a": "막힘", "04 524": "막힘" });
});

test("우편번호: 텍스트로 받고 숫자 자판을 표시한다", () => {
  equal(field("zip").type, "text", "type이 number이면 앞자리 0이 사라질 수 있습니다.");
  equal(field("zip").inputMode, "numeric", "inputmode 속성입니다.");
});

test("휴대폰: 010-1234-5678 형식만 통과한다", () => {
  equal(table("phone", ["010-1234-5678", "01012345678", "010-123-5678", "02-1234-5678", "010-1234-56789"]), { "010-1234-5678": "통과", "01012345678": "막힘", "010-123-5678": "막힘", "02-1234-5678": "막힘", "010-1234-56789": "막힘" });
});

test("자동 완성: 받을 값의 종류를 지정한다", () => {
  equal(["user", "zip", "phone"].map((name) => field(name).autocomplete), ["name", "postal-code", "tel"], "차례로 받는 사람, 우편번호, 휴대폰의 autocomplete입니다.");
});

test("설명: 우편번호 입력 칸과 연결되어 있다", () => {
  equal((field("zip").getAttribute("aria-describedby") || "").split(/\s+/).includes("zip-help"), true, "우편번호 입력 칸의 aria-describedby에 설명의 id(zip-help)가 있는지");
});
`,
    hints: [
      "먼저 세 입력 칸에 모두 `required`를 지정합니다. 그다음 형식이 정해진 우편번호와 휴대폰에 `pattern`을 지정합니다. `pattern`만 있으면 비어 있는 값이 통과하고, `required`만 있으면 형식이 잘못된 값이 통과합니다. 마지막으로 표를 보고 `autocomplete`를 지정합니다.",
      "휴대폰의 형식은 `010-`, 숫자 네 자리, `-`, 숫자 네 자리를 차례로 작성합니다. 숫자 네 자리는 `[0-9]{4}`로 나타냅니다. 대괄호 밖의 `-`에는 역슬래시를 붙이지 않습니다. 붙이면 규칙이 잘못된 것으로 처리되어 모든 값이 통과합니다.",
      "받는 사람에는 `required autocomplete=\"name\"`을 지정합니다. 우편번호에는 `required pattern=\"[0-9]{5}\" inputmode=\"numeric\"`을 지정합니다. 우편번호에는 `autocomplete=\"postal-code\" aria-describedby=\"zip-help\"`도 필요합니다. 휴대폰에는 `type=\"tel\" required pattern=\"010-[0-9]{4}-[0-9]{4}\" autocomplete=\"tel\"`을 지정합니다.",
    ],
    solution: html`
<form action="/address" method="post">
  <p>
    <label for="user">받는 사람</label>
    <input id="user" name="user" required autocomplete="name">
  </p>

  <p>
    <label for="zip">우편번호</label>
    <input id="zip" name="zip" required pattern="[0-9]{5}" inputmode="numeric" autocomplete="postal-code" aria-describedby="zip-help">
  </p>
  <p id="zip-help">도로명주소의 새 우편번호 다섯 자리를 입력하십시오.</p>

  <p>
    <label for="phone">휴대폰</label>
    <input id="phone" name="phone" type="tel" required pattern="010-[0-9]{4}-[0-9]{4}" autocomplete="tel" placeholder="예: 010-1234-5678">
  </p>

  <button>저장</button>
</form>
`,
  },
]);
