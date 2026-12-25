import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-tables";

export default defineLesson({
  id: "html-tables",
  title: "표로 자료 정리하기",
  tier: "core",
  requires: ["html-text-content"],
  goal: "표를 머리·본문·합계로 나누고, 합친 칸이 차지하는 자리를 세어 행마다 칸의 수가 맞는 표를 만든다.",
  why: "시간표, 요금표, 재고처럼 행과 열이 만나는 자료는 표가 가장 읽기 쉽다. 칸을 합칠 때 자리를 잘못 세면 열이 한 칸씩 밀려 다른 사람의 시간이나 다른 상품의 가격으로 읽힌다.",
  body: md`
### 표가 알맞은 자료

칸 하나를 읽으려면 **행의 이름과 열의 이름이 모두 필요한** 자료를 표로 만든다. "제주의 빠른 배송은 얼마인가"처럼 두 가지로 찾는 자료가 그렇다. 이름과 값이 한 쌍씩이면 \`<dl>\`, 이름만 늘어놓으면 목록이 낫다. 화면을 나누는 데는 표를 쓰지 않는다.

### 머리, 본문, 합계로 나누기

[[lesson:html-structure-semantics]]에서 다룬 \`<caption>\`과 \`<th scope>\`에 더해, 행의 묶음을 표시한다.

\`\`\`html-run
<style>
  table { border-collapse: collapse; }
  th, td { border: 1px solid silver; padding: 6px 12px; }
  thead, tfoot { background: whitesmoke; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
</style>

<table>
  <caption>3월 지출</caption>
  <thead>
    <tr><th scope="col">항목</th><th scope="col">건수</th><th scope="col">금액</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">식비</th><td class="num">21</td><td class="num">312,000원</td></tr>
    <tr><th scope="row">교통비</th><td class="num">40</td><td class="num">58,000원</td></tr>
  </tbody>
  <tfoot>
    <tr><th scope="row">합계</th><td class="num">61</td><td class="num">370,000원</td></tr>
  </tfoot>
</table>
\`\`\`

| 태그 | 담는 행 | 쓸모 |
| --- | --- | --- |
| \`<thead>\` | 열의 이름 | 긴 표를 인쇄하면 쪽마다 다시 나온다 |
| \`<tbody>\` | 자료. 여러 번 쓸 수 있다 | 월별, 부서별로 행을 묶는다 |
| \`<tfoot>\` | 합계, 평균 | 자료와 구분된다 |

수를 적은 칸은 오른쪽으로 맞춘다. 자릿수가 세로로 맞아 크기를 바로 비교할 수 있다. \`tabular-nums\`는 숫자의 너비를 모두 같게 한다.

### 칸을 합치면 자리를 세어야 한다

\`colspan="2"\`는 오른쪽으로 두 열을, \`rowspan="2"\`는 아래로 두 행을 차지한다. 합친 칸이 차지한 자리에는 **다른 칸을 적지 않는다.** 아래 행을 적을 때는 위에서 내려온 칸이 차지한 자리를 먼저 빼고 나머지만 적는다.

\`\`\`html-run
<style>
  table { border-collapse: collapse; }
  th, td { border: 1px solid silver; padding: 6px 12px; text-align: center; }
</style>

<table>
  <caption>체육관 이용 시간</caption>
  <tr>
    <th scope="col">시간</th><th scope="col">월</th>
    <th scope="col">화</th><th scope="col">수</th>
  </tr>
  <tr><th scope="row">10시</th><td rowspan="2">수영</td><td>요가</td><td>수영</td></tr>
  <tr><th scope="row">11시</th><td colspan="2">자유 이용</td></tr>
</table>
\`\`\`

열이 네 개인 이 표에서 행마다 자리를 세면 다음과 같다.

| 행 | 위에서 내려온 자리 | 이 행에 적은 칸 | 합 |
| --- | --- | --- | --- |
| 머리 | 0 | 1 + 1 + 1 + 1 | 4 |
| 10시 | 0 | 1 + 1 + 1 + 1 | 4 |
| 11시 | 1(수영) | 1 + 2 | 4 |

모든 행의 합이 같아야 한다. 11시 행에 \`<td>\`를 하나 더 적으면 합이 5가 되어 표 오른쪽으로 칸이 튀어나온다. 모자라면 오른쪽 끝이 빈다. 브라우저는 어느 쪽도 오류로 알리지 않는다.

:::warn 흔한 오해: 합친 만큼 빈 td를 적어 자리를 맞춘다
\`<td rowspan="2">\` 아래 행에 빈 \`<td></td>\`를 적으면 그 칸이 다음 열로 밀려나고 뒤의 칸도 모두 한 칸씩 밀린다. 합친 칸이 이미 자리를 차지하고 있으므로 적지 않아야 맞다.
:::

### 여러 열을 묶는 머리

머리 칸이 여러 열을 대표하면 \`scope="colgroup"\`, 여러 행을 대표하면 \`scope="rowgroup"\`을 적는다.

\`\`\`html
<tr>
  <th scope="col" rowspan="2">이름</th>
  <th scope="colgroup" colspan="2">중간고사</th>
</tr>
<tr>
  <th scope="col">국어</th>
  <th scope="col">수학</th>
</tr>
\`\`\`

합친 칸이 많을수록 낭독기로 듣거나 코드로 읽기 어렵다. 머리가 세 겹이 넘으면 표를 둘로 나누는 편이 낫다.

### 좁은 화면에서 넘치는 표

열이 많은 표는 휴대폰의 폭을 넘는다. 표를 상자로 감싸고 상자 안에서만 옆으로 스크롤하게 한다.

\`\`\`html
<div class="table-scroll" role="region" aria-label="3월 지출 표" tabindex="0">
  <table> … </table>
</div>
\`\`\`

\`\`\`css
.table-scroll { overflow-x: auto; }
\`\`\`

\`tabindex="0"\`이 있으면 마우스 없이도 이 상자에 초점을 두고 화살표 키로 스크롤할 수 있다. \`role\`과 \`aria-label\`은 초점을 받은 상자가 무엇인지 낭독기에 알려 준다. 상자가 없으면 페이지 전체가 옆으로 밀린다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "열이 다섯 개인 표의 첫 행에 `<td rowspan=\"3\">` 하나와 `<td colspan=\"2\">` 하나, 보통 칸 두 개가 있다. 둘째 행과 셋째 행에는 보통 칸을 몇 개씩 적어야 하는지 세고, 둘째 행에 다섯 개를 적으면 어떻게 되는지 쓰라.",
      answer: md`
첫 행은 $1 + 2 + 1 + 1 = 5$로 맞다. \`rowspan="3"\`인 칸은 둘째 행과 셋째 행에서도 한 자리를 차지한다. 그래서 두 행에는 각각 $5 - 1 = 4$개를 적는다. \`colspan\`은 그 행에서만 자리를 차지하므로 아래 행과 관계가 없다.

둘째 행에 다섯 개를 적으면 자리의 합이 6이 된다. 칸이 한 열씩 오른쪽으로 밀리고 마지막 칸은 표의 오른쪽으로 튀어나온다.
`,
      keyPoints: [
        "둘째 행과 셋째 행에 네 개씩 적는다고 셌다.",
        "`rowspan`이 아래 행의 자리를 차지한다고 설명했다.",
        "칸이 밀리고 표 밖으로 튀어나온다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "다음 가운데 표로 만들기에 가장 알맞은 자료는?",
      choices: [
        "요리에 넣는 재료 여섯 가지",
        "요일과 시간대마다 다른 진료 의사",
        "회사 이름, 주소, 전화번호",
        "왼쪽에 메뉴, 오른쪽에 본문을 놓은 화면",
      ],
      answer: 1,
      explanation: "요일과 시간이라는 두 이름으로 칸을 찾으므로 표가 알맞다. 재료는 목록, 이름과 값의 짝은 `dl`이 낫고, 화면을 나누는 일은 CSS로 한다.",
    },
    {
      key: "c2",
      question: "열이 네 개인 표에서 앞 행의 첫 칸이 `rowspan=\"2\"`다. 다음 행에 적을 보통 칸의 수는?",
      choices: ["3개", "4개", "2개", "5개"],
      answer: 0,
      explanation: "위에서 내려온 칸이 한 자리를 차지하므로 4 - 1 = 3개를 적는다. 빈 칸까지 네 개를 적으면 뒤의 칸이 한 열씩 밀린다.",
    },
    {
      key: "c3",
      question: "`<tr><th>합계</th><td colspan=\"3\">12</td></tr>`은 몇 개의 열을 차지하는가?",
      choices: ["2개", "3개", "4개", "5개"],
      answer: 2,
      explanation: "`th`가 한 열, `colspan`이 3인 `td`가 세 열을 차지해 모두 네 열이다. 적은 칸의 수(2개)와 차지하는 열의 수는 다르다.",
    },
    {
      key: "c4",
      question: "휴대폰에서 열이 많은 표 때문에 페이지 전체가 옆으로 밀린다. 알맞은 해결책은?",
      choices: [
        "`<body>`에 `overflow: hidden`을 준다.",
        "글자 크기를 8 px로 줄인다.",
        "표를 그림 파일로 바꾼다.",
        "표를 감싼 상자에 `overflow-x: auto`를 준다.",
      ],
      answer: 3,
      explanation: "표를 감싼 상자 안에서만 스크롤하면 페이지의 나머지는 그대로다. `body`에서 잘라 내면 오른쪽 열을 볼 방법이 없고, 그림으로 바꾸면 낭독기로 읽거나 글자를 키울 수 없다.",
    },
    {
      key: "c5",
      question: "금액이 적힌 열을 오른쪽으로 맞추는 까닭은?",
      choices: [
        "낭독기가 오른쪽부터 읽기 때문이다.",
        "자릿수가 세로로 맞아 크기를 비교하기 쉽기 때문이다.",
        "오른쪽으로 맞추어야 합계를 자동으로 구하기 때문이다.",
        "표의 너비가 줄어들기 때문이다.",
      ],
      answer: 1,
      explanation: "일의 자리가 한 줄에 놓이면 긴 수가 큰 수라는 것을 바로 알 수 있다. 정렬은 모양일 뿐이라 합계를 계산하거나 낭독 순서를 바꾸지 않는다.",
    },
  ],
  references: [
    { title: "MDN · HTML 표 기초", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/HTML_table_basics", note: "행과 열, 합친 칸" },
    { title: "W3C WAI · Tables Tutorial", url: "https://www.w3.org/WAI/tutorials/tables/", note: "머리가 여러 겹인 표를 적는 방법 (영문)" },
    { title: "HTML Standard · Tabular data", url: "https://html.spec.whatwg.org/multipage/tables.html", note: "칸의 자리를 정하는 규칙 (영문)" },
  ],
});
