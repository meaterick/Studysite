import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "떠오르는 카드",
    prompt: md`
마우스를 올리면 카드가 떠오르는 효과를 만듭니다. 평소의 모양은 바꾸지 않습니다.

- 올리면 위로 \`4px\` 옮겨지고 그림자가 \`0 8px 20px rgb(0 0 0 / 30%)\`로 바뀝니다. 키보드로 카드의 링크에 초점이 갈 때(\`:focus-within\`)도 같습니다.
- 다른 카드와 아래의 글은 움직이지 않습니다.
- 두 값은 \`100ms\`에서 \`300ms\` 사이에 \`ease-out\`으로 바뀌고, 뗄 때도 이어집니다. 움직이는 속성의 이름을 적습니다.
- 움직임을 줄이도록 정한 사용자에게는 **옮기지 않고** 그림자만 바로 바꿉니다.
`,
    starter: css`
.card { width: 160px; padding: 16px; box-shadow: 0 1px 4px rgb(0 0 0 / 30%); }

/* TODO: 배치를 바꾸지 않고, 뗄 때도 이어지게 고칩니다. */
.card:hover {
  margin-top: -4px;
  box-shadow: 0 8px 20px rgb(0 0 0 / 30%);
  transition: all 1s;
}

/* TODO: 움직임을 줄이도록 정한 사용자를 배려합니다. */
`,
    page: {
      html: html`
<style>body { margin: 20px; font: 16px/24px sans-serif; } .list { display: flex; gap: 16px; } p { margin: 16px 0; }</style>
<div class="list">
  <div class="card" id="cup"><a href="#cup">머그컵</a></div>
  <div class="card" id="plate"><a href="#plate">접시</a></div>
</div>
<p id="below">아래의 글</p>
`,
    },
    tests: js`
const transition = () => {
  const list = (name) => css("#cup", "transition-" + name).split(/,\s*(?![^(]*\))/);
  const [names, times, curves] = ["property", "duration", "timing-function"].map(list);
  return names.map((name, i) => ({ name, ms: parseFloat(times[i % times.length]) * 1000, curve: curves[i % curves.length] }));
};
const LIFTED = "rgba(0, 0, 0, 0.3) 0px 8px 20px 0px";
const look = (id) => [new DOMMatrix(getComputedStyle($(id)).transform).f + parseFloat(css(id, "translate").split(" ")[1] || 0), css(id, "box-shadow")];

test("평소: 두 속성을 이어 줄 준비가 되어 있다", () => {
  const names = transition().filter((t) => t.ms > 0).map((t) => t.name);
  ok(!names.includes("all"), "움직이는 속성의 이름을 적습니다. all은 뜻하지 않은 속성까지 움직입니다.");
  ok(names.includes("box-shadow") && (names.includes("transform") || names.includes("translate")), "평소의 .card에 옮기는 속성과 box-shadow의 전환이 있어야 뗄 때도 이어집니다. 지금: " + (names.join(", ") || "없음"));
});

test("전환: 100~300ms이고 ease-out이다", () => {
  const list = transition();
  ok(list.every((t) => t.ms >= 100 && t.ms <= 300), "전환에 걸리는 시간(ms): " + list.map((t) => t.ms).join(", "));
  const curves = [...new Set(list.map((t) => t.curve))];
  ok(curves.every((c) => ["ease-out", "cubic-bezier(0, 0, 0.58, 1)"].includes(c)), "시간 곡선: " + curves.join(", "));
});

test("올리면: 4px 떠오르고 그림자가 바뀐다", async () => {
  await pretend(":hover", "#cup");
  equal(look("#cup"), [-4, LIFTED], "차례로 위아래로 옮긴 거리와 그림자입니다.");
});

test("초점이 가면: 올렸을 때와 같다", async () => {
  await pretend(":focus-visible", "#cup a");
  equal(look("#cup"), [-4, LIFTED], "카드 안의 링크에 초점이 갔을 때입니다. 차례로 옮긴 거리와 그림자입니다.");
});

test("올려도 다른 요소는 움직이지 않는다", async () => {
  const before = [box("#plate").top, box("#plate").left, box("#below").top];
  await pretend(":hover", "#cup");
  equal([box("#plate").top, box("#plate").left, box("#below").top], before, "차례로 접시 카드의 위쪽과 왼쪽, 아래 글의 위쪽 위치입니다.");
  equal(look("#plate")[0], 0, "올리지 않은 카드가 옮겨진 거리");
});

test("움직임 줄이기: 옮기지 않고 그림자만 바꾼다", async () => {
  await pretend("prefers-reduced-motion: reduce");
  await pretend(":hover", "#cup");
  equal(look("#cup"), [0, LIFTED], "움직임을 줄이도록 정했을 때입니다. 차례로 옮긴 거리와 그림자입니다.");
});

test("움직임 줄이기: 전환도 끈다", () => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(source);
  const media = Array.from(sheet.cssRules).filter((r) => r instanceof CSSMediaRule && r.conditionText.includes("prefers-reduced-motion"));
  ok(media.length > 0, "prefers-reduced-motion을 확인하는 미디어 쿼리가 없습니다.");
  const inside = media.flatMap((m) => Array.from(m.cssRules).map((r) => ({ still: m.conditionText.includes("reduce"), text: r.style?.transition || r.style?.transitionProperty || r.style?.transitionDuration || "" })));
  ok(inside.some((r) => r.still ? /none|0s/.test(r.text) : r.text !== ""), "움직임을 줄이도록 정했을 때 transition을 끄거나, no-preference 안에서만 transition을 적습니다.");
});
`,
    hints: [
      "세 부분으로 나눕니다. 평소의 규칙에 전환을, 올리거나 초점이 갔을 때의 규칙에 바뀐 값을, 미디어 쿼리에 줄인 움직임을 적습니다.",
      "`margin`은 배치를 바꿔 이웃을 밉니다. 움직임을 줄이는 규칙은 앞의 규칙과 우선순위가 같으므로 뒤에 적어야 이깁니다.",
      "`.card { transition: transform 200ms ease-out, box-shadow 200ms ease-out; }`, `.card:hover, .card:focus-within { transform: translateY(-4px); box-shadow: … }`, 미디어 쿼리 안에 `.card { transition: none; }`과 `.card:hover, .card:focus-within { transform: none; }`을 적습니다.",
    ],
    solution: css`
.card {
  width: 160px;
  padding: 16px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 30%);
  transition: transform 200ms ease-out, box-shadow 200ms ease-out;
}

.card:hover, .card:focus-within {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgb(0 0 0 / 30%);
}

@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
  .card:hover, .card:focus-within { transform: none; }
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "불러오는 중 표시와 나타나는 알림",
    prompt: md`
키프레임 두 개를 만듭니다.

- 불러오는 중 표시(\`.loading\`): 1초에 한 바퀴를 **빠르기가 변하지 않게** 시계 방향으로 끝없이 돕니다.
- 알림(\`.toast\`): 투명하고 \`16px\` 아래에 있던 알림이 \`300ms\` 동안 \`ease-out\`으로 제자리에 나타납니다. \`100ms\` 늦게 시작하며, **기다리는 동안에도 보이지 않습니다.**
- 움직임을 줄이도록 정한 사용자: 불러오는 중 표시는 돌지 않습니다. 알림은 자리를 옮기지 않고 바로 보입니다.
`,
    starter: css`
.loading {
  width: 28px;
  height: 28px;
  border: 4px solid lightgray;
  border-top-color: royalblue;
  border-radius: 50%;
}
.toast { padding: 12px; background: #dcfce7; }

/* TODO: 키프레임 두 개를 만들고 부릅니다. */

/* TODO: 움직임을 줄이도록 정한 사용자를 배려합니다. */
`,
    page: {
      html: html`
<div class="loading" role="status" aria-label="불러오는 중"></div>
<p class="toast">저장했습니다.</p>
`,
    },
    tests: js`
// 움직임을 멈추고 정한 시각의 모양을 읽는다.
const at = (selector, ms) => {
  const list = $(selector).getAnimations();
  if (list.length === 0) throw new Error(selector + "에서 시작된 애니메이션이 없습니다.");
  for (const a of list) { a.pause(); a.currentTime = ms; }
  const m = new DOMMatrix(getComputedStyle($(selector)).transform);
  const turned = parseFloat(css(selector, "rotate")) || 0;
  return { angle: Math.round((Math.atan2(m.b, m.a) * 180 / Math.PI + turned + 360) % 360), y: Math.round(m.f + parseFloat(css(selector, "translate").split(" ")[1] || 0)), opacity: Math.round(css(selector, "opacity") * 100) / 100 };
};
const timing = (selector) => $(selector).getAnimations()[0]?.effect.getComputedTiming();

test("표시: 1초에 한 바퀴를 같은 빠르기로 돈다", () => {
  equal([250, 500, 750].map((ms) => at(".loading", ms).angle), [90, 180, 270], "0.25초, 0.5초, 0.75초일 때의 각도입니다.");
});

test("표시: 끝없이 되풀이한다", () => {
  ok(timing(".loading"), ".loading에서 시작된 애니메이션이 없습니다.");
  equal(timing(".loading").iterations, Infinity, "되풀이하는 횟수");
});

test("알림: 100ms를 기다리는 동안 보이지 않는다", () => {
  equal([0, 90].map((ms) => at(".toast", ms).opacity), [0, 0], "0ms와 90ms일 때의 투명도입니다.");
});

test("알림: 16px 아래에서 올라오며 나타난다", () => {
  const start = at(".toast", 100), end = at(".toast", 400);
  equal([start.y, start.opacity], [16, 0], "움직이기 시작할 때 아래로 내려간 거리와 투명도입니다.");
  equal([end.y, end.opacity], [0, 1], "300ms 동안 움직인 뒤의 거리와 투명도입니다.");
});

test("알림: 빠르게 시작해 천천히 멈춘다", () => {
  const middle = at(".toast", 250);
  near(middle.opacity, 0.68, 0.02, "절반(150ms) 움직였을 때의 투명도입니다. ease-out이면 약 0.68입니다. 투명도");
});

test("움직임 줄이기: 돌거나 옮겨지지 않는다", async () => {
  await pretend("prefers-reduced-motion: reduce");
  const moving = ["transform", "translate", "rotate", "scale"];
  const moves = (selector) => $(selector).getAnimations().some((a) => a.effect.getKeyframes().some((f) => moving.some((p) => p in f)));
  equal([moves(".loading"), moves(".toast")], [false, false], "움직임을 줄이도록 정했을 때 차례로 표시와 알림이 옮겨지거나 도는지");
  ok(visible(".loading") && css(".toast", "display") !== "none", "표시와 알림은 그대로 보여야 합니다.");
});
`,
    hints: [
      "키프레임은 바뀌는 쪽만 적으면 됩니다. 도는 표시는 끝 장면만, 나타나는 알림은 첫 장면만 적습니다.",
      "곡선을 적지 않으면 `ease`가 쓰여 돌다가 멈칫거립니다. 기다리는 동안 첫 장면을 유지하려면 `both`가 필요합니다. `animation`에 시간을 두 개 적으면 뒤의 것이 기다리는 시간입니다.",
      "`@keyframes spin { to { transform: rotate(360deg); } }`, `@keyframes enter { from { opacity: 0; transform: translateY(16px); } }`, `.loading { animation: spin 1s linear infinite; }`, `.toast { animation: enter 300ms ease-out 100ms both; }`를 적고, 미디어 쿼리에서 두 곳에 `animation: none`을 줍니다.",
    ],
    solution: css`
.loading {
  width: 28px;
  height: 28px;
  border: 4px solid lightgray;
  border-top-color: royalblue;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
.toast { padding: 12px; background: #dcfce7; animation: enter 300ms ease-out 100ms both; }

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes enter { from { opacity: 0; transform: translateY(16px); } }

@media (prefers-reduced-motion: reduce) {
  .loading, .toast { animation: none; }
}
`,
  },
]);
