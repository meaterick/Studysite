import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "key로 비교해 필요한 요소만 고치는 목록",
    prompt: md`
목록에서 필요한 요소만 만들고 옮기고 제거하는 함수 \`syncList(parent, items, { key, create, update })\`를 완성합니다. 시작 코드의 \`syncList\`는 모든 요소를 새로 만들므로 입력한 메모가 사라집니다. 이 함수만 고치면 되고, 그 아래의 코드는 완성되어 있습니다.

**전달받는 값**

- \`parent\`: 목록의 요소를 자식으로 두는 부모 요소
- \`items\`: 새 목록의 항목을 순서대로 저장한 배열
- \`key(item)\`: 항목의 key를 반환하는 함수
- \`create(item)\`: 항목을 표시할 새 요소를 만들어 반환하는 함수
- \`update(el, item)\`: 이미 있는 요소 \`el\`의 내용을 \`item\`에 맞게 고치는 함수

세 함수는 객체 하나에 담아 전달합니다. 매개변수의 \`{ key, create, update }\`는 그 객체에서 이름이 같은 속성을 읽어 변수로 쓰는 문법입니다.

**반환하는 값**: 없습니다. \`parent\`의 자식 요소를 직접 바꿉니다.

**규칙**

1. 항목과 key가 같은 요소가 이미 있으면 그 요소를 그대로 사용하고, \`update\`를 호출해 내용을 고칩니다.
2. key가 같은 요소가 없으면 \`create\`로 새 요소를 만듭니다.
3. \`items\`에 없는 항목의 요소는 제거합니다.
4. 함수가 끝나면 \`parent\`의 자식 순서가 \`items\`의 순서와 같아야 합니다.
5. 이미 알맞은 자리에 있는 요소는 다시 넣지 않습니다. 다시 넣으면 입력하던 칸이 초점을 잃을 수 있습니다.

**예**: \`parent\`에 key가 1, 2, 3인 요소가 차례로 있을 때의 결과입니다.

| \`items\`의 key | \`syncList\`가 하는 일 |
| --- | --- |
| 9, 1, 2, 3 | 9의 요소만 새로 만들어 맨 앞에 넣습니다. |
| 1, 3 | 2의 요소만 제거합니다. |
| 1, 2, 3 | 요소를 만들거나 옮기거나 제거하지 않습니다. |

요소만 보아서는 어느 항목의 요소인지 알 수 없습니다. 새 요소를 만들 때 \`el.dataset.key\`에 key를 저장해 두십시오. \`dataset\`은 요소의 \`data-\` 속성을 읽고 쓰는 객체입니다.

완성한 뒤 메모 칸에 문자열을 입력하고 "맨 앞에 추가"와 "거꾸로"를 눌러, 메모가 같은 항목의 줄에 남는지 확인하십시오.
`,
    starter: js`
function syncList(parent, items, { key, create, update }) {
  // TODO: 아래 줄은 요소를 모두 새로 만듭니다. key가 같은 요소는 다시
  // 사용하고, 필요한 요소만 만들고 옮기고 제거하도록 고치십시오.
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

test("새 목록의 순서대로 표시한다", () => {
  sync(1, 2, 3);
  equal(names(), ["항목1", "항목2", "항목3"]);
  sync(3, 1, 4, 2);
  equal(names(), ["항목3", "항목1", "항목4", "항목2"], "목록을 1, 2, 3에서 3, 1, 4, 2로 바꾼 뒤의 자식 요소입니다.");
  sync();
  equal(names(), [], "항목이 없는 목록으로 바꾼 뒤의 자식 요소입니다. 모두 제거되어야 합니다.");
});

test("key가 같은 요소를 다시 사용한다", () => {
  sync(1, 2, 3);
  const [first, second, third] = list.children;
  made = 0;
  sync(9, 1, 2, 3);
  equal(made, 1, "맨 앞에 항목 하나를 추가했을 때 create로 새로 만든 요소의 수입니다.");
  ok(list.children[1] === first && list.children[2] === second && list.children[3] === third, "기존 항목의 요소가 새 요소로 바뀌었습니다. key가 같으면 이전 요소를 그대로 사용해야 합니다.");
});

test("항목의 내용이 바뀌면 update로 고친다", () => {
  sync(1, 2);
  const first = list.children[0];
  sync({ id: 1, name: "이름을 바꿈" }, 2);
  equal(names(), ["이름을 바꿈", "항목2"]);
  ok(list.children[0] === first, "이름만 바꾸었는데 요소가 새로 만들어졌습니다. key가 같으면 이전 요소를 그대로 사용해야 합니다.");
});

test("새 목록에 없는 항목의 요소만 제거한다", () => {
  sync(1, 2, 3);
  const [first, , third] = list.children;
  sync(1, 3);
  equal(names(), ["항목1", "항목3"]);
  ok(list.children[0] === first && list.children[1] === third, "남은 항목의 요소가 새 요소로 바뀌었습니다. 이전 요소를 그대로 사용해야 합니다.");
});

test("이미 알맞은 자리에 있는 요소는 다시 넣지 않는다", async () => {
  sync(1, 2, 3);
  equal((await watch(() => sync(1, 2, 3))).length, 0, "같은 목록으로 syncList를 다시 호출했을 때 자식 요소가 추가되거나 제거된 횟수입니다.");
  const records = await watch(() => sync(1, 2, 3, 4));
  equal(records.flatMap((r) => [...r.removedNodes]).length, 0, "끝에 항목 하나를 추가했을 때 제거된 요소의 수입니다. 같은 자리에 다시 넣은 요소도 제거된 것으로 셉니다.");
});

test("화면: 입력한 메모가 같은 항목의 줄에 남는다", async () => {
  await type("#foods li:nth-child(1) input", "저지방");
  await click("#front");
  equal($$("#foods li").map((li) => [text(li.querySelector("span")), li.querySelector("input").value]), [["새것 4", ""], ["우유", "저지방"], ["빵", ""], ["달걀", ""]], "맨 앞에 추가 버튼을 누른 뒤 각 줄의 [이름, 메모]입니다.");
  await click("#reverse");
  equal($$("#foods li input").map((el) => el.value), ["", "", "저지방", ""], "거꾸로 버튼을 누른 뒤 첫째 줄부터 읽은 메모입니다.");
});
`,
    hints: [
      "본문의 네 단계를 차례로 코드로 옮깁니다. 이전 요소를 `Map`에 저장하고, `items`에 없는 요소를 제거합니다. 그다음 `items`를 차례로 처리하면서 요소를 찾거나 만들고, 자리가 다르면 넣습니다. 먼저 `create(item)`으로 만든 요소의 `el.dataset.key`에 key를 저장하는 코드부터 작성하십시오. 이 값이 있어야 다음에 `syncList`를 호출했을 때 이전 요소를 key로 찾을 수 있습니다.",
      "틀리기 쉬운 점은 세 가지입니다. 첫째, `dataset`에 저장한 값은 문자열이 됩니다. `Map`에서 찾을 때도 `String(key(item))`으로 바꾼 값을 쓰십시오. 둘째, `parent.children`은 요소를 제거하면 바로 줄어듭니다. 반복하면서 제거할 때는 `[...parent.children]`으로 배열에 복사한 뒤 반복하십시오. 셋째, 필요 없는 요소를 먼저 제거해야 합니다. 그러면 남은 요소의 자리가 맞아 옮기는 횟수가 줄어듭니다.",
      "새 목록의 key는 `const wanted = new Set(items.map((item) => String(key(item))));`로 모읍니다. `Set`은 중복 없이 값을 저장하는 객체이고, `wanted.has(값)`은 그 값이 있는지 확인합니다. 자리는 `items.forEach((item, i) => { … })` 안에서 맞춥니다. `const now = parent.children[i] ?? null;`은 지금 그 자리에 있는 요소를 읽고, 요소가 없으면 `null`을 저장합니다. `if (now !== el) parent.insertBefore(el, now);`는 자리가 다를 때만 요소를 넣습니다.",
    ],
    solution: js`
function syncList(parent, items, { key, create, update }) {
  // 새 목록에 있는 key를 모읍니다. dataset의 값은 문자열이므로
  // key도 문자열로 바꿉니다.
  const wanted = new Set(items.map((item) => String(key(item))));
  // 계속 쓸 요소는 Map에 저장하고, 새 목록에 없는 요소는 제거합니다.
  const old = new Map();
  for (const el of [...parent.children]) {
    if (wanted.has(el.dataset.key)) old.set(el.dataset.key, el);
    else el.remove();
  }

  // 새 목록의 순서대로 요소를 찾거나 만들고, 자리가 다를 때만 넣습니다.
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
