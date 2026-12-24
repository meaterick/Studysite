import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "필요한 항목만 고르기",
    prompt: md`
할 일 목록의 모양을 정합니다. HTML은 고치지 않고 선택자로 알맞은 요소만 고릅니다.

- 끝낸 일(\`done\`): 글자색 \`gray\`, 가운뎃줄(\`text-decoration: line-through\`)
- 급한 일(\`urgent\`) 가운데 **아직 끝내지 않은 것만**: 글자색 \`crimson\`
- 할 일 목록(\`.todo\`)의 첫 항목만: 굵은 글씨(\`font-weight: 700\`)
- 이메일 입력 칸만: 테두리 색 \`royalblue\`

아래쪽의 다른 목록(\`.memo\`)은 모양이 바뀌지 않아야 합니다.
`,
    starter: css`
/* TODO: 끝낸 일 */


/* TODO: 급한 일 가운데 끝내지 않은 것 */


/* TODO: 할 일 목록의 첫 항목 */


/* TODO: 이메일 입력 칸 */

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

test("끝낸 일: 회색 글자에 가운뎃줄", () => {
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

test("이메일 입력 칸: 이름 칸과 구별한다", () => {
  equal(css('input[type="email"]', "border-top-color"), BLUE, "이메일 칸의 테두리 색을 확인하십시오(royalblue = rgb(65, 105, 225)).");
  ok(css('input[type="text"]', "border-top-color") !== BLUE, "이름 입력 칸의 테두리까지 바뀌었습니다.");
});

test("다른 목록과 보통 항목은 그대로다", () => {
  for (const target of [item(1), ".memo li:first-child", ".memo li:last-child"]) {
    equal(css(target, "color"), "rgb(0, 0, 0)", target + "의 글자색이 바뀌었습니다.");
    equal(css(target, "text-decoration-line"), "none");
  }
  equal(css(".memo li:first-child", "font-weight"), "400", "메모 목록의 첫 항목까지 굵어졌습니다.");
});
`,
    hints: [
      "선택자마다 '맞아야 하는 요소'와 '맞으면 안 되는 요소'를 하나씩 정해 두고 씁니다. 메모 목록이 맞으면 안 되는 쪽입니다.",
      "`li:first-child`는 메모 목록의 첫 항목도 고릅니다. 앞에 `.todo`를 붙여 범위를 좁힙니다. 끝낸 일을 빼려면 `:not()`을 씁니다.",
      "선택자는 차례로 `.done`, `.urgent:not(.done)`, `.todo li:first-child`, `input[type=\"email\"]`입니다.",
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
    title: "!important 없이 이기기",
    prompt: md`
저장 버튼이 파란색이어야 하는데 회색으로 보입니다. 지난번에 급히 붙인 \`!important\` 때문에 삭제 버튼도 빨간색이 되지 않습니다. 선택자를 고쳐 다음과 같이 보이게 합니다.

| 버튼 | 배경색 |
| --- | --- |
| 취소(\`button\`) | \`lightgray\` |
| 저장(\`button primary\`) | \`royalblue\` |
| 삭제(\`button danger\`) | \`crimson\` |

- \`!important\`와 id 선택자(\`#\`)를 쓰지 않습니다.
- 버튼의 안쪽 여백 \`8px 16px\`은 세 버튼 모두 그대로여야 합니다.
`,
    starter: css`
/* TODO: 선택자와 선언을 고칩니다. */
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
  equal(css(".primary", "background-color"), "rgb(65, 105, 225)", "저장 버튼에 맞는 규칙들의 우선순위를 비교하십시오.");
});

test("삭제: crimson", () => {
  equal(css(".danger", "background-color"), "rgb(220, 20, 60)", "삭제 버튼에 맞는 규칙들의 우선순위를 비교하십시오.");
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
      "저장 버튼에 맞는 규칙은 두 개입니다. 두 선택자의 우선순위를 세 칸으로 셈해 봅니다.",
      "`!important`만 지우면 `#editor .button`(1-1-0)이 `.primary`(0-1-0)를 계속 이깁니다. 선택자도 함께 낮추어야 합니다.",
      "첫 규칙의 선택자를 `.button`으로 바꾸면 우선순위가 모두 0-1-0이 되고, 뒤에 적은 `.primary`와 `.danger`가 이깁니다.",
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
