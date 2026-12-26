import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/dom-select-update";

export default defineLesson({
  id: "dom-select-update",
  title: "DOM에서 요소 찾기와 바꾸기",
  tier: "core",
  requires: ["js-objects-references", "css-selectors-cascade"],
  goal: "CSS 선택자로 요소를 찾아 텍스트·속성·클래스를 바꾸고, 새 요소를 만들어 정한 위치에 추가한다.",
  why: "장바구니에 상품을 담으면 페이지의 나머지는 그대로 있고 상품의 수만 바뀐다. 페이지 전체를 다시 받지 않고 화면의 일부만 바꾸기 때문이다. 이렇게 하려면 JavaScript 코드로 화면에서 바꿀 부분을 찾아 내용을 고치고, 필요하면 새 항목을 추가할 수 있어야 한다.",
  body: md`
### DOM: 스크립트가 변경하는 문서

웹 페이지 안에서 실행되는 JavaScript 코드를 **스크립트(script)**라 하며, HTML의 \`<script>\` 태그 안에 작성한다. 스크립트로 화면의 일부를 바꾸려면, 화면의 각 부분이 JavaScript에서 다룰 수 있는 값이어야 한다.

그래서 브라우저는 HTML을 읽으면서 요소마다 객체를 하나씩 만든다. **요소(element)**는 \`<li>우유</li>\`처럼 여는 태그부터 닫는 태그까지의 한 단위다. **객체(object)**는 이름이 붙은 값과 함수를 모은 JavaScript의 값이다. 브라우저가 HTML을 읽어 만든 이 객체의 모음을 **DOM(document object model)**이라 한다.

예를 들어 \`<ul><li>우유</li><li>빵</li></ul>\`을 읽으면 \`ul\` 객체 하나와 \`li\` 객체 두 개가 생긴다. 어떤 요소를 바로 바깥에서 감싸는 요소를 **부모(parent)**, 감싸인 요소를 **자식(child)**이라 한다. 여기서는 \`ul\`이 두 \`li\`의 부모다. DOM은 모든 요소를 부모와 자식의 관계로 연결하며, 이런 구조를 **트리(tree)**라 한다.

화면에 표시되는 것은 HTML 파일이 아니라 **현재의 DOM**이다. HTML 파일은 페이지를 열 때 DOM을 만드는 데 쓰인다. 그 뒤에 스크립트가 DOM의 객체를 바꾸면 브라우저가 화면을 다시 그린다. HTML 파일은 바뀌지 않으므로, 페이지를 새로고침하면 처음 화면으로 돌아간다.

### 요소 찾기

텍스트나 모양을 바꾸려면 먼저 바꿀 요소를 DOM에서 찾아야 한다. 찾을 때는 [[lesson:css-selectors-cascade]]에서 배운 **선택자(selector)**를 쓴다. 선택자는 요소를 지정하는 표기다. \`li\`는 태그 이름으로, \`.price\`는 클래스로, \`#total\`은 \`id\`로 요소를 지정한다.

\`document\`는 페이지 전체를 나타내는 객체이며 브라우저가 미리 만들어 둔다. \`document.querySelector(".price")\`는 \`document\`에 들어 있는 함수 \`querySelector\`에 선택자를 전달해 호출하는 코드다. 찾은 요소는 \`const card = …\`처럼 **변수(variable)**에 저장한다. 변수는 값을 저장하고 이름으로 다시 사용하는 저장 공간이다.

아래 표는 요소를 찾는 코드의 범위와 결과를 비교한 것이다. \`card\`와 \`button\`은 이미 찾은 요소를 저장해 둔 변수다. \`null\`은 값이 없음을 나타내는 JavaScript의 값이다.

| 코드 | 찾는 범위 | 결과 |
| --- | --- | --- |
| \`document.querySelector(".price")\` | 페이지 전체 | 선택자에 맞는 **첫 요소**. 없으면 \`null\` |
| \`document.querySelectorAll("li")\` | 페이지 전체 | 맞는 요소를 모두 담은 목록. 없으면 빈 목록 |
| \`card.querySelector("button")\` | \`card\` 안 | 맞는 첫 요소. 없으면 \`null\` |
| \`button.closest(".card")\` | \`button\` 자신부터 부모 방향 | 가장 먼저 맞는 요소. 없으면 \`null\` |

\`querySelectorAll\`이 반환한 목록 \`list\`는 \`for (const li of list)\`로 요소를 하나씩 처리할 수 있다. 그러나 이 목록은 여러 값을 순서대로 저장하는 **배열(array)**과 종류가 달라, 배열의 함수 \`map\`을 쓸 수 없다. \`map\`은 원소(저장된 값 하나)마다 함수를 실행하고 그 결과로 새 배열을 만든다. \`map\`이 필요하면 \`[...list]\`로 같은 요소를 담은 배열을 만든다. \`...\`은 목록의 원소를 하나씩 나열하라는 표기다.

:::warn 흔한 오류: null의 속성을 바꿀 수 없다
JavaScript는 실행할 수 없는 명령을 만나면 **오류(error)**를 알리고 실행을 멈춘다. \`Cannot set properties of null (setting 'textContent')\`는 \`null\`의 \`textContent\`에 값을 대입할 수 없다는 오류다. 요소를 찾지 못해 \`querySelector\`가 \`null\`을 반환했을 때 발생하므로 다음 두 가지를 확인한다.

1. 선택자가 맞는지 확인한다. 클래스 앞에는 점(\`.\`)을, \`id\` 앞에는 \`#\`을 쓴다.
2. 스크립트가 그 요소보다 **먼저 실행되지 않았는지** 확인한다. 브라우저는 HTML을 위에서부터 읽으므로, 스크립트보다 아래에 있는 요소는 아직 DOM에 없다. 이때는 스크립트를 그 요소보다 아래로 옮긴다. 별도 파일로 작성한 스크립트는 \`<script src="app.js" defer>\`로 불러오면 HTML을 모두 읽은 뒤에 실행된다.
:::

### 찾은 요소 바꾸기

아래 코드는 상품 카드 하나를 찾아 품절로 표시한다. 코드에 처음 나오는 표기의 뜻은 다음과 같다.

| 표기 | 뜻 |
| --- | --- |
| \`<div>\`, \`<span>\` | 내용을 묶는 요소. \`div\`는 구역을, \`span\`은 문장 안의 일부를 묶는다 |
| \`<strong>\` | 중요한 내용을 나타내는 요소. 보통 굵게 표시된다 |
| \`data-id="7"\` | 이름이 \`data-\`로 시작하는 HTML 속성. 스크립트가 읽을 값을 저장하며 화면에는 보이지 않는다 |
| \`card.dataset.id\` | \`data-id\`에 저장한 값을 읽는다 |
| \`textContent\` | 요소 안의 텍스트. 문자열을 대입하면 화면의 텍스트가 바뀐다 |
| \`classList.add("soldout")\` | 요소에 \`soldout\` 클래스를 추가한다. 원래 있던 클래스는 유지된다 |
| \`button.disabled = true\` | 버튼을 누를 수 없게 한다 |
| \`typeof 값\` | 값의 종류를 나타내는 문자열. 수는 \`number\`, 문자열은 \`string\`이다 |

태그 안에 \`이름="값"\`으로 작성하는 항목은 **HTML 속성(attribute)**이다. \`card.textContent\`처럼 객체의 점 뒤에 이름을 써서 읽고 바꾸는 값은 객체의 **속성(property)**이다. 한국어로는 둘 다 속성이라 하므로 구분해서 읽는다.

HTML에 작성한 제목은 \`머그컵\`, 버튼은 \`담기\`다. 스크립트를 실행한 화면에서 두 텍스트와 카드의 모양이 어떻게 바뀌었는지 확인한다. **편집**을 눌러 숫자나 문자열을 바꾸면 화면이 바로 바뀐다.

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

  card.querySelector(".title").textContent = "빨간 머그컵";  // 텍스트를 바꾼다
  card.classList.add("soldout");                              // 클래스를 추가한다
  button.disabled = true;                                     // 누를 수 없게 한다
  button.textContent = "품절";
  console.log(card.dataset.id, typeof card.dataset.id);       // data-id의 값과 종류
</script>
\`\`\`

\`\`\`output
7 string
\`\`\`

카드가 흐리게 보이는 것은 \`soldout\` 클래스를 추가하여 CSS의 \`.card.soldout\` 규칙이 적용되었기 때문이다. \`.card.soldout\`은 두 클래스가 모두 있는 요소를 지정하고, \`opacity: 0.5\`는 요소를 반투명하게 표시한다.

출력된 \`7 string\`은 \`data-id\`의 값 \`7\`이 수가 아니라 문자열이라는 뜻이다. HTML 속성에서 읽은 값은 언제나 문자열이다. 그래서 \`card.dataset.id + 1\`은 8이 아니라 두 값을 이어 붙인 \`"71"\`이 된다. 계산할 때는 \`Number(card.dataset.id) + 1\`처럼 수로 변환한다.

아래 표는 요소에서 바꿀 수 있는 항목과 주의할 점이다. \`el\`은 찾은 요소를, \`img\`와 \`input\`은 찾은 이미지와 입력 칸을 저장한 변수다.

| 바꿀 것 | 코드 | 주의 |
| --- | --- | --- |
| 텍스트 | \`el.textContent = "…"\` | 태그도 문자 그대로 표시한다. 사용자가 입력한 문자열에도 안전하다 |
| HTML | \`el.innerHTML = "…"\` | 문자열을 HTML로 해석해 요소를 만든다. **사용자가 입력한 문자열을 대입하면 안 된다** |
| 속성 | \`el.disabled = true\`, \`img.src = "…"\`, \`el.setAttribute("aria-label", "…")\` | 입력 칸에 현재 입력된 값은 \`input.value\`로 읽는다 |
| 클래스 | \`el.classList.add("이름")\`, \`remove("이름")\`, \`toggle("이름", 조건)\` | 모양은 CSS에 작성하고, 스크립트는 클래스만 추가하거나 제거한다 |
| 모양 하나 | \`el.style.width = "40%"\` | 계산해서 정하는 값에만 쓴다. 단위를 빠뜨리면 적용되지 않는다 |

\`toggle("이름", 조건)\`은 조건이 참이면 클래스를 추가하고 거짓이면 제거한다. \`setAttribute(이름, 값)\`은 HTML 속성의 값을 지정한다. \`aria-label\`은 화면의 내용을 음성으로 읽는 프로그램에 요소의 이름을 알리는 HTML 속성이다.

\`innerHTML\`에 사용자가 입력한 문자열을 대입하면 그 안에 있는 코드가 실행될 수 있다. 다른 사람이 입력한 코드가 페이지에서 실행되는 이 문제를 **XSS(cross-site scripting)**라 한다. 원인과 막는 방법은 [[lesson:xss-escaping]]에서 다룬다. 그 전까지는 문자열을 표시할 때 항상 \`textContent\`를 쓴다.

### 새 요소를 만들어 추가하기

메모나 후기는 몇 개가 될지 미리 알 수 없으므로 HTML에 모두 작성해 둘 수 없다. 이런 항목은 스크립트가 다음 순서로 만든다.

1. \`document.createElement("li")\`로 요소를 만든다. 이때는 아직 DOM에 연결되지 않아 화면에 보이지 않는다.
2. \`textContent\`에 표시할 문자열을 대입한다.
3. 부모 요소의 \`append\`나 \`prepend\`로 추가한다. \`append\`는 자식의 맨 뒤에, \`prepend\`는 맨 앞에 추가한다.

아래 코드는 메모 두 개를 만들어 추가하고, 마지막에 \`first\`를 한 번 더 추가한다. 결과에서 메모의 순서와 개수를 확인한다. \`notes.children\`은 \`notes\`의 자식 요소를 모두 담은 목록이다. \`map((li) => li.textContent)\`는 \`li\`마다 텍스트를 읽어 새 배열을 만든다.

\`\`\`html-run
<ul id="notes"><li>첫 메모</li></ul>

<script>
  const notes = document.querySelector("#notes");

  const item = document.createElement("li");
  item.textContent = "<b>둘째</b> 메모";       // 태그도 문자 그대로 표시된다
  notes.append(item);                          // 맨 뒤에 추가한다

  const first = document.createElement("li");
  first.textContent = "맨 앞 메모";
  notes.prepend(first);                        // 맨 앞에 추가한다

  notes.append(first);                         // 이미 있는 요소이므로 이동한다
  console.log([...notes.children].map((li) => li.textContent));
</script>
\`\`\`

\`\`\`output
["첫 메모", "<b>둘째</b> 메모", "맨 앞 메모"]
\`\`\`

\`first\`를 두 번 추가했지만 결과에는 한 번만 나온다. 목록은 다음과 같이 바뀌었다.

| 실행한 코드 | 목록의 순서 |
| --- | --- |
| 처음 | 첫 메모 |
| \`notes.append(item)\` | 첫 메모 → \`<b>둘째</b>\` 메모 |
| \`notes.prepend(first)\` | 맨 앞 메모 → 첫 메모 → \`<b>둘째</b>\` 메모 |
| \`notes.append(first)\` | 첫 메모 → \`<b>둘째</b>\` 메모 → 맨 앞 메모 |

요소 하나는 DOM에서 한 위치에만 있을 수 있다. 이미 DOM에 있는 요소를 다른 위치에 추가하면 복사되지 않고 이동한다. \`el.before(새요소)\`와 \`el.after(새요소)\`는 \`el\`의 바로 앞과 바로 뒤에 추가하고, \`el.remove()\`는 \`el\`을 DOM에서 제거한다.

### 계산할 값은 화면에서 읽지 않는다

화면의 \`"12,000원"\`을 읽어 계산하려면 쉼표와 '원'을 제거하고 수로 변환해야 한다. 이런 코드는 표시 형식만 바뀌어도 올바른 값을 얻지 못한다. 계산할 값은 변수나 \`data-\` 속성에 저장하고, 화면에는 그 값을 **표시하기만** 한다. 이 원칙에 따라 변수의 값으로 화면 전체를 그리는 방법은 [[lesson:state-driven-render]]에서 다룬다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "브라우저의 `closest`처럼 자신부터 부모 방향으로 올라가며 태그 이름이 같은 것을 찾는 함수입니다. 요소 대신 일반 객체를 사용하며, `parent`에는 부모 객체가 저장되어 있습니다.\n\n`while (조건)`은 조건이 참인 동안 뒤의 문장을 반복합니다. `node && node.tag !== tag`는 `node`가 `null`이 아니고, 태그 이름이 찾는 이름과 다르다는 조건입니다.\n\n`console.log`는 세 결과를 공백으로 구분해 한 줄에 출력합니다. 출력되는 한 줄을 입력하십시오.",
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
      explanation: "첫째 값: `item`의 태그 이름이 찾는 `li`와 같으므로 반복하지 않고 `item` 자신을 반환한다. 따라서 `=== item`의 결과는 `true`다.\n\n둘째 값: `li`에서 `ul`, `body`로 두 번 이동해 `body` 객체를 찾고, 그 객체의 `tag`인 `body`를 출력한다.\n\n셋째 값: `p`는 어디에도 없다. `body`의 `parent`인 `null`까지 이동하면 반복이 끝나므로 `null`을 반환한다. 브라우저의 `closest`도 찾지 못하면 `null`을 반환하므로, 결과를 사용하기 전에 `null`인지 확인한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "상품 카드 100개에 할인한 가격을 표시하려고 한다. 원래 가격은 화면에 표시된 문자열 `\"12,000원\"`에서 읽을 수도 있고, 카드의 속성 `data-price=\"12000\"`에서 읽을 수도 있다. 어느 쪽에서 읽는 것이 나은지 선택하고, 다른 쪽에서 읽을 때 생길 수 있는 문제를 두 가지 쓰라.",
      answer: md`
\`data-price\`에서 읽는 것이 낫다. 속성에서 읽은 값은 문자열이므로 \`Number(card.dataset.price)\`처럼 수로 변환한 뒤 계산한다.

화면의 문자열에서 읽을 때의 첫째 문제는 표시 형식에 영향을 받는다는 것이다. \`Number("12,000원")\`은 수로 읽을 수 없어 수가 아님을 뜻하는 \`NaN\`이 되므로, 쉼표와 '원'을 제거하는 코드가 필요하다. 표시 형식이 \`"₩12,000"\`이나 \`"1만 2천 원"\`으로 바뀌면 그 코드는 올바른 값을 얻지 못한다.

둘째 문제는 코드를 다시 실행하면 할인이 두 번 적용된다는 것이다. 할인한 가격을 화면에 표시하면 원래 가격이 화면에서 없어진다. 다시 실행한 코드는 이미 할인된 가격을 읽어 한 번 더 할인한다.
`,
      keyPoints: [
        "`data-price`를 선택하고, 읽은 문자열을 수로 변환한다고 썼다.",
        "화면에서 읽으면 표시 형식이 바뀌었을 때 올바른 값을 얻지 못한다고 썼다.",
        "화면에서 읽으면 코드를 다시 실행할 때 이미 할인된 가격을 읽어 결과가 틀린다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "합계를 표시하려고 `document.querySelector(\"#total\").textContent = \"0원\"`을 실행했더니 `Cannot set properties of null`이라는 오류가 발생했다. 원인으로 알맞은 것은?",
      choices: [
        "`textContent`에 문자열을 대입할 수 없는 요소다.",
        "`id`가 `total`인 요소를 찾지 못했다.",
        "`\"0원\"`이 수가 아니라 문자열이다.",
        "요소에 이미 다른 텍스트가 들어 있다.",
      ],
      answer: 1,
      explanation: "오류의 내용은 `null`의 속성에 값을 대입할 수 없다는 것이다. `querySelector`는 맞는 요소가 없으면 `null`을 반환하므로, `id`가 `total`인 요소를 찾지 못한 것이 원인이다. `id`의 철자를 확인하고, 스크립트가 그 요소보다 먼저 실행되지 않았는지 확인한다.\n\n`textContent`는 모든 요소에 있으며 문자열을 대입하는 속성이므로 `\"0원\"`을 대입해도 된다. 요소에 다른 텍스트가 있으면 오류 없이 새 텍스트로 바뀐다.",
    },
    {
      key: "c2",
      question: "사용자가 입력 칸 `input`에 작성한 후기를 문단 요소 `p`에 표시하려고 한다. 후기에 태그가 들어 있어도 안전하게 표시하는 코드는?",
      choices: [
        "`p.textContent = input.value`",
        "`p.innerHTML = input.value`",
        "`p.value = input.value`",
        "`p.style = input.value`",
      ],
      answer: 0,
      explanation: "`textContent`에 대입한 문자열은 태그가 있어도 문자 그대로 표시되므로 안전하다. `innerHTML`은 문자열을 HTML로 해석하므로 후기에 들어 있는 코드가 실행될 수 있다.\n\n`value`는 입력 칸의 값을 나타내는 속성이라 `p`에 대입해도 화면에 표시되지 않는다. `style`은 요소의 모양을 지정하는 속성이므로 텍스트를 표시하지 못한다.",
    },
    {
      key: "c3",
      question: "첫 번째 목록에 표시된 `li` 요소를 찾아, 두 번째 목록인 `ul`의 `append`에 전달했다. 결과는?",
      choices: [
        "두 목록에 하나씩 표시된다.",
        "이미 부모가 있어 오류가 발생한다.",
        "첫 번째 목록에 그대로 남는다.",
        "두 번째 목록으로 이동한다.",
      ],
      answer: 3,
      explanation: "요소의 부모는 하나뿐이다. 이미 DOM에 있는 요소를 `append`에 전달하면 원래 부모에서 제거되고 새 부모에 추가된다. 사본이 생기지 않으며 오류도 발생하지 않는다.\n\n두 목록에 모두 표시하려면 `li.cloneNode(true)`로 사본을 만들어 추가한다. `true`는 요소 안의 내용까지 복사하라는 뜻이다.",
    },
    {
      key: "c4",
      question: "`<li data-count=\"3\">`을 찾아 변수 `li`에 저장했다. `li.dataset.count + 1`의 결과는?",
      choices: ["`4`", "`NaN`", "`\"31\"`", "`\"data31\"`"],
      answer: 2,
      explanation: "HTML 속성에서 읽은 값은 언제나 문자열이므로 `li.dataset.count`는 `\"3\"`이다. 문자열과 수를 `+`로 더하면 수를 문자열로 바꾸어 이어 붙이므로 `\"31\"`이 된다.\n\n`4`를 얻으려면 `Number(li.dataset.count) + 1`로 계산한다. `NaN`은 `Number(\"세 개\")`처럼 수로 읽을 수 없는 문자열을 변환할 때 나온다. `dataset.count`는 속성의 이름이 아니라 값만 읽으므로 `\"data31\"`이 되지 않는다.",
    },
    {
      key: "c5",
      question: "할 일 목록에서 완료한 항목을 회색으로 표시하려고 한다. 나중에 디자인을 바꾸기 쉬운 방법은?",
      choices: [
        "스크립트에서 색, 취소선, 투명도를 `style`로 하나씩 지정한다.",
        "`innerHTML`로 회색 텍스트를 다시 만들어 대입한다.",
        "`done` 클래스를 추가하고 모양은 CSS에 작성한다.",
        "항목의 텍스트 앞에 '완료'라고 덧붙인다.",
      ],
      answer: 2,
      explanation: "스크립트는 완료한 항목에 클래스만 추가하고 모양은 CSS가 정하면, 디자인을 바꿀 때 CSS만 고치면 된다. 완료를 취소할 때도 클래스 하나만 제거하면 된다.\n\n`style`로 지정하면 디자인을 바꿀 때 스크립트를 고쳐야 하고, 취소할 때 값을 하나씩 지워야 한다. `innerHTML`은 사용자가 입력한 할 일을 HTML로 해석하므로 안전하지 않다. '완료'를 덧붙이면 색은 바뀌지 않고 할 일의 텍스트만 달라진다.",
    },
  ],
  references: [
    { title: "MDN · DOM 스크립팅 소개 (영문)", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting", note: "요소를 찾고, 만들고, 바꾸는 방법을 설명하는 입문 문서(영문)" },
    { title: "MDN · Document: querySelector()", url: "https://developer.mozilla.org/ko/docs/Web/API/Document/querySelector", note: "요소를 찾는 순서와 반환값" },
    { title: "MDN · Element: closest()", url: "https://developer.mozilla.org/ko/docs/Web/API/Element/closest", note: "자신부터 부모 방향으로 요소를 찾는 함수" },
  ],
});
