import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "배송비 규칙",
    prompt: md`
주문 금액과 배송 지역에 따라 배송비를 정하는 함수 \`shippingFee(total, region)\`을 완성합니다. 시작 코드에서 \`// TODO\`로 표시한 곳에 코드를 작성합니다.

**전달받는 값**: \`total\`은 주문 금액을 나타내는 수입니다. \`region\`은 \`"서울"\`, \`"제주"\`처럼 배송 지역을 나타내는 문자열입니다.

**반환하는 값**: 배송비를 나타내는 수입니다.

**규칙**: 1번부터 차례로 적용합니다.

1. 주문 금액이 0 이하이면 지역과 관계없이 배송비는 0원입니다.
2. 기본 배송비는 3,000원이고, 주문 금액이 **50,000원 이상**이면 0원입니다.
3. 지역이 \`"제주"\`나 \`"도서"\`(섬 지역)이면 2번에서 정한 배송비에 3,000원을 더합니다.

| 호출 | 반환값 | 이유 |
| --- | --- | --- |
| \`shippingFee(12000, "서울")\` | \`3000\` | 기본 배송비입니다. |
| \`shippingFee(50000, "제주")\` | \`3000\` | 무료 배송인 0원에 3,000원을 더합니다. |
| \`shippingFee(0, "제주")\` | \`0\` | 1번 규칙에서 끝납니다. |
`,
    starter: js`
function shippingFee(total, region) {
  // TODO: 1. 주문 금액이 0 이하이면 0을 반환합니다.

  let fee = 3000;
  // TODO: 2. 주문 금액이 50,000원 이상이면 fee에 0을 저장합니다.

  // TODO: 3. 지역이 제주나 도서이면 fee에 3000을 더합니다.

  return fee;
}

console.log(shippingFee(12000, "서울"));
console.log(shippingFee(50000, "제주"));
`,
    tests: js`
test("shippingFee: 기본 배송비는 3,000원", () => {
  equal(shippingFee(12000, "서울"), 3000);
  equal(shippingFee(1, "서울"), 3000, "주문 금액이 1원인 경우입니다.");
});

test("shippingFee: 50,000원부터 무료", () => {
  equal(shippingFee(49999, "부산"), 3000, "50,000원보다 1원 적은 경우입니다.");
  equal(shippingFee(50000, "부산"), 0, "정확히 50,000원인 경우입니다.");
  equal(shippingFee(80000, "부산"), 0);
});

test("shippingFee: 제주와 도서는 3,000원을 더한다", () => {
  equal(shippingFee(12000, "제주"), 6000);
  equal(shippingFee(12000, "도서"), 6000);
});

test("shippingFee: 무료 배송이어도 제주는 3,000원을 더한다", () => {
  equal(shippingFee(50000, "제주"), 3000);
});

test("shippingFee: 주문 금액이 0 이하이면 지역과 관계없이 0원", () => {
  equal(shippingFee(0, "제주"), 0);
  equal(shippingFee(-1000, "서울"), 0);
});
`,
    hints: [
      "규칙의 번호 순서대로 코드를 작성합니다. 먼저 1번 규칙을 `if`로 작성합니다. 주문 금액이 0 이하이면 나머지 규칙을 적용할 필요가 없으므로 `return`으로 0을 반환하고 함수를 끝냅니다.",
      "2번에서 `return 0;`을 실행하면 함수가 끝나 3번의 추가 배송비를 더하지 못합니다. `fee`에 0을 저장하기만 하고 다음 줄로 진행합니다. '이상'은 같은 값도 포함하므로 `>=`를 씁니다.\n\n3번은 두 지역 가운데 하나와 같으면 되므로 `||`를 씁니다. `region === \"제주\" || \"도서\"`처럼 뒤쪽의 비교를 생략하면, 빈 문자열이 아닌 `\"도서\"`가 참으로 취급되어 조건이 언제나 참이 됩니다.",
      "1번은 `if (total <= 0) return 0;`입니다. 2번은 `if (total >= 50000) fee = 0;`입니다. 3번은 `if (region === \"제주\" || region === \"도서\") fee += 3000;`입니다.",
    ],
    solution: js`
function shippingFee(total, region) {
  if (total <= 0) return 0;

  let fee = 3000;
  if (total >= 50000) fee = 0;

  if (region === "제주" || region === "도서") fee += 3000;

  return fee;
}

console.log(shippingFee(12000, "서울"));
console.log(shippingFee(50000, "제주"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "공연장 좌석표",
    prompt: md`
공연장의 행의 수와 열의 수를 전달받아 좌석표를 문자열 하나로 만드는 함수 \`seatMap(rows, cols)\`를 완성합니다. 이 레슨에서 배운 중첩 반복을 사용합니다.

**전달받는 값**: \`rows\`는 행의 수(0 이상 10 이하), \`cols\`는 한 행에 있는 좌석의 수입니다.

**반환하는 값**: 좌석표 전체를 나타내는 문자열입니다. \`seatMap(2, 3)\`의 반환값을 출력하면 다음과 같습니다.

\`\`\`text
A1 A2 A3
B1 B2 B3
\`\`\`

**규칙**

1. 좌석 이름은 행의 문자 뒤에 열 번호를 붙인 것입니다. 열 번호는 1부터 셉니다.
2. 행의 문자는 \`names\`에 저장된 \`"ABCDEFGHIJ"\`에서 차례로 읽습니다. \`names[r]\`은 \`names\`의 \`r\`번 문자라는 뜻이고 번호는 0부터 셉니다. \`names[0]\`은 \`"A"\`, \`names[1]\`은 \`"B"\`입니다.
3. 좌석 사이에는 공백 하나(\`" "\`)를, 행 사이에는 줄바꿈 문자 하나를 추가합니다. 줄바꿈 문자는 \`"\n"\`으로 작성합니다.
4. **행의 끝에는 공백이 없고, 마지막 행의 뒤에는 줄바꿈이 없습니다.** 따라서 \`seatMap(2, 3)\`의 반환값은 \`"A1 A2 A3\nB1 B2 B3"\`입니다.
5. \`rows\`가 0이면 빈 문자열 \`""\`을 반환합니다.
`,
    starter: js`
function seatMap(rows, cols) {
  const names = "ABCDEFGHIJ";
  let text = "";

  for (let r = 0; r < rows; r++) {
    // TODO: 첫 행이 아니면 text에 줄바꿈 문자를 추가합니다.

    // TODO: 열 번호를 1부터 cols까지 반복하며 좌석 이름을 추가합니다.
    // 첫 좌석이 아니면 이름 앞에 공백을 추가합니다.

  }

  return text;
}

console.log(seatMap(2, 3));
`,
    tests: js`
test("seatMap: 2행 3열", () => {
  equal(seatMap(2, 3), "A1 A2 A3\nB1 B2 B3");
});

test("seatMap: 한 행과 한 열", () => {
  equal(seatMap(1, 4), "A1 A2 A3 A4", "행이 하나이면 줄바꿈이 없어야 합니다.");
  equal(seatMap(3, 1), "A1\nB1\nC1", "열이 하나이면 공백이 없어야 합니다.");
});

test("seatMap: 열 번호가 두 자리일 때", () => {
  const lines = seatMap(10, 12).split("\n");
  equal(lines.length, 10, "행의 수를 확인하십시오.");
  equal(lines[9], "J1 J2 J3 J4 J5 J6 J7 J8 J9 J10 J11 J12", "마지막 행을 확인하십시오.");
});

test("seatMap: 행이 0이면 빈 문자열을 반환한다", () => {
  equal(seatMap(0, 5), "");
});
`,
    hints: [
      "한 행을 만드는 안쪽 반복문부터 작성합니다. 열 번호 `c`를 1부터 `cols`까지 1씩 늘리면서 좌석 이름을 `text`에 이어 붙입니다. `seatMap(1, 3)`을 출력해 `A1 A2 A3`이 나오는지 확인한 뒤, 행 사이의 줄바꿈을 추가합니다.",
      "좌석 이름의 뒤에 공백을 추가하면 행의 끝에 공백이 남습니다. 첫 좌석이 아닐 때만 이름의 앞에 공백을 추가하면 끝의 공백을 지울 필요가 없습니다. 줄바꿈도 첫 행이 아닐 때만 행의 앞에 추가합니다. 행 번호 `r`은 0부터, 열 번호 `c`는 1부터 시작하므로 첫 번째인지 검사하는 조건이 서로 다릅니다.",
      "바깥쪽 본문의 첫 줄은 `if (r > 0) text += \"\\n\";`입니다. 그 아래에 안쪽 반복문 `for (let c = 1; c <= cols; c++) { … }`를 작성합니다. 안쪽 본문은 `if (c > 1) text += \" \";`와 `text += names[r] + c;` 두 줄입니다.",
    ],
    solution: js`
function seatMap(rows, cols) {
  const names = "ABCDEFGHIJ";
  let text = "";

  for (let r = 0; r < rows; r++) {
    if (r > 0) text += "\n";

    for (let c = 1; c <= cols; c++) {
      if (c > 1) text += " ";
      text += names[r] + c;
    }
  }

  return text;
}

console.log(seatMap(2, 3));
`,
  },
]);
