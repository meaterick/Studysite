import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/dom-select-update";

export default defineLesson({
  id: "dom-select-update",
  title: "DOM에서 요소 찾기와 바꾸기",
  tier: "core",
  requires: ["js-objects-references", "css-selectors-cascade"],
  goal: "선택자로 요소를 찾아 글·속성·클래스를 바꾸고, 새 요소를 만들어 알맞은 자리에 넣는다.",
  why: "좋아요 수, 장바구니의 숫자, 어두운 테마는 모두 이미 그려진 페이지의 일부만 바꾼 결과다. 페이지를 새로 받지 않고 바꾸는 창구가 DOM이다.",
  body: md`
### DOM: 스크립트가 만지는 문서

브라우저는 HTML을 읽어 요소마다 객체를 하나씩 만들고, 부모와 자식으로 이은 나무 구조로 보관한다. 이것이 **DOM**(Document Object Model)이다. HTML 파일은 처음 한 번 읽는 재료이고, 화면은 언제나 **지금의 DOM**을 그린 것이다. DOM의 객체를 바꾸면 브라우저가 화면을 다시 그린다.

### 찾기

| 코드 | 결과 |
| --- | --- |
| \`document.querySelector(".price")\` | CSS 선택자에 맞는 **첫 요소**. 없으면 \`null\` |
| \`document.querySelectorAll("li")\` | 맞는 요소를 모두 담은 목록. 없으면 빈 목록 |
| \`card.querySelector("button")\` | \`card\` 안에서만 찾는다 |
| \`button.closest(".card")\` | 자신부터 부모 쪽으로 올라가며 찾는다 |

선택자는 [[lesson:css-selectors-cascade]]에서 쓴 것과 같다. 목록은 \`for...of\`로 돌 수 있지만 배열이 아니어서 \`map\`은 없다. 필요하면 \`[...list]\`로 배열을 만든다.

:::warn 흔한 오류: null의 속성을 바꿀 수 없다
\`Cannot set properties of null (setting 'textContent')\`는 요소를 찾지 못했다는 뜻이다. 선택자의 점과 #을 확인하고, 스크립트가 그 요소보다 **먼저 실행되지 않았는지** 본다. \`<script defer>\`로 두면 문서를 다 읽은 뒤에 실행한다.
:::

### 바꾸기

아래 셀은 HTML과 스크립트를 함께 적었다. **편집**을 눌러 숫자와 글을 바꾸면 화면이 바로 달라진다.

\`\`\`html-run
<style>
  .card { padding: 12px; border: 1px solid silver; border-radius: 8px; }
  .card.soldout { opacity: 0.5; }
</style>

<div class="card" data-id="7">
  <strong class="title">머그컵</strong>
  <span class="price">12,000원</span>
  <button>담기</button>
</div>

<script>
  const card = document.querySelector(".card");
  const button = card.querySelector("button");

  card.querySelector(".title").textContent = "빨간 머그컵";  // 글
  card.classList.add("soldout");                              // 클래스
  button.disabled = true;                                     // 속성
  button.textContent = "품절";
  console.log(card.dataset.id, typeof card.dataset.id);       // data-id를 읽는다
</script>
\`\`\`

\`\`\`output
7 string
\`\`\`

| 바꿀 것 | 코드 | 주의 |
| --- | --- | --- |
| 글 | \`el.textContent = "…"\` | 태그도 글자 그대로 보인다. 사용자가 쓴 글에 안전하다 |
| HTML | \`el.innerHTML = "…"\` | 태그로 해석한다. **사용자가 쓴 글을 넣으면 안 된다** |
| 속성 | \`el.disabled = true\`, \`img.src = "…"\`, \`el.setAttribute("aria-label", "…")\` | 입력 칸의 지금 값은 \`input.value\`다 |
| 클래스 | \`classList.add\`, \`remove\`, \`toggle(이름, 조건)\` | 모양은 CSS에 두고 스크립트는 이름만 붙인다 |
| 모양 하나 | \`el.style.width = "40%"\` | 계산해서 정하는 값에만 쓴다. 단위를 빠뜨리면 무시한다 |

\`innerHTML\`에 사용자가 쓴 글을 넣으면 그 안의 코드가 실행될 수 있다. 까닭과 막는 방법은 [[lesson:xss-escaping]]에서 다룬다. 그때까지는 글을 넣을 때 언제나 \`textContent\`를 쓴다.

### 만들어 넣기

\`document.createElement\`로 만든 요소는 DOM에 넣기 전까지 화면에 보이지 않는다.

\`\`\`html-run
<ul id="notes"><li>첫 메모</li></ul>

<script>
  const notes = document.querySelector("#notes");

  const item = document.createElement("li");
  item.textContent = "<b>둘째</b> 메모";       // 태그가 글자로 보인다
  notes.append(item);                          // 맨 뒤에 넣는다

  const top1 = document.createElement("li");
  top1.textContent = "맨 앞 메모";
  notes.prepend(top1);                         // 맨 앞에 넣는다

  notes.append(top1);                          // 이미 있는 요소를 넣으면 옮겨진다
  console.log([...notes.children].map((li) => li.textContent));
</script>
\`\`\`

\`\`\`output
["첫 메모", "<b>둘째</b> 메모", "맨 앞 메모"]
\`\`\`

요소 하나는 한 곳에만 있을 수 있다. 다른 곳에 넣으면 복사되지 않고 옮겨진다. \`before\`와 \`after\`는 형제의 앞뒤에 넣고, \`el.remove()\`는 없앤다.

### 화면에서 값을 읽지 않는다

\`"12,000원"\`이라는 글에서 쉼표와 '원'을 떼어 수로 되돌리는 코드는 표시 방법만 바뀌어도 깨진다. 계산할 값은 변수나 \`data-\` 속성에 두고, 화면에는 그 값을 **보여 주기만** 한다. 이 원칙을 끝까지 밀고 간 것이 [[lesson:state-driven-render]]다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "글자를 세는 함수들의 결과입니다. `closest`가 자신부터 부모로 올라가는 것처럼, 아래 함수도 `parent`를 따라 올라갑니다. 출력되는 한 줄을 적으십시오.",
      code: js`
const body = { tag: "body", parent: null };
const list = { tag: "ul", parent: body };
const item = { tag: "li", parent: list };

function closest(node, tag) {
  while (node && node.tag !== tag) node = node.parent;
  return node;
}

console.log(closest(item, "li") === item, closest(item, "body").tag, closest(item, "p"));
`,
      expected: "true body null",
      explanation: "자신이 맞으면 자신을 돌려준다. `body`까지 두 번 올라가 찾는다. `p`는 끝까지 없으므로 마지막 `parent`인 `null`이 결과다. 그래서 `closest`의 결과는 쓰기 전에 `null`인지 확인한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "상품 카드 100개에 할인가를 표시한다. 가격은 화면의 글 `\"12,000원\"`에서 읽을 수도 있고 `data-price=\"12000\"`에서 읽을 수도 있다. 어느 쪽이 나은지 고르고, 다른 쪽에서 생길 수 있는 문제를 두 가지 쓰라.",
      answer: md`
\`data-price\`에서 읽는다. 값은 글이므로 \`Number(card.dataset.price)\`로 바꾸어 계산한다.

화면의 글에서 읽으면 첫째, \`"12,000원"\`을 \`Number\`로 바꾸면 NaN이 되므로 쉼표와 단위를 떼는 코드가 필요하고, 표시가 \`"₩12,000"\`이나 \`"1만 2천 원"\`으로 바뀌면 깨진다. 둘째, 한 번 할인가를 써 넣은 뒤 다시 실행하면 이미 할인된 글을 읽어 두 번 할인한다. 원래 값이 화면에서 사라졌기 때문이다.
`,
      keyPoints: [
        "`data-price`를 고르고 수로 바꾼다고 썼다.",
        "표시 형식이 바뀌면 읽기가 깨진다고 썼다.",
        "다시 실행하면 바뀐 글을 읽어 틀린다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`document.querySelector(\"#total\").textContent = \"0원\"`에서 `Cannot set properties of null` 오류가 났다. 원인으로 알맞은 것은?",
      choices: [
        "`textContent`에 글을 넣을 수 없는 요소다.",
        "`id`가 `total`인 요소를 찾지 못했다.",
        "0원이라는 글이 수가 아니다.",
        "요소에 이미 다른 글이 들어 있다.",
      ],
      answer: 1,
      explanation: "`null`인 것은 `querySelector`의 결과다. `id`의 철자를 확인하고, 스크립트가 그 요소보다 먼저 실행되지 않았는지 본다. 다른 글이 들어 있으면 오류 없이 새 글로 바뀐다.",
    },
    {
      key: "c2",
      question: "후기 입력 칸의 글을 화면에 보여 준다. 알맞은 코드는?",
      choices: [
        "`p.textContent = input.value`",
        "`p.innerHTML = input.value`",
        "`p.value = input.value`",
        "`p.style = input.value`",
      ],
      answer: 0,
      explanation: "`textContent`는 태그를 글자로 보여 주므로 안전하다. `innerHTML`은 사용자가 쓴 글을 태그로 해석한다. `value`는 입력 칸에 있는 속성이라 `p`에는 효과가 없다.",
    },
    {
      key: "c3",
      question: "이미 화면에 있는 `li`를 다른 `ul`에 `append`했다. 결과는?",
      choices: [
        "두 목록에 하나씩 보인다.",
        "이미 부모가 있어 오류가 난다.",
        "원래 자리에 그대로 남는다.",
        "새 목록으로 옮겨진다.",
      ],
      answer: 3,
      explanation: "요소는 부모를 하나만 가진다. 넣으면 원래 자리에서 빠진다. 두 곳에 두려면 `li.cloneNode(true)`로 사본을 만들어 넣는다.",
    },
    {
      key: "c4",
      question: "`<li data-count=\"3\">`에서 `li.dataset.count + 1`의 결과는?",
      choices: ["`4`", "`NaN`", "`\"31\"`", "`\"data31\"`"],
      answer: 2,
      explanation: "속성의 값은 언제나 글이다. 글과 수를 더하면 이어 붙는다. `Number(li.dataset.count) + 1`로 계산한다.",
    },
    {
      key: "c5",
      question: "완료한 할 일을 회색으로 보이게 하려고 한다. 나중에 모양을 바꾸기 쉬운 방법은?",
      choices: [
        "스크립트에서 색, 줄 긋기, 투명도를 `style`로 하나씩 넣는다.",
        "`innerHTML`로 회색 글을 다시 만들어 넣는다.",
        "`done` 클래스를 붙이고 모양은 CSS에 적는다.",
        "글의 앞에 '완료'라고 덧붙인다.",
      ],
      answer: 2,
      explanation: "스크립트는 상태만 알리고 모양은 CSS가 정하면, 디자인을 바꿀 때 CSS만 고치면 된다. 되돌릴 때도 클래스 하나만 뺀다. `style`로 넣은 값은 하나씩 지워야 한다.",
    },
  ],
  references: [
    { title: "MDN · DOM 스크립팅 소개 (영문)", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting", note: "요소를 찾고 만들고 바꾸는 입문 글(영문)" },
    { title: "MDN · Document: querySelector()", url: "https://developer.mozilla.org/ko/docs/Web/API/Document/querySelector", note: "찾는 순서와 결과" },
    { title: "MDN · Element: closest()", url: "https://developer.mozilla.org/ko/docs/Web/API/Element/closest", note: "부모 쪽으로 찾기" },
  ],
});
