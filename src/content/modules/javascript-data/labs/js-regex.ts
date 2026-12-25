import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "제각각인 전화번호 맞추기",
    prompt: md`
휴대 전화 번호를 한 가지 모양으로 저장하고, 화면에는 가운데를 가려 보여 줍니다.

- \`normalizePhone(text)\`: 휴대 전화 번호이면 \`010-1234-5678\` 모양으로, 아니면 \`null\`을 돌려줍니다.
  - \`010 1234 5678\`, \`010.1234.5678\`, \`01012345678\`, 앞뒤에 빈칸이 있는 글을 받아들입니다. 칸을 나누는 글자는 \`-\`, \`.\`, 빈칸 하나이거나 없습니다.
  - \`+82 10-1234-5678\`처럼 \`+82\`로 시작하면 앞의 \`0\`이 빠져 있습니다. 이것도 \`010-1234-5678\`로 바꿉니다.
  - 번호의 앞뒤에 다른 글자가 있으면 \`null\`입니다.
- \`maskPhones(text)\`: 긴 글 속의 \`010-1234-5678\` 모양을 모두 찾아 가운데 네 자리를 \`****\`로 바꿉니다. 나머지 글은 그대로입니다.
`,
    starter: js`
function normalizePhone(text) {
  // TODO: 세 부분을 묶어 꺼내고 다시 잇습니다.
  return text;
}

function maskPhones(text) {
  // TODO: 가운데 네 자리를 가립니다.
  return text;
}

console.log(normalizePhone(" 010 1234 5678 "), normalizePhone("+82 10-1234-5678"));
console.log(maskPhones("문의는 010-1234-5678 또는 010-9876-5432로"));
`,
    tests: js`
test("normalizePhone: 나누는 글자가 달라도 같은 모양이 된다", () => {
  const list = ["010-1234-5678", "010 1234 5678", "010.1234.5678", "01012345678", "  010-1234-5678 "];
  equal(list.map(normalizePhone), Array(5).fill("010-1234-5678"));
});

test("normalizePhone: +82로 시작하면 0을 붙인다", () => {
  equal(["+82 10-1234-5678", "+82-10-1234-5678", "+821012345678"].map(normalizePhone), Array(3).fill("010-1234-5678"));
});

test("normalizePhone: 자릿수가 다르면 null", () => {
  equal(["010-123-5678", "010-1234-567", "010-1234-56789", "", "1234-5678"].map(normalizePhone), [null, null, null, null, null], "차례로 010-123-5678, 010-1234-567, 010-1234-56789, 빈 글, 1234-5678의 결과입니다.");
});

test("normalizePhone: 앞뒤에 다른 글자가 있으면 null", () => {
  equal(["전화 010-1234-5678", "010-1234-5678번", "8010-1234-5678", "010--1234-5678"].map(normalizePhone), [null, null, null, null]);
});

test("maskPhones: 글 속의 번호를 모두 가린다", () => {
  equal(maskPhones("집 010-1234-5678, 회사 010-9876-5432입니다."), "집 010-****-5678, 회사 010-****-5432입니다.");
});

test("maskPhones: 번호가 아닌 것은 그대로 둔다", () => {
  const text = "주문 2027-0116-0042, 가격 1234원";
  equal(maskPhones(text), text, "010으로 시작하지 않으면 가리지 않습니다.");
  equal(maskPhones(""), "");
});
`,
    hints: [
      "글 전체가 번호인지 확인해야 하므로 `^`와 `$`로 감싸고, 나누는 글자가 있을 자리에 `[-. ]?`를 둡니다.",
      "`+`는 되풀이 기호이므로 `\\+`로 적습니다. 앞부분은 `010`이거나 `+82` 뒤에 나누는 글자와 `10`이 오는 두 경우입니다. 둘 다 결과는 `010`입니다.",
      "`text.trim().match(/^(?:010|\\+82[-. ]?10)[-. ]?(\\d{4})[-. ]?(\\d{4})$/)`의 결과가 있으면 `010-${m[1]}-${m[2]}`를 돌려줍니다. 가리기는 `text.replace(/(010-)\\d{4}(-\\d{4})/g, \"$1****$2\")`입니다.",
    ],
    solution: js`
function normalizePhone(text) {
  const m = text.trim().match(/^(?:010|\+82[-. ]?10)[-. ]?(\d{4})[-. ]?(\d{4})$/);
  return m ? \`010-\${m[1]}-\${m[2]}\` : null;
}

function maskPhones(text) {
  return text.replace(/(010-)\d{4}(-\d{4})/g, "$1****$2");
}

console.log(normalizePhone(" 010 1234 5678 "), normalizePhone("+82 10-1234-5678"));
console.log(maskPhones("문의는 010-1234-5678 또는 010-9876-5432로"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "기록 파일 읽기",
    prompt: md`
서버의 기록은 한 줄이 \`2027-01-16 14:05:09 [ERROR] 결제 실패: 시간 초과\` 모양입니다.

- \`parseLine(line)\`: 모양이 맞으면 \`{ date, time, level, message }\`를, 아니면 \`null\`을 돌려줍니다. \`level\`은 \`INFO\`, \`WARN\`, \`ERROR\` 가운데 하나입니다. \`message\`는 앞뒤 빈칸을 뺀 글이고 비어 있으면 안 됩니다.
- \`summarize(text)\`: 여러 줄의 글을 받아 \`{ INFO, WARN, ERROR, broken }\`을 돌려줍니다. 앞의 셋은 줄의 수, \`broken\`은 모양이 맞지 않는 줄의 수입니다. 빈 줄은 세지 않습니다. 줄은 \`\n\`이나 \`\r\n\`으로 나뉩니다.
`,
    starter: js`
function parseLine(line) {
  // TODO: 이름을 붙인 묶음으로 네 부분을 꺼냅니다.
  return null;
}

function summarize(text) {
  const result = { INFO: 0, WARN: 0, ERROR: 0, broken: 0 };
  // TODO: 줄로 나누어 셉니다.
  return result;
}

const sample = [
  "2027-01-16 14:05:09 [ERROR] 결제 실패: 시간 초과",
  "2027-01-16 14:05:11 [INFO] 다시 시도",
  "깨진 줄",
].join("\n");
console.log(parseLine(sample.split("\n")[0]));
console.log(summarize(sample));
`,
    tests: js`
test("parseLine: 네 부분을 꺼낸다", () => {
  equal(parseLine("2027-01-16 14:05:09 [ERROR] 결제 실패: 시간 초과"), { date: "2027-01-16", time: "14:05:09", level: "ERROR", message: "결제 실패: 시간 초과" });
});

test("parseLine: 내용에 대괄호나 날짜가 있어도 된다", () => {
  equal(parseLine("2027-01-16 14:05:09 [INFO]   [장바구니] 2027-01-15 자료 삭제  ")?.message, "[장바구니] 2027-01-15 자료 삭제");
});

test("parseLine: 모양이 다르면 null", () => {
  const wrong = ["", "깨진 줄", "2027-1-16 14:05:09 [INFO] 글", "2027-01-16 14:05 [INFO] 글", "2027-01-16 14:05:09 INFO 글", "2027-01-16 14:05:09 [DEBUG] 글", "2027-01-16 14:05:09 [INFO]   "];
  equal(wrong.filter((line) => parseLine(line) !== null), [], "null이어야 하는데 읽은 줄입니다.");
});

test("parseLine: 앞에 다른 글이 있으면 null", () => {
  equal(parseLine("복사: 2027-01-16 14:05:09 [INFO] 글"), null);
});

const lines = ["2027-01-16 14:05:09 [ERROR] 가", "2027-01-16 14:05:10 [INFO] 나", "2027-01-16 14:05:11 [INFO] 다", "2027-01-16 14:05:12 [WARN] 라", "깨진 줄", ""];

test("summarize: 종류마다 센다", () => {
  equal(summarize(lines.join("\n")), { INFO: 2, WARN: 1, ERROR: 1, broken: 1 });
});

test("summarize: 윈도우의 줄 바꿈도 읽는다", () => {
  equal(summarize(lines.join("\r\n")), { INFO: 2, WARN: 1, ERROR: 1, broken: 1 }, "줄이 \\r\\n으로 나뉜 글입니다.");
});

test("summarize: 빈 글이면 모두 0이다", () => {
  equal([summarize(""), summarize("\n  \n")], [{ INFO: 0, WARN: 0, ERROR: 0, broken: 0 }, { INFO: 0, WARN: 0, ERROR: 0, broken: 0 }], "차례로 빈 글과 빈칸뿐인 줄입니다.");
});
`,
    hints: [
      "한 줄을 읽는 함수가 완성되면 `summarize`는 그 함수의 결과를 세기만 하면 됩니다.",
      "대괄호는 `\\[`와 `\\]`로 적습니다. `message`의 첫 글자를 `\\S`로 정하면 빈칸뿐인 줄이 걸러집니다. 줄은 `/\\r?\\n/`으로 나눕니다.",
      "`/^(?<date>\\d{4}-\\d{2}-\\d{2}) (?<time>\\d{2}:\\d{2}:\\d{2}) \\[(?<level>INFO|WARN|ERROR)\\]\\s*(?<message>\\S.*)$/`를 쓰고 `{ ...m.groups, message: m.groups.message.trimEnd() }`를 돌려줍니다.",
    ],
    solution: js`
const LINE = /^(?<date>\d{4}-\d{2}-\d{2}) (?<time>\d{2}:\d{2}:\d{2}) \[(?<level>INFO|WARN|ERROR)\]\s*(?<message>\S.*)$/;

function parseLine(line) {
  const m = line.match(LINE);
  if (!m) return null;
  const { date, time, level, message } = m.groups;
  return { date, time, level, message: message.trimEnd() };
}

function summarize(text) {
  const result = { INFO: 0, WARN: 0, ERROR: 0, broken: 0 };
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "") continue;
    const parsed = parseLine(line);
    result[parsed ? parsed.level : "broken"]++;
  }
  return result;
}

const sample = [
  "2027-01-16 14:05:09 [ERROR] 결제 실패: 시간 초과",
  "2027-01-16 14:05:11 [INFO] 다시 시도",
  "깨진 줄",
].join("\n");
console.log(parseLine(sample.split("\n")[0]));
console.log(summarize(sample));
`,
  },
]);
