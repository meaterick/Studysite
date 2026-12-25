import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

const photo = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Crect width='1200' height='800' fill='khaki'/%3E%3Ccircle cx='600' cy='400' r='260' fill='tomato'/%3E%3C/svg%3E";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "사진 위의 글",
    prompt: md`
축제 안내의 머리 그림을 만듭니다. 사진은 \`--photo\`에 들어 있으므로 \`url(...)\` 자리에 \`var(--photo)\`를 씁니다.

- \`.hero\`의 비율은 가로 \`16\`, 세로 \`9\`입니다.
- 사진은 빈 곳 없이 상자를 채우고 가운데를 보여 줍니다.
- 사진 위에 \`60%\` 불투명한 검은 막을 깔아 흰 글자가 잘 보이게 합니다.
- 사진을 받지 못해도 흰 글자가 읽히게 맨 아래에 어두운 색을 둡니다. 흰 글자와의 명도 대비가 7 이상이어야 합니다.
`,
    starter: css`
body { margin: 0; }

.hero {
  color: white;
  padding: 16px;
  box-sizing: border-box;
  /* TODO: 비율과 배경 세 겹(막, 사진, 색)을 정합니다. */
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
// 쉼표로 나뉜 겹을 괄호 안의 쉼표와 구분해 나눈다.
const layers = (value) => value.split(/,(?![^(]*\))/).map((v) => v.trim());
const images = () => css(".hero", "background-image").match(/(?:[a-z-]+-gradient|url)\((?:"[^"]*"|[^()"]|\([^()]*\))*\)|none/g) || [];

test("비율: 가로 16, 세로 9다", async () => {
  await resize(800);
  near(box(".hero").height, box(".hero").width * 9 / 16, 1, "너비가 " + Math.round(box(".hero").width) + "px일 때의 높이입니다.");
});

test("겹의 순서: 막이 사진보다 위에 있다", () => {
  const found = images().map((v) => v.startsWith("url") ? "사진" : v === "none" ? "없음" : "막").filter((v) => v !== "없음");
  equal(found, ["막", "사진"], "background에 적은 그림을 위에서부터 적은 것입니다. 먼저 적은 것이 위에 놓입니다.");
});

test("막: 60% 불투명한 검은색이다", () => {
  const colors = (images()[0] || "").match(/rgba?\([^()]*\)/g) || [];
  ok(colors.length >= 2, "linear-gradient에 색이 두 개 필요합니다. 같은 색을 두 번 적습니다.");
  colors.forEach((c) => sameColor(c, [102, 102, 102], "흰색 위에서 보이는 막의 색입니다. 0.4 × 255 = 102여야 합니다."));
});

test("사진: 빈 곳 없이 채우고 가운데를 보여 준다", () => {
  const at = images().findIndex((v) => v.startsWith("url"));
  const pick = (name) => { const list = layers(css(".hero", name)); return list[at % list.length]; };
  equal([pick("background-size"), pick("background-position")], ["cover", "50% 50%"], "차례로 사진의 크기와 위치입니다.");
});

test("맨 아래 색: 사진이 없어도 흰 글자가 읽힌다", () => {
  const color = css(".hero", "background-color");
  ok(contrast("white", color) >= 7, "흰 글자와 바탕색의 명도 대비가 " + contrast("white", color) + "입니다. 지금 바탕색: " + color);
});
`,
    hints: [
      "배경은 위에서 아래로 막, 사진, 색의 순서로 적고 쉼표로 나눕니다. 색은 마지막에만 적을 수 있습니다.",
      "막은 색이 아니라 그림이어야 사진 위에 놓을 수 있으므로 같은 색 두 개로 된 그러데이션을 씁니다. 사진의 크기는 위치 뒤에 `/`를 적고 씁니다.",
      "`aspect-ratio: 16 / 9; background: linear-gradient(rgb(0 0 0 / 60%), rgb(0 0 0 / 60%)), var(--photo) center / cover no-repeat, #1f2933;`입니다.",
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
    title: "고를 때 밀리지 않는 카드",
    prompt: md`
작가를 고르는 카드 세 장입니다. 가운데 카드가 골라진 상태(\`.selected\`)입니다.

- \`.avatar\`: 가로세로 \`64px\`인 원입니다. 사진의 가로와 세로 비율이 달라도 찌그러지지 않습니다.
- \`.card\`: 모서리의 반지름은 \`12px\`이고, 아래로 드리운 그림자가 있습니다.
- \`.card.selected\`: \`3px\` 두께의 파란 테로 표시합니다. **카드의 크기와 옆 카드의 자리는 그대로여야 합니다.**
- 카드의 그림자는 골라진 카드에도 남아 있어야 합니다.
`,
    starter: css`
.list { display: flex; gap: 16px; }
.card { width: 120px; padding: 12px; background: white; text-align: center; }

/* TODO: 찌그러지지 않는 원으로 만듭니다. */
.avatar { width: 64px; height: 64px; }

/* TODO: 모서리와 그림자를 더합니다. */

/* TODO: 자리를 차지하지 않는 테로 바꿉니다. */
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
// 그림자마다 색과 길이를 나눈다. 길이는 차례로 가로, 세로, 흐림, 퍼짐이다.
const shadows = (target) => { const v = css(target, "box-shadow"); return v === "none" ? [] : v.split(/,(?![^(]*\))/).map((s) => ({ color: s.match(/^\s*([a-z-]+\([^)]*\))/)[1], size: s.replace(/^\s*[a-z-]+\([^)]*\)/, "").match(/-?[\d.]+(?=px)/g).map(Number) })); };

test("사진: 찌그러지지 않는 64px 원이다", () => {
  equal([box("#a .avatar").width, box("#a .avatar").height], [64, 64], "사진의 가로와 세로");
  equal(css("#a .avatar", "object-fit"), "cover", "object-fit이 fill이면 가로 1200, 세로 800인 사진이 찌그러집니다.");
  const radius = css("#a .avatar", "border-top-left-radius");
  ok(radius.endsWith("%") ? parseFloat(radius) >= 50 : parseFloat(radius) >= 32, "반지름이 사진의 절반이면 원이 됩니다. 지금 값: " + radius);
});

test("카드: 둥근 모서리와 아래로 드리운 그림자", () => {
  equal(css("#a", "border-top-left-radius"), "12px");
  const [shadow] = shadows("#a");
  ok(shadow, "그림자가 없습니다.");
  ok(shadow.size[1] > 0 && shadow.size[2] > 0, "세로로 옮긴 거리와 흐림이 0보다 커야 합니다. 지금 값(가로, 세로, 흐림, 퍼짐): " + show(shadow.size));
});

test("고른 카드: 크기가 다른 카드와 같다", () => {
  equal([box("#b").width, box("#b").height], [box("#a").width, box("#a").height], "고른 카드의 가로와 세로입니다. 다른 카드와 같아야 합니다.");
});

test("고른 카드: 옆 카드가 밀리지 않는다", () => {
  const now = box("#c").left;
  $("#b").classList.remove("selected");
  equal(now, box("#c").left, "가운데 카드를 골랐을 때 오른쪽 카드의 왼쪽 위치입니다. 고르지 않았을 때와 같아야 합니다.");
});

test("고른 카드: 3px 두께의 파란 테가 보인다", () => {
  const ring = shadows("#b").find((s) => s.size[3] === 3 && s.size[2] === 0);
  const outline = css("#b", "outline-style") !== "none" && css("#b", "outline-width") === "3px";
  ok(ring || outline, "outline이나 퍼짐이 3px인 box-shadow로 테를 만듭니다.");
  const h = hue(ring ? ring.color : css("#b", "outline-color"));
  ok(h !== null && h >= 195 && h <= 260, "테의 색은 파란색 계열이어야 합니다.");
});

test("고른 카드: 카드의 그림자가 남아 있다", () => {
  ok(shadows("#b").some((s) => s.size[1] > 0 && s.size[2] > 0), "box-shadow를 다시 적으면 앞의 그림자가 사라집니다. 쉼표로 함께 적거나 outline을 씁니다.");
});
`,
    hints: [
      "테는 자리를 차지하지 않는 속성으로 만듭니다. 사진은 상자를 채우는 방식과 모서리, 두 가지를 정합니다.",
      "`.selected`에 `box-shadow`만 다시 적으면 카드의 그림자가 사라집니다. `outline`을 쓰거나 두 그림자를 쉼표로 함께 적습니다.",
      "`.avatar`는 `object-fit: cover; border-radius: 50%`, `.card`는 `border-radius: 12px; box-shadow: 0 2px 8px rgb(0 0 0 / 20%)`, `.selected`는 `outline: 3px solid royalblue`입니다.",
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
