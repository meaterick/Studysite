import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "배송비 규칙",
    prompt: md`
\`shippingFee(total, region)\`은 주문 금액과 지역에 따른 배송비를 돌려줍니다. 위의 규칙부터 차례로 따집니다.

1. 주문 금액이 0 이하이면 배송비는 0원입니다.
2. 기본 배송비는 3,000원이고, 주문 금액이 **50,000원 이상**이면 0원입니다.
3. 지역이 \`"제주"\`나 \`"도서"\`이면 2번에서 정한 배송비에 3,000원을 더합니다.
`,
    starter: js`
function shippingFee(total, region) {
  // TODO: 1. 주문이 없는 경우를 먼저 돌려보냅니다.

  let fee = 3000;
  // TODO: 2. 무료 배송인지 확인합니다.

  // TODO: 3. 지역에 따른 추가 배송비를 더합니다.

  return fee;
}

console.log(shippingFee(12000, "서울"));
console.log(shippingFee(50000, "제주"));
`,
    tests: js`
test("shippingFee: 기본 배송비는 3,000원", () => {
  equal(shippingFee(12000, "서울"), 3000);
  equal(shippingFee(1, "서울"), 3000, "1원어치 주문입니다.");
});

test("shippingFee: 50,000원부터 무료", () => {
  equal(shippingFee(49999, "부산"), 3000, "50,000원 바로 아래입니다.");
  equal(shippingFee(50000, "부산"), 0, "정확히 50,000원입니다.");
  equal(shippingFee(80000, "부산"), 0);
});

test("shippingFee: 제주와 도서는 3,000원을 더한다", () => {
  equal(shippingFee(12000, "제주"), 6000);
  equal(shippingFee(12000, "도서"), 6000);
});

test("shippingFee: 무료 배송이어도 추가 배송비는 받는다", () => {
  equal(shippingFee(50000, "제주"), 3000);
});

test("shippingFee: 주문이 없으면 지역과 관계없이 0원", () => {
  equal(shippingFee(0, "제주"), 0);
  equal(shippingFee(-1000, "서울"), 0);
});
`,
    hints: [
      "규칙의 번호대로 코드를 놓습니다. 1번은 다른 규칙을 볼 필요가 없으므로 `return`으로 바로 끝냅니다.",
      "2번에서 바로 `return 0`을 하면 제주의 추가 배송비를 더하지 못합니다. `fee`의 값만 바꾸고 이어서 진행합니다. '이상'에는 같은 값도 들어갑니다.",
      "`if (total <= 0) return 0;`, `if (total >= 50000) fee = 0;`, `if (region === \"제주\" || region === \"도서\") fee += 3000;`입니다.",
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
행과 열의 수를 받아 좌석표를 글로 만듭니다. \`seatMap(2, 3)\`은 다음 글을 돌려줍니다.

\`\`\`text
A1 A2 A3
B1 B2 B3
\`\`\`

- 행의 이름은 \`"ABCDEFGHIJ"\`에서 차례로 꺼냅니다. 문자열 \`s\`의 \`i\`번째 글자는 \`s[i]\`이고 0부터 셉니다.
- 좌석 사이에는 빈칸 하나, 행 사이에는 줄바꿈(\`"\\n"\`) 하나를 넣습니다.
- **줄의 끝에는 빈칸이 없고, 마지막 행의 뒤에는 줄바꿈이 없습니다.**
`,
    starter: js`
function seatMap(rows, cols) {
  const names = "ABCDEFGHIJ";
  let text = "";

  for (let r = 0; r < rows; r++) {
    // TODO: 첫 행이 아니면 앞에 줄바꿈을 붙입니다.

    // TODO: 열을 되풀이하며 좌석을 붙입니다. 첫 좌석이 아니면 앞에 빈칸을 붙입니다.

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
  equal(seatMap(3, 1), "A1\nB1\nC1", "열이 하나이면 빈칸이 없어야 합니다.");
});

test("seatMap: 열 번호가 두 자리일 때", () => {
  const lines = seatMap(10, 12).split("\n");
  equal(lines.length, 10, "행의 수를 확인하십시오.");
  equal(lines[9], "J1 J2 J3 J4 J5 J6 J7 J8 J9 J10 J11 J12", "마지막 행을 확인하십시오.");
});

test("seatMap: 행이 0이면 빈 글이다", () => {
  equal(seatMap(0, 5), "");
});
`,
    hints: [
      "한 행을 만드는 안쪽 반복을 먼저 완성합니다. `rows`가 1일 때 `A1 A2 A3`이 나오면 줄바꿈을 더합니다.",
      "빈칸을 좌석의 뒤에 붙이면 줄 끝에 빈칸이 남습니다. '첫 번째가 아니면 앞에 붙인다'로 생각하면 끝을 따로 지우지 않아도 됩니다. 열은 1부터 셉니다.",
      "`if (r > 0) text += \"\\n\";` 다음에 `for (let c = 1; c <= cols; c++) { if (c > 1) text += \" \"; text += names[r] + c; }`를 씁니다.",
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
