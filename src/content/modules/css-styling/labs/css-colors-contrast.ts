import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "명도만 낮춰 읽기 쉽게 만들기",
    prompt: md`
상품 카드의 글이 잘 읽히지 않습니다. 세 곳의 명도 대비를 **4.5 이상 8 이하**로 맞춥니다. 8을 넘으면 거의 검은색이 되어 어떤 색인지 알아보기 어렵습니다.

- \`.hint\`: 흰 바탕의 회색 안내 글
- \`.price\`: 흰 바탕의 노란 가격
- \`.button\`: 파란 바탕의 흰 글자. 글자는 흰색으로 두고 바탕을 바꿉니다.

\`hsl()\`의 **세 번째 값(명도)만** 바꿉니다. 색상과 채도는 그대로 둡니다. 채점하면 지금 대비를 알려 주므로 값을 조금씩 바꾸며 찾습니다.
`,
    starter: css`
.card { background: white; color: hsl(220 15% 20%); padding: 16px; border: 1px solid lightgray; }

/* TODO: 명도(세 번째 값)만 바꿉니다. */
.hint { color: hsl(220 10% 65%); }

.price { color: hsl(45 100% 50%); font-weight: 700; }

.button { background: hsl(210 90% 60%); color: white; border: 0; padding: 10px 16px; }
`,
    page: {
      html: html`
<div class="card">
  <h2>도자기 머그컵</h2>
  <p class="hint">전자레인지에 쓸 수 있다.</p>
  <p class="price">18,000원</p>
  <button class="button">장바구니에 담기</button>
</div>
`,
    },
    tests: js`
${COLORS}
const between = (value, name) => ok(value >= 4.5 && value <= 8, name + "의 명도 대비는 지금 " + value + "입니다. " + (value < 4.5 ? "더 어둡게" : "더 밝게") + " 바꾸십시오.");
const keeps = (color, wanted, name) => {
  const now = hue(color);
  ok(now !== null && Math.abs(now - wanted) <= 6, name + "의 색상(첫 번째 값)은 " + wanted + "도 그대로 둡니다. 지금 색 = rgb(" + rgb(color).join(", ") + ")");
};

test("안내 글: 흰 바탕에서 대비가 4.5 이상 8 이하다", () => {
  between(contrast(css(".hint", "color"), "white"), "안내 글");
});

test("가격: 흰 바탕에서 대비가 4.5 이상 8 이하다", () => {
  between(contrast(css(".price", "color"), "white"), "가격");
});

test("버튼: 흰 글자와 바탕의 대비가 4.5 이상 8 이하다", () => {
  sameColor(css(".button", "color"), "white", "버튼의 글자는 흰색으로 둡니다.");
  between(contrast("white", css(".button", "background-color")), "버튼");
});

test("색의 계열은 그대로다", () => {
  keeps(css(".hint", "color"), 220, "안내 글");
  keeps(css(".price", "color"), 45, "가격");
  keeps(css(".button", "background-color"), 210, "버튼");
});
`,
    hints: [
      "흰 바탕에서는 색이 어두울수록 대비가 커집니다. 세 번째 값을 낮추고 채점해 대비가 얼마나 변하는지 봅니다.",
      "세 색에 같은 명도를 쓰면 맞지 않습니다. 노랑은 눈에 밝게 보이는 색이라 다른 두 색보다 훨씬 낮춰야 합니다.",
      "회색은 `hsl(220 10% 42%)`, 노랑은 `hsl(45 100% 26%)`, 파랑은 `hsl(210 90% 40%)` 근처에서 맞습니다.",
    ],
    solution: css`
.card { background: white; color: hsl(220 15% 20%); padding: 16px; border: 1px solid lightgray; }

.hint { color: hsl(220 10% 42%); }

.price { color: hsl(45 100% 26%); font-weight: 700; }

.button { background: hsl(210 90% 40%); color: white; border: 0; padding: 10px 16px; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "브랜드 색 하나로 버튼 네 개 만들기",
    prompt: md`
\`--brand\` 하나만 바꾸면 모든 버튼의 색이 따라 바뀌게 합니다. 색을 직접 적지 않고 \`--brand\`에서 만들어 냅니다. 섞을 때는 \`in srgb\`를 씁니다.

- \`.button\`: 바탕은 브랜드 색, 글자는 흰색입니다(이미 있습니다).
- \`.button-dark\`: 바탕은 브랜드 색에 **검은색을 20%** 섞은 색입니다.
- \`.button-soft\`: 바탕은 **브랜드 색 12%**와 흰색을 섞은 색, 글자는 브랜드 색입니다. 테두리는 글자색과 같은 \`1px\` 실선입니다.
- \`.shade\`: 사진 위에 까는 막입니다. 바탕만 \`60%\` 불투명한 검은색이고, 안의 흰 글자는 흐려지지 않습니다.
`,
    starter: css`
:root { --brand: #1d4ed8; }

button { padding: 10px 16px; border: 0; }
.button { background: var(--brand); color: white; }

/* TODO: 브랜드 색에 검은색을 20% 섞습니다. */
.button-dark { color: white; }

/* TODO: 연한 바탕과 브랜드 색 글자, 글자와 같은 색의 테두리를 만듭니다. */
.button-soft { }

/* TODO: 글자는 흐려지지 않게 합니다. */
.shade { background: black; opacity: 0.6; color: white; padding: 12px; }
`,
    page: {
      html: html`
<button class="button">담기</button>
<button class="button-dark">담는 중</button>
<button class="button-soft">찜하기</button>
<p class="shade">봄 세일</p>
`,
    },
    tests: js`
${COLORS}
const brand = (color) => document.documentElement.style.setProperty("--brand", color);
const BRANDS = ["#1d4ed8", "#b91c1c", "#15803d"];

test("진한 버튼: 검은색을 20% 섞었다", () => {
  sameColor(css(".button-dark", "background-color"), mix(BRANDS[0], "black", 0.8), "브랜드 색이 " + BRANDS[0] + "일 때 .button-dark의 바탕입니다.");
});

test("연한 버튼: 바탕과 글자", () => {
  sameColor(css(".button-soft", "background-color"), mix(BRANDS[0], "white", 0.12), "브랜드 색이 " + BRANDS[0] + "일 때 .button-soft의 바탕입니다.");
  sameColor(css(".button-soft", "color"), BRANDS[0], ".button-soft의 글자색입니다.");
});

test("연한 버튼: 테두리는 글자색을 따라간다", () => {
  equal([css(".button-soft", "border-top-width"), css(".button-soft", "border-top-style")], ["1px", "solid"], "테두리의 두께와 종류입니다.");
  $(".button-soft").style.color = "purple";
  sameColor(css(".button-soft", "border-top-color"), "purple", "글자색을 보라색으로 바꾸었을 때의 테두리 색입니다.");
});

test("브랜드 색을 바꾸면 모두 따라 바뀐다", () => {
  for (const color of BRANDS.slice(1)) {
    brand(color);
    sameColor(css(".button-dark", "background-color"), mix(color, "black", 0.8), "--brand를 " + color + "로 바꾸었을 때 .button-dark의 바탕입니다.");
    sameColor(css(".button-soft", "background-color"), mix(color, "white", 0.12), "--brand를 " + color + "로 바꾸었을 때 .button-soft의 바탕입니다.");
    sameColor(css(".button-soft", "color"), color, "--brand를 " + color + "로 바꾸었을 때 .button-soft의 글자색입니다.");
  }
});

test("막: 바탕만 반투명하고 글자는 흐려지지 않는다", () => {
  equal(css(".shade", "opacity"), "1", ".shade의 opacity입니다. 1보다 작으면 글자도 흐려집니다.");
  sameColor(css(".shade", "background-color"), [102, 102, 102], "흰색 위에서 보이는 막의 색입니다. 0.4 × 255 = 102여야 합니다.");
});
`,
    hints: [
      "버튼 두 개는 `color-mix()`로 브랜드 색에서 만들고, 막은 색에 직접 투명도를 적습니다.",
      "`color-mix(in srgb, A 12%, B)`에서 12%는 바로 앞에 적은 A의 몫입니다. 검은색을 20% 섞을 때는 20%를 `black` 뒤에 적습니다.",
      "`color-mix(in srgb, var(--brand), black 20%)`, `color-mix(in srgb, var(--brand) 12%, white)`, `border: 1px solid currentColor`, `background: rgb(0 0 0 / 60%)`을 씁니다. `opacity`는 지웁니다.",
    ],
    solution: css`
:root { --brand: #1d4ed8; }

button { padding: 10px 16px; border: 0; }
.button { background: var(--brand); color: white; }

.button-dark { background: color-mix(in srgb, var(--brand), black 20%); color: white; }

.button-soft {
  background: color-mix(in srgb, var(--brand) 12%, white);
  color: var(--brand);
  border: 1px solid currentColor;
}

.shade { background: rgb(0 0 0 / 60%); color: white; padding: 12px; }
`,
  },
]);
