import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-forms-tables";

export default defineLesson({
  id: "css-forms-tables",
  title: "폼과 표 꾸미기",
  tier: "supplement",
  requires: ["css-states-pseudo", "css-variables-calc", "html-form-inputs", "html-tables"],
  goal: "입력 칸을 본문의 글꼴에 맞추고 초점과 오류를 드러내며, 스크롤해도 머리가 남는 표를 만든다.",
  why: "폼과 표는 브라우저가 정한 모양이 남아 있어 손대지 않으면 다른 부분과 어울리지 않는다. 글자가 작으면 휴대폰이 화면을 멋대로 확대하고, 머리가 사라진 긴 표는 무엇을 나타내는 수인지 알 수 없다.",
  body: md`
### 입력 칸은 글꼴을 물려받지 않는다

브라우저는 \`<input>\`, \`<select>\`, \`<button>\`에 13.3 px짜리 다른 글꼴을 정해 둔다. \`body\`의 글꼴을 바꾸어도 그대로인 까닭이다. 한 줄로 되돌린다.

\`\`\`css
button, input, select, textarea { font: inherit; }
\`\`\`

아이폰의 Safari는 글자가 16 px보다 작은 입력 칸을 누르면 화면을 확대한다. \`font: inherit\`로 16 px 이상을 물려주면 확대되지 않는다.

### 누르기 쉬운 크기와 간격

\`\`\`html-run
<style>
  .field { display: grid; gap: 6px; margin-bottom: 16px; max-width: 320px; }
  .field input {
    font: inherit;
    min-height: 44px;
    padding: 0 12px;
    border: 1px solid #767676;
    border-radius: 8px;
  }
  .field input:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 1px; }
  .help { font-size: 14px; color: #595959; margin: 0; }
</style>

<div class="field">
  <label for="nick">별명</label>
  <input id="nick" aria-describedby="nick-help">
  <p class="help" id="nick-help">2~10자로 적는다.</p>
</div>
\`\`\`

- 손가락으로 누르는 칸은 높이 44 px 안팎이 편하다. 웹 접근성 지침의 최소 크기는 가로세로 24 px이다.
- 이름표와 칸의 간격(6 px)을 칸과 다음 이름표의 간격(16 px)보다 좁게 해 어느 칸의 이름인지 드러낸다.
- 테두리는 바탕과 3 대 1 이상의 대비가 필요하다. 연한 회색 테두리는 칸이 있는지 알아보기 어렵다.

### 체크박스의 색은 한 줄로

\`accent-color\`는 체크박스, 라디오 단추, 슬라이더의 색만 바꾼다. 모양과 키보드 동작, 낭독기의 읽기는 그대로다.

\`\`\`css
:root { accent-color: #1d4ed8; }
\`\`\`

\`appearance: none\`으로 원래 모양을 지우고 새로 그리면 켜짐, 꺼짐, 초점, 누를 수 없음을 모두 직접 그려야 한다. 색만 맞추려면 쓰지 않는다.

### 오류를 드러내기

\`\`\`css
.error { display: none; color: #b91c1c; }
.field:has(:user-invalid) .error { display: block; }
.field :user-invalid { border-color: #b91c1c; }
\`\`\`

테두리의 색과 함께 **글로도** 알린다. \`:user-invalid\`를 쓰므로 아직 적지 않은 칸은 붉게 보이지 않는다.

### 표: 선과 줄무늬, 남는 머리

\`\`\`html-run
<style>
  .scroll { max-height: 130px; overflow: auto; border: 1px solid silver; }
  table { border-collapse: collapse; width: 100%; }
  th, td { padding: 8px 12px; text-align: start; }
  thead th { position: sticky; top: 0; background: white; box-shadow: inset 0 -2px gray; }
  tbody tr:nth-child(even) { background: whitesmoke; }
  .num { text-align: end; font-variant-numeric: tabular-nums; }
</style>

<div class="scroll" tabindex="0" role="region" aria-label="월별 방문자">
  <table>
    <thead><tr><th scope="col">달</th><th scope="col" class="num">방문자</th></tr></thead>
    <tbody>
      <tr><th scope="row">1월</th><td class="num">1,204</td></tr>
      <tr><th scope="row">2월</th><td class="num">980</td></tr>
      <tr><th scope="row">3월</th><td class="num">2,311</td></tr>
      <tr><th scope="row">4월</th><td class="num">1,875</td></tr>
    </tbody>
  </table>
</div>
\`\`\`

상자를 스크롤하면 머리가 위에 남는다. \`position: sticky\`는 평소에는 제자리에 있다가, 스크롤로 사라지려 할 때 \`top\`에서 정한 자리에 머문다.

- **바탕색이 있어야 한다.** 투명하면 아래로 지나가는 글과 겹쳐 보인다.
- 머리의 아래 선은 \`border\`가 아니라 \`box-shadow\`로 그린다. \`border-collapse: collapse\`에서는 테두리가 표에 속해 있어 머리만 남고 선은 함께 올라가 버린다.
- \`text-align: start\`는 글이 시작하는 쪽이다. 한국어와 영어에서는 왼쪽, 아랍어에서는 오른쪽이 된다.

:::warn 흔한 오해: th에 sticky를 주면 언제나 화면 위에 남는다
머무는 기준은 화면이 아니라 **스크롤되는 가장 가까운 조상**이다. 표를 감싼 상자에 \`overflow: auto\`가 있으면 그 상자 안에서만 머문다. 상자의 높이를 제한하지 않아 상자 안에서 스크롤이 생기지 않으면, 페이지를 내려도 머리는 남지 않는다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "긴 표의 머리에 `position: sticky; top: 0;`을 주었다. 스크롤하자 머리는 남았지만 아래 행의 글과 겹쳐 읽을 수 없고, 머리 아래의 선이 사라졌다. 두 문제의 까닭과 고치는 방법을 쓰라.",
      answer: md`
- **글이 겹치는 문제**: 머리 칸의 바탕이 투명해서 아래로 지나가는 행이 비친다. \`background: white\`처럼 바탕색을 준다.
- **선이 사라지는 문제**: \`border-collapse: collapse\`이면 이웃한 칸이 테두리를 함께 쓰고 그 선은 머리 칸이 아니라 표의 자리에 그려진다. 그래서 머리와 함께 머물지 않는다. 칸에 속한 \`box-shadow: inset 0 -1px gray\`로 선을 그린다.
`,
      keyPoints: [
        "머리 칸의 바탕이 투명하다는 까닭과 바탕색을 썼다.",
        "합쳐진 테두리가 칸을 따라 움직이지 않는다고 썼다.",
        "`box-shadow`로 선을 그린다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`body { font: 17px sans-serif; }`인데 입력 칸의 글자가 작다. 고치는 가장 짧은 방법은?",
      choices: ["`input { font: inherit; }`", "`body { font: 17px sans-serif !important; }`", "`input { zoom: 1.3; }`", "`input { accent-color: black; }`"],
      answer: 0,
      explanation: "브라우저가 입력 칸에 글꼴을 직접 정해 두어 상속이 일어나지 않는다. `inherit`를 적으면 부모의 값을 물려받는다. `body`의 `!important`는 `body`에만 맞고 입력 칸의 규칙과 비교되지 않는다.",
    },
    {
      key: "c2",
      question: "체크박스의 색만 사이트의 색으로 바꾸려 한다. 알맞은 방법은?",
      choices: ["`background-color`", "`appearance: none`과 배경 그림", "`accent-color`", "`filter: hue-rotate(90deg)`"],
      answer: 2,
      explanation: "`accent-color`는 색만 바꾸고 켜짐과 초점의 모양은 브라우저가 그린다. 체크박스에 `background-color`를 주어도 보통 변하지 않고, `appearance: none`은 모든 상태를 직접 그려야 한다.",
    },
    {
      key: "c3",
      question: "`th { position: sticky; }`를 주었는데 스크롤하면 머리가 함께 올라간다. 빠진 것은?",
      choices: ["`z-index: 1`", "`top: 0`", "`display: block`", "`width: 100%`"],
      answer: 1,
      explanation: "머물 자리를 `top` 같은 속성으로 정해야 동작한다. 정하지 않으면 `relative`처럼 제자리에 있다. `z-index`는 겹칠 때의 순서만 정한다.",
    },
    {
      key: "c4",
      question: "입력 칸의 테두리로 알맞지 않은 색은? 바탕은 흰색이다.",
      choices: ["`#767676`(대비 4.54)", "`#1d4ed8`(대비 6.70)", "`#8c8c8c`(대비 3.36)", "`#dddddd`(대비 1.36)"],
      answer: 3,
      explanation: "칸의 경계는 바탕과 3 이상의 대비가 있어야 알아볼 수 있다. `#dddddd`는 1.36이라 시력이 약하거나 화면이 밝은 곳에서는 칸이 보이지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 웹 폼 스타일링", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Styling_web_forms", note: "글꼴과 크기를 맞추는 방법" },
    { title: "MDN · accent-color", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/accent-color", note: "바꿀 수 있는 입력 칸의 종류 (영문)" },
    { title: "WCAG 2.2 · Target Size (Minimum)", url: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html", note: "누르는 칸의 최소 크기 (영문)" },
  ],
});
