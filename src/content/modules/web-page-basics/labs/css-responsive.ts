import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "화면 너비에 따라 바뀌는 배치",
    prompt: md`
강좌 목록 페이지가 화면 너비에 따라 배치를 바꾸도록 CSS를 완성합니다. HTML은 이미 작성되어 있으므로 CSS만 고칩니다.

**고칠 대상**

- \`h1\`: 페이지의 제목입니다.
- \`.top\`: 제목과 '수강 신청' 버튼이 들어 있는 요소입니다. Flexbox로 배치합니다.
- \`.courses\`: 강좌 여섯 개가 들어 있는 요소입니다. Grid로 배치합니다.

**규칙**

1. \`h1\`의 글자 크기는 \`clamp()\`로 지정합니다. 최솟값은 \`24px\`, 기준값은 \`16px + 2vw\`, 최댓값은 \`40px\`입니다.
2. \`.courses\`의 열 수와 \`.top\`의 방향은 아래 표와 같이 바꿉니다. 간격과 배경색은 이미 지정되어 있습니다.

| 화면 너비 | 강좌(\`.courses\`) | 제목과 버튼(\`.top\`) |
| --- | --- | --- |
| 600px 미만 | 한 열 | 제목 아래에 버튼이 놓인다 |
| 600px 이상 | 두 열 | 제목과 버튼이 한 줄에 놓인다 |
| 900px 이상 | 세 열 | 600px 이상일 때와 같다 |

**결과의 예**: 화면 너비가 800px이면 강좌는 두 열이고, 제목과 버튼은 한 줄에 놓입니다. 이때 \`h1\`의 글자 크기는 16 + 16 = 32px입니다.
`,
    starter: css`
h1 {
  /* TODO: 화면 너비에 따라 커지는 글자 크기를 지정합니다. */
}

.top {
  display: flex;
  gap: 12px;
  /* TODO: 좁은 화면에서는 제목과 버튼을 위아래로 놓습니다. */
}

.courses {
  display: grid;
  gap: 16px;
}

/* TODO: 화면 너비가 600px 이상일 때의 배치를 작성합니다. */


/* TODO: 화면 너비가 900px 이상일 때의 배치를 작성합니다. */


.courses div {
  background: lavender;
  padding: 16px;
}
`,
    page: {
      html: `<style>
  body, h1 { margin: 0; }
  .top { align-items: flex-start; padding: 12px 0; }
</style>
<div class="top">
  <h1>웹 개발 강좌</h1>
  <button type="button">수강 신청</button>
</div>
<main class="courses">
  <div>HTML</div><div>CSS</div><div>JavaScript</div><div>통신</div><div>보안</div><div>프로젝트</div>
</main>`,
    },
    tests: js`
const perRow = () => {
  const cells = $$(".courses div").map((el) => box(el));
  return cells.filter((b) => Math.abs(b.top - cells[0].top) < 2).length;
};
const stacked = () => box("button").top >= box("h1").bottom - 1;

test("400px: 한 열이고 제목과 버튼이 위아래로 놓인다", async () => {
  await resize(400);
  equal(perRow(), 1, "화면 너비가 400px일 때 첫 행에 놓인 강좌의 수입니다. 한 열이어야 합니다.");
  ok(stacked(), "좁은 화면에서는 버튼이 제목의 아래에 놓여야 합니다.");
});

test("600px 이상: 두 열이고 제목과 버튼이 한 줄에 놓인다", async () => {
  await resize(599);
  equal(perRow(), 1, "화면 너비가 599px이면 아직 한 열이어야 합니다.");
  await resize(600);
  equal(perRow(), 2, "화면 너비가 600px이면 두 열이어야 합니다.");
  ok(!stacked(), "화면 너비가 600px 이상이면 제목과 버튼이 한 줄에 놓여야 합니다.");
});

test("900px 이상: 세 열이고 제목과 버튼이 한 줄에 놓인다", async () => {
  await resize(899);
  equal(perRow(), 2, "화면 너비가 899px이면 아직 두 열이어야 합니다.");
  await resize(900);
  equal(perRow(), 3, "화면 너비가 900px이면 세 열이어야 합니다.");
  ok(!stacked(), "화면 너비가 900px 이상일 때도 제목과 버튼이 한 줄에 놓여야 합니다.");
});

test("열의 너비가 모두 같다", async () => {
  await resize(932);
  for (const n of [1, 2, 3]) near(box(".courses div:nth-child(" + n + ")").width, 300, 0.6, "화면 너비가 932px이면 한 열의 너비는 (932 - 2 × 16) / 3 = 300px이어야 합니다.");
});

test("h1: 화면 너비에 따라 24px에서 40px까지 커진다", async () => {
  const sizes = [];
  for (const width of [320, 800, 1600]) { await resize(width); sizes.push(parseFloat(css("h1", "font-size"))); }
  equal(sizes, [24, 32, 40], "화면 너비가 320px, 800px, 1600px일 때 h1의 글자 크기를 차례로 나타낸 값입니다.");
});
`,
    hints: [
      "먼저 미디어 쿼리 밖의 규칙에 600px 미만일 때의 배치를 작성합니다. `.courses`는 열을 지정하지 않으면 한 열이므로 그대로 둡니다. `.top`은 제목과 버튼이 위아래로 놓이게 방향을 바꿉니다. 그다음 600px 이상과 900px 이상에서 달라지는 선언만 미디어 쿼리에 넣습니다.",
      "600px 규칙을 먼저, 900px 규칙을 나중에 작성합니다. 순서를 바꾸면 900px 이상에서도 두 열이 됩니다. `min-width: 600px`은 너비가 정확히 600px일 때도 적용됩니다.",
      "글자 크기는 `clamp(24px, 16px + 2vw, 40px)`입니다. `.top`의 기본 방향은 `flex-direction: column`이고, 600px 이상에서 `row`로 바꿉니다. `.courses`의 `grid-template-columns`는 600px 이상에서 `1fr 1fr`, 900px 이상에서 `repeat(3, 1fr)`입니다.",
    ],
    solution: css`
h1 {
  font-size: clamp(24px, 16px + 2vw, 40px);
}

.top {
  display: flex;
  gap: 12px;
  flex-direction: column;
}

.courses {
  display: grid;
  gap: 16px;
}

@media (min-width: 600px) {
  .top {
    flex-direction: row;
  }

  .courses {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 900px) {
  .courses {
    grid-template-columns: repeat(3, 1fr);
  }
}

.courses div {
  background: lavender;
  padding: 16px;
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "CSS 변수로 두 테마 만들기",
    prompt: md`
색을 직접 지정한 CSS를 변수로 바꾸고 어두운 테마를 추가합니다. 화면의 '테마 바꾸기' 버튼을 누르면 \`<html>\` 요소의 \`data-theme\` 속성이 \`dark\`와 \`light\` 사이에서 바뀝니다. 버튼의 동작은 이미 작성되어 있으므로 CSS만 고칩니다.

사용할 변수와 테마별 색은 다음과 같습니다.

| 변수 | 사용하는 곳 | 밝은 테마 | 어두운 테마 |
| --- | --- | --- | --- |
| \`--paper\` | \`body\`의 배경색 | \`#ffffff\` | \`#14181d\` |
| \`--ink\` | \`body\`의 글자색 | \`#1f2933\` | \`#e6e8eb\` |
| \`--accent\` | 링크(\`a\`)의 글자색 | \`#1d4ed8\` | \`#93b4ff\` |

**규칙**

1. 밝은 테마의 색은 \`:root\` 규칙에서 세 변수에 저장합니다.
2. 어두운 테마의 색은 \`[data-theme="dark"]\` 규칙에서 같은 세 변수에 저장합니다.
3. \`body\`와 \`a\` 규칙에는 색을 직접 지정하지 않고 \`var()\`로 변수의 값을 사용합니다.

**결과의 예**: 버튼을 한 번 누르면 배경은 \`#14181d\`, 링크는 \`#93b4ff\`가 됩니다. 한 번 더 누르면 밝은 테마로 돌아갑니다.
`,
    starter: css`
/* TODO: 밝은 테마의 색을 변수 세 개에 저장합니다. */


/* TODO: 어두운 테마의 색을 같은 변수에 저장합니다. */


/* TODO: 아래의 색 세 개를 변수로 바꿉니다. */
body {
  background: #ffffff;
  color: #1f2933;
}

a {
  color: #1d4ed8;
}
`,
    page: {
      html: `<button type="button" id="toggle">테마 바꾸기</button>
<h1>읽기 화면</h1>
<p>어두운 방에서는 <a href="#dark">어두운 테마</a>가 편할 수 있다.</p>`,
      js: `document.querySelector("#toggle").addEventListener("click", () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
});`,
    },
    tests: js`
const colors = () => [css("body", "background-color"), css("body", "color"), css("a", "color")];
const LIGHT = ["rgb(255, 255, 255)", "rgb(31, 41, 51)", "rgb(29, 78, 216)"];
const DARK = ["rgb(20, 24, 29)", "rgb(230, 232, 235)", "rgb(147, 180, 255)"];

test("밝은 테마: 배경, 글자, 링크", () => {
  equal(colors(), LIGHT, "차례로 배경, 글자, 링크의 색입니다.");
});

test("어두운 테마: 배경, 글자, 링크", async () => {
  await click("#toggle");
  equal(document.documentElement.dataset.theme, "dark");
  equal(colors(), DARK, "차례로 배경, 글자, 링크의 색입니다.");
});

test("다시 누르면 밝은 테마로 돌아온다", async () => {
  await click("#toggle");
  await click("#toggle");
  equal(colors(), LIGHT);
});

test("변수의 값을 바꾸면 배경, 글자, 링크의 색도 함께 바뀐다", () => {
  document.documentElement.style.setProperty("--paper", "rgb(1, 2, 3)");
  document.documentElement.style.setProperty("--ink", "rgb(4, 5, 6)");
  document.documentElement.style.setProperty("--accent", "rgb(7, 8, 9)");
  equal(colors(), ["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)"], "색을 변수로 바꾸지 않은 곳이 남아 있는지 확인하십시오.");
});
`,
    hints: [
      "먼저 `:root` 규칙에 밝은 테마의 변수 세 개를 정하고, `body`와 `a`의 색을 변수로 바꿉니다. 화면이 전과 똑같으면 올바르게 바꾼 것입니다. 그다음 어두운 테마의 규칙을 추가합니다.",
      "버튼을 누르면 `<html>` 요소는 `:root`와 `[data-theme=\"dark\"]`에 모두 해당합니다. 두 선택자는 명시도가 같으므로 `[data-theme=\"dark\"]` 규칙을 `:root` 규칙보다 **뒤에** 작성해야 어두운 테마의 값이 적용됩니다.",
      "`:root` 규칙에는 `--paper: #ffffff;`처럼 변수마다 한 줄씩 작성합니다. `[data-theme=\"dark\"]` 규칙에는 `--paper: #14181d;`처럼 같은 이름에 어두운 색을 저장합니다. 사용하는 곳은 `background: var(--paper);`, `color: var(--ink);`, `color: var(--accent);`로 바꿉니다.",
    ],
    solution: css`
:root {
  --paper: #ffffff;
  --ink: #1f2933;
  --accent: #1d4ed8;
}

[data-theme="dark"] {
  --paper: #14181d;
  --ink: #e6e8eb;
  --accent: #93b4ff;
}

body {
  background: var(--paper);
  color: var(--ink);
}

a {
  color: var(--accent);
}
`,
  },
]);
