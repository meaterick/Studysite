import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "받침에 맞는 조사 붙이기",
    prompt: md`
안내 문구에 상품 이름을 넣어 "사과를 담았습니다"처럼 표시하려고 합니다. "사과을(를) 담았습니다"가 되지 않도록, 받침에 맞는 조사를 붙이는 함수 두 개를 완성합니다.

**\`finalIndex(word)\`**는 마지막 문자의 받침 번호를 구합니다.

- 전달받는 값: 문자열 \`word\`
- 반환하는 값: 마지막 문자의 받침 번호(0~27). 받침이 없으면 0입니다.
- 마지막 문자가 완성된 한글('가'~'힣')이 아니면 \`-1\`을 반환합니다. \`word\`가 빈 문자열일 때도 \`-1\`입니다.

**\`josa(word, pair)\`**는 단어 뒤에 알맞은 조사를 붙입니다.

- 전달받는 값: 단어 \`word\`와 조사 두 개를 \`/\`로 이은 문자열 \`pair\`. \`"을/를"\`처럼 \`/\` 앞은 받침이 있을 때, 뒤는 받침이 없을 때 쓰는 조사입니다.
- 반환하는 값: \`word\` 뒤에 조사를 붙인 문자열

\`josa\`의 규칙은 다음과 같습니다.

1. 받침이 있으면 \`/\` 앞의 조사를, 없으면 \`/\` 뒤의 조사를 붙입니다.
2. \`pair\`가 \`"으로/로"\`이면 받침이 ㄹ(8번)일 때도 \`로\`를 붙입니다.
3. 마지막 문자가 완성된 한글이 아니면 \`PDF을(를)\`처럼 앞의 조사를 붙이고, 뒤의 조사를 괄호로 묶어 덧붙입니다.

| 호출 | 반환값 |
| --- | --- |
| \`finalIndex("서울")\` | \`8\` |
| \`finalIndex("PDF")\` | \`-1\` |
| \`josa("사과", "을/를")\` | \`"사과를"\` |
| \`josa("책", "으로/로")\` | \`"책으로"\` |
| \`josa("서울", "으로/로")\` | \`"서울로"\` |
| \`josa("PDF", "을/를")\` | \`"PDF을(를)"\` |

시작 코드의 \`const [withFinal, withoutFinal] = pair.split("/");\`는 배열의 첫째 원소를 \`withFinal\`에, 둘째 원소를 \`withoutFinal\`에 저장합니다. 이 문법은 [[lesson:js-destructuring-spread]]에서 자세히 배웁니다.
`,
    starter: js`
function finalIndex(word) {
  // TODO: 마지막 문자와 '가'의 코드 포인트 차이로 받침의 번호를 구합니다.
  return 0;
}

function josa(word, pair) {
  const [withFinal, withoutFinal] = pair.split("/");   // "을/를"이면 차례로 "을", "를"
  // TODO: finalIndex(word)의 결과에 맞는 조사를 붙여 반환합니다.
  return word + withoutFinal;
}

console.log(josa("사과", "을/를"), josa("책", "을/를"));
console.log(josa("서울", "으로/로"), josa("PDF", "이/가"));
`,
    tests: js`
test("finalIndex: 받침의 번호를 반환한다", () => {
  equal(["사과", "책", "서울", "강"].map(finalIndex), [0, 1, 8, 21], "차례로 사과, 책, 서울, 강의 결과입니다.");
});

test("finalIndex: 완성된 한글의 첫 문자와 마지막 문자", () => {
  equal(["가", "힣"].map(finalIndex), [0, 27], "차례로 첫 문자 가와 마지막 문자 힣의 결과입니다.");
});

test("finalIndex: 완성된 한글이 아니면 -1", () => {
  equal(["PDF", "3", "ㅋ", "끝!", ""].map(finalIndex), [-1, -1, -1, -1, -1], "차례로 PDF, 3, ㅋ, 끝!, 빈 문자열의 결과입니다.");
});

test("josa: 받침이 있으면 앞의 조사, 없으면 뒤의 조사를 붙인다", () => {
  equal(["책", "사과"].map((w) => josa(w, "을/를")), ["책을", "사과를"]);
  equal(["민준", "지아"].map((w) => josa(w, "이/가")), ["민준이", "지아가"]);
  equal(["물", "커피"].map((w) => josa(w, "과/와")), ["물과", "커피와"]);
});

test("josa: 으로/로는 ㄹ 받침에도 로를 붙인다", () => {
  equal(["책", "서울", "학교"].map((w) => josa(w, "으로/로")), ["책으로", "서울로", "학교로"]);
  equal(josa("서울", "을/를"), "서울을", "ㄹ 받침의 예외는 으로/로에만 있습니다.");
});

test("josa: 완성된 한글이 아니면 두 조사를 모두 붙인다", () => {
  equal([josa("PDF", "을/를"), josa("3", "은/는"), josa("PDF", "으로/로")], ["PDF을(를)", "3은(는)", "PDF으로(로)"]);
});
`,
    hints: [
      "먼저 `finalIndex`를 완성합니다. 마지막 문자의 인덱스는 `word.length - 1`입니다. 이 문자와 '가'의 코드 포인트 차이를 구한 다음, 28로 나눈 나머지를 반환합니다. `josa`에서는 `finalIndex(word)`의 결과가 -1, 0, 8, 그 밖의 수 가운데 무엇인지에 따라 붙일 조사를 정합니다.",
      "나머지를 구하기 전에 완성된 한글인지 확인합니다. 차이가 0보다 작거나 11171보다 크면 완성된 한글이 아닙니다. 빈 문자열에 `charCodeAt`을 호출하면 `NaN`을 반환합니다. `NaN`은 어떤 수와 크기를 비교해도 거짓이므로, \"차이가 0 이상이고 11172보다 작다\"를 조건으로 쓰면 빈 문자열도 `-1`로 처리됩니다.",
      "`finalIndex`에서는 `const gap = word.charCodeAt(word.length - 1) - 0xac00;`으로 차이를 구합니다. 그다음 `return gap >= 0 && gap < 11172 ? gap % 28 : -1;`로 반환합니다.\n\n`josa`에서는 `const n = finalIndex(word);`로 번호를 구합니다. `n === -1`이면 `${word}${withFinal}(${withoutFinal})` 형식의 템플릿 문자열을 반환합니다. `n === 0 || (n === 8 && pair === \"으로/로\")`이면 `withoutFinal`을, 아니면 `withFinal`을 붙입니다.",
    ],
    solution: js`
function finalIndex(word) {
  const gap = word.charCodeAt(word.length - 1) - 0xac00;   // '가'와의 코드 포인트 차이
  return gap >= 0 && gap < 11172 ? gap % 28 : -1;
}

function josa(word, pair) {
  const [withFinal, withoutFinal] = pair.split("/");
  const n = finalIndex(word);
  if (n === -1) return \`\${word}\${withFinal}(\${withoutFinal})\`;   // 완성된 한글이 아닌 경우
  const noFinal = n === 0 || (n === 8 && pair === "으로/로");   // 뒤의 조사를 붙이는 경우
  return word + (noFinal ? withoutFinal : withFinal);
}

console.log(josa("사과", "을/를"), josa("책", "을/를"));
console.log(josa("서울", "으로/로"), josa("PDF", "이/가"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "이모지가 깨지지 않게 문자열 줄이기",
    prompt: md`
댓글 목록에 보여 줄 짧은 미리 보기를 만들고, 두 문자열의 내용이 같은지 비교하는 함수 세 개를 완성합니다. 길이는 모두 **화면에 보이는 문자의 수**로 셉니다. 예를 들어 \`👨‍👩‍👧\`는 문자 하나입니다.

**\`countLetters(text)\`**는 문자열 \`text\`를 전달받아 화면에 보이는 문자의 수를 반환합니다.

**\`shorten(text, max)\`**는 문자열 \`text\`와 최대 길이 \`max\`를 전달받아, 문자가 \`max\`개를 넘지 않도록 줄인 문자열을 반환합니다.

1. 먼저 \`text\`의 앞뒤 공백을 없앱니다.
2. 문자의 수가 \`max\` 이하이면 그대로 반환합니다.
3. \`max\`보다 많으면 앞의 \`max - 1\`개만 남기고 줄임표 \`…\`를 붙입니다. \`…\`는 마침표 세 개가 아니라 문자 하나입니다.
4. 남긴 부분의 끝에 공백이 있으면 공백을 없앤 뒤 \`…\`를 붙입니다.

**\`sameText(a, b)\`**는 두 문자열을 전달받아 내용이 같으면 \`true\`, 다르면 \`false\`를 반환합니다.

1. 앞뒤 공백, 영문 대문자와 소문자, 한글을 저장하는 방법의 차이는 무시합니다.
2. 문자열 중간의 공백은 무시하지 않습니다.

| 호출 | 반환값 |
| --- | --- |
| \`countLetters("좋아요😀")\` | \`4\` |
| \`shorten("  안녕  ", 5)\` | \`"안녕"\` |
| \`shorten("안녕하세요", 4)\` | \`"안녕하…"\` |
| \`shorten("오늘도 좋은 하루", 5)\` | \`"오늘도…"\` |
| \`sameText(" Blue ", "blue")\` | \`true\` |
| \`sameText("a b", "ab")\` | \`false\` |
`,
    starter: js`
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });

function countLetters(text) {
  // TODO: 화면에 보이는 문자로 나누어 개수를 셉니다.
  return text.length;
}

function shorten(text, max) {
  // TODO: 화면에 보이는 문자를 기준으로 세고 자릅니다.
  return text.length <= max ? text : text.slice(0, max - 1) + "…";
}

function sameText(a, b) {
  // TODO: 앞뒤 공백, 대소문자, 저장 방법을 통일한 뒤 비교합니다.
  return a === b;
}

console.log(countLetters("좋아요😀👨‍👩‍👧"));
console.log(shorten("오늘도 좋은 하루", 5), shorten("축하합니다👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧", 7));
`,
    tests: js`
const FAMILY = "👨‍👩‍👧", FLAG = "🇰🇷";

test("countLetters: 한글과 이모지를 하나씩 센다", () => {
  equal(["한글", "좋아요😀", FAMILY + FLAG, ""].map(countLetters), [2, 4, 2, 0], "차례로 한글, 좋아요😀, 가족과 국기, 빈 문자열의 결과입니다.");
});

test("shorten: max 이하이면 앞뒤 공백만 없애고 반환한다", () => {
  equal([shorten("안녕하세요", 5), shorten("  안녕  ", 5), shorten(FAMILY.repeat(3), 3)], ["안녕하세요", "안녕", FAMILY.repeat(3)]);
});

test("shorten: 줄임표까지 더해 max개의 문자가 된다", () => {
  equal([shorten("안녕하세요", 4), shorten("abcdefgh", 6)], ["안녕하…", "abcde…"]);
});

test("shorten: 이모지를 중간에서 자르지 않는다", () => {
  equal(shorten("축하" + FAMILY.repeat(3), 4), "축하" + FAMILY + "…");
  equal(shorten("가" + FLAG + FLAG + "나", 3), "가" + FLAG + "…");
});

test("shorten: 남긴 부분의 끝에 있는 공백을 없앤다", () => {
  equal(shorten("오늘도 좋은 하루", 5), "오늘도…", "앞의 네 문자는 오, 늘, 도, 공백입니다.");
});

test("sameText: 앞뒤 공백, 대소문자, 저장 방법의 차이를 무시한다", () => {
  const split = "보고서".normalize("NFD");
  equal([sameText(" Blue ", "blue"), sameText("보고서", split), sameText("PDF " + split, "pdf 보고서")], [true, true, true], "차례로 공백과 대소문자, 한글을 저장하는 방법, 대소문자와 저장하는 방법이 함께 다른 경우입니다.");
});

test("sameText: 내용이 다르면 false를 반환한다", () => {
  equal([sameText("가", "나"), sameText("a b", "ab")], [false, false], "문자열 중간의 공백은 무시하지 않습니다.");
});
`,
    hints: [
      "먼저 문자열을 화면에 보이는 문자의 배열로 바꾸는 함수 `letters(text)`를 만듭니다. `countLetters`는 이 배열의 길이를 반환하고, `shorten`은 이 배열을 잘라 다시 이어 붙입니다. `sameText`는 두 문자열을 같은 방법으로 정리한 뒤 `===`로 비교합니다.",
      "`segmenter.segment(text)`의 항목은 문자열이 아니라 `{ segment, index, … }` 객체입니다. `Array.from`의 둘째 인자로 `segment` 속성을 읽는 함수를 전달합니다. 잘라 낸 끝의 공백은 배열을 `join(\"\")`으로 이어 붙인 뒤에 없앱니다. `trimEnd()`는 문자열 끝의 공백만 없애는 메서드입니다.",
      "`const letters = (text) => Array.from(segmenter.segment(text), (s) => s.segment);`를 만듭니다. `countLetters`는 `letters(text).length`를 반환합니다.\n\n`shorten`은 `const all = letters(text.trim());`으로 시작합니다. `all.length <= max`이면 `all.join(\"\")`을 반환합니다. 아니면 `all.slice(0, max - 1).join(\"\").trimEnd() + \"…\"`를 반환합니다.\n\n`sameText`는 `a`와 `b`에 각각 `.trim().toLowerCase().normalize(\"NFC\")`를 호출한 결과를 `===`로 비교합니다.",
    ],
    solution: js`
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
const letters = (text) => Array.from(segmenter.segment(text), (part) => part.segment);

function countLetters(text) {
  return letters(text).length;
}

function shorten(text, max) {
  const all = letters(text.trim());
  if (all.length <= max) return all.join("");
  return all.slice(0, max - 1).join("").trimEnd() + "…";   // trimEnd는 끝의 공백만 없앤다
}

function sameText(a, b) {
  const plain = (text) => text.trim().toLowerCase().normalize("NFC");
  return plain(a) === plain(b);
}

console.log(countLetters("좋아요😀👨‍👩‍👧"));
console.log(shorten("오늘도 좋은 하루", 5), shorten("축하합니다👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧", 7));
`,
  },
]);
