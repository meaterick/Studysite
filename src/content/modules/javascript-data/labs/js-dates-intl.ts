import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "디데이 계산하기",
    prompt: md`
두 날짜 사이의 일수를 구해 \`D-22\`처럼 표시하는 함수와, 날짜를 계산하고 확인하는 함수를 완성합니다. 날짜는 모두 \`"2027-01-16"\` 형식의 문자열로 전달받습니다. 어느 지역의 컴퓨터에서 실행해도 결과가 같아야 합니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`daysBetween(from, to)\` | 두 날짜 | \`from\`부터 \`to\`까지의 일수(수) |
| \`dDay(today, target)\` | 오늘 날짜, 목표 날짜 | 남거나 지난 일수를 나타내는 문자열 |
| \`addDays(date, n)\` | 날짜, 더할 일수 | \`n\`일 뒤의 날짜(같은 형식의 문자열) |
| \`isRealDate(text)\` | 확인할 문자열 | 달력에 있는 날짜이면 \`true\`, 아니면 \`false\` |

**규칙**

1. \`daysBetween\`은 \`to\`가 \`from\`보다 앞이면 음수를 반환합니다.
2. \`dDay\`는 목표 날짜까지 22일이 남았으면 \`D-22\`, 목표 날짜가 오늘이면 \`D-Day\`, 3일이 지났으면 \`D+3\`을 반환합니다.
3. \`addDays\`의 \`n\`은 0이나 음수일 수 있습니다. 음수이면 앞의 날짜를 반환합니다.
4. \`isRealDate\`는 \`2027-1-5\`처럼 형식이 다른 문자열과 \`2027-02-30\`처럼 달력에 없는 날짜에 \`false\`를 반환합니다.

**예**

| 호출 | 결과 |
| --- | --- |
| \`daysBetween("2026-12-25", "2027-01-16")\` | \`22\` |
| \`dDay("2027-01-19", "2027-01-16")\` | \`"D+3"\` |
| \`addDays("2027-03-01", -1)\` | \`"2027-02-28"\` |
| \`isRealDate("2027-02-30")\` | \`false\` |
`,
    starter: js`
const DAY = 24 * 60 * 60 * 1000;

function daysBetween(from, to) {
  // TODO: 두 날짜를 밀리초로 바꿔 빼고, 하루의 밀리초로 나눕니다.
  return 0;
}

function dDay(today, target) {
  // TODO: 일수가 0인 경우, 양수인 경우, 음수인 경우로 나눕니다.
  return "D-" + daysBetween(today, target);
}

function addDays(date, n) {
  // TODO: 날짜를 밀리초로 바꿔 n일을 더하고, 다시 문자열로 만듭니다.
  return date;
}

function isRealDate(text) {
  // TODO: 형식이 맞으면 날짜로 바꿨다가 다시 문자열로
  // 만들어 text와 비교합니다.
  return /^\d{4}-\d{2}-\d{2}$/.test(text);
}

console.log(daysBetween("2026-12-25", "2027-01-16"), dDay("2026-12-25", "2027-01-16"));
console.log(addDays("2027-01-31", 1), isRealDate("2027-02-30"));
`,
    tests: js`
test("daysBetween: 달과 해를 넘는 일수", () => {
  equal([daysBetween("2026-12-25", "2027-01-16"), daysBetween("2027-01-16", "2027-01-16"), daysBetween("2027-01-16", "2027-01-10")], [22, 0, -6]);
});

test("daysBetween: 윤년과 서머타임이 시작하는 날", () => {
  equal([daysBetween("2028-02-28", "2028-03-01"), daysBetween("2027-02-28", "2027-03-01"), daysBetween("2027-03-13", "2027-03-15")], [2, 1, 2], "차례로 윤년의 2월 말, 평년의 2월 말, 뉴욕에서 서머타임이 시작하는 기간입니다.");
});

test("dDay: 남은 날, 오늘, 지난 날", () => {
  equal([dDay("2026-12-25", "2027-01-16"), dDay("2027-01-16", "2027-01-16"), dDay("2027-01-19", "2027-01-16")], ["D-22", "D-Day", "D+3"]);
  equal([dDay("2027-01-15", "2027-01-16"), dDay("2027-01-17", "2027-01-16")], ["D-1", "D+1"], "차례로 하루 전과 하루 뒤입니다.");
});

test("addDays: 달과 해의 끝을 넘는다", () => {
  equal([addDays("2027-01-31", 1), addDays("2026-12-31", 1), addDays("2028-02-28", 1), addDays("2027-01-01", 365)], ["2027-02-01", "2027-01-01", "2028-02-29", "2028-01-01"]);
});

test("addDays: 0일과 음수", () => {
  equal([addDays("2027-03-01", 0), addDays("2027-03-01", -1), addDays("2028-03-01", -1)], ["2027-03-01", "2027-02-28", "2028-02-29"]);
});

test("isRealDate: 달력에 있는 날짜만 true", () => {
  equal(["2027-01-31", "2028-02-29", "2027-12-31"].map(isRealDate), [true, true, true]);
  equal(["2027-02-29", "2027-02-30", "2027-04-31", "2027-13-01", "2027-00-10", "2027-01-00"].map(isRealDate), Array(6).fill(false), "차례로 2027-02-29, 2027-02-30, 2027-04-31, 2027-13-01, 2027-00-10, 2027-01-00입니다.");
});

test("isRealDate: 형식이 다르면 false", () => {
  equal(["", "2027-1-5", "2027/01/05", "2027-01-05T00:00", "내일"].map(isRealDate), Array(5).fill(false));
});
`,
    hints: [
      "`daysBetween`을 먼저 완성합니다. `Date.parse`로 두 날짜를 밀리초로 바꾸고, `to`의 값에서 `from`의 값을 뺀 뒤 `DAY`로 나눕니다. 두 문자열을 모두 UTC의 0시로 해석하므로 시간대를 따로 맞추지 않아도 됩니다. `dDay`는 이 함수의 결과를 0과 비교합니다.",
      "`dDay`에서 날짜가 지났으면 일수가 `-3`처럼 음수입니다. 일수를 변수 `left`에 저장했다면 `-left`로 부호를 바꿔 `D+3`으로 표시합니다. `isRealDate`에서는 `Date.parse`의 결과가 `NaN`인지 먼저 확인합니다. `NaN`으로 만든 `Date`에서 `toISOString()`을 호출하면 `RangeError`가 발생합니다.",
      "`addDays`는 `new Date(Date.parse(date) + n * DAY)`를 만든 뒤 `.toISOString().slice(0, 10)`을 반환합니다. `isRealDate`는 형식을 확인한 다음 `const ms = Date.parse(text);`를 구합니다. `Number.isNaN(ms)`이면 `false`를 반환합니다. 아니면 `new Date(ms).toISOString().slice(0, 10) === text`를 반환합니다.",
    ],
    solution: js`
const DAY = 24 * 60 * 60 * 1000;

function daysBetween(from, to) {
  return (Date.parse(to) - Date.parse(from)) / DAY;
}

function dDay(today, target) {
  const left = daysBetween(today, target);
  if (left === 0) return "D-Day";
  return left > 0 ? \`D-\${left}\` : \`D+\${-left}\`;
}

function addDays(date, n) {
  return new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const ms = Date.parse(text);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === text;
}

console.log(daysBetween("2026-12-25", "2027-01-16"), dDay("2026-12-25", "2027-01-16"));
console.log(addDays("2027-01-31", 1), isRealDate("2027-02-30"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "댓글을 작성한 시각 표시하기",
    prompt: md`
댓글 목록에 작성한 시각을 \`5분 전\`이나 \`2027-01-16\`처럼 표시하는 두 함수를 완성합니다. 시각은 \`"2027-01-15T20:00:00Z"\`처럼 시간대가 있는 문자열로 전달받습니다.

**\`dateIn(iso, timeZone)\`**

- 전달받는 값: 시각 \`iso\`와 \`"Asia/Seoul"\` 같은 시간대의 이름 \`timeZone\`
- 반환하는 값: 그 시각에 해당 시간대의 날짜. \`"2027-01-16"\` 형식의 문자열

시작 코드의 \`format\`은 연도를 네 자리로, 월과 일을 두 자리로 표기하는 형식 객체입니다. \`format.formatToParts(시각)\`은 표기한 결과를 연, 월, 일과 기호로 나눈 배열을 반환합니다. 원소는 아래와 같은 객체이고, \`type\`은 종류, \`value\`는 표기한 문자열입니다. \`literal\`은 사이에 들어간 기호입니다.

\`\`\`js
[
  { type: "month", value: "01" },
  { type: "literal", value: "/" },
  { type: "day", value: "16" },
  { type: "literal", value: "/" },
  { type: "year", value: "2027" },
]
\`\`\`

**\`timeAgo(iso, now)\`**

- 전달받는 값: 댓글을 작성한 시각 \`iso\`와 현재 시각 \`now\`
- 반환하는 값: 지난 시간에 따라 다음 표에서 정한 문자열

| 지난 시간 | 반환하는 문자열의 예 |
| --- | --- |
| 1분 미만이거나 \`iso\`가 \`now\`보다 뒤 | \`방금\` |
| 1시간 미만 | \`5분 전\` |
| 24시간 미만 | \`3시간 전\` |
| 7일 미만 | \`2일 전\` |
| 7일 이상 | 서울의 날짜 \`2027-01-16\` |

단위보다 작은 나머지는 버립니다. 5분 30초가 지났으면 \`5분 전\`입니다.

**예**

| 호출 | 결과 |
| --- | --- |
| \`dateIn("2027-01-15T20:00:00Z", "Asia/Seoul")\` | \`"2027-01-16"\` |
| \`dateIn("2027-01-15T20:00:00Z", "America/New_York")\` | \`"2027-01-15"\` |
| \`timeAgo("2027-01-15T20:00:00Z", "2027-01-15T20:05:30Z")\` | \`"5분 전"\` |
`,
    starter: js`
function dateIn(iso, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const parts = format.formatToParts(new Date(iso));
  // TODO: parts에서 type이 year, month, day인 원소의 value를
  // 찾아 "-"로 연결합니다.
  return iso.slice(0, 10);
}

function timeAgo(iso, now) {
  // TODO: 지난 시간을 분으로 구해 표의 순서대로 확인합니다.
  return dateIn(iso, "Asia/Seoul");
}

console.log(dateIn("2027-01-15T20:00:00Z", "Asia/Seoul"), dateIn("2027-01-15T20:00:00Z", "America/New_York"));
console.log(timeAgo("2027-01-15T20:00:00Z", "2027-01-15T20:05:30Z"));
`,
    tests: js`
test("dateIn: 시간대마다 다른 날짜", () => {
  const at = "2027-01-15T20:00:00Z";
  equal([dateIn(at, "Asia/Seoul"), dateIn(at, "America/New_York"), dateIn(at, "UTC")], ["2027-01-16", "2027-01-15", "2027-01-15"]);
});

test("dateIn: 서울의 0시 직전과 0시", () => {
  equal([dateIn("2026-12-31T14:59:59Z", "Asia/Seoul"), dateIn("2026-12-31T15:00:00Z", "Asia/Seoul")], ["2026-12-31", "2027-01-01"]);
});

test("dateIn: 한 자리 월과 일도 두 자리로", () => {
  equal(dateIn("2027-03-05T03:00:00+09:00", "Asia/Seoul"), "2027-03-05");
});

const at = "2027-01-15T20:00:00Z";
const after = (seconds) => timeAgo(at, new Date(Date.parse(at) + seconds * 1000).toISOString());

test("timeAgo: 1분 미만은 방금", () => {
  equal([after(0), after(59), after(-30)], ["방금", "방금", "방금"], "차례로 0초 뒤, 59초 뒤, 30초 앞의 시각에서 본 결과입니다.");
});

test("timeAgo: 분과 시간은 버림한다", () => {
  equal([after(60), after(59 * 60 + 59), after(3600), after(24 * 3600 - 1)], ["1분 전", "59분 전", "1시간 전", "23시간 전"], "차례로 1분, 59분 59초, 1시간, 23시간 59분 59초 뒤입니다.");
});

test("timeAgo: 7일 미만은 일수", () => {
  equal([after(24 * 3600), after(7 * 24 * 3600 - 1)], ["1일 전", "6일 전"]);
});

test("timeAgo: 7일부터는 서울의 날짜", () => {
  equal([after(7 * 24 * 3600), after(400 * 24 * 3600)], ["2027-01-16", "2027-01-16"], "작성한 시각은 UTC로는 15일이지만 서울에서는 16일입니다.");
});

test("timeAgo: now의 시간대가 달라도 같은 시각이다", () => {
  equal(timeAgo(at, "2027-01-16T08:00:00+09:00"), "3시간 전", "서울의 16일 8시는 UTC로 15일 23시입니다.");
});
`,
    hints: [
      "`dateIn`은 `parts`에서 `type`이 `\"year\"`인 원소, `\"month\"`인 원소, `\"day\"`인 원소를 차례로 찾아 `value`를 연결합니다. `timeAgo`는 지난 시간을 분으로 구한 뒤, 표의 위쪽부터 조건을 확인하고 바로 반환합니다.",
      "두 시각은 문자열이므로 `Date.parse`로 밀리초로 바꾼 뒤 뺍니다. `iso`가 `now`보다 뒤이면 결과가 음수이므로 1분보다 작다는 조건에 함께 해당합니다. 나머지를 버릴 때는 `Math.floor`를 사용합니다. 반올림하면 59초가 `1분 전`이 됩니다.",
      "`dateIn`에서 `const get = (type) => parts.find((part) => part.type === type).value;`를 만듭니다. 그리고 `${get(\"year\")}-${get(\"month\")}-${get(\"day\")}`를 템플릿 문자열로 반환합니다. `timeAgo`에서는 `const minutes = Math.floor((Date.parse(now) - Date.parse(iso)) / 60_000);`을 구합니다. 조건은 `minutes < 1`, `minutes < 60`, `minutes < 24 * 60`, `minutes < 7 * 24 * 60`의 순서로 확인합니다. 시간은 `Math.floor(minutes / 60)`, 일은 `Math.floor(minutes / (24 * 60))`으로 구합니다. 7일 이상이면 `dateIn(iso, \"Asia/Seoul\")`을 반환합니다.",
    ],
    solution: js`
function dateIn(iso, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const parts = format.formatToParts(new Date(iso));
  const get = (type) => parts.find((part) => part.type === type).value;
  return \`\${get("year")}-\${get("month")}-\${get("day")}\`;
}

function timeAgo(iso, now) {
  const minutes = Math.floor((Date.parse(now) - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "방금";
  if (minutes < 60) return \`\${minutes}분 전\`;
  if (minutes < 24 * 60) return \`\${Math.floor(minutes / 60)}시간 전\`;
  if (minutes < 7 * 24 * 60) return \`\${Math.floor(minutes / (24 * 60))}일 전\`;
  return dateIn(iso, "Asia/Seoul");
}

console.log(dateIn("2027-01-15T20:00:00Z", "Asia/Seoul"), dateIn("2027-01-15T20:00:00Z", "America/New_York"));
console.log(timeAgo("2027-01-15T20:00:00Z", "2027-01-15T20:05:30Z"));
`,
  },
]);
