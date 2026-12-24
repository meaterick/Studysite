import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "품절 상품 표시하기",
    prompt: md`
상품 카드마다 재고가 \`data-stock\`에 들어 있습니다. 재고에 따라 화면을 바꿉니다. 카드의 모양은 **HTML** 탭에서 볼 수 있습니다.

1. 재고가 0인 카드에는 \`soldout\` 클래스를 붙이고, 그 안의 버튼을 누를 수 없게(\`disabled\`) 하고 버튼의 글을 \`품절\`로 바꿉니다.
2. 재고가 1에서 3 사이인 카드의 \`.stock\`에는 \`2개 남음\`처럼 씁니다. 4 이상이면 \`.stock\`을 비워 둡니다.
3. \`#summary\`에 \`상품 4개 중 1개 품절\`처럼 씁니다. 상품과 품절의 수는 세어서 구합니다.
`,
    starter: js`
const cards = document.querySelectorAll(".card");
let soldout = 0;

for (const card of cards) {
  const stock = Number(card.dataset.stock);
  const button = card.querySelector("button");

  // TODO: 재고가 0인 카드를 품절로 바꾸고 수를 셉니다.

  // TODO: 재고가 1에서 3 사이이면 남은 수를 씁니다.

}

// TODO: 세어 둔 수로 #summary를 씁니다.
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

test("재고가 0인 카드에만 soldout이 붙는다", () => {
  equal($$(".card").map((c) => c.classList.contains("soldout")), [false, false, true, false], "카드마다 soldout 클래스가 있는지 차례로 적은 값입니다.");
});

test("품절 버튼: 누를 수 없고 글이 바뀐다", () => {
  const button = card(2).querySelector("button");
  equal(button.disabled, true, "주전자의 버튼입니다.");
  equal(text(button), "품절");
});

test("다른 버튼은 그대로다", () => {
  for (const i of [0, 1, 3]) {
    const button = card(i).querySelector("button");
    equal(button.disabled, false, i + 1 + "번째 카드의 버튼입니다.");
    equal(text(button), "담기", i + 1 + "번째 카드의 버튼입니다.");
  }
});

test("남은 수는 1에서 3 사이일 때만 쓴다", () => {
  equal($$(".stock").map(text), ["", "2개 남음", "", "3개 남음"]);
});

test("#summary: 상품 수와 품절 수를 쓴다", () => {
  equal(text("#summary"), "상품 4개 중 1개 품절");
});

test("#summary: 품절 수는 세어서 구한다", () => {
  ok(!/중 1개 품절/.test(source), "코드에 '1개 품절'을 그대로 적지 않고, 센 변수를 넣습니다.");
});
`,
    hints: [
      "카드 하나에 대해 먼저 완성합니다. 반복문이 나머지 카드에 똑같이 적용합니다. `card.querySelector`로 찾으면 그 카드 안에서만 찾습니다.",
      "클래스는 `classList.add`로 붙입니다. `className = \"soldout\"`으로 대입하면 원래 있던 `card` 클래스가 사라집니다. 상품의 수는 `cards.length`입니다.",
      "`if (stock === 0) { card.classList.add(\"soldout\"); button.disabled = true; button.textContent = \"품절\"; soldout++; }`와 `else if (stock <= 3)`에서 `card.querySelector(\".stock\").textContent`에 템플릿 문자열을 넣습니다.",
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
    title: "후기 목록 만들어 넣기",
    prompt: md`
후기 배열을 화면의 \`<ul id="reviews">\`에 넣습니다. 후기의 글은 **사용자가 직접 쓴 것**이라 태그가 들어 있을 수도 있습니다.

후기 하나를 다음 모양의 요소로 만듭니다.

\`\`\`html
<li class="review">
  <strong>민지</strong>
  <p>손잡이가 편합니다.</p>
</li>
\`\`\`

- 별점(\`stars\`)이 2 이하이면 \`li\`에 \`low\` 클래스도 붙입니다.
- **최근에 쓴 후기(배열의 뒤쪽)가 위에** 오게 합니다.
- 후기의 글은 적은 그대로 보여야 합니다. \`<b>\`가 들어 있으면 글자로 보입니다.
`,
    starter: js`
const reviews = [
  { name: "민지", stars: 3, body: "손잡이가 편합니다." },
  { name: "준호", stars: 2, body: "생각보다 작아요." },
  { name: "서연", stars: 4, body: "<b>강력</b> 추천" },
];

const list = document.querySelector("#reviews");

for (const review of reviews) {
  // TODO: li, strong, p를 만들어 글을 넣고, 알맞은 자리에 붙입니다.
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
test("후기마다 li.review를 하나씩 만든다", () => {
  equal($$("#reviews > li.review").length, 3);
});

test("li 안에 strong과 p가 차례로 있다", () => {
  for (const li of $$("#reviews > li")) {
    equal([...li.children].map((el) => el.tagName.toLowerCase()), ["strong", "p"], "li 안에 있는 요소의 이름입니다.");
  }
});

test("최근 후기가 위에 온다", () => {
  equal($$("#reviews > li strong").map(text), ["서연", "준호", "민지"]);
});

test("후기의 글이 적은 그대로 보인다", () => {
  equal($$("#reviews > li p").map(text), ["<b>강력</b> 추천", "생각보다 작아요.", "손잡이가 편합니다."]);
  equal($$("#reviews b").length, 0, "후기의 글이 태그로 해석되면 안 됩니다.");
});

test("별점이 2 이하이면 low가 붙는다", () => {
  equal($$("#reviews > li").map((li) => li.classList.contains("low")), [false, true, false], "위에서부터 low 클래스가 있는지 적은 값입니다. 별점은 4, 2, 3입니다.");
});
`,
    hints: [
      "후기 하나만 만들어 `append`하는 것부터 완성합니다. 요소를 만들고, 글을 넣고, 부모에 붙이는 세 단계를 `li`, `strong`, `p`에 되풀이합니다.",
      "차례를 뒤집으려고 배열을 뒤집을 필요는 없습니다. 넣을 때마다 맨 앞에 넣으면 나중에 넣은 것이 위에 옵니다. 글은 `textContent`로 넣습니다.",
      "`const name = document.createElement(\"strong\");`처럼 만들고 `item.append(name, body);`로 한꺼번에 붙인 뒤 `list.prepend(item);`으로 넣습니다. `item.classList.toggle(\"low\", review.stars <= 2);`가 조건에 따라 클래스를 붙입니다.",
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
