import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "서버가 응답할 CORS 헤더 정하기",
    prompt: md`
요청의 출처를 확인하고, 응답에 추가할 CORS 헤더를 정하는 서버의 함수 \`corsHeaders(request, allowed)\`를 완성합니다.

**전달받는 값**
- \`request\`는 \`{ method, headers }\` 모양의 객체입니다. \`headers\`에 있는 헤더의 이름은 모두 소문자입니다. 예: \`{ method: "GET", headers: { origin: "https://shop.example" } }\`
- \`allowed\`는 읽기를 허용할 출처를 담은 배열입니다.

**반환하는 값**은 응답에 추가할 헤더를 담은 객체이며, 다음 규칙으로 정합니다.

1. \`origin\` 헤더가 없거나, \`allowed\`에 **전체가 똑같은 출처가 없으면** \`{ "Vary": "Origin" }\`만 반환합니다.
2. 허용하는 출처이면 다음 세 헤더를 반환합니다.
   - \`"Access-Control-Allow-Origin"\`: 요청의 출처
   - \`"Access-Control-Allow-Credentials"\`: \`"true"\`
   - \`"Vary"\`: \`"Origin"\`
3. 허용하는 출처가 보낸 **사전 요청**이면 2번의 헤더에 다음 두 헤더를 추가합니다. 사전 요청은 \`method\`가 \`OPTIONS\`이고 \`access-control-request-method\` 헤더가 있는 요청입니다.
   - \`"Access-Control-Allow-Methods"\`: \`"GET, POST, PATCH, DELETE"\`
   - \`"Access-Control-Allow-Headers"\`: \`"Content-Type"\`

\`Vary: Origin\`은 주소가 같아도 요청의 출처에 따라 응답이 달라진다고 캐시에 알리는 헤더입니다. 캐시는 받은 응답을 저장해 두었다가 같은 요청에 다시 사용하는 기능입니다. 이 헤더가 없으면 한 출처에 보낸 허용 응답이 저장되어 다른 출처의 요청에 사용될 수 있습니다.
`,
    starter: js`
const allowed = ["https://shop.example", "http://localhost:3000"];

function corsHeaders(request, allowed) {
  // TODO: 출처를 확인하고, 규칙에 맞는 헤더를 반환합니다.
  return { "Access-Control-Allow-Origin": "*" };
}

console.log(corsHeaders({ method: "GET", headers: { origin: "https://shop.example" } }, allowed));
console.log(corsHeaders({ method: "GET", headers: { origin: "https://evil.example" } }, allowed));
`,
    tests: js`
const list = ["https://shop.example", "http://localhost:3000"];
const from = (origin, method = "GET", more = {}) => corsHeaders({ method, headers: { ...(origin === undefined ? {} : { origin }), ...more } }, list);
const base = (origin) => ({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true", Vary: "Origin" });

test("허용한 출처에는 그 출처를 응답한다", () => {
  equal(from("https://shop.example"), base("https://shop.example"));
  equal(from("http://localhost:3000", "POST"), base("http://localhost:3000"));
});

test("허용하지 않은 출처에는 Vary 헤더만 응답한다", () => {
  equal(from("https://evil.example"), { Vary: "Origin" });
  equal(from(undefined), { Vary: "Origin" }, "origin 헤더가 없는 경우입니다.");
});

test("일부만 같은 출처는 허용하지 않는다", () => {
  for (const origin of ["https://shop.example.evil.com", "https://evil-shop.example", "http://shop.example", "https://shop.example:8443", "https://api.shop.example", "null"]) {
    equal(from(origin), { Vary: "Origin" }, "출처가 " + origin + "인 경우입니다.");
  }
});

test("사전 요청에는 허용하는 메서드와 헤더도 응답한다", () => {
  equal(from("https://shop.example", "OPTIONS", { "access-control-request-method": "DELETE" }), {
    ...base("https://shop.example"),
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  equal(from("https://evil.example", "OPTIONS", { "access-control-request-method": "DELETE" }), { Vary: "Origin" }, "허용하지 않은 출처의 사전 요청입니다.");
});

test("사전 요청이 아닌 OPTIONS에는 두 헤더를 추가하지 않는다", () => {
  equal(from("https://shop.example", "OPTIONS"), base("https://shop.example"));
});
`,
    hints: [
      "규칙의 번호 순서대로 작성합니다. 출처가 허용 목록에 있는지를 먼저 확인하고, 없으면 바로 반환합니다. 그다음 헤더 세 개를 담은 객체를 만들고, 사전 요청일 때만 두 개를 추가합니다.",
      "문자열의 `startsWith`나 `includes`는 일부만 같아도 `true`이므로 `https://shop.example.evil.com`을 허용하게 됩니다. 배열의 `includes`는 배열에 **전체가 같은 값**이 있는지 확인합니다. `*`는 쿠키를 포함한 요청에 사용할 수 없습니다.",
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
    title: "브라우저의 CORS 판정 구현하기",
    prompt: md`
브라우저가 CORS를 판정하는 순서를 함수 \`judge(pageUrl, request, response)\`로 구현합니다. 판정 순서를 알면 CORS 오류가 났을 때 서버의 어느 헤더를 수정해야 하는지 찾을 수 있습니다.

**전달받는 값**
- \`pageUrl\`: 스크립트가 실행되는 페이지의 주소입니다.
- \`request\`: 보내려는 요청 \`{ url, method, type, credentials }\`입니다. \`type\`은 본문의 형식을 나타내는 \`Content-Type\` 헤더의 값이며, 본문이 없으면 \`undefined\`입니다. \`credentials\`는 쿠키를 포함하면 \`true\`입니다.
- \`response\`: 서버가 응답하는 허용 정보 \`{ allowOrigin, allowCredentials, allowMethods, allowHeaders }\`입니다. \`allowMethods\`와 \`allowHeaders\`는 배열이며, 서버가 응답하지 않은 값은 \`undefined\`입니다.

**반환하는 값**은 \`{ preflight, sent, readable }\`이며 셋 다 \`true\`나 \`false\`입니다. 차례로 사전 요청을 보내는지, 본 요청이 서버로 전송되는지, 스크립트가 응답을 읽을 수 있는지를 나타냅니다.

**판정 순서**

1. 페이지와 요청 주소가 **같은 출처**이면 \`{ preflight: false, sent: true, readable: true }\`를 반환합니다.
2. **출처를 허용했는지** 확인합니다. \`credentials\`가 \`true\`가 아니면 \`allowOrigin\`이 \`*\`이거나 페이지의 출처와 같을 때 허용한 것입니다. \`credentials\`가 \`true\`이면 \`allowOrigin\`이 페이지의 출처와 같고 \`allowCredentials\`도 \`true\`일 때만 허용한 것입니다.
3. **단순 요청인지** 확인합니다. 메서드가 \`GET\`, \`HEAD\`, \`POST\` 가운데 하나이고, \`type\`이 없거나 폼으로 보낼 수 있는 세 형식 가운데 하나이면 단순 요청입니다. 세 형식은 \`application/x-www-form-urlencoded\`, \`multipart/form-data\`, \`text/plain\`입니다. 단순 요청은 사전 요청 없이 항상 전송되고, 출처를 허용했을 때만 읽을 수 있습니다.
4. 단순 요청이 아니면 **사전 요청**을 보냅니다. 다음을 모두 만족하면 본 요청을 전송하고 응답도 읽을 수 있습니다. 하나라도 만족하지 못하면 전송하지 않습니다.
   - 출처를 허용했습니다.
   - 메서드가 3번의 세 가지 가운데 하나이거나 \`allowMethods\`에 있습니다.
   - \`type\`이 3번의 조건에 맞거나, \`allowHeaders\`에 \`Content-Type\`이 있습니다.
`,
    starter: js`
const SIMPLE_METHODS = ["GET", "HEAD", "POST"];
const SIMPLE_TYPES = ["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"];

function judge(pageUrl, request, response) {
  // TODO: 판정 순서의 1번부터 차례로 작성합니다.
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

test("단순 요청은 허용하지 않아도 서버에 도착한다", () => {
  equal(go({}), [false, true, false], "허용하는 헤더가 없는 GET입니다.");
  equal(go({ method: "POST", type: "text/plain" }), [false, true, false], "허용하는 헤더가 없는 폼 형식의 POST입니다.");
  equal(go({}, { allowOrigin: "*" }), [false, true, true]);
  equal(go({}, { allowOrigin: own }), [false, true, true]);
  equal(go({}, { allowOrigin: "https://other.example" }), [false, true, false], "다른 출처만 허용한 경우입니다.");
});

test("사전 요청이 필요한 요청", () => {
  equal(go({ method: "DELETE" }), [true, false, false], "허용하는 헤더가 없는 DELETE입니다.");
  equal(go({ method: "DELETE" }, { allowOrigin: "*", allowMethods: ["GET", "DELETE"] }), [true, true, true]);
  equal(go({ method: "DELETE" }, { allowOrigin: "*", allowMethods: ["GET"] }), [true, false, false], "메서드를 허용하지 않은 경우입니다.");
});

test("JSON 본문은 Content-Type 헤더도 허용해야 한다", () => {
  const json = { method: "POST", type: "application/json" };
  equal(go(json, { allowOrigin: "*" }), [true, false, false], "allowHeaders가 없는 경우입니다.");
  equal(go(json, { allowOrigin: "*", allowHeaders: ["Content-Type"] }), [true, true, true], "POST는 단순 요청의 메서드이므로 allowMethods가 없어도 됩니다.");
  equal(go({ method: "PATCH", type: "application/json" }, { allowOrigin: "*", allowHeaders: ["Content-Type"] }), [true, false, false], "PATCH는 allowMethods에도 있어야 합니다.");
});

test("쿠키를 포함한 요청은 정확한 출처와 allowCredentials가 모두 필요하다", () => {
  equal(go({ credentials: true }, { allowOrigin: "*", allowCredentials: true }), [false, true, false], "allowOrigin이 *인 경우입니다.");
  equal(go({ credentials: true }, { allowOrigin: own }), [false, true, false], "allowCredentials가 없는 경우입니다.");
  equal(go({ credentials: true }, { allowOrigin: own, allowCredentials: true }), [false, true, true]);
  equal(go({ method: "DELETE", credentials: true }, { allowOrigin: "*", allowCredentials: true, allowMethods: ["DELETE"] }), [true, false, false], "사전 요청에도 같은 규칙이 적용됩니다.");
});
`,
    hints: [
      "판정 순서의 번호대로 작성합니다. 같은 출처이면 바로 반환합니다. 2번의 결과는 3번과 4번에서 모두 사용하므로 `allowed`라는 변수에 먼저 저장해 둡니다.",
      "출처는 문자열을 직접 자르지 않고 `new URL(주소).origin`으로 구합니다. `:443`처럼 생략할 수 있는 포트도 정확히 처리합니다. `allowMethods`와 `allowHeaders`는 `undefined`일 수 있으므로 `(allowMethods ?? [])`처럼 빈 배열로 대신한 뒤 `includes`를 호출합니다.",
      "4번은 조건마다 변수를 하나씩 둡니다. `const methodOk = SIMPLE_METHODS.includes(method) || (allowMethods ?? []).includes(method);`와 같은 방법으로 `typeOk`를 구하고, `const pass = allowed && methodOk && typeOk;`로 합칩니다. 결과는 `{ preflight: true, sent: pass, readable: pass }`입니다.",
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
