import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "디데이 계산하기",
    prompt: md`
날짜는 모두 \`"2027-01-16"\` 모양의 글입니다. 어느 나라의 컴퓨터에서 실행해도 결과가 같아야 합니다.

- \`daysBetween(from, to)\`: \`from\`에서 \`to\`까지의 일수입니다. \`to\`가 앞이면 음수입니다.
- \`dDay(today, target)\`: 남았으면 \`D-22\`, 오늘이면 \`D-Day\`, 지났으면 \`D+3\`을 돌려줍니다.
- \`addDays(date, n)\`: \`n\`일 뒤의 날짜를 같은 모양의 글로 돌려줍니다. \`n\`은 음수일 수 있습니다.
- \`isRealDate(text)\`: 모양이 맞고 달력에 있는 날이면 \`true\`입니다. \`2027-02-30\`은 \`false\`입니다.
`,
    starter: js`
const DAY = 24 * 60 * 60 * 1000;

function daysBetween(from, to) {
  // TODO: 밀리초의 차이를 일수로 바꿉니다.
  return 0;
}

function dDay(today, target) {
  // TODO: 부호에 따라 세 경우로 나눕니다.
  return "D-" + daysBetween(today, target);
}

function addDays(date, n) {
  // TODO: 밀리초로 바꿔 더하고 다시 글로 만듭니다.
  return date;
}

function isRealDate(text) {
  // TODO: 날짜로 바꿨다가 되돌린 글과 비교합니다.
  return /^\d{4}-\d{2}-\d{2}$/.test(text);
}

console.log(daysBetween("2026-12-25", "2027-01-16"), dDay("2026-12-25", "2027-01-16"));
console.log(addDays("2027-01-31", 1), isRealDate("2027-02-30"));
`,
    tests: js`
test("daysBetween: 달과 해를 넘는 일수", () => {
  equal([daysBetween("2026-12-25", "2027-01-16"), daysBetween("2027-01-16", "2027-01-16"), daysBetween("2027-01-16", "2027-01-10")], [22, 0, -6]);
});

test("daysBetween: 윤년과 시계가 바뀌는 날", () => {
  equal([daysBetween("2028-02-28", "2028-03-01"), daysBetween("2027-02-28", "2027-03-01"), daysBetween("2027-03-13", "2027-03-15")], [2, 1, 2], "차례로 윤년, 평년, 뉴욕의 시계가 바뀌는 날입니다.");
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

test("isRealDate: 달력에 있는 날만 참", () => {
  equal(["2027-01-31", "2028-02-29", "2027-12-31"].map(isRealDate), [true, true, true]);
  equal(["2027-02-29", "2027-02-30", "2027-04-31", "2027-13-01", "2027-00-10", "2027-01-00"].map(isRealDate), Array(6).fill(false), "차례로 2027-02-29, 2027-02-30, 2027-04-31, 2027-13-01, 2027-00-10, 2027-01-00입니다.");
});

test("isRealDate: 모양이 다르면 거짓", () => {
  equal(["", "2027-1-5", "2027/01/05", "2027-01-05T00:00", "내일"].map(isRealDate), Array(5).fill(false));
});
`,
    hints: [
      "날짜만 적은 글은 `Date.parse`가 세계 시각의 자정으로 읽습니다. 두 글을 같은 방법으로 바꾸므로 시간대를 따로 맞출 필요가 없습니다.",
      "`isRealDate`는 읽을 수 없는 글을 먼저 걸러야 합니다. `getTime()`이 `NaN`인 날짜에 `toISOString()`을 부르면 `RangeError`가 납니다.",
      "`addDays`는 `new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10)`입니다. `isRealDate`는 모양을 확인한 뒤 `const ms = Date.parse(text);`가 `NaN`이 아니고 `new Date(ms).toISOString().slice(0, 10) === text`인지 봅니다.",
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
    title: "글을 쓴 때 보여 주기",
    prompt: md`
댓글을 쓴 때를 보여 줍니다. 시각은 \`"2027-01-15T20:00:00Z"\`처럼 시간대가 있는 글입니다.

- \`dateIn(iso, timeZone)\`: 그 시각에 그 시간대의 날짜를 \`"2027-01-16"\` 모양으로 돌려줍니다. \`formatToParts\`는 \`[{ type: "month", value: "01" }, { type: "literal", value: "/" }, …]\`처럼 조각의 배열을 돌려줍니다.
- \`timeAgo(iso, now)\`: \`now\`에서 본 표시를 돌려줍니다. 남는 시간은 버립니다.

| 지난 시간 | 표시 |
| --- | --- |
| 1분 미만이거나 \`now\`보다 뒤 | \`방금\` |
| 1시간 미만 | \`5분 전\` |
| 24시간 미만 | \`3시간 전\` |
| 7일 미만 | \`2일 전\` |
| 그 이상 | 서울의 날짜 \`2027-01-16\` |
`,
    starter: js`
function dateIn(iso, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const parts = format.formatToParts(new Date(iso));
  // TODO: parts에서 year, month, day의 값을 찾아 잇습니다.
  return iso.slice(0, 10);
}

function timeAgo(iso, now) {
  // TODO: 지난 시간을 구해 표의 순서대로 나눕니다.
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

test("dateIn: 서울의 자정 앞뒤", () => {
  equal([dateIn("2026-12-31T14:59:59Z", "Asia/Seoul"), dateIn("2026-12-31T15:00:00Z", "Asia/Seoul")], ["2026-12-31", "2027-01-01"]);
});

test("dateIn: 한 자리 달과 날도 두 자리로", () => {
  equal(dateIn("2027-03-05T03:00:00+09:00", "Asia/Seoul"), "2027-03-05");
});

const at = "2027-01-15T20:00:00Z";
const after = (seconds) => timeAgo(at, new Date(Date.parse(at) + seconds * 1000).toISOString());

test("timeAgo: 1분 미만은 방금", () => {
  equal([after(0), after(59), after(-30)], ["방금", "방금", "방금"], "차례로 0초, 59초, 30초 앞선 시각입니다.");
});

test("timeAgo: 분과 시간은 버림한다", () => {
  equal([after(60), after(59 * 60 + 59), after(3600), after(24 * 3600 - 1)], ["1분 전", "59분 전", "1시간 전", "23시간 전"], "차례로 1분, 59분 59초, 1시간, 23시간 59분 59초 뒤입니다.");
});

test("timeAgo: 7일 미만은 일수", () => {
  equal([after(24 * 3600), after(7 * 24 * 3600 - 1)], ["1일 전", "6일 전"]);
});

test("timeAgo: 7일부터는 서울의 날짜", () => {
  equal([after(7 * 24 * 3600), after(400 * 24 * 3600)], ["2027-01-16", "2027-01-16"], "세계 시각으로는 15일이지만 서울에서는 16일입니다.");
});

test("timeAgo: now의 시간대가 달라도 같은 시각이다", () => {
  equal(timeAgo(at, "2027-01-16T08:00:00+09:00"), "3시간 전", "서울의 16일 8시는 세계 시각의 15일 23시입니다.");
});
`,
    hints: [
      "`timeAgo`는 지난 시간을 분으로 구한 뒤 작은 경우부터 확인하면 조건이 짧아집니다.",
      "두 시각은 글이므로 `Date.parse`로 바꾼 뒤 뺍니다. `now`가 앞서면 음수이고, 1분보다 작다는 조건에 함께 걸립니다. 버림은 `Math.floor`입니다.",
      "`const get = (type) => parts.find((p) => p.type === type).value;`로 값을 찾아 `${get(\"year\")}-${get(\"month\")}-${get(\"day\")}`를 돌려줍니다. `const minutes = Math.floor((Date.parse(now) - Date.parse(iso)) / 60000);`에서 `minutes < 1`, `< 60`, `< 24 * 60`, `< 7 * 24 * 60`의 순서로 나눕니다.",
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
