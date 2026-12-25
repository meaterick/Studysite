import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "손가락으로 쓰기 좋은 폼",
    prompt: md`
브라우저의 기본 모양이 남아 있는 가입 폼을 다듬습니다.

- 입력 칸과 버튼은 \`body\`의 글꼴과 크기를 그대로 씁니다.
- 입력 칸과 버튼의 높이는 \`44px\` 이상입니다.
- 이름표와 칸의 간격은 \`6px\`, 칸과 다음 묶음(\`.field\`)의 간격은 그보다 넓은 \`16px\`입니다.
- 입력 칸의 테두리는 \`1px\`이고 흰 바탕과의 대비가 3 이상입니다. 초점을 받으면 \`3px\` 테두리(\`outline\`)가 보입니다.
- 오류 글(\`.error\`)은 평소에 보이지 않다가 잘못 적은 칸(\`:user-invalid\`)의 묶음에서만 보입니다.
`,
    starter: css`
body { font: 17px/1.5 sans-serif; margin: 16px; }

/* TODO: 글꼴과 높이를 맞춥니다. */

/* TODO: 이름표, 칸, 묶음의 간격을 정합니다. */
.field { }

/* TODO: 테두리와 초점을 정합니다. */

/* TODO: 필요할 때만 보입니다. */
.error { color: #b91c1c; margin: 0; }
`,
    page: {
      html: html`
<form>
  <div class="field" id="f1">
    <label for="email">이메일</label>
    <input id="email" name="email" type="email" required>
    <p class="error">메일 주소를 @까지 적는다.</p>
  </div>
  <div class="field" id="f2">
    <label for="nick">별명</label>
    <input id="nick" name="nick" required>
    <p class="error">별명을 적는다.</p>
  </div>
  <button id="join">가입</button>
</form>
`,
    },
    tests: js`
${COLORS}
const controls = ["#email", "#nick", "#join"];

test("글꼴: 본문과 같다", () => {
  equal(controls.map((id) => css(id, "font-size")), ["17px", "17px", "17px"], "차례로 이메일, 별명, 버튼의 글자 크기입니다.");
  equal(controls.map((id) => css(id, "font-family")), controls.map(() => css("body", "font-family")), "차례로 이메일, 별명, 버튼의 글꼴입니다.");
});

test("높이: 44px 이상이다", () => {
  for (const id of controls) ok(box(id).height >= 44, id + "의 높이가 " + Math.round(box(id).height) + "px입니다.");
});

test("간격: 이름표와 칸은 6px, 묶음끼리는 16px", () => {
  near(box("#email").top - box("#f1 label").bottom, 6, 1, "이름표와 입력 칸 사이의 거리(px)입니다.");
  near(box("#f2").top - box("#f1").bottom, 16, 1, "두 묶음 사이의 거리(px)입니다.");
});

test("테두리: 1px이고 바탕과 구분된다", () => {
  equal([css("#email", "border-top-width"), css("#email", "border-top-style")], ["1px", "solid"]);
  const ratio = contrast(css("#email", "border-top-color"), "white");
  ok(ratio >= 3, "테두리와 흰 바탕의 명도 대비가 " + ratio + "입니다. 3 이상이어야 합니다.");
});

test("초점: 3px 테두리가 보인다", async () => {
  await pretend(":focus-visible", "#email");
  equal([css("#email", "outline-style"), css("#email", "outline-width")], ["solid", "3px"], "초점을 받은 칸의 outline 종류와 두께입니다.");
});

test("오류 글: 평소에는 보이지 않는다", () => {
  equal([visible("#f1 .error"), visible("#f2 .error")], [false, false], "두 오류 글이 보이는지");
});

test("오류 글: 잘못 적은 칸의 묶음에서만 보인다", async () => {
  await pretend(":user-invalid", "#email");
  equal([visible("#f1 .error"), visible("#f2 .error")], [true, false], "이메일을 잘못 적었을 때 차례로 두 오류 글이 보이는지");
});
`,
    hints: [
      "여섯 가지를 위에서부터 하나씩 맞춥니다. 묶음 안의 간격은 `.field`를 격자로 만들고 `gap`을 주면 한 번에 정해집니다.",
      "입력 칸은 인라인 요소라 `margin`으로 간격을 맞추면 글자 줄의 높이가 더해집니다. 오류 글은 `:has()`로 묶음의 안쪽 상태를 보고 켭니다.",
      "`button, input { font: inherit; min-height: 44px; }`, `.field { display: grid; gap: 6px; margin-bottom: 16px; }`, `input { border: 1px solid #767676; }`, `.error { display: none; }`, `.field:has(:user-invalid) .error { display: block; }`를 씁니다.",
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
    title: "머리가 남는 긴 표",
    prompt: md`
열두 달의 방문 기록입니다. 상자(\`.scroll\`)의 높이는 \`200px\`까지이고 넘치면 상자 안에서 스크롤합니다.

- 스크롤해도 머리(\`thead th\`)가 상자의 위에 남습니다. 아래로 지나가는 글이 비치지 않습니다.
- 머리 아래에 남는 선은 자리를 차지하지 않는 \`box-shadow\`로 그립니다.
- 본문의 짝수 행은 바탕을 \`whitesmoke\`로 칠합니다.
- 수(\`.num\`)는 글이 끝나는 쪽으로 맞추고 숫자의 너비를 같게 합니다.
`,
    starter: css`
body { margin: 0; font: 16px/1.5 sans-serif; }
table { border-collapse: collapse; width: 100%; }
th, td { padding: 8px 12px; text-align: start; }

/* TODO: 상자의 높이와 스크롤 */
.scroll { }

/* TODO: 남아 있는 머리 */

/* TODO: 줄무늬와 수 */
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

test("상자: 200px까지만 커지고 안에서 스크롤한다", () => {
  const scroll = $(".scroll");
  ok(box(".scroll").height <= 202, "상자의 높이가 " + Math.round(box(".scroll").height) + "px입니다.");
  ok(["auto", "scroll"].includes(css(".scroll", "overflow-y")) && scroll.scrollHeight > scroll.clientHeight, "넘친 행을 상자 안에서 스크롤할 수 있어야 합니다.");
});

test("상자: 표가 짧으면 표만큼만 차지한다", () => {
  $$("tbody tr").slice(1).forEach((tr) => tr.remove());
  ok(box(".scroll").height < 120, "행이 하나일 때 상자의 높이가 " + Math.round(box(".scroll").height) + "px입니다. 높이를 고정하지 않습니다.");
});

test("머리: 스크롤해도 상자의 위에 남는다", async () => {
  $(".scroll").scrollTop = 120;
  await wait(30);
  near(box("thead th").top, box(".scroll").top, 2, "120px을 스크롤한 뒤 머리의 위쪽 위치입니다. 상자의 위쪽과 같아야 합니다.");
  ok(box("tbody th").top < box(".scroll").top, "첫 행은 위로 올라가야 합니다.");
});

test("머리: 아래로 지나가는 글이 비치지 않는다", () => {
  const color = css("thead th", "background-color");
  ok(color !== "rgba(0, 0, 0, 0)" && !/\/ 0?\.\d+\)$|, 0?\.\d+\)$/.test(color), "머리 칸에 불투명한 바탕색이 필요합니다. 지금 값: " + color);
});

test("머리 아래의 선: 칸과 함께 남는다", () => {
  ok(css("thead th", "box-shadow") !== "none", "box-shadow로 선을 그립니다. 합쳐진 테두리는 머리와 함께 남지 않습니다.");
});

test("짝수 행만 바탕이 있다", () => {
  const filled = $$("tbody tr").map((tr, i) => getComputedStyle(tr).backgroundColor === "rgba(0, 0, 0, 0)" ? null : i + 1).filter(Boolean);
  equal(filled, [2, 4, 6, 8], "바탕이 칠해진 행의 순서입니다.");
  sameColor(getComputedStyle($$("tbody tr")[1]).backgroundColor, "whitesmoke", "짝수 행의 바탕입니다.");
});

test("수: 끝으로 맞추고 숫자의 너비가 같다", () => {
  ok(["end", "right"].includes(css("tbody .num", "text-align")), "수를 끝으로 맞춥니다. 지금 값: " + css("tbody .num", "text-align"));
  ok(["end", "right"].includes(css("thead .num", "text-align")), "머리의 '방문자'도 수와 같은 쪽으로 맞춥니다.");
  ok(css("tbody .num", "font-variant-numeric").includes("tabular-nums"), "숫자의 너비를 같게 하는 선언이 없습니다.");
});
`,
    hints: [
      "상자, 머리, 줄무늬, 수의 순서로 풉니다. 머리는 네 선언이 함께 있어야 제대로 보입니다.",
      "`position: sticky`만 적으면 머물 자리가 정해지지 않습니다. 상자는 `height`가 아니라 `max-height`로 막아야 짧은 표에서 빈자리가 생기지 않습니다.",
      "`.scroll { max-height: 200px; overflow: auto; }`, `thead th { position: sticky; top: 0; background: white; box-shadow: inset 0 -2px gray; }`, `tbody tr:nth-child(even)`, `.num { text-align: end; font-variant-numeric: tabular-nums; }`입니다.",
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
