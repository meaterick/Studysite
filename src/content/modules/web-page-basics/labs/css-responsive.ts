import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "폭에 따라 바뀌는 배치",
    prompt: md`
강좌 페이지를 좁은 화면부터 넓은 화면까지 맞춥니다.

| 화면 폭 | 강좌(\`.courses\`) | 메뉴(\`.top\`) |
| --- | --- | --- |
| 600px 미만 | 한 열 | 이름과 버튼이 위아래로 놓인다 |
| 600px 이상 | 두 열 | 이름과 버튼이 한 줄에 놓인다 |
| 900px 이상 | 세 열 | 위와 같다 |

- 제목(\`h1\`)의 크기는 \`clamp()\`로 최소 \`24px\`, 원하는 값 \`16px + 2vw\`, 최대 \`40px\`로 정합니다.
- 간격은 이미 정해 두었습니다. 열의 수와 놓는 방향만 정하면 됩니다.
`,
    starter: css`
h1 {
  /* TODO: 폭에 따라 커지는 글자 크기 */
}

.top {
  display: flex;
  gap: 12px;
  /* TODO: 좁은 화면에서는 위아래로 놓습니다. */
}

.courses {
  display: grid;
  gap: 16px;
}

/* TODO: 600px 이상일 때 */


/* TODO: 900px 이상일 때 */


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

test("400px: 한 열이고 이름과 버튼이 위아래로 놓인다", async () => {
  await resize(400);
  equal(perRow(), 1, "폭 400px에서 한 줄에 놓인 강좌의 수를 확인하십시오.");
  ok(stacked(), "좁은 화면에서는 버튼이 이름의 아래에 놓여야 합니다.");
});

test("599px과 600px 사이에서 바뀐다", async () => {
  await resize(599);
  equal(perRow(), 1, "폭 599px은 아직 한 열입니다.");
  await resize(600);
  equal(perRow(), 2, "폭 600px부터 두 열입니다.");
  ok(!stacked(), "폭 600px부터 이름과 버튼이 한 줄에 놓여야 합니다.");
});

test("899px과 900px 사이에서 바뀐다", async () => {
  await resize(899);
  equal(perRow(), 2, "폭 899px은 아직 두 열입니다.");
  await resize(900);
  equal(perRow(), 3, "폭 900px부터 세 열입니다.");
  ok(!stacked(), "넓은 화면에서도 이름과 버튼이 한 줄에 놓여야 합니다.");
});

test("열의 너비가 모두 같다", async () => {
  await resize(932);
  for (const n of [1, 2, 3]) near(box(".courses div:nth-child(" + n + ")").width, 300, 0.6, "폭 932px이면 한 칸은 (932 - 2 × 16) / 3 = 300px이어야 합니다.");
});

test("h1: 24px과 40px 사이에서 폭에 따라 커진다", async () => {
  const sizes = [];
  for (const width of [320, 800, 1600]) { await resize(width); sizes.push(parseFloat(css("h1", "font-size"))); }
  equal(sizes, [24, 32, 40], "폭 320, 800, 1600px에서 h1의 글자 크기를 확인하십시오.");
});
`,
    hints: [
      "미디어 쿼리 밖에는 좁은 화면의 모양만 씁니다. `.courses`는 열을 적지 않으면 한 열이므로 바꿀 것이 없습니다.",
      "600px 규칙을 먼저, 900px 규칙을 나중에 적습니다. `min-width: 600px`은 600px일 때도 맞습니다.",
      "`.top`의 기본값은 `flex-direction: column`, 600px 이상에서 `row`로 바꿉니다. 글자 크기는 `clamp(24px, 16px + 2vw, 40px)`입니다.",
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
    title: "변수로 두 테마 만들기",
    prompt: md`
색을 직접 적은 CSS를 변수로 바꾸고 어두운 테마를 더합니다. \`<html data-theme="dark">\`이면 어두운 색을 씁니다.

| 변수 | 쓰는 곳 | 밝은 테마 | 어두운 테마 |
| --- | --- | --- | --- |
| \`--paper\` | \`body\`의 배경 | \`#ffffff\` | \`#14181d\` |
| \`--ink\` | \`body\`의 글자 | \`#1f2933\` | \`#e6e8eb\` |
| \`--accent\` | 링크의 글자 | \`#1d4ed8\` | \`#93b4ff\` |

색은 \`:root\`와 \`[data-theme="dark"]\`에서만 정하고, 나머지 규칙은 \`var()\`로 꺼내 씁니다. 화면 위의 버튼을 누르면 테마가 바뀝니다.
`,
    starter: css`
/* TODO: 밝은 테마의 변수를 정합니다. */


/* TODO: 어두운 테마에서 값만 바꿉니다. */


/* TODO: 색을 변수로 바꿉니다. */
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

test("변수의 값을 바꾸면 쓰는 곳도 함께 바뀐다", () => {
  document.documentElement.style.setProperty("--paper", "rgb(1, 2, 3)");
  document.documentElement.style.setProperty("--ink", "rgb(4, 5, 6)");
  document.documentElement.style.setProperty("--accent", "rgb(7, 8, 9)");
  equal(colors(), ["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)"], "색을 직접 적은 곳이 남아 있는지 확인하십시오.");
});
`,
    hints: [
      "먼저 밝은 테마만 변수로 옮깁니다. 화면이 전과 똑같으면 제대로 옮긴 것입니다. 그다음 어두운 테마를 더합니다.",
      "`:root`는 `html` 요소입니다. `[data-theme=\"dark\"]`를 `:root`보다 **뒤에** 적어야 같은 우선순위에서 이깁니다.",
      "`:root { --paper: #ffffff; --ink: #1f2933; --accent: #1d4ed8; }`를 적고, 쓰는 곳은 `background: var(--paper);`처럼 바꿉니다.",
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
