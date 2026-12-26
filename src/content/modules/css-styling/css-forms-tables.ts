import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-forms-tables";

export default defineLesson({
  id: "css-forms-tables",
  title: "폼과 표 꾸미기",
  tier: "supplement",
  requires: ["css-states-pseudo", "css-variables-calc", "html-form-inputs", "html-tables"],
  goal: "입력 칸과 버튼에 본문의 글꼴을 적용하고, 누르기 쉬운 크기와 간격을 지정한다. 초점과 입력 오류를 분명하게 표시하고, 스크롤해도 머리 행이 계속 보이는 표를 만든다.",
  why: "회원 가입 화면의 입력 칸과 버튼, 수를 정리한 표에는 브라우저가 미리 정해 둔 모양이 있다. 그대로 두면 입력 칸의 글자 크기가 본문보다 작고, 스마트폰에서는 입력 칸을 누를 때 화면이 저절로 확대되기도 한다. 행이 많은 표를 아래로 스크롤하면 열의 이름이 있는 맨 위의 머리 행이 사라져, 각 수가 무엇을 나타내는지 알 수 없다. 이 레슨에서는 이런 문제를 CSS로 해결한다.",
  body: md`
### 폼 요소는 글꼴을 상속받지 않는다

**폼(form)**은 사용자가 값을 입력해 서버로 보내는 영역이다. 폼에서 값을 입력하거나 누르는 요소를 **폼 요소(form control)**라 한다. 입력 칸 \`<input>\`, 선택 목록 \`<select>\`, 여러 줄 입력 칸 \`<textarea>\`, 버튼 \`<button>\`이 폼 요소이다.

\`body\`에 글꼴과 글자 크기를 지정하면 문단이나 목록에는 그 값이 적용된다. 부모 요소에 지정한 CSS 값이 자식 요소에도 적용되는 **상속(inheritance)** 때문이다. 그런데 폼 요소의 글꼴과 글자 크기는 바뀌지 않는다. 브라우저가 폼 요소에 다른 글꼴과 13.3 px 정도의 글자 크기를 직접 지정해 두었고, 직접 지정된 값이 있으면 상속되는 값은 사용되지 않기 때문이다.

다음 규칙은 폼 요소가 부모 요소의 글꼴을 사용하게 한다.

\`\`\`css
button, input, select, textarea { font: inherit; }
\`\`\`

\`font\`는 글꼴, 글자 크기, 굵기, 줄 높이를 한꺼번에 지정하는 속성이다. 값 \`inherit\`는 부모 요소의 값을 그대로 사용하라는 뜻이다. 예를 들어 \`body\`에 \`font: 17px sans-serif\`를 지정했다면 입력 칸의 글자 크기는 13.3 px에서 17 px로 바뀐다.

글자 크기는 스마트폰의 화면 확대와도 관련이 있다. 아이폰의 웹 브라우저 Safari는 글자 크기가 16 px보다 작은 입력 칸을 누르면 화면을 확대한다. 본문의 글자 크기를 16 px 이상으로 지정하고 \`font: inherit\`를 적용하면 확대되지 않는다.

### 누르는 영역의 크기와 간격

손가락 끝은 마우스 포인터보다 넓다. 그래서 스마트폰에서 버튼이나 입력 칸이 작으면 옆의 요소를 잘못 누르기 쉽다. 누르거나 클릭했을 때 반응하는 부분의 가로와 세로 길이를 **누르는 영역의 크기(target size)**라 한다.

다음 코드는 레이블, 입력 칸, 도움말을 \`<div class="field">\` 하나로 묶고 모양을 지정한다. 결과에서 입력 칸의 높이를 확인하고, 입력 칸을 클릭했을 때 테두리 바깥에 파란 선이 나타나는지 확인한다.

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
  <p class="help" id="nick-help">2~10자로 입력한다.</p>
</div>
\`\`\`

이 코드에서 뜻을 확인할 부분은 다음과 같다.

| 코드 | 뜻 |
|---|---|
| \`display: grid; gap: 6px\` | 레이블, 입력 칸, 도움말을 위에서 아래로 배치하고 사이를 6 px씩 띄운다. |
| \`min-height: 44px\` | 높이를 44 px 이상으로 한다. 내용이 커지면 더 높아질 수 있다. |
| \`:focus-visible\` | 초점을 받은 요소 가운데 초점을 표시해야 하는 요소를 선택한다. 입력 칸은 클릭해서 초점을 받아도 선택된다. |
| \`outline\` | 테두리 바깥에 선을 그린다. \`border\`와 달리 요소의 크기와 배치를 바꾸지 않는다. |
| \`outline-offset: 1px\` | 테두리와 \`outline\` 사이를 1 px 띄운다. |
| \`aria-describedby="nick-help"\` | 스크린 리더가 입력 칸을 읽을 때 \`id\`가 \`nick-help\`인 도움말도 읽게 한다. |

크기, 간격, 색은 다음 기준으로 정한다.

- **크기**: 손가락으로 누르는 요소는 높이가 44 px 안팎이면 누르기 쉽다. 웹 콘텐츠 접근성 지침(WCAG) 2.2가 정한 최소 크기는 가로와 세로 각각 24 px이다.
- **간격**: 레이블과 입력 칸 사이(6 px)를 묶음과 다음 묶음 사이(16 px)보다 좁게 한다. 그래야 레이블이 위와 아래 가운데 어느 입력 칸의 이름인지 구분된다.
- **테두리의 색**: 배경과의 명도 대비가 3 대 1 이상이어야 한다. 흰 배경에서 \`#767676\`의 대비는 4.54이므로 충분하다. 연한 회색 \`#cccccc\`는 1.61이어서 입력 칸의 경계를 알아보기 어렵다.

### accent-color로 체크박스의 색 바꾸기

체크박스의 모양은 브라우저가 그린다. 그래서 \`background-color\`를 지정해도 보통 색이 바뀌지 않는다. **\`accent-color\`**는 체크박스, 라디오 버튼, 슬라이더(\`<input type="range">\`)에서 선택된 부분의 색을 지정하는 속성이다.

다음 규칙은 페이지 전체의 체크박스에 파란색을 지정한다. \`:root\`는 가장 바깥의 요소인 \`<html>\`을 선택한다. \`accent-color\`는 상속되므로 \`<html>\`에 한 번만 지정하면 된다.

\`\`\`css
:root { accent-color: #1d4ed8; }
\`\`\`

색만 바뀌고 모양, 키보드로 조작하는 방법, 스크린 리더가 읽는 내용은 그대로이다.

\`appearance: none\`은 브라우저가 그린 모양을 없애는 선언이다. 이 선언을 사용하면 선택된 상태, 선택되지 않은 상태, 초점을 받은 상태, 사용할 수 없는 상태의 모양을 모두 직접 작성해야 한다. 색만 바꿀 때는 \`accent-color\`를 사용한다.

### 입력 오류 표시하기

입력한 값이 조건에 맞지 않으면 어느 입력 칸이 왜 잘못되었는지 알려야 한다. 오류 문장을 HTML에 미리 작성해 숨겨 두고, 잘못 입력했을 때만 CSS로 표시할 수 있다.

다음 코드의 입력 칸에 \`abc\`를 입력하고 Tab 키를 누른다. 이메일 형식이 아니므로 테두리가 빨간색으로 바뀌고 오류 문장이 나타난다.

\`\`\`html-run
<style>
  .field { display: grid; gap: 6px; max-width: 320px; }
  .field input { font: inherit; min-height: 44px; border: 1px solid #767676; }
  .error { display: none; color: #b91c1c; margin: 0; }
  .field:has(:user-invalid) .error { display: block; }
  .field :user-invalid { border-color: #b91c1c; }
</style>

<div class="field">
  <label for="mail">이메일</label>
  <input id="mail" type="email" required>
  <p class="error">@를 포함한 이메일 주소를 입력한다.</p>
</div>
\`\`\`

\`:user-invalid\`는 사용자가 값을 입력하고 다른 곳으로 이동했거나 폼을 제출하려 한 뒤에, 값이 조건에 맞지 않는 입력 칸을 선택하는 의사 클래스이다. 그래서 아직 입력하지 않은 칸은 빨갛게 표시되지 않는다. 마지막 세 규칙은 다음 요소에 적용된다.

| 선택자 | 선택하는 요소 | 결과 |
|---|---|---|
| \`.error\` | 모든 오류 문장 | 보이지 않는다. |
| \`.field:has(:user-invalid) .error\` | 잘못 입력한 칸을 포함한 묶음의 오류 문장 | 보인다. |
| \`.field :user-invalid\` | 묶음 안에서 잘못 입력한 칸 | 테두리가 빨간색이 된다. |

둘째 선택자는 첫째 선택자보다 명시도가 높으므로 \`display: block\`이 우선 적용된다. 테두리의 색만 바꾸면 색을 구분하기 어려운 사람은 오류를 알 수 없다. 반드시 문장으로도 알린다.

### 스크롤해도 머리 행이 보이는 표

행이 많은 표는 높이를 제한한 영역에 넣고 그 안에서 스크롤하게 만들 수 있다. 이때 머리 행이 함께 올라가 사라지면 아래쪽의 수가 무엇을 나타내는지 알 수 없다. 다음 코드는 머리 행의 셀(\`thead th\`), 곧 머리 셀을 영역의 위쪽에 고정한다. 결과의 표를 아래로 스크롤하면서 '달'과 '방문자'가 계속 보이는지 확인한다.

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

먼저 표를 읽기 쉽게 만드는 선언을 살펴본다.

| 코드 | 뜻 |
|---|---|
| \`max-height: 130px\` | 높이를 130 px 이하로 제한한다. 표가 짧으면 표의 높이만큼만 차지한다. |
| \`overflow: auto\` | 내용이 영역보다 클 때 영역 안에서 스크롤할 수 있게 한다. |
| \`border-collapse: collapse\` | 이웃한 셀의 테두리를 하나로 합친다. |
| \`text-align: start\` | 문장이 시작하는 쪽으로 정렬한다. 한국어와 영어는 왼쪽, 아랍어는 오른쪽이다. |
| \`text-align: end\` | 문장이 끝나는 쪽으로 정렬한다. 한국어와 영어는 오른쪽이다. |
| \`font-variant-numeric: tabular-nums\` | 0부터 9까지 모든 숫자의 너비를 같게 한다. |
| \`tr:nth-child(even)\` | 짝수 번째 행을 선택한다. 배경색을 지정하면 행을 구분하기 쉽다. |

수를 오른쪽에 맞추고 숫자의 너비를 같게 하면 일의 자리와 십의 자리가 위아래로 맞는다. 그래서 수의 크기를 비교하기 쉽다.

HTML의 \`tabindex="0"\`은 Tab 키로 이 영역에 초점을 옮길 수 있게 한다. 그러면 마우스 없이 방향 키로 스크롤할 수 있다. \`role="region"\`과 \`aria-label\`은 스크린 리더에 이 영역의 이름을 알린다.

### position: sticky로 고정하기

\`position\`은 요소를 배치하는 방식을 지정하는 속성이다. 값이 **\`sticky\`**인 요소는 처음에는 원래 위치에 있다. 스크롤해서 영역 밖으로 사라질 위치가 되면 \`top\`에 지정한 위치에 고정된다. \`top: 0\`은 영역의 위쪽 끝에서 0 px 떨어진 위치이다.

다음 표는 아래로 스크롤한 거리에 따라 머리 행이 어디에 있는지 비교한 것이다.

| 스크롤한 거리 | \`sticky\`가 없을 때 | \`position: sticky; top: 0\`일 때 |
|---|---|---|
| 0 px | 영역의 위쪽 끝 | 영역의 위쪽 끝 |
| 50 px | 위쪽 끝보다 50 px 위(보이지 않음) | 영역의 위쪽 끝 |

\`top\`이나 \`bottom\` 같은 위치를 지정하지 않으면 \`sticky\`는 동작하지 않는다. 고정한 머리 행을 제대로 표시하려면 다음 두 가지도 필요하다.

- **배경색**: 셀의 배경은 따로 지정하지 않으면 투명하다. 머리 셀에 \`background: white\`를 지정하지 않으면 스크롤해서 올라온 행의 텍스트가 머리 셀의 텍스트와 겹쳐 보인다.
- **\`box-shadow\`로 그린 선**: \`border-collapse: collapse\`를 지정하면 테두리는 셀이 아니라 표에 속한다. 그래서 머리 셀의 \`border\`는 고정되지 않고 표와 함께 올라간다. \`box-shadow\`는 셀에 속하므로 셀과 함께 고정된다.

\`box-shadow: inset 0 -2px gray\`에서 \`inset\`은 그림자를 셀의 안쪽에 그리라는 뜻이다. \`0\`은 가로로, \`-2px\`은 세로로 옮기는 거리이다. 안쪽 그림자를 위로 2 px 옮기면 셀의 아래쪽에 두께 2 px인 선이 나타난다.

:::warn 흔한 오해: sticky를 지정하면 머리 행이 언제나 화면 위에 고정된다
고정되는 기준은 화면이 아니라 **스크롤할 수 있게 지정한 가장 가까운 조상 요소**이다. 그런 조상이 없을 때만 화면이 기준이 된다. 표를 감싼 영역에 \`overflow: auto\`가 있으면 그 영역 안에서만 고정된다. 영역의 높이를 제한하지 않으면 영역 안에서 스크롤할 내용이 없다. 이때 페이지를 스크롤하면 머리 행은 고정되지 않고 표와 함께 올라간다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "높이를 제한한 스크롤 영역에 긴 표를 넣었다. 표에는 `border-collapse: collapse`를 지정했다. 머리 셀에는 `position: sticky; top: 0; border-bottom: 2px solid gray;`를 지정했다. 아래로 스크롤하자 머리 행은 고정되었지만 두 가지 문제가 생겼다. 첫째, 머리 행의 텍스트가 스크롤해서 올라온 행의 텍스트와 겹쳐 읽을 수 없다. 둘째, 머리 아래의 선이 사라졌다. 두 문제의 이유와 고치는 방법을 각각 설명하라.",
      answer: md`
- **텍스트가 겹치는 문제**: 머리 셀의 배경이 투명하므로, 스크롤해서 올라온 행의 텍스트가 함께 보인다. 머리 셀에 \`background: white\`처럼 불투명한 배경색을 지정한다.
- **선이 사라지는 문제**: \`border-collapse: collapse\`를 지정하면 이웃한 셀의 테두리가 하나로 합쳐지고, 합쳐진 테두리는 셀이 아니라 표에 속한다. 그래서 머리 셀은 고정되어도 선은 표와 함께 올라간다. \`border-bottom\` 대신 셀에 속하는 \`box-shadow: inset 0 -2px gray\`로 선을 그린다.
`,
      keyPoints: [
        "머리 셀의 배경이 투명하다는 이유와 배경색을 지정하는 방법을 모두 썼다.",
        "합쳐진 테두리는 셀이 아니라 표에 속하므로 머리 셀과 함께 고정되지 않는다고 썼다.",
        "`border` 대신 `box-shadow`로 선을 그린다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`body { font: 17px sans-serif; }`를 지정했지만 `<input>`의 글자 크기는 여전히 본문보다 작다. 입력 칸이 본문과 같은 글꼴과 글자 크기를 사용하게 하는 규칙은?",
      choices: ["`input { font: inherit; }`", "`body { font: 17px sans-serif !important; }`", "`input { zoom: 1.3; }`", "`input { accent-color: black; }`"],
      answer: 0,
      explanation: "브라우저가 입력 칸에 글꼴과 글자 크기를 직접 지정해 두었으므로 `body`의 값이 상속되지 않는다. `font: inherit`를 지정하면 부모 요소의 값을 사용한다. `body`에 붙인 `!important`는 `body`에 적용되는 규칙끼리 비교할 때만 효과가 있어 입력 칸은 바뀌지 않는다. `zoom`은 여백과 테두리까지 함께 확대할 뿐 글꼴을 본문과 같게 하지 않는다. `accent-color`는 체크박스 같은 요소의 색을 지정하는 속성이다.",
    },
    {
      key: "c2",
      question: "체크박스의 모양과 키보드 조작은 그대로 두고, 선택된 상태의 색만 사이트의 대표 색으로 바꾸려 한다. 알맞은 방법은?",
      choices: ["`background-color`", "`appearance: none`과 배경 이미지", "`accent-color`", "`filter: hue-rotate(90deg)`"],
      answer: 2,
      explanation: "`accent-color`는 선택된 부분의 색만 바꾸고, 모양과 초점 표시는 브라우저가 그대로 그린다. 체크박스에 `background-color`를 지정해도 보통 색이 바뀌지 않는다. `appearance: none`은 브라우저가 그린 모양을 없애므로 모든 상태의 모양을 직접 작성해야 한다. `filter: hue-rotate(90deg)`는 원래 색의 색상을 90도 바꾸는 선언이라 원하는 색을 직접 지정할 수 없다.",
    },
    {
      key: "c3",
      question: "높이를 제한한 스크롤 영역에 표를 넣고 `th { position: sticky; }`를 지정했다. 그런데 스크롤하면 머리 행이 고정되지 않고 함께 올라간다. 추가해야 할 선언은?",
      choices: ["`z-index: 1`", "`top: 0`", "`display: block`", "`width: 100%`"],
      answer: 1,
      explanation: "`position: sticky`는 `top`이나 `bottom`처럼 고정할 위치를 함께 지정해야 동작한다. `top: 0`을 추가하면 영역의 위쪽 끝에 고정된다. `z-index`는 겹친 요소 가운데 어느 것을 위에 표시할지 정하는 속성이다. `display: block`은 셀이 열에 맞추어 배치되지 않게 하고, `width: 100%`는 너비만 바꾼다. 셋 다 고정할 위치를 지정하지 않는다.",
    },
    {
      key: "c4",
      question: "흰 배경에 있는 입력 칸의 테두리 색으로 알맞지 않은 것은? 괄호 안의 수는 흰색과의 명도 대비이다.",
      choices: ["`#767676`(대비 4.54)", "`#1d4ed8`(대비 6.70)", "`#8c8c8c`(대비 3.36)", "`#dddddd`(대비 1.36)"],
      answer: 3,
      explanation: "입력 칸의 테두리는 배경과의 명도 대비가 3 이상이어야 한다. `#dddddd`는 1.36이므로 기준보다 낮다. 시력이 낮은 사람이나 밝은 곳에서 화면을 보는 사람은 입력 칸의 경계를 알아보기 어렵다. 나머지 세 색의 대비는 4.54, 6.70, 3.36으로 모두 3 이상이다.",
    },
  ],
  references: [
    { title: "MDN · 웹 폼 스타일링", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Styling_web_forms", note: "폼 요소의 글꼴과 크기를 맞추는 방법" },
    { title: "MDN · accent-color", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/accent-color", note: "색을 바꿀 수 있는 폼 요소의 종류 (영문)" },
    { title: "WCAG 2.2 · Target Size (Minimum)", url: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html", note: "누르는 영역의 최소 크기 (영문)" },
  ],
});
