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
    title: "예약 폼의 조건 적기",
    prompt: md`
전시 예약 폼에 조건을 속성으로 적습니다. 스크립트는 쓰지 않습니다.

- **이름**: 반드시 적습니다. 20자를 넘게 적을 수 없습니다.
- **인원**: 반드시 적습니다. 1명부터 6명까지입니다.
- **방문일**: 반드시 적습니다. 2026년 4월 1일부터 4월 30일까지입니다.
- **기부금(만 원)**: 적지 않아도 됩니다. 적는다면 0 이상이고 \`0.5\` 단위입니다.
- **약관 동의**: 체크하지 않으면 제출할 수 없습니다.
- "임시 저장" 버튼은 다 채우지 않아도 제출됩니다.
`,
    starter: html`
<form action="/reserve" method="post">
  <!-- TODO: 칸마다 조건을 적습니다. -->
  <p><label>이름 <input name="user"></label></p>
  <p><label>인원 <input name="people" type="number"></label></p>
  <p><label>방문일 <input name="day" type="date"></label></p>
  <p><label>기부금(만 원) <input name="gift" type="number"></label></p>
  <p><label><input name="agree" type="checkbox"> 약관에 동의합니다</label></p>

  <!-- TODO: 임시 저장은 검사를 건너뜁니다. -->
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

test("이름: 비울 수 없고 20자까지 적는다", () => {
  equal(table("user", ["", "김민지"]), { "(비움)": "막힘", 김민지: "통과" });
  equal(field("user").maxLength, 20, "적을 수 있는 글자 수(maxlength)");
});

test("인원: 1명부터 6명까지", () => {
  equal(table("people", ["", "0", "1", "6", "7"]), { "(비움)": "막힘", 0: "막힘", 1: "통과", 6: "통과", 7: "막힘" });
});

test("방문일: 2026년 4월 안의 날짜", () => {
  equal(table("day", ["", "2026-03-31", "2026-04-01", "2026-04-30", "2026-05-01"]), { "(비움)": "막힘", "2026-03-31": "막힘", "2026-04-01": "통과", "2026-04-30": "통과", "2026-05-01": "막힘" });
});

test("기부금: 비워도 되고, 0 이상의 0.5 단위다", () => {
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
  equal(left(), true, "아무것도 적지 않고 임시 저장을 눌렀을 때 제출되는지");
});

test("예약: 비어 있으면 제출되지 않는다", async () => {
  await click('button[value="final"]');
  equal(left(), false, "아무것도 적지 않고 예약을 눌렀을 때 제출되는지");
});
`,
    hints: [
      "칸마다 '비워도 되는가', '값의 범위는 어디부터 어디까지인가', '간격은 얼마인가'를 차례로 묻습니다. 물음마다 속성이 하나씩 있습니다.",
      "기부금은 간격이 0.5라서 `step`이 필요합니다. 폼 전체에 `novalidate`를 적으면 예약 버튼의 검사까지 꺼지므로 버튼에만 적습니다.",
      "인원은 `required min=\"1\" max=\"6\"`, 방문일은 `required min=\"2026-04-01\" max=\"2026-04-30\"`, 기부금은 `min=\"0\" step=\"0.5\"`, 임시 저장 버튼은 `formnovalidate`입니다.",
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
    title: "형식 검사와 자동 완성",
    prompt: md`
배송지 폼에 형식 검사와 자동 완성, 미리 읽을 안내를 붙입니다.

| 칸 | 형식 | 자동 완성 |
| --- | --- | --- |
| 받는 사람(\`user\`) | - | 이름 |
| 우편번호(\`zip\`) | 숫자 다섯 자리 | 우편번호 |
| 휴대폰(\`phone\`) | \`010-\`으로 시작하고 \`010-1234-5678\` 모양 | 전화번호 |

- 세 칸 모두 비울 수 없습니다.
- 우편번호는 글로 받으면서 휴대폰에서 숫자 자판을 띄웁니다.
- 우편번호의 안내 글(\`#zip-help\`)을 칸과 이어 낭독기가 함께 읽게 합니다.
`,
    starter: html`
<form action="/address" method="post">
  <p>
    <label for="user">받는 사람</label>
    <input id="user" name="user">
  </p>

  <!-- TODO: 형식과 자판, 자동 완성, 안내 글을 잇습니다. -->
  <p>
    <label for="zip">우편번호</label>
    <input id="zip" name="zip">
  </p>
  <p id="zip-help">도로명주소의 새 우편번호 다섯 자리를 적는다.</p>

  <!-- TODO: 010-1234-5678 모양인지 검사합니다. -->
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

test("우편번호: 글로 받고 숫자 자판을 띄운다", () => {
  equal(field("zip").type, "text", "number로 받으면 앞자리 0을 지킬 수 없습니다.");
  equal(field("zip").inputMode, "numeric", "inputmode 속성입니다.");
});

test("휴대폰: 010-1234-5678 모양만 통과한다", () => {
  equal(table("phone", ["010-1234-5678", "01012345678", "010-123-5678", "02-1234-5678", "010-1234-56789"]), { "010-1234-5678": "통과", "01012345678": "막힘", "010-123-5678": "막힘", "02-1234-5678": "막힘", "010-1234-56789": "막힘" });
});

test("자동 완성: 값의 종류를 알려 준다", () => {
  equal(["user", "zip", "phone"].map((name) => field(name).autocomplete), ["name", "postal-code", "tel"], "차례로 받는 사람, 우편번호, 휴대폰의 autocomplete입니다.");
});

test("안내 글: 우편번호 칸과 이어져 있다", () => {
  equal((field("zip").getAttribute("aria-describedby") || "").split(/\s+/).includes("zip-help"), true, "우편번호 칸의 aria-describedby가 안내 글의 id를 가리키는지");
});
`,
    hints: [
      "형식은 `pattern`, 비울 수 없다는 조건은 `required`가 맡습니다. 둘 가운데 하나만 있으면 빈칸이나 잘못된 형식이 통과합니다.",
      "`pattern`은 값 전체와 맞춰 보므로 앞뒤에 다른 기호를 붙이지 않아도 됩니다. 휴대폰은 `010-` 다음에 숫자 네 자리, `-`, 숫자 네 자리입니다.",
      "우편번호는 `required pattern=\"[0-9]{5}\" inputmode=\"numeric\" autocomplete=\"postal-code\" aria-describedby=\"zip-help\"`, 휴대폰은 `type=\"tel\" required pattern=\"010-[0-9]{4}-[0-9]{4}\" autocomplete=\"tel\"`입니다.",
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
  <p id="zip-help">도로명주소의 새 우편번호 다섯 자리를 적는다.</p>

  <p>
    <label for="phone">휴대폰</label>
    <input id="phone" name="phone" type="tel" required pattern="010-[0-9]{4}-[0-9]{4}" autocomplete="tel" placeholder="예: 010-1234-5678">
  </p>

  <button>저장</button>
</form>
`,
  },
]);
