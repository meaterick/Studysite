import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-dates-intl";

export default defineLesson({
  id: "js-dates-intl",
  title: "날짜와 시간, 나라별 표기",
  tier: "core",
  requires: ["js-strings-unicode", "js-numbers-precision"],
  goal: "시각과 날짜를 구분해 저장하고 계산하며, Intl로 시간대와 나라에 맞게 보여 준다.",
  why: "서울에서는 맞게 나오던 생일이 뉴욕의 사용자에게는 하루 전으로 보이고, 아침 9시 전에만 '오늘의 할 일'이 어제 것으로 나온다. 둘 다 시간대를 빠뜨린 코드에서 생긴다.",
  body: md`
### 시각은 하나의 수다

\`Date\`는 1970년 1월 1일 0시(세계 시각)부터 흐른 **밀리초** 하나를 담는다. 시간대는 담지 않는다. 그래서 빼면 흐른 시간이 되고, 어느 나라에서 만들었든 같은 시각이면 같은 수다.

\`\`\`js-run
const start = new Date("2027-01-16T09:30:00+09:00");   // 서울의 오전 9시 30분
const end = new Date("2027-01-16T11:00:00+09:00");

console.log(start.getTime());
console.log(start.toISOString());        // 세계 시각으로 적은 글. 끝의 Z가 그 표시다
console.log((end - start) / 60_000);     // 분
\`\`\`

\`\`\`output
1800059400000
2027-01-16T00:30:00.000Z
90
\`\`\`

두 \`Date\`를 \`===\`로 비교하면 서로 다른 객체이므로 거짓이다. 같은 시각인지는 \`getTime()\`으로 비교한다.

### 같아 보이는 글의 다른 뜻

| 적은 글 | \`new Date(글)\`이 읽는 뜻 | 서울의 시계 | 뉴욕의 시계 |
| --- | --- | --- | --- |
| \`2027-01-16\` | **세계 시각**의 자정 | 16일 09:00 | **15일** 19:00 |
| \`2027-01-16T00:00\` | **실행하는 컴퓨터**의 자정 | 컴퓨터마다 다르다 | 컴퓨터마다 다르다 |
| \`2027-01-16T00:00+09:00\` | 서울의 자정 | 16일 00:00 | **15일** 10:00 |

저장하는 값에 따라 다음과 같이 나눈다.

- **시각**(글을 쓴 때, 예약 시작): 시간대까지 적은 \`toISOString()\`의 글이나 밀리초로 저장한다.
- **날짜**(생일, 휴일): \`"2027-01-16"\`이라는 글 그대로 저장한다. 시각으로 바꾸면 지역에 따라 하루가 밀린다.

### 날짜만 계산하기

날짜끼리의 계산은 **둘 다 세계 시각의 자정**으로 바꿔서 한다. 어떤 나라는 한 해에 두 번 시계를 한 시간씩 바꾸어(서머타임) 하루가 23시간이나 25시간인 날이 있지만, 세계 시각의 하루는 언제나 24시간이다.

\`\`\`js-run
const DAY = 86_400_000;                                  // 24 × 60 × 60 × 1000
const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;
const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);

console.log(daysBetween("2026-12-25", "2027-01-16"));
console.log(addDays("2027-01-31", 1), addDays("2027-03-01", -1));

// 다음 달의 0일은 이번 달의 마지막 날이다
const lastDay = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
console.log(lastDay(2027, 2), lastDay(2028, 2));
\`\`\`

\`\`\`output
22
2027-02-01 2027-02-28
28 29
\`\`\`

- \`Date.UTC(2027, 0, 16)\`이 1월 16일이다. **월은 0부터** 센다. \`getMonth()\`의 값도 0~11이다.
- 넘치는 날은 다음 달로 넘어간다. 크롬에서 \`new Date("2027-02-30")\`은 오류가 아니라 3월 2일이 된다. 입력한 날짜가 있는 날인지는 **다시 글로 바꿔 처음 글과 같은지**로 확인한다.
- 읽을 수 없는 글이면 \`getTime()\`이 \`NaN\`이다.

### 보여 주기는 Intl에 맡긴다

같은 시각도 나라마다 쓰는 순서와 기호가 다르다. 글을 직접 잇지 말고 \`Intl\`에 언어와 시간대를 넘긴다.

\`\`\`js-run
const at = new Date("2027-01-15T20:00:00Z");
for (const timeZone of ["Asia/Seoul", "America/New_York"]) {
  const options = { timeZone, dateStyle: "long", timeStyle: "short" };
  console.log(new Intl.DateTimeFormat("ko-KR", options).format(at));
}

const relative = new Intl.RelativeTimeFormat("ko", { numeric: "auto" });
console.log(relative.format(-1, "day"), "/", relative.format(3, "day"));
\`\`\`

\`\`\`output
2027년 1월 16일 오전 5:00
2027년 1월 15일 오후 3:00
어제 / 3일 후
\`\`\`

\`timeZone\`을 적지 않으면 실행하는 컴퓨터의 시간대로 보여 준다. 사용자 화면에서는 그것이 맞는 경우가 많다.

수도 \`Intl.NumberFormat\`으로 바꾼다.

| 설정(\`"ko-KR"\`) | 수 | 결과 |
| --- | --- | --- |
| 없음 | 1234567.891 | 1,234,567.891 |
| \`{ style: "currency", currency: "KRW" }\` | 12000 | ₩12,000 |
| \`{ notation: "compact" }\` | 12345678 | 1235만 |
| \`{ style: "percent", maximumFractionDigits: 1 }\` | 0.1234 | 12.3% |

목록처럼 여러 번 쓸 때는 형식을 한 번만 만들어 변수에 두고 \`format\`을 되풀이해 부른다.

날짜, 시각, 시간대가 붙은 시각을 서로 다른 형으로 나눈 \`Temporal\`이 새로 생겼다. 아직 모든 브라우저가 지원하지는 않으므로 여기서는 \`Date\`를 쓴다.

:::warn 흔한 오해: \`new Date().toISOString().slice(0, 10)\`이 오늘 날짜다
\`toISOString()\`은 세계 시각으로 적는다. 서울은 9시간 앞서므로 **자정부터 오전 9시까지는 어제 날짜**가 나온다. 낮에 시험하면 드러나지 않는다. 오늘 날짜는 시간대를 넘긴 \`Intl.DateTimeFormat\`으로 구한다. 실습 2에서 만든다.
:::
`,
  experiment: {
    title: "날짜를 적은 글과 시간대",
    diagram: "js-time-zones",
    instructions: md`
1. 글을 \`2027-01-16\`으로 두고 컴퓨터를 서울, 런던, 뉴욕으로 바꾸십시오. 주황색 선과 \`getDate()\`를 확인하십시오.
2. \`2027-01-16T00:00\`으로 바꿔 같은 일을 하십시오. 이번에는 무엇이 움직입니까?
3. 끝에 \`Z\`나 \`+09:00\`을 적은 글에서 컴퓨터를 바꾸면 달라지는 것과 그대로인 것을 나누십시오.
`,
    expected: md`
- 날짜만 적으면 선은 움직이지 않는다. 세계 시각의 자정 하나로 정해지기 때문이다. 뉴욕 컴퓨터에서는 아직 15일 저녁이라 \`getDate()\`가 15다.
- 시간까지 적고 시간대를 빠뜨리면 선이 움직인다. 같은 글이 컴퓨터마다 다른 시각이 되고, \`getDate()\`는 언제나 16이다.
- 시간대를 적으면 가리키는 시각과 \`toISOString()\`은 그대로다. 컴퓨터를 바꾸면 \`getDate()\`와 \`getHours()\`만 달라진다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const a = new Date("2027-01-01T00:00:00Z");
const b = new Date("2027-01-01T09:00:00+09:00");
const c = new Date("2027-01-03T00:00:00Z");

console.log(a === b, a.getTime() === b.getTime(), a.getUTCMonth(), (c - a) / 86_400_000);
`,
      expected: "false true 0 2",
      explanation: "`a`와 `b`는 따로 만든 객체라 `===`는 거짓이지만, 서울의 9시는 세계 시각의 0시이므로 같은 시각이다. 1월은 0이고, 1일과 3일의 차이는 이틀이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "생일 `\"1999-03-02\"`를 `new Date(생일)`로 바꿔 저장하고 `getMonth() + 1`과 `getDate()`로 보여 준다. 서울에서는 맞는데 미국의 사용자에게는 3월 1일로 나온다. 까닭과 고치는 방법을 쓰라.",
      answer: md`
날짜만 적은 글은 세계 시각의 자정으로 읽힌다. 미국은 세계 시각보다 늦으므로 그 순간 그곳의 달력은 아직 3월 1일이고, \`getDate()\`는 실행하는 컴퓨터의 달력으로 읽는다.

생일은 시각이 아니라 날짜이므로 글 그대로 저장하고, 보여 줄 때 글을 나눈다.

\`\`\`js
const [year, month, day] = "1999-03-02".split("-").map(Number);
label.textContent = \`\${month}월 \${day}일\`;
\`\`\`

\`Date\`를 꼭 써야 하면 읽을 때도 세계 시각으로 맞춰 \`getUTCDate()\`나 \`timeZone: "UTC"\`를 쓴다.
`,
      keyPoints: [
        "날짜만 적은 글이 세계 시각의 자정으로 읽힌다고 썼다.",
        "`getDate()`가 실행하는 컴퓨터의 시간대를 쓴다고 썼다.",
        "생일을 날짜 글로 저장하거나 세계 시각으로 읽었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`new Date(Date.UTC(2027, 1, 1))`이 가리키는 날은?",
      choices: ["2027년 1월 1일", "2027년 1월 2일", "2026년 12월 1일", "2027년 2월 1일"],
      answer: 3,
      explanation: "월은 0부터 세므로 1은 2월이다. 날은 1부터 센다. 글로 적을 때의 `\"2027-01-01\"`은 1월이라 둘을 섞으면 한 달이 어긋난다.",
    },
    {
      key: "c2",
      question: "뉴욕의 컴퓨터에서 `new Date(\"2027-01-16\").getDate()`의 값은? (겨울의 뉴욕은 세계 시각보다 5시간 늦다)",
      choices: ["15", "16", "17", "NaN"],
      answer: 0,
      explanation: "날짜만 적은 글은 세계 시각의 1월 16일 0시다. 그때 뉴욕은 15일 19시이므로 15가 나온다.",
    },
    {
      key: "c3",
      question: "서울에서 1월 16일 오전 8시에 `new Date().toISOString().slice(0, 10)`을 실행하면?",
      choices: ["`\"2027-01-16\"`", "`\"2027-01-17\"`", "`\"2027-01-15\"`", "`\"2027-0-16\"`"],
      answer: 2,
      explanation: "서울의 오전 8시는 세계 시각으로 전날 23시다. 오전 9시가 지나야 16일이 되므로, 아침에만 어제 날짜가 나오는 오류가 된다.",
    },
    {
      key: "c4",
      question: "두 날짜 사이의 일수를 구할 때 둘 다 세계 시각의 자정으로 바꿔 빼는 까닭은?",
      choices: [
        "세계 시각으로 바꾸면 밀리초가 사라진다.",
        "서머타임이 있는 곳에서는 하루가 24시간이 아닌 날이 있다.",
        "`Date`는 세계 시각의 날짜만 뺄 수 있다.",
        "윤년을 계산하지 않아도 되기 때문이다.",
      ],
      answer: 1,
      explanation: "시계를 바꾸는 날은 23시간이나 25시간이라 지역의 자정끼리 빼면 24시간으로 나누어떨어지지 않는다. 뺄셈은 어느 시각끼리도 되고, 윤년은 Date가 이미 계산한다.",
    },
    {
      key: "c5",
      question: "온라인 강의가 시작하는 때를 저장해 나라마다 그곳의 시계로 보여 주려고 한다. 저장할 값으로 알맞은 것은?",
      choices: [
        "`\"2027-01-16\"`",
        "`\"2027-01-16T19:00\"`",
        "`\"2027-01-16T10:00:00.000Z\"`",
        "\"1월 16일 저녁 7시\"",
      ],
      answer: 2,
      explanation: "한 시각을 정확히 가리키려면 시간대가 있어야 한다. 둘째는 읽는 컴퓨터마다 다른 시각이 된다. 저장한 시각은 보여 줄 때 Intl이 그곳의 시간대로 바꾼다.",
    },
  ],
  references: [
    { title: "MDN · Date", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Date", note: "날짜 글을 읽는 규칙" },
    { title: "MDN · Intl.DateTimeFormat", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat", note: "시간대와 모양을 정하는 설정" },
    { title: "MDN · Temporal", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal", note: "새 날짜 API와 지원하는 브라우저 (영문)" },
  ],
});
