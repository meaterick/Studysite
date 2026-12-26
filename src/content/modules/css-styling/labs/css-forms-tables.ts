import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "손가락으로 누르기 쉬운 가입 폼",
    prompt: md`
가입 폼에 CSS를 작성해 글꼴, 크기, 간격, 테두리, 오류 표시를 정합니다. HTML은 이미 작성되어 있습니다. 레이블, 입력 칸, 오류 문장(\`.error\`)을 묶은 \`<div class="field">\`가 두 개 있고, 그 아래에 버튼이 있습니다.

**규칙**

1. **글꼴**: 입력 칸과 버튼은 \`body\`와 같은 글꼴과 글자 크기를 사용합니다.
2. **높이**: 입력 칸과 버튼의 높이는 \`44px\` 이상입니다.
3. **간격**: 레이블과 입력 칸 사이는 \`6px\`이고, 묶음(\`.field\`)과 다음 묶음 사이는 \`16px\`입니다.
4. **테두리**: 입력 칸의 테두리는 두께가 \`1px\`인 실선(\`solid\`)입니다. 흰 배경과의 명도 대비가 3 이상인 색을 사용합니다.
5. **초점**: 입력 칸이 초점을 받으면(\`:focus-visible\`) 두께가 \`3px\`인 실선 \`outline\`이 보입니다.
6. **오류 문장**: 평소에는 보이지 않습니다. 잘못 입력한 칸(\`:user-invalid\`)이 있는 묶음에서만 보입니다.

**결과의 예**: 이메일 칸에 \`abc\`를 입력하고 다른 칸으로 이동하면 이메일 묶음의 오류 문장만 보입니다. 별명 묶음의 오류 문장은 보이지 않습니다.
`,
    starter: css`
body { font: 17px/1.5 sans-serif; margin: 16px; }

/* TODO: 입력 칸과 버튼의 글꼴과 최소 높이를 지정합니다. (규칙 1, 2) */

/* TODO: 레이블과 입력 칸의 간격, 묶음 사이의 간격을 지정합니다. (규칙 3) */
.field { }

/* TODO: 입력 칸의 테두리와 초점을 받았을 때의 outline을 지정합니다.
   (규칙 4, 5) */

/* TODO: 오류 문장을 숨기고, 잘못 입력한 칸이 있는 묶음에서만 표시합니다.
   (규칙 6) */
.error { color: #b91c1c; margin: 0; }
`,
    page: {
      html: html`
<form>
  <div class="field" id="f1">
    <label for="email">이메일</label>
    <input id="email" name="email" type="email" required>
    <p class="error">@를 포함한 이메일 주소를 입력한다.</p>
  </div>
  <div class="field" id="f2">
    <label for="nick">별명</label>
    <input id="nick" name="nick" required>
    <p class="error">별명을 입력한다.</p>
  </div>
  <button id="join">가입</button>
</form>
`,
    },
    tests: js`
${COLORS}
const controls = ["#email", "#nick", "#join"];

test("글꼴: 본문과 같다", () => {
  equal(controls.map((id) => css(id, "font-size")), ["17px", "17px", "17px"], "이메일 칸, 별명 칸, 버튼 순서로 나타낸 글자 크기입니다.");
  equal(controls.map((id) => css(id, "font-family")), controls.map(() => css("body", "font-family")), "이메일 칸, 별명 칸, 버튼 순서로 나타낸 글꼴입니다.");
});

test("높이: 44px 이상이다", () => {
  for (const id of controls) ok(box(id).height >= 44, id + "의 높이가 " + Math.round(box(id).height) + "px입니다.");
});

test("간격: 레이블과 입력 칸 사이는 6px, 묶음 사이는 16px", () => {
  near(box("#email").top - box("#f1 label").bottom, 6, 1, "레이블과 입력 칸 사이의 거리(px)입니다.");
  near(box("#f2").top - box("#f1").bottom, 16, 1, "두 묶음 사이의 거리(px)입니다.");
});

test("테두리: 1px 실선이고 배경과 구분된다", () => {
  equal([css("#email", "border-top-width"), css("#email", "border-top-style")], ["1px", "solid"]);
  const ratio = contrast(css("#email", "border-top-color"), "white");
  ok(ratio >= 3, "테두리와 흰 배경의 명도 대비가 " + ratio + "입니다. 3 이상이어야 합니다.");
});

test("초점: 3px 실선 outline이 보인다", async () => {
  await pretend(":focus-visible", "#email");
  equal([css("#email", "outline-style"), css("#email", "outline-width")], ["solid", "3px"], "초점을 받은 이메일 칸의 outline 종류와 두께입니다.");
});

test("오류 문장: 평소에는 보이지 않는다", () => {
  equal([visible("#f1 .error"), visible("#f2 .error")], [false, false], "이메일, 별명 순서로 오류 문장이 보이면 true입니다.");
});

test("오류 문장: 잘못 입력한 칸의 묶음에서만 보인다", async () => {
  await pretend(":user-invalid", "#email");
  equal([visible("#f1 .error"), visible("#f2 .error")], [true, false], "이메일을 잘못 입력한 뒤, 이메일, 별명 순서로 오류 문장이 보이면 true입니다.");
});
`,
    hints: [
      "규칙 1부터 차례로 하나씩 작성합니다. 먼저 `button, input`으로 두 종류의 요소를 함께 선택해 글꼴과 최소 높이를 지정합니다. 그다음 `.field`에 `display: grid`와 `gap`을 지정하면 레이블과 입력 칸의 간격이 정해집니다. 묶음 사이의 간격은 `.field`의 `margin-bottom`으로 지정합니다. 테두리, 초점, 오류 문장은 그 뒤에 작성합니다.",
      "입력 칸은 인라인 요소처럼 한 줄 안에 배치됩니다. `.field`를 Grid로 바꾸지 않고 `margin`만 지정하면 줄 높이가 더해져 간격이 `6px`과 달라질 수 있습니다. 오류 문장은 입력 칸이 아니므로 `.error:user-invalid`로는 선택할 수 없습니다. `:has()`로 잘못 입력한 칸을 포함한 묶음을 먼저 선택하고, 그 안의 `.error`를 표시합니다.",
      "글꼴과 높이는 `button, input { font: inherit; min-height: 44px; }`로 지정합니다. 간격은 `.field { display: grid; gap: 6px; margin-bottom: 16px; }`로 지정합니다. 테두리는 `input { border: 1px solid #767676; }`입니다. 초점은 `input:focus-visible { outline: 3px solid #1d4ed8; }`입니다. 오류 문장은 `.error`에 `display: none`을 추가해 숨깁니다. 그리고 `.field:has(:user-invalid) .error { display: block; }`로 표시합니다.",
    ],
    solution: css`
body { font: 17px/1.5 sans-serif; margin: 16px; }

button, input { font: inherit; min-height: 44px; }

.field { display: grid; gap: 6px; margin-bottom: 16px; }

input { padding: 0 12px; border: 1px solid #767676; border-radius: 8px; }
input:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 1px; }

.error { color: #b91c1c; margin: 0; display: none; }
.field:has(:user-invalid) .error { display: block; }
.field :user-invalid { border-color: #b91c1c; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "머리 행이 고정되는 긴 표",
    prompt: md`
여덟 달의 방문자 수를 나타낸 표에 CSS를 작성합니다. 표는 스크롤 영역(\`<div class="scroll">\`) 안에 있습니다. 스크롤해도 머리 행이 계속 보이게 하고, 행과 수를 구분하기 쉽게 만듭니다. HTML은 이미 작성되어 있습니다.

**규칙**

1. **스크롤 영역**: \`.scroll\`의 높이는 \`200px\`을 넘지 않고, 내용이 넘치면 영역 안에서 스크롤합니다. 표가 짧으면 표의 높이만큼만 차지합니다.
2. **머리 행의 위치**: 스크롤해도 머리 셀(\`thead th\`)이 영역의 위쪽 끝에 고정됩니다.
3. **머리 행의 배경**: 스크롤해서 올라온 행의 텍스트가 함께 보이지 않도록 불투명한 배경색을 지정합니다.
4. **머리 행의 선**: 머리 아래의 선은 \`border\`가 아니라 \`box-shadow\`로 그립니다.
5. **줄무늬**: 본문(\`tbody\`)의 짝수 번째 행에만 배경색 \`whitesmoke\`를 지정합니다.
6. **수**: \`.num\`은 문장이 끝나는 쪽(\`end\`)으로 정렬하고, 모든 숫자의 너비를 같게 합니다.

**결과의 예**: 영역 안에서 아래로 \`120px\`만큼 스크롤하면 1월 행은 위로 올라가 보이지 않습니다. '달'과 '방문자'가 있는 머리 행은 영역의 위쪽 끝에 그대로 보입니다.
`,
    starter: css`
body { margin: 0; font: 16px/1.5 sans-serif; }
table { border-collapse: collapse; width: 100%; }
th, td { padding: 8px 12px; text-align: start; }

/* TODO: 스크롤 영역의 최대 높이와 스크롤을 지정합니다. (규칙 1) */
.scroll { }

/* TODO: 머리 셀을 고정하고 배경색과 아래쪽 선을 지정합니다.
   (규칙 2, 3, 4) */

/* TODO: 짝수 행의 배경색과 수의 정렬을 지정합니다. (규칙 5, 6) */
`,
    page: {
      html: html`
<div class="scroll" tabindex="0" role="region" aria-label="월별 방문 기록">
  <table>
    <thead><tr><th scope="col">달</th><th scope="col" class="num">방문자</th></tr></thead>
    <tbody>
      <tr><th scope="row">1월</th><td class="num">1,204</td></tr>
      <tr><th scope="row">2월</th><td class="num">980</td></tr>
      <tr><th scope="row">3월</th><td class="num">2,311</td></tr>
      <tr><th scope="row">4월</th><td class="num">1,875</td></tr>
      <tr><th scope="row">5월</th><td class="num">2,040</td></tr>
      <tr><th scope="row">6월</th><td class="num">1,663</td></tr>
      <tr><th scope="row">7월</th><td class="num">1,390</td></tr>
      <tr><th scope="row">8월</th><td class="num">1,102</td></tr>
    </tbody>
  </table>
</div>
<p id="after">출처: 방문 기록</p>
`,
    },
    tests: js`
${COLORS}

test("스크롤 영역: 200px까지만 커지고 안에서 스크롤한다", () => {
  const scroll = $(".scroll");
  ok(box(".scroll").height <= 202, "스크롤 영역의 높이가 " + Math.round(box(".scroll").height) + "px입니다.");
  ok(["auto", "scroll"].includes(css(".scroll", "overflow-y")) && scroll.scrollHeight > scroll.clientHeight, "넘친 행을 영역 안에서 스크롤할 수 있어야 합니다.");
});

test("스크롤 영역: 표가 짧으면 표의 높이만큼만 차지한다", () => {
  $$("tbody tr").slice(1).forEach((tr) => tr.remove());
  ok(box(".scroll").height < 120, "행이 하나일 때 스크롤 영역의 높이가 " + Math.round(box(".scroll").height) + "px입니다. height로 높이를 고정하지 말고 최대 높이만 제한합니다.");
});

test("머리 행: 스크롤해도 영역의 위쪽 끝에 고정된다", async () => {
  $(".scroll").scrollTop = 120;
  await wait(30);
  near(box("thead th").top, box(".scroll").top, 2, "120px을 스크롤한 뒤 머리 행의 위쪽 위치입니다. 영역의 위쪽 끝과 같아야 합니다.");
  ok(box("tbody th").top < box(".scroll").top, "본문의 첫 행은 스크롤한 만큼 위로 올라가야 합니다.");
});

test("머리 행: 아래로 지나가는 텍스트가 비치지 않는다", () => {
  const color = css("thead th", "background-color");
  ok(color !== "rgba(0, 0, 0, 0)" && !/\/ 0?\.\d+\)$|, 0?\.\d+\)$/.test(color), "머리 셀에 불투명한 배경색이 필요합니다. 지금 값: " + color);
});

test("머리 아래의 선: 머리 셀과 함께 고정된다", () => {
  ok(css("thead th", "box-shadow") !== "none", "box-shadow로 선을 그립니다. 합쳐진 테두리는 머리 셀과 함께 고정되지 않습니다.");
});

test("줄무늬: 짝수 행에만 배경색이 있다", () => {
  const filled = $$("tbody tr").map((tr, i) => getComputedStyle(tr).backgroundColor === "rgba(0, 0, 0, 0)" ? null : i + 1).filter(Boolean);
  equal(filled, [2, 4, 6, 8], "배경색이 있는 행의 번호입니다.");
  sameColor(getComputedStyle($$("tbody tr")[1]).backgroundColor, "whitesmoke", "짝수 행의 배경색입니다.");
});

test("수: 끝 쪽으로 정렬하고 숫자의 너비가 같다", () => {
  ok(["end", "right"].includes(css("tbody .num", "text-align")), "본문의 수를 끝 쪽으로 정렬합니다. 지금 값: " + css("tbody .num", "text-align"));
  ok(["end", "right"].includes(css("thead .num", "text-align")), "머리 행의 '방문자'도 수와 같은 쪽으로 정렬합니다.");
  ok(css("tbody .num", "font-variant-numeric").includes("tabular-nums"), "숫자의 너비를 같게 하는 선언이 없습니다.");
});
`,
    hints: [
      "스크롤 영역, 머리 행, 줄무늬, 수의 순서로 작성합니다. 먼저 `.scroll`의 최대 높이를 제한하고 넘친 내용을 스크롤하게 합니다. 영역 안에서 스크롤이 되어야 머리 행이 고정되는지 확인할 수 있습니다. 머리 셀에는 배치 방식, 고정할 위치, 배경색, 아래쪽 선을 정하는 네 선언이 필요합니다.",
      "`position: sticky`만 지정하면 고정할 위치가 없어 동작하지 않습니다. `top`도 함께 지정합니다. 영역의 높이는 `height`가 아니라 `max-height`로 제한합니다. `height`를 사용하면 표가 짧을 때 아래에 빈 공간이 생깁니다. 정렬은 `td`가 아니라 `.num`에 지정해야 머리 행의 '방문자'에도 적용됩니다.",
      "스크롤 영역은 `.scroll { max-height: 200px; overflow: auto; }`입니다. 머리 셀은 `thead th`로 선택해 `position: sticky; top: 0;`과 `background: white;`를 지정합니다. 선은 같은 규칙에 `box-shadow: inset 0 -2px gray;`로 추가합니다. 짝수 행은 `tbody tr:nth-child(even) { background: whitesmoke; }`입니다. 수는 `.num { text-align: end; font-variant-numeric: tabular-nums; }`입니다.",
    ],
    solution: css`
body { margin: 0; font: 16px/1.5 sans-serif; }
table { border-collapse: collapse; width: 100%; }
th, td { padding: 8px 12px; text-align: start; }

.scroll { max-height: 200px; overflow: auto; }

thead th { position: sticky; top: 0; background: white; box-shadow: inset 0 -2px gray; }

tbody tr:nth-child(even) { background: whitesmoke; }
.num { text-align: end; font-variant-numeric: tabular-nums; }
`,
  },
]);
