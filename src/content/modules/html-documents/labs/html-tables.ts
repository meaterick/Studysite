import { defineExercises, html, js, md } from "../../../kit";

/** 합친 칸을 펼쳐 줄과 칸의 표로 바꾼다. 채점 코드에 넣어 쓴다. */
const GRID = js`
// 합친 칸을 펼쳐, 화면에 보이는 자리마다 어떤 칸이 있는지 적은 표를 만든다.
const grid = (rows) => {
  const map = [];
  rows.forEach((tr, y) => {
    map[y] = map[y] || [];
    let x = 0;
    for (const cell of tr.cells) {
      while (map[y][x] !== undefined) x++;
      for (let dy = 0; dy < cell.rowSpan; dy++) for (let dx = 0; dx < cell.colSpan; dx++) { map[y + dy] = map[y + dy] || []; map[y + dy][x + dx] = text(cell); }
      x += cell.colSpan;
    }
  });
  return map.slice(0, rows.length).map((row) => Array.from(row, (v) => v === undefined ? "(빈자리)" : v));
};
`;

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "합친 칸이 있는 시간표",
    prompt: md`
다음 시간표를 만듭니다. 같은 글이 이어진 칸은 하나로 **합칩니다.**

| 교시 | 월 | 화 | 수 |
| --- | --- | --- | --- |
| 1 | 과학 실험 | 국어 | 체육 |
| 2 | 과학 실험 | 영어 | 체육 |
| 점심 | 점심시간 | 점심시간 | 점심시간 |
| 3 | 수학 | 미술 | 미술 |

- 제목은 \`1반 시간표\`입니다.
- 첫 행의 네 칸은 열의 머리, 첫 열의 \`1\`, \`2\`, \`점심\`, \`3\`은 행의 머리입니다.
- 월요일 과학 실험은 두 행, 수요일 체육도 두 행, 점심시간은 세 열, 미술은 두 열을 차지합니다.
`,
    starter: html`
<table>
  <caption>1반 시간표</caption>
  <tr>
    <th scope="col">교시</th>
    <th scope="col">월</th>
    <th scope="col">화</th>
    <th scope="col">수</th>
  </tr>
  <tr>
    <th scope="row">1</th>
    <td>과학 실험</td>
    <td>국어</td>
    <td>체육</td>
  </tr>
  <!-- TODO: 2교시, 점심, 3교시를 적고 이어진 칸을 합칩니다. -->
</table>
`,
    page: { css: "table { border-collapse: collapse; } td, th { border: 1px solid #999; padding: 8px 14px; text-align: center; }" },
    tests: js`
${GRID}
const rows = () => $$("table tr");

test("자리: 화면에 보이는 칸이 시간표와 같다", () => {
  equal(grid(rows()), [
    ["교시", "월", "화", "수"],
    ["1", "과학 실험", "국어", "체육"],
    ["2", "과학 실험", "영어", "체육"],
    ["점심", "점심시간", "점심시간", "점심시간"],
    ["3", "수학", "미술", "미술"],
  ], "합친 칸을 펼쳤을 때 행마다 보이는 글입니다.");
});

test("모든 행이 네 자리를 차지한다", () => {
  equal(grid(rows()).map((row) => row.length), [4, 4, 4, 4, 4], "칸이 밀리거나 모자란 행이 있습니다.");
});

test("같은 글은 한 칸으로 합쳤다", () => {
  const count = (name) => $$("td").filter((td) => text(td) === name).length;
  equal({ "과학 실험": count("과학 실험"), 체육: count("체육"), 점심시간: count("점심시간"), 미술: count("미술") }, { "과학 실험": 1, 체육: 1, 점심시간: 1, 미술: 1 }, "글마다 적은 칸의 수입니다.");
});

test("머리: 요일은 열, 교시는 행의 머리다", () => {
  equal($$('th[scope="col"]').map(text), ["교시", "월", "화", "수"]);
  equal($$('th[scope="row"]').map(text), ["1", "2", "점심", "3"]);
  equal($$("th").length, 8, "머리 칸(th)은 요일 줄의 네 칸과 교시 네 칸입니다. 나머지는 자료 칸(td)입니다. th의 수");
});
`,
    hints: [
      "1교시 행부터 고칩니다. 아래로 두 행을 차지할 칸이 두 개 있습니다. 그다음 행에는 남은 자리의 칸만 적습니다.",
      "2교시 행은 네 자리 가운데 두 자리를 위에서 내려온 칸이 차지합니다. 행의 머리와 영어, 두 칸만 적으면 됩니다.",
      "`<td rowspan=\"2\">과학 실험</td>`, `<td rowspan=\"2\">체육</td>`, `<td colspan=\"3\">점심시간</td>`, `<td colspan=\"2\">미술</td>`를 씁니다.",
    ],
    solution: html`
<table>
  <caption>1반 시간표</caption>
  <tr>
    <th scope="col">교시</th>
    <th scope="col">월</th>
    <th scope="col">화</th>
    <th scope="col">수</th>
  </tr>
  <tr>
    <th scope="row">1</th>
    <td rowspan="2">과학 실험</td>
    <td>국어</td>
    <td rowspan="2">체육</td>
  </tr>
  <tr>
    <th scope="row">2</th>
    <td>영어</td>
  </tr>
  <tr>
    <th scope="row">점심</th>
    <td colspan="3">점심시간</td>
  </tr>
  <tr>
    <th scope="row">3</th>
    <td>수학</td>
    <td colspan="2">미술</td>
  </tr>
</table>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "요금표의 머리와 합계 나누기",
    prompt: md`
전기와 수도 요금을 적은 표입니다. 열의 이름이 두 줄로 되어 있고, 행이 하나도 묶여 있지 않습니다.

- 머리 두 행은 \`thead\`, 자료 두 행은 \`tbody\`, 합계 행은 \`tfoot\`으로 묶습니다.
- \`달\`은 두 행을, \`전기\`와 \`수도\`는 각각 두 열을 차지합니다. \`전기\`와 \`수도\`에는 여러 열을 대표하는 \`scope\`를 적습니다.
- 표를 \`div\`로 감싸 폭이 좁을 때 상자 안에서만 스크롤하게 합니다. 클래스는 \`table-scroll\`이고(CSS는 이미 있습니다), 키보드로 초점을 둘 수 있게 하고 이름을 붙입니다.
`,
    starter: html`
<!-- TODO: 상자로 감싸고, 행을 묶고, 머리 칸을 합칩니다. -->
<table>
  <caption>봄철 요금</caption>
  <tr>
    <th scope="col">달</th>
    <th scope="col">전기</th>
    <th scope="col">수도</th>
  </tr>
  <tr>
    <th scope="col">사용량</th>
    <th scope="col">금액</th>
    <th scope="col">사용량</th>
    <th scope="col">금액</th>
  </tr>
  <tr>
    <th scope="row">3월</th>
    <td>210 kWh</td>
    <td>31,200원</td>
    <td>9 m³</td>
    <td>12,400원</td>
  </tr>
  <tr>
    <th scope="row">4월</th>
    <td>180 kWh</td>
    <td>26,800원</td>
    <td>8 m³</td>
    <td>11,100원</td>
  </tr>
  <tr>
    <th scope="row">합계</th>
    <td>390 kWh</td>
    <td>58,000원</td>
    <td>17 m³</td>
    <td>23,500원</td>
  </tr>
</table>
`,
    page: { css: "body { margin: 8px; } .table-scroll { overflow-x: auto; } table { border-collapse: collapse; min-width: 560px; } td, th { border: 1px solid #999; padding: 8px 12px; white-space: nowrap; }" },
    tests: js`
${GRID}

test("묶음: 머리 2행, 자료 2행, 합계 1행", () => {
  equal(["thead", "tbody", "tfoot"].map((name) => $$(name + " > tr").length), [2, 2, 1], "차례로 thead, tbody, tfoot에 든 행의 수입니다.");
  equal($$("tfoot th").map(text), ["합계"]);
});

test("자리: 머리 칸이 자료의 열과 맞는다", () => {
  equal(grid($$("thead tr")), [["달", "전기", "전기", "수도", "수도"], ["달", "사용량", "금액", "사용량", "금액"]], "합친 칸을 펼쳤을 때 머리 두 행에 보이는 글입니다.");
});

test("scope: 전기와 수도는 여러 열을 대표한다", () => {
  equal($$('th[scope="colgroup"]').map(text), ["전기", "수도"]);
  equal($$('thead th[scope="col"]').map(text), ["달", "사용량", "금액", "사용량", "금액"]);
});

test("좁은 화면: 페이지는 그대로 있고 상자 안에서만 스크롤한다", async () => {
  await resize(360);
  const wrap = $(".table-scroll");
  ok(wrap.contains($("table")), "table-scroll 상자가 표를 감싸야 합니다.");
  ok(wrap.scrollWidth > wrap.clientWidth, "폭 360px에서 상자 안의 표가 상자보다 넓어야 합니다.");
  ok(document.documentElement.scrollWidth <= 360, "폭 360px에서 페이지 전체가 옆으로 밀립니다.");
});

test("상자: 키보드로 초점을 둘 수 있고 이름이 있다", () => {
  const wrap = $(".table-scroll");
  equal(wrap.getAttribute("tabindex"), "0", "상자의 tabindex 속성입니다.");
  equal(wrap.getAttribute("role"), "region", "상자의 role 속성입니다.");
  ok(wrap.getAttribute("aria-label") || wrap.getAttribute("aria-labelledby"), "aria-label이나 aria-labelledby로 이름을 붙입니다.");
});
`,
    hints: [
      "머리 두 행의 자리부터 셉니다. 자료 행이 다섯 자리이므로 머리 두 행도 각각 다섯 자리가 되어야 합니다.",
      "첫 행은 `달`(1) + `전기`(2) + `수도`(2) = 5입니다. 둘째 행은 위에서 내려온 `달`이 한 자리를 차지하므로 네 칸만 적은 지금 그대로 맞습니다.",
      "`<th scope=\"col\" rowspan=\"2\">달</th>`, `<th scope=\"colgroup\" colspan=\"2\">전기</th>`를 쓰고, 바깥은 `<div class=\"table-scroll\" role=\"region\" aria-label=\"봄철 요금 표\" tabindex=\"0\">`으로 감쌉니다.",
    ],
    solution: html`
<div class="table-scroll" role="region" aria-label="봄철 요금 표" tabindex="0">
  <table>
    <caption>봄철 요금</caption>
    <thead>
      <tr>
        <th scope="col" rowspan="2">달</th>
        <th scope="colgroup" colspan="2">전기</th>
        <th scope="colgroup" colspan="2">수도</th>
      </tr>
      <tr>
        <th scope="col">사용량</th>
        <th scope="col">금액</th>
        <th scope="col">사용량</th>
        <th scope="col">금액</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">3월</th>
        <td>210 kWh</td>
        <td>31,200원</td>
        <td>9 m³</td>
        <td>12,400원</td>
      </tr>
      <tr>
        <th scope="row">4월</th>
        <td>180 kWh</td>
        <td>26,800원</td>
        <td>8 m³</td>
        <td>11,100원</td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">합계</th>
        <td>390 kWh</td>
        <td>58,000원</td>
        <td>17 m³</td>
        <td>23,500원</td>
      </tr>
    </tfoot>
  </table>
</div>
`,
  },
]);
