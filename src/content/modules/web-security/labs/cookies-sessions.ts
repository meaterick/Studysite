import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "쿠키 헤더를 읽고 만드는 함수",
    prompt: md`
서버가 쿠키 헤더를 읽고 만들 때 사용하는 두 함수를 완성합니다.

### \`parseCookies(header)\`

브라우저가 보낸 \`Cookie\` 헤더의 문자열을 객체로 바꿉니다.

- **전달받는 값**: \`"sid=8f3c; theme=dark"\` 같은 문자열입니다. 요청에 쿠키가 없으면 \`undefined\`입니다.
- **반환하는 값**: 쿠키의 이름과 값을 저장한 객체입니다. 이 예에서는 \`{ sid: "8f3c", theme: "dark" }\`입니다.

1. 쿠키는 세미콜론으로 구분합니다. 세미콜론 뒤에 공백이 있을 수도, 없을 수도 있습니다.
2. 조각마다 **첫 번째** \`=\`의 앞을 이름, 뒤를 값으로 사용합니다. 값에도 \`=\`가 들어 있을 수 있습니다. \`=\`가 없는 조각은 건너뜁니다.
3. 값은 \`decodeURIComponent\`로 변환합니다. 변환할 수 없으면 원래 문자열을 그대로 사용합니다.
4. 같은 이름이 두 번 나오면 **먼저 나온 값**을 사용합니다.
5. \`header\`가 \`undefined\`이면 빈 객체를 반환합니다.

### \`serializeCookie(name, value, options)\`

서버가 보낼 \`Set-Cookie\` 헤더의 문자열을 만듭니다.

- **전달받는 값**: 쿠키의 이름 \`name\`, 값 \`value\`, 속성을 저장한 객체 \`options\`입니다. 속성을 전달하지 않으면 \`options\`는 빈 객체입니다.
- **반환하는 값**: \`"sid=8f3c; Max-Age=60; Path=/; HttpOnly"\` 같은 문자열입니다.

1. 이름에 영문자, 숫자, \`_\`, \`-\`, \`.\`이 아닌 문자가 있거나 이름이 비어 있으면 \`throw\`로 오류를 발생시킵니다.
2. 값은 \`encodeURIComponent\`로 변환합니다.
3. \`options\`에 있는 속성을 다음 표의 순서대로 \`; \` 뒤에 붙입니다. \`httpOnly\`와 \`secure\`는 \`true\`일 때만 붙입니다.
4. \`maxAge\`가 0이어도 \`Max-Age=0\`을 붙입니다. 브라우저에 저장된 쿠키를 삭제할 때 사용하는 값입니다.

| \`options\`의 속성 | 붙이는 문자열 |
| --- | --- |
| \`maxAge: 60\` | \`Max-Age=60\` |
| \`path: "/"\` | \`Path=/\` |
| \`httpOnly: true\` | \`HttpOnly\` |
| \`secure: true\` | \`Secure\` |
| \`sameSite: "Lax"\` | \`SameSite=Lax\` |

### 값을 변환하는 이유

쿠키에서 세미콜론은 값의 끝을 나타냅니다. 값에 세미콜론이 들어 있으면 그 뒤의 내용이 쿠키의 속성으로 해석됩니다. \`encodeURIComponent\`는 \`;\`을 \`%3B\`로 바꾸는 것처럼 특수한 문자와 한글을 \`%\`로 시작하는 표기로 바꿉니다. \`decodeURIComponent\`는 이 표기를 원래 문자로 되돌립니다. \`100%\`처럼 \`%\` 뒤의 표기가 올바르지 않으면 오류가 발생합니다.
`,
    starter: js`
function parseCookies(header) {
  // TODO: 헤더를 이름과 값으로 나누어 객체에 저장합니다.
  return {};
}

function serializeCookie(name, value, options = {}) {
  // TODO: 이름을 검사하고, 값을 변환하고, 속성을 표의 순서대로 붙입니다.
  return \`\${name}=\${value}\`;
}

console.log(parseCookies("sid=8f3c; theme=dark"));
console.log(serializeCookie("sid", "8f3c", { maxAge: 86400, path: "/", httpOnly: true, secure: true, sameSite: "Lax" }));
`,
    tests: js`
test("parseCookies: 이름과 값으로 나눈다", () => {
  equal(parseCookies("sid=8f3c; theme=dark"), { sid: "8f3c", theme: "dark" });
  equal(parseCookies("a=1;b=2"), { a: "1", b: "2" }, "세미콜론 뒤에 공백이 없는 경우입니다.");
});

test("parseCookies: 값에 든 =를 유지하고 % 표기를 원래 문자로 되돌린다", () => {
  equal(parseCookies("token=ab==; name=%EB%AF%BC%EC%A7%80%3B"), { token: "ab==", name: "민지;" });
  equal(parseCookies("bad=100%"), { bad: "100%" }, "decodeURIComponent로 변환할 수 없는 값입니다. 원래 문자열을 그대로 사용해야 합니다.");
});

test("parseCookies: 같은 이름, =가 없는 조각, 헤더가 없는 경우를 처리한다", () => {
  equal(parseCookies("sid=first; sid=second"), { sid: "first" });
  equal(parseCookies("sid=1; 이상한조각; "), { sid: "1" });
  equal(parseCookies(undefined), {});
});

test("serializeCookie: 속성을 정해진 순서로 붙인다", () => {
  equal(serializeCookie("sid", "8f3c", { sameSite: "Lax", secure: true, httpOnly: true, path: "/", maxAge: 86400 }), "sid=8f3c; Max-Age=86400; Path=/; HttpOnly; Secure; SameSite=Lax");
  equal(serializeCookie("theme", "dark"), "theme=dark", "options를 전달하지 않은 경우입니다.");
  equal(serializeCookie("a", "1", { httpOnly: false, secure: false }), "a=1", "httpOnly와 secure가 false인 경우입니다.");
});

test("serializeCookie: maxAge가 0이어도 Max-Age=0을 붙인다", () => {
  equal(serializeCookie("sid", "", { maxAge: 0, path: "/" }), "sid=; Max-Age=0; Path=/");
});

test("serializeCookie: 값에 든 세미콜론이 속성으로 해석되지 않게 한다", () => {
  const cookie = serializeCookie("name", "a; Domain=evil.example", { httpOnly: true });
  equal(cookie.split("; ").length, 2, "값에 세미콜론이 있을 때 헤더를 세미콜론과 공백(; )으로 나눈 조각의 개수입니다. 헤더: " + cookie);
  equal(parseCookies(cookie.split("; ")[0]).name, "a; Domain=evil.example", "만든 헤더를 parseCookies로 다시 읽은 값입니다.");
});

test("serializeCookie: 이름이 올바르지 않으면 오류를 발생시킨다", () => {
  throws(() => serializeCookie("a b", "1"));
  throws(() => serializeCookie("a=b", "1"));
  throws(() => serializeCookie("", "1"));
});
`,
    hints: [
      "`parseCookies`부터 작성합니다. 헤더를 `split(\";\")`으로 나누고, 조각마다 `indexOf(\"=\")`로 첫 번째 `=`의 위치를 찾습니다. 그 위치의 앞과 뒤를 `slice`로 잘라 이름과 값으로 사용하고, `trim()`으로 앞뒤의 공백을 지웁니다. `=`가 없는 조각은 `indexOf(\"=\")`의 결과가 `-1`입니다. 헤더가 `undefined`이면 `header ?? \"\"`로 빈 문자열을 대신 사용합니다. `??`는 왼쪽 값이 없을 때 오른쪽 값을 사용하는 표기입니다.",
      "틀리기 쉬운 곳은 세 가지입니다. 첫째, `split(\"=\")`은 값에 든 `=`에서도 나누므로 사용하지 않습니다. 둘째, `decodeURIComponent`는 변환할 수 없으면 오류를 발생시키므로 `try…catch`로 처리합니다. 셋째, `if (maxAge)`는 0일 때 실행되지 않으므로 `maxAge !== undefined`로 확인합니다. 이미 저장한 이름인지는 `name in cookies`로 확인합니다.",
      "`serializeCookie`는 먼저 이름을 검사합니다. `/^[\\w.-]+$/.test(name)`이 `false`이면 오류를 발생시킵니다. 이 식은 이름 전체가 영문자, 숫자, `_`, `.`, `-`로만 이루어졌는지 검사합니다.\n\n다음으로 ``const parts = [`${name}=${encodeURIComponent(value)}`];``로 배열을 만듭니다. 속성마다 조건을 확인해 `parts.push(\"HttpOnly\")`처럼 추가하고, `parts.join(\"; \")`을 반환합니다.",
    ],
    solution: js`
function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function parseCookies(header) {
  const cookies = {};
  for (const part of (header ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at < 0) continue;
    const name = part.slice(0, at).trim();
    if (!(name in cookies)) cookies[name] = decode(part.slice(at + 1).trim());
  }
  return cookies;
}

function serializeCookie(name, value, options = {}) {
  if (!/^[\w.-]+$/.test(name)) throw new Error(\`쿠키의 이름으로 쓸 수 없습니다: \${name}\`);
  const { maxAge, path, httpOnly, secure, sameSite } = options;
  const parts = [\`\${name}=\${encodeURIComponent(value)}\`];
  if (maxAge !== undefined) parts.push(\`Max-Age=\${maxAge}\`);
  if (path !== undefined) parts.push(\`Path=\${path}\`);
  if (httpOnly) parts.push("HttpOnly");
  if (secure) parts.push("Secure");
  if (sameSite !== undefined) parts.push(\`SameSite=\${sameSite}\`);
  return parts.join("; ");
}

console.log(parseCookies("sid=8f3c; theme=dark"));
console.log(serializeCookie("sid", "8f3c", { maxAge: 86400, path: "/", httpOnly: true, secure: true, sameSite: "Lax" }));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "세션을 관리하는 서버의 함수",
    prompt: md`
서버에서 로그인 상태를 관리하는 함수 \`createAuth({ check, now, newId })\`를 완성합니다.

**전달받는 값**은 다음 세 함수입니다. 현재 시각과 세션 번호를 함수로 전달받으면, 채점할 때 실제로 30분을 기다리지 않고 시각을 바꾸어 결과를 확인할 수 있습니다.

- \`check(name, password)\`: 이름과 비밀번호가 맞으면 \`true\`를 반환합니다.
- \`now()\`: 현재 시각을 밀리초 단위의 수로 반환합니다. 1초는 1,000밀리초입니다.
- \`newId()\`: 호출할 때마다 새 세션 번호를 반환합니다.

**반환하는 값**은 다음 세 함수를 저장한 객체입니다.

| 함수 | 하는 일 | 반환하는 값 |
| --- | --- | --- |
| \`login(name, password, oldId)\` | 비밀번호를 확인하고 새 세션을 만듭니다 | 새 세션 번호. 비밀번호가 틀리면 \`null\` |
| \`user(id)\` | 세션 번호로 사용자를 확인합니다 | 사용자의 이름. 세션이 없거나 만료되었으면 \`null\` |
| \`logout(id)\` | 그 번호의 세션을 삭제합니다 | 없음 |

**규칙**

1. \`login\`은 비밀번호가 맞으면 \`newId()\`로 만든 **새 번호**로 세션을 저장합니다. 로그인하기 전에 쓰던 번호 \`oldId\`가 있으면 그 세션은 삭제합니다.
2. 비밀번호가 틀리면 기존 세션을 바꾸지 않습니다.
3. 마지막으로 사용한 때부터 **30분**이 지나면 만료됩니다. \`user(id)\`로 이름을 확인할 때마다 30분을 새로 계산합니다.
4. 로그인한 때부터 **24시간**이 지나면 계속 사용하고 있어도 만료됩니다.
5. 정확히 30분이나 24시간이 된 순간도 만료로 처리합니다. 만료된 세션은 삭제합니다.

다음은 9시에 로그인한 세션의 예입니다.

| 시각 | 호출 | 결과 |
| --- | --- | --- |
| 9시 | \`login("minji", "1234")\` | \`"s1"\`(새 세션 번호) |
| 9시 20분 | \`user("s1")\` | \`"minji"\`. 마지막으로 사용한 시각이 9시 20분으로 바뀝니다 |
| 9시 45분 | \`user("s1")\` | \`"minji"\`. 25분 만에 사용했으므로 유효합니다 |
| 10시 15분 | \`user("s1")\` | \`null\`. 정확히 30분이 지나 만료되었습니다 |

세션은 시작 코드의 \`sessions\`에 저장합니다. \`Map\`은 키와 값을 짝지어 저장하는 객체입니다. \`sessions.set(번호, 값)\`으로 저장하고, \`sessions.get(번호)\`로 읽고, \`sessions.delete(번호)\`로 삭제합니다. 없는 번호를 읽으면 \`undefined\`입니다.
`,
    starter: js`
const MINUTE = 60 * 1000;
const IDLE = 30 * MINUTE;            // 마지막으로 사용한 뒤 만료될 때까지의 시간
const LIFE = 24 * 60 * MINUTE;       // 로그인한 뒤 만료될 때까지의 시간

function createAuth({ check, now, newId }) {
  const sessions = new Map();        // 세션 번호 → { name(이름), started(로그인한 시각), used(마지막으로 사용한 시각) }
  return {
    login(name, password, oldId) {
      // TODO: 비밀번호를 확인하고, 새 세션을 저장한 뒤 번호를 반환합니다.
      return null;
    },
    user(id) {
      // TODO: 만료되었는지 확인하고 사용자의 이름을 반환합니다.
      return sessions.get(id)?.name ?? null;
    },
    logout(id) {
      // TODO: 세션을 삭제합니다.
    },
  };
}

let id = 0;
const auth = createAuth({ check: (name, password) => name === "minji" && password === "1234", now: Date.now, newId: () => "s" + ++id });
const sid = auth.login("minji", "1234");
console.log(sid, auth.user(sid));
`,
    tests: js`
const HOUR = 60 * MINUTE;
const setup = () => {
  let time = 1_750_000_000_000;      // 실제 Date.now()의 결과와 비슷한 크기의 수
  let n = 0;
  const auth = createAuth({ check: (name, password) => ({ minji: "1234", junho: "abcd" })[name] === password, now: () => time, newId: () => "id" + ++n });
  return { auth, pass: (ms) => { time += ms; } };
};

test("로그인하면 세션 번호로 사용자를 확인한다", () => {
  const { auth } = setup();
  const a = auth.login("minji", "1234");
  const b = auth.login("junho", "abcd");
  equal([typeof a, a !== b], ["string", true], "[세션 번호의 자료형, 두 세션 번호가 다른지]입니다.");
  equal([auth.user(a), auth.user(b), auth.user("없는 번호"), auth.user(undefined)], ["minji", "junho", null, null]);
});

test("비밀번호가 틀리면 로그인할 수 없다", () => {
  const { auth } = setup();
  equal([auth.login("minji", "틀림"), auth.login("없는사람", "1234")], [null, null]);
});

test("다시 로그인하면 새 번호를 만들고 이전 세션을 삭제한다", () => {
  const { auth } = setup();
  const first = auth.login("minji", "1234");
  const second = auth.login("minji", "1234", first);
  ok(first !== second, "다시 로그인했는데 세션 번호가 바뀌지 않았습니다.");
  equal([auth.user(first), auth.user(second)], [null, "minji"], "[이전 번호, 새 번호]로 확인한 사용자입니다.");
});

test("비밀번호가 틀리면 이전 세션을 삭제하지 않는다", () => {
  const { auth } = setup();
  const first = auth.login("minji", "1234");
  auth.login("minji", "틀림", first);
  equal(auth.user(first), "minji");
});

test("30분 동안 사용하지 않으면 만료된다", () => {
  const { auth, pass } = setup();
  const sid = auth.login("minji", "1234");
  pass(29 * MINUTE);
  equal(auth.user(sid), "minji", "로그인하고 29분이 지났을 때입니다.");
  pass(29 * MINUTE);
  equal(auth.user(sid), "minji", "마지막으로 사용하고 29분이 지났을 때입니다. 사용할 때마다 30분을 새로 계산해야 합니다.");
  pass(30 * MINUTE);
  equal(auth.user(sid), null, "마지막으로 사용하고 정확히 30분이 지났을 때입니다.");
  equal(auth.user(sid), null, "만료된 번호를 한 번 더 사용한 경우입니다.");
});

test("계속 사용해도 24시간이 지나면 만료된다", () => {
  const { auth, pass } = setup();
  const sid = auth.login("minji", "1234");
  for (let i = 0; i < 71; i++) { pass(20 * MINUTE); equal(auth.user(sid), "minji", "20분마다 사용하면서 " + ((i + 1) * 20) / 60 + "시간이 지났을 때입니다."); }
  pass(20 * MINUTE);
  equal(auth.user(sid), null, "로그인하고 정확히 24시간이 지났을 때입니다.");
});

test("로그아웃하면 그 세션만 삭제한다", () => {
  const { auth } = setup();
  const phone = auth.login("minji", "1234");
  const laptop = auth.login("minji", "1234");
  auth.logout(phone);
  equal([auth.user(phone), auth.user(laptop)], [null, "minji"], "[로그아웃한 휴대폰, 로그인 상태인 노트북]의 세션 번호로 확인한 사용자입니다.");
});
`,
    hints: [
      "세션마다 시각을 두 개 저장합니다. 로그인한 시각(`started`)은 바꾸지 않고, 마지막으로 사용한 시각(`used`)은 `user`로 이름을 확인할 때마다 현재 시각으로 바꿉니다. `login`, `user`, `logout`의 순서로 작성하면 앞에서 저장한 값을 다음 함수에서 사용할 수 있습니다.",
      "실행하는 순서에 주의합니다. `login`에서는 비밀번호가 맞는지 **확인한 다음에** `oldId`의 세션을 삭제합니다. 먼저 삭제하면 틀린 비밀번호로도 기존 세션이 사라집니다. `user`에서는 만료를 확인한 다음에 `used`를 바꿉니다. 먼저 바꾸면 지난 시간이 항상 0이 되어 30분 조건으로 만료되지 않습니다.",
      "`user`에서는 `const session = sessions.get(id);`로 세션을 읽고, 없으면 `null`을 반환합니다. `const time = now();`로 현재 시각을 저장한 뒤 만료를 확인합니다. 조건은 `time - session.used >= IDLE || time - session.started >= LIFE`입니다.\n\n조건이 참이면 `sessions.delete(id)`를 실행하고 `null`을 반환합니다. 거짓이면 `session.used = time`을 실행하고 `session.name`을 반환합니다. `login`에서 저장하는 값은 `{ name, started: time, used: time }`입니다.",
    ],
    solution: js`
const MINUTE = 60 * 1000;
const IDLE = 30 * MINUTE;            // 마지막으로 사용한 뒤 만료될 때까지의 시간
const LIFE = 24 * 60 * MINUTE;       // 로그인한 뒤 만료될 때까지의 시간

function createAuth({ check, now, newId }) {
  const sessions = new Map();        // 세션 번호 → { name(이름), started(로그인한 시각), used(마지막으로 사용한 시각) }
  return {
    login(name, password, oldId) {
      if (!check(name, password)) return null;
      sessions.delete(oldId);
      const id = newId();
      const time = now();
      sessions.set(id, { name, started: time, used: time });
      return id;
    },
    user(id) {
      const session = sessions.get(id);
      if (!session) return null;
      const time = now();
      if (time - session.used >= IDLE || time - session.started >= LIFE) {
        sessions.delete(id);
        return null;
      }
      session.used = time;
      return session.name;
    },
    logout(id) {
      sessions.delete(id);
    },
  };
}

let id = 0;
const auth = createAuth({ check: (name, password) => name === "minji" && password === "1234", now: Date.now, newId: () => "s" + ++id });
const sid = auth.login("minji", "1234");
console.log(sid, auth.user(sid));
`,
  },
]);
