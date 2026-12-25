import { defineExercises, html, js, md } from "../../../kit";

const picture = (width: number, height: number, color: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'%3E%3Crect width='100%25' height='100%25' fill='${color}'/%3E%3C/svg%3E`;

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "글이 밀리지 않는 그림과 설명",
    prompt: md`
사진 두 장이 든 여행기입니다. 파일의 크기는 산 사진이 가로 \`1200\`, 세로 \`800\` 픽셀이고 시장 사진이 가로 \`900\`, 세로 \`1200\` 픽셀입니다.

- 두 그림에 파일의 크기를 적어 자리를 미리 비우게 합니다. CSS는 이미 있습니다.
- 두 그림을 각각 설명과 함께 묶습니다. 산 사진의 설명은 \`첫째 날, 정상에서 본 능선\`, 시장 사진의 설명은 \`둘째 날 아침 시장\`입니다.
- 시장 사진은 스크롤해야 보입니다. 가까이 왔을 때 받게 합니다. 산 사진은 첫 화면에 보이므로 그대로 둡니다.
- \`alt\`는 이미 알맞게 적었습니다. 바꾸지 않습니다.
`,
    starter: html`
<h1>이틀 동안의 산과 시장</h1>

<!-- TODO: 크기를 적고 설명과 묶습니다. -->
<img id="ridge" src="${picture(1200, 800, "slategray")}" alt="구름 위로 겹겹이 이어진 산등성이">
첫째 날, 정상에서 본 능선

<p>새벽 네 시에 출발해 일곱 시에 정상에 닿았다.</p>

<!-- TODO: 크기를 적고 설명과 묶고, 나중에 받게 합니다. -->
<img id="market" src="${picture(900, 1200, "sandybrown")}" alt="채소 상자가 쌓인 좁은 골목">
둘째 날 아침 시장
`,
    page: { css: "body { margin: 0; } figure { margin: 0 0 16px; } img { max-width: 100%; height: auto; display: block; }" },
    tests: js`
const size = (id) => [$("#" + id).getAttribute("width"), $("#" + id).getAttribute("height")];

test("산 사진: 파일의 크기를 적었다", () => {
  equal(size("ridge"), ["1200", "800"], "차례로 width와 height 속성입니다. 단위 없이 수만 적습니다.");
});

test("시장 사진: 파일의 크기를 적었다", () => {
  equal(size("market"), ["900", "1200"], "차례로 width와 height 속성입니다. 단위 없이 수만 적습니다.");
});

test("파일이 오기 전에도 비율에 맞는 자리를 비운다", async () => {
  await resize(600);
  for (const id of ["ridge", "market"]) { $("#" + id).removeAttribute("src"); $("#" + id).src = "late.jpg"; }
  await wait(30);
  // 세로 스크롤 막대의 너비가 기기마다 달라 그림의 너비에서 높이를 계산한다.
  for (const [id, w, h] of [["ridge", 1200, 800], ["market", 900, 1200]]) {
    const size = box("#" + id);
    near(size.height, size.width * h / w, 1, "#" + id + "가 비워 두는 높이입니다. 너비 " + Math.round(size.width) + "px × " + h + " / " + w + "이어야 합니다.");
  }
});

test("설명: 그림마다 figure로 묶고 figcaption으로 적었다", () => {
  const captions = { ridge: "첫째 날, 정상에서 본 능선", market: "둘째 날 아침 시장" };
  for (const [id, caption] of Object.entries(captions)) {
    const figure = $("#" + id).closest("figure");
    ok(figure, "#" + id + " 그림이 figure 안에 있어야 합니다.");
    equal(Array.from(figure.querySelectorAll("figcaption")).map(text), [caption], "#" + id + "와(과) 함께 묶인 설명입니다.");
  }
});

test("받는 때: 시장 사진만 나중에 받는다", () => {
  equal($("#market").loading, "lazy", "시장 사진의 loading");
  ok($("#ridge").loading !== "lazy", "첫 화면에 보이는 산 사진은 나중에 받으면 오히려 늦게 나옵니다.");
});
`,
    hints: [
      "그림마다 할 일이 같습니다. 크기 두 개를 적고, 그림과 설명을 `figure`로 감쌉니다. 시장 사진만 속성이 하나 더 있습니다.",
      "`width`에는 보일 너비가 아니라 파일의 가로 픽셀 수를 적습니다. 너비는 CSS가 화면에 맞춰 줄입니다.",
      "산 사진은 `<figure><img … width=\"1200\" height=\"800\"><figcaption>첫째 날, 정상에서 본 능선</figcaption></figure>`입니다. 시장 사진에는 `loading=\"lazy\"`를 더합니다.",
    ],
    solution: html`
<h1>이틀 동안의 산과 시장</h1>

<figure>
  <img id="ridge" src="${picture(1200, 800, "slategray")}" alt="구름 위로 겹겹이 이어진 산등성이" width="1200" height="800">
  <figcaption>첫째 날, 정상에서 본 능선</figcaption>
</figure>

<p>새벽 네 시에 출발해 일곱 시에 정상에 닿았다.</p>

<figure>
  <img id="market" src="${picture(900, 1200, "sandybrown")}" alt="채소 상자가 쌓인 좁은 골목" width="900" height="1200" loading="lazy">
  <figcaption>둘째 날 아침 시장</figcaption>
</figure>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "폭과 배율에 맞는 파일 내놓기",
    prompt: md`
상품 목록과 배너의 그림이 휴대폰에서도 가장 큰 파일을 받습니다. 후보를 알려 줍니다. 연습 화면은 바깥 파일을 읽지 않으므로 대체 글만 보입니다.

**상품 그림(\`#cup\`)**: 파일은 \`cup-320.jpg\`, \`cup-640.jpg\`, \`cup-1280.jpg\`이고 이름의 수가 가로 픽셀 수입니다.

- 화면 폭이 \`800px\` 이상이면 \`280px\` 너비로, 그보다 좁으면 화면 폭의 절반(\`50vw\`)으로 보입니다.

**배너(\`#banner\`)**: 화면 폭이 \`600px\` 이하이면 세로로 자른 \`banner-tall.jpg\`, 그 밖에는 \`banner-wide.jpg\`를 씁니다.

- 두 그림의 \`src\`와 \`alt\`는 그대로 둡니다.
`,
    starter: html`
<!-- TODO: 후보 파일과 보일 너비를 적습니다. -->
<img id="cup" src="cup-1280.jpg" alt="손잡이가 파란 머그컵" width="1280" height="960">

<!-- TODO: 좁은 화면에서 쓸 그림을 더합니다. -->
<img id="banner" src="banner-wide.jpg" alt="봄 세일, 모든 컵 20% 할인">
`,
    tests: js`
const candidates = () => ($("#cup").getAttribute("srcset") || "").split(",").map((part) => part.trim().split(/\s+/)).filter((part) => part[0]);
// 조건을 앞에서부터 읽어 이 화면에서 쓰는 값을 찾는다.
const sizeNow = () => {
  for (const part of ($("#cup").getAttribute("sizes") || "").split(",").map((p) => p.trim())) {
    const found = part.match(/^(\(.*\))\s+(\S+)$/);
    if (!found) return part;
    if (matchMedia(found[1]).matches) return found[2];
  }
  return "";
};

test("상품 그림: 세 파일의 가로 픽셀 수를 알려 준다", () => {
  const sorted = candidates().sort((a, b) => parseInt(a[1]) - parseInt(b[1]));
  equal(sorted, [["cup-320.jpg", "320w"], ["cup-640.jpg", "640w"], ["cup-1280.jpg", "1280w"]], "srcset에 적은 파일과 폭입니다.");
});

test("상품 그림: 폭 800px부터 280px 너비로 보인다", async () => {
  await resize(800);
  equal(sizeNow(), "280px", "화면 폭이 800px일 때 sizes에서 쓰이는 값입니다.");
  await resize(1200);
  equal(sizeNow(), "280px", "화면 폭이 1200px일 때 sizes에서 쓰이는 값입니다.");
});

test("상품 그림: 폭 800px보다 좁으면 화면의 절반이다", async () => {
  for (const width of [799, 390]) {
    await resize(width);
    equal(sizeNow(), "50vw", "화면 폭이 " + width + "px일 때 sizes에서 쓰이는 값입니다.");
  }
});

test("배너: 폭에 따라 다른 파일을 고른다", async () => {
  const files = { 390: "banner-tall.jpg", 600: "banner-tall.jpg", 601: "banner-wide.jpg", 1000: "banner-wide.jpg" };
  const now = () => ($("#banner").currentSrc || "").split("/").pop();
  const chosen = {};
  for (const width of [390, 600, 601, 1000]) {
    await resize(width);
    await until(() => now() === files[width]);
    chosen[width] = now();
  }
  equal(chosen, files, "화면 폭마다 브라우저가 고른 파일입니다.");
});

test("배너: 대체 글을 가진 img가 picture 안에 하나 있다", () => {
  equal($$("picture img").map((img) => img.alt), ["봄 세일, 모든 컵 20% 할인"]);
  equal($("#banner").getAttribute("src"), "banner-wide.jpg", "옛 브라우저가 쓸 파일입니다.");
});
`,
    hints: [
      "두 그림은 문제가 다릅니다. 상품은 같은 그림의 크기만 다르므로 `srcset`과 `sizes`, 배너는 그림이 다르므로 `picture`를 씁니다.",
      "`sizes`는 앞에서부터 처음 맞는 조건의 값을 씁니다. 조건 없는 `50vw`를 앞에 적으면 넓은 화면에서도 그 값이 쓰입니다.",
      "상품은 `srcset=\"cup-320.jpg 320w, cup-640.jpg 640w, cup-1280.jpg 1280w\" sizes=\"(min-width: 800px) 280px, 50vw\"`, 배너는 `<picture><source media=\"(max-width: 600px)\" srcset=\"banner-tall.jpg\"><img …></picture>`입니다.",
    ],
    solution: html`
<img
  id="cup"
  src="cup-1280.jpg"
  srcset="cup-320.jpg 320w, cup-640.jpg 640w, cup-1280.jpg 1280w"
  sizes="(min-width: 800px) 280px, 50vw"
  alt="손잡이가 파란 머그컵" width="1280" height="960">

<picture>
  <source media="(max-width: 600px)" srcset="banner-tall.jpg">
  <img id="banner" src="banner-wide.jpg" alt="봄 세일, 모든 컵 20% 할인">
</picture>
`,
  },
]);
