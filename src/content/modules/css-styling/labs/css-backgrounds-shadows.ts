import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

const photo = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Crect width='1200' height='800' fill='khaki'/%3E%3Ccircle cx='600' cy='400' r='260' fill='tomato'/%3E%3C/svg%3E";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "사진 위에 제목 표시하기",
    prompt: md`
축제 안내 페이지의 맨 위에 표시할 영역 \`.hero\`를 꾸밉니다. 사진을 배경으로 놓고, 그 위에 흰 글자로 제목과 시각을 표시합니다.

**주어진 것**

- HTML에는 제목과 시각이 있는 \`<header class="hero">\`가 있습니다. HTML은 수정하지 않습니다.
- 사진의 주소는 CSS 변수 \`--photo\`에 \`url(...)\` 형식으로 저장되어 있습니다. \`url(...)\`을 쓸 자리에 \`var(--photo)\`를 쓰면 됩니다.

**규칙**

1. \`.hero\`의 너비와 높이의 비율은 \`16\` 대 \`9\`입니다. 너비가 800 px이면 높이는 450 px입니다.
2. 배경은 위에서부터 반투명한 검은색, 사진, 배경색의 순서로 겹칩니다.
3. 반투명한 검은색의 불투명도는 \`60%\`입니다. 사진을 어둡게 해 흰 글자를 읽기 쉽게 합니다.
4. 사진은 비율을 유지하면서 \`.hero\`를 빈 공간 없이 채우고, 사진의 가운데 부분이 보입니다.
5. 맨 아래의 배경색은 어두운 색입니다. 사진을 내려받지 못해도 글자를 읽을 수 있도록, 흰 글자와의 명도 대비가 7 이상이어야 합니다.
`,
    starter: css`
body { margin: 0; }

.hero {
  color: white;
  padding: 16px;
  box-sizing: border-box;
  /* TODO: 너비와 높이의 비율을 정합니다. */
  /* TODO: 아래의 배경을
     세 가지(반투명한 검은색, 사진, 배경색)로 바꿉니다. */
  background: var(--photo);
}
`,
    page: {
      html: html`
<style>:root { --photo: url("${photo}"); }</style>
<header class="hero">
  <h1>강변 불빛 축제</h1>
  <p>10월 3일 오후 6시부터</p>
</header>
`,
    },
    tests: js`
${COLORS}
// 쉼표로 구분된 배경을 나눈다. 괄호 안의 쉼표에서는 나누지 않는다.
const layers = (value) => value.split(/,(?![^(]*\))/).map((v) => v.trim());
const images = () => css(".hero", "background-image").match(/(?:[a-z-]+-gradient|url)\((?:"[^"]*"|[^()"]|\([^()]*\))*\)|none/g) || [];

test("비율: 너비와 높이가 16 대 9이다", async () => {
  await resize(800);
  near(box(".hero").height, box(".hero").width * 9 / 16, 1, "너비가 " + Math.round(box(".hero").width) + "px일 때의 높이입니다.");
});

test("배경의 순서: 반투명한 검은색이 사진보다 위에 있다", () => {
  const found = images().map((v) => v.startsWith("url") ? "사진" : v === "none" ? "없음" : "그러데이션").filter((v) => v !== "없음");
  equal(found, ["그러데이션", "사진"], "background에 작성한 이미지를 위에서부터 나열한 것입니다. 먼저 작성한 것이 위에 그려집니다.");
});

test("반투명한 검은색: 불투명도가 60%이다", () => {
  const colors = (images()[0] || "").match(/rgba?\([^()]*\)/g) || [];
  ok(colors.length >= 2, "linear-gradient()에는 색이 두 개 필요합니다. 같은 색을 두 번 작성합니다.");
  colors.forEach((c) => sameColor(c, [102, 102, 102], "반투명한 검은색을 흰색 위에 겹쳤을 때 보이는 색입니다. 빨강, 초록, 파랑의 값이 모두 0.4 × 255 = 102여야 합니다."));
});

test("사진: 빈 공간 없이 채우고 가운데 부분이 보인다", () => {
  const at = images().findIndex((v) => v.startsWith("url"));
  const pick = (name) => { const list = layers(css(".hero", name)); return list[at % list.length]; };
  equal([pick("background-size"), pick("background-position")], ["cover", "50% 50%"], "사진의 크기와 위치를 차례로 나열한 것입니다. center는 50% 50%로 표시됩니다.");
});

test("배경색: 사진이 없어도 흰 글자를 읽을 수 있다", () => {
  const color = css(".hero", "background-color");
  ok(contrast("white", color) >= 7, "흰 글자와 배경색의 명도 대비가 " + contrast("white", color) + "입니다. 7 이상이어야 합니다. 지금 배경색: " + color);
});
`,
    hints: [
      "먼저 `aspect-ratio`로 너비와 높이의 비율을 정합니다. 그다음 `background`에 반투명한 검은색, 사진, 배경색을 차례로 작성하고 쉼표로 구분합니다. 먼저 작성한 배경이 위에 그려집니다.",
      "배경색은 마지막에만 지정할 수 있습니다. 그래서 사진 위에 놓는 검은색은 `linear-gradient()`에 같은 색을 두 번 써서 이미지로 만듭니다. 사진의 크기는 `center / cover`처럼 위치 뒤에 `/`를 쓰고 지정합니다.",
      "비율은 `aspect-ratio: 16 / 9;`입니다. `background`의 첫째 배경은 `linear-gradient(rgb(0 0 0 / 60%), rgb(0 0 0 / 60%))`입니다. 둘째 배경은 `var(--photo) center / cover no-repeat`이고, 마지막은 배경색 `#1f2933`입니다. 세 배경은 쉼표로 구분하고 끝에 세미콜론을 붙입니다.",
    ],
    solution: css`
body { margin: 0; }

.hero {
  color: white;
  padding: 16px;
  box-sizing: border-box;
  aspect-ratio: 16 / 9;
  background:
    linear-gradient(rgb(0 0 0 / 60%), rgb(0 0 0 / 60%)),
    var(--photo) center / cover no-repeat,
    #1f2933;
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "선택해도 크기가 바뀌지 않는 카드",
    prompt: md`
작가를 선택하는 화면의 카드 세 장을 꾸밉니다. 가운데 카드에는 선택한 상태를 뜻하는 클래스 \`selected\`가 지정되어 있습니다.

**주어진 것**

- 카드 \`.card\`마다 작가의 사진 \`.avatar\`와 이름이 있습니다. HTML은 수정하지 않습니다.
- 사진의 원래 크기는 가로 1,200 px, 세로 800 px입니다.
- 시작 코드는 선택한 카드에 \`border\`를 지정했습니다. 그래서 카드의 너비가 6 px 커지고 오른쪽 카드의 위치가 바뀝니다.

**규칙**

1. \`.avatar\`는 너비와 높이가 \`64px\`인 원입니다. 사진이 찌그러지지 않아야 합니다.
2. \`.card\`는 모서리 반지름이 \`12px\`이고, 아래쪽으로 이동한 흐린 그림자가 있습니다.
3. \`.card.selected\`는 둘레에 \`3px\` 두께의 파란 선이 있습니다. 선은 흐리지 않아야 합니다.
4. 선택한 카드의 크기는 다른 카드와 같고, **옆 카드의 위치도 바뀌지 않아야 합니다.**
5. 선택한 카드에도 2번의 그림자가 남아 있어야 합니다.
`,
    starter: css`
.list { display: flex; gap: 16px; }
.card { width: 120px; padding: 12px; background: white; text-align: center; }

/* TODO: 사진을 찌그러지지 않는 원으로 만듭니다. */
.avatar { width: 64px; height: 64px; }

/* TODO: 카드의 모서리 반지름과 그림자를 정합니다. */

/* TODO: border를 요소의 크기에 포함되지 않는 선으로 바꿉니다. */
.card.selected { border: 3px solid royalblue; }
`,
    page: {
      html: html`
<div class="list">
  <div class="card" id="a"><img class="avatar" src="${photo}" alt="김하늘"><p>김하늘</p></div>
  <div class="card selected" id="b"><img class="avatar" src="${photo}" alt="이바다"><p>이바다</p></div>
  <div class="card" id="c"><img class="avatar" src="${photo}" alt="박구름"><p>박구름</p></div>
</div>
`,
    },
    tests: js`
${COLORS}
// 그림자마다 색과 길이를 나눈다. 길이는 차례로 가로 이동, 세로 이동, 흐림, 퍼짐이다.
const shadows = (target) => { const v = css(target, "box-shadow"); return v === "none" ? [] : v.split(/,(?![^(]*\))/).map((s) => ({ color: s.match(/^\s*([a-z-]+\([^)]*\))/)[1], size: s.replace(/^\s*[a-z-]+\([^)]*\)/, "").match(/-?[\d.]+(?=px)/g).map(Number) })); };

test("사진: 너비와 높이가 64px인 찌그러지지 않은 원이다", () => {
  equal([box("#a .avatar").width, box("#a .avatar").height], [64, 64], "사진의 너비와 높이입니다.");
  equal(css("#a .avatar", "object-fit"), "cover", "object-fit이 기본값인 fill이면 가로 1200px, 세로 800px인 사진이 찌그러집니다.");
  const radius = css("#a .avatar", "border-top-left-radius");
  ok(radius.endsWith("%") ? parseFloat(radius) >= 50 : parseFloat(radius) >= 32, "모서리 반지름이 사진 너비의 절반 이상이면 원이 됩니다. 지금 값: " + radius);
});

test("카드: 모서리가 둥글고 아래쪽에 흐린 그림자가 있다", () => {
  equal(css("#a", "border-top-left-radius"), "12px", "카드의 모서리 반지름입니다.");
  const [shadow] = shadows("#a");
  ok(shadow, "그림자가 없습니다.");
  ok(shadow.size[1] > 0 && shadow.size[2] > 0, "세로 이동과 흐림이 0보다 커야 합니다. 지금 값(가로 이동, 세로 이동, 흐림, 퍼짐): " + show(shadow.size));
});

test("선택한 카드: 크기가 다른 카드와 같다", () => {
  equal([box("#b").width, box("#b").height], [box("#a").width, box("#a").height], "선택한 카드의 너비와 높이입니다. 다른 카드와 같아야 합니다.");
});

test("선택한 카드: 옆 카드의 위치가 바뀌지 않는다", () => {
  const now = box("#c").left;
  $("#b").classList.remove("selected");
  equal(now, box("#c").left, "가운데 카드를 선택했을 때 오른쪽 카드의 왼쪽 끝 위치입니다. 선택하지 않았을 때와 같아야 합니다.");
});

test("선택한 카드: 둘레에 3px 두께의 파란 선이 있다", () => {
  const ring = shadows("#b").find((s) => s.size[3] === 3 && s.size[2] === 0);
  const outline = css("#b", "outline-style") !== "none" && css("#b", "outline-width") === "3px";
  ok(ring || outline, "두께가 3px인 outline이나, 흐림이 0이고 퍼짐이 3px인 box-shadow로 선을 만듭니다.");
  const h = hue(ring ? ring.color : css("#b", "outline-color"));
  ok(h !== null && h >= 195 && h <= 260, "선의 색은 파란색 계열이어야 합니다.");
});

test("선택한 카드: 카드의 그림자가 남아 있다", () => {
  ok(shadows("#b").some((s) => s.size[1] > 0 && s.size[2] > 0), "box-shadow를 다시 지정하면 앞에서 지정한 그림자는 적용되지 않습니다. 두 그림자를 쉼표로 구분해 함께 지정하거나 outline을 씁니다.");
});
`,
    hints: [
      "사진, 카드, 선택한 카드의 순서로 규칙을 하나씩 작성합니다. 사진에는 이미지를 요소에 맞추는 방식과 모서리 반지름을 정합니다. 선택한 카드의 선은 요소의 크기에 포함되지 않는 속성으로 만듭니다.",
      "시작 코드의 `border`는 지웁니다. `.card.selected`에 `box-shadow`를 다시 지정하면 `.card`에 지정한 그림자는 적용되지 않습니다. `outline`을 쓰거나, 두 그림자를 쉼표로 구분해 함께 지정합니다.",
      "`.avatar`에는 `object-fit: cover; border-radius: 50%;`를 추가합니다. `.card`에는 `border-radius: 12px; box-shadow: 0 2px 8px rgb(0 0 0 / 20%);`를 지정합니다. `.card.selected`에는 `border` 대신 `outline: 3px solid royalblue;`를 지정합니다.",
    ],
    solution: css`
.list { display: flex; gap: 16px; }
.card { width: 120px; padding: 12px; background: white; text-align: center; }

.avatar { width: 64px; height: 64px; object-fit: cover; border-radius: 50%; }

.card { border-radius: 12px; box-shadow: 0 2px 8px rgb(0 0 0 / 20%); }

.card.selected { outline: 3px solid royalblue; }
`,
  },
]);
