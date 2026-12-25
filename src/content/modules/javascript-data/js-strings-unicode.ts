import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-strings-unicode";

export default defineLesson({
  id: "js-strings-unicode",
  title: "글 다루기와 유니코드",
  tier: "core",
  requires: ["js-arrays"],
  goal: "문자열 메서드로 글을 나누고 찾고 이어 붙이며, 여러 칸을 차지하는 글자를 깨뜨리지 않고 세고 자른다.",
  why: "댓글을 열 글자로 자르면 이모지가 깨져 보이고, 맥에서 올린 파일은 이름으로 검색해도 나오지 않는 일이 있다. 글이 어떤 단위로 저장되는지 알면 원인을 찾고 고칠 수 있다.",
  body: md`
### 글은 바뀌지 않는다

문자열은 만들어진 뒤에 바뀌지 않는다. 메서드는 언제나 **새 글**을 돌려주므로 결과를 받아야 한다.

\`\`\`js-run
const raw = "  Blue Mug  ";
raw.trim();                               // 돌려준 글을 받지 않아 사라진다
console.log(JSON.stringify(raw));

const clean = raw.trim().toLowerCase();
console.log(JSON.stringify(clean));
\`\`\`

\`\`\`output
"  Blue Mug  "
"blue mug"
\`\`\`

자주 쓰는 메서드는 다음과 같다.

| 하는 일 | 코드 | 결과 |
| --- | --- | --- |
| 들어 있는지 | \`"보고서.pdf".endsWith(".pdf")\` | \`true\` |
| 어디에 있는지 | \`"a-b-c".indexOf("-")\`, \`lastIndexOf("-")\` | \`1\`, \`3\`. 없으면 \`-1\` |
| 잘라 내기 | \`"2027-01".slice(0, 4)\`, \`slice(-2)\` | \`"2027"\`, \`"01"\` |
| 나누기 | \`"a,b,,c".split(",")\` | \`["a", "b", "", "c"]\` |
| 잇기 | \`["a", "b"].join(" / ")\` | \`"a / b"\` |
| 모두 바꾸기 | \`"1-2-3".replaceAll("-", ".")\` | \`"1.2.3"\` |
| 자릿수 맞추기 | \`"7".padStart(2, "0")\` | \`"07"\` |

\`replace\`에 글을 넘기면 처음 찾은 하나만 바뀐다. 모두 바꾸려면 \`replaceAll\`을 쓴다.

위치를 찾아 자르는 코드는 **없을 때**를 먼저 생각한다. 다음 함수는 파일 이름에서 확장자를 나눈다.

\`\`\`js-run
function splitName(file) {
  const dot = file.lastIndexOf(".");
  if (dot <= 0) return { base: file, ext: "" };   // 점이 없거나(-1) 맨 앞에 있다(0)
  return { base: file.slice(0, dot), ext: file.slice(dot + 1).toLowerCase() };
}

console.log(splitName("보고서.최종.PDF"));
console.log(splitName("README"), splitName(".gitignore"));
\`\`\`

\`\`\`output
{ base: "보고서.최종", ext: "pdf" }
{ base: "README", ext: "" } { base: ".gitignore", ext: "" }
\`\`\`

\`dot\`이 -1인 채로 \`slice(0, -1)\`을 부르면 오류 없이 마지막 글자가 잘린다.

### length는 글자의 수가 아니다

**유니코드**는 글자마다 번호를 붙인 표다. '가'는 \`U+AC00\`, '😀'은 \`U+1F600\`이다. JavaScript는 글을 16비트 칸에 나누어 담고, \`length\`는 **칸의 수**를 센다. 번호가 65,535보다 큰 글자는 두 칸을 쓴다.

| 글 | \`length\` (칸) | \`[...글].length\` (번호) | 보이는 글자 |
| --- | --- | --- | --- |
| \`"한글"\` | 2 | 2 | 2 |
| \`"😀"\` | 2 | 1 | 1 |
| \`"🇰🇷"\` | 4 | 2 | 1 |
| \`"👨‍👩‍👧"\` | 8 | 5 | 1 |

가족 이모지는 사람 셋을 보이지 않는 연결 글자 둘로 이은 것이라 번호가 다섯 개다. \`slice\`는 칸을 기준으로 자르므로 글자의 가운데를 자를 수 있다. \`"좋아요😀".slice(0, 4)\`의 끝에는 반쪽만 남아 \`�\`로 보인다.

보이는 글자대로 나누는 일은 \`Intl.Segmenter\`가 한다.

\`\`\`js-run
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
const letters = (text) => Array.from(segmenter.segment(text), (part) => part.segment);

const word = "좋아요👨‍👩‍👧";
console.log(word.length, [...word].length, letters(word).length);
console.log(letters(word).slice(2).join(""));
\`\`\`

\`\`\`output
11 8 4
요👨‍👩‍👧
\`\`\`

### 같은 글자인데 다르다고 나올 때

'가'를 담는 방법은 둘이다. 번호 하나로 담거나, 첫소리 'ㄱ'과 가운뎃소리 'ㅏ'의 번호 둘로 담는다. 화면에는 똑같이 보이지만 \`===\`는 번호를 비교한다. 맥에서 만든 파일의 이름이 둘째 방법인 경우가 많다.

\`\`\`js-run
const typed = "가";
const fromFile = "\u1100\u1161";        // 첫소리 ㄱ, 가운뎃소리 ㅏ
console.log(typed === fromFile, fromFile.length);
console.log(typed === fromFile.normalize("NFC"));
\`\`\`

\`\`\`output
false 2
true
\`\`\`

\`normalize("NFC")\`는 합칠 수 있는 것을 하나로 합친다. 밖에서 받은 글을 저장하거나 비교하기 전에 한 번 부른다.

### 한글의 번호로 받침 알아내기

완성된 한글 11,172자는 '가'부터 첫소리 19개, 가운뎃소리 21개, 끝소리 28개(없음 포함)의 순서로 번호가 붙어 있다. 가장 빨리 바뀌는 것이 끝소리이므로, **'가'에서 떨어진 거리를 28로 나눈 나머지**가 끝소리의 번호다. 0이면 받침이 없다.

| 글자 | '가'에서 떨어진 거리 | 28로 나눈 나머지 |
| --- | --- | --- |
| 배 | $48176 - 44032 = 4144$ | 0 (없음) |
| 책 | $52293 - 44032 = 8261$ | 1 (ㄱ) |
| 울 | $50872 - 44032 = 6840$ | 8 (ㄹ) |

\`"책".charCodeAt(0) - 0xAC00\`으로 거리를 구한다. 실습에서 이 값으로 '을'과 '를'을 고른다.

### 글의 순서

\`<\`와 인자 없는 정렬은 번호를 차례로 비교한다. \`"10" < "9"\`가 참이고, 대문자는 모두 소문자보다 앞이다. 사람에게 보여 줄 목록은 \`Intl.Collator\`로 정렬한다.

\`\`\`js-run
const files = ["파일10", "파일2", "파일1"];
const order = new Intl.Collator("ko", { numeric: true });   // 글 속의 수를 수로 비교한다

console.log(files.toSorted());
console.log(files.toSorted(order.compare));
\`\`\`

\`\`\`output
["파일1", "파일10", "파일2"]
["파일1", "파일2", "파일10"]
\`\`\`

:::warn 흔한 오해: [...글]로 나누면 이모지를 안전하게 자를 수 있다
\`[...글]\`은 번호를 기준으로 나누므로 '😀'은 지키지만, 번호 여러 개로 된 가족 이모지나 국기는 여전히 쪼갠다. 보이는 글자의 수로 제한하려면 \`Intl.Segmenter\`를 쓴다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const tag = "web-dev-2027";
const parts = tag.split("-");

tag.toUpperCase();
console.log(parts.length, parts.at(-1).slice(-2), tag.replace("-", "/"));
`,
      expected: "3 27 web/dev-2027",
      explanation: "나누면 세 조각이고 마지막 조각 `\"2027\"`의 끝 두 글자는 `\"27\"`이다. `toUpperCase`의 결과는 받지 않았으므로 `tag`는 그대로고, `replace`는 처음 찾은 하나만 바꾼다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "닉네임을 `nickname.length <= 10`으로 제한했더니 이모지를 쓴 사용자가 \"다섯 글자인데 길다고 나온다\"고 한다. 까닭을 설명하고, 고친 조건과 저장하기 전에 할 일을 쓰라.",
      answer: md`
\`length\`는 보이는 글자가 아니라 16비트 칸의 수다. '😀'은 두 칸, 가족 이모지는 여덟 칸을 쓴다.

\`\`\`js
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
const count = Array.from(segmenter.segment(nickname)).length;
if (count > 10) showError("열 글자까지 쓸 수 있습니다.");
\`\`\`

저장하기 전에 \`nickname.trim().normalize("NFC")\`로 바꾼다. 같은 이름이 다른 번호로 저장되면 이미 있는 이름인지 비교할 때 다르다고 나온다.
`,
      keyPoints: [
        "`length`가 칸의 수라고 썼다.",
        "`Intl.Segmenter`로 보이는 글자를 셌다.",
        "`normalize(\"NFC\")`로 통일한 뒤 저장한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const s = \"cat\"; s.toUpperCase(); console.log(s);`의 출력은?",
      choices: ["`CAT`", "`cat`", "`undefined`", "`TypeError`가 난다"],
      answer: 1,
      explanation: "문자열 메서드는 원본을 바꾸지 않고 새 글을 돌려준다. 돌려준 `\"CAT\"`을 받지 않았으므로 `s`는 그대로다.",
    },
    {
      key: "c2",
      question: "`\"a,b,,c\".split(\",\").length`의 값은?",
      choices: ["2", "3", "4", "5"],
      answer: 2,
      explanation: "쉼표 세 개로 네 조각이 된다. 이어진 쉼표 사이의 빈 글도 한 조각이다. 빈 조각이 필요 없으면 `filter`로 뺀다.",
    },
    {
      key: "c3",
      question: "`\"👨‍👩‍👧\".length`가 8인 까닭은?",
      choices: [
        "사람 셋이 두 칸씩, 연결 글자 둘이 한 칸씩 차지한다.",
        "이모지는 모두 여덟 칸을 쓴다.",
        "글꼴이 그림을 여덟 조각으로 나눈다.",
        "정규화하지 않은 글이라 길이가 두 배 가깝게 나왔다.",
      ],
      answer: 0,
      explanation: "$3 \\times 2 + 2 = 8$이다. 번호가 65,535보다 큰 사람 이모지는 두 칸, 보이지 않는 연결 글자는 한 칸이다. '😀'처럼 두 칸인 이모지도 있으므로 모두 여덟 칸은 아니다.",
    },
    {
      key: "c4",
      question: "화면에는 똑같이 \"보고서\"로 보이는데 `===`가 거짓이다. 먼저 해 볼 일은?",
      choices: [
        "두 글을 `toLowerCase()`로 바꿔 비교한다.",
        "`==`로 비교한다.",
        "`charAt(0)`끼리 비교한다.",
        "두 글에 `normalize(\"NFC\")`를 부른 뒤 비교한다.",
      ],
      answer: 3,
      explanation: "한글은 번호 하나로도, 첫소리·가운뎃소리·끝소리로 나누어서도 담을 수 있다. 정규화하면 같은 번호가 된다. 한글에는 대소문자가 없고, `==`도 글끼리는 번호를 비교한다.",
    },
    {
      key: "c5",
      question: "`(\"강\".charCodeAt(0) - 0xAC00) % 28`이 21이다. 이 값으로 알 수 있는 것은?",
      choices: ["첫소리가 ㄱ이다.", "획이 21개다.", "받침이 있다.", "한글이 아니다."],
      answer: 2,
      explanation: "나머지는 끝소리의 번호다. 0이 아니므로 받침이 있고, 21번은 ㅇ이다. 첫소리는 거리를 588로 나눈 몫으로 구한다.",
    },
  ],
  references: [
    { title: "MDN · String", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/String", note: "메서드 목록과 UTF-16 설명" },
    { title: "MDN · Intl.Segmenter", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter", note: "글자, 낱말, 문장으로 나누기 (영문)" },
    { title: "MDN · String.prototype.normalize()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/String/normalize", note: "같은 글자의 여러 표현" },
  ],
});
