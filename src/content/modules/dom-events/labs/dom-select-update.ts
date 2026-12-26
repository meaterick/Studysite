import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "품절 상품 표시하기",
    prompt: md`
상품 카드의 재고를 읽어 품절된 상품과 얼마 남지 않은 상품을 화면에 표시하는 스크립트를 완성합니다. 카드의 구조는 **HTML** 탭에서 볼 수 있습니다.

**읽는 값**: 카드마다 \`data-stock\` 속성에 재고가 저장되어 있습니다. 시작 코드는 이 값을 수로 변환해 \`stock\`에 저장합니다.

**바꾸는 요소**: 카드(\`.card\`), 카드 안의 \`button\`과 \`.stock\`, 카드 목록 위의 \`#summary\`입니다.

1. 재고가 0인 카드에는 \`soldout\` 클래스를 추가합니다. 그 카드의 버튼은 \`disabled\`를 \`true\`로 바꾸어 누를 수 없게 하고, 버튼의 텍스트를 \`품절\`로 바꿉니다.
2. 재고가 1 이상 3 이하인 카드는 \`.stock\`에 \`2개 남음\`처럼 남은 수를 표시합니다. 재고가 0이거나 4 이상이면 \`.stock\`을 비워 둡니다.
3. \`#summary\`에 \`상품 4개 중 1개 품절\`처럼 표시합니다. 상품의 수와 품절된 상품의 수는 스크립트가 세어서 구합니다.

재고에 따른 결과는 다음과 같습니다.

| 재고 | \`soldout\` 클래스 | 버튼 | \`.stock\` |
| --- | --- | --- | --- |
| 4 | 없음 | \`담기\` | 비어 있음 |
| 2 | 없음 | \`담기\` | \`2개 남음\` |
| 0 | 있음 | \`품절\`, 누를 수 없음 | 비어 있음 |
`,
    starter: js`
const cards = document.querySelectorAll(".card");
let soldout = 0;

for (const card of cards) {
  const stock = Number(card.dataset.stock);
  const button = card.querySelector("button");

  // TODO: stock이 0이면 카드와 버튼을 품절로 바꾸고,
  // soldout을 1 늘립니다.

  // TODO: stock이 1 이상 3 이하이면
  // 카드 안의 .stock에 남은 수를 표시합니다.

}

// TODO: 상품의 수와 soldout을 사용해 #summary의 텍스트를 바꿉니다.
`,
    page: {
      html: `<p id="summary"></p>
<div class="card" data-stock="4"><strong>머그컵</strong> <span class="stock"></span> <button>담기</button></div>
<div class="card" data-stock="2"><strong>접시</strong> <span class="stock"></span> <button>담기</button></div>
<div class="card" data-stock="0"><strong>주전자</strong> <span class="stock"></span> <button>담기</button></div>
<div class="card" data-stock="3"><strong>숟가락</strong> <span class="stock"></span> <button>담기</button></div>
`,
      css: `.card { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; padding: 10px; border: 1px solid silver; border-radius: 8px; }
.card button { margin-left: auto; }
.soldout { opacity: 0.5; }
.stock { color: firebrick; }
`,
    },
    tests: js`
const card = (i) => $$(".card")[i];

test("재고가 0인 카드에만 soldout 클래스를 추가한다", () => {
  equal($$(".card").map((c) => c.classList.contains("soldout")), [false, false, true, false], "위의 카드부터 soldout 클래스가 있으면 true, 없으면 false로 나타낸 값입니다.");
});

test("품절 버튼: 누를 수 없고 텍스트가 바뀐다", () => {
  const button = card(2).querySelector("button");
  equal(button.disabled, true, "재고가 0인 주전자 카드에서 버튼의 disabled 값입니다.");
  equal(text(button), "품절");
});

test("재고가 있는 카드의 버튼은 바뀌지 않는다", () => {
  for (const i of [0, 1, 3]) {
    const button = card(i).querySelector("button");
    equal(button.disabled, false, i + 1 + "번째 카드의 버튼입니다.");
    equal(text(button), "담기", i + 1 + "번째 카드의 버튼입니다.");
  }
});

test("남은 수는 재고가 1 이상 3 이하일 때만 표시한다", () => {
  equal($$(".stock").map(text), ["", "2개 남음", "", "3개 남음"]);
});

test("#summary: 상품 수와 품절 수를 표시한다", () => {
  equal(text("#summary"), "상품 4개 중 1개 품절");
});

test("#summary: 품절 수는 세어서 구한다", () => {
  ok(!/중 1개 품절/.test(source), "코드에 '1개 품절'을 직접 작성하지 않고, 품절된 상품을 센 변수를 사용합니다.");
});
`,
    hints: [
      "`for (const card of cards)`는 카드를 하나씩 `card`에 저장하면서 중괄호 안의 코드를 반복합니다. 따라서 카드 하나를 처리하는 코드만 작성하면 됩니다. 먼저 `if`로 `stock`이 0인지 확인하고, 참이면 카드의 클래스, 버튼의 `disabled`, 버튼의 텍스트를 차례로 바꿉니다. 그다음 `else if`로 재고가 3 이하인 경우를 처리합니다. `#summary`는 반복이 끝난 뒤에 바꿉니다.",
      "클래스는 `classList.add`로 추가합니다. `className`은 클래스 전체를 나타내는 속성이므로, `className = \"soldout\"`으로 대입하면 원래 있던 `card` 클래스가 없어집니다. 카드 안의 요소는 `document`가 아니라 `card.querySelector`로 찾아야 그 카드에서만 찾습니다. 상품의 수는 `cards.length`입니다. 품절된 상품의 수는 재고가 0일 때마다 `soldout++`로 1씩 늘려 셉니다.",
      "`if (stock === 0)`의 중괄호 안에는 네 문장을 작성합니다. `card.classList.add(\"soldout\");`과 `button.disabled = true;`를 먼저 작성합니다. 이어서 `button.textContent = \"품절\";`과 `soldout++;`를 작성합니다.\n\n`else if (stock <= 3)`에서는 `card.querySelector(\".stock\").textContent`에 템플릿 문자열을 대입합니다. 템플릿 문자열은 백틱(`` ` ``)으로 감싸며, `` `${stock}개 남음` ``이라고 쓰면 `${stock}` 위치에 변수의 값이 들어갑니다. `#summary`에도 같은 방법으로 `cards.length`와 `soldout`의 값을 넣습니다.",
    ],
    solution: js`
const cards = document.querySelectorAll(".card");
let soldout = 0;

for (const card of cards) {
  const stock = Number(card.dataset.stock);
  const button = card.querySelector("button");

  if (stock === 0) {
    card.classList.add("soldout");
    button.disabled = true;
    button.textContent = "품절";
    soldout++;
  } else if (stock <= 3) {
    card.querySelector(".stock").textContent = \`\${stock}개 남음\`;
  }
}

document.querySelector("#summary").textContent = \`상품 \${cards.length}개 중 \${soldout}개 품절\`;
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "후기 목록 만들어 추가하기",
    prompt: md`
배열에 저장된 상품 후기를 화면의 목록 \`<ul id="reviews">\`에 표시하는 스크립트를 완성합니다.

**읽는 값**: 배열 \`reviews\`의 원소는 후기 하나를 나타내는 객체입니다. \`name\`은 작성자의 이름, \`stars\`는 별점, \`body\`는 후기의 내용입니다. 내용은 **사용자가 직접 입력한 문자열**이므로 태그가 들어 있을 수도 있습니다.

**만드는 요소**: 후기 하나를 다음 구조의 요소로 만듭니다.

\`\`\`html
<li class="review">
  <strong>민지</strong>
  <p>손잡이가 편합니다.</p>
</li>
\`\`\`

1. 후기마다 \`li\`를 하나 만들어 \`review\` 클래스를 지정하고, 그 안에 \`strong\`과 \`p\`를 이 순서로 추가합니다.
2. 별점(\`stars\`)이 2 이하이면 \`li\`에 \`low\` 클래스도 추가합니다.
3. **최근에 작성한 후기가 위에** 오게 합니다. 배열의 뒤쪽에 있을수록 최근에 작성한 후기입니다.
4. 후기의 내용은 입력한 그대로 표시합니다. 내용에 \`<b>\`가 들어 있으면 굵게 표시하지 않고 \`<b>\`라는 문자로 표시합니다.

시작 코드의 배열을 사용하면 위에서부터 서연, 준호, 민지의 후기가 표시됩니다. 서연의 내용은 \`<b>강력</b> 추천\`으로 보이고, 별점이 2인 준호의 후기에만 \`low\` 클래스가 있습니다.
`,
    starter: js`
const reviews = [
  { name: "민지", stars: 3, body: "손잡이가 편합니다." },
  { name: "준호", stars: 2, body: "생각보다 작아요." },
  { name: "서연", stars: 4, body: "<b>강력</b> 추천" },
];

const list = document.querySelector("#reviews");

for (const review of reviews) {
  // TODO: li, strong, p를 만들어 텍스트를 대입하고, 최근 후기가
  // 위에 오도록 추가합니다.
  // 아래 세 줄은 내용을 HTML로 해석하고 맨 뒤에 추가하므로 고쳐야 합니다.
  const item = document.createElement("li");
  item.innerHTML = review.body;
  list.append(item);
}
`,
    page: {
      html: `<h2>후기</h2>
<ul id="reviews"></ul>
`,
      css: `#reviews { padding: 0; list-style: none; }
.review { margin-bottom: 8px; padding: 10px; border: 1px solid silver; border-radius: 8px; }
.review p { margin: 4px 0 0; }
.low { border-color: firebrick; }
`,
    },
    tests: js`
test("후기마다 review 클래스가 있는 li를 하나씩 만든다", () => {
  equal($$("#reviews > li.review").length, 3);
});

test("li 안에 strong과 p가 이 순서로 있다", () => {
  for (const li of $$("#reviews > li")) {
    equal([...li.children].map((el) => el.tagName.toLowerCase()), ["strong", "p"], "li 안에 있는 요소의 태그 이름입니다.");
  }
});

test("최근에 작성한 후기가 위에 있다", () => {
  equal($$("#reviews > li strong").map(text), ["서연", "준호", "민지"]);
});

test("후기의 내용을 입력한 그대로 표시한다", () => {
  equal($$("#reviews > li p").map(text), ["<b>강력</b> 추천", "생각보다 작아요.", "손잡이가 편합니다."]);
  equal($$("#reviews b").length, 0, "후기의 내용에서 만들어진 b 요소의 수입니다. 내용을 HTML로 해석하면 안 됩니다.");
});

test("별점이 2 이하이면 low 클래스를 추가한다", () => {
  equal($$("#reviews > li").map((li) => li.classList.contains("low")), [false, true, false], "위의 후기부터 low 클래스가 있으면 true, 없으면 false로 나타낸 값입니다. 별점은 차례로 4, 2, 3입니다.");
});
`,
    hints: [
      "먼저 후기 하나를 `li`로 만들어 목록에 추가하는 코드를 완성합니다. `strong`과 `p`는 각각 세 단계로 처리합니다. `document.createElement`로 만들고, `textContent`에 문자열을 대입하고, `li`에 추가합니다. `li`에는 문자열을 직접 대입하지 않고, 두 요소를 추가한 뒤 `list`에 추가합니다. 클래스와 표시 순서는 그다음에 처리합니다.",
      "순서를 바꾸려고 배열을 뒤집을 필요는 없습니다. 후기를 만들 때마다 목록의 맨 앞에 추가하면 나중에 추가한 후기가 위에 옵니다. 시작 코드의 `innerHTML`은 내용의 `<b>`를 태그로 해석하므로 `textContent`를 사용합니다. `className`에 새 값을 대입하면 앞에서 지정한 클래스가 없어지므로, `low`는 `classList`로 추가합니다.",
      "`const name = document.createElement(\"strong\");`으로 요소를 만들고 `name.textContent = review.name;`으로 이름을 대입합니다. `p`도 같은 방법으로 만들어 `body`에 저장합니다. `item.append(name, body);`는 두 요소를 `li` 안에 차례로 추가합니다. `list.prepend(item);`은 `li`를 목록의 맨 앞에 추가합니다. `review` 클래스는 `item.classList.add(\"review\");`로 추가합니다. `low` 클래스는 `item.classList.toggle(\"low\", review.stars <= 2);`로 지정합니다.",
    ],
    solution: js`
const reviews = [
  { name: "민지", stars: 3, body: "손잡이가 편합니다." },
  { name: "준호", stars: 2, body: "생각보다 작아요." },
  { name: "서연", stars: 4, body: "<b>강력</b> 추천" },
];

const list = document.querySelector("#reviews");

for (const review of reviews) {
  const item = document.createElement("li");
  item.className = "review";
  item.classList.toggle("low", review.stars <= 2);

  const name = document.createElement("strong");
  name.textContent = review.name;
  const body = document.createElement("p");
  body.textContent = review.body;

  item.append(name, body);
  list.prepend(item);
}
`,
  },
]);
