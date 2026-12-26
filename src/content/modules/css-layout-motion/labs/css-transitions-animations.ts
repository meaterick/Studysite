import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "마우스를 올리면 떠오르는 카드",
    prompt: md`
마우스를 올리면 카드가 위로 이동하고 그림자가 커지는 효과를 만듭니다. HTML은 주어지며 CSS만 작성합니다. 시작 코드는 \`margin-top\`을 \`-4px\`로 바꿉니다. 이때 카드의 아래쪽 끝은 그대로이고 위쪽 끝만 올라가므로, 카드가 이동하지 않고 4px 높아집니다. 또 전환을 \`:hover\` 규칙에만 지정했으므로, 마우스를 떼면 한 번에 원래 모양으로 돌아갑니다. 다음 규칙에 맞게 고칩니다.

1. **평소의 모양**: \`.card\`의 너비, 안쪽 여백, 그림자는 바꾸지 않습니다.
2. **마우스를 올렸을 때**: 카드를 위로 \`4px\` 옮기고 그림자를 \`0 8px 20px rgb(0 0 0 / 30%)\`로 바꿉니다. 키보드로 카드 안의 링크에 초점을 옮겼을 때(\`:focus-within\`)도 똑같이 바뀝니다. \`:focus-within\`은 자신이나 안쪽의 요소에 초점이 있을 때 적용되는 의사 클래스입니다.
3. **다른 요소**: 옆의 카드와 아래의 문장은 움직이지 않습니다.
4. **전환**: 위치와 그림자는 각각 \`100ms\`에서 \`300ms\` 사이의 시간 동안 \`ease-out\`으로 바뀝니다. 마우스를 뗄 때도 단계적으로 돌아갑니다. \`all\`을 쓰지 않고 전환할 속성의 이름을 지정합니다.
5. **움직임을 줄이도록 설정한 사용자**: 카드를 **옮기지 않습니다**. 그림자는 전환 없이 바로 바꿉니다.

예를 들어 첫째 카드에 마우스를 올리면 첫째 카드만 4px 위로 이동하고, 둘째 카드와 아래 문장의 위치는 그대로입니다.
`,
    starter: css`
.card { width: 160px; padding: 16px; box-shadow: 0 1px 4px rgb(0 0 0 / 30%); }

/* TODO: 다른 요소의 배치를 바꾸지 않는 속성으로 옮기고, 마우스를 뗄 때도
   전환이 적용되게 고칩니다. */
.card:hover {
  margin-top: -4px;
  box-shadow: 0 8px 20px rgb(0 0 0 / 30%);
  transition: all 1s;
}

/* TODO: 움직임을 줄이도록 설정한 사용자에게는 카드를 옮기지 않고,
   전환도 적용하지 않습니다. */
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

test("평소: 두 속성에 전환이 지정되어 있다", () => {
  const names = transition().filter((t) => t.ms > 0).map((t) => t.name);
  ok(!names.includes("all"), "전환할 속성의 이름을 지정합니다. all은 의도하지 않은 속성에도 전환을 적용합니다.");
  ok(names.includes("box-shadow") && (names.includes("transform") || names.includes("translate")), "평소의 .card 규칙에 transform과 box-shadow의 전환이 있어야 마우스를 뗄 때도 단계적으로 바뀝니다. 지금 전환이 지정된 속성: " + (names.join(", ") || "없음"));
});

test("전환: 100~300ms이고 ease-out이다", () => {
  const list = transition();
  ok(list.every((t) => t.ms >= 100 && t.ms <= 300), "전환에 걸리는 시간(ms): " + list.map((t) => t.ms).join(", "));
  const curves = [...new Set(list.map((t) => t.curve))];
  ok(curves.every((c) => ["ease-out", "cubic-bezier(0, 0, 0.58, 1)"].includes(c)), "시간 함수는 ease-out이어야 합니다. 지금: " + curves.join(", "));
});

test("마우스를 올리면: 위로 4px 이동하고 그림자가 바뀐다", async () => {
  await pretend(":hover", "#cup");
  equal(look("#cup"), [-4, LIFTED], "차례로 세로로 옮긴 거리(위쪽이 음수)와 그림자입니다.");
});

test("링크에 초점이 있으면: 마우스를 올렸을 때와 같다", async () => {
  await pretend(":focus-visible", "#cup a");
  equal(look("#cup"), [-4, LIFTED], "카드 안의 링크에 초점이 있을 때의 값입니다. 차례로 세로로 옮긴 거리와 그림자입니다.");
});

test("마우스를 올려도 다른 요소는 움직이지 않는다", async () => {
  const before = [box("#plate").top, box("#plate").left, box("#below").top];
  await pretend(":hover", "#cup");
  equal([box("#plate").top, box("#plate").left, box("#below").top], before, "차례로 접시 카드의 위쪽 위치와 왼쪽 위치, 아래 문장의 위쪽 위치입니다.");
  equal(look("#plate")[0], 0, "마우스를 올리지 않은 카드가 이동한 거리");
});

test("움직임 줄이기: 옮기지 않고 그림자만 바꾼다", async () => {
  await pretend("prefers-reduced-motion: reduce");
  await pretend(":hover", "#cup");
  equal(look("#cup"), [0, LIFTED], "움직임을 줄이도록 설정했을 때의 값입니다. 차례로 세로로 옮긴 거리와 그림자입니다.");
});

test("움직임 줄이기: 전환도 적용하지 않는다", () => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(source);
  const media = Array.from(sheet.cssRules).filter((r) => r instanceof CSSMediaRule && r.conditionText.includes("prefers-reduced-motion"));
  ok(media.length > 0, "prefers-reduced-motion을 확인하는 미디어 쿼리가 없습니다.");
  const inside = media.flatMap((m) => Array.from(m.cssRules).map((r) => ({ still: m.conditionText.includes("reduce"), text: r.style?.transition || r.style?.transitionProperty || r.style?.transitionDuration || "" })));
  ok(inside.some((r) => r.still ? /none|0s/.test(r.text) : r.text !== ""), "움직임을 줄이도록 설정했을 때 transition을 none으로 지정하거나, no-preference 안에서만 transition을 지정합니다.");
});
`,
    hints: [
      "CSS를 세 부분으로 나누어 생각합니다. 평소의 `.card` 규칙에는 전환을 지정합니다. 마우스를 올리거나 초점이 있을 때의 규칙에는 바뀐 값을 지정합니다. 미디어 쿼리에는 움직임을 없애는 규칙을 작성합니다.",
      "`margin`은 배치를 바꾸므로 카드의 크기나 이웃한 요소의 위치까지 달라질 수 있습니다. 배치를 바꾸지 않는 `transform`으로 옮깁니다. 움직임을 없애는 규칙은 앞의 규칙과 명시도가 같습니다. 명시도가 같으면 뒤에 있는 규칙이 우선 적용되므로 파일의 끝에 작성합니다.",
      "다음 순서로 고칩니다.\n\n1. 평소의 `.card`에 `transition: transform 200ms ease-out, box-shadow 200ms ease-out;`을 추가합니다.\n2. 선택자를 `.card:hover, .card:focus-within`으로 바꿉니다. 안에는 `transform: translateY(-4px);`와 바뀐 그림자만 남깁니다.\n3. 파일의 끝에 `@media (prefers-reduced-motion: reduce) { … }`를 작성합니다. 안에 `.card { transition: none; }`과 `.card:hover, .card:focus-within { transform: none; }`을 추가합니다.",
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
    title: "회전하는 표시와 나타나는 알림",
    prompt: md`
키프레임 애니메이션 두 개를 만듭니다. 하나는 자료를 불러오는 중임을 나타내는 회전 표시이고, 다른 하나는 화면에 나타나는 알림입니다. HTML은 주어지며 CSS만 작성합니다.

1. **회전 표시(\`.loading\`)**: 1초에 한 바퀴를 **일정한 속도로** 시계 방향으로 회전합니다. 끝없이 반복합니다.
2. **알림(\`.toast\`)**: 투명하고 원래 위치보다 \`16px\` 아래에 있는 상태에서 시작합니다. \`300ms\` 동안 \`ease-out\`으로 바뀌어 원래 위치에 완전히 나타납니다.
3. **알림의 시작 시각**: \`100ms\`를 기다린 뒤에 시작합니다. **기다리는 동안에도 보이지 않아야 합니다.**
4. **움직임을 줄이도록 설정한 사용자**: 회전 표시는 회전하지 않습니다. 알림은 이동하지 않고 바로 보입니다.

결과를 시각별로 나타내면 다음과 같습니다.

| 시각 | 회전 표시의 각도 | 알림 |
| --- | --- | --- |
| 0ms | 0도 | 투명하다(기다리는 중) |
| 100ms | 36도 | 투명하고 16px 아래에 있다(움직이기 시작) |
| 400ms | 144도 | 원래 위치에 완전히 보인다 |
| 1,000ms | 한 바퀴를 돌고 다시 시작 | 그대로 보인다 |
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

/* TODO: 키프레임 두 개를 만들고, 두 요소의 animation 속성에 지정합니다. */

/* TODO: 움직임을 줄이도록 설정한 사용자에게는
   애니메이션을 적용하지 않습니다. */
`,
    page: {
      html: html`
<div class="loading" role="status" aria-label="불러오는 중"></div>
<p class="toast">저장했습니다.</p>
`,
    },
    tests: js`
// 애니메이션을 멈추고, 지정한 시각의 각도, 위치, 투명도를 읽는다.
const at = (selector, ms) => {
  const list = $(selector).getAnimations();
  if (list.length === 0) throw new Error(selector + "에서 시작된 애니메이션이 없습니다.");
  for (const a of list) { a.pause(); a.currentTime = ms; }
  const m = new DOMMatrix(getComputedStyle($(selector)).transform);
  const turned = parseFloat(css(selector, "rotate")) || 0;
  return { angle: Math.round((Math.atan2(m.b, m.a) * 180 / Math.PI + turned + 360) % 360), y: Math.round(m.f + parseFloat(css(selector, "translate").split(" ")[1] || 0)), opacity: Math.round(css(selector, "opacity") * 100) / 100 };
};
const timing = (selector) => $(selector).getAnimations()[0]?.effect.getComputedTiming();

test("회전 표시: 1초에 한 바퀴를 일정한 속도로 회전한다", () => {
  equal([250, 500, 750].map((ms) => at(".loading", ms).angle), [90, 180, 270], "0.25초, 0.5초, 0.75초일 때의 각도입니다.");
});

test("회전 표시: 끝없이 반복한다", () => {
  ok(timing(".loading"), ".loading에서 시작된 애니메이션이 없습니다.");
  equal(timing(".loading").iterations, Infinity, "반복하는 횟수");
});

test("알림: 100ms를 기다리는 동안 보이지 않는다", () => {
  equal([0, 90].map((ms) => at(".toast", ms).opacity), [0, 0], "0ms와 90ms일 때의 투명도입니다.");
});

test("알림: 16px 아래에서 올라오며 나타난다", () => {
  const start = at(".toast", 100), end = at(".toast", 400);
  equal([start.y, start.opacity], [16, 0], "움직이기 시작할 때의 값입니다. 차례로 원래 위치에서 아래로 떨어진 거리와 투명도입니다.");
  equal([end.y, end.opacity], [0, 1], "300ms 동안 움직인 뒤의 값입니다. 차례로 원래 위치에서 떨어진 거리와 투명도입니다.");
});

test("알림: 빠르게 시작해 점점 느려진다", () => {
  const middle = at(".toast", 250);
  near(middle.opacity, 0.68, 0.02, "절반(150ms) 움직였을 때의 투명도입니다. ease-out이면 약 0.68입니다. 투명도");
});

test("움직임 줄이기: 회전하거나 이동하지 않는다", async () => {
  await pretend("prefers-reduced-motion: reduce");
  const moving = ["transform", "translate", "rotate", "scale"];
  const moves = (selector) => $(selector).getAnimations().some((a) => a.effect.getKeyframes().some((f) => moving.some((p) => p in f)));
  equal([moves(".loading"), moves(".toast")], [false, false], "움직임을 줄이도록 설정했을 때, 차례로 회전 표시와 알림이 이동하거나 회전하는지");
  ok(visible(".loading") && css(".toast", "display") !== "none", "회전 표시와 알림은 움직이지 않더라도 화면에 보여야 합니다.");
});
`,
    hints: [
      "키프레임에는 요소의 원래 모양과 다른 시점만 작성하면 됩니다. 회전 표시는 끝 시점(`to`)의 각도만, 알림은 시작 시점(`from`)의 불투명도와 위치만 작성합니다. 그다음 두 요소의 `animation` 속성에 키프레임의 이름을 지정합니다.",
      "시간 함수를 지정하지 않으면 `ease`가 적용되어 한 바퀴마다 회전 속도가 느려집니다. 회전 표시에는 `linear`를 지정합니다. `animation`에 시간을 두 개 쓰면 뒤의 값이 기다리는 시간입니다. 기다리는 동안 시작 시점의 값을 유지하려면 `both`가 필요합니다.",
      "다음 순서로 작성합니다.\n\n1. `@keyframes spin { to { transform: rotate(360deg); } }`를 추가합니다.\n2. `@keyframes enter { from { opacity: 0; transform: translateY(16px); } }`를 추가합니다.\n3. `.loading`에 `animation: spin 1s linear infinite;`를 추가합니다.\n4. `.toast`에 `animation: enter 300ms ease-out 100ms both;`를 추가합니다.\n5. 파일의 끝에 `@media (prefers-reduced-motion: reduce) { … }`를 작성하고, 안에 `.loading, .toast { animation: none; }`을 추가합니다.",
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
