import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "빠진 값이 있는 응답 읽기",
    prompt: md`
서버의 응답에서 회원 카드에 쓸 값을 꺼냅니다. 응답은 다음 모양이지만, \`user\`를 뺀 **어느 값이든 없거나 \`null\`일 수 있습니다**.

\`{ user: { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] } }\`

- \`toCard(response)\`: \`{ name, city, firstTag, moreTags }\`를 돌려줍니다.
  - \`name\`이 없으면 \`"이름 없음"\`, \`city\`가 없으면 \`"지역 없음"\`, 태그가 없으면 \`firstTag\`는 \`null\`입니다.
  - \`moreTags\`는 첫 태그를 뺀 나머지의 수입니다. 위의 예에서는 \`2\`입니다.
- \`rotate(list)\`: 첫 항목을 맨 뒤로 옮긴 **새 배열**을 돌려줍니다. 빈 배열이면 빈 배열입니다.
`,
    starter: js`
function toCard(response) {
  // TODO: 없거나 null인 값을 생각하며 꺼냅니다.
  const { name, address: { city }, tags: [firstTag, ...others] } = response.user;
  return { name, city, firstTag, moreTags: others.length };
}

function rotate(list) {
  // TODO: 첫 항목과 나머지로 나눕니다.
  return list;
}

const full = { user: { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] } };
console.log(toCard(full));
console.log(rotate([1, 2, 3]));
`,
    tests: js`
test("toCard: 모두 있는 응답", () => {
  equal(toCard({ user: { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] } }), { name: "하나", city: "부산", firstTag: "새 회원", moreTags: 2 });
});

const EMPTY = { name: "이름 없음", city: "지역 없음", firstTag: null, moreTags: 0 };

test("toCard: 값이 없는 응답", () => {
  equal(toCard({ user: {} }), EMPTY);
  equal(toCard({ user: { address: {}, tags: [] } }), EMPTY, "address와 tags가 비어 있는 응답입니다.");
});

test("toCard: 값이 null인 응답", () => {
  equal(toCard({ user: { name: null, address: null, tags: null } }), EMPTY);
  equal(toCard({ user: { name: "두리", address: { city: null }, tags: ["학생"] } }), { name: "두리", city: "지역 없음", firstTag: "학생", moreTags: 0 }, "address는 있고 city만 null입니다.");
});

test("toCard: 원본은 그대로다", () => {
  const response = { user: { name: "하나", tags: ["가", "나"] } };
  toCard(response);
  equal(response, { user: { name: "하나", tags: ["가", "나"] } });
});

test("rotate: 첫 항목이 맨 뒤로 간다", () => {
  equal([rotate([1, 2, 3]), rotate(["가"]), rotate([])], [[2, 3, 1], ["가"], []]);
});

test("rotate: 원본을 바꾸지 않는다", () => {
  const list = [1, 2, 3];
  const next = rotate(list);
  equal(list, [1, 2, 3]);
  ok(next !== list, "같은 배열을 그대로 돌려주었습니다.");
});
`,
    hints: [
      "기본값은 `undefined`일 때만 쓰입니다. `null`까지 바꾸려면 꺼내기 전이나 꺼낸 뒤에 `??`를 씁니다.",
      "안쪽을 한 줄에서 꺼내지 말고 나눕니다. `address ?? {}`에서 `city`를, `tags ?? []`에서 첫 태그와 나머지를 꺼냅니다. `rotate`는 빈 배열에서 `undefined`가 하나 들어가지 않는지 확인합니다.",
      "`const { name, address, tags } = response.user; const { city } = address ?? {}; const [firstTag, ...others] = tags ?? [];`로 꺼내고, 돌려줄 때 `name ?? \"이름 없음\"`처럼 채웁니다. `rotate`는 `[...list.slice(1), ...list.slice(0, 1)]`입니다.",
    ],
    solution: js`
function toCard(response) {
  const { name, address, tags } = response.user;
  const { city } = address ?? {};
  const [firstTag, ...others] = tags ?? [];
  return {
    name: name ?? "이름 없음",
    city: city ?? "지역 없음",
    firstTag: firstTag ?? null,
    moreTags: others.length,
  };
}

function rotate(list) {
  if (list.length === 0) return [];
  const [first, ...rest] = list;
  return [...rest, first];
}

const full = { user: { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] } };
console.log(toCard(full));
console.log(rotate([1, 2, 3]));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "설정 합치고 빼기",
    prompt: md`
앱의 설정을 만들고 바꿉니다. 모든 함수는 **새 객체**를 돌려주고 받은 객체는 바꾸지 않습니다.

- \`createSettings(options)\`: 생략한 값을 기본값으로 채웁니다. 기본값은 \`{ theme: "light", size: 16, notify: { email: true, sms: false } }\`입니다. 인자 없이 불러도 됩니다.
- \`updateSettings(settings, patch)\`: \`patch\`에 있는 값만 바꿉니다. \`notify\`는 안쪽까지 합칩니다. 값이 \`undefined\`인 속성은 없는 것으로 봅니다.
- \`omit(object, ...keys)\`: \`keys\`에 적은 이름을 뺀 객체를 돌려줍니다.
`,
    starter: js`
function createSettings(options) {
  // TODO: 구조 분해의 기본값을 씁니다.
  return { theme: "light", size: 16, notify: { email: true, sms: false } };
}

function updateSettings(settings, patch) {
  // TODO: notify의 안쪽까지 합치고, undefined는 건너뜁니다.
  return { ...settings, ...patch };
}

function omit(object, ...keys) {
  // TODO: 이름이 keys에 없는 속성만 모읍니다.
  return object;
}

const mine = createSettings({ size: 18 });
console.log(mine);
console.log(updateSettings(mine, { notify: { sms: true } }));
console.log(omit({ id: 7, name: "하나", password: "비밀" }, "password"));
`,
    tests: js`
const BASE = { theme: "light", size: 16, notify: { email: true, sms: false } };
const freeze = (o) => Object.freeze({ ...o, notify: Object.freeze({ ...o.notify }) });

test("createSettings: 빠진 값을 기본값으로 채운다", () => {
  equal([createSettings(), createSettings({}), createSettings({ size: 18 })], [BASE, BASE, { ...BASE, size: 18 }]);
});

test("createSettings: notify의 일부만 적어도 된다", () => {
  equal(createSettings({ theme: "dark", notify: { email: false } }), { theme: "dark", size: 16, notify: { email: false, sms: false } });
});

test("createSettings: 부를 때마다 새 객체다", () => {
  const a = createSettings(), b = createSettings();
  a.notify.sms = true;
  equal(b.notify.sms, false, "한 설정을 바꿨는데 다른 설정도 바뀌었습니다.");
});

test("updateSettings: 있는 값만 바꾼다", () => {
  equal(updateSettings(freeze(BASE), { size: 20 }), { ...BASE, size: 20 });
  equal(updateSettings(freeze(BASE), {}), BASE, "바꿀 것이 없는 경우입니다.");
});

test("updateSettings: notify는 안쪽까지 합친다", () => {
  equal(updateSettings(freeze(BASE), { notify: { sms: true } }), { ...BASE, notify: { email: true, sms: true } });
});

test("updateSettings: undefined는 앞의 값을 지우지 않는다", () => {
  equal(updateSettings(freeze(BASE), { theme: undefined, size: 0, notify: { email: undefined, sms: true } }), { theme: "light", size: 0, notify: { email: true, sms: true } }, "size의 0은 값이므로 바꿉니다.");
});

test("omit: 적은 이름을 모두 뺀다", () => {
  const account = Object.freeze({ id: 7, name: "하나", password: "비밀", token: null });
  equal([omit(account, "password"), omit(account, "password", "token", "없는 이름"), omit(account)], [{ id: 7, name: "하나", token: null }, { id: 7, name: "하나" }, { ...account }]);
  ok(omit(account) !== account, "뺄 것이 없어도 새 객체를 돌려줍니다.");
});
`,
    hints: [
      "`undefined`를 건너뛰는 일은 세 곳에서 되풀이됩니다. `undefined`가 아닌 속성만 남기는 함수를 하나 만들면 짧아집니다.",
      "`createSettings`의 인자는 `{ theme = \"light\", size = 16, notify: { email = true, sms = false } = {} } = {}`로 받습니다. 기본값으로 쓸 객체를 함수 밖에 두고 그대로 돌려주면 여러 설정이 같은 객체를 가리킵니다.",
      "`Object.fromEntries(Object.entries(object ?? {}).filter(([, value]) => value !== undefined))`로 `undefined`를 뺍니다. 합칠 때 `notify`를 마지막에 적습니다. `omit`은 같은 방법으로 `!keys.includes(key)`인 것만 남깁니다.",
    ],
    solution: js`
const pickBy = (object, keep) => Object.fromEntries(Object.entries(object ?? {}).filter(([key, value]) => keep(key, value)));
const defined = (object) => pickBy(object, (key, value) => value !== undefined);

function createSettings({ theme = "light", size = 16, notify: { email = true, sms = false } = {} } = {}) {
  return { theme, size, notify: { email, sms } };
}

function updateSettings(settings, patch) {
  return { ...settings, ...defined(patch), notify: { ...settings.notify, ...defined(patch.notify) } };
}

function omit(object, ...keys) {
  return pickBy(object, (key) => !keys.includes(key));
}

const mine = createSettings({ size: 18 });
console.log(mine);
console.log(updateSettings(mine, { notify: { sms: true } }));
console.log(omit({ id: 7, name: "하나", password: "비밀" }, "password"));
`,
  },
]);
