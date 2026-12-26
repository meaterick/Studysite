import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "명도만 낮춰 읽기 쉽게 만들기",
    prompt: md`
상품 카드에서 읽기 어려운 세 곳의 색을 고칩니다. HTML은 그대로 두고 CSS만 수정합니다.

| 선택자 | 지금의 모습 | 바꿀 색 |
| --- | --- | --- |
| \`.hint\` | 흰 배경에 쓴 연한 회색 안내 문구 | 글자색 |
| \`.price\` | 흰 배경에 쓴 노란색 가격 | 글자색 |
| \`.button\` | 파란 배경에 흰 글자를 쓴 버튼 | 배경색 |

**규칙**

1. 세 곳 모두 글자와 배경의 명도 대비를 4.5 이상 8 이하로 맞춥니다. 8을 넘으면 거의 검은색이 되어 어떤 색인지 알아보기 어렵습니다.
2. \`hsl()\`의 **세 번째 값(명도)만** 바꿉니다. 첫 번째 값(색상)과 두 번째 값(채도)은 그대로 둡니다.
3. 버튼의 글자는 흰색으로 둡니다.

**확인하는 방법**: 채점하면 기준에 맞지 않는 곳의 지금 대비가 표시됩니다. 예를 들어 \`.hint\`의 명도가 65%이면 대비는 약 2.5로 기준보다 낮습니다. 명도를 조금씩 바꾸고 다시 채점하며 알맞은 값을 찾습니다.
`,
    starter: css`
.card { background: white; color: hsl(220 15% 20%); padding: 16px; border: 1px solid lightgray; }

/* TODO: 아래 세 규칙에서 hsl()의 명도(세 번째 값)만 바꿉니다. */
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

test("안내 문구: 흰 배경에서 대비가 4.5 이상 8 이하다", () => {
  between(contrast(css(".hint", "color"), "white"), "안내 문구");
});

test("가격: 흰 배경에서 대비가 4.5 이상 8 이하다", () => {
  between(contrast(css(".price", "color"), "white"), "가격");
});

test("버튼: 흰 글자와 배경의 대비가 4.5 이상 8 이하다", () => {
  sameColor(css(".button", "color"), "white", "버튼의 글자는 흰색으로 둡니다.");
  between(contrast("white", css(".button", "background-color")), "버튼");
});

test("색상(첫 번째 값)은 그대로다", () => {
  keeps(css(".hint", "color"), 220, "안내 문구");
  keeps(css(".price", "color"), 45, "가격");
  keeps(css(".button", "background-color"), 210, "버튼");
});
`,
    hints: [
      "흰 배경에서는 글자색이 어두울수록 대비가 커집니다. 버튼은 글자가 흰색이므로 배경이 어두울수록 대비가 커집니다. 먼저 `.hint`의 세 번째 값을 65%에서 50%로 낮추고 채점해, 대비가 얼마나 커졌는지 확인합니다.",
      "세 색에 같은 명도를 쓰면 기준에 맞지 않습니다. 노랑은 명도의 값이 같아도 다른 두 색보다 밝게 보이므로 30%보다 낮춰야 합니다. 다만 너무 낮추면 대비가 8을 넘습니다.",
      "회색은 `hsl(220 10% 42%)`, 노랑은 `hsl(45 100% 26%)`, 파랑은 `hsl(210 90% 40%)`로 지정합니다. 이때 세 곳의 대비는 5.5에서 5.7 사이입니다.",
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
    title: "브랜드 색 하나로 버튼 세 개와 오버레이 꾸미기",
    prompt: md`
브랜드 색을 저장한 CSS 변수 \`--brand\`만 바꾸면 세 버튼의 색이 모두 바뀌도록 CSS를 완성합니다. 사진 위에 놓을 오버레이 \`.shade\`의 배경도 고칩니다.

**규칙**

1. \`.button\`: 배경은 브랜드 색, 글자는 흰색입니다. 이미 작성되어 있습니다.
2. \`.button-dark\`: 배경은 브랜드 색에 **검은색을 20%** 섞은 색입니다.
3. \`.button-soft\`: 배경은 **브랜드 색 12%**와 흰색을 섞은 색이고, 글자는 브랜드 색입니다. 테두리는 두께가 \`1px\`인 실선이며, 글자색을 바꾸면 테두리의 색도 함께 바뀌어야 합니다.
4. \`.shade\`: 배경만 불투명도가 \`60%\`인 검은색으로 만듭니다. 안에 있는 흰 글자는 반투명해지지 않아야 합니다.

두 색을 섞을 때는 \`color-mix()\`에 \`in srgb\`를 씁니다. 버튼의 규칙에는 \`#1d4ed8\` 같은 값을 직접 쓰지 않고 \`var(--brand)\`를 사용합니다.

**결과의 예**: \`--brand\`가 \`#1d4ed8\`이면 \`.button-dark\`의 배경은 약 \`rgb(23 62 173)\`입니다. \`.shade\`의 배경은 흰색 위에서 \`rgb(102 102 102)\`로 보입니다.
`,
    starter: css`
:root { --brand: #1d4ed8; }

button { padding: 10px 16px; border: 0; }
.button { background: var(--brand); color: white; }

/* TODO: 브랜드 색에 검은색을 20% 섞어 배경색으로 지정합니다. */
.button-dark { color: white; }

/* TODO: 연한 배경색, 브랜드 색 글자,
   글자와 같은 색의 테두리를 지정합니다. */
.button-soft { }

/* TODO: 배경만 반투명하게 바꾸어 글자가 흐려지지 않게 합니다. */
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
  sameColor(css(".button-dark", "background-color"), mix(BRANDS[0], "black", 0.8), "브랜드 색이 " + BRANDS[0] + "일 때 .button-dark의 배경색입니다.");
});

test("연한 버튼: 배경색과 글자색", () => {
  sameColor(css(".button-soft", "background-color"), mix(BRANDS[0], "white", 0.12), "브랜드 색이 " + BRANDS[0] + "일 때 .button-soft의 배경색입니다.");
  sameColor(css(".button-soft", "color"), BRANDS[0], ".button-soft의 글자색입니다.");
});

test("연한 버튼: 테두리의 색은 글자색과 함께 바뀐다", () => {
  equal([css(".button-soft", "border-top-width"), css(".button-soft", "border-top-style")], ["1px", "solid"], "테두리의 두께와 종류입니다.");
  $(".button-soft").style.color = "purple";
  sameColor(css(".button-soft", "border-top-color"), "purple", "글자색을 보라색으로 바꾸었을 때의 테두리 색입니다.");
});

test("브랜드 색을 바꾸면 버튼의 색이 모두 바뀐다", () => {
  for (const color of BRANDS.slice(1)) {
    brand(color);
    sameColor(css(".button-dark", "background-color"), mix(color, "black", 0.8), "--brand를 " + color + "로 바꾸었을 때 .button-dark의 배경색입니다.");
    sameColor(css(".button-soft", "background-color"), mix(color, "white", 0.12), "--brand를 " + color + "로 바꾸었을 때 .button-soft의 배경색입니다.");
    sameColor(css(".button-soft", "color"), color, "--brand를 " + color + "로 바꾸었을 때 .button-soft의 글자색입니다.");
  }
});

test("오버레이: 배경만 반투명하고 글자는 흐려지지 않는다", () => {
  equal(css(".shade", "opacity"), "1", ".shade의 opacity입니다. 1보다 작으면 글자도 흐려집니다.");
  sameColor(css(".shade", "background-color"), [102, 102, 102], "흰색 위에서 보이는 오버레이의 색입니다. 세 값이 모두 0.4 × 255 = 102여야 합니다.");
});
`,
    hints: [
      "먼저 `.button-dark`에 `background`를 추가하고 값을 `color-mix()`로 만듭니다. 섞을 두 색은 `var(--brand)`와 `black`입니다. `.button-soft`의 배경도 같은 방법으로 만듭니다. `.shade`는 배경색에 불투명도를 직접 지정합니다.",
      "`color-mix(in srgb, A 12%, B)`에서 12%는 바로 앞에 쓴 A의 비율입니다. 검은색을 20% 섞을 때는 20%를 `black` 뒤에 씁니다. `.shade`에 `opacity`가 남아 있으면 배경색을 고쳐도 글자가 흐려지므로 이 선언은 지웁니다.",
      "`.button-dark`의 배경은 `color-mix(in srgb, var(--brand), black 20%)`입니다. `.button-soft`의 배경은 `color-mix(in srgb, var(--brand) 12%, white)`이고 글자색은 `var(--brand)`입니다. 테두리는 `border: 1px solid currentColor`로 지정합니다. `.shade`의 배경은 `rgb(0 0 0 / 60%)`입니다.",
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
