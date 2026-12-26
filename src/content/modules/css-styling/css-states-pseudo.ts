import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-states-pseudo";

export default defineLesson({
  id: "css-states-pseudo",
  title: "상태와 순서로 선택하기",
  tier: "core",
  requires: ["css-selectors-cascade", "css-colors-contrast"],
  goal: "마우스, 키보드, 폼의 상태에 따라 요소의 모양을 바꾸고, 순서나 안쪽 요소의 상태로 요소를 선택하며, HTML을 바꾸지 않고 CSS로 장식을 추가한다.",
  why: "버튼을 눌러도 모양이 그대로이면 사용자는 눌렸는지 알 수 없어 같은 버튼을 여러 번 누른다. 마우스 없이 키보드로 이동하는 사용자는 지금 어느 버튼에 있는지 보여야 다음 동작을 할 수 있다. 이런 표시는 JavaScript 없이 CSS만으로 만들 수 있으므로 작성하고 관리할 코드가 줄어든다.",
  body: md`
### 요소의 상태로 선택하기

태그 이름, 클래스, id로 쓴 선택자는 HTML에 작성된 이름으로 요소를 선택한다. 그런데 "마우스를 올린 버튼"이나 "켜진 체크박스"는 페이지를 사용하는 동안 계속 바뀌므로 이름만으로는 선택할 수 없다.

**의사 클래스(pseudo-class)**는 요소의 상태나 순서를 조건으로 선택하는 표기이며, 가상 클래스라고도 한다. HTML에 작성한 클래스는 아니지만 클래스처럼 선택자에 쓴다는 뜻의 이름이다. 선택자 뒤에 콜론(\`:\`) 하나와 이름을 붙인다.

예를 들어 \`button:hover { background: navy; }\`는 마우스 포인터가 올라가 있는 버튼의 배경색을 바꾼다. 포인터가 버튼을 벗어나면 조건이 맞지 않으므로 원래 배경색이 다시 적용된다.

다음은 상태를 조건으로 쓰는 의사 클래스다. 표에 나오는 초점은 키보드 입력을 받을 요소로 지정된 상태이며, Tab 키를 누르면 다음 링크, 버튼, 입력 칸으로 이동한다.

| 의사 클래스 | 조건이 맞는 때 |
| --- | --- |
| \`:hover\` | 마우스 포인터가 요소 위에 있을 때 |
| \`:focus-visible\` | 초점이 있고, 초점을 표시해야 할 때(주로 키보드로 옮겼을 때) |
| \`:active\` | 요소를 누르고 있는 동안 |
| \`:disabled\` | \`disabled\` 속성이 있어 사용할 수 없는 버튼과 입력 칸일 때 |
| \`:checked\` | 체크박스가 켜져 있거나 라디오 버튼이 선택되어 있을 때 |
| \`:user-invalid\` | 사용자가 입력한 값이 유효성 검사를 통과하지 못했을 때 |

다음 코드는 버튼의 모양을 상태별로 지정한다. "주문하기" 버튼에 마우스를 올리고, 누르고, Tab 키로 초점을 옮기면서 모양을 확인한다. "품절" 버튼은 마우스를 올려도 바뀌지 않는다. 코드에 쓴 표기의 뜻은 다음과 같다.

- \`:not(:disabled)\`: 괄호 안의 조건에 맞지 않는 요소만 선택한다. 여기서는 누를 수 있는 버튼만 선택한다.
- \`outline\`: [[lesson:css-backgrounds-shadows]]에서 다룬 외곽선이다. 여기서는 초점이 있는 버튼을 표시한다.
- \`outline-offset\`: 요소의 가장자리와 외곽선 사이의 거리다.
- \`cursor: not-allowed\`: 마우스 포인터를 금지 표시 모양으로 바꾼다.

\`\`\`html-run
<style>
  button { padding: 10px 16px; border: 0; background: #1d4ed8; color: white; }
  button:not(:disabled):hover { background: #1e40af; }
  button:not(:disabled):active { background: #172554; }
  button:focus-visible { outline: 3px solid orange; outline-offset: 2px; }
  button:disabled { background: lightgray; color: dimgray; cursor: not-allowed; }
</style>

<button>주문하기</button>
<button disabled>품절</button>
\`\`\`

한 버튼에 여러 규칙이 동시에 맞을 수 있다. 다음 표는 상태마다 맞는 규칙과 실제로 적용되는 배경색을 비교한 것이다.

| 버튼의 상태 | 맞는 규칙 | 적용되는 배경색 |
| --- | --- | --- |
| 평소의 "주문하기" | \`button\` | \`#1d4ed8\`(파랑) |
| 마우스를 올린 "주문하기" | \`button\`, \`:hover\` | \`#1e40af\`(조금 어두운 파랑) |
| 올린 채로 누르는 "주문하기" | \`button\`, \`:hover\`, \`:active\` | \`#172554\`(어두운 남색) |
| "품절" | \`button\`, \`:disabled\` | \`lightgray\`(밝은 회색) |

누르는 동안에는 포인터도 버튼 위에 있으므로 \`:hover\`와 \`:active\`가 모두 맞는다. 이때는 우선순위를 비교하는 값인 명시도로 적용할 규칙을 정한다. 의사 클래스 하나의 명시도는 클래스 하나와 같으므로 이 코드에서 두 선택자의 명시도는 같다. 명시도가 같으면 나중에 작성한 규칙이 우선 적용되므로, **\`:active\` 규칙은 \`:hover\` 규칙보다 뒤에** 작성한다.

누를 수 없는 버튼도 마우스를 올리면 \`:hover\` 조건이 맞는다. \`:not(:disabled)\`를 붙이면 규칙을 어떤 순서로 작성하든 누를 수 없는 버튼에는 \`:hover\`의 배경색이 적용되지 않는다.

스마트폰 같은 터치 화면에는 마우스 포인터가 없다. 손가락으로 한 번 누른 요소에 \`:hover\` 모양이 계속 남기도 한다. 그래서 마우스를 올렸을 때의 모양은 미디어 쿼리 \`(hover: hover)\` 안에 작성하기도 한다. 이 조건은 마우스처럼 요소 위에 포인터를 올릴 수 있는 장치를 주로 쓸 때 맞는다.

\`\`\`css
@media (hover: hover) {
  button:not(:disabled):hover { background: #1e40af; }
}
\`\`\`

마우스를 올려야만 나타나는 버튼은 만들지 않는다. 터치 화면이나 키보드를 쓰는 사용자는 그 버튼을 찾기 어렵다.

:::warn 흔한 오해: 초점을 나타내는 선은 outline: none으로 지워도 된다
이 선이 없으면 키보드로 이동하는 사용자는 지금 어느 요소에 초점이 있는지 알 수 없다. 마우스로 버튼을 눌렀을 때 선이 보이는 것이 문제라면 선을 지우지 말고 \`:focus-visible\`에 \`outline\`을 지정한다. 버튼에서는 주로 키보드로 초점을 옮겼을 때 이 조건이 맞는다.
:::

### 형제 요소의 순서로 선택하기

긴 목록에서 한 항목씩 번갈아 배경색을 지정하면 항목을 구분하기 쉽다. 그러나 항목마다 클래스를 붙이면 중간에 항목을 추가할 때마다 클래스를 다시 정해야 한다. 이럴 때 순서를 조건으로 쓰는 의사 클래스를 사용한다.

부모 요소가 같은 요소들을 **형제 요소(sibling)**라 한다. \`:nth-child(식)\`은 형제 요소 가운데 몇 번째인지를 조건으로 요소를 선택한다. 예를 들어 \`li:nth-child(2)\`는 목록의 두 번째 항목을 선택한다.

여러 순서를 한 번에 선택하려면 \`n\`이 들어간 식을 쓴다. \`n\`에 0, 1, 2, …를 차례로 대입해 계산한 값이 선택할 순서다. \`2n+1\`은 \`n\`에 2를 곱하고 1을 더하라는 뜻이며, 다음과 같이 홀수 번째를 선택한다.

| \`n\` | \`2n+1\`의 계산 | 선택하는 순서 |
| --- | --- | --- |
| 0 | $2 \times 0 + 1 = 1$ | 첫 번째 |
| 1 | $2 \times 1 + 1 = 3$ | 세 번째 |
| 2 | $2 \times 2 + 1 = 5$ | 다섯 번째 |

순서는 1부터 센다. 계산한 값이 0이나 음수이면 해당하는 요소가 없다. 다음은 자주 쓰는 식과 선택하는 순서다.

| 의사 클래스 | 선택하는 순서 | 쓰는 예 |
| --- | --- | --- |
| \`:nth-child(odd)\` | 1, 3, 5, …(\`2n+1\`과 같다) | 홀수 번째의 배경색 지정 |
| \`:nth-child(even)\` | 2, 4, 6, …(\`2n\`과 같다) | 짝수 번째의 배경색 지정 |
| \`:nth-child(3n)\` | 3, 6, 9, … | 한 줄에 세 개씩 놓을 때 각 줄의 마지막 |
| \`:nth-child(n+4)\` | 4, 5, 6, … | 네 번째부터 끝까지 |
| \`:nth-child(-n+3)\` | 3, 2, 1 | 앞의 세 개 |
| \`:last-child\` | 마지막 | 마지막 항목의 아래쪽 선 없애기 |

\`.item:nth-child(2)\`를 "두 번째 \`item\`"으로 읽기 쉽지만 그렇지 않다. \`:nth-child()\`는 클래스와 관계없이 **모든 형제 요소**를 센다. 다음 HTML에서 확인한다.

\`\`\`html
<section>
  <h2>상품</h2>
  <p class="item">머그컵</p>
  <p class="item">접시</p>
</section>
\`\`\`

첫 번째 형제는 \`h2\`, 두 번째는 머그컵, 세 번째는 접시다. \`.item:nth-child(2)\`는 형제 가운데 두 번째이면서 \`item\` 클래스가 있는 머그컵을 선택한다. \`item\`만 세어 두 번째인 접시를 선택하려면 \`:nth-child(2 of .item)\`으로 작성한다. \`of\` 뒤에는 셀 대상을 나타내는 선택자를 작성한다.

### 괄호 안에 선택자를 쓰는 의사 클래스

괄호 안에 다른 선택자를 쓰는 의사 클래스도 있다. 여러 선택자를 짧게 묶거나, 일부 요소를 제외하거나, 안쪽 요소의 상태로 바깥 요소를 선택할 때 쓴다.

| 작성 예 | 선택하는 요소 |
| --- | --- |
| \`:is(h1, h2, h3) a\` | 세 제목 요소 안의 링크. \`h1 a, h2 a, h3 a\`와 같은 요소를 선택한다. |
| \`:where(h1, h2, h3) a\` | \`:is()\`와 같은 요소를 선택한다. 명시도만 다르다. |
| \`li:not(:last-child)\` | 마지막 항목을 제외한 \`li\` |
| \`label:has(:checked)\` | 켜진 체크박스나 선택된 라디오 버튼이 **안에 있는** \`label\` |

\`:is()\`는 괄호 안에서 가장 높은 명시도를 적용하고, \`:where()\`는 괄호 안의 명시도를 0으로 계산한다. 명시도가 낮은 규칙은 다른 규칙으로 바꾸기 쉬우므로, 나중에 바꿀 수 있는 기본 모양에는 \`:where()\`를 쓴다.

지금까지의 선택자는 바깥 요소를 먼저 쓰고 그 안의 요소를 선택했다. \`:has()\`는 반대로 안쪽 요소의 상태를 조건으로 바깥 요소를 선택한다. 다음 코드에서 체크박스를 켜면 바깥 \`label\`의 테두리 색이 바뀐다. 이메일 입력 칸에 \`abc\`를 입력하고 입력 칸 밖을 누르면 오류 문구가 나타난다.

\`\`\`html-run
<style>
  .option { display: block; border: 2px solid lightgray; padding: 8px; }
  .option:has(:checked) { border-color: royalblue; }
  .error { display: none; color: firebrick; }
  .field:has(:user-invalid) .error { display: block; }
</style>

<label class="option"><input type="checkbox"> 선물 포장</label>
<div class="field">
  <p><label>이메일 <input type="email"></label></p>
  <p class="error">이메일 주소의 형식이 맞지 않습니다.</p>
</div>
\`\`\`

\`.option:has(:checked)\`는 켜진 체크박스가 안에 있는 \`.option\`을 선택한다. \`.field:has(:user-invalid) .error\`는 잘못된 값이 입력된 칸을 포함한 \`.field\`를 찾고, 그 안의 \`.error\`를 선택한다. 평소에 \`display: none\`으로 숨긴 오류 문구가 이 조건이 맞는 동안에만 보인다.

### CSS로 내용을 추가하는 의사 요소

링크 뒤의 작은 화살표처럼 모양을 위한 내용을 HTML에 직접 작성하면 모든 링크에 같은 문자를 반복해야 한다. 의사 요소를 쓰면 HTML을 바꾸지 않고 CSS 규칙 하나로 추가할 수 있다.

**의사 요소(pseudo-element)**는 요소의 특정 부분이나 CSS로 추가한 내용을 선택하는 표기다. 의사 클래스와 구분하도록 콜론을 두 개(\`::\`) 쓴다. 예를 들어 \`input::placeholder\`는 입력 칸이 비어 있을 때 보이는 예시 문구를 선택한다.

\`::before\`와 \`::after\`는 요소의 내용 맨 앞과 맨 뒤에 새 내용을 추가한다. 추가할 문자열은 \`content\` 속성에 지정한다. **\`content\`가 없으면 아무것도 추가되지 않는다.** 문자열 없이 점이나 선만 그릴 때도 빈 문자열을 뜻하는 \`content: ""\`를 작성한다.

추가한 내용은 인라인 요소처럼 배치된다. 너비와 높이를 지정하려면 \`display: inline-block\`도 함께 작성한다.

다음 코드는 목록의 항목 앞에 "1단계", "2단계"를 추가하고, 새 탭에서 열리는 링크 뒤에 화살표를 추가한다. HTML에는 "단계"와 화살표가 없지만 화면에는 표시된다.

\`\`\`html-run
<style>
  ol { list-style: none; padding: 0; counter-reset: step; }
  ol li { counter-increment: step; }
  ol li::before { content: counter(step) "단계 "; font-weight: 700; color: seagreen; }
  a[target="_blank"]::after { content: " ↗"; }
</style>

<ol>
  <li>회원증을 만든다.</li>
  <li>책을 고른다. <a href="https://lib.example" target="_blank">목록 보기</a></li>
</ol>
\`\`\`

번호는 **카운터(counter)**로 만든다. 카운터는 CSS에서 요소를 셀 때 쓰는 수이며, \`step\`은 작성하는 사람이 정한 카운터의 이름이다. 코드에 처음 나오는 표기의 뜻은 다음과 같다.

| 표기 | 뜻 |
| --- | --- |
| \`list-style: none\` | 목록의 기본 번호를 표시하지 않는다. |
| \`counter-reset: step\` | 카운터 \`step\`을 만들고 값을 0으로 정한다. |
| \`counter-increment: step\` | \`li\`마다 \`step\`에 1을 더한다. |
| \`counter(step) "단계 "\` | \`step\`의 값과 문자열 "단계 "를 이어서 표시한다. |
| \`a[target="_blank"]\` | \`target\` 속성의 값이 \`_blank\`인 링크, 곧 새 탭에서 열리는 링크를 선택한다. |

\`ol\`에서 \`step\`은 0이다. 첫 번째 \`li\`에서 1을 더해 "1단계"가 표시되고, 두 번째 \`li\`에서 다시 1을 더해 "2단계"가 표시된다. 목록의 번호 색만 바꿀 때는 카운터 없이 \`li::marker { color: seagreen; }\`을 쓴다. \`::marker\`는 목록의 번호나 점을 선택하는 의사 요소다.

:::warn 흔한 오해: 필요한 문구를 모두 content로 추가해도 된다
\`content\`로 추가한 문자열은 HTML에 없으므로 복사하거나 페이지에서 검색할 수 없다. 스크린 리더의 종류에 따라 읽지 않기도 한다. **없어도 뜻이 통하는 장식**에만 쓰고, 사용자가 꼭 알아야 하는 내용은 HTML에 작성한다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "상품 목록을 담은 `<section>`의 첫 번째 자식은 `<h2>`이고, 그 뒤에 클래스가 `item`인 상품이 네 개 있다. 첫 번째 상품의 배경색을 바꾸려고 `.item:nth-child(1)`을 선택자로 썼지만 어느 요소에도 적용되지 않았다. 적용되지 않은 이유를 설명하고, 첫 번째 상품을 선택하는 선택자를 작성하라.",
      answer: md`
\`:nth-child(1)\`은 \`item\`만 세지 않고 모든 형제 요소를 세어 첫 번째인 요소를 선택한다. 첫 번째 자식은 \`<h2>\`이고 \`item\` 클래스가 없다. 따라서 "첫 번째 자식"과 "\`item\` 클래스"라는 두 조건을 모두 만족하는 요소가 없다. 첫 번째 상품은 형제 전체에서는 두 번째다.

첫 번째 상품은 \`:nth-child(1 of .item)\`으로 선택한다. 이 선택자는 \`.item\`인 요소만 세어 첫 번째를 선택한다. \`h2 + .item\`도 쓸 수 있다. \`+\`는 바로 다음에 오는 형제 요소를 뜻하므로 제목 바로 뒤의 상품이 선택된다.

\`.item:nth-child(2)\`도 지금은 첫 번째 상품을 선택한다. 그러나 제목과 상품 사이에 다른 요소가 추가되면 첫 번째 상품이 세 번째 자식이 되어 선택되지 않는다.
`,
      keyPoints: [
        "`:nth-child()`가 `item`만이 아니라 모든 형제 요소를 센다고 설명했다.",
        "첫 번째 자식이 `<h2>`이므로 두 조건을 모두 만족하는 요소가 없다고 설명했다.",
        "`:nth-child(1 of .item)`이나 `h2 + .item`처럼 첫 번째 상품을 선택하는 선택자를 작성했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`:nth-child(3n+1)`은 형제 요소 가운데 몇 번째 요소를 선택하는가?",
      choices: ["3, 6, 9, …", "1, 4, 7, …", "1, 3, 5, …", "4, 5, 6, …"],
      answer: 1,
      explanation: "`n`에 0, 1, 2를 차례로 대입하면 $3 \\times 0 + 1 = 1$, $3 \\times 1 + 1 = 4$, $3 \\times 2 + 1 = 7$이다. 따라서 1, 4, 7, …번째를 선택한다. 3, 6, 9, …는 1을 더하지 않은 `3n`의 결과다. 1, 3, 5, …는 `2n+1`의 결과이고, 4, 5, 6, …은 `n+4`의 결과다.",
    },
    {
      key: "c2",
      question: "클래스가 `tip`인 요소의 내용 앞에 빨간 점을 추가하려고 `.tip::before { width: 8px; height: 8px; background: red; }`를 작성했다. 그런데 점이 보이지 않는다. `::before`가 추가되지 않은 이유는?",
      choices: [
        "`.tip` 요소 안에 이미 텍스트가 있기 때문이다.",
        "`::before`에는 너비와 배경색을 지정할 수 없기 때문이다.",
        "콜론을 하나만 써야 하기 때문이다.",
        "`content` 속성을 지정하지 않았기 때문이다.",
      ],
      answer: 3,
      explanation: "`::before`는 `content` 속성이 있어야 추가된다. 문자열이 필요 없으면 `content: \"\"`를 작성한다. 추가한 내용은 인라인 요소처럼 배치되므로, 너비와 높이를 적용하려면 `display: inline-block`도 필요하다.\n\n요소 안에 텍스트가 있으면 `::before`는 그 텍스트의 앞에 추가된다. 너비와 배경색은 `::before`에도 지정할 수 있다. 의사 요소는 콜론을 두 개 쓰는 것이 표준 표기다.",
    },
    {
      key: "c3",
      question: "`<label class=\"option\">` 안에 체크박스가 있다. 체크박스를 켰을 때 바깥에 있는 `label`의 테두리를 바꾸는 선택자는?",
      choices: ["`.option:has(:checked)`", "`.option:checked`", "`.option > :checked`", "`:checked .option`"],
      answer: 0,
      explanation: "`:has()`는 괄호 안의 조건에 맞는 요소를 포함한 바깥 요소를 선택한다. 따라서 `.option:has(:checked)`는 켜진 체크박스가 안에 있는 `label`을 선택한다.\n\n`.option:checked`는 `label` 자체가 켜진 상태일 때를 뜻하는데, `label`에는 켜진 상태가 없으므로 선택되는 요소가 없다. `.option > :checked`에서 `>`는 바로 아래의 자식을 뜻하므로 `label`이 아니라 체크박스가 선택된다. `:checked .option`은 켜진 체크박스 안의 `.option`을 뜻하는데, 체크박스 안에는 다른 요소가 없다.",
    },
    {
      key: "c4",
      question: "CSS에 `button:active` 규칙이 먼저 있고, 그 뒤에 `button:hover` 규칙이 있다. 버튼을 마우스로 누르는 동안 `button:active`에 지정한 배경색이 보이지 않는다. 이유는?",
      choices: [
        "`:active`는 키보드로 누를 때만 조건이 맞는다.",
        "`:hover`의 명시도가 `:active`의 명시도보다 높다.",
        "누르는 동안 두 조건이 모두 맞고, 뒤에 작성한 `:hover`가 우선 적용된다.",
        "버튼에는 `:active`를 쓸 수 없다.",
      ],
      answer: 2,
      explanation: "마우스로 누르는 동안에는 포인터도 버튼 위에 있으므로 두 규칙의 조건이 모두 맞는다. 두 선택자의 명시도는 같으므로 나중에 작성한 `:hover`의 배경색이 우선 적용된다. `:active` 규칙을 `:hover` 규칙 뒤로 옮기면 누르는 동안의 배경색이 보인다. `:active`는 버튼에 쓸 수 있고, 마우스로 누를 때도 조건이 맞는다.",
    },
    {
      key: "c5",
      question: "`::after`의 `content`로 추가하기에 알맞은 내용은?",
      choices: [
        "상품의 가격",
        "입력한 값이 잘못되었다고 알리는 오류 문구",
        "새 탭에서 열리는 링크 뒤의 작은 화살표",
        "반드시 입력해야 하는 항목이라는 설명",
      ],
      answer: 2,
      explanation: "링크 뒤의 화살표는 없어도 링크의 내용을 이해하고 사용할 수 있는 장식이므로 `content`로 추가하기에 알맞다. `content`로 추가한 문자열은 HTML에 없어 복사하거나 검색할 수 없고, 스크린 리더가 읽지 않을 수도 있다. 가격, 오류 문구, 필수 항목이라는 설명은 사용자가 꼭 알아야 하는 정보이므로 HTML에 작성한다.",
    },
  ],
  references: [
    { title: "MDN · 의사 클래스와 의사 요소", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Pseudo_classes_and_elements", note: "의사 클래스와 의사 요소의 종류와 사용 예" },
    { title: "MDN · :has()", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has", note: "안쪽 요소나 다음 형제 요소를 조건으로 선택하는 방법 (영문)" },
    { title: "MDN · :nth-child()", url: "https://developer.mozilla.org/ko/docs/Web/CSS/:nth-child", note: "n이 들어간 식을 읽는 방법" },
  ],
});
