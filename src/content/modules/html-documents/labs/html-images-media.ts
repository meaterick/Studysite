import { defineExercises, html, js, md } from "../../../kit";

const picture = (width: number, height: number, color: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'%3E%3Crect width='100%25' height='100%25' fill='${color}'/%3E%3C/svg%3E`;

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "본문이 밀리지 않는 이미지와 설명",
    prompt: md`
사진 두 장이 있는 여행기 페이지를 고칩니다. 지금은 사진의 크기를 지정하지 않아 파일이 도착할 때 아래의 본문이 밀립니다. 설명도 사진과 묶이지 않은 일반 텍스트입니다. 두 사진의 크기를 지정하고, 사진마다 설명과 함께 묶습니다.

**주어진 사진**

| 사진 | \`id\` | 파일의 가로 픽셀 수 | 파일의 세로 픽셀 수 | 설명 |
| --- | --- | --- | --- | --- |
| 산 | \`ridge\` | \`1200\` | \`800\` | \`첫째 날, 정상에서 본 능선\` |
| 시장 | \`market\` | \`900\` | \`1200\` | \`둘째 날 아침 시장\` |

**규칙**

1. 두 사진의 \`<img>\`에 파일의 가로와 세로 픽셀 수를 속성으로 지정합니다. 이미지를 화면 너비에 맞춰 줄이는 CSS는 이미 적용되어 있습니다.
2. 사진마다 \`<figure>\`로 감싸고, 사진 아래에 있는 설명을 같은 \`<figure>\` 안의 \`<figcaption>\`으로 옮깁니다.
3. 시장 사진은 스크롤해야 보입니다. 화면에 가까워졌을 때 내려받도록 지연 로딩을 지정합니다.
4. 산 사진은 첫 화면에 보이므로 지연 로딩을 지정하지 않습니다.
5. \`src\`와 \`alt\`는 이미 알맞게 작성되어 있으므로 바꾸지 않습니다.
`,
    starter: html`
<h1>이틀 동안의 산과 시장</h1>

<!-- TODO: 파일의 크기를 지정하고, 설명과 함께 figure로 묶습니다. -->
<img id="ridge" src="${picture(1200, 800, "slategray")}" alt="구름 위로 겹겹이 이어진 산등성이">
첫째 날, 정상에서 본 능선

<p>새벽 네 시에 출발해 일곱 시에 정상에 닿았다.</p>

<!-- TODO: 파일의 크기를 지정하고, 설명과 함께 figure로 묶은 뒤, 지연 로딩을 지정합니다. -->
<img id="market" src="${picture(900, 1200, "sandybrown")}" alt="채소 상자가 쌓인 좁은 골목">
둘째 날 아침 시장
`,
    page: { css: "body { margin: 0; } figure { margin: 0 0 16px; } img { max-width: 100%; height: auto; display: block; }" },
    tests: js`
const size = (id) => [$("#" + id).getAttribute("width"), $("#" + id).getAttribute("height")];

test("산 사진: 파일의 크기를 지정했다", () => {
  equal(size("ridge"), ["1200", "800"], "차례로 width와 height 속성의 값입니다. 단위 없이 수만 지정합니다.");
});

test("시장 사진: 파일의 크기를 지정했다", () => {
  equal(size("market"), ["900", "1200"], "차례로 width와 height 속성의 값입니다. 단위 없이 수만 지정합니다.");
});

test("파일이 도착하기 전에도 비율에 맞는 공간을 확보한다", async () => {
  await resize(600);
  for (const id of ["ridge", "market"]) { $("#" + id).removeAttribute("src"); $("#" + id).src = "late.jpg"; }
  await wait(30);
  // 세로 스크롤 막대의 너비가 기기마다 달라 그림의 너비에서 높이를 계산한다.
  for (const [id, w, h] of [["ridge", 1200, 800], ["market", 900, 1200]]) {
    const size = box("#" + id);
    near(size.height, size.width * h / w, 1, "#" + id + " 이미지가 확보한 높이입니다. 너비 " + Math.round(size.width) + "px × " + h + " / " + w + "을 계산한 값이어야 합니다.");
  }
});

test("설명: 사진마다 figure로 묶고 figcaption에 설명을 작성했다", () => {
  const captions = { ridge: "첫째 날, 정상에서 본 능선", market: "둘째 날 아침 시장" };
  for (const [id, caption] of Object.entries(captions)) {
    const figure = $("#" + id).closest("figure");
    ok(figure, "#" + id + " 이미지가 figure 안에 있어야 합니다.");
    equal(Array.from(figure.querySelectorAll("figcaption")).map(text), [caption], "#" + id + " 이미지와 함께 묶인 figcaption의 텍스트입니다.");
  }
});

test("지연 로딩: 시장 사진에만 지정했다", () => {
  equal($("#market").loading, "lazy", "시장 사진의 loading 속성입니다.");
  ok($("#ridge").loading !== "lazy", "산 사진은 첫 화면에 보이므로 지연 로딩을 지정하면 오히려 늦게 표시됩니다.");
});
`,
    hints: [
      "두 사진을 같은 순서로 고칩니다. 먼저 `<img>`에 크기를 나타내는 속성 두 개를 추가합니다. 그다음 `<img>`와 설명을 `<figure>`로 함께 감싸고, 설명은 `<figcaption>`으로 감쌉니다. 시장 사진에는 속성이 하나 더 필요합니다.",
      "`width`에는 화면에 보일 너비가 아니라 파일의 가로 픽셀 수를 지정합니다. `px` 같은 단위는 붙이지 않습니다. 화면에 맞춰 줄이는 일은 이미 적용된 CSS가 처리합니다. 설명을 `<figcaption>`으로 옮긴 뒤에는 원래 위치에 같은 텍스트가 남지 않게 합니다.",
      "산 사진의 `<img>`에는 `width=\"1200\" height=\"800\"`을 추가합니다. 그 아래에 `<figcaption>첫째 날, 정상에서 본 능선</figcaption>`을 두고, 둘을 `<figure>`와 `</figure>` 사이에 넣습니다. 시장 사진에는 `width=\"900\" height=\"1200\" loading=\"lazy\"`를 추가하고 같은 방법으로 묶습니다.",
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
    title: "너비와 배율에 맞는 이미지 파일 제공하기",
    prompt: md`
쇼핑몰 페이지에 상품 이미지(\`#cup\`)와 배너 이미지(\`#banner\`)가 있습니다. 지금은 파일이 하나씩만 지정되어 있어 휴대폰에서도 큰 파일을 내려받습니다. 브라우저가 화면에 맞는 파일을 선택하도록 후보를 지정합니다.

**상품 이미지(\`#cup\`)**: 같은 사진을 크기만 다르게 저장한 \`cup-320.jpg\`, \`cup-640.jpg\`, \`cup-1280.jpg\`가 있습니다. 파일 이름에 있는 수가 가로 픽셀 수입니다.

1. \`srcset\`에 세 파일과 가로 픽셀 수를 모두 지정합니다.
2. \`sizes\`에 이미지가 보일 너비를 지정합니다. 화면 너비가 \`800px\` 이상이면 \`280px\`이고, 그보다 좁으면 화면 너비의 절반인 \`50vw\`입니다.

**배너 이미지(\`#banner\`)**: 넓은 화면에 사용할 \`banner-wide.jpg\`와 세로로 자른 \`banner-tall.jpg\`가 있습니다.

3. 화면 너비가 \`600px\` 이하이면 \`banner-tall.jpg\`를, 그보다 넓으면 \`banner-wide.jpg\`를 사용하게 합니다.
4. 두 이미지의 \`src\`와 \`alt\`는 바꾸지 않습니다.

**결과의 예**

| 화면 너비 | 상품 이미지가 보일 너비 | 배너에 사용되는 파일 |
| --- | --- | --- |
| 600 px | \`50vw\` | \`banner-tall.jpg\` |
| 601 px | \`50vw\` | \`banner-wide.jpg\` |
| 800 px | \`280px\` | \`banner-wide.jpg\` |

연습 화면은 외부 파일을 읽지 않으므로 이미지 대신 대체 텍스트만 보입니다. 결과는 채점으로 확인합니다.
`,
    starter: html`
<!-- TODO: srcset에 후보 파일을, sizes에 보일 너비를 지정합니다. -->
<img id="cup" src="cup-1280.jpg" alt="손잡이가 파란 머그컵" width="1280" height="960">

<!-- TODO: picture로 감싸고, 좁은 화면에서 사용할 파일을 추가합니다. -->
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

test("상품 이미지: 세 파일과 가로 픽셀 수를 지정했다", () => {
  const sorted = candidates().sort((a, b) => parseInt(a[1]) - parseInt(b[1]));
  equal(sorted, [["cup-320.jpg", "320w"], ["cup-640.jpg", "640w"], ["cup-1280.jpg", "1280w"]], "srcset에 지정한 파일과 가로 픽셀 수입니다.");
});

test("상품 이미지: 화면 너비가 800px 이상이면 280px 너비로 보인다", async () => {
  await resize(800);
  equal(sizeNow(), "280px", "화면 너비가 800px일 때 sizes에서 사용되는 값입니다.");
  await resize(1200);
  equal(sizeNow(), "280px", "화면 너비가 1200px일 때 sizes에서 사용되는 값입니다.");
});

test("상품 이미지: 화면 너비가 800px보다 좁으면 화면의 절반으로 보인다", async () => {
  for (const width of [799, 390]) {
    await resize(width);
    equal(sizeNow(), "50vw", "화면 너비가 " + width + "px일 때 sizes에서 사용되는 값입니다.");
  }
});

test("배너: 화면 너비에 따라 다른 파일을 사용한다", async () => {
  const files = { 390: "banner-tall.jpg", 600: "banner-tall.jpg", 601: "banner-wide.jpg", 1000: "banner-wide.jpg" };
  const now = () => ($("#banner").currentSrc || "").split("/").pop();
  const chosen = {};
  for (const width of [390, 600, 601, 1000]) {
    await resize(width);
    await until(() => now() === files[width]);
    chosen[width] = now();
  }
  equal(chosen, files, "화면 너비마다 브라우저가 선택한 파일입니다.");
});

test("배너: 대체 텍스트가 있는 img가 picture 안에 하나 있다", () => {
  equal($$("picture img").map((img) => img.alt), ["봄 세일, 모든 컵 20% 할인"]);
  equal($("#banner").getAttribute("src"), "banner-wide.jpg", "picture를 지원하지 않는 오래된 브라우저가 사용할 파일입니다.");
});
`,
    hints: [
      "두 이미지에 필요한 방법이 다릅니다. 상품은 같은 사진의 크기만 다르므로 `<img>`에 `srcset`과 `sizes`를 추가합니다. 배너는 화면 너비에 따라 다른 이미지를 표시해야 하므로 `<picture>`로 감싸고 `<source>`를 추가합니다.",
      "`sizes`는 앞에서부터 확인해 처음 맞는 조건의 값을 사용합니다. 조건이 없는 `50vw`를 앞에 두면 넓은 화면에서도 `50vw`가 사용되므로 마지막에 둡니다. `<picture>` 안의 `<source>`에는 파일을 `src`가 아니라 `srcset`으로 지정합니다.",
      "상품 이미지의 `srcset`은 `cup-320.jpg 320w, cup-640.jpg 640w, cup-1280.jpg 1280w`입니다. `sizes`는 `(min-width: 800px) 280px, 50vw`입니다. 배너는 `<picture>` 안에 `<source media=\"(max-width: 600px)\" srcset=\"banner-tall.jpg\">`를 두고, 그 아래에 원래의 `<img>`를 둡니다.",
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
