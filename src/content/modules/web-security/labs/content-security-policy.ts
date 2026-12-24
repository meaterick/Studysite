import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "정책 읽고 스크립트 판정하기",
    prompt: md`
CSP를 읽는 두 함수를 만듭니다.

**\`parsePolicy(text)\`** 는 정책을 \`{ 지시어: [값, …] }\` 객체로 바꿉니다.
- 지시어는 세미콜론으로 나뉩니다. 빈칸이나 줄바꿈이 여러 개일 수 있고 끝에 세미콜론이 있을 수 있습니다.
- 지시어의 이름은 소문자로 바꿉니다. 값은 적힌 그대로 둡니다.
- 같은 지시어가 두 번 나오면 **앞의 것만** 씁니다.

**\`allowsScript(policy, script, pageUrl)\`** 는 스크립트가 실행되는지 알려 줍니다. \`policy\`는 \`parsePolicy\`의 결과이고, \`script\`는 \`{ url }\`이거나 \`{ inline: true, nonce }\`입니다.
- \`script-src\`를 보고, 없으면 \`default-src\`를 봅니다. 둘 다 없으면 실행됩니다.
- **주소가 있는 스크립트**(\`url\`)는 값 가운데 하나라도 맞으면 실행됩니다. \`'self'\`는 페이지와 같은 출처, \`*\`는 모든 주소, \`https://cdn.example\`처럼 적힌 것은 그 출처입니다.
- **직접 쓴 스크립트**(\`inline\`)는 \`'nonce-값'\`이 \`script.nonce\`와 같으면 실행됩니다. \`'unsafe-inline'\`이 있어도 실행되지만, **값 가운데 nonce가 하나라도 있으면 \`'unsafe-inline'\`은 무시됩니다.**
`,
    starter: js`
function parsePolicy(text) {
  // TODO: 지시어마다 값을 모읍니다.
  return {};
}

function allowsScript(policy, script, pageUrl) {
  // TODO: 알맞은 지시어를 찾아 판정합니다.
  return true;
}

const policy = parsePolicy("default-src 'self'; script-src 'self' https://cdn.example");
console.log(policy);
console.log(allowsScript(policy, { url: "https://evil.example/x.js" }, "https://shop.example/"));
`,
    tests: js`
const page = "https://shop.example/cart";
const ok1 = (text, script) => allowsScript(parsePolicy(text), script, page);
const file = (url) => ({ url });

test("parsePolicy: 지시어와 값", () => {
  equal(parsePolicy("default-src 'self'; img-src *; object-src 'none'"), { "default-src": ["'self'"], "img-src": ["*"], "object-src": ["'none'"] });
  equal(parsePolicy("  Script-Src   'self'\n  https://cdn.example ;\n"), { "script-src": ["'self'", "https://cdn.example"] }, "빈칸과 줄바꿈, 대문자, 끝의 세미콜론이 있는 정책입니다.");
  equal(parsePolicy("upgrade-insecure-requests"), { "upgrade-insecure-requests": [] }, "값이 없는 지시어입니다.");
  equal(parsePolicy(""), {});
});

test("parsePolicy: 겹친 지시어는 앞의 것만 쓴다", () => {
  equal(parsePolicy("script-src 'self'; script-src *"), { "script-src": ["'self'"] });
});

test("주소가 있는 스크립트", () => {
  const text = "script-src 'self' https://cdn.example";
  equal([ok1(text, file("https://shop.example/app.js")), ok1(text, file("https://cdn.example/lib/a.js")), ok1(text, file("https://evil.example/x.js"))], [true, true, false], "[같은 출처, 허락한 출처, 다른 출처]입니다.");
  equal(ok1(text, file("https://cdn.example.evil.com/a.js")), false, "앞부분만 같은 주소입니다.");
  equal(ok1("script-src *", file("https://evil.example/x.js")), true);
  equal(ok1("script-src 'none'", file("https://shop.example/app.js")), false);
});

test("지시어가 없으면 default-src를 따른다", () => {
  equal(ok1("default-src 'self'", file("https://cdn.example/a.js")), false);
  equal(ok1("default-src *; script-src 'self'", file("https://cdn.example/a.js")), false, "script-src가 있으면 default-src를 보지 않습니다.");
  equal(ok1("img-src 'self'", file("https://cdn.example/a.js")), true, "둘 다 없는 경우입니다.");
});

test("직접 쓴 스크립트는 따로 허락해야 한다", () => {
  equal([ok1("script-src 'self'", { inline: true }), ok1("script-src *", { inline: true })], [false, false], "['self', *]에서 직접 쓴 스크립트입니다.");
  equal(ok1("script-src 'self' 'unsafe-inline'", { inline: true }), true);
  equal(ok1("img-src 'self'", { inline: true }), true, "script-src와 default-src가 모두 없는 경우입니다.");
});

test("nonce가 맞아야 실행되고 unsafe-inline을 누른다", () => {
  const text = "script-src 'nonce-abc' 'unsafe-inline'";
  equal([ok1(text, { inline: true, nonce: "abc" }), ok1(text, { inline: true, nonce: "zzz" }), ok1(text, { inline: true })], [true, false, false], "[맞는 nonce, 틀린 nonce, nonce 없음]입니다.");
});
`,
    hints: [
      "정책을 읽는 일과 판정하는 일을 따로 완성합니다. 읽을 때는 `;`로 나눈 조각을 `trim`하고, 빈 조각을 거른 뒤, `/\\s+/`로 나눕니다.",
      "판정은 직접 쓴 스크립트와 주소가 있는 스크립트로 먼저 나눕니다. `*`는 주소가 있는 스크립트에만 통합니다. 출처는 `new URL(url).origin`으로 구해 통째로 비교합니다.",
      "`const sources = policy[\"script-src\"] ?? policy[\"default-src\"]; if (!sources) return true;`로 시작합니다. nonce가 하나라도 있는지는 `sources.some((s) => s.startsWith(\"'nonce-\"))`로 봅니다.",
    ],
    solution: js`
function parsePolicy(text) {
  const policy = {};
  for (const rule of text.split(";")) {
    const [name, ...sources] = rule.trim().split(/\s+/);
    const key = name.toLowerCase();
    if (key !== "" && !(key in policy)) policy[key] = sources;
  }
  return policy;
}

function allowsScript(policy, script, pageUrl) {
  const sources = policy["script-src"] ?? policy["default-src"];
  if (!sources) return true;

  if (script.inline) {
    const hasNonce = sources.some((s) => s.startsWith("'nonce-"));
    if (hasNonce) return script.nonce !== undefined && sources.includes(\`'nonce-\${script.nonce}'\`);
    return sources.includes("'unsafe-inline'");
  }

  const { origin } = new URL(script.url);
  return sources.some((s) => s === "*" || s === origin || (s === "'self'" && origin === new URL(pageUrl).origin));
}

const policy = parsePolicy("default-src 'self'; script-src 'self' https://cdn.example");
console.log(policy);
console.log(allowsScript(policy, { url: "https://evil.example/x.js" }, "https://shop.example/"));
`,
  },
]);
