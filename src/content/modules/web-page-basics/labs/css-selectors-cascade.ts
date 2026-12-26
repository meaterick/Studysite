import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "필요한 항목만 선택하기",
    prompt: md`
할 일 목록의 모양을 정하는 CSS를 완성합니다. HTML은 고칠 수 없으므로 선택자를 정확히 작성해 필요한 요소의 모양만 바꿉니다.

**주어진 HTML**

- 할 일 목록: 클래스가 \`todo\`인 \`ul\`입니다. 끝낸 일에는 클래스 \`done\`이, 급한 일에는 클래스 \`urgent\`가 있습니다. 두 클래스가 모두 있는 항목도 있습니다.
- 메모 목록: 클래스가 \`memo\`인 \`ul\`입니다.
- 입력 칸 두 개: \`type\`이 \`email\`인 이메일 입력 칸과 \`type\`이 \`text\`인 이름 입력 칸입니다.

**규칙**

1. 끝낸 일은 글자색을 \`gray\`로 하고 취소선을 표시합니다. 취소선을 표시하는 선언은 \`text-decoration: line-through\`입니다.
2. 급한 일 가운데 **아직 끝내지 않은 것만** 글자색을 \`crimson\`으로 합니다.
3. 할 일 목록의 첫 항목만 굵은 글씨(\`font-weight: 700\`)로 합니다.
4. 이메일 입력 칸만 테두리 색(\`border-color\`)을 \`royalblue\`로 합니다.
5. 메모 목록과 이름 입력 칸의 모양은 바뀌지 않아야 합니다.

**결과**

| 항목 | 클래스 | 모양 |
| --- | --- | --- |
| 장보기 | 없음 | 굵은 글씨 |
| 세금 내기 | \`urgent\` | \`crimson\` 글자 |
| 서류 보내기 | \`urgent done\` | \`gray\` 글자, 취소선 |
| 운동하기 | \`done\` | \`gray\` 글자, 취소선 |
`,
    starter: css`
/* TODO: 1. 끝낸 일의 글자색과 취소선 */


/* TODO: 2. 급한 일 가운데 끝내지 않은 것의 글자색 */


/* TODO: 3. 할 일 목록의 첫 항목의 굵기 */


/* TODO: 4. 이메일 입력 칸의 테두리 색 */

`,
    page: {
      html: `<ul class="todo">
  <li>장보기</li>
  <li class="urgent">세금 내기</li>
  <li class="urgent done">서류 보내기</li>
  <li class="done">운동하기</li>
</ul>

<ul class="memo">
  <li>우산은 현관에 있다</li>
  <li>회의는 3시</li>
</ul>

<p><input type="email" value="me@example.com"> <input type="text" value="이름"></p>`,
    },
    tests: js`
const item = (n) => ".todo li:nth-child(" + n + ")";
const GRAY = "rgb(128, 128, 128)", CRIMSON = "rgb(220, 20, 60)", BLUE = "rgb(65, 105, 225)";

test("끝낸 일: 회색 글자에 취소선", () => {
  equal(css(item(4), "color"), GRAY, "운동하기의 글자색을 확인하십시오(gray = rgb(128, 128, 128)).");
  equal(css(item(4), "text-decoration-line"), "line-through");
});

test("급한 일: 끝내지 않은 것만 crimson", () => {
  equal(css(item(2), "color"), CRIMSON, "세금 내기의 글자색을 확인하십시오(crimson = rgb(220, 20, 60)).");
  equal(css(item(3), "color"), GRAY, "서류 보내기는 급한 일이지만 끝냈으므로 회색이어야 합니다.");
  equal(css(item(3), "text-decoration-line"), "line-through");
});

test("첫 항목: 할 일 목록에서만 굵게", () => {
  equal(css(item(1), "font-weight"), "700");
  equal(css(item(2), "font-weight"), "400", "두 번째 항목은 굵지 않아야 합니다.");
});

test("이메일 입력 칸: 이름 입력 칸은 그대로 두고 테두리 색만 바꾼다", () => {
  equal(css('input[type="email"]', "border-top-color"), BLUE, "이메일 입력 칸의 테두리 색을 확인하십시오(royalblue = rgb(65, 105, 225)).");
  ok(css('input[type="text"]', "border-top-color") !== BLUE, "이름 입력 칸의 테두리까지 바뀌었습니다.");
});

test("메모 목록과 클래스가 없는 항목의 글자색은 그대로다", () => {
  for (const target of [item(1), ".memo li:first-child", ".memo li:last-child"]) {
    equal(css(target, "color"), "rgb(0, 0, 0)", target + "의 글자색이 바뀌었습니다.");
    equal(css(target, "text-decoration-line"), "none");
  }
  equal(css(".memo li:first-child", "font-weight"), "400", "메모 목록의 첫 항목까지 굵은 글씨로 바뀌었습니다.");
});
`,
    hints: [
      "규칙마다 선택해야 하는 요소와 선택하면 안 되는 요소를 먼저 정합니다. 1번 규칙은 '서류 보내기'와 '운동하기'를 선택하고 나머지는 선택하지 않아야 합니다. 그다음 두 쪽을 구별하는 클래스나 HTML 속성, 위치를 HTML에서 찾습니다.",
      "`li:first-child`만 쓰면 메모 목록의 첫 항목도 선택합니다. 앞에 `.todo`와 공백을 추가해 할 일 목록의 자손만 선택합니다. '서류 보내기'에는 `urgent`와 `done`이 모두 있으므로 `.urgent`만 쓰면 끝낸 일도 선택합니다. 끝낸 일을 제외할 때는 `:not()`을 씁니다.",
      "선택자는 차례로 `.done`, `.urgent:not(.done)`, `.todo li:first-child`, `input[type=\"email\"]`입니다. 각 선택자 뒤의 중괄호 안에 선언을 작성합니다. 첫 규칙은 `.done { color: gray; text-decoration: line-through; }`입니다.",
    ],
    solution: css`
.done {
  color: gray;
  text-decoration: line-through;
}

.urgent:not(.done) {
  color: crimson;
}

.todo li:first-child {
  font-weight: 700;
}

input[type="email"] {
  border-color: royalblue;
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "!important 없이 버튼의 배경색 적용하기",
    prompt: md`
취소, 저장, 삭제 버튼의 배경색이 서로 달라야 하는데 지금은 모두 회색입니다. 회색을 지정한 첫 번째 규칙이 저장 버튼과 삭제 버튼의 규칙보다 우선 적용되기 때문입니다. 첫 번째 규칙을 고쳐 버튼마다 정한 배경색이 적용되게 합니다. HTML은 고칠 수 없습니다.

| 버튼 | HTML의 \`class\` | 적용할 배경색 |
| --- | --- | --- |
| 취소 | \`button\` | \`lightgray\` |
| 저장 | \`button primary\` | \`royalblue\` |
| 삭제 | \`button danger\` | \`crimson\` |

**규칙**

1. \`!important\`와 id 선택자(\`#\`)를 쓰지 않습니다.
2. 세 버튼의 안쪽 여백은 모두 \`8px 16px\` 그대로여야 합니다. 시작 코드의 \`padding: 8px 16px\`이 안쪽 여백을 정하는 선언입니다.

시작 코드의 \`border: 0\`은 테두리를 없애는 선언이므로 그대로 둡니다.
`,
    starter: css`
/* TODO: 이 규칙의 선택자와 배경색 선언을 고칩니다. */
#editor .button {
  padding: 8px 16px;
  border: 0;
  background-color: lightgray !important;
}

.primary {
  background-color: royalblue;
  color: white;
}

.danger {
  background-color: crimson;
  color: white;
}
`,
    page: {
      html: `<form id="editor" class="editor">
  <p>글을 고치는 중입니다.</p>
  <button type="button" class="button">취소</button>
  <button type="button" class="button primary">저장</button>
  <button type="button" class="button danger">삭제</button>
</form>`,
    },
    tests: js`
const plain = source.replace(/\/\*[\s\S]*?\*\//g, "");

test("취소: lightgray", () => {
  equal(css(".button", "background-color"), "rgb(211, 211, 211)");
});

test("저장: royalblue", () => {
  equal(css(".primary", "background-color"), "rgb(65, 105, 225)", "저장 버튼을 선택하는 규칙들의 명시도를 비교하십시오.");
});

test("삭제: crimson", () => {
  equal(css(".danger", "background-color"), "rgb(220, 20, 60)", "삭제 버튼을 선택하는 규칙들의 명시도를 비교하십시오.");
});

test("세 버튼의 안쪽 여백은 그대로다", () => {
  equal($$(".button").map((el) => css(el, "padding")), ["8px 16px", "8px 16px", "8px 16px"]);
});

test("!important와 id 선택자를 쓰지 않는다", () => {
  ok(!/!\s*important/.test(plain), "아직 !important가 남아 있습니다.");
  ok(!plain.replace(/\{[^}]*\}/g, "").includes("#"), "아직 id 선택자가 남아 있습니다.");
});
`,
    hints: [
      "저장 버튼의 배경색을 정하는 규칙은 `#editor .button`과 `.primary` 두 개입니다. 두 선택자의 명시도를 id, 클래스, 태그 이름의 개수로 계산해 비교합니다. `!important`가 붙은 선언은 명시도와 관계없이 우선 적용된다는 점도 확인합니다.",
      "`!important`만 지우면 여전히 회색입니다. `#editor .button`의 명시도(1-1-0)가 `.primary`(0-1-0)보다 높기 때문입니다. 선택자에서 id도 없애 명시도를 낮추어야 합니다.",
      "첫 규칙의 선택자를 `.button`으로 바꾸고 `!important`를 지웁니다. 세 선택자의 명시도가 모두 0-1-0이 되므로 뒤에 작성한 `.primary`와 `.danger`가 적용됩니다.",
    ],
    solution: css`
.button {
  padding: 8px 16px;
  border: 0;
  background-color: lightgray;
}

.primary {
  background-color: royalblue;
  color: white;
}

.danger {
  background-color: crimson;
  color: white;
}
`,
  },
]);
