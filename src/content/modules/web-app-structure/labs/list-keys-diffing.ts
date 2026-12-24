import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "key로 비교해 고치는 목록",
    prompt: md`
목록을 새로 만들지 않고 필요한 부분만 고치는 \`syncList(parent, items, { key, create, update })\`를 만듭니다.

- \`key(item)\`은 항목의 key, \`create(item)\`은 새 요소, \`update(el, item)\`은 요소의 내용을 항목에 맞게 고치는 함수입니다.
- 같은 key의 요소가 있으면 **그 요소를 그대로 쓰고** \`update\`를 부릅니다. 없으면 \`create\`로 만듭니다.
- \`items\`에 없는 요소는 지웁니다.
- 끝나면 \`parent\`의 자식이 \`items\`의 순서와 같아야 합니다.
- **이미 알맞은 자리에 있는 요소는 다시 넣지 않습니다.** 옮길 필요가 없는 요소까지 건드리면 초점이 사라질 수 있습니다.

요소의 key는 요소의 속성에 적어 두거나 \`Map\`에 따로 보관합니다. 화면의 버튼으로 결과를 눈으로도 확인할 수 있습니다. 줄마다 있는 칸에 글을 쓴 뒤 "맨 앞에 추가"를 눌러 보십시오.
`,
    starter: js`
function syncList(parent, items, { key, create, update }) {
  // TODO: key가 같은 요소를 다시 쓰고, 필요한 것만 만들고 옮기고 지웁니다.
  parent.replaceChildren(...items.map(create));
}

let foods = [{ id: 1, name: "우유" }, { id: 2, name: "빵" }, { id: 3, name: "달걀" }];
let nextId = 4;

function create(food) {
  const li = document.createElement("li");
  const name = document.createElement("span");
  const memo = document.createElement("input");
  name.textContent = food.name;
  memo.setAttribute("aria-label", "메모");
  li.append(name, " ", memo);
  return li;
}
const update = (li, food) => { li.querySelector("span").textContent = food.name; };

const render = () => syncList(document.querySelector("#foods"), foods, { key: (f) => f.id, create, update });

document.querySelector("#front").addEventListener("click", () => {
  foods = [{ id: nextId, name: \`새것 \${nextId}\` }, ...foods];
  nextId += 1;
  render();
});
document.querySelector("#reverse").addEventListener("click", () => {
  foods = foods.toReversed();
  render();
});

render();
`,
    page: {
      html: `<button id="front">맨 앞에 추가</button>
<button id="reverse">거꾸로</button>
<ul id="foods"></ul>
`,
      css: `#foods li { margin: 6px 0; }
#foods span { display: inline-block; width: 60px; }
`,
    },
    tests: js`
const list = document.createElement("ul");
document.body.append(list);
let made = 0;
const options = {
  key: (x) => x.id,
  create: (x) => { made += 1; const li = document.createElement("li"); li.textContent = x.name; return li; },
  update: (li, x) => { li.textContent = x.name; },
};
const sync = (...ids) => syncList(list, ids.map((id) => (typeof id === "object" ? id : { id, name: "항목" + id })), options);
const names = () => [...list.children].map((li) => li.textContent);
const watch = async (work) => {
  const records = [];
  const observer = new MutationObserver((r) => records.push(...r));
  observer.observe(list, { childList: true });
  work();
  records.push(...observer.takeRecords());
  observer.disconnect();
  return records;
};

test("처음 그리기와 순서", () => {
  sync(1, 2, 3);
  equal(names(), ["항목1", "항목2", "항목3"]);
  sync(3, 1, 4, 2);
  equal(names(), ["항목3", "항목1", "항목4", "항목2"], "1, 2, 3을 3, 1, 4, 2로 바꾼 뒤입니다.");
  sync();
  equal(names(), [], "항목이 없는 목록으로 바꾼 뒤입니다.");
});

test("같은 key의 요소를 다시 쓴다", () => {
  sync(1, 2, 3);
  const [first, second, third] = list.children;
  made = 0;
  sync(9, 1, 2, 3);
  equal(made, 1, "맨 앞에 하나를 더했을 때 새로 만든 요소의 수입니다.");
  ok(list.children[1] === first && list.children[2] === second && list.children[3] === third, "있던 요소가 새 요소로 바뀌었습니다.");
});

test("내용이 바뀌면 update로 고친다", () => {
  sync(1, 2);
  const first = list.children[0];
  sync({ id: 1, name: "이름을 바꿈" }, 2);
  equal(names(), ["이름을 바꿈", "항목2"]);
  ok(list.children[0] === first, "이름만 바꾸었는데 요소가 새로 만들어졌습니다.");
});

test("없어진 항목의 요소만 지운다", () => {
  sync(1, 2, 3);
  const [first, , third] = list.children;
  sync(1, 3);
  equal(names(), ["항목1", "항목3"]);
  ok(list.children[0] === first && list.children[1] === third, "남은 항목의 요소가 바뀌었습니다.");
});

test("알맞은 자리에 있는 요소는 건드리지 않는다", async () => {
  sync(1, 2, 3);
  equal((await watch(() => sync(1, 2, 3))).length, 0, "같은 목록으로 다시 불렀을 때 자식이 바뀐 횟수입니다.");
  const records = await watch(() => sync(1, 2, 3, 4));
  equal(records.flatMap((r) => [...r.removedNodes]).length, 0, "끝에 하나를 더했을 때 빠졌다 다시 들어간 요소의 수입니다.");
});

test("화면: 쓰던 메모가 항목을 따라간다", async () => {
  await type("#foods li:nth-child(1) input", "저지방");
  await click("#front");
  equal($$("#foods li").map((li) => [text(li.querySelector("span")), li.querySelector("input").value]), [["새것 4", ""], ["우유", "저지방"], ["빵", ""], ["달걀", ""]], "맨 앞에 추가한 뒤의 [이름, 메모]입니다.");
  await click("#reverse");
  equal($$("#foods li input").map((el) => el.value), ["", "", "저지방", ""], "거꾸로 놓은 뒤의 메모입니다.");
});
`,
    hints: [
      "본문의 네 단계를 그대로 옮깁니다. 앞의 요소를 `Map`에 담고, 뒤의 항목을 차례로 보며 꺼내 쓰거나 만들고, 자리를 맞추고, 남은 것을 지웁니다. 새 요소를 만들 때 `el.dataset.key`에 key를 적어 두면 다음에 `Map`을 만들 수 있습니다.",
      "`dataset`의 값은 글이므로 `Map`에서 찾을 때도 `String(key(item))`으로 맞춥니다. 지울 것을 먼저 지우면 나머지의 자리가 맞아 옮기는 횟수가 줄어듭니다.",
      "자리는 `items.forEach((item, i) => { …; if (parent.children[i] !== el) parent.insertBefore(el, parent.children[i] ?? null); });`로 맞춥니다. 이미 그 자리에 있으면 아무것도 하지 않습니다.",
    ],
    solution: js`
function syncList(parent, items, { key, create, update }) {
  const wanted = new Set(items.map((item) => String(key(item))));
  const old = new Map();
  for (const el of [...parent.children]) {
    if (wanted.has(el.dataset.key)) old.set(el.dataset.key, el);
    else el.remove();
  }

  items.forEach((item, i) => {
    const id = String(key(item));
    let el = old.get(id);
    if (el) update(el, item);
    else {
      el = create(item);
      el.dataset.key = id;
    }
    if (parent.children[i] !== el) parent.insertBefore(el, parent.children[i] ?? null);
  });
}

let foods = [{ id: 1, name: "우유" }, { id: 2, name: "빵" }, { id: 3, name: "달걀" }];
let nextId = 4;

function create(food) {
  const li = document.createElement("li");
  const name = document.createElement("span");
  const memo = document.createElement("input");
  name.textContent = food.name;
  memo.setAttribute("aria-label", "메모");
  li.append(name, " ", memo);
  return li;
}
const update = (li, food) => { li.querySelector("span").textContent = food.name; };

const render = () => syncList(document.querySelector("#foods"), foods, { key: (f) => f.id, create, update });

document.querySelector("#front").addEventListener("click", () => {
  foods = [{ id: nextId, name: \`새것 \${nextId}\` }, ...foods];
  nextId += 1;
  render();
});
document.querySelector("#reverse").addEventListener("click", () => {
  foods = foods.toReversed();
  render();
});

render();
`,
  },
]);
