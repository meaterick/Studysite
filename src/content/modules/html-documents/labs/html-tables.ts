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
    title: "셀을 병합한 시간표",
    prompt: md`
아래의 시간표를 HTML의 표로 완성합니다. 시작 코드에는 첫 행과 1교시 행만 있고, 셀은 아직 병합하지 않았습니다. 같은 내용이 이어진 셀은 하나로 **병합합니다.**

| 교시 | 월 | 화 | 수 |
| --- | --- | --- | --- |
| 1 | 과학 실험 | 국어 | 체육 |
| 2 | 과학 실험 | 영어 | 체육 |
| 점심 | 점심시간 | 점심시간 | 점심시간 |
| 3 | 수학 | 미술 | 미술 |

**규칙**

1. 월요일의 \`과학 실험\`과 수요일의 \`체육\`은 각각 1교시와 2교시의 두 행을 차지합니다.
2. \`점심시간\`은 월요일부터 수요일까지 세 열을 차지합니다.
3. 3교시의 \`미술\`은 화요일과 수요일의 두 열을 차지합니다.
4. 첫 행의 네 셀은 열의 이름이고, 첫 열의 \`1\`, \`2\`, \`점심\`, \`3\`은 행의 이름입니다. 이 여덟 셀은 \`<th>\`로 작성하고 \`scope\`를 지정합니다. 나머지 셀은 \`<td>\`로 작성합니다.
5. 표의 제목 \`1반 시간표\`는 시작 코드에 있는 \`<caption>\`을 그대로 사용합니다.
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
  <!-- TODO: 1교시 행의 셀을 병합하고, 2교시, 점심,
       3교시 행을 작성합니다. -->
</table>
`,
    page: { css: "table { border-collapse: collapse; } td, th { border: 1px solid #999; padding: 8px 14px; text-align: center; }" },
    tests: js`
${GRID}
const rows = () => $$("table tr");

test("위치: 화면에 표시되는 셀이 시간표와 같다", () => {
  equal(grid(rows()), [
    ["교시", "월", "화", "수"],
    ["1", "과학 실험", "국어", "체육"],
    ["2", "과학 실험", "영어", "체육"],
    ["점심", "점심시간", "점심시간", "점심시간"],
    ["3", "수학", "미술", "미술"],
  ], "병합한 셀을 원래대로 나누었을 때 행마다 표시되는 텍스트입니다.");
});

test("모든 행이 네 열을 차지한다", () => {
  equal(grid(rows()).map((row) => row.length), [4, 4, 4, 4, 4], "행마다 차지하는 열의 수입니다. 4보다 크면 셀이 많고, 작으면 셀이 모자랍니다.");
});

test("같은 내용이 이어진 셀을 하나로 병합했다", () => {
  const count = (name) => $$("td").filter((td) => text(td) === name).length;
  equal({ "과학 실험": count("과학 실험"), 체육: count("체육"), 점심시간: count("점심시간"), 미술: count("미술") }, { "과학 실험": 1, 체육: 1, 점심시간: 1, 미술: 1 }, "내용마다 작성한 td의 수입니다.");
});

test("머리 셀: 요일은 열의 이름, 교시는 행의 이름이다", () => {
  equal($$('th[scope="col"]').map(text), ["교시", "월", "화", "수"]);
  equal($$('th[scope="row"]').map(text), ["1", "2", "점심", "3"]);
  equal($$("th").length, 8, "머리 셀(th)의 수입니다. 첫 행의 네 셀과 교시를 나타내는 네 셀만 th로 작성하고, 나머지는 td로 작성합니다.");
});
`,
    hints: [
      "1교시 행부터 고칩니다. 이 행에는 아래로 두 행을 차지할 셀이 두 개 있습니다. 그다음 2교시, 점심, 3교시 행을 차례로 작성합니다. 행을 하나 작성할 때마다 차지한 위치의 합이 4인지 셉니다.",
      "2교시 행은 네 위치 가운데 두 위치를 1교시의 과학 실험과 체육이 이미 차지합니다. 그래서 행의 이름인 `2`와 `영어`, 두 셀만 작성합니다. 빈 `<td>`를 추가하면 셀이 오른쪽으로 밀립니다.",
      "1교시 행의 셀은 `<td rowspan=\"2\">과학 실험</td>`과 `<td rowspan=\"2\">체육</td>`로 고칩니다. 점심 행에는 행의 이름 다음에 `<td colspan=\"3\">점심시간</td>`을 작성합니다. 3교시 행에는 `수학` 다음에 `<td colspan=\"2\">미술</td>`을 작성합니다.",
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
    title: "요금표를 머리·본문·바닥으로 나누기",
    prompt: md`
전기와 수도 요금을 정리한 표를 고칩니다. 열의 이름이 두 행에 나뉘어 있는데, 첫 행의 셀을 병합하지 않아 \`전기\`와 \`수도\`가 아래의 열과 맞지 않습니다. 행의 종류도 구분되어 있지 않습니다.

**규칙**

1. 머리 두 행은 \`<thead>\`, 자료 두 행(3월, 4월)은 \`<tbody>\`, 합계 행은 \`<tfoot>\`으로 묶습니다.
2. \`달\`은 두 행을 차지하고, \`전기\`와 \`수도\`는 각각 두 열을 차지합니다.
3. \`전기\`와 \`수도\`의 \`scope\`는 여러 열의 이름임을 나타내는 값으로 바꿉니다. 열은 시작 코드의 \`<colgroup>\`으로 이미 묶어 두었습니다. \`<caption>\` 바로 뒤에 그대로 둡니다.
4. 표 전체를 클래스가 \`table-scroll\`인 \`<div>\`로 감쌉니다. 화면이 좁을 때 이 \`<div>\` 안에서만 스크롤하게 하는 CSS는 이미 적용되어 있습니다.
5. 이 \`<div>\`에 키보드로 초점을 둘 수 있게 하고, \`role="region"\`과 스크린 리더가 읽을 이름을 지정합니다. 이름의 내용은 자유롭게 정합니다.

**완성한 머리 두 행의 모양**: 병합한 셀을 원래대로 나누어 표시하면 다음과 같습니다.

| 첫째 열 | 둘째 열 | 셋째 열 | 넷째 열 | 다섯째 열 |
| --- | --- | --- | --- | --- |
| 달 | 전기 | 전기 | 수도 | 수도 |
| 달 | 사용량 | 금액 | 사용량 | 금액 |
`,
    starter: html`
<!-- TODO: 표를 div로 감싸고, 행을 종류별로 묶고, 머리 셀을 병합합니다. -->
<table>
  <caption>봄철 요금</caption>
  <colgroup></colgroup>
  <colgroup span="2"></colgroup>
  <colgroup span="2"></colgroup>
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

test("행 묶기: 머리 2행, 본문 2행, 바닥 1행", () => {
  equal(["thead", "tbody", "tfoot"].map((name) => $$(name + " > tr").length), [2, 2, 1], "차례로 thead, tbody, tfoot 안에 있는 행의 수입니다.");
  equal($$("tfoot th").map(text), ["합계"]);
});

test("셀 병합: 머리 셀이 자료의 열과 맞는다", () => {
  equal(grid($$("thead tr")), [["달", "전기", "전기", "수도", "수도"], ["달", "사용량", "금액", "사용량", "금액"]], "병합한 셀을 원래대로 나누었을 때 머리 두 행에 표시되는 텍스트입니다.");
});

test("scope: 전기와 수도는 여러 열의 이름이다", () => {
  equal($$('th[scope="colgroup"]').map(text), ["전기", "수도"]);
  equal($$('thead th[scope="col"]').map(text), ["달", "사용량", "금액", "사용량", "금액"]);
});

test("좁은 화면: 페이지 전체가 아니라 div 안에서만 스크롤한다", async () => {
  await resize(360);
  const wrap = $(".table-scroll");
  ok(wrap.contains($("table")), "클래스가 table-scroll인 div가 표를 감싸야 합니다.");
  ok(wrap.scrollWidth > wrap.clientWidth, "화면 너비가 360px일 때 표가 div보다 넓어야 합니다.");
  ok(document.documentElement.scrollWidth <= 360, "화면 너비가 360px일 때 페이지 전체가 가로로 스크롤됩니다.");
});

test("표를 감싼 div: 키보드로 초점을 둘 수 있고 이름이 있다", () => {
  const wrap = $(".table-scroll");
  equal(wrap.getAttribute("tabindex"), "0", "div의 tabindex 속성입니다.");
  equal(wrap.getAttribute("role"), "region", "div의 role 속성입니다.");
  ok(wrap.getAttribute("aria-label") || wrap.getAttribute("aria-labelledby"), "aria-label이나 aria-labelledby로 이름을 지정합니다.");
});
`,
    hints: [
      "세 단계로 나누어 고칩니다. 먼저 행을 `<thead>`, `<tbody>`, `<tfoot>`으로 묶습니다. 다음으로 머리 두 행이 차지하는 위치를 셉니다. 자료 행이 다섯 위치를 차지하므로 머리 두 행도 각각 다섯이 되어야 합니다. 마지막으로 표 전체를 `<div>`로 감쌉니다.",
      "첫 행은 `달` 1 + `전기` 2 + `수도` 2 = 5입니다. 둘째 행은 위에서 내려온 `달`이 한 위치를 차지하므로, 지금 있는 네 셀을 그대로 두면 합이 5가 됩니다. 둘째 행에 빈 셀을 추가하지 않습니다.",
      "`달`에는 `rowspan=\"2\"`를 추가합니다. `전기`와 `수도`의 여는 태그는 `<th scope=\"colgroup\" colspan=\"2\">`로 바꿉니다. 표를 감싸는 여는 태그는 `<div class=\"table-scroll\" role=\"region\" aria-label=\"봄철 요금 표\" tabindex=\"0\">`입니다.",
    ],
    solution: html`
<div class="table-scroll" role="region" aria-label="봄철 요금 표" tabindex="0">
  <table>
    <caption>봄철 요금</caption>
    <colgroup></colgroup>
    <colgroup span="2"></colgroup>
    <colgroup span="2"></colgroup>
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
