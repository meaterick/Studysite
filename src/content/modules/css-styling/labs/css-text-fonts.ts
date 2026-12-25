import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "기사 본문을 읽기 쉽게 만들기",
    prompt: md`
뉴스 기사의 본문을 읽기 쉽게 만듭니다. HTML은 그대로 두고 CSS만 수정합니다. 기사 전체를 감싼 요소는 \`.article\`입니다. 그 안에 제목 \`h2\`, 문단 \`p\`, 긴 주소가 있는 안내 문단 \`.note\`가 있습니다.

**규칙**

1. \`.article\`의 글자 크기는 \`17px\`이고 줄 높이는 글자 크기의 **1.7배**입니다. 그 안에 있는 글자 크기가 다른 요소도 줄 높이가 **자신의 글자 크기의 1.7배**여야 합니다.
2. 제목은 규칙 1과 다르게 줄 높이를 자신의 글자 크기의 1.3배로 합니다.
3. 넓은 화면에서는 한 줄에 한글이 36자쯤 들어갑니다. 글자를 키우면 본문의 너비도 함께 커져야 합니다.
4. 좁은 화면에서는 본문의 너비가 화면에 맞게 줄어듭니다.
5. 한글은 단어의 중간에서 줄을 바꾸지 않습니다. 다만 긴 주소가 화면 밖으로 넘치지 않아야 합니다.

**결과의 예**: 완성하면 줄 높이는 다음과 같습니다.

| 요소 | 글자 크기 | 줄 높이 |
| --- | --- | --- |
| 문단 \`p\` | 17 px | $17 \times 1.7 = 28.9$ px |
| 안내 문단 \`.note\` | 13 px | $13 \times 1.7 = 22.1$ px |
| 제목 \`h2\` | 26 px | $26 \times 1.3 = 33.8$ px |
`,
    starter: css`
body { margin: 0; }

/* TODO: 줄 높이를 고치고, 한 줄의 길이와 줄바꿈 규칙을 지정합니다. */
.article {
  font-size: 17px;
  line-height: 24px;
}

/* TODO: 제목의 줄 높이를 지정합니다. */
.article h2 { font-size: 26px; }
.article .note { font-size: 13px; }
`,
    page: {
      html: html`
<article class="article">
  <h2>시청 앞 광장, 토요일부터 걷기 좋은 거리로</h2>
  <p>시는 토요일 오전 열 시부터 오후 여섯 시까지 광장 앞 도로의 차량 통행을 막고 걷기 좋은 거리로 운영한다고 밝혔다.</p>
  <p class="note">자세한 안내: https://city.example/n/7f3a91c04be2d85f6a17c93e0b4d8f2a5c6e71d93ab04f8e2c5d7a16b9e3f0c4</p>
</article>
`,
    },
    tests: js`
const px = (target, name) => parseFloat(css(target, name));

test("줄 높이: 본문은 글자 크기의 1.7배다", () => {
  equal(css(".article", "font-size"), "17px");
  near(px(".article p", "line-height"), 28.9, 0.2, "17px × 1.7 = 28.9px이어야 합니다.");
});

test("줄 높이: 안내 문단도 자신의 글자 크기의 1.7배다", () => {
  near(px(".article .note", "line-height"), 22.1, 0.2, "13px × 1.7 = 22.1px이어야 합니다. 단위를 붙이면 부모에서 계산한 px 값을 그대로 상속받습니다.");
});

test("줄 높이: 제목은 자신의 글자 크기의 1.3배다", () => {
  near(px(".article h2", "line-height"), 33.8, 0.2, "26px × 1.3 = 33.8px이어야 합니다.");
});

test("한 줄의 길이: 넓은 화면에서 한글 36자쯤이다", async () => {
  await resize(1200);
  const letters = () => box(".article p").width / px(".article", "font-size");
  ok(letters() >= 34 && letters() <= 38, "한 줄의 길이가 글자 크기의 " + Math.round(letters() * 10) / 10 + "배입니다. 34~38배로 맞추십시오.");
  $(".article").style.fontSize = "24px";
  ok(letters() >= 34 && letters() <= 38, "글자를 24px로 키우면 한 줄의 길이가 글자 크기의 " + Math.round(letters() * 10) / 10 + "배가 됩니다. 본문의 너비도 함께 커져야 합니다.");
});

test("좁은 화면: 화면에 맞게 줄어들고 긴 주소도 넘치지 않는다", async () => {
  await resize(320);
  ok(document.documentElement.scrollWidth <= 320, "너비가 320px인 화면에서 내용의 너비가 " + document.documentElement.scrollWidth + "px입니다.");
});

test("줄바꿈: 한글 단어의 중간에서 줄을 바꾸지 않는다", () => {
  equal(css(".article p", "word-break"), "keep-all");
});
`,
    hints: [
      "먼저 `.article`의 `line-height: 24px`을 단위 없는 수로 바꿉니다. 단위가 없으면 안에 있는 요소가 비율을 상속받아 자신의 글자 크기로 계산합니다. 그다음 한 줄의 길이를 글자 크기에 따라 커지는 단위로 지정합니다.",
      "`width`로 너비를 고정하면 좁은 화면에서 본문이 넘칩니다. 너비의 최댓값만 정하는 속성을 씁니다. 줄바꿈에는 선언 두 개가 필요합니다. 하나는 한글을 공백에서만 나누고, 다른 하나는 긴 주소를 중간에서 나눕니다.",
      "`.article`에는 `line-height: 1.7`과 `max-width: 36em`을 지정합니다. 줄바꿈은 `word-break: keep-all`과 `overflow-wrap: anywhere`로 정합니다. `.article h2`에는 `line-height: 1.3`을 추가합니다.",
    ],
    solution: css`
body { margin: 0; }

.article {
  font-size: 17px;
  line-height: 1.7;
  max-width: 36em;
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.article h2 { font-size: 26px; line-height: 1.3; }
.article .note { font-size: 13px; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "상품 카드의 긴 문장 줄이기",
    prompt: md`
너비가 \`200px\`인 상품 카드 두 개가 있습니다. 이름과 설명의 길이가 달라도 카드의 모양이 일정하도록 CSS를 완성합니다. HTML은 그대로 둡니다.

**규칙**

1. \`.name\`(상품 이름): 한 줄만 표시하고, 넘치면 끝에 \`…\`를 표시합니다.
2. \`.summary\`(설명): 두 줄까지만 표시하고, 넘치면 끝에 \`…\`를 표시합니다. 짧은 설명은 한 줄만 차지해야 합니다.
3. \`.price\`(가격): 오른쪽 끝에 맞추고, 숫자를 모두 같은 너비로 표시합니다.
4. \`.notice\`(주의 사항): 빠지면 안 되는 내용이므로 줄이지 않고 모두 표시합니다. 이 요소에는 CSS를 추가하지 않아도 됩니다.

**결과의 예**: 카드 안에 있는 문단의 줄 높이는 \`20px\`입니다. 긴 설명은 두 줄만 표시되어 높이가 \`40px\`이고, 짧은 설명 "얇고 가볍다."는 높이가 \`20px\`입니다.
`,
    starter: css`
.card { width: 200px; border: 1px solid lightgray; margin-bottom: 12px; }
.card p { margin: 0; line-height: 20px; font-size: 14px; }

/* TODO: 한 줄만 표시하고, 넘치면 …를 표시합니다. */
.name { font-weight: 700; }

/* TODO: 두 줄까지만 표시하고, 넘치면 …를 표시합니다. */
.summary { color: dimgray; }

/* TODO: 오른쪽 끝에 맞추고, 숫자의 너비를 같게 합니다. */
.price { }
`,
    page: {
      html: html`
<div class="card" id="long">
  <p class="name">손잡이가 넓어 뜨거운 음료를 담아도 편한 도자기 머그컵</p>
  <p class="summary">두께 4 mm 도자기로 만들어 음료가 천천히 식는다. 전자레인지와 식기세척기에 넣을 수 있고, 색은 흰색과 파란색 두 가지다.</p>
  <p class="price">18,000원</p>
  <p class="notice">식초나 레몬처럼 신 음식을 오래 담아 두면 유약이 벗겨질 수 있으므로 바로 씻는다.</p>
</div>
<div class="card" id="short">
  <p class="name">유리컵</p>
  <p class="summary">얇고 가볍다.</p>
  <p class="price">7,100원</p>
</div>
`,
    },
    tests: js`
const lines = (target) => Math.round(box(target).height / 20);
const cut = (target) => { const el = $(target); return el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2; };

test("이름: 한 줄만 표시하고 넘친 부분은 줄임표로 바뀐다", () => {
  equal(lines("#long .name"), 1, "긴 이름이 차지하는 줄의 수");
  equal([css("#long .name", "text-overflow"), css("#long .name", "overflow-x"), css("#long .name", "white-space")], ["ellipsis", "hidden", "nowrap"], "차례로 text-overflow, overflow, white-space입니다.");
});

test("설명: 두 줄까지만 표시하고 나머지는 가린다", () => {
  equal(lines("#long .summary"), 2, "긴 설명이 차지하는 줄의 수");
  equal([cut("#long .summary"), ["hidden", "clip"].includes(css("#long .summary", "overflow-y"))], [true, true], "차례로 넘친 부분이 있는지, 넘친 부분을 가렸는지");
  equal(css("#long .summary", "-webkit-line-clamp"), "2", "줄임표를 붙이려면 높이를 고정하는 대신 줄의 수를 정합니다.");
});

test("설명: 짧으면 한 줄만 차지한다", () => {
  equal(lines("#short .summary"), 1, "짧은 설명이 차지하는 줄의 수");
});

test("가격: 오른쪽 끝에 맞추고 숫자의 너비가 같다", () => {
  ok(["right", "end"].includes(css("#long .price", "text-align")), "가격을 오른쪽 끝에 맞춥니다. 지금 text-align의 값: " + css("#long .price", "text-align"));
  ok(css("#long .price", "font-variant-numeric").includes("tabular-nums"), "숫자의 너비를 같게 하는 선언이 없습니다.");
});

test("주의 사항: 줄이지 않고 모두 보인다", () => {
  equal(cut("#long .notice"), false, "주의 사항이 잘렸는지");
  ok(lines("#long .notice") >= 3, "긴 주의 사항은 여러 줄로 보여야 합니다.");
});
`,
    hints: [
      "먼저 `.name`에 선언 세 개를 추가합니다. 줄을 바꾸지 않게 하고, 넘친 부분을 가리고, 가린 자리에 줄임표를 표시합니다. `.summary`는 방법이 다릅니다. 표시할 줄의 수를 지정하는 속성을 쓰며 선언 네 개가 필요합니다.",
      "`.summary`를 `height: 40px`로 자르면 줄임표가 나오지 않고, 짧은 설명도 두 줄만큼의 높이를 차지합니다. 선언을 `.card p`에 추가하면 주의 사항까지 줄어들므로 `.name`과 `.summary`에 각각 추가합니다.",
      "`.name`에는 `white-space: nowrap`, `overflow: hidden`, `text-overflow: ellipsis`를 추가합니다. `.summary`에는 `display: -webkit-box`와 `-webkit-box-orient: vertical`을 추가합니다. 이어서 `-webkit-line-clamp: 2`와 `overflow: hidden`을 추가합니다. `.price`에는 `text-align: right`와 `font-variant-numeric: tabular-nums`를 추가합니다.",
    ],
    solution: css`
.card { width: 200px; border: 1px solid lightgray; margin-bottom: 12px; }
.card p { margin: 0; line-height: 20px; font-size: 14px; }

.name {
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.summary {
  color: dimgray;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.price { text-align: right; font-variant-numeric: tabular-nums; }
`,
  },
]);
