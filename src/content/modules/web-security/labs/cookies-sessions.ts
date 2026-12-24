import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "쿠키 헤더 읽고 쓰기",
    prompt: md`
서버에서 쓰는 두 함수를 만듭니다.

**\`parseCookies(header)\`** 는 브라우저가 보낸 \`Cookie\` 헤더를 객체로 바꿉니다.
- \`a=1; b=2\`처럼 세미콜론으로 나뉘고 사이에 빈칸이 있을 수도, 없을 수도 있습니다.
- 값에 \`=\`가 들어 있을 수 있습니다. 값은 \`decodeURIComponent\`로 되돌리고, 되돌릴 수 없으면 적힌 그대로 둡니다.
- 같은 이름이 두 번 나오면 **앞의 것**을 씁니다. \`=\`가 없는 조각은 건너뜁니다.
- 헤더가 없으면(\`undefined\`) 빈 객체입니다.

**\`serializeCookie(name, value, options)\`** 는 \`Set-Cookie\` 헤더를 만듭니다.
- 값은 \`encodeURIComponent\`로 바꿉니다.
- \`options\`의 \`maxAge\`, \`path\`, \`sameSite\`는 \`Max-Age=60\`, \`Path=/\`, \`SameSite=Lax\`로, \`httpOnly\`와 \`secure\`는 참이면 \`HttpOnly\`와 \`Secure\`로 적습니다. 차례는 \`Max-Age\`, \`Path\`, \`HttpOnly\`, \`Secure\`, \`SameSite\`입니다.
- \`maxAge\`가 0이어도 적습니다. 쿠키를 지울 때 씁니다.
- 이름에 글자, 숫자, \`_\`, \`-\`, \`.\` 말고 다른 것이 있으면 오류를 던집니다.
`,
    starter: js`
function parseCookies(header) {
  // TODO: 이름과 값으로 나누어 객체로 모읍니다.
  return {};
}

function serializeCookie(name, value, options = {}) {
  // TODO: 이름을 확인하고 속성을 차례대로 붙입니다.
  return \`\${name}=\${value}\`;
}

console.log(parseCookies("sid=8f3c; theme=dark"));
console.log(serializeCookie("sid", "8f3c", { maxAge: 86400, path: "/", httpOnly: true, secure: true, sameSite: "Lax" }));
`,
    tests: js`
test("parseCookies: 이름과 값으로 나눈다", () => {
  equal(parseCookies("sid=8f3c; theme=dark"), { sid: "8f3c", theme: "dark" });
  equal(parseCookies("a=1;b=2"), { a: "1", b: "2" }, "세미콜론 뒤에 빈칸이 없는 경우입니다.");
});

test("parseCookies: 값의 =와 특별한 글자", () => {
  equal(parseCookies("token=ab==; name=%EB%AF%BC%EC%A7%80%3B"), { token: "ab==", name: "민지;" });
  equal(parseCookies("bad=100%"), { bad: "100%" }, "되돌릴 수 없는 값입니다.");
});

test("parseCookies: 겹친 이름, 잘못된 조각, 없는 헤더", () => {
  equal(parseCookies("sid=first; sid=second"), { sid: "first" });
  equal(parseCookies("sid=1; 이상한조각; "), { sid: "1" });
  equal(parseCookies(undefined), {});
});

test("serializeCookie: 속성을 차례대로 붙인다", () => {
  equal(serializeCookie("sid", "8f3c", { sameSite: "Lax", secure: true, httpOnly: true, path: "/", maxAge: 86400 }), "sid=8f3c; Max-Age=86400; Path=/; HttpOnly; Secure; SameSite=Lax");
  equal(serializeCookie("theme", "dark"), "theme=dark", "옵션이 없는 경우입니다.");
  equal(serializeCookie("a", "1", { httpOnly: false, secure: false }), "a=1", "httpOnly와 secure가 false인 경우입니다.");
});

test("serializeCookie: 지우는 쿠키", () => {
  equal(serializeCookie("sid", "", { maxAge: 0, path: "/" }), "sid=; Max-Age=0; Path=/");
});

test("serializeCookie: 값으로 속성을 끼워 넣지 못한다", () => {
  const cookie = serializeCookie("name", "a; Domain=evil.example", { httpOnly: true });
  equal(cookie.split("; ").length, 2, "값에 세미콜론이 들어 있을 때 헤더의 조각 수입니다. 헤더: " + cookie);
  equal(parseCookies(cookie.split("; ")[0]).name, "a; Domain=evil.example", "다시 읽은 값입니다.");
});

test("serializeCookie: 잘못된 이름은 거절한다", () => {
  throws(() => serializeCookie("a b", "1"));
  throws(() => serializeCookie("a=b", "1"));
  throws(() => serializeCookie("", "1"));
});
`,
    hints: [
      "읽을 때는 `;`로 나누고 앞뒤 빈칸을 없앤 뒤, 첫 `=`의 자리(`indexOf`)로 자릅니다. `split(\"=\")`은 값의 `=`까지 나눕니다.",
      "되돌리기는 `try/catch`로 감쌉니다. 이미 있는 이름인지는 `name in cookies`로 확인합니다. `maxAge`는 0도 적어야 하므로 `if (maxAge)`가 아니라 `undefined`인지 비교합니다.",
      "쓸 때는 `const parts = [`` `${name}=${encodeURIComponent(value)}` ``]`에 조건에 맞는 속성을 `push`하고 `parts.join(\"; \")`로 잇습니다. 이름은 `/^[\\w.-]+$/`로 확인합니다.",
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
    title: "세션을 관리하는 서버",
    prompt: md`
로그인 상태를 관리하는 \`createAuth({ check, now, newId })\`를 완성합니다. 시험하기 쉽도록 바깥의 일은 함수로 받습니다.

- \`check(name, password)\`: 맞는 사용자이면 \`true\`를 돌려줍니다.
- \`now()\`: 지금 시각(밀리초), \`newId()\`: 새 세션 번호입니다.

돌려주는 객체에는 세 함수가 있습니다.

- **\`login(name, password, oldId)\`**: 틀리면 \`null\`입니다. 맞으면 **새 번호**로 세션을 만들어 그 번호를 돌려줍니다. \`oldId\`가 있으면 그 세션은 지웁니다.
- **\`user(id)\`**: 세션의 주인 이름입니다. 없거나 만료되었으면 \`null\`입니다. 마지막으로 쓴 때부터 **30분이 지나면** 만료이고, 쓸 때마다 30분이 새로 시작됩니다. 단, 로그인한 지 **24시간이 지나면** 계속 쓰고 있어도 만료입니다.
- **\`logout(id)\`**: 그 세션을 지웁니다.

기한을 넘긴 세션은 지웁니다. 딱 30분, 딱 24시간이 된 순간도 만료로 칩니다.
`,
    starter: js`
const MINUTE = 60 * 1000;
const IDLE = 30 * MINUTE;            // 쓰지 않고 지난 시간의 한도
const LIFE = 24 * 60 * MINUTE;       // 로그인한 뒤 지난 시간의 한도

function createAuth({ check, now, newId }) {
  const sessions = new Map();        // 번호 → { name, started, used }
  return {
    login(name, password, oldId) {
      // TODO: 확인하고 새 세션을 만듭니다.
      return null;
    },
    user(id) {
      // TODO: 기한을 확인하고 이름을 돌려줍니다.
      return sessions.get(id)?.name ?? null;
    },
    logout(id) {
      // TODO: 세션을 지웁니다.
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
  let time = 1_750_000_000_000;      // 실제 Date.now()처럼 큰 수
  let n = 0;
  const auth = createAuth({ check: (name, password) => ({ minji: "1234", junho: "abcd" })[name] === password, now: () => time, newId: () => "id" + ++n });
  return { auth, pass: (ms) => { time += ms; } };
};

test("로그인하면 번호의 주인을 안다", () => {
  const { auth } = setup();
  const a = auth.login("minji", "1234");
  const b = auth.login("junho", "abcd");
  equal([typeof a, a !== b], ["string", true], "[번호의 자료형, 두 번호가 다른가]입니다.");
  equal([auth.user(a), auth.user(b), auth.user("없는 번호"), auth.user(undefined)], ["minji", "junho", null, null]);
});

test("비밀번호가 틀리면 들어올 수 없다", () => {
  const { auth } = setup();
  equal([auth.login("minji", "틀림"), auth.login("없는사람", "1234")], [null, null]);
});

test("로그인하면 새 번호를 주고 앞의 세션을 지운다", () => {
  const { auth } = setup();
  const first = auth.login("minji", "1234");
  const second = auth.login("minji", "1234", first);
  ok(first !== second, "다시 로그인했는데 번호가 그대로입니다.");
  equal([auth.user(first), auth.user(second)], [null, "minji"], "[앞의 번호, 새 번호]의 주인입니다.");
});

test("비밀번호가 틀리면 앞의 세션은 그대로다", () => {
  const { auth } = setup();
  const first = auth.login("minji", "1234");
  auth.login("minji", "틀림", first);
  equal(auth.user(first), "minji");
});

test("30분 동안 쓰지 않으면 만료된다", () => {
  const { auth, pass } = setup();
  const sid = auth.login("minji", "1234");
  pass(29 * MINUTE);
  equal(auth.user(sid), "minji", "로그인하고 29분 뒤입니다.");
  pass(29 * MINUTE);
  equal(auth.user(sid), "minji", "29분 만에 다시 쓴 경우입니다. 쓸 때마다 30분이 새로 시작됩니다.");
  pass(30 * MINUTE);
  equal(auth.user(sid), null, "딱 30분 동안 쓰지 않은 뒤입니다.");
  equal(auth.user(sid), null, "만료된 번호를 한 번 더 쓴 경우입니다.");
});

test("계속 써도 24시간이 지나면 만료된다", () => {
  const { auth, pass } = setup();
  const sid = auth.login("minji", "1234");
  for (let i = 0; i < 71; i++) { pass(20 * MINUTE); equal(auth.user(sid), "minji", "20분마다 쓰면서 " + ((i + 1) * 20) / 60 + "시간이 지난 때입니다."); }
  pass(20 * MINUTE);
  equal(auth.user(sid), null, "로그인하고 딱 24시간이 지난 때입니다.");
});

test("로그아웃하면 그 세션만 지운다", () => {
  const { auth } = setup();
  const phone = auth.login("minji", "1234");
  const laptop = auth.login("minji", "1234");
  auth.logout(phone);
  equal([auth.user(phone), auth.user(laptop)], [null, "minji"], "[휴대폰, 노트북]의 세션입니다.");
});
`,
    hints: [
      "세션마다 시각을 두 개 둡니다. 로그인한 때(`started`)는 바뀌지 않고, 마지막으로 쓴 때(`used`)는 `user`를 부를 때마다 바뀝니다.",
      "앞의 세션은 비밀번호가 **맞은 다음에** 지웁니다. 먼저 지우면 틀린 비밀번호로 남을 로그아웃시킬 수 있습니다. 만료를 확인하기 전에 `used`를 고치면 영영 만료되지 않습니다.",
      "`user`는 `const s = sessions.get(id); if (!s) return null; const t = now(); if (t - s.used >= IDLE || t - s.started >= LIFE) { sessions.delete(id); return null; } s.used = t; return s.name;`입니다.",
    ],
    solution: js`
const MINUTE = 60 * 1000;
const IDLE = 30 * MINUTE;            // 쓰지 않고 지난 시간의 한도
const LIFE = 24 * 60 * MINUTE;       // 로그인한 뒤 지난 시간의 한도

function createAuth({ check, now, newId }) {
  const sessions = new Map();        // 번호 → { name, started, used }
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
