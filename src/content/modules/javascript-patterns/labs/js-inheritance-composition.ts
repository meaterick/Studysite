import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "오류의 종류를 구분하는 클래스",
    prompt: md`
서버는 사용자의 요청을 받아 결과를 응답으로 보내는 프로그램입니다. 서버에서 발생하는 오류를 클래스로 구분하고, 오류의 종류에 맞는 응답 객체를 만드는 코드를 완성합니다.

**작성할 클래스**

1. \`AppError(message, options)\`: \`Error\`를 상속합니다. \`name\`에는 \`new\`와 함께 호출한 클래스의 이름을 저장합니다. \`new AppError(message, { cause })\`로 만들면 원래 오류가 \`cause\`에 저장되어야 합니다.
2. \`ValidationError(field, message)\`: \`AppError\`를 상속하며, 입력한 값이 잘못된 오류를 나타냅니다. 잘못된 입력 항목의 이름을 \`field\`에 저장합니다.
3. \`NotFoundError(what)\`: \`AppError\`를 상속하며, 대상을 찾지 못한 오류를 나타냅니다. \`what\`이 \`"3번 글"\`이면 \`message\`는 \`"3번 글: 찾을 수 없습니다."\`입니다.

**작성할 함수**

1. \`toResponse(error)\`: 오류를 전달받아 아래 표의 객체를 반환합니다.
2. \`parseConfig(text)\`: JSON 형식의 문자열을 전달받아 변환한 값을 반환합니다. 변환하지 못하면 메시지가 \`"설정을 읽지 못했습니다."\`인 \`AppError\`를 던지고, 원래 오류를 \`cause\`에 저장합니다.

\`status\`는 처리 결과를 나타내는 번호입니다. 400은 잘못된 요청, 404는 대상이 없음, 500은 서버의 오류를 뜻합니다. 표의 \`message\`와 \`field\`에는 오류 객체에 저장된 값을 사용합니다.

| 전달받은 오류 | 반환하는 객체 |
| --- | --- |
| \`ValidationError\` | \`{ status: 400, message, field }\` |
| \`NotFoundError\` | \`{ status: 404, message }\` |
| 그 밖의 \`AppError\` | \`{ status: 500, message }\` |
| 나머지 모든 값 | \`{ status: 500, message: "잠시 뒤 다시 시도하십시오." }\` |

\`AppError\`가 아닌 오류의 \`message\`에는 비밀번호 같은 내부 정보가 있을 수 있으므로 응답에 포함하지 않습니다.

**예**

| 호출 | 결과 |
| --- | --- |
| \`toResponse(new NotFoundError("3번 글"))\` | \`{ status: 404, message: "3번 글: 찾을 수 없습니다." }\` |
| \`toResponse(new TypeError("x"))\` | \`{ status: 500, message: "잠시 뒤 다시 시도하십시오." }\` |
| \`parseConfig('{ "size": 3 }')\` | \`{ size: 3 }\` |
| \`parseConfig("{")\` | \`cause\`에 \`SyntaxError\`가 저장된 \`AppError\`를 던집니다. |
`,
    starter: js`
class AppError extends Error {
  // TODO: message와 options를 부모의 생성자에 전달하고 name을 저장합니다.
}

// TODO: field와 message를 전달받는 생성자를 추가합니다.
class ValidationError extends AppError {}

// TODO: what을 전달받아 메시지를 만드는 생성자를 추가합니다.
class NotFoundError extends AppError {}

function toResponse(error) {
  // TODO: 자식 클래스부터 확인해 종류에 맞는 객체를 반환합니다.
  return { status: 500, message: error.message };
}

function parseConfig(text) {
  // TODO: 변환하지 못하면 원래 오류를 cause에 저장한 AppError를 던집니다.
  return JSON.parse(text);
}

console.log(toResponse(new NotFoundError("3번 글")));
console.log(toResponse(new ValidationError("email", "이메일 주소의 형식이 올바르지 않습니다.")));
`,
    tests: js`
test("AppError: name, message, cause를 저장한다", () => {
  const cause = new Error("원인"), error = new AppError("안내", { cause });
  equal([error.name, error.message, error.cause === cause, error instanceof Error, String(error)], ["AppError", "안내", true, true, "AppError: 안내"], "차례로 name, message, cause가 전달한 오류인지, Error의 인스턴스인지, String(error)의 결과입니다.");
});

test("ValidationError와 NotFoundError: 속성과 상속 관계", () => {
  const v = new ValidationError("email", "모양이 다릅니다."), n = new NotFoundError("3번 글");
  equal([v.name, v.field, v.message, n.name, n.message], ["ValidationError", "email", "모양이 다릅니다.", "NotFoundError", "3번 글: 찾을 수 없습니다."], "차례로 ValidationError의 name, field, message와 NotFoundError의 name, message입니다.");
  equal([v instanceof AppError, n instanceof AppError, v instanceof NotFoundError], [true, true, false], "차례로 ValidationError가 AppError의 인스턴스인지, NotFoundError가 AppError의 인스턴스인지, ValidationError가 NotFoundError의 인스턴스인지입니다.");
});

test("AppError를 상속한 새 클래스의 name은 그 클래스의 이름이다", () => {
  class PaymentError extends AppError {}
  equal(new PaymentError("결제 실패").name, "PaymentError");
});

test("toResponse: AppError와 그 자식 클래스의 오류", () => {
  equal(toResponse(new ValidationError("email", "모양이 다릅니다.")), { status: 400, message: "모양이 다릅니다.", field: "email" });
  equal(toResponse(new NotFoundError("3번 글")), { status: 404, message: "3번 글: 찾을 수 없습니다." });
  equal(toResponse(new AppError("설정을 읽지 못했습니다.")), { status: 500, message: "설정을 읽지 못했습니다." });
});

test("toResponse: 나머지 오류의 message는 응답에 포함하지 않는다", () => {
  const hidden = { status: 500, message: "잠시 뒤 다시 시도하십시오." };
  equal([toResponse(new Error("비밀번호 1234로 접속 실패")), toResponse(new TypeError("x")), toResponse("글"), toResponse(undefined)], [hidden, hidden, hidden, hidden], "차례로 Error, TypeError, 문자열, undefined를 전달한 경우입니다.");
});

test("parseConfig: 변환한 값을 반환한다", () => {
  equal([parseConfig('{ "size": 3 }'), parseConfig("[1]")], [{ size: 3 }, [1]]);
});

test("parseConfig: 변환하지 못하면 원래 오류를 cause에 저장한 AppError를 던진다", () => {
  let error = null;
  try { parseConfig("{"); } catch (e) { error = e; }
  ok(error !== null, "JSON 형식이 아닌 문자열을 전달했는데 오류를 던지지 않았습니다.");
  equal([error instanceof AppError, error.message, error.cause instanceof SyntaxError], [true, "설정을 읽지 못했습니다.", true], "차례로 AppError의 인스턴스인지, message, cause가 SyntaxError의 인스턴스인지입니다.");
});
`,
    hints: [
      "부모 클래스인 `AppError`의 생성자부터 작성합니다. `super(message, options)`를 호출하면 메시지와 원인이 저장됩니다. 그다음 `this.name`에 `new.target.name`을 저장하면 자식 클래스마다 이름을 다시 지정하지 않아도 됩니다. 이어서 두 자식 클래스, `toResponse`, `parseConfig`의 순서로 작성합니다.",
      "`toResponse`에서는 자식 클래스를 먼저 확인합니다. 자식 클래스의 인스턴스는 `instanceof AppError`도 `true`이므로, `AppError`를 먼저 확인하면 400과 404를 반환할 수 없습니다. 자식 클래스의 생성자에서는 `this`를 사용하기 전에 `super(…)`를 호출해야 합니다.",
      "`AppError`의 생성자는 매개변수 `message`와 `options`를 선언합니다. 먼저 `super(message, options);`를 실행하고, 이어서 `this.name = new.target.name;`을 실행합니다. `ValidationError`의 생성자는 `super(message);` 다음에 `this.field = field;`를 실행합니다. `NotFoundError`의 생성자는 `` super(`${what}: 찾을 수 없습니다.`); ``를 실행합니다. `parseConfig`는 `try`에서 `return JSON.parse(text);`를 실행합니다. `catch (cause)`에서는 `throw new AppError(\"설정을 읽지 못했습니다.\", { cause });`를 실행합니다.",
    ],
    solution: js`
class AppError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = new.target.name;
  }
}

class ValidationError extends AppError {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

class NotFoundError extends AppError {
  constructor(what) {
    super(\`\${what}: 찾을 수 없습니다.\`);
  }
}

function toResponse(error) {
  if (error instanceof ValidationError) return { status: 400, message: error.message, field: error.field };
  if (error instanceof NotFoundError) return { status: 404, message: error.message };
  if (error instanceof AppError) return { status: 500, message: error.message };
  return { status: 500, message: "잠시 뒤 다시 시도하십시오." };
}

function parseConfig(text) {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new AppError("설정을 읽지 못했습니다.", { cause });
  }
}

console.log(toResponse(new NotFoundError("3번 글")));
console.log(toResponse(new ValidationError("email", "이메일 주소의 형식이 올바르지 않습니다.")));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "저장소에 기능 추가하기",
    prompt: md`
저장소 객체를 감싸 기능을 추가하는 함수 두 개를 완성합니다. 저장소는 키와 값을 저장하는 객체로, 다음 세 메서드가 있습니다. 시작 코드의 \`memoryStore()\`가 이런 저장소를 만듭니다.

| 메서드 | 동작 |
| --- | --- |
| \`get(key)\` | 키에 저장된 값을 반환합니다. 없는 키이면 \`undefined\`를 반환합니다. |
| \`set(key, value)\` | 키에 값을 저장합니다. |
| \`remove(key)\` | 키와 값을 삭제합니다. |

두 함수는 모두 저장소 \`store\`를 전달받아 **같은 세 메서드를 가진 새 저장소**를 반환합니다.

**\`withPrefix(store, prefix)\`**: 키 앞에 문자열을 붙이는 기능을 추가합니다.

1. 세 메서드는 모두 키 앞에 \`prefix\`를 붙여 \`store\`의 같은 메서드를 호출합니다.
2. 예를 들어 \`prefix\`가 \`"cart:"\`이면 키 \`"컵"\`은 \`store\`에 \`"cart:컵"\`으로 저장됩니다. 여러 기능이 저장소 하나를 함께 사용해도 키가 겹치지 않습니다.

**\`withExpiry(store, ms, now)\`**: 일정한 시간이 지난 값을 삭제하는 기능을 추가합니다. \`ms\`는 값의 유효 시간이고 단위는 밀리초입니다. \`now\`는 현재 시각을 밀리초 단위의 수로 반환하는 함수입니다.

1. \`set\`으로 저장한 뒤 \`ms\`밀리초 이상 지난 값은 만료된 것으로 처리합니다. 정확히 \`ms\`밀리초가 지난 시점도 만료입니다.
2. 만료된 값을 \`get\`으로 읽으면 \`store\`에서 삭제하고 \`undefined\`를 반환합니다.
3. 같은 키에 다시 \`set\`을 호출하면 그 시점부터 유효 시간을 새로 계산합니다.
4. \`0\`, 빈 문자열, \`null\`도 저장된 값으로 취급합니다.

두 함수는 어떤 순서로든 함께 적용할 수 있어야 합니다. 다음은 \`ms\`가 1000이고, 시각이 0일 때 \`set("컵", 2)\`를 호출한 저장소의 예입니다.

| 현재 시각 | \`get("컵")\`의 결과 | 이유 |
| --- | --- | --- |
| 999 | \`2\` | 1,000밀리초가 지나지 않았습니다. |
| 1000 | \`undefined\` | 1,000밀리초가 지나 만료되었으므로 \`store\`에서도 삭제합니다. |
`,
    starter: js`
function memoryStore() {
  const data = new Map();
  return {
    get: (key) => data.get(key),
    set: (key, value) => { data.set(key, value); },
    remove: (key) => { data.delete(key); },
    // 저장된 키의 배열. 채점과 확인에만 사용합니다
    keys: () => [...data.keys()],
  };
}

function withPrefix(store, prefix) {
  // TODO: 키 앞에 prefix를 붙여 store의 메서드를
  // 호출하는 객체를 반환합니다.
  return store;
}

function withExpiry(store, ms, now) {
  // TODO: 값과 만료 시각을 함께 저장하고, 읽을 때 만료되었는지 확인합니다.
  return store;
}

const base = memoryStore();
let time = 0;
const cart = withExpiry(withPrefix(base, "cart:"), 1000, () => time);
cart.set("컵", 2);
console.log(base.keys(), cart.get("컵"));
time = 1000;
console.log(cart.get("컵"), base.keys());
`,
    tests: js`
test("withPrefix: 키 앞에 prefix를 붙여 저장한다", () => {
  const base = memoryStore(), cart = withPrefix(base, "cart:");
  cart.set("컵", 2);
  equal([base.keys(), cart.get("컵"), base.get("컵")], [["cart:컵"], 2, undefined], "차례로 원래 저장소의 키 목록, 새 저장소에서 읽은 값, 원래 저장소에서 같은 키로 읽은 값입니다.");
});

test("withPrefix: prefix가 다르면 같은 키도 따로 저장된다", () => {
  const base = memoryStore(), a = withPrefix(base, "a:"), b = withPrefix(base, "b:");
  a.set("x", 1); b.set("x", 2); a.remove("x");
  equal([a.get("x"), b.get("x"), base.keys()], [undefined, 2, ["b:x"]], "차례로 삭제한 키를 읽은 값, prefix가 다른 저장소에서 읽은 값, 원래 저장소의 키 목록입니다.");
});

test("withExpiry: 만료된 값은 undefined이고 저장소에서도 삭제된다", () => {
  let time = 100;
  const base = memoryStore(), store = withExpiry(base, 1000, () => time);
  store.set("x", "값");
  time = 1099;
  equal(store.get("x"), "값", "저장한 뒤 999밀리초가 지난 시점이므로 아직 만료되지 않았습니다.");
  time = 1100;
  equal([store.get("x"), base.keys()], [undefined, []], "저장한 뒤 1,000밀리초가 지난 시점이므로 만료되었습니다. 차례로 읽은 값과 저장소의 키 목록입니다.");
});

test("withExpiry: 다시 저장하면 유효 시간을 새로 계산한다", () => {
  let time = 0;
  const store = withExpiry(memoryStore(), 1000, () => time);
  store.set("x", 1); time = 900; store.set("x", 2); time = 1500;
  equal(store.get("x"), 2);
});

test("withExpiry: 0, 빈 문자열, null도 저장된 값으로 취급한다", () => {
  const store = withExpiry(memoryStore(), 1000, () => 0);
  store.set("영", 0); store.set("빈 글", ""); store.set("널", null);
  equal([store.get("영"), store.get("빈 글"), store.get("널"), store.get("없음")], [0, "", null, undefined]);
});

test("withExpiry: remove로 삭제할 수 있다", () => {
  const base = memoryStore(), store = withExpiry(base, 1000, () => 0);
  store.set("x", 1); store.remove("x");
  equal([store.get("x"), base.keys()], [undefined, []]);
});

test("withPrefix와 withExpiry를 어떤 순서로 적용해도 결과가 같다", () => {
  for (const order of ["withExpiry를 나중에 적용", "withPrefix를 나중에 적용"]) {
    let time = 0;
    const base = memoryStore();
    const store = order === "withExpiry를 나중에 적용" ? withExpiry(withPrefix(base, "p:"), 10, () => time) : withPrefix(withExpiry(base, 10, () => time), "p:");
    store.set("k", 7);
    equal([store.get("k"), base.keys()], [7, ["p:k"]], order + "한 경우입니다.");
    time = 10;
    equal([store.get("k"), base.keys()], [undefined, []], order + "한 경우, 유효 시간이 지난 뒤입니다.");
  }
});

test("withPrefix를 두 번 적용하면 prefix가 이어진다", () => {
  const base = memoryStore();
  withPrefix(withPrefix(base, "앱:"), "설정:").set("색", "파랑");
  equal(base.keys(), ["앱:설정:색"]);
});
`,
    hints: [
      "`withPrefix`부터 작성합니다. `get`, `set`, `remove`를 가진 객체를 반환하고, 각 메서드에서 `store`의 같은 메서드를 호출합니다. 이때 키로 `prefix + key`를 전달합니다. `withExpiry`도 세 메서드를 가진 객체를 반환하며, `set`에서 만료 시각을 계산하고 `get`에서 만료되었는지 확인합니다.",
      "`withExpiry`에서는 값과 만료 시각을 객체 `{ value, until }`로 묶어 `store`에 저장합니다. 만료 시각을 별도의 변수에 저장하면 `store`의 값과 어긋날 수 있습니다. 없는 키이면 `store.get`이 `undefined`를 반환하므로, `until`을 읽기 전에 먼저 확인합니다. `0`과 `null`도 값이므로 `if (!saved.value)`처럼 확인하지 않습니다.",
      "`withPrefix`의 `get`은 `(key) => store.get(prefix + key)`이며 나머지도 같은 방법으로 작성합니다. `withExpiry`의 `set`은 `store.set(key, { value, until: now() + ms })`를 실행합니다. `get`은 `const saved = store.get(key);`로 저장된 객체를 읽고, `saved`가 `undefined`이면 `undefined`를 반환합니다. 만료되었으면 `if (now() >= saved.until) { store.remove(key); return undefined; }`로 삭제합니다. 만료되지 않았으면 `saved.value`를 반환합니다. `remove`는 `store.remove(key)`를 실행합니다.",
    ],
    solution: js`
function memoryStore() {
  const data = new Map();
  return {
    get: (key) => data.get(key),
    set: (key, value) => { data.set(key, value); },
    remove: (key) => { data.delete(key); },
    // 저장된 키의 배열. 채점과 확인에만 사용합니다
    keys: () => [...data.keys()],
  };
}

function withPrefix(store, prefix) {
  return {
    get: (key) => store.get(prefix + key),
    set: (key, value) => store.set(prefix + key, value),
    remove: (key) => store.remove(prefix + key),
  };
}

function withExpiry(store, ms, now) {
  return {
    get(key) {
      const saved = store.get(key);
      if (saved === undefined) return undefined;
      if (now() >= saved.until) {
        store.remove(key);
        return undefined;
      }
      return saved.value;
    },
    set: (key, value) => store.set(key, { value, until: now() + ms }),
    remove: (key) => store.remove(key),
  };
}

const base = memoryStore();
let time = 0;
const cart = withExpiry(withPrefix(base, "cart:"), 1000, () => time);
cart.set("컵", 2);
console.log(base.keys(), cart.get("컵"));
time = 1000;
console.log(cart.get("컵"), base.keys());
`,
  },
]);
