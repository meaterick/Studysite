import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-selectors-cascade";

export default defineLesson({
  id: "css-selectors-cascade",
  title: "CSS 선택자와 우선순위",
  tier: "core",
  requires: ["html-structure-semantics"],
  goal: "원하는 요소만 고르는 선택자를 쓰고, 규칙이 겹칠 때 어느 것이 적용되는지 우선순위를 셈해 판정한다.",
  why: "분명히 색을 바꿨는데 화면이 그대로인 문제의 대부분은 다른 규칙이 이겼기 때문이다. 우선순위를 셈할 수 있으면 값을 이리저리 바꾸지 않고 원인을 찾는다.",
  body: md`
### 규칙의 모양

**CSS**는 요소의 모양을 정하는 규칙의 모음이다. **선택자**로 요소를 고르고, 중괄호 안에 속성과 값을 적는다.

\`\`\`css
.price {
  color: crimson;
  font-weight: 700;
}
\`\`\`

\`color: crimson\` 한 줄을 **선언**이라 하고, 선언은 세미콜론으로 끝낸다. 속성의 이름이나 값이 틀리면 브라우저는 오류를 내지 않고 **그 선언만 건너뛴다**.

### 요소를 고르는 방법

| 선택자 | 고르는 요소 |
| --- | --- |
| \`p\` | 모든 \`p\` 요소 |
| \`.card\` | \`class\`에 \`card\`가 들어 있는 요소 |
| \`#title\` | \`id\`가 \`title\`인 요소 |
| \`[type="email"]\` | 속성의 값이 같은 요소 |
| \`nav a\` | \`nav\` 안에 있는 모든 \`a\`(몇 단계 아래든) |
| \`ul > li\` | \`ul\`의 바로 아래 자식인 \`li\` |
| \`h2 + p\` | \`h2\` 바로 다음에 오는 \`p\` |
| \`.tag.new\` | \`tag\`와 \`new\`를 모두 가진 요소. 사이에 빈칸이 없다 |
| \`li:first-child\` | 형제 가운데 첫 번째인 \`li\` |
| \`a:hover\`, \`a:focus-visible\` | 마우스를 올린 링크, 키보드로 옮겨 간 링크 |
| \`li:not(.done)\` | \`done\`이 없는 \`li\` |

\`.card .title\`과 \`.card.title\`은 다르다. 앞은 card **안에 있는** title이고, 뒤는 card이면서 title**이기도 한** 요소다.

### 규칙이 겹칠 때

같은 요소의 같은 속성을 여러 규칙이 정하면 하나만 적용된다. 이 과정을 **캐스케이드(cascade)**라 하고, 다음 순서로 비교한다.

1. **우선순위(specificity)**가 높은 쪽이 이긴다.
2. 우선순위가 같으면 **뒤에 적은** 쪽이 이긴다.

우선순위는 선택자에 든 것의 수를 세 칸에 나누어 센다.

| 칸 | 세는 것 | 예 |
| --- | --- | --- |
| 첫째 | id | \`#notice\` |
| 둘째 | 클래스, 속성, \`:hover\` 같은 상태 | \`.card\`, \`[type="email"]\`, \`:first-child\` |
| 셋째 | 태그 이름 | \`p\`, \`li\` |

첫째 칸부터 차례로 비교하고, 앞 칸에서 갈리면 뒤 칸은 보지 않는다. 클래스 열 개도 id 하나를 이기지 못한다.

\`\`\`html-run
<style>
  #notice p    { color: crimson; }    /* 1-0-1 */
  .box .text   { color: royalblue; }  /* 0-2-0 */
  p.text       { color: seagreen; }   /* 0-1-1 */
  p            { color: gray; }       /* 0-0-1 */
</style>

<div id="notice" class="box">
  <p class="text">이 글에는 규칙 네 개가 모두 맞는다.</p>
</div>
<div class="box">
  <p class="text">이 글에는 아래 세 개만 맞는다.</p>
</div>
\`\`\`

첫 글은 crimson이다. \`#notice p\`가 첫째 칸에서 이긴다. 둘째 글은 royalblue다. 0-2-0이 0-1-1보다 둘째 칸에서 크다. 마지막에 적은 \`p\`는 우선순위가 가장 낮아 순서와 관계없이 진다. 위 코드에서 규칙을 하나씩 지우며 확인해 본다.

- \`:not()\`은 자신이 아니라 괄호 안의 선택자를 센다. \`li:not(.done)\`은 0-1-1이다.
- 요소에 직접 적은 \`style="…"\` 속성은 모든 선택자를 이긴다.
- \`!important\`를 붙인 선언은 그보다도 먼저다. 이긴 규칙을 다시 이기려면 또 \`!important\`가 필요해진다. 그래서 원인을 찾아 선택자를 고치는 편이 낫다.

### 물려받는 속성

\`color\`, \`font-size\`, \`line-height\`처럼 글자에 관한 속성은 자식이 **물려받는다(상속)**. \`border\`, \`padding\`, \`width\`, \`background-color\`는 물려받지 않는다.

:::warn 흔한 오해: 부모에 id로 색을 주면 자식도 그 색이 된다
상속은 규칙끼리 비교한 뒤 **아무 규칙도 맞지 않을 때만** 쓰인다. \`#notice { color: crimson; }\`이 있어도 \`p { color: gray; }\`가 있으면 안쪽의 \`p\`는 gray다. 우선순위가 가장 낮은 규칙이라도 요소를 직접 고른 쪽이 물려받은 값을 이긴다.
:::

### 이기기 쉬운 CSS보다 고치기 쉬운 CSS

선택자가 길고 id가 섞일수록 나중에 다른 규칙으로 바꾸기 어렵다. 다음 두 가지를 지키면 우선순위를 다툴 일이 줄어든다.

- 모양에는 클래스 하나짜리 선택자를 쓴다. \`#main div.list ul li a\`보다 \`.menu-link\`가 낫다.
- 변형은 클래스를 더해 표시한다. \`.button\` 아래에 \`.button-primary\`를 적으면 순서만으로 이긴다.

적용되지 않는 규칙은 개발자 도구(F12)의 요소 탭에서 찾는다. 요소를 고르면 맞는 규칙이 우선순위 순서로 나오고, 진 선언에는 가운뎃줄이 그어진다. 크기와 여백은 [[lesson:css-box-model]]에서 다룬다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`.button { background: gray; }` 뒤에 `.primary { background: blue; }`를 적었는데 `<button class=\"button primary\">`가 회색이다. 다른 파일에 `#form .button { background: gray; }`가 있었다. 까닭을 우선순위로 설명하고, `!important` 없이 고치는 방법을 하나 쓰라.",
      answer: md`
\`.primary\`의 우선순위는 0-1-0이고 \`#form .button\`은 1-1-0이다. 첫째 칸에서 갈리므로 뒤에 적었더라도 \`#form .button\`이 이겨 회색이 된다.

\`#form .button\`을 \`.form .button\`이나 \`.button\`처럼 id가 없는 선택자로 바꾸고, \`.button.primary\`처럼 변형의 우선순위를 같거나 높게 맞춘다. \`#form .primary\`로 올려도 당장은 이기지만 다음 변형도 id를 붙여야 하므로 권하지 않는다.
`,
      keyPoints: [
        "두 선택자의 우선순위를 0-1-0과 1-1-0으로 셈했다.",
        "첫째 칸(`id`)에서 갈려 적은 순서와 관계없다고 설명했다.",
        "`id`를 쓴 선택자를 낮추는 방법을 제시했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`.menu .item`과 `.menu.item`의 차이는?",
      choices: [
        "앞은 자식만, 뒤는 모든 자손을 고른다.",
        "앞은 `menu` 안의 `item`, 뒤는 두 클래스를 모두 가진 요소를 고른다.",
        "앞은 두 클래스 가운데 하나, 뒤는 둘 다를 고른다.",
        "고르는 요소는 같고 우선순위만 다르다.",
      ],
      answer: 1,
      explanation: "빈칸은 '안에 있는'이라는 뜻이고, 붙여 쓰면 한 요소가 두 조건을 모두 만족해야 한다. 바로 아래 자식만 고르려면 `>`를, 둘 가운데 하나면 쉼표를 쓴다. 두 선택자의 우선순위는 0-2-0으로 같다.",
    },
    {
      key: "c2",
      question: "다음 가운데 우선순위가 가장 높은 선택자는?",
      choices: ["`ul li a`", "`.menu .item .link`", "`li.item a.link`", "`#menu a`"],
      answer: 3,
      explanation: "차례로 0-0-3, 0-3-0, 0-2-2, 1-0-1이다. 첫째 칸에 값이 있는 것은 `#menu a`뿐이므로 뒤 칸을 볼 것 없이 가장 높다. 선택자의 길이나 전체 개수로 비교하지 않는다.",
    },
    {
      key: "c3",
      question: "`#box { color: red; }`와 `p { color: green; }`이 있다. `<div id=\"box\"><p>글</p></div>`의 글 색은?",
      choices: [
        "빨강. `id` 선택자의 우선순위가 더 높다.",
        "검정. 두 규칙이 서로 지운다.",
        "초록. `p`를 직접 고른 규칙이 물려받은 값을 이긴다.",
        "빨강. 부모의 규칙이 먼저 적용된다.",
      ],
      answer: 2,
      explanation: "`#box`는 `div`를 고른 규칙이고 `p`는 그 색을 물려받을 뿐이다. `p`에는 직접 맞는 규칙이 있으므로 상속값을 쓰지 않는다. 우선순위는 같은 요소에 맞는 규칙끼리 비교한다.",
    },
    {
      key: "c4",
      question: "`.a { color: red; }` 다음 줄에 `.b { color: blue; }`를 적었다. `<p class=\"b a\">`의 글 색은?",
      choices: [
        "빨강. `class`에 `a`를 나중에 적었다.",
        "파랑. 우선순위가 같고 CSS에서 `.b`가 뒤에 있다.",
        "빨강. 이름이 알파벳 순서로 앞선다.",
        "파랑. `class`에 `b`를 먼저 적었다.",
      ],
      answer: 1,
      explanation: "두 선택자의 우선순위가 0-1-0으로 같으면 CSS에서 뒤에 적은 규칙이 이긴다. HTML의 `class`에 적은 순서는 아무 영향이 없다.",
    },
    {
      key: "c5",
      question: "`.card { padding: 16; color: navy }`를 적었더니 글 색만 바뀌고 여백은 그대로다. 까닭은?",
      choices: [
        "길이에 단위가 없어 `padding` 선언만 건너뛰었다.",
        "`padding`은 물려받지 않는 속성이다.",
        "`color`가 `padding`보다 우선순위가 높다.",
        "선언 두 개를 한 줄에 적으면 하나만 읽는다.",
      ],
      answer: 0,
      explanation: "`16px`처럼 단위가 필요하다. 틀린 선언 하나만 무시하고 나머지는 적용한다. 우선순위는 같은 속성끼리만 비교하고, 한 줄에 여러 선언을 적어도 된다.",
    },
  ],
  references: [
    { title: "MDN · CSS 선택자", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_selectors", note: "선택자의 종류를 모두 모은 목록" },
    { title: "MDN · 명시도", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascade/Specificity", note: "우선순위를 세는 규칙과 예외" },
    { title: "MDN · Handling conflicts", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Handling_conflicts", note: "캐스케이드와 상속을 예제로 익히는 입문 글 (영문)" },
  ],
});
