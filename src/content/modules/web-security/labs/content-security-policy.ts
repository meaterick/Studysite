import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "CSP 정책을 읽고 스크립트의 실행 여부 판정하기",
    prompt: md`
브라우저가 CSP로 스크립트를 판정하는 과정을 두 함수로 만듭니다. \`parsePolicy\`는 정책의 문자열을 객체로 바꾸고, \`allowsScript\`는 그 객체로 스크립트가 실행되는지 판정합니다.

### \`parsePolicy(text)\`

**전달받는 값**: \`text\`는 정책의 문자열입니다.

**반환하는 값**: \`{ 지시어: [값, …] }\` 모양의 객체입니다.

1. 지시어와 지시어 사이는 세미콜론(\`;\`)으로 구분합니다. 끝에도 세미콜론이 있을 수 있습니다.
2. 지시어와 값 사이에는 공백이나 줄바꿈이 여러 개 있을 수 있습니다.
3. 지시어의 이름은 소문자로 바꾸고, 값은 바꾸지 않습니다. 값이 없는 지시어에는 빈 배열을 저장합니다.
4. 같은 지시어가 두 번 나오면 **앞의 것만** 저장합니다.

예: \`"img-src *; script-src 'self' https://cdn.example"\`의 결과는 \`{ "img-src": ["*"], "script-src": ["'self'", "https://cdn.example"] }\`입니다.

### \`allowsScript(policy, script, pageUrl)\`

**전달받는 값**

- \`policy\`: \`parsePolicy\`가 반환한 객체입니다.
- \`script\`: 판정할 스크립트입니다. 파일로 불러오는 스크립트는 \`{ url }\`이고, 인라인 스크립트는 \`{ inline: true, nonce }\`입니다. \`nonce\`는 없을 수도 있습니다.
- \`pageUrl\`: 스크립트가 있는 페이지의 주소입니다.

**반환하는 값**: 실행되면 \`true\`, 차단되면 \`false\`입니다.

1. \`script-src\`의 값으로 판정합니다. \`script-src\`가 없으면 \`default-src\`의 값으로 판정하고, 둘 다 없으면 \`true\`입니다.
2. **파일로 불러오는 스크립트**는 값 가운데 하나라도 맞으면 \`true\`입니다. \`*\`는 모든 주소에 맞습니다. \`'self'\`는 스크립트와 페이지의 출처가 같으면 맞습니다. \`https://cdn.example\` 같은 값은 스크립트의 출처와 같으면 맞습니다.
3. **인라인 스크립트**는 값 가운데 nonce(\`'nonce-…'\`)가 하나라도 있으면 nonce로만 판정합니다. \`script.nonce\`가 \`abc\`일 때 값에 \`'nonce-abc'\`가 있으면 \`true\`입니다. 이때 **\`'unsafe-inline'\`은 무시합니다.**
4. 값에 nonce가 하나도 없으면, \`'unsafe-inline'\`이 있을 때만 인라인 스크립트가 \`true\`입니다.

예: 페이지가 \`https://shop.example/\`이고 정책이 \`script-src 'self'\`일 때의 결과입니다.

| \`script\` | 결과 | 이유 |
| --- | --- | --- |
| \`{ url: "https://shop.example/app.js" }\` | \`true\` | 페이지와 출처가 같다 |
| \`{ url: "https://evil.example/x.js" }\` | \`false\` | 맞는 값이 없다 |
| \`{ inline: true }\` | \`false\` | nonce와 \`'unsafe-inline'\`이 모두 없다 |
`,
    starter: js`
function parsePolicy(text) {
  // TODO: 지시어의 이름마다 값의 배열을 저장합니다.
  return {};
}

function allowsScript(policy, script, pageUrl) {
  // TODO: 적용할 지시어를 찾아 스크립트가 실행되는지 판정합니다.
  // 지금은 모두 허용합니다.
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
  equal(parsePolicy("  Script-Src   'self'\n  https://cdn.example ;\n"), { "script-src": ["'self'", "https://cdn.example"] }, "공백과 줄바꿈, 대문자, 끝의 세미콜론이 있는 정책입니다.");
  equal(parsePolicy("upgrade-insecure-requests"), { "upgrade-insecure-requests": [] }, "값이 없는 지시어입니다.");
  equal(parsePolicy(""), {});
});

test("parsePolicy: 같은 지시어가 두 번 나오면 앞의 것만 저장한다", () => {
  equal(parsePolicy("script-src 'self'; script-src *"), { "script-src": ["'self'"] });
});

test("allowsScript: 파일로 불러오는 스크립트", () => {
  const text = "script-src 'self' https://cdn.example";
  equal([ok1(text, file("https://shop.example/app.js")), ok1(text, file("https://cdn.example/lib/a.js")), ok1(text, file("https://evil.example/x.js"))], [true, true, false], "[같은 출처, 허용한 출처, 허용하지 않은 출처]의 결과입니다.");
  equal(ok1(text, file("https://cdn.example.evil.com/a.js")), false, "앞부분만 같은 다른 출처입니다.");
  equal(ok1("script-src *", file("https://evil.example/x.js")), true);
  equal(ok1("script-src 'none'", file("https://shop.example/app.js")), false);
});

test("allowsScript: script-src가 없으면 default-src로 판정한다", () => {
  equal(ok1("default-src 'self'", file("https://cdn.example/a.js")), false);
  equal(ok1("default-src *; script-src 'self'", file("https://cdn.example/a.js")), false, "script-src가 있으면 default-src를 사용하지 않습니다.");
  equal(ok1("img-src 'self'", file("https://cdn.example/a.js")), true, "script-src와 default-src가 모두 없는 정책입니다.");
});

test("allowsScript: 인라인 스크립트는 따로 허용해야 한다", () => {
  equal([ok1("script-src 'self'", { inline: true }), ok1("script-src *", { inline: true })], [false, false], "정책의 값이 ['self', *]일 때 인라인 스크립트의 결과입니다.");
  equal(ok1("script-src 'self' 'unsafe-inline'", { inline: true }), true);
  equal(ok1("img-src 'self'", { inline: true }), true, "script-src와 default-src가 모두 없는 경우입니다.");
});

test("allowsScript: nonce가 있으면 unsafe-inline을 무시한다", () => {
  const text = "script-src 'nonce-abc' 'unsafe-inline'";
  equal([ok1(text, { inline: true, nonce: "abc" }), ok1(text, { inline: true, nonce: "zzz" }), ok1(text, { inline: true })], [true, false, false], "[같은 nonce, 다른 nonce, nonce 없음]의 결과입니다.");
});
`,
    hints: [
      "`parsePolicy`를 먼저 완성한 뒤 `allowsScript`를 작성합니다. `parsePolicy`에서는 `text.split(\";\")`로 정책을 지시어별로 나눕니다. 나눈 문자열마다 `trim()`으로 앞뒤 공백을 없애고, 남은 내용이 없으면 저장하지 않습니다. 그다음 `split(/\\s+/)`로 이름과 값을 나눕니다. `/\\s+/`는 공백이나 줄바꿈이 한 개 이상 이어진 부분을 뜻합니다.",
      "`allowsScript`에서는 적용할 값의 배열을 찾은 뒤, `script.inline`이 참인지에 따라 나누어 판정합니다. `*`는 파일로 불러오는 스크립트에만 적용되고 인라인 스크립트에는 적용되지 않습니다. 스크립트의 출처는 `new URL(script.url).origin`으로 구해 값과 전체가 같은지 비교합니다. `startsWith`로 비교하면 `https://cdn.example.evil.com`까지 허용하게 됩니다.",
      "`allowsScript`의 처음 두 줄은 다음과 같습니다.\n\n`const sources = policy[\"script-src\"] ?? policy[\"default-src\"];`\n\n`if (!sources) return true;`\n\n`some`은 배열에 조건이 참인 원소가 하나라도 있으면 `true`를 반환합니다. 값에 nonce가 있는지는 `sources.some((s) => s.startsWith(\"'nonce-\"))`로 확인합니다. nonce가 있으면 `script.nonce`가 있고, 작은따옴표까지 포함한 문자열 `` `'nonce-${script.nonce}'` ``이 `sources`에 있을 때만 `true`를 반환합니다.",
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
