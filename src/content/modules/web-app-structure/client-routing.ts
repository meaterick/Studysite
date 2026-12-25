import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/client-routing";

export default defineLesson({
  id: "client-routing",
  title: "주소로 화면 나누기",
  tier: "supplement",
  requires: ["ui-components", "http-json-api"],
  goal: "주소에서 보여 줄 화면을 정하고, 뒤로 가기·새로 고침·링크 복사가 모두 되는 앱을 만든다.",
  why: "상품을 보다가 뒤로 가기를 눌렀더니 앱이 통째로 닫힌다. 화면은 바뀌었는데 주소가 그대로여서 브라우저가 알지 못했기 때문이다.",
  body: md`
### 주소는 상태다

화면을 스크립트로만 바꾸면 주소가 그대로라서 세 가지가 안 된다. 뒤로 가기, 새로 고침해도 같은 화면 보기, 주소를 복사해 보내기. **지금 무엇을 보고 있는지는 주소에 적는다.** 상품의 번호, 검색어, 쪽 번호, 고른 탭이 그렇다. 펼쳐 둔 메뉴나 쓰다 만 글은 주소에 넣지 않는다.

주소에서 화면을 정하는 일을 **라우팅**이라 한다. 페이지를 새로 받지 않고 브라우저 안에서 하면 클라이언트 라우팅이다.

### 두 가지 방법

| | 해시 | History API |
| --- | --- | --- |
| 주소의 모양 | \`example.com/#/products/2\` | \`example.com/products/2\` |
| 바꾸기 | \`<a href="#/products/2">\` | \`history.pushState(null, "", "/products/2")\` |
| 바뀐 것을 알기 | \`hashchange\` 이벤트 | \`popstate\`(뒤로·앞으로 갈 때만) |
| 서버 | 할 일이 없다. \`#\` 뒤는 서버에 가지 않는다 | **모든 주소에 앱을 돌려주어야** 한다 |

History API로 만든 앱에서 \`/products/2\`를 새로 고치면 브라우저는 서버에 그 주소를 요청한다. 서버에 그런 파일이 없으면 404가 나오므로, 서버가 앱의 HTML을 돌려주게 정해 둔다. 이 실습에서는 서버가 필요 없는 해시를 쓴다. 주소를 풀이하는 방법은 둘이 같다.

### 주소를 풀이하기

\`\`\`js-run
const routes = ["/", "/products", "/products/:id"];

function match(pattern, path) {
  const want = pattern.split("/");
  const have = path.split("/");
  if (want.length !== have.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) params[want[i].slice(1)] = decodeURIComponent(have[i]);
    else if (want[i] !== have[i]) return null;
  }
  return params;
}

for (const path of ["/products", "/products/2", "/about"]) {
  const pattern = routes.find((r) => match(r, path));
  if (pattern) console.log(path, "→", pattern, match(pattern, path));
  else console.log(path, "→ 없음");
}
\`\`\`

\`\`\`output
/products → /products {}
/products/2 → /products/:id { id: "2" }
/about → 없음
\`\`\`

주소에서 온 값은 **글**이고 **무엇이든 들어올 수 있다.** 수로 바꾸고, 그런 상품이 없을 때의 화면도 만든다.

### 사용자가 알아차리게

브라우저가 페이지를 새로 열 때 해 주던 일을 직접 해야 한다.

- \`document.title\`을 바꾼다. 탭과 방문 기록에 보이고 낭독기가 읽는다.
- 메뉴에서 지금 화면의 링크에 \`aria-current="page"\`를 적는다.
- 새 화면의 제목으로 초점을 옮기고 맨 위로 스크롤한다. 옮기지 않으면 낭독기 사용자는 화면이 바뀐 것을 모른다.
- 없는 주소에는 "찾을 수 없습니다"와 돌아갈 링크를 보여 준다.

:::warn 흔한 오해: 버튼에 click을 등록해 화면을 바꾸어도 링크와 같다
주소로 이동하는 것은 \`<a href>\`로 만든다. 새 탭에서 열기, 주소 복사, 가운데 버튼 누르기, 키보드 이동이 모두 저절로 된다. 버튼으로 만들면 이 모두가 사라진다. 버튼은 이동이 아니라 **동작**(저장, 삭제)에 쓴다.
:::

실제 프로젝트에서는 React Router나 Next.js의 라우터가 이 일을 맡는다. 주소가 상태라는 생각과 없는 주소를 다루는 일은 도구를 써도 그대로 남는다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 두 줄을 적으십시오.",
      code: js`
const path = "/users/7/posts";
const [, section, id, child] = path.split("/");

console.log(section, id, child);
console.log(id === 7, Number(id) === 7, path.split("/").length);
`,
      expected: "users 7 posts\nfalse true 4",
      explanation: "맨 앞의 /때문에 첫 칸은 빈 글이다. 그래서 칸은 네 개다. 주소에서 꺼낸 값은 글이므로 수와 비교하려면 바꾸어야 한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "지도 앱에서 다음 상태를 주소에 넣을 것과 넣지 않을 것으로 나누고 까닭을 쓰라: 지도의 가운데 좌표, 확대 정도, 고른 가게, 검색 칸에 쓰다 만 글, 펼쳐 둔 필터 상자, 적용한 필터.",
      answer: md`
**넣는다:** 가운데 좌표, 확대 정도, 고른 가게, 적용한 필터. 주소를 받은 사람이 같은 지도를 보아야 하고, 새로 고치거나 뒤로 가도 보던 곳이 유지되어야 한다.

**넣지 않는다:** 쓰다 만 글, 펼쳐 둔 필터 상자. 그 순간의 조작일 뿐이라 다른 사람에게 보낼 것이 아니고, 넣으면 뒤로 가기를 누를 때마다 상자가 접혔다 펴져 원하는 화면으로 돌아가기 어렵다.

지도를 끄는 동안 계속 바뀌는 좌표는 방문 기록이 쌓이지 않게 \`replaceState\`로 지금 주소를 바꾸어 쓴다.
`,
      keyPoints: [
        "좌표·확대·가게·적용한 필터를 넣는다고 했다.",
        "쓰다 만 글과 펼친 상자를 넣지 않는다고 했다.",
        "주소를 받은 사람이나 새로 고침, 뒤로 가기를 기준으로 까닭을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "History API로 만든 앱을 배포했더니 첫 화면에서 눌러 들어가면 되는데 `/products/2`에서 새로 고치면 404다. 원인은?",
      choices: [
        "`pushState`를 부르지 않았다.",
        "서버가 그 주소에 앱의 HTML을 돌려주지 않는다.",
        "`popstate` 이벤트를 등록하지 않았다.",
        "주소에 수가 들어 있어 라우터가 읽지 못한다.",
      ],
      answer: 1,
      explanation: "새로 고치면 브라우저가 서버에 `/products/2`를 요청한다. 서버가 모든 앱 주소에 같은 HTML을 주도록 정해야 한다. 앱 안에서 이동할 때는 서버에 묻지 않아 문제가 보이지 않는다.",
    },
    {
      key: "c2",
      question: "주소에 넣지 않는 것이 알맞은 상태는?",
      choices: [
        "검색어",
        "보고 있는 상품의 번호",
        "쪽 번호",
        "지금 펼쳐진 안내 말풍선",
      ],
      answer: 3,
      explanation: "말풍선은 그 순간의 조작이라 다른 사람에게 보내거나 뒤로 가기로 되돌릴 것이 아니다. 나머지는 주소를 받은 사람도 같은 화면을 보아야 한다.",
    },
    {
      key: "c3",
      question: "상품 상세로 가는 것을 `<button onclick=\"go(2)\">`로 만들었다. 사용자가 할 수 없게 되는 것은?",
      choices: [
        "키보드로 누르기",
        "상품 이름 읽기",
        "새 탭에서 열기",
        "뒤로 가기 단추 누르기",
      ],
      answer: 2,
      explanation: "버튼에는 주소가 없어 새 탭 열기와 주소 복사가 되지 않는다. 버튼도 Enter와 Space로 눌리고, 주소를 바꾼다면 뒤로 가기도 된다. 이동에는 `a`를 쓴다.",
    },
    {
      key: "c4",
      question: "화면이 바뀔 때 `document.title`을 바꾸고 새 제목으로 초점을 옮기는 까닭은?",
      choices: [
        "페이지를 새로 열지 않아 바뀐 것을 브라우저가 알려 주지 않기 때문이다.",
        "초점을 옮기지 않으면 주소가 바뀌지 않기 때문이다.",
        "제목이 없으면 `hashchange`가 일어나지 않기 때문이다.",
        "검색 엔진이 초점을 기준으로 순위를 정하기 때문이다.",
      ],
      answer: 0,
      explanation: "페이지를 새로 열 때는 브라우저가 제목을 바꾸고 낭독기가 읽어 준다. 스크립트로 바꾸면 화면을 보지 않는 사람은 바뀐 것을 모르므로 직접 알린다.",
    },
  ],
  references: [
    { title: "MDN · History API로 작업하기", url: "https://developer.mozilla.org/ko/docs/Web/API/History_API/Working_with_the_History_API", note: "pushState와 popstate" },
    { title: "MDN · Window: hashchange 이벤트 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/hashchange_event", note: "해시가 바뀔 때의 이벤트(영문)" },
  ],
});
