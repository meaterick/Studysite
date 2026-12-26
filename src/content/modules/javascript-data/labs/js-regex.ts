import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "전화번호의 형식 통일하기",
    prompt: md`
고객이 서로 다른 형식으로 입력한 휴대 전화 번호를 한 가지 형식으로 바꾸는 함수와, 문장에 있는 번호의 가운데 네 자리를 가리는 함수를 완성합니다.

\`normalizePhone(text)\`: 번호 하나의 형식을 통일합니다.

- **전달받는 값**: 고객이 입력한 문자열 \`text\`
- **반환하는 값**: 휴대 전화 번호이면 \`010-1234-5678\` 형식의 문자열, 아니면 \`null\`

1. 번호는 \`010\`, 숫자 네 자리, 숫자 네 자리의 순서입니다.
2. 세 부분 사이에는 구분 문자가 하나 있거나 없습니다. 구분 문자는 \`-\`, \`.\`, 공백입니다.
3. \`+82\`는 해외에서 한국으로 전화할 때 쓰는 국가 번호입니다. \`+82\`로 시작하는 번호는 \`010\`의 첫 \`0\`이 빠지고 \`10\`으로 이어집니다. \`+82\`와 \`10\` 사이에도 구분 문자가 하나 있거나 없습니다. 결과는 똑같이 \`010\`으로 시작합니다.
4. \`text\`의 앞뒤 공백은 무시합니다. 공백이 아닌 문자가 번호의 앞뒤에 있으면 \`null\`을 반환합니다.

\`maskPhones(text)\`: 문장에 있는 번호를 가립니다.

- **전달받는 값**: 번호가 여러 개 있을 수 있는 문자열 \`text\`
- **반환하는 값**: \`010-1234-5678\` 형식의 번호를 모두 찾아 가운데 네 자리를 \`****\`로 바꾼 문자열. 나머지 부분은 그대로 둡니다.

**예**

- \`normalizePhone(" 010 1234 5678 ")\` → \`"010-1234-5678"\`
- \`normalizePhone("+82 10-1234-5678")\` → \`"010-1234-5678"\`
- \`normalizePhone("010-123-5678")\` → \`null\`
- \`maskPhones("문의는 010-1234-5678")\` → \`"문의는 010-****-5678"\`
`,
    starter: js`
function normalizePhone(text) {
  // TODO: 전체가 번호인지 확인하고, 뒤의 두 부분을 그룹으로 추출해
  // "010-"과 이어 반환합니다.
  return text;
}

function maskPhones(text) {
  // TODO: 번호를 모두 찾아 가운데 네 자리를 ****로 바꿉니다.
  return text;
}

console.log(normalizePhone(" 010 1234 5678 "), normalizePhone("+82 10-1234-5678"));
console.log(maskPhones("문의는 010-1234-5678 또는 010-9876-5432로"));
`,
    tests: js`
test("normalizePhone: 구분 문자가 달라도 같은 형식으로 바꾼다", () => {
  const list = ["010-1234-5678", "010 1234 5678", "010.1234.5678", "01012345678", "  010-1234-5678 "];
  equal(list.map(normalizePhone), Array(5).fill("010-1234-5678"));
});

test("normalizePhone: +82로 시작하면 0을 붙인다", () => {
  equal(["+82 10-1234-5678", "+82-10-1234-5678", "+821012345678"].map(normalizePhone), Array(3).fill("010-1234-5678"));
});

test("normalizePhone: 자릿수가 다르면 null", () => {
  equal(["010-123-5678", "010-1234-567", "010-1234-56789", "", "1234-5678"].map(normalizePhone), [null, null, null, null, null], "차례로 010-123-5678, 010-1234-567, 010-1234-56789, 빈 문자열, 1234-5678의 결과입니다.");
});

test("normalizePhone: 앞뒤에 다른 문자가 있거나 구분 문자가 두 개이면 null", () => {
  equal(["전화 010-1234-5678", "010-1234-5678번", "8010-1234-5678", "010--1234-5678"].map(normalizePhone), [null, null, null, null]);
});

test("maskPhones: 문장에 있는 번호를 모두 가린다", () => {
  equal(maskPhones("집 010-1234-5678, 회사 010-9876-5432입니다."), "집 010-****-5678, 회사 010-****-5432입니다.");
});

test("maskPhones: 번호가 아닌 것은 그대로 둔다", () => {
  const text = "주문 2027-0116-0042, 가격 1234원";
  equal(maskPhones(text), text, "010으로 시작하지 않으면 가리지 않습니다.");
  equal(maskPhones(""), "");
});
`,
    hints: [
      "`normalizePhone`은 세 단계로 생각합니다. 먼저 `text.trim()`으로 앞뒤 공백을 지웁니다. 다음으로 `^`와 `$` 사이에 `010`, 숫자 네 개, 숫자 네 개의 규칙을 차례로 씁니다. 부분 사이에는 구분 문자가 하나 있거나 없다는 뜻의 `[-. ]?`를 넣습니다. 마지막으로 숫자 네 개인 두 부분을 괄호로 묶어 추출합니다.",
      "`+`는 반복 기호이므로 문자 `+`를 찾으려면 `\\+`로 씁니다. 번호의 앞부분은 `010`이거나, `+82` 뒤에 구분 문자와 `10`이 이어지는 두 경우입니다. 두 경우는 `(?:…|…)`로 묶어야 `|`가 앞부분에만 적용됩니다. `match`의 결과가 `null`이면 그룹을 읽지 말고 `null`을 반환합니다.",
      "`const m = text.trim().match(/^(?:010|\\+82[-. ]?10)[-. ]?(\\d{4})[-. ]?(\\d{4})$/);`로 찾습니다. `m`이 있으면 `` `010-${m[1]}-${m[2]}` ``를, 없으면 `null`을 반환합니다. `maskPhones`는 `text.replace(/(010-)\\d{4}(-\\d{4})/g, \"$1****$2\")`를 반환합니다. 가운데 네 자리만 괄호로 묶지 않아 `****`로 바뀝니다.",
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
    title: "서버의 기록 읽기",
    prompt: md`
서버(요청을 받아 데이터를 보내는 컴퓨터)는 처리한 일을 한 줄씩 문자열로 기록합니다. 기록 한 줄을 날짜, 시각, 종류, 내용으로 나누는 함수와, 여러 줄의 기록을 종류별로 세는 함수를 완성합니다. 기록 한 줄의 형식은 \`2027-01-16 14:05:09 [ERROR] 결제 실패: 시간 초과\`입니다.

\`parseLine(line)\`: 기록 한 줄을 나눕니다.

- **전달받는 값**: 한 줄의 문자열 \`line\`
- **반환하는 값**: 형식이 맞으면 객체 \`{ date, time, level, message }\`, 아니면 \`null\`

1. 줄은 날짜로 시작합니다. 날짜는 \`2027-01-16\`처럼 연도가 네 자리, 월과 일이 두 자리입니다. 시각은 \`14:05:09\`처럼 시, 분, 초가 모두 두 자리입니다.
2. \`level\`은 \`INFO\`(안내), \`WARN\`(경고), \`ERROR\`(오류) 가운데 하나이고 대괄호로 감싸여 있습니다. 반환할 때는 대괄호를 뺍니다.
3. 날짜, 시각, 대괄호 사이에는 공백이 하나씩 있습니다.
4. \`message\`는 대괄호 뒤의 내용에서 앞뒤 공백을 뺀 문자열입니다. 내용이 비어 있으면 형식이 맞지 않는 줄입니다.

\`summarize(text)\`: 여러 줄의 기록을 셉니다.

- **전달받는 값**: 여러 줄로 된 문자열 \`text\`. 줄은 \`\n\` 또는 \`\r\n\`으로 나뉩니다. 둘 다 줄바꿈을 나타내며, \`\r\n\`은 주로 윈도우에서 씁니다.
- **반환하는 값**: 객체 \`{ INFO, WARN, ERROR, broken }\`. 앞의 세 값은 종류별 줄 수, \`broken\`은 형식이 맞지 않는 줄 수입니다.

1. 빈 줄과 공백만 있는 줄은 세지 않습니다.
2. 해당하는 줄이 없는 항목의 값은 0입니다.

**예**

- \`parseLine("깨진 줄")\` → \`null\`
- 위 형식의 \`ERROR\` 한 줄, \`INFO\` 한 줄, \`깨진 줄\`로 된 문자열을 \`summarize\`에 전달하면 → \`{ INFO: 1, WARN: 0, ERROR: 1, broken: 1 }\`
`,
    starter: js`
function parseLine(line) {
  // TODO: 이름을 붙인 그룹으로 네 부분을 추출해 객체로 반환합니다.
  return null;
}

function summarize(text) {
  const result = { INFO: 0, WARN: 0, ERROR: 0, broken: 0 };
  // TODO: 문자열을 줄로 나누고, 줄마다 parseLine의 결과에
  // 맞는 항목을 1 늘립니다.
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
test("parseLine: 네 부분을 추출한다", () => {
  equal(parseLine("2027-01-16 14:05:09 [ERROR] 결제 실패: 시간 초과"), { date: "2027-01-16", time: "14:05:09", level: "ERROR", message: "결제 실패: 시간 초과" });
});

test("parseLine: 내용에 대괄호나 날짜가 있어도 된다", () => {
  equal(parseLine("2027-01-16 14:05:09 [INFO]   [장바구니] 2027-01-15 자료 삭제  ")?.message, "[장바구니] 2027-01-15 자료 삭제");
});

test("parseLine: 형식이 다르면 null", () => {
  const wrong = ["", "깨진 줄", "2027-1-16 14:05:09 [INFO] 글", "2027-01-16 14:05 [INFO] 글", "2027-01-16 14:05:09 INFO 글", "2027-01-16 14:05:09 [DEBUG] 글", "2027-01-16 14:05:09 [INFO]   "];
  equal(wrong.filter((line) => parseLine(line) !== null), [], "null을 반환해야 하는데 객체를 반환한 줄입니다.");
});

test("parseLine: 날짜 앞에 다른 문자가 있으면 null", () => {
  equal(parseLine("복사: 2027-01-16 14:05:09 [INFO] 글"), null);
});

const lines = ["2027-01-16 14:05:09 [ERROR] 가", "2027-01-16 14:05:10 [INFO] 나", "2027-01-16 14:05:11 [INFO] 다", "2027-01-16 14:05:12 [WARN] 라", "깨진 줄", ""];

test("summarize: 종류별로 줄을 센다", () => {
  equal(summarize(lines.join("\n")), { INFO: 2, WARN: 1, ERROR: 1, broken: 1 });
});

test("summarize: 윈도우의 줄바꿈으로 된 문자열도 센다", () => {
  equal(summarize(lines.join("\r\n")), { INFO: 2, WARN: 1, ERROR: 1, broken: 1 }, "줄이 \\r\\n으로 나뉜 문자열입니다.");
});

test("summarize: 빈 문자열이면 모두 0이다", () => {
  equal([summarize(""), summarize("\n  \n")], [{ INFO: 0, WARN: 0, ERROR: 0, broken: 0 }, { INFO: 0, WARN: 0, ERROR: 0, broken: 0 }], "차례로 빈 문자열과 공백만 있는 줄의 결과입니다.");
});
`,
    hints: [
      "`parseLine`을 먼저 완성합니다. 정규식을 날짜, 시각, 대괄호 안의 종류, 내용의 네 부분으로 나누어 하나씩 작성하고 이름을 붙인 그룹으로 묶습니다. `summarize`는 문자열을 줄로 나눈 뒤 줄마다 `parseLine`을 호출합니다. 결과가 `null`이면 `broken`을, 아니면 `level`과 이름이 같은 항목을 1 늘립니다.",
      "대괄호는 기호이므로 문자로 찾으려면 `\\[`와 `\\]`로 씁니다. `message` 그룹을 `\\S`로 시작하면 내용이 공백뿐인 줄은 일치하지 않습니다. 줄은 `text.split(/\\r?\\n/)`으로 나눕니다. `\\r?`는 `\\r`이 있거나 없다는 뜻이므로 두 가지 줄바꿈을 모두 처리합니다.",
      "날짜는 `(?<date>\\d{4}-\\d{2}-\\d{2})`, 시각은 `(?<time>\\d{2}:\\d{2}:\\d{2})`입니다. 종류는 `\\[(?<level>INFO|WARN|ERROR)\\]`, 내용은 `\\s*(?<message>\\S.*)`입니다. 날짜, 시각, 종류 사이에 공백을 하나씩 두고 앞에 `^`, 뒤에 `$`를 붙입니다. `match`의 결과 `m`이 있으면 `{ ...m.groups, message: m.groups.message.trimEnd() }`를 반환합니다. `trimEnd()`는 문자열 끝의 공백을 지웁니다.",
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
