import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-layers-nesting";

export default defineLesson({
  id: "css-layers-nesting",
  title: "레이어와 중첩으로 정리하기",
  tier: "supplement",
  requires: ["css-selectors-cascade", "css-states-pseudo"],
  goal: "겹친 선언이 이기는 순서를 끝까지 판정하고, 레이어와 중첩으로 규칙을 묶어 !important 없이 관리한다.",
  why: "외부 라이브러리의 규칙을 덮어쓰려고 선택자를 늘리고 !important를 붙이다 보면 어느 규칙이 쓰이는지 아무도 알 수 없게 된다. 레이어는 우선순위를 다투기 전에 묶음의 순서로 승부를 정한다.",
  body: md`
### 이기는 선언을 정하는 순서

[[lesson:css-selectors-cascade]]에서는 우선순위와 적은 순서를 비교했다. 그보다 먼저 보는 것이 세 가지 더 있다. 위에서부터 비교하고, 갈리는 순간 아래는 보지 않는다.

| 차례 | 비교하는 것 | 이기는 쪽 |
| --- | --- | --- |
| 1 | \`!important\` | 붙은 쪽 |
| 2 | \`style="…"\` 속성 | 속성에 적은 쪽 |
| 3 | 레이어 | 레이어 밖, 그다음 나중에 이름 붙인 레이어 |
| 4 | 선택자의 우선순위 | 높은 쪽 |
| 5 | 적은 순서 | 나중에 적은 쪽 |

사이트가 적은 CSS는 모두 브라우저의 기본 모양을 이긴다. \`h1\`이 크게 보이는 것도 브라우저가 가진 CSS 때문이므로 \`h1 { font-size: 1rem; }\` 한 줄로 바뀐다.

### 레이어: 묶음의 순서를 먼저 정한다

\`@layer\`는 규칙을 이름 있는 묶음에 넣는다. 파일의 맨 앞에서 순서를 정해 두면 **선택자가 아무리 길어도 뒤의 레이어가 이긴다.**

\`\`\`html-run
<style>
  @layer reset, lib, app;          /* 뒤로 갈수록 이긴다 */

  @layer lib {
    #pay.btn { background: teal; color: white; }   /* 1-1-0 */
  }
  @layer app {
    .button { background: royalblue; }             /* 0-1-0 */
  }
</style>

<button id="pay" class="btn button">결제하기</button>
\`\`\`

바탕은 royalblue다. 우선순위는 \`lib\`의 선택자가 높지만, 레이어를 먼저 비교하므로 거기까지 가지 않는다. 글자색은 \`app\`에서 정하지 않았으니 \`lib\`의 흰색이 쓰인다.

- 외부 CSS 파일은 \`@import url("lib.css") layer(lib);\`로 레이어에 넣는다.
- **레이어에 넣지 않은 규칙은 모든 레이어를 이긴다.** 옛 규칙을 그대로 두고 새 규칙만 레이어에 넣으면 새 규칙이 진다. 옮길 때는 약한 쪽(reset, 라이브러리)부터 넣는다.

:::warn 흔한 오해: !important도 뒤의 레이어가 이긴다
\`!important\`끼리는 레이어의 순서가 **거꾸로**다. 앞의 레이어에 적은 \`!important\`가 이긴다. 기본 모양을 정하는 앞쪽 레이어가 "이것만은 바꾸지 말라"고 지킬 수 있게 하려는 규칙이다. 레이어를 쓰면 \`!important\`가 거의 필요 없어진다.
:::

### 중첩: 한 부품의 규칙을 모아 적는다

규칙 안에 규칙을 적을 수 있다. \`&\`는 바깥 선택자를 뜻한다.

\`\`\`css
.card {
  padding: 16px;

  .title { font-weight: 700; }        /* .card .title */
  &:hover { box-shadow: 0 2px 8px gray; }   /* .card:hover */
  &.sold { opacity: 0.6; }            /* .card.sold */

  @media (min-width: 600px) {
    padding: 24px;                    /* 600px부터 .card의 여백 */
  }
}
\`\`\`

\`&:hover\`의 \`&\`를 빼면 \`.card :hover\`, 곧 카드 **안의** 요소에 마우스를 올린 때가 된다. 빈칸 하나의 차이로 뜻이 달라진다.

깊이는 두 단계까지만 쓴다. \`.page { .list { .card { .title { … } } } }\`는 우선순위가 0-4-0이 되어 나중에 바꾸기 어렵고, HTML의 구조를 조금만 바꾸어도 어긋난다. \`&\` 자리에는 바깥 목록에서 **가장 높은 우선순위**가 들어간다. 그래서 \`#main, .card { .title { … } }\`의 \`.card .title\`에도 id만큼의 우선순위가 붙는다.

### 이름과 파일을 나누는 방법

- 부품마다 이름 하나를 정하고 그 이름으로 시작한다. \`.card\`, \`.card-title\`, \`.card-sold\`처럼 적으면 어느 부품의 것인지 이름만 보고 안다.
- 모양이 아니라 **역할**로 이름을 짓는다. \`.red-text\`는 색을 바꾸는 날 이름이 틀리게 된다. \`.error\`는 그대로다.
- 레이어의 순서는 보통 \`reset, base, lib, components, utilities\`로 둔다. 넓은 범위의 규칙이 앞, 하나만 바꾸는 규칙이 뒤다.

맨 앞의 \`reset\`에는 브라우저마다 다른 기본값을 지우는 짧은 규칙을 둔다.

\`\`\`css
@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
  img, video { max-width: 100%; height: auto; }
  button, input, select, textarea { font: inherit; }
}
\`\`\`
`,
  experiment: {
    title: "두 선언 가운데 이기는 쪽",
    diagram: "css-cascade",
    instructions: md`
1. 두 선언을 모두 레이어 밖에 두고 A의 선택자를 \`#main .title\`, B의 선택자를 \`.title\`로 정하십시오. 몇 번째 비교에서 갈리는지 기록하십시오.
2. A만 \`lib\` 레이어로 옮기십시오. 다음에는 A를 \`lib\`, B를 \`app\` 레이어에 두십시오.
3. 2번의 상태에서 두 선언에 모두 \`!important\`를 붙이십시오. 이기는 쪽이 어떻게 바뀌는지 확인하십시오.
4. 레이어와 \`!important\`를 되돌린 뒤 A의 선택자를 \`:where(#main) .title\`로 바꾸십시오.
`,
    expected: md`
- 우선순위(4번째)에서 갈리고 A가 이긴다. 1-1-0이 0-1-0보다 높다.
- 두 경우 모두 레이어(3번째)에서 갈리고 B가 이긴다. 레이어 밖은 모든 레이어를 이기고, \`app\`은 \`lib\`보다 뒤에 있다. 선택자는 비교하지 않는다.
- A가 이긴다. \`!important\`끼리는 앞의 레이어가 이긴다.
- \`:where()\` 안의 id는 세지 않으므로 우선순위가 0-1-0으로 같아진다. 적은 순서(5번째)에서 갈리고 나중에 적은 B가 이긴다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "사이트의 모든 CSS는 레이어 밖에 있다. 새로 만든 버튼 규칙만 `@layer components`에 넣었더니 옛 규칙 `a { color: gray; }`에게 졌다. 까닭과 고치는 순서를 쓰라.",
      answer: md`
레이어에 넣지 않은 규칙은 모든 레이어의 규칙을 이긴다. \`a { color: gray; }\`는 우선순위가 0-0-1로 낮지만 레이어 밖에 있으므로, 우선순위를 비교하기 전에 이미 이긴다.

새 규칙이 아니라 **옛 규칙부터** 약한 레이어에 넣는다. 파일의 맨 앞에 \`@layer base, components;\`로 순서를 정하고 기본 규칙(\`a\`, \`body\`, 라이브러리)을 \`base\`에 옮긴다. 그러면 뒤에 있는 \`components\`가 이긴다. 옮기지 못한 규칙이 남아 있는 동안에는 새 규칙도 레이어 밖에 둔다.
`,
      keyPoints: [
        "레이어 밖의 규칙이 모든 레이어를 이긴다고 썼다.",
        "우선순위보다 레이어를 먼저 비교한다고 썼다.",
        "옛 규칙(기본, 라이브러리)부터 레이어에 넣는다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`@layer lib, app;`에서 `lib`에는 `#a.b { color: red; }`, `app`에는 `.b { color: blue; }`가 있다. `<p id=\"a\" class=\"b\">`의 글자색은?",
      choices: ["빨강", "파랑", "검정", "나중에 적은 레이어의 블록에 따라 다르다."],
      answer: 1,
      explanation: "레이어를 우선순위보다 먼저 비교하고, 순서를 정한 줄에서 뒤에 있는 `app`이 이긴다. 순서는 맨 앞 줄에서 정해졌으므로 블록을 적은 차례는 관계가 없다.",
    },
    {
      key: "c2",
      question: "중첩한 `.menu { &:hover { … } }`와 `.menu { :hover { … } }`의 차이는?",
      choices: [
        "차이가 없다.",
        "뒤의 것은 메뉴 자신에게만 맞고 안의 요소에는 맞지 않는다.",
        "앞의 것은 문법에 맞지 않는다.",
        "뒤의 것은 마우스를 올린 메뉴 안의 요소에 맞는다.",
      ],
      answer: 3,
      explanation: "&가 없으면 바깥 선택자와의 사이에 빈칸이 있는 것과 같아 `.menu :hover`가 된다. 메뉴 자신의 상태를 고르려면 `&:hover`로 붙여 적는다.",
    },
    {
      key: "c3",
      question: "`style=\"color: green\"`이 붙은 요소에 `p { color: red !important; }`가 맞는다. 글자색은?",
      choices: ["빨강", "초록", "검정", "두 색이 섞인다."],
      answer: 0,
      explanation: "`!important`를 가장 먼저 비교하므로 `style` 속성도 이긴다. `style` 속성은 `!important`가 없는 규칙들만 이긴다.",
    },
    {
      key: "c4",
      question: "클래스의 이름으로 가장 고치기 쉬운 것은?",
      choices: ["`.blue-20px`", "`.div1`", "`.order-total`", "`.left-box-bold`"],
      answer: 2,
      explanation: "역할로 지은 이름은 색이나 자리를 바꾸어도 맞는다. 색, 크기, 자리를 이름에 적으면 모양을 바꾸는 순간 이름이 틀려진다.",
    },
  ],
  references: [
    { title: "MDN · 캐스케이드 레이어", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Cascade_layers", note: "순서와 !important의 관계 (영문)" },
    { title: "MDN · CSS nesting", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Nesting/Using", note: "&의 뜻과 우선순위 (영문)" },
    { title: "CSS Cascading and Inheritance Level 5", url: "https://www.w3.org/TR/css-cascade-5/", note: "선언을 비교하는 전체 순서 (영문)" },
  ],
});
