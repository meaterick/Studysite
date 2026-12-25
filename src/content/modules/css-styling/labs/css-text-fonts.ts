import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "기사 본문을 읽기 좋게",
    prompt: md`
뉴스 기사의 본문을 읽기 좋게 고칩니다.

- \`.article\`: 글자 크기 \`17px\`, 줄 높이는 글자의 **1.7배**입니다. 안에 있는 다른 크기의 글도 **제 크기의 1.7배**가 되어야 합니다.
- \`.article h2\`: 줄 높이는 제 크기의 1.3배입니다.
- 한 줄은 한글 36자쯤입니다. 글자를 키우면 폭도 함께 커집니다. 좁은 화면에서는 화면에 맞게 줄어듭니다.
- 한글은 낱말 가운데에서 끊지 않습니다. 다만 긴 주소는 화면 밖으로 넘치지 않습니다.
`,
    starter: css`
body { margin: 0; }

/* TODO: 줄 높이, 줄 길이, 줄바꿈을 정합니다. */
.article {
  font-size: 17px;
  line-height: 24px;
}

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

test("줄 높이: 본문은 글자의 1.7배다", () => {
  equal(css(".article", "font-size"), "17px");
  near(px(".article p", "line-height"), 28.9, 0.2, "17px × 1.7 = 28.9px이어야 합니다.");
});

test("줄 높이: 크기가 다른 글도 제 크기의 1.7배다", () => {
  near(px(".article .note", "line-height"), 22.1, 0.2, "13px × 1.7 = 22.1px이어야 합니다. 단위를 붙이면 부모에서 계산한 px 값이 그대로 전해집니다.");
});

test("줄 높이: 제목은 제 크기의 1.3배다", () => {
  near(px(".article h2", "line-height"), 33.8, 0.2, "26px × 1.3 = 33.8px이어야 합니다.");
});

test("줄 길이: 넓은 화면에서 한글 36자쯤이다", async () => {
  await resize(1200);
  const letters = () => box(".article p").width / px(".article", "font-size");
  ok(letters() >= 34 && letters() <= 38, "한 줄의 길이가 글자 크기의 " + Math.round(letters() * 10) / 10 + "배입니다. 34~38배로 맞추십시오.");
  $(".article").style.fontSize = "24px";
  ok(letters() >= 34 && letters() <= 38, "글자를 24px로 키우면 한 줄의 길이가 글자 크기의 " + Math.round(letters() * 10) / 10 + "배가 됩니다. 폭도 함께 커져야 합니다.");
});

test("좁은 화면: 폭에 맞게 줄어들고 긴 주소도 넘치지 않는다", async () => {
  await resize(320);
  ok(document.documentElement.scrollWidth <= 320, "폭 320px 화면에서 내용의 너비가 " + document.documentElement.scrollWidth + "px입니다.");
});

test("줄바꿈: 한글을 낱말 가운데에서 끊지 않는다", () => {
  equal(css(".article p", "word-break"), "keep-all");
});
`,
    hints: [
      "줄 높이와 줄 길이는 모두 '글자 크기의 몇 배'로 정합니다. 어떤 단위를 쓰면 글자 크기를 따라가는지 고릅니다.",
      "`width`로 폭을 고정하면 좁은 화면에서 넘칩니다. 넓을 때만 막는 속성을 씁니다. 줄바꿈 규칙은 두 개가 함께 필요합니다.",
      "`.article`에 `line-height: 1.7; max-width: 36em; word-break: keep-all; overflow-wrap: anywhere;`, 제목에 `line-height: 1.3`을 적습니다.",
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
    title: "상품 목록의 긴 글 줄이기",
    prompt: md`
상품 카드의 너비는 모두 \`200px\`입니다. 이름과 설명의 길이가 달라도 카드가 가지런하게 보이게 합니다.

- \`.name\`: 한 줄만 보이고, 넘치면 끝에 \`…\`이 붙습니다.
- \`.summary\`: 두 줄까지만 보이고, 넘치면 끝에 \`…\`이 붙습니다. 짧은 설명은 제 길이만큼만 차지합니다.
- \`.price\`: 오른쪽으로 맞추고, 숫자의 너비를 모두 같게 합니다.
- \`.notice\`: 빠지면 안 되는 주의 사항입니다. 줄이지 않고 모두 보입니다.
`,
    starter: css`
.card { width: 200px; border: 1px solid lightgray; margin-bottom: 12px; }
.card p { margin: 0; line-height: 20px; font-size: 14px; }

/* TODO: 한 줄로 줄입니다. */
.name { font-weight: 700; }

/* TODO: 두 줄까지만 보입니다. */
.summary { color: dimgray; }

/* TODO: 숫자를 가지런히 맞춥니다. */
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

test("이름: 한 줄만 보이고 넘친 글은 줄임표로 바뀐다", () => {
  equal(lines("#long .name"), 1, "긴 이름이 차지하는 줄의 수");
  equal([css("#long .name", "text-overflow"), css("#long .name", "overflow-x"), css("#long .name", "white-space")], ["ellipsis", "hidden", "nowrap"], "차례로 text-overflow, overflow, white-space입니다.");
});

test("설명: 두 줄까지만 보이고 나머지는 줄인다", () => {
  equal(lines("#long .summary"), 2, "긴 설명이 차지하는 줄의 수");
  equal([cut("#long .summary"), ["hidden", "clip"].includes(css("#long .summary", "overflow-y"))], [true, true], "차례로 넘친 글이 있는지, 넘친 글을 가렸는지");
  equal(css("#long .summary", "-webkit-line-clamp"), "2", "줄임표를 붙이려면 높이를 고정하는 대신 줄의 수를 정합니다.");
});

test("설명: 짧으면 한 줄만 차지한다", () => {
  equal(lines("#short .summary"), 1, "짧은 설명이 차지하는 줄의 수");
});

test("가격: 오른쪽으로 맞추고 숫자의 너비가 같다", () => {
  ok(["right", "end"].includes(css("#long .price", "text-align")), "가격을 오른쪽으로 맞춥니다. 지금 값: " + css("#long .price", "text-align"));
  ok(css("#long .price", "font-variant-numeric").includes("tabular-nums"), "숫자의 너비를 같게 하는 선언이 없습니다.");
});

test("주의 사항: 줄이지 않고 모두 보인다", () => {
  equal(cut("#long .notice"), false, "주의 사항이 잘렸는지");
  ok(lines("#long .notice") >= 3, "긴 주의 사항은 여러 줄로 보여야 합니다.");
});
`,
    hints: [
      "한 줄과 두 줄은 방법이 다릅니다. 한 줄은 선언 세 개, 두 줄은 네 개가 필요합니다.",
      "`height: 40px`으로 자르면 줄임표가 나오지 않고 짧은 설명도 두 줄만큼 차지합니다. `.card p`에 규칙을 적으면 주의 사항까지 줄어듭니다.",
      "`.name`은 `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`, `.summary`는 `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden`, `.price`는 `text-align: right; font-variant-numeric: tabular-nums`입니다.",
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
