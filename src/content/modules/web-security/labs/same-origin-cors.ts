import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "서버의 CORS 허락 정하기",
    prompt: md`
서버에서 쓰는 \`corsHeaders(request, allowed)\`를 만듭니다. \`request\`는 \`{ method, headers }\`이고 헤더의 이름은 모두 소문자입니다. \`allowed\`는 허락할 출처의 배열입니다. 돌려주는 값은 응답에 붙일 헤더 객체입니다.

- \`origin\` 헤더가 없거나 \`allowed\`에 **똑같은 것이 없으면** \`{ "Vary": "Origin" }\`만 돌려줍니다.
- 허락하면 다음 세 헤더를 돌려줍니다.
  - \`"Access-Control-Allow-Origin"\`: 받은 출처
  - \`"Access-Control-Allow-Credentials"\`: \`"true"\`
  - \`"Vary"\`: \`"Origin"\`
- 허락한 출처가 보낸 **사전 요청**이면 두 헤더를 더합니다. 사전 요청은 \`method\`가 \`OPTIONS\`이고 \`access-control-request-method\` 헤더가 있는 요청입니다.
  - \`"Access-Control-Allow-Methods"\`: \`"GET, POST, PATCH, DELETE"\`
  - \`"Access-Control-Allow-Headers"\`: \`"Content-Type"\`

\`Vary: Origin\`은 같은 주소라도 출처마다 응답이 다르다고 캐시에 알리는 헤더입니다. 없으면 한 출처에 준 허락이 저장되어 다른 출처에 나갈 수 있습니다.
`,
    starter: js`
const allowed = ["https://shop.example", "http://localhost:3000"];

function corsHeaders(request, allowed) {
  // TODO: 출처를 확인하고 알맞은 헤더를 돌려줍니다.
  return { "Access-Control-Allow-Origin": "*" };
}

console.log(corsHeaders({ method: "GET", headers: { origin: "https://shop.example" } }, allowed));
console.log(corsHeaders({ method: "GET", headers: { origin: "https://evil.example" } }, allowed));
`,
    tests: js`
const list = ["https://shop.example", "http://localhost:3000"];
const from = (origin, method = "GET", more = {}) => corsHeaders({ method, headers: { ...(origin === undefined ? {} : { origin }), ...more } }, list);
const base = (origin) => ({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true", Vary: "Origin" });

test("허락한 출처에는 그 출처를 답한다", () => {
  equal(from("https://shop.example"), base("https://shop.example"));
  equal(from("http://localhost:3000", "POST"), base("http://localhost:3000"));
});

test("허락하지 않은 출처에는 답하지 않는다", () => {
  equal(from("https://evil.example"), { Vary: "Origin" });
  equal(from(undefined), { Vary: "Origin" }, "origin 헤더가 없는 경우입니다.");
});

test("비슷한 출처에 속지 않는다", () => {
  for (const origin of ["https://shop.example.evil.com", "https://evil-shop.example", "http://shop.example", "https://shop.example:8443", "https://api.shop.example", "null"]) {
    equal(from(origin), { Vary: "Origin" }, "출처가 " + origin + "인 경우입니다.");
  }
});

test("사전 요청에는 메서드와 헤더도 허락한다", () => {
  equal(from("https://shop.example", "OPTIONS", { "access-control-request-method": "DELETE" }), {
    ...base("https://shop.example"),
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  equal(from("https://evil.example", "OPTIONS", { "access-control-request-method": "DELETE" }), { Vary: "Origin" }, "허락하지 않은 출처의 사전 요청입니다.");
});

test("사전 요청이 아닌 OPTIONS에는 더하지 않는다", () => {
  equal(from("https://shop.example", "OPTIONS"), base("https://shop.example"));
});
`,
    hints: [
      "출처가 허락 목록에 있는지를 먼저 정하고, 아니면 바로 돌려줍니다. 그다음 기본 헤더를 만들고 사전 요청일 때만 두 개를 더합니다.",
      "`startsWith`나 `includes`(글의 일부)로 비교하면 `shop.example.evil.com`이 통과합니다. 배열의 `includes`로 **통째로** 비교합니다. `*`는 쿠키를 함께 보내는 요청에 쓸 수 없습니다.",
      "`const { origin } = request.headers; if (!allowed.includes(origin)) return { Vary: \"Origin\" };`로 시작합니다. 사전 요청은 `request.method === \"OPTIONS\" && request.headers[\"access-control-request-method\"] !== undefined`입니다.",
    ],
    solution: js`
const allowed = ["https://shop.example", "http://localhost:3000"];

function corsHeaders(request, allowed) {
  const { origin } = request.headers;
  if (!allowed.includes(origin)) return { Vary: "Origin" };

  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
  const preflight = request.method === "OPTIONS" && request.headers["access-control-request-method"] !== undefined;
  if (preflight) {
    headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  return headers;
}

console.log(corsHeaders({ method: "GET", headers: { origin: "https://shop.example" } }, allowed));
console.log(corsHeaders({ method: "GET", headers: { origin: "https://evil.example" } }, allowed));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "브라우저의 판정 흉내 내기",
    prompt: md`
브라우저처럼 판정하는 \`judge(pageUrl, request, response)\`를 만듭니다. 오류를 만났을 때 어디를 고칠지 알려면 브라우저의 순서를 알아야 합니다.

- \`request\`: \`{ url, method, type, credentials }\`. \`type\`은 본문의 형식이고 본문이 없으면 \`undefined\`입니다. \`credentials\`는 쿠키를 함께 보내는지입니다.
- \`response\`: 서버가 답하는 헤더 \`{ allowOrigin, allowCredentials, allowMethods, allowHeaders }\`. \`allowMethods\`와 \`allowHeaders\`는 배열이고, 없으면 \`undefined\`입니다.

결과는 \`{ preflight, sent, readable }\`입니다. 차례로 사전 요청을 보내는지, 본 요청이 서버에 가는지, 스크립트가 응답을 읽는지입니다.

1. **같은 출처**이면 \`{ preflight: false, sent: true, readable: true }\`입니다.
2. 메서드가 \`GET\`, \`HEAD\`, \`POST\`이고, \`type\`이 없거나 \`application/x-www-form-urlencoded\`, \`multipart/form-data\`, \`text/plain\`이면 단순한 요청입니다. 나머지는 사전 요청을 보냅니다.
3. **출처를 허락했는지**는 이렇게 봅니다. \`credentials\`가 거짓이면 \`allowOrigin\`이 \`*\`이거나 페이지의 출처와 같으면 됩니다. 참이면 페이지의 출처와 같고 \`allowCredentials\`도 참이어야 합니다.
4. 사전 요청은 출처를 허락하고, 단순하지 않은 메서드가 \`allowMethods\`에 있고, 단순하지 않은 \`type\`이면 \`allowHeaders\`에 \`Content-Type\`이 있어야 통과합니다. 통과하지 못하면 본 요청을 보내지 않습니다.
5. 단순한 요청은 언제나 보냅니다. 읽는 것은 출처를 허락했을 때만입니다.
`,
    starter: js`
const SIMPLE_METHODS = ["GET", "HEAD", "POST"];
const SIMPLE_TYPES = ["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"];

function judge(pageUrl, request, response) {
  // TODO: 순서대로 판정합니다.
  return { preflight: false, sent: true, readable: true };
}

console.log(judge("https://shop.example/cart", { url: "https://api.example/items", method: "GET" }, { allowOrigin: "*" }));
`,
    tests: js`
const page = "https://shop.example/cart";
const api = "https://api.example/items";
const go = (request, response = {}) => { const r = judge(page, { url: api, method: "GET", ...request }, response); return [r.preflight, r.sent, r.readable]; };
const own = "https://shop.example";

test("같은 출처는 그대로 통과한다", () => {
  equal(go({ url: "https://shop.example/api", method: "DELETE" }), [false, true, true], "[사전 요청, 도착, 읽기]입니다.");
  equal(go({ url: "https://shop.example:443/api" }), [false, true, true], "https의 기본 포트를 적은 주소입니다.");
});

test("단순한 요청은 허락이 없어도 서버에 도착한다", () => {
  equal(go({}), [false, true, false], "허락이 없는 GET입니다.");
  equal(go({ method: "POST", type: "text/plain" }), [false, true, false], "허락이 없는 폼 형식의 POST입니다.");
  equal(go({}, { allowOrigin: "*" }), [false, true, true]);
  equal(go({}, { allowOrigin: own }), [false, true, true]);
  equal(go({}, { allowOrigin: "https://other.example" }), [false, true, false], "다른 출처만 허락한 경우입니다.");
});

test("사전 요청이 필요한 요청", () => {
  equal(go({ method: "DELETE" }), [true, false, false], "허락이 없는 DELETE입니다.");
  equal(go({ method: "DELETE" }, { allowOrigin: "*", allowMethods: ["GET", "DELETE"] }), [true, true, true]);
  equal(go({ method: "DELETE" }, { allowOrigin: "*", allowMethods: ["GET"] }), [true, false, false], "메서드를 허락하지 않은 경우입니다.");
});

test("JSON 본문은 헤더도 허락해야 한다", () => {
  const json = { method: "POST", type: "application/json" };
  equal(go(json, { allowOrigin: "*" }), [true, false, false], "allowHeaders가 없는 경우입니다.");
  equal(go(json, { allowOrigin: "*", allowHeaders: ["Content-Type"] }), [true, true, true], "POST는 단순한 메서드라 allowMethods가 없어도 됩니다.");
  equal(go({ method: "PATCH", type: "application/json" }, { allowOrigin: "*", allowHeaders: ["Content-Type"] }), [true, false, false], "PATCH는 allowMethods에도 있어야 합니다.");
});

test("쿠키를 함께 보낼 때", () => {
  equal(go({ credentials: true }, { allowOrigin: "*", allowCredentials: true }), [false, true, false], "*와 함께 쓴 경우입니다.");
  equal(go({ credentials: true }, { allowOrigin: own }), [false, true, false], "allowCredentials가 없는 경우입니다.");
  equal(go({ credentials: true }, { allowOrigin: own, allowCredentials: true }), [false, true, true]);
  equal(go({ method: "DELETE", credentials: true }, { allowOrigin: "*", allowCredentials: true, allowMethods: ["DELETE"] }), [true, false, false], "사전 요청에도 같은 규칙이 적용됩니다.");
});
`,
    hints: [
      "번호대로 옮깁니다. 같은 출처이면 바로 돌려주고, 출처를 허락했는지를 `allowed`라는 변수 하나로 먼저 구해 두면 사전 요청과 읽기에서 함께 쓸 수 있습니다.",
      "출처는 글을 자르지 말고 `new URL(...).origin`으로 구합니다. 기본 포트를 알아서 없애 줍니다. `allowMethods`와 `allowHeaders`는 없을 수 있으므로 `?? []`를 붙입니다.",
      "사전 요청은 `const methodOk = SIMPLE_METHODS.includes(method) || (allowMethods ?? []).includes(method);`와 `typeOk`를 따로 구해 `const pass = allowed && methodOk && typeOk;`로 정합니다. 결과는 `{ preflight: true, sent: pass, readable: pass }`입니다.",
    ],
    solution: js`
const SIMPLE_METHODS = ["GET", "HEAD", "POST"];
const SIMPLE_TYPES = ["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"];

function judge(pageUrl, request, response) {
  const { url, method, type, credentials } = request;
  const { allowOrigin, allowCredentials, allowMethods = [], allowHeaders = [] } = response;
  const origin = new URL(pageUrl).origin;
  if (new URL(url).origin === origin) return { preflight: false, sent: true, readable: true };

  const allowed = credentials ? allowOrigin === origin && allowCredentials === true : allowOrigin === "*" || allowOrigin === origin;
  const simpleMethod = SIMPLE_METHODS.includes(method);
  const simpleType = type === undefined || SIMPLE_TYPES.includes(type);
  if (simpleMethod && simpleType) return { preflight: false, sent: true, readable: allowed };

  const pass = allowed && (simpleMethod || allowMethods.includes(method)) && (simpleType || allowHeaders.includes("Content-Type"));
  return { preflight: true, sent: pass, readable: pass };
}

console.log(judge("https://shop.example/cart", { url: "https://api.example/items", method: "GET" }, { allowOrigin: "*" }));
`,
  },
]);
