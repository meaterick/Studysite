import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/request-control";

export default defineLesson({
  id: "request-control",
  title: "요청 줄이기, 취소하기, 다시 보내기",
  tier: "supplement",
  requires: ["fetch-loading-errors"],
  goal: "디바운스로 요청의 수를 줄이고, 필요 없어진 요청을 취소하며, 실패의 종류에 따라 간격을 늘려 다시 보낸다.",
  why: "검색 칸에 \"가위\"를 쳤는데 \"가\"의 결과가 보일 때가 있다. 먼저 보낸 요청이 나중에 답했기 때문이다. 내 컴퓨터의 서버는 빨라서 개발할 때는 보이지 않는다.",
  body: md`
### 답은 보낸 순서대로 오지 않는다

연습용 서버의 검색은 검색어가 짧을수록 결과가 많아 늦게 답한다. 실제 서버도 요청마다 걸리는 시간이 다르다.

\`\`\`js-run
let shown = "";

async function search(word) {
  const response = await fetch(\`/api/search?q=\${encodeURIComponent(word)}\`);
  const words = await response.json();
  shown = \`\${word}: \${words.join(", ")}\`;       // 답이 올 때마다 화면을 바꾼다
  console.log(shown);
}

await Promise.all([search("가"), search("가위")]);   // "가"를 치고 바로 "위"를 쳤다
console.log("마지막에 남은 화면 →", shown);
\`\`\`

\`\`\`output
가위: 가위, 가위바위보
가: 가방, 가위, 가위바위보, 가을
마지막에 남은 화면 → 가: 가방, 가위, 가위바위보, 가을
\`\`\`

입력 칸에는 "가위"가 있는데 화면에는 "가"의 결과가 남는다. 이처럼 끝나는 순서에 따라 결과가 달라지는 문제를 **경쟁 상태**라 한다.

### 필요 없어진 요청 취소하기

\`AbortController\`의 \`signal\`을 \`fetch\`에 넘기고 \`abort()\`를 부르면 그 요청이 취소된다. 새로 보낼 때마다 앞의 것을 취소하면 마지막 요청의 결과만 남는다.

\`\`\`js
let controller = null;

async function search(word) {
  controller?.abort();                          // 앞의 요청을 취소한다
  controller = new AbortController();
  try {
    const response = await fetch(url(word), { signal: controller.signal });
    show(await response.json());
  } catch (error) {
    if (error.name === "AbortError") return;    // 내가 취소한 것은 실패가 아니다
    showError();
  }
}
\`\`\`

취소된 \`fetch\`는 \`AbortError\`로 거부된다. 이것을 걸러내지 않으면 글자를 칠 때마다 "검색하지 못했습니다"가 깜박인다. 취소해도 서버가 이미 하고 있던 일은 계속될 수 있으므로, 저장하는 요청을 되돌리는 방법으로 쓰지 않는다.

시간 제한은 \`fetch(url, { signal: AbortSignal.timeout(5000) })\`으로 건다. 5초가 지나면 \`TimeoutError\`로 거부된다. \`fetch\`에는 정해진 시간 제한이 없어, 두지 않으면 아주 오래 기다릴 수 있다.

### 디바운스: 멈춘 뒤에 한 번만

"가위바위보"를 치는 동안 요청 다섯 개를 보낼 필요가 없다. 입력이 있을 때마다 타이머를 새로 맞추면 **마지막 입력에서 정한 시간이 지난 뒤 한 번만** 실행된다. 이것을 디바운스라 한다.

\`\`\`js-run
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);                        // 앞서 맞춘 것을 취소하고
    timer = setTimeout(() => fn(...args), ms);  // 다시 맞춘다
  };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const save = debounce((text) => console.log("저장:", text), 50);

save("ㄱ");
save("가");
await wait(100);
save("가위");
await wait(100);
\`\`\`

\`\`\`output
저장: 가
저장: 가위
\`\`\`

검색은 200~300밀리초, 임시 저장은 1초쯤이 알맞다. 스크롤처럼 계속 이어지는 일에서는 멈출 때까지 기다리지 않고 **정한 간격마다 한 번씩** 실행하는 스로틀을 쓴다. 디바운스는 요청의 수를 줄이지만 순서가 뒤바뀌는 문제를 없애지는 않는다. 취소와 함께 쓴다.

### 다시 보내기

| 결과 | 다시 보내는가 |
| --- | --- |
| 연결 실패, 500, 502, 503, 504 | 시간을 두고 다시 보낸다 |
| 429 (너무 자주 보냄) | 응답의 \`Retry-After\`만큼 기다린 뒤 보낸다 |
| 400, 401, 403, 404 | 보내지 않는다. 같은 답이 온다 |

- 기다리는 시간을 200, 400, 800밀리초처럼 **두 배씩** 늘린다. 이것을 지수 백오프라 한다. 서버가 회복할 틈을 준다.
- 횟수에 한도를 둔다. 보통 세 번쯤이다.
- 사용자가 많으면 기다리는 시간에 무작위 값을 섞는다. 섞지 않으면 모두가 같은 때에 다시 보내 서버가 또 멈춘다.
- \`GET\`처럼 여러 번 보내도 되는 요청에만 자동으로 한다. \`POST\`는 [[lesson:http-json-api]]에서 본 것처럼 두 번 만들어질 수 있다.

:::warn 흔한 오해: 실패하면 바로 여러 번 보내야 성공할 가능성이 높다
서버가 힘들어서 실패한 것이라면 바로 다시 보내는 요청이 부담을 더 키운다. 사용자 만 명이 세 번씩 다시 보내면 요청이 네 배가 된다. 간격을 두고, 횟수를 제한하고, 그래도 안 되면 멈추고 알린다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
function waits(times, first) {
  const result = [];
  for (let i = 0; i < times - 1; i++) result.push(first * 2 ** i);
  return result;
}

const list = waits(4, 200);   // 모두 네 번까지 보낸다
console.log(list.join(" "), list.reduce((sum, ms) => sum + ms, 0));
`,
      expected: "200 400 800 1400",
      explanation: "네 번 보내면 사이가 세 번이다. 200에서 시작해 두 배씩 늘어나고 모두 더하면 1,400밀리초다. 마지막에도 실패하면 더 기다리지 않고 알린다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "지도 화면에서 지도를 끌 때마다 그 지역의 가게를 불러온다. 사용자가 지도를 2초 동안 끌면 `move` 이벤트가 120번 일어난다. 디바운스, 취소, 다시 보내기를 각각 어디에 쓸지 설명하라.",
      answer: md`
- **디바운스:** 지도가 멈춘 뒤 200~300밀리초가 지나면 한 번만 요청한다. 120번이 한 번으로 줄어든다. 끄는 동안에도 가게를 보여 주고 싶으면 스로틀로 0.5초마다 한 번씩 보낸다.
- **취소:** 요청을 보낸 뒤 지도를 또 옮기면 앞 지역의 요청을 취소한다. 앞 지역의 답이 늦게 와서 새 지역의 가게를 덮는 일을 막는다. 취소로 난 \`AbortError\`는 안내하지 않는다.
- **다시 보내기:** 연결 실패나 5xx이면 간격을 두 배씩 늘려 두세 번 다시 보낸다. 그동안 지도를 옮겨 요청이 취소되면 다시 보내는 것도 멈춘다. 읽기만 하는 GET이라 여러 번 보내도 안전하다.
`,
      keyPoints: [
        "디바운스나 스로틀로 요청의 수를 줄인다고 썼다.",
        "앞 지역의 요청을 취소해 늦은 답이 덮는 문제를 막는다고 썼다.",
        "연결 실패나 5xx에만 간격을 늘려 다시 보낸다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "검색에 300ms 디바운스를 넣었더니 요청은 줄었는데, 가끔 앞 검색어의 결과가 남는다. 까닭은?",
      choices: [
        "디바운스가 첫 입력을 보내고 나머지를 버리기 때문이다.",
        "멈췄다가 다시 친 두 요청의 답이 거꾸로 올 수 있기 때문이다.",
        "300ms가 짧아 요청이 겹쳐서 하나로 합쳐지기 때문이다.",
        "디바운스를 쓰면 응답이 저장되어 다시 쓰이기 때문이다.",
      ],
      answer: 1,
      explanation: "디바운스는 보내는 횟수만 줄인다. 한 번 멈췄다가 더 치면 요청이 둘이고, 먼저 보낸 것이 늦게 올 수 있다. 새로 보낼 때 앞의 요청을 취소한다. 디바운스가 남기는 것은 마지막 입력이다.",
    },
    {
      key: "c2",
      question: "404를 받은 요청을 200ms 간격으로 세 번 다시 보내는 코드가 있다. 알맞은 평가는?",
      choices: [
        "간격을 두 배씩 늘리면 성공할 수 있다.",
        "세 번으로는 모자라므로 열 번으로 늘린다.",
        "같은 답이 오므로 다시 보내지 않고 없다고 알린다.",
        "POST로 바꾸어 보내면 만들어진다.",
      ],
      answer: 2,
      explanation: "4xx는 보낸 내용이나 권한의 문제라 그대로 다시 보내도 달라지지 않는다. 다시 보내는 것은 연결 실패나 5xx처럼 시간이 지나면 풀릴 수 있는 경우다.",
    },
    {
      key: "c3",
      question: "`catch`에서 `error.name === \"AbortError\"`를 먼저 확인하는 까닭은?",
      choices: [
        "내가 취소한 요청을 실패로 안내하지 않기 위해서",
        "취소된 요청을 다시 보내기 위해서",
        "`AbortError`는 `catch`로 오지 않기 때문에",
        "서버에 취소했다고 알리기 위해서",
      ],
      answer: 0,
      explanation: "취소도 거부의 한 종류라 `catch`로 온다. 걸러내지 않으면 새 검색을 할 때마다 오류 안내가 나온다. 취소한 것은 더 필요 없는 요청이므로 다시 보내지 않는다.",
    },
    {
      key: "c4",
      question: "서버가 1분 동안 멈췄다가 살아났는데 곧바로 다시 멈췄다. 화면의 코드는 실패하면 정확히 10초 뒤에 다시 보낸다. 알맞은 수정은?",
      choices: [
        "간격을 1초로 줄여 빨리 회복하게 한다.",
        "실패해도 안내하지 않고 계속 보낸다.",
        "GET 대신 POST로 바꾸어 보낸다.",
        "간격을 점점 늘리고 무작위 값을 섞는다.",
      ],
      answer: 3,
      explanation: "모든 사용자의 요청이 같은 때에 몰린 것이다. 늘리면 부담이 줄고, 무작위 값을 섞으면 흩어진다. 간격을 줄이면 더 자주 몰린다.",
    },
  ],
  references: [
    { title: "MDN · AbortController", url: "https://developer.mozilla.org/ko/docs/Web/API/AbortController", note: "요청을 취소하는 방법" },
    { title: "MDN · AbortSignal: timeout() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static", note: "시간 제한 걸기(영문)" },
    { title: "MDN · Retry-After (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After", note: "서버가 알려 주는 기다릴 시간(영문)" },
  ],
});
