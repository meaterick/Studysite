import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "받침에 맞는 조사 붙이기",
    prompt: md`
"사과을(를) 담았습니다" 대신 "사과를 담았습니다"라고 보여 주는 함수를 만듭니다.

- \`finalIndex(word)\`: 마지막 글자의 끝소리 번호(0~27)를 돌려줍니다. 받침이 없으면 0입니다. 마지막 글자가 완성된 한글이 아니면 \`-1\`입니다.
- \`josa(word, pair)\`: \`pair\`는 \`"을/를"\`처럼 받침이 있을 때와 없을 때의 조사를 \`/\`로 나눈 글입니다. 알맞은 조사를 붙인 글을 돌려줍니다.
- \`"으로/로"\`는 받침이 ㄹ(8번)일 때도 \`로\`를 붙입니다. \`서울로\`, \`책으로\`입니다.
- 마지막 글자가 한글이 아니면 \`PDF을(를)\`처럼 두 조사를 모두 적습니다.
`,
    starter: js`
function finalIndex(word) {
  // TODO: '가'에서 떨어진 거리로 끝소리의 번호를 구합니다.
  return 0;
}

function josa(word, pair) {
  const [withFinal, withoutFinal] = pair.split("/");
  // TODO: 끝소리에 맞는 조사를 고릅니다.
  return word + withoutFinal;
}

console.log(josa("사과", "을/를"), josa("책", "을/를"));
console.log(josa("서울", "으로/로"), josa("PDF", "이/가"));
`,
    tests: js`
test("finalIndex: 끝소리의 번호", () => {
  equal(["사과", "책", "서울", "강"].map(finalIndex), [0, 1, 8, 21], "차례로 사과, 책, 서울, 강의 결과입니다.");
});

test("finalIndex: 한글의 처음과 끝 글자", () => {
  equal(["가", "힣"].map(finalIndex), [0, 27], "차례로 첫 글자 가와 마지막 글자 힣의 결과입니다.");
});

test("finalIndex: 완성된 한글이 아니면 -1", () => {
  equal(["PDF", "3", "ㅋ", "끝!", ""].map(finalIndex), [-1, -1, -1, -1, -1], "차례로 PDF, 3, ㅋ, 끝!, 빈 글의 결과입니다.");
});

test("josa: 받침이 있으면 앞의 것, 없으면 뒤의 것", () => {
  equal(["책", "사과"].map((w) => josa(w, "을/를")), ["책을", "사과를"]);
  equal(["민준", "지아"].map((w) => josa(w, "이/가")), ["민준이", "지아가"]);
  equal(["물", "커피"].map((w) => josa(w, "과/와")), ["물과", "커피와"]);
});

test("josa: 으로/로는 ㄹ 받침에도 로를 붙인다", () => {
  equal(["책", "서울", "학교"].map((w) => josa(w, "으로/로")), ["책으로", "서울로", "학교로"]);
  equal(josa("서울", "을/를"), "서울을", "ㄹ 받침의 예외는 으로/로에만 있습니다.");
});

test("josa: 한글이 아니면 둘 다 적는다", () => {
  equal([josa("PDF", "을/를"), josa("3", "은/는"), josa("PDF", "으로/로")], ["PDF을(를)", "3은(는)", "PDF으로(로)"]);
});
`,
    hints: [
      "`finalIndex`가 -1, 0, 8, 나머지 가운데 무엇인지에 따라 조사가 정해집니다. 경우를 먼저 나누어 봅니다.",
      "한글인지는 거리로 확인합니다. 거리가 0보다 작거나 11171보다 크면 완성된 한글이 아닙니다. 빈 글의 `charCodeAt`은 `NaN`이라 어느 비교도 참이 되지 않습니다.",
      "`const gap = word.charCodeAt(word.length - 1) - 0xac00; return gap >= 0 && gap < 11172 ? gap % 28 : -1;`로 구합니다. `josa`에서는 `n === -1`이면 `${word}${앞}(${뒤})`를, `n === 0 || (n === 8 && pair === \"으로/로\")`이면 뒤의 것을 붙입니다.",
    ],
    solution: js`
function finalIndex(word) {
  const gap = word.charCodeAt(word.length - 1) - 0xac00;
  return gap >= 0 && gap < 11172 ? gap % 28 : -1;
}

function josa(word, pair) {
  const [withFinal, withoutFinal] = pair.split("/");
  const n = finalIndex(word);
  if (n === -1) return \`\${word}\${withFinal}(\${withoutFinal})\`;
  const noFinal = n === 0 || (n === 8 && pair === "으로/로");
  return word + (noFinal ? withoutFinal : withFinal);
}

console.log(josa("사과", "을/를"), josa("책", "을/를"));
console.log(josa("서울", "으로/로"), josa("PDF", "이/가"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "글자를 깨지 않고 줄이기",
    prompt: md`
댓글의 미리 보기를 만듭니다. 길이는 모두 **보이는 글자**로 셉니다.

- \`countLetters(text)\`: 보이는 글자의 수를 돌려줍니다.
- \`shorten(text, max)\`: 앞뒤 빈칸을 뺀 글이 \`max\`글자 이하이면 그대로, 길면 앞의 \`max - 1\`글자 뒤에 \`…\`를 붙여 돌려줍니다. 자른 자리의 끝에 빈칸이 있으면 빼고 \`…\`를 붙입니다.
- \`sameText(a, b)\`: 앞뒤 빈칸, 영문 대소문자, 한글을 담는 방법의 차이를 무시하고 같은 글인지 답합니다.
`,
    starter: js`
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });

function countLetters(text) {
  // TODO: 보이는 글자로 나누어 셉니다.
  return text.length;
}

function shorten(text, max) {
  // TODO: 보이는 글자로 자릅니다.
  return text.length <= max ? text : text.slice(0, max - 1) + "…";
}

function sameText(a, b) {
  // TODO: 차이를 없앤 뒤 비교합니다.
  return a === b;
}

console.log(countLetters("좋아요😀👨‍👩‍👧"));
console.log(shorten("오늘도 좋은 하루", 5), shorten("축하합니다👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧", 7));
`,
    tests: js`
const FAMILY = "👨‍👩‍👧", FLAG = "🇰🇷";

test("countLetters: 한글과 이모지를 하나씩 센다", () => {
  equal(["한글", "좋아요😀", FAMILY + FLAG, ""].map(countLetters), [2, 4, 2, 0], "차례로 한글, 좋아요😀, 가족과 국기, 빈 글의 결과입니다.");
});

test("shorten: 짧으면 그대로 둔다", () => {
  equal([shorten("안녕하세요", 5), shorten("  안녕  ", 5), shorten(FAMILY.repeat(3), 3)], ["안녕하세요", "안녕", FAMILY.repeat(3)]);
});

test("shorten: 줄인 글도 max글자이다", () => {
  equal([shorten("안녕하세요", 4), shorten("abcdefgh", 6)], ["안녕하…", "abcde…"]);
});

test("shorten: 이모지를 쪼개지 않는다", () => {
  equal(shorten("축하" + FAMILY.repeat(3), 4), "축하" + FAMILY + "…");
  equal(shorten("가" + FLAG + FLAG + "나", 3), "가" + FLAG + "…");
});

test("shorten: 자른 자리의 빈칸을 뺀다", () => {
  equal(shorten("오늘도 좋은 하루", 5), "오늘도…", "앞의 네 글자는 오늘도와 빈칸입니다.");
});

test("sameText: 빈칸, 대소문자, 담는 방법을 무시한다", () => {
  const split = "보고서".normalize("NFD");
  equal([sameText(" Blue ", "blue"), sameText("보고서", split), sameText("PDF " + split, "pdf 보고서")], [true, true, true], "차례로 빈칸과 대소문자, 한글을 담는 방법, 둘이 함께 다른 경우입니다.");
});

test("sameText: 다른 글은 다르다", () => {
  equal([sameText("가", "나"), sameText("a b", "ab")], [false, false], "글 가운데의 빈칸은 무시하지 않습니다.");
});
`,
    hints: [
      "세 함수가 함께 쓸 `letters(text)`를 먼저 만들면 짧아집니다. 보이는 글자의 배열을 돌려주는 함수입니다.",
      "`segmenter.segment(text)`의 항목은 글자가 아니라 `{ segment, index, … }` 객체입니다. 빈칸을 빼는 일은 자른 글을 이은 뒤에 합니다.",
      "`const letters = (text) => Array.from(segmenter.segment(text), (s) => s.segment);`를 만들고, `letters(t).slice(0, max - 1).join(\"\").trimEnd() + \"…\"`로 줄입니다. 비교할 때는 `trim().toLowerCase().normalize(\"NFC\")`를 양쪽에 부릅니다.",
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
  return all.slice(0, max - 1).join("").trimEnd() + "…";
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
