import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-regex";

export default defineLesson({
  id: "js-regex",
  title: "정규식으로 글 찾고 바꾸기",
  tier: "core",
  requires: ["js-strings-unicode"],
  goal: "글의 모양을 정규식으로 적어 검사하고, 묶음으로 필요한 부분을 꺼내며, 찾은 부분을 함수로 바꾼다.",
  why: "전화번호를 '010-1234-5678', '010 1234 5678', '01012345678'처럼 제각각 적어도 한 가지 모양으로 저장해야 한다. 자리마다 if로 확인하면 수십 줄이지만 정규식으로는 한 줄이다.",
  body: md`
### 글의 모양을 적는다

**정규식**은 찾을 글의 모양을 적은 것이다. \`/\`와 \`/\` 사이에 적는다. 글자는 그 글자 자신과 맞고, 다음 조각은 여러 글자와 맞는다.

| 조각 | 맞는 것 |
| --- | --- |
| \`\d\` · \`\s\` | 숫자 하나 · 빈칸(탭, 줄 바꿈 포함) 하나 |
| \`[가-힣]\` · \`[^,]\` | 완성된 한글 하나 · 쉼표가 **아닌** 글자 하나 |
| \`.\` | 줄 바꿈이 아닌 글자 하나 |
| \`x+\` · \`x*\` · \`x?\` · \`x{2,4}\` | 한 번 이상 · 0번 이상 · 있거나 없음 · 2~4번 |
| \`개|고양이\` | 둘 가운데 하나 |
| \`^\` · \`$\` | 글의 처음 · 글의 끝 |

\`\`\`js-run
const hasYear = /\d{4}/;         // 네 자리 수가 어딘가에 있다
const isYear = /^\d{4}$/;        // 글 전체가 네 자리 수다

console.log(hasYear.test("01012345678"), isYear.test("01012345678"), isYear.test("2027"));
console.log("302호, 1205호".match(/\d+/g));
console.log("방 없음".match(/\d+/g));
\`\`\`

\`\`\`output
true false true
["302", "1205"]
null
\`\`\`

- 입력을 **검사할 때는 \`^\`와 \`$\`를 함께** 적는다. 빠뜨리면 일부만 맞아도 통과한다.
- 뒤의 \`g\`는 모두 찾으라는 표시다. 없으면 처음 하나만 찾는다. \`i\`는 대소문자를 구분하지 않는다.
- 찾지 못하면 빈 배열이 아니라 \`null\`이다. 바로 \`.length\`를 읽으면 \`TypeError\`가 난다.

### 필요한 부분만 꺼내기

괄호로 묶은 부분은 따로 꺼낼 수 있다. \`(?<이름>…)\`으로 이름을 붙이면 순서가 바뀌어도 고칠 것이 없다.

\`\`\`js-run
const line = "2027-01-16 14:05 ERROR 결제 실패";
const found = line.match(/^(?<date>\S+) (?<time>\S+) (?<level>[A-Z]+) (?<message>.+)$/);
const { date, level, message } = found.groups;
console.log(date, level, message);

for (const m of "a=1&b=22".matchAll(/(\w+)=(\w+)/g)) {
  console.log(m[1], m[2], m.index);        // 묶음 1, 묶음 2, 찾은 자리
}
\`\`\`

\`\`\`output
2027-01-16 ERROR 결제 실패
a 1 0
b 22 4
\`\`\`

\`\S\`는 빈칸이 아닌 글자다. 묶어서 되풀이하기만 하고 꺼낼 필요가 없으면 \`(?:…)\`로 적는다.

### 찾아서 바꾸기

\`replace\`의 둘째 값에는 글이나 **함수**를 넘긴다. 글에서 \`$1\`은 첫째 묶음이다. 함수는 찾은 글을 받아 바꿀 글을 돌려준다.

\`\`\`js-run
console.log("2027-01-16".replace(/(\d+)-(\d+)-(\d+)/, "$1년 $2월 $3일"));
console.log("010-1234-5678".replace(/-\d{4}-/, "-****-"));

const menu = "머그컵 12000원, 접시 8000원 (2개)";
console.log(menu.replace(/\d+(?=원)/g, (n) => Number(n).toLocaleString("ko-KR")));
\`\`\`

\`\`\`output
2027년 01월 16일
010-****-5678
머그컵 12,000원, 접시 8,000원 (2개)
\`\`\`

\`(?=원)\`은 바로 뒤에 '원'이 있을 때만 맞고, '원'은 찾은 글에 넣지 않는다. 그래서 \`2개\`의 2는 그대로다.

### 가장 긴 것과 가장 짧은 것

\`+\`와 \`*\`는 맞는 한 **가장 길게** 찾는다. 뒤에 \`?\`를 붙이면 가장 짧게 찾는다.

| 정규식 | \`<b>굵게</b>와 <i>기울임</i>\`에서 처음 찾는 것 |
| --- | --- |
| \`/<.+>/\` | 글 전체 |
| \`/<.+?>/\` | \`<b>\` |
| \`/<[^>]+>/\` | \`<b>\` |

셋째처럼 "닫는 괄호가 아닌 글자"라고 적으면 뜻이 더 분명하다. 아래 실험에서 셋을 비교한다.

### 자주 걸리는 네 곳

- **한글**: \`\w\`는 영문자, 숫자, \`_\`만 뜻한다. \`/^\w+$/.test("한글")\`은 거짓이다. 한글은 \`[가-힣]\`, 모든 언어의 글자는 \`/\p{L}/u\`로 적는다.
- **\`g\`와 \`test\`**: \`g\`가 붙은 정규식은 찾은 자리를 기억한다. 같은 정규식으로 \`test\`를 두 번 부르면 둘째는 그 자리 뒤부터 찾아 거짓이 될 수 있다. 검사에는 \`g\`를 쓰지 않는다.
- **입력받은 글**: \`new RegExp(검색어)\`에서 \`.\`이나 \`(\`는 기호로 읽힌다. \`a.b\`가 \`axb\`와도 맞고, \`(\` 하나면 오류가 난다. 글을 그대로 찾을 때는 \`includes\`를 쓴다.
- **겹친 되풀이**: \`/^(a+)+$/\`처럼 되풀이 안에 되풀이가 있으면, 맞지 않는 글에서 나누는 방법을 모두 해 본다. \`a\` 24개 뒤에 \`!\`가 있는 글로 0.1초가 걸렸고, \`a\`가 하나 늘 때마다 두 배가 된다. 화면이 멈추므로 \`/^a+$/\`처럼 한 겹으로 적는다.

:::warn 흔한 오해: 정규식을 정교하게 적으면 전자우편 주소가 맞는지 알 수 있다
정규식은 모양만 본다. \`hana@exmaple.com\`은 모양이 맞지만 없는 주소다. 모양은 \`type="email"\`로 확인하고, 실제로 쓰는 주소인지는 확인 메일을 보내야 안다.
:::
`,
  experiment: {
    title: "정규식이 찾는 자리",
    diagram: "js-regex-match",
    instructions: md`
1. 글을 "302호, 1205호"로 두고 \`\d+\`와 \`\d{3}\`이 찾는 부분을 비교하십시오. \`g\`를 껐을 때도 확인하십시오.
2. \`^\d+$\`가 "302호, 1205호"와 "2027"에서 무엇을 찾는지 확인하십시오.
3. 태그가 든 글에서 \`<.+>\`, \`<.+?>\`, \`<[^>]+>\`가 찾는 개수를 비교하십시오.
`,
    expected: md`
- \`\d+\`는 302와 1205를 찾는다. \`\d{3}\`은 1205에서 앞의 세 자리 120만 찾고 남은 5는 버린다. \`g\`를 끄면 처음 하나만 찾는다.
- \`^\d+$\`는 글 전체가 숫자일 때만 맞으므로 "2027"에서만 찾는다.
- \`<.+>\`는 처음 \`<\`부터 마지막 \`>\`까지 한 덩어리다. 나머지 둘은 태그 네 개를 하나씩 찾는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const text = "A12 b3 C456";

const codes = text.match(/[A-Z]\d+/g);
console.log(codes.length, codes[1], text.replace(/\d/, "#"), /^\d+$/.test("45a"));
`,
      expected: "2 C456 A#2 b3 C456 false",
      explanation: "대문자로 시작하는 것은 A12와 C456 둘이다. g가 없는 replace는 처음 찾은 숫자 1 하나만 바꾼다. 45a는 끝까지 숫자가 아니므로 거짓이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "우편번호(숫자 다섯 자리)를 `/\\d{5}/.test(value)`로 검사했더니 `1234567`도 통과한다. 까닭을 설명하고, 앞뒤 빈칸은 허용하도록 고친 코드를 쓰라.",
      answer: md`
\`/\d{5}/\`는 글의 어딘가에 숫자 다섯 개가 이어져 있으면 맞는다. \`1234567\`에는 \`12345\`가 들어 있다. 처음과 끝을 함께 적어야 글 전체를 검사한다.

\`\`\`js
const isZip = (value) => /^\d{5}$/.test(value.trim());
\`\`\`

\`/^\s*\d{5}\s*$/\`로 적어도 되지만, 저장할 때도 빈칸을 빼야 하므로 \`trim()\`을 먼저 부르는 편이 낫다.
`,
      keyPoints: [
        "일부만 맞아도 참이 된다고 썼다.",
        "`^`와 `$`를 모두 넣었다.",
        "앞뒤 빈칸을 처리했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "네 자리 비밀번호를 검사하는 정규식으로 맞는 것은?",
      choices: ["`/\\d{4}/`", "`/^\\d{4}/`", "`/^\\d{4}$/`", "`/[0-9]*/`"],
      answer: 2,
      explanation: "처음과 끝을 모두 적어야 글 전체가 숫자 네 개인지 본다. 첫째와 둘째는 `12345`도 맞고, 넷째는 0번도 허용하므로 빈 글이나 글자에도 맞는다.",
    },
    {
      key: "c2",
      question: "`\"방 없음\".match(/\\d+/g).length`를 실행하면?",
      choices: ["0", "1", "undefined", "TypeError가 난다"],
      answer: 3,
      explanation: "찾지 못하면 match는 null을 돌려주므로 length를 읽을 수 없다. `(text.match(/\\d+/g) ?? []).length`처럼 빈 배열로 바꿔 쓴다.",
    },
    {
      key: "c3",
      question: "`\"<li>가</li><li>나</li>\"`에서 `/<li>.*<\\/li>/`가 찾는 것은?",
      choices: ["글 전체", "`<li>가</li>`", "`<li>`", "찾지 못한다."],
      answer: 0,
      explanation: "`.*`는 가장 길게 찾으므로 마지막 `</li>`까지 간다. 처음 항목만 찾으려면 `.*?`나 `[^<]*`를 쓴다.",
    },
    {
      key: "c4",
      question: "검색어를 받아 `new RegExp(word).test(text)`로 찾는다. 검색어가 `C++`이면?",
      choices: [
        "C++이 든 글을 찾는다.",
        "정규식의 문법이 틀려 오류가 난다.",
        "C가 두 번 이상 든 글을 찾는다.",
        "언제나 거짓이다.",
      ],
      answer: 1,
      explanation: "`+`는 되풀이 기호라 `C++`은 잘못된 문법이고 SyntaxError가 난다. 글자 그대로 찾을 때는 `text.includes(word)`를 쓴다.",
    },
    {
      key: "c5",
      question: "`const re = /a/g;`를 만들어 `re.test(\"a\")`를 두 번 불렀다. 결과는?",
      choices: ["true, true", "false, true", "false, false", "true, false"],
      answer: 3,
      explanation: "g가 붙은 정규식은 찾은 자리 뒤의 번호를 기억한다. 둘째 부를 때는 1번부터 찾으므로 거짓이 되고, 기억한 자리는 0으로 돌아간다.",
    },
  ],
  references: [
    { title: "MDN · 정규 표현식", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Regular_expressions", note: "조각 목록과 메서드" },
    { title: "javascript.info · 정규 표현식", url: "https://ko.javascript.info/regular-expressions", note: "묶음, 전방 탐색, 겹친 되풀이" },
    { title: "OWASP · ReDoS", url: "https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS", note: "느려지는 정규식의 모양 (영문)" },
  ],
});
