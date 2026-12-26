import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "값이 없거나 null인 응답 읽기",
    prompt: md`
서버가 보낸 회원 정보에서 화면에 표시할 값을 읽는 함수와, 배열의 첫 원소를 맨 뒤로 옮기는 함수를 완성합니다.

\`toCard(response)\`는 회원 카드에 표시할 값을 정리합니다.

- **전달받는 값**: 서버가 보낸 객체 \`response\`. \`user\`는 반드시 있지만, 그 안의 값은 **어느 것이든 없거나 \`null\`일 수 있습니다**.
- **반환하는 값**: 속성 \`name\`, \`city\`, \`firstTag\`, \`moreTags\`가 있는 객체

값이 모두 있는 \`response\`는 다음과 같습니다.

\`{ user: { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] } }\`

1. \`name\`이 없거나 \`null\`이면 \`"이름 없음"\`을 씁니다.
2. \`address\`나 그 안의 \`city\`가 없거나 \`null\`이면 \`city\`는 \`"지역 없음"\`입니다.
3. \`firstTag\`는 \`tags\`의 첫 원소입니다. 태그가 없으면 \`null\`입니다.
4. \`moreTags\`는 첫 태그를 제외한 태그의 개수입니다. 태그가 없으면 \`0\`입니다.

위의 \`response\`를 전달하면 \`{ name: "하나", city: "부산", firstTag: "새 회원", moreTags: 2 }\`를 반환합니다.

\`rotate(list)\`는 배열 \`list\`를 전달받아 첫 원소를 맨 뒤로 옮긴 **새 배열**을 반환합니다. \`list\`는 바꾸지 않습니다. 예: \`rotate([1, 2, 3])\`은 \`[2, 3, 1]\`이고, 빈 배열을 전달하면 빈 배열을 반환합니다.
`,
    starter: js`
function toCard(response) {
  // TODO: address, tags와 그 안의 값이 없거나 null인 경우를 처리합니다.
  const { name, address: { city }, tags: [firstTag, ...others] } = response.user;
  return { name, city, firstTag, moreTags: others.length };
}

function rotate(list) {
  // TODO: 첫 원소와 나머지 원소로 나누어 새 배열을 만듭니다.
  return list;
}

const full = { user: { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] } };
console.log(toCard(full));
console.log(rotate([1, 2, 3]));
`,
    tests: js`
test("toCard: 값이 모두 있는 응답", () => {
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

test("rotate: 첫 원소를 맨 뒤로 옮긴다", () => {
  equal([rotate([1, 2, 3]), rotate(["가"]), rotate([])], [[2, 3, 1], ["가"], []]);
});

test("rotate: 원본을 바꾸지 않는다", () => {
  const list = [1, 2, 3];
  const next = rotate(list);
  equal(list, [1, 2, 3]);
  ok(next !== list, "전달받은 배열을 그대로 반환했습니다. 새 배열을 만들어 반환해야 합니다.");
});
`,
    hints: [
      "먼저 `response.user`에서 `name`, `address`, `tags`만 변수에 대입합니다. 구조 분해의 기본값은 `undefined`일 때만 쓰이므로 `null`은 처리하지 못합니다. 대입한 값에 `??`를 써서 없거나 `null`인 경우를 처리합니다.",
      "안쪽의 값은 다음 문장에서 따로 읽습니다. `address ?? {}`에서 `city`를, `tags ?? []`에서 첫 태그와 나머지 태그를 대입합니다. `rotate`에서 빈 배열을 나누면 첫 원소가 `undefined`입니다. 결과가 `[undefined]`가 되지 않도록 빈 배열인지 먼저 확인합니다.",
      "`const { name, address, tags } = response.user;`로 바깥쪽 값을 대입합니다. `const { city } = address ?? {};`로 지역을, `const [firstTag, ...others] = tags ?? [];`로 태그를 읽습니다. 반환할 객체에는 `name: name ?? \"이름 없음\"`, `city: city ?? \"지역 없음\"`, `firstTag: firstTag ?? null`, `moreTags: others.length`를 씁니다. `rotate`는 빈 배열이면 `[]`를 반환합니다. 아니면 `const [first, ...rest] = list;`로 나누고 `[...rest, first]`를 반환합니다.",
    ],
    solution: js`
function toCard(response) {
  const { name, address, tags } = response.user;
  const { city } = address ?? {};              // 없거나 null이면 빈 객체에서 읽습니다.
  const [firstTag, ...others] = tags ?? [];    // 없거나 null이면 빈 배열을 나눕니다.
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
    title: "설정을 합치고 속성 제외하기",
    prompt: md`
앱의 설정 객체를 만들고, 일부를 바꾸고, 필요 없는 속성을 제외하는 함수 세 개를 완성합니다. 모든 함수는 **새 객체**를 반환하고, 전달받은 객체는 바꾸지 않습니다.

\`createSettings(options)\`는 생략한 값을 기본값으로 채운 설정을 만듭니다.

- **전달받는 값**: 기본값과 다르게 정할 값만 있는 객체 \`options\`. 인자 없이 호출할 수도 있습니다.
- **반환하는 값**: 속성 \`theme\`, \`size\`, \`notify\`가 모두 있는 설정 객체

1. 기본값은 \`{ theme: "light", size: 16, notify: { email: true, sms: false } }\`입니다.
2. \`notify\`의 일부만 전달하면 \`notify\`의 나머지 속성도 기본값으로 채웁니다.

예: \`createSettings({ size: 18 })\`은 \`{ theme: "light", size: 18, notify: { email: true, sms: false } }\`를 반환합니다.

\`updateSettings(settings, patch)\`는 설정의 일부를 바꿉니다.

- **전달받는 값**: 지금의 설정 \`settings\`와 바꿀 값만 있는 객체 \`patch\`
- **반환하는 값**: \`patch\`의 값을 적용한 설정 객체

1. \`patch\`에 있는 속성만 바꿉니다.
2. \`notify\`는 안쪽 객체의 속성까지 합칩니다. \`patch\`에 \`notify\`가 없으면 그대로 둡니다.
3. 값이 \`undefined\`인 속성은 \`patch\`에 없는 것으로 취급합니다. \`patch.notify\` 안의 속성도 같습니다.

예: 위의 기본값에 \`{ notify: { sms: true } }\`를 적용하면 \`notify\`는 \`{ email: true, sms: true }\`가 됩니다.

\`omit(object, ...keys)\`는 객체에서 일부 속성을 제외합니다.

- **전달받는 값**: 객체 \`object\`와 제외할 속성의 이름. 이름은 여러 개를 전달할 수 있고, 배열 \`keys\`로 전달받습니다.
- **반환하는 값**: \`keys\`에 있는 이름의 속성을 제외한 객체

예: \`omit({ id: 7, name: "하나", password: "비밀" }, "password")\`는 \`{ id: 7, name: "하나" }\`를 반환합니다.
`,
    starter: js`
function createSettings(options) {
  // TODO: 매개변수를 구조 분해하고 속성마다 기본값을 정합니다.
  return { theme: "light", size: 16, notify: { email: true, sms: false } };
}

function updateSettings(settings, patch) {
  // TODO: 값이 undefined인 속성을 제외하고, notify는 안쪽 객체까지 합칩니다.
  return { ...settings, ...patch };
}

function omit(object, ...keys) {
  // TODO: 이름이 keys에 없는 속성만 남긴 새 객체를 만듭니다.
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

test("createSettings: notify의 일부만 전달해도 나머지를 기본값으로 채운다", () => {
  equal(createSettings({ theme: "dark", notify: { email: false } }), { theme: "dark", size: 16, notify: { email: false, sms: false } });
});

test("createSettings: 호출할 때마다 새 객체를 만든다", () => {
  const a = createSettings(), b = createSettings();
  a.notify.sms = true;
  equal(b.notify.sms, false, "한 설정을 바꿨는데 다른 설정도 바뀌었습니다.");
});

test("updateSettings: 있는 값만 바꾼다", () => {
  equal(updateSettings(freeze(BASE), { size: 20 }), { ...BASE, size: 20 });
  equal(updateSettings(freeze(BASE), {}), BASE, "바꿀 속성이 없는 경우입니다.");
});

test("updateSettings: notify는 안쪽까지 합친다", () => {
  equal(updateSettings(freeze(BASE), { notify: { sms: true } }), { ...BASE, notify: { email: true, sms: true } });
});

test("updateSettings: undefined는 앞의 값을 지우지 않는다", () => {
  equal(updateSettings(freeze(BASE), { theme: undefined, size: 0, notify: { email: undefined, sms: true } }), { theme: "light", size: 0, notify: { email: true, sms: true } }, "size의 0은 값이 있는 것이므로 적용해야 합니다.");
});

test("omit: 전달한 이름의 속성을 모두 제외한다", () => {
  const account = Object.freeze({ id: 7, name: "하나", password: "비밀", token: null });
  equal([omit(account, "password"), omit(account, "password", "token", "없는 이름"), omit(account)], [{ id: 7, name: "하나", token: null }, { id: 7, name: "하나" }, { ...account }]);
  ok(omit(account) !== account, "제외할 속성이 없어도 새 객체를 반환해야 합니다.");
});
`,
    hints: [
      "`createSettings`부터 완성합니다. 본문의 `openDialog`처럼 매개변수를 구조 분해하고 속성마다 기본값을 정합니다. `updateSettings`는 `patch`에서 값이 `undefined`인 속성을 먼저 제외하고 전개 구문으로 합칩니다. `omit`도 조건에 맞는 속성만 남기는 작업이므로 같은 방법을 쓸 수 있습니다.",
      "안쪽 객체에도 기본값이 필요하므로 `notify: { email = true, sms = false } = {}`로 씁니다. 기본값 객체를 함수 밖에 두고 그대로 반환하면 여러 설정이 같은 객체를 참조합니다. 속성을 조건으로 남기려면 `Object.entries(object)`로 `[이름, 값]` 배열의 목록을 만들어 `filter`를 씁니다. `Object.fromEntries(목록)`은 그 목록을 다시 객체로 바꿉니다.",
      "`createSettings`의 매개변수는 `{ theme = \"light\", size = 16, notify: { email = true, sms = false } = {} } = {}`이고, 반환값은 `{ theme, size, notify: { email, sms } }`입니다.\n\n값이 `undefined`인 속성을 제외하는 함수를 따로 만듭니다. `const defined = (object) => Object.fromEntries(Object.entries(object ?? {}).filter(([key, value]) => value !== undefined));`입니다. `object ?? {}`는 `patch`에 `notify`가 없을 때 빈 객체를 대신 씁니다. `updateSettings`는 `{ ...settings, ...defined(patch), notify: { ...settings.notify, ...defined(patch.notify) } }`를 반환합니다.\n\n`omit`은 `Object.entries(object)`에서 `!keys.includes(key)`가 참인 속성만 `filter`로 남기고, `Object.fromEntries`로 다시 객체를 만듭니다.",
    ],
    solution: js`
// keep(이름, 값)이 참인 속성만 남긴 새 객체를 만듭니다.
const pickBy = (object, keep) => Object.fromEntries(Object.entries(object ?? {}).filter(([key, value]) => keep(key, value)));
// 값이 undefined인 속성을 제외합니다.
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
