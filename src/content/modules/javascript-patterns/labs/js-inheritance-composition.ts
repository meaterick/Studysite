import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "종류를 아는 오류",
    prompt: md`
서버의 코드가 던지는 오류를 클래스로 나누고, 사용자에게 보낼 응답으로 바꿉니다.

- \`AppError\`: \`Error\`를 상속합니다. \`name\`은 실제로 만든 클래스의 이름이고, \`new AppError(message, { cause })\`로 원인을 담을 수 있습니다.
- \`ValidationError(field, message)\`와 \`NotFoundError(what)\`는 \`AppError\`를 상속합니다. 앞의 것은 \`field\`를 담고, 뒤의 것의 안내는 \`"3번 글: 찾을 수 없습니다."\` 모양입니다.
- \`toResponse(error)\`: 아래 표대로 바꿉니다. 모르는 오류의 \`message\`는 사용자에게 보내지 않습니다.
- \`parseConfig(text)\`: JSON을 읽어 돌려줍니다. 읽지 못하면 \`AppError("설정을 읽지 못했습니다.")\`를 던지고 원래 오류를 \`cause\`에 담습니다.

| 오류 | 결과 |
| --- | --- |
| \`ValidationError\` | \`{ status: 400, message, field }\` |
| \`NotFoundError\` | \`{ status: 404, message }\` |
| 그 밖의 \`AppError\` | \`{ status: 500, message }\` |
| 나머지 모두 | \`{ status: 500, message: "잠시 뒤 다시 시도하십시오." }\` |
`,
    starter: js`
class AppError extends Error {
  // TODO: 이름과 원인을 담습니다.
}

class ValidationError extends AppError {}

class NotFoundError extends AppError {}

function toResponse(error) {
  // TODO: 좁은 종류부터 확인합니다.
  return { status: 500, message: error.message };
}

function parseConfig(text) {
  // TODO: 읽지 못하면 AppError로 바꿔 던집니다.
  return JSON.parse(text);
}

console.log(toResponse(new NotFoundError("3번 글")));
console.log(toResponse(new ValidationError("email", "주소의 모양이 다릅니다.")));
`,
    tests: js`
test("AppError: 이름, 안내, 원인", () => {
  const cause = new Error("원인"), error = new AppError("안내", { cause });
  equal([error.name, error.message, error.cause === cause, error instanceof Error, String(error)], ["AppError", "안내", true, true, "AppError: 안내"]);
});

test("자식의 이름과 관계", () => {
  const v = new ValidationError("email", "모양이 다릅니다."), n = new NotFoundError("3번 글");
  equal([v.name, v.field, v.message, n.name, n.message], ["ValidationError", "email", "모양이 다릅니다.", "NotFoundError", "3번 글: 찾을 수 없습니다."]);
  equal([v instanceof AppError, n instanceof AppError, v instanceof NotFoundError], [true, true, false], "차례로 v가 AppError인지, n이 AppError인지, v가 NotFoundError인지입니다.");
});

test("새로 상속한 클래스도 자기 이름을 가진다", () => {
  class PaymentError extends AppError {}
  equal(new PaymentError("결제 실패").name, "PaymentError");
});

test("toResponse: 아는 오류", () => {
  equal(toResponse(new ValidationError("email", "모양이 다릅니다.")), { status: 400, message: "모양이 다릅니다.", field: "email" });
  equal(toResponse(new NotFoundError("3번 글")), { status: 404, message: "3번 글: 찾을 수 없습니다." });
  equal(toResponse(new AppError("설정을 읽지 못했습니다.")), { status: 500, message: "설정을 읽지 못했습니다." });
});

test("toResponse: 모르는 오류의 안내는 숨긴다", () => {
  const hidden = { status: 500, message: "잠시 뒤 다시 시도하십시오." };
  equal([toResponse(new Error("비밀번호 1234로 접속 실패")), toResponse(new TypeError("x")), toResponse("글"), toResponse(undefined)], [hidden, hidden, hidden, hidden], "차례로 Error, TypeError, 글, undefined를 던진 경우입니다.");
});

test("parseConfig: 읽은 값을 돌려준다", () => {
  equal([parseConfig('{ "size": 3 }'), parseConfig("[1]")], [{ size: 3 }, [1]]);
});

test("parseConfig: 읽지 못하면 원인을 담아 던진다", () => {
  let error = null;
  try { parseConfig("{"); } catch (e) { error = e; }
  ok(error !== null, "읽을 수 없는 글인데 오류를 던지지 않았습니다.");
  equal([error instanceof AppError, error.message, error.cause instanceof SyntaxError], [true, "설정을 읽지 못했습니다.", true], "차례로 AppError인지, 안내, 원인이 SyntaxError인지입니다.");
});
`,
    hints: [
      "`AppError`의 생성자에서 이름을 정하면 자식마다 다시 적지 않아도 됩니다. 실제로 만든 클래스는 `new.target`입니다.",
      "`toResponse`는 자식부터 확인합니다. `AppError`를 먼저 확인하면 모든 자식이 거기에 걸립니다. 자식의 생성자에서는 `this`를 쓰기 전에 `super(…)`를 부릅니다.",
      "`constructor(message, options) { super(message, options); this.name = new.target.name; }`입니다. `ValidationError`는 `super(message); this.field = field;`, `NotFoundError`는 `` super(`${what}: 찾을 수 없습니다.`); ``입니다. `parseConfig`는 `catch (cause) { throw new AppError(\"설정을 읽지 못했습니다.\", { cause }); }`를 씁니다.",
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
console.log(toResponse(new ValidationError("email", "주소의 모양이 다릅니다.")));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "저장소에 기능 겹치기",
    prompt: md`
저장소는 \`get(key)\`, \`set(key, value)\`, \`remove(key)\`를 가진 객체입니다. 없는 키의 \`get\`은 \`undefined\`입니다. 아래 함수는 저장소를 받아 **같은 세 메서드를 가진 새 저장소**를 돌려줍니다.

- \`withPrefix(store, prefix)\`: 모든 키 앞에 \`prefix\`를 붙여 \`store\`에 맡깁니다. 여러 기능이 저장소 하나를 나누어 쓸 때 이름이 겹치지 않습니다.
- \`withExpiry(store, ms, now)\`: \`set\`한 지 \`ms\`밀리초가 지난 값은 없는 것으로 보고 \`store\`에서도 지웁니다. 꼭 \`ms\`밀리초가 된 때부터 지난 것입니다. \`now()\`는 지금 시각의 밀리초입니다. 다시 \`set\`하면 시간을 새로 셉니다.

두 함수는 어떤 순서로든 겹쳐 쓸 수 있어야 합니다.
`,
    starter: js`
function memoryStore() {
  const data = new Map();
  return {
    get: (key) => data.get(key),
    set: (key, value) => { data.set(key, value); },
    remove: (key) => { data.delete(key); },
    keys: () => [...data.keys()],      // 채점과 확인에만 씁니다
  };
}

function withPrefix(store, prefix) {
  // TODO: 키에 prefix를 붙여 맡깁니다.
  return store;
}

function withExpiry(store, ms, now) {
  // TODO: 값과 함께 사라질 때를 담습니다.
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
test("withPrefix: 키 앞에 이름을 붙인다", () => {
  const base = memoryStore(), cart = withPrefix(base, "cart:");
  cart.set("컵", 2);
  equal([base.keys(), cart.get("컵"), base.get("컵")], [["cart:컵"], 2, undefined], "차례로 실제 키, cart에서 읽은 값, 원래 저장소에서 읽은 값입니다.");
});

test("withPrefix: 이름이 다르면 섞이지 않는다", () => {
  const base = memoryStore(), a = withPrefix(base, "a:"), b = withPrefix(base, "b:");
  a.set("x", 1); b.set("x", 2); a.remove("x");
  equal([a.get("x"), b.get("x"), base.keys()], [undefined, 2, ["b:x"]]);
});

test("withExpiry: 시간이 지나면 사라진다", () => {
  let time = 100;
  const base = memoryStore(), store = withExpiry(base, 1000, () => time);
  store.set("x", "값");
  time = 1099;
  equal(store.get("x"), "값", "999밀리초가 지났습니다.");
  time = 1100;
  equal([store.get("x"), base.keys()], [undefined, []], "1,000밀리초가 됐습니다. 차례로 읽은 값과 저장소에 남은 키입니다.");
});

test("withExpiry: 다시 쓰면 시간을 새로 센다", () => {
  let time = 0;
  const store = withExpiry(memoryStore(), 1000, () => time);
  store.set("x", 1); time = 900; store.set("x", 2); time = 1500;
  equal(store.get("x"), 2);
});

test("withExpiry: 0, 빈 글, null도 값이다", () => {
  const store = withExpiry(memoryStore(), 1000, () => 0);
  store.set("영", 0); store.set("빈 글", ""); store.set("널", null);
  equal([store.get("영"), store.get("빈 글"), store.get("널"), store.get("없음")], [0, "", null, undefined]);
});

test("withExpiry: 지울 수 있다", () => {
  const base = memoryStore(), store = withExpiry(base, 1000, () => 0);
  store.set("x", 1); store.remove("x");
  equal([store.get("x"), base.keys()], [undefined, []]);
});

test("어떤 순서로 겹쳐도 된다", () => {
  for (const order of ["만료가 바깥", "이름이 바깥"]) {
    let time = 0;
    const base = memoryStore();
    const store = order === "만료가 바깥" ? withExpiry(withPrefix(base, "p:"), 10, () => time) : withPrefix(withExpiry(base, 10, () => time), "p:");
    store.set("k", 7);
    equal([store.get("k"), base.keys()], [7, ["p:k"]], order + "인 경우입니다.");
    time = 10;
    equal([store.get("k"), base.keys()], [undefined, []], order + "인 경우, 시간이 지난 뒤입니다.");
  }
});

test("같은 저장소를 두 겹의 이름으로", () => {
  const base = memoryStore();
  withPrefix(withPrefix(base, "앱:"), "설정:").set("색", "파랑");
  equal(base.keys(), ["앱:설정:색"]);
});
`,
    hints: [
      "두 함수 모두 `get`, `set`, `remove`를 가진 객체를 돌려줍니다. 안에서는 받은 `store`의 메서드만 부르고 자료에 직접 손대지 않습니다.",
      "만료할 때를 따로 두지 말고 값과 함께 `{ value, until }`로 저장하면 어떤 저장소에도 겹칠 수 있습니다. 없는 키이면 `store.get`이 `undefined`를 돌려줍니다.",
      "`withExpiry`의 `get`은 `const saved = store.get(key); if (saved === undefined) return undefined; if (now() >= saved.until) { store.remove(key); return undefined; } return saved.value;`이고, `set`은 `store.set(key, { value, until: now() + ms })`입니다.",
    ],
    solution: js`
function memoryStore() {
  const data = new Map();
  return {
    get: (key) => data.get(key),
    set: (key, value) => { data.set(key, value); },
    remove: (key) => { data.delete(key); },
    keys: () => [...data.keys()],      // 채점과 확인에만 씁니다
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
