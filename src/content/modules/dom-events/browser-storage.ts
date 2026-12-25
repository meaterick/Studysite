import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/browser-storage";

export default defineLesson({
  id: "browser-storage",
  title: "브라우저 저장소",
  tier: "supplement",
  requires: ["events-listeners", "js-errors-debugging"],
  goal: "새로 고쳐도 남아야 할 값을 `localStorage`에 저장하고, 비어 있거나 깨진 값에도 화면이 열리게 읽는다.",
  why: "긴 글을 쓰다가 실수로 새로 고치면 모두 사라진다. 저장소에 임시로 적어 두면 되살릴 수 있다. 같은 저장소에 로그인 정보를 넣으면 사고가 된다.",
  body: md`
### 변수는 새로 고치면 사라진다

페이지를 새로 고치면 스크립트가 처음부터 다시 실행되고 변수도 처음 값으로 돌아간다. 남겨야 할 값은 브라우저의 저장소에 적는다.

| 저장소 | 남는 기간 | 서버로 가는가 | 쓰임 |
| --- | --- | --- | --- |
| \`localStorage\` | 지울 때까지 | 아니다 | 테마, 글꼴 크기, 임시로 쓴 글 |
| \`sessionStorage\` | 탭을 닫을 때까지 | 아니다 | 여러 단계로 나뉜 폼의 중간 값 |
| 쿠키 | 정한 날까지 | **요청마다 함께 간다** | 로그인 상태. [[lesson:cookies-sessions]]에서 다룬다 |

저장소는 **출처**(프로토콜, 도메인, 포트)마다 따로 있다. 다른 사이트의 값은 읽을 수 없다. 크기는 보통 5MB쯤이다.

### 글만 저장된다

\`\`\`js-run
localStorage.setItem("volume", 30);
console.log(localStorage.getItem("volume"), typeof localStorage.getItem("volume"));
console.log(localStorage.getItem("theme"));              // 없으면 null

localStorage.setItem("user", { name: "민지" });            // 객체를 그대로 넣으면
console.log(localStorage.getItem("user"));               // 내용이 사라진다

localStorage.setItem("user", JSON.stringify({ name: "민지", tags: ["웹"] }));
console.log(JSON.parse(localStorage.getItem("user")).tags[0]);
\`\`\`

\`\`\`output
30 string
null
[object Object]
웹
\`\`\`

객체와 배열은 \`JSON.stringify\`로 글로 바꾸어 넣고 \`JSON.parse\`로 되돌린다. 날짜는 글이 되고, 함수와 \`undefined\`인 속성은 빠진다.

### 읽을 때는 믿지 않는다

저장된 값은 예전 버전의 코드가 쓴 것일 수도, 사용자가 개발자 도구에서 고친 것일 수도 있다. 읽을 때 세 가지를 거친다.

1. **없으면** 기본값을 쓴다.
2. **읽을 수 없으면** \`try/catch\`로 잡아 기본값을 쓴다.
3. **모양이 다르면** 버리거나 알맞게 바꾼다. 처음부터 \`{ version: 1, … }\`처럼 번호를 넣어 두면 나중에 모양을 바꾸기 쉽다.

\`\`\`js
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
\`\`\`

저장도 실패할 수 있다. 자리가 가득 차면 \`setItem\`이 \`QuotaExceededError\`를 던진다. 저장하지 못해도 화면은 계속 쓸 수 있게 한다.

### 언제 저장하는가

상태를 바꾸는 곳마다 저장하는 코드를 흩어 놓으면 하나를 빠뜨리기 쉽다. **상태를 바꾸고 화면을 고치는 함수 한 곳**에서 저장한다. \`localStorage\`는 끝날 때까지 화면이 기다리므로, 글자를 칠 때마다 큰 자료를 쓰지 말고 잠깐 멈췄을 때 한 번만 쓴다. 이 방법은 [[lesson:request-control]]의 디바운스와 같다.

다른 탭에서 값이 바뀌면 \`window\`에 \`storage\` 이벤트가 일어난다. 바꾼 탭 자신에게는 일어나지 않는다.

:::warn 흔한 오해: 내 브라우저에만 있으니 비밀번호를 넣어도 안전하다
같은 페이지에서 실행되는 **모든 스크립트**가 \`localStorage\`를 읽을 수 있다. 페이지에 악성 스크립트가 하나라도 끼어들면 그대로 가져간다. 비밀번호, 로그인 토큰, 주민등록번호 같은 값은 넣지 않는다. 함께 쓰는 컴퓨터에서는 다음 사람도 볼 수 있다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
localStorage.setItem("n", 5);
localStorage.setItem("list", JSON.stringify([1, 2, 3]));
localStorage.removeItem("없는 이름");

const n = localStorage.getItem("n") + 1;
const size = JSON.parse(localStorage.getItem("list")).length;
console.log(n, size, localStorage.getItem("theme") ?? "light");
`,
      expected: "51 3 light",
      explanation: "저장한 수는 글이 되어 나오므로 `\"5\" + 1`은 51이다. 배열은 JSON으로 되돌리면 길이가 3이다. 저장한 적이 없는 이름은 `null`이라 `light`를 쓴다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "장바구니를 `localStorage`에 `[{ id, count }]` 모양으로 저장해 왔다. 새 버전에서 상품마다 `size`를 더하기로 했다. 배포한 날 어떤 사용자에게 어떤 문제가 생기는지 쓰고, 막는 방법을 설명하라.",
      answer: md`
예전에 장바구니를 담아 둔 사용자의 브라우저에는 \`size\`가 없는 자료가 남아 있다. 새 코드가 \`item.size.name\`처럼 읽으면 \`TypeError\`로 화면이 멈춘다. 처음 온 사용자와 개발자에게는 문제가 보이지 않는다.

읽을 때 모양을 확인한다. \`size\`가 없으면 기본 크기를 채워 새 모양으로 바꾸어 다시 저장한다. 저장할 때 \`{ version: 2, items: [...] }\`처럼 번호를 함께 적으면 어떤 모양인지 바로 알 수 있다. 바꿀 수 없는 자료면 버리고 빈 장바구니로 시작한다.
`,
      keyPoints: [
        "예전에 저장한 자료가 남아 있는 사용자의 문제라고 썼다.",
        "새 코드가 없는 속성을 읽어 멈춘다고 설명했다.",
        "읽을 때 모양을 확인해 바꾸거나 버리는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`localStorage.setItem(\"on\", false)`로 저장하고 `if (localStorage.getItem(\"on\"))`으로 확인했다. 결과는?",
      choices: [
        "거짓이다. `false`를 저장했기 때문이다.",
        "거짓이다. 저장하지 못해 `null`이기 때문이다.",
        "참이다. 비어 있지 않은 글 `\"false\"`이기 때문이다.",
        "`TypeError`가 난다. 참·거짓은 저장할 수 없기 때문이다.",
      ],
      answer: 2,
      explanation: "저장하면 글 `\"false\"`가 되고, 비어 있지 않은 글은 참으로 친다. `=== \"true\"`로 비교하거나 JSON으로 저장하고 되돌린다.",
    },
    {
      key: "c2",
      question: "`localStorage`에 넣기에 알맞은 것은?",
      choices: ["로그인 토큰", "고른 테마", "신용카드 번호", "다른 사용자의 연락처"],
      answer: 1,
      explanation: "페이지의 모든 스크립트가 읽을 수 있고 지울 때까지 남는다. 새어 나가도 문제가 없고, 사라져도 다시 정할 수 있는 값만 넣는다.",
    },
    {
      key: "c3",
      question: "쓰던 글을 1초마다 `localStorage`에 저장한다. 비공개 창에서 자리가 없어 `setItem`이 오류를 던졌다. 알맞은 처리는?",
      choices: [
        "오류를 그대로 두어 화면을 멈춘다.",
        "`localStorage`를 모두 지우고 다시 저장한다.",
        "글쓰기를 막고 새로 고치라고 안내한다.",
        "오류를 잡고 글쓰기는 계속하게 하되 임시 저장이 되지 않음을 알린다.",
      ],
      answer: 3,
      explanation: "임시 저장은 도움 기능이므로 실패해도 글쓰기를 막지 않는다. 모르고 있다가 글을 잃지 않게 알려 준다. 모두 지우면 다른 기능이 저장한 값까지 사라진다.",
    },
    {
      key: "c4",
      question: "저장소에서 읽은 값을 `JSON.parse`로 되돌렸다. 저장한 적이 없는 이름이면 결과는?",
      choices: ["`null`", "`undefined`", "`SyntaxError`", "빈 객체"],
      answer: 0,
      explanation: "`getItem`이 `null`을 주고, `JSON.parse(null)`은 글 `\"null\"`을 읽어 `null`을 돌려준다. 그래서 `?? 기본값`으로 이어 쓸 수 있다. 빈 글이 저장되어 있으면 `SyntaxError`가 난다.",
    },
  ],
  references: [
    { title: "MDN · Window: localStorage", url: "https://developer.mozilla.org/ko/docs/Web/API/Window/localStorage", note: "쓰는 방법과 출처의 규칙" },
    { title: "MDN · Web Storage API 사용하기 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API", note: "storage 이벤트와 저장할 수 있는지 확인하기(영문)" },
    { title: "MDN · 저장 공간의 한도와 삭제 기준 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria", note: "브라우저마다 다른 크기의 한도(영문)" },
  ],
});
