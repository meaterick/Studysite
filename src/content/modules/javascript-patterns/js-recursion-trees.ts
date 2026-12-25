import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-recursion-trees";

export default defineLesson({
  id: "js-recursion-trees",
  title: "재귀와 나무 모양 자료",
  tier: "core",
  requires: ["js-objects-references"],
  goal: "몇 겹인지 모르는 자료를 자기 자신을 부르는 함수로 더하고, 찾고, 만든다.",
  why: "폴더 안의 폴더, 답글의 답글, 메뉴의 하위 메뉴는 몇 겹인지 미리 알 수 없다. 반복문을 겹쳐 쓰면 겹친 수만큼만 처리하고 그 아래는 빠뜨린다.",
  body: md`
### 안에 같은 모양이 들어 있는 자료

폴더에는 파일과 폴더가 들어 있고, 그 폴더에도 파일과 폴더가 들어 있다. 이렇게 **같은 모양이 안에 되풀이되는 자료**를 나무(트리)라 한다. 모두 더하려면 폴더를 만날 때마다 같은 일을 다시 하면 된다. 함수가 자기 자신을 부르는 것을 **재귀**라 한다.

\`\`\`js-run
const trip = {
  name: "여행",
  children: [
    {
      name: "사진",
      children: [
        { name: "바다.jpg", size: 300 },
        { name: "산.jpg", size: 200 },
      ],
    },
    { name: "일정.txt", size: 5 },
  ],
};

function totalSize(node) {
  if (!node.children) return node.size;                          // ① 파일이면 바로 답한다
  let sum = 0;
  for (const child of node.children) sum += totalSize(child);    // ② 안쪽의 답을 더한다
  return sum;
}

console.log(totalSize(trip));
\`\`\`

\`\`\`output
505
\`\`\`

재귀 함수에는 두 부분이 반드시 있다.

1. **멈추는 경우**: 자기 자신을 부르지 않고 바로 답한다. 여기서는 파일이다.
2. **작게 만드는 경우**: 더 작은 자료로 자신을 부르고, 돌아온 답으로 자기 답을 만든다. 여기서는 폴더다.

멈추는 경우가 없거나 자료가 작아지지 않으면 끝없이 부르다가 \`RangeError\`로 멈춘다.

### 한 층만 생각한다

모든 단계를 머릿속으로 따라가려 하면 어렵다. **"안쪽의 답은 이미 맞게 돌아왔다"**고 두고 한 층의 일만 적는다. 사진 폴더가 500, 일정이 5라고 돌아왔다면 여행 폴더는 둘을 더하기만 하면 된다.

부를 때마다 매개변수와 지역 변수가 **새로** 생긴다. 사진 폴더를 더하는 동안 여행 폴더의 \`sum\`은 따로 남아 기다린다.

| 순서 | 하는 일 | 기다리는 부름 |
| ---: | --- | --- |
| 1 | 여행: sum = 0 | |
| 2 | 사진: sum = 0 | 여행 |
| 3 | 바다.jpg: 300을 돌려준다 | 여행, 사진 |
| 4 | 산.jpg: 200을 돌려준다 | 여행, 사진 |
| 5 | 사진: 500을 돌려준다 | 여행 |
| 6 | 일정.txt: 5를 돌려준다 | 여행 |
| 7 | 여행: 505를 돌려준다 | |

### 내려보낼 값과 올려보낼 값

어떤 값이 필요한지에 따라 두는 곳이 다르다.

- 아래로 내려가며 정해지는 값(지금까지의 경로, 깊이)은 **인자로 넘긴다**.
- 위로 올라오며 모이는 값(합계, 목록)은 **return으로 돌려준다**.

\`\`\`js-run
const photos = { name: "사진", children: [{ name: "바다.jpg" }, { name: "산.jpg" }] };
const trip = { name: "여행", children: [photos, { name: "일정.txt" }] };

function filePaths(node, parent = "") {
  const path = \`\${parent}/\${node.name}\`;                          // 내려보낼 값
  if (!node.children) return [path];
  return node.children.flatMap((child) => filePaths(child, path));  // 올려보낼 값
}

console.log(filePaths(trip));
\`\`\`

\`\`\`output
["/여행/사진/바다.jpg", "/여행/사진/산.jpg", "/여행/일정.txt"]
\`\`\`

\`flatMap\`은 항목마다 돌아온 배열을 한 겹 펴서 잇는다. \`map\`을 쓰면 배열 안의 배열이 된다.

### 깊이의 한계

기다리는 부름은 메모리의 한 곳(스택)에 쌓이고 크기가 정해져 있다. 이 사이트의 실행 칸에서는 약 6,000~9,000겹에서 멈췄다. 폴더나 댓글에는 충분하지만, 수십만 개가 한 줄로 이어진 자료라면 **할 일을 배열에 담는 반복문**으로 바꾼다.

\`\`\`js-run
function totalSize(root) {
  const todo = [root];
  let sum = 0;
  while (todo.length > 0) {
    const node = todo.pop();
    sum += node.size ?? 0;
    todo.push(...(node.children ?? []));
  }
  return sum;
}

const photos = { children: [{ size: 300 }, { size: 200 }] };
console.log(totalSize({ children: [photos, { size: 5 }] }));
\`\`\`

\`\`\`output
505
\`\`\`

:::warn 흔한 실수: 자기 자신을 부르기만 하고 돌아온 값을 쓰지 않는다
\`for (const child of node.children) totalSize(child);\`는 안쪽의 답을 모두 계산하고 버린다. 안쪽의 \`sum\`은 바깥의 \`sum\`과 다른 변수이므로 저절로 더해지지 않는다. 찾는 함수에서도 \`return find(child)\`를 빠뜨리면 찾고도 \`undefined\`가 나온다.
:::
`,
  experiment: {
    title: "재귀가 쌓이고 돌아오는 순서",
    diagram: "js-recursion-calls",
    instructions: md`
1. 다음 단계를 누르며 "쌓인 부름"이 가장 많을 때 몇 겹인지, 그때 기다리는 폴더의 \`sum\`이 얼마인지 적으십시오.
2. \`산.jpg\`의 답이 돌아온 뒤 어느 폴더의 \`sum\`이 바뀌는지 확인하십시오.
3. \`totalSize(사진)\`이 끝나기 전에 \`일정.txt\`를 부르는지 확인하십시오.
`,
    expected: md`
- 가장 많을 때는 여행, 사진, 파일의 세 겹이다. 바다.jpg를 부르는 동안 두 폴더의 \`sum\`은 모두 0인 채로 기다린다.
- 산.jpg의 200은 자신을 부른 사진의 \`sum\`에만 더해져 500이 된다. 여행의 \`sum\`은 사진이 500을 돌려준 다음에 바뀐다.
- 부르지 않는다. 사진이 답을 돌려준 뒤에야 다음 항목으로 넘어간다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
function mystery(list) {
  if (list.length === 0) return "";
  const [first, ...rest] = list;
  return mystery(rest) + first;
}

console.log(mystery(["가", "나", "다"]));
`,
      expected: "다나가",
      explanation: "안쪽의 답을 먼저 받은 뒤 첫 항목을 붙인다. 빈 배열의 답은 빈 글이고, `[\"다\"]`의 답은 \"다\", `[\"나\", \"다\"]`의 답은 \"다\" + \"나\"다. 마지막에 \"가\"가 붙어 거꾸로 이어진다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "댓글 나무에서 `id`로 댓글을 찾는 함수가 맨 위의 댓글만 찾고 답글은 `undefined`가 나온다. 원인을 설명하고 고치라.\n\n`function find(list, id) { for (const c of list) { if (c.id === id) return c; find(c.replies, id); } }`",
      answer: md`
안쪽의 \`find\`가 답글을 찾아 돌려줘도 바깥에서 그 값을 받지 않는다. 바깥의 함수는 반복을 계속하다가 \`return\` 없이 끝나 \`undefined\`가 된다.

\`\`\`js
function find(list, id) {
  for (const c of list) {
    if (c.id === id) return c;
    const found = find(c.replies, id);
    if (found) return found;       // 찾았을 때만 돌려주고, 아니면 다음 항목을 본다
  }
  return null;
}
\`\`\`

\`return find(c.replies, id);\`로 바로 돌려주면 첫 댓글의 답글에서 찾지 못했을 때 나머지 댓글을 보지 않는다.
`,
      keyPoints: [
        "안쪽에서 돌아온 값을 버렸다고 썼다.",
        "찾았을 때만 돌려주도록 고쳤다.",
        "찾지 못하면 다음 항목을 계속 보게 했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`function count(n) { return 1 + count(n - 1); }`를 `count(3)`으로 부르면?",
      choices: ["3이 나온다.", "4가 나온다.", "마지막에 NaN을 더해 NaN이 나온다.", "끝없이 부르다가 `RangeError`로 멈춘다."],
      answer: 3,
      explanation: "멈추는 경우가 없어 `n`이 음수가 되어도 계속 부른다. `if (n === 0) return 0;`이 있어야 3이 나온다. 부르는 일이 끝나지 않으므로 값이 돌아오지 않는다.",
    },
    {
      key: "c2",
      question: "`totalSize(사진)`을 실행하는 동안 `totalSize(여행)`의 `sum`은?",
      choices: [
        "사진의 `sum`과 같은 변수라 함께 늘어난다.",
        "따로 남아 있고 사진의 답이 돌아온 뒤에 바뀐다.",
        "안쪽 폴더를 시작할 때 0으로 다시 바뀐다.",
        "사라졌다가 새로 만들어진다.",
      ],
      answer: 1,
      explanation: "부를 때마다 지역 변수가 새로 생긴다. 바깥의 부름은 끝나지 않고 기다리므로 자기 `sum`을 그대로 가지고 있다.",
    },
    {
      key: "c3",
      question: "파일마다 맨 위부터의 경로가 필요하다. 경로를 두는 알맞은 방법은?",
      choices: [
        "지금까지의 경로를 인자로 넘긴다.",
        "안쪽에서 경로를 모두 계산해 돌려받는다.",
        "파일의 이름을 정렬해 추측한다.",
        "깊이마다 변수를 하나씩 만든다.",
      ],
      answer: 0,
      explanation: "경로는 위에서 아래로 내려가며 정해지므로 인자로 넘긴다. 안쪽은 자기 위에 무엇이 있는지 모르므로 받지 않으면 계산할 수 없다. 깊이를 모르므로 변수를 미리 만들 수도 없다.",
    },
    {
      key: "c4",
      question: "`node.children.map((child) => filePaths(child, path))`로 바꾸면 결과는?",
      choices: [
        "같다.",
        "경로가 모두 하나의 글로 이어진다.",
        "배열 안에 배열이 든 모양이 된다.",
        "맨 위의 파일만 남는다.",
      ],
      answer: 2,
      explanation: "`filePaths`는 배열을 돌려주므로 `map`은 배열의 배열을 만든다. `flatMap`은 한 겹을 펴서 이으므로 깊이와 관계없이 평평한 배열이 된다.",
    },
    {
      key: "c5",
      question: "재귀 대신 할 일을 배열에 담는 반복문을 쓰는 편이 나은 경우는?",
      choices: [
        "폴더가 세 겹인 경우",
        "한 폴더에 든 파일의 수가 100개를 넘는 경우",
        "답을 배열로 돌려줘야 하는 경우",
        "자료가 수십만 겹으로 이어질 수 있는 경우",
      ],
      answer: 3,
      explanation: "문제는 항목의 수가 아니라 겹친 깊이다. 한 폴더에 파일이 만 개 있어도 깊이는 한 겹이다. 수천 겹을 넘으면 기다리는 부름을 쌓을 자리가 모자란다.",
    },
  ],
  references: [
    { title: "javascript.info · 재귀와 스택", url: "https://ko.javascript.info/recursion", note: "실행 과정과 연결된 목록의 예" },
    { title: "MDN · Recursion", url: "https://developer.mozilla.org/en-US/docs/Glossary/Recursion", note: "용어와 짧은 예 (영문)" },
    { title: "MDN · Array.prototype.flatMap()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/flatMap", note: "한 겹을 펴서 잇기" },
  ],
});
