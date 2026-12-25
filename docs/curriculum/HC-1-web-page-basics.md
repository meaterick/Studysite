<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-1 웹 페이지의 구조와 모양

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/web-page-basics/index.ts)

주소를 입력하고 화면이 나오기까지의 순서에서 출발해, HTML로 뜻을 적고 CSS로 크기와 배치를 정하는 방법을 익힌다.

## 목표 문제

상품 페이지를 열면 흰 화면이 0.5초 가까이 보인다. 화면이 나온 뒤에는 입력 칸이 옆으로 삐져나와 있고, 파란색이어야 할 버튼이 회색이다. 스크립트의 위치를 바꿔 첫 화면을 앞당기고, 상자의 너비와 규칙의 우선순위를 셈해 나머지 두 문제를 고친다.

## 학습 목표

- 주소를 부분으로 나누어 읽고, 요청에서 첫 화면까지 걸리는 시간을 단계별로 계산한다.
- 내용의 뜻에 맞는 태그로 문서를 구성하고, 낭독기와 키보드로도 쓸 수 있는지 확인한다.
- 겹치는 CSS 규칙 가운데 적용되는 것을 우선순위로 판정한다.
- 박스 모델로 요소의 크기를 계산하고, Flexbox와 Grid로 폭에 맞춰 배치한다.

## 완료 점검

뜻에 맞는 태그로 만든 페이지에 카드 목록과 메뉴 막대를 배치하고, 폭이 바뀌어도 넘치지 않게 만들어 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [주소를 입력하면 화면이 나오기까지](#lesson-browser-request-render) | 핵심 | 40분 | — |
| 2 | [HTML 문서의 구조와 의미](#lesson-html-structure-semantics) | 핵심 | 40분 | — |
| 3 | [CSS 선택자와 우선순위](#lesson-css-selectors-cascade) | 핵심 | 35분 | — |
| 4 | [박스 모델과 요소의 크기](#lesson-css-box-model) | 핵심 | 40분 | — |
| 5 | [Flexbox와 Grid로 배치하기](#lesson-css-flex-grid) | 핵심 | 40분 | — |
| 6 | [화면 크기와 테마에 맞추기](#lesson-css-responsive) | 보충 | 30분 | — |

## 핵심 레슨

<a id="lesson-browser-request-render"></a>

### 1. 주소를 입력하면 화면이 나오기까지

핵심 · 40분 · [본문 원본](../../src/content/modules/web-page-basics/browser-request-render.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/browser-request-render.ts)

**학습 목표:** 주소를 부분으로 나누어 읽고, 요청에서 첫 화면까지의 순서를 설명하며, 스크립트가 첫 화면을 얼마나 늦추는지 계산한다.

**쓰이는 곳:** 화면이 늦게 뜰 때 어느 단계가 원인인지 알아야 고칠 수 있다. 네트워크 탭의 막대도, 상대 주소가 엉뚱한 곳을 여는 문제도 이 순서를 알면 읽힌다.

**본문 절:** 주소의 부분 · 요청이 서버에 닿기까지 · 받은 글이 화면이 되기까지 · 스크립트가 첫 화면을 늦추는 까닭

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 상대 주소로 링크 걸기 (HTML)
- `ex2` 첫 화면을 늦추지 않는 head (HTML)

**브라우저 실험 · 첫 화면이 나오는 시각**

1. 처음 값에서 첫 화면이 나오는 시각을 기록하십시오. `<script defer>`로 바꾸고 첫 화면과 단추가 동작하는 시각이 각각 어떻게 달라지는지 비교하십시오.
2. `<script>`로 되돌리고 스크립트 실행 시간을 0에서 300 ms까지 늘려 보십시오. `<script defer>`에서도 되풀이하십시오.
3. 스크립트 실행 시간을 100 ms로 되돌리고 왕복 시간을 200 ms로 올리십시오. 연결을 `이미 연결됨`으로 바꾸면 HTML이 얼마나 일찍 도착하는지 식으로 설명하십시오.

**서술형**

- `d1` 해외 사용자의 왕복 시간이 200 ms인 페이지가 있다. DNS 조회 20 ms, 서버가 HTML을 만드는 데 50 ms가 걸리고, HTML이 도착한 뒤 `<head>`의 CSS(210 ms)와 `<script src>`(300 ms, 실행 100 ms)를 함께 요청한다. 첫 화면이 나오는 시각을 계산하고, 코드 한 곳을 고쳐 줄일 수 있는 시간을 근거와 함께 쓰라.

**참고 자료**

- [MDN · 웹페이지를 표시한다는 것: 브라우저는 어떻게 동작하는가](https://developer.mozilla.org/ko/docs/Web/Performance/Guides/How_browsers_work) — 요청에서 칠하기까지의 단계를 더 자세히 설명한 글
- [MDN · URL이란?](https://developer.mozilla.org/ko/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL) — 주소의 부분과 상대 주소
- [HTML Standard · The script element](https://html.spec.whatwg.org/multipage/scripting.html#the-script-element) — async와 defer의 정확한 동작. 표준의 그림이 비교하기 좋다 (영문)

<a id="lesson-html-structure-semantics"></a>

### 2. HTML 문서의 구조와 의미

핵심 · 40분 · [본문 원본](../../src/content/modules/web-page-basics/html-structure-semantics.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/html-structure-semantics.ts)

**학습 목표:** 내용의 뜻에 맞는 태그를 골라 문서를 구성하고, 제목의 단계와 대체 글, 표의 머리를 갖춘 페이지를 만든다.

**쓰이는 곳:** 화면 낭독기, 검색 엔진, 브라우저의 기본 동작은 모양이 아니라 태그의 뜻을 보고 움직인다. 뜻에 맞는 태그를 쓰면 코드를 더 쓰지 않고도 키보드 조작과 목차를 얻는다.

**본문 절:** 요소, 태그, 속성 · 문서의 뼈대 · 뜻에 맞는 태그 · 링크와 버튼 · 이미지의 대체 글 · 표의 머리

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 뜻에 맞는 태그로 바꾸기 (HTML)
- `ex2` 낭독기로 읽을 수 있는 표와 이미지 (HTML)

**서술형**

- `d1` 동료가 `<div class="title">`에 큰 글씨를 주고 `<div class="btn">`에 클릭 동작을 붙여 화면을 만들었다. 눈으로 보기에는 문제가 없다. 어떤 사용자가 무엇을 못 하게 되는지 두 가지를 쓰고, 태그를 어떻게 바꿀지 쓰라.

**참고 자료**

- [MDN · HTML로 웹 구성하기](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content) — 태그를 하나씩 익히는 입문 과정
- [MDN · HTML 요소 참고서](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements) — 태그마다 쓰임과 속성을 찾아볼 때
- [W3C WAI · Images Tutorial](https://www.w3.org/WAI/tutorials/images/) — 이미지의 종류에 따라 대체 글을 쓰는 방법 (영문)

<a id="lesson-css-selectors-cascade"></a>

### 3. CSS 선택자와 우선순위

핵심 · 35분 · [본문 원본](../../src/content/modules/web-page-basics/css-selectors-cascade.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-selectors-cascade.ts)

**학습 목표:** 원하는 요소만 고르는 선택자를 쓰고, 규칙이 겹칠 때 어느 것이 적용되는지 우선순위를 셈해 판정한다.

**쓰이는 곳:** 분명히 색을 바꿨는데 화면이 그대로인 문제의 대부분은 다른 규칙이 이겼기 때문이다. 우선순위를 셈할 수 있으면 값을 이리저리 바꾸지 않고 원인을 찾는다.

**본문 절:** 규칙의 모양 · 요소를 고르는 방법 · 규칙이 겹칠 때 · 물려받는 속성 · 이기기 쉬운 CSS보다 고치기 쉬운 CSS

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 필요한 항목만 고르기 (CSS)
- `ex2` !important 없이 이기기 (CSS)

**서술형**

- `d1` `.button { background: gray; }` 뒤에 `.primary { background: blue; }`를 적었는데 `<button class="button primary">`가 회색이다. 다른 파일에 `#form .button { background: gray; }`가 있었다. 까닭을 우선순위로 설명하고, `!important` 없이 고치는 방법을 하나 쓰라.

**참고 자료**

- [MDN · CSS 선택자](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_selectors) — 선택자의 종류를 모두 모은 목록
- [MDN · 명시도](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascade/Specificity) — 우선순위를 세는 규칙과 예외
- [MDN · Handling conflicts](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Handling_conflicts) — 캐스케이드와 상속을 예제로 익히는 입문 글 (영문)

<a id="lesson-css-box-model"></a>

### 4. 박스 모델과 요소의 크기

핵심 · 40분 · [본문 원본](../../src/content/modules/web-page-basics/css-box-model.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-box-model.ts)

**학습 목표:** 내용, 안쪽 여백, 테두리, 바깥 여백으로 요소가 차지하는 크기를 계산하고, 부모를 넘치는 요소를 고친다.

**쓰이는 곳:** 너비를 100%로 정한 입력 칸이 화면 밖으로 삐져나오고, 여백 두 개를 더했는데 하나만큼만 벌어지는 일이 흔하다. 상자의 크기를 셈할 줄 알면 원인을 바로 찾는다.

**본문 절:** 네 겹의 상자 · width가 정하는 것 · 겹치는 바깥 여백 · 블록과 인라인 · 길이의 단위 · 넘치는 내용

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 폭이 정해진 카드 (CSS)
- `ex2` 화면을 넘치는 가입 폼 고치기 (CSS)

**브라우저 실험 · content-box와 border-box**

1. 처음 값(width 200, padding 20, border 5)에서 화면에서 차지하는 너비를 식으로 계산한 뒤 그림과 비교하십시오.
2. `border-box`로 바꾸고 padding을 0에서 40까지 늘리며, 변하는 너비와 변하지 않는 너비를 찾으십시오.
3. `content-box`로 되돌리고 width를 부모와 같은 300으로 올리십시오. 넘치지 않으려면 padding과 border가 얼마여야 하는지 확인하고, 같은 값에서 `border-box`는 어떻게 되는지 비교하십시오.

**서술형**

- `d1` 너비 360 px인 부모 안에 상자 두 개를 나란히 놓으려고 각각 `width: 50%`, `padding: 10px`, `border: 1px solid`를 주었더니 둘째 상자가 아래 줄로 내려갔다. 상자 하나가 실제로 차지하는 너비를 계산해 까닭을 설명하고, 고치는 방법과 그때 내용의 너비를 쓰라.

**참고 자료**

- [MDN · 박스 모델](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Box_model) — 블록과 인라인, box-sizing을 예제로 익히는 글
- [MDN · 여백 상쇄 정복](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_box_model/Mastering_margin_collapsing) — 바깥 여백이 겹치는 조건을 모두 정리한 글

<a id="lesson-css-flex-grid"></a>

### 5. Flexbox와 Grid로 배치하기

핵심 · 40분 · [본문 원본](../../src/content/modules/web-page-basics/css-flex-grid.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-flex-grid.ts)

**학습 목표:** 한 방향으로 놓는 Flexbox와 행과 열로 놓는 Grid를 골라 쓰고, 남는 너비가 요소에 어떻게 나뉘는지 계산한다.

**쓰이는 곳:** 메뉴 막대, 카드 목록, 옆 단이 있는 화면은 거의 모든 사이트에 있다. 두 배치 방법만 알면 이 모양을 좌표 계산 없이 몇 줄로 만들고, 화면 폭이 바뀌어도 유지할 수 있다.

**본문 절:** 한 방향으로 놓는 Flexbox · 남는 너비를 나누는 flex · 행과 열로 놓는 Grid · 무엇을 고를까

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` Flexbox로 메뉴 막대 만들기 (CSS)
- `ex2` Grid로 옆 단과 상품 목록 놓기 (CSS)

**브라우저 실험 · flex가 너비를 나누는 방법**

1. 컨테이너의 너비 480 px, gap 16 px에서 `flex 없음`, `flex: 1 1 auto`, `flex: 1`을 차례로 고르고 세 요소의 너비를 기록하십시오. 본문의 표와 비교하십시오.
2. `flex: 1 1 auto`에서 너비를 300 px로 줄이십시오. 모자란 너비가 얼마이고, 어느 요소가 가장 많이 줄어드는지 확인하십시오.
3. `B에만 flex: 1`을 고르고 너비를 바꾸어 보십시오. 폭이 바뀌어도 A와 C의 너비가 그대로인 구간을 찾으십시오.

**서술형**

- `d1` 너비 900 px인 영역에 `grid-template-columns: repeat(auto-fill, minmax(200px, 1fr))`과 `gap: 20px`로 상품을 늘어놓았다. 열의 수와 한 칸의 너비를 계산하고, 영역이 600 px로 줄면 어떻게 되는지 쓰라.

**참고 자료**

- [MDN · flexbox의 기본 개념](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox) — 주축과 교차축, flex 속성의 설명
- [MDN · 그리드 레이아웃의 기본 개념](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout) — 열과 행, fr, minmax의 설명
- [CSS Flexible Box Layout · Resolving Flexible Lengths](https://www.w3.org/TR/css-flexbox-1/#resolve-flexible-lengths) — 남는 너비를 나누는 계산의 정확한 순서 (영문)

## 보충 레슨

<a id="lesson-css-responsive"></a>

### 6. 화면 크기와 테마에 맞추기

보충 · 30분 · [본문 원본](../../src/content/modules/web-page-basics/css-responsive.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-responsive.ts)

**학습 목표:** 좁은 화면부터 쓰는 미디어 쿼리로 반응형 배치를 만들고, CSS 변수로 밝은 테마와 어두운 테마를 만든다.

**쓰이는 곳:** 같은 페이지를 폭 360 px인 휴대폰과 1,440 px인 모니터에서 함께 쓴다. 화면마다 페이지를 따로 만들지 않고 하나의 CSS로 맞추는 방법이 필요하다.

**본문 절:** 휴대폰의 폭을 알리는 meta · 좁은 화면부터 쓰기 · 조건 없이 맞춰지는 값 · CSS 변수로 만드는 테마

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 폭에 따라 바뀌는 배치 (CSS)
- `ex2` 변수로 두 테마 만들기 (CSS)

**서술형**

- `d1` 동료가 `@media (min-width: 900px)`의 세 열 규칙을 먼저, `@media (min-width: 600px)`의 두 열 규칙을 나중에 적었다. 폭 1,200 px에서 보이는 열의 수와 까닭을 쓰고, 고치는 방법을 쓰라.

**참고 자료**

- [MDN · Responsive web design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design) — 미디어 쿼리와 유동 배치의 입문 글 (영문)
- [MDN · 사용자 정의 속성 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascading_variables/Using_CSS_custom_properties) — CSS 변수의 상속과 대신 쓸 값
- [W3C WCAG 2.2 · Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — 글자와 바탕의 명도 대비 기준 (영문)

## 백지 복습

1. 주소를 입력하고 첫 화면이 나오기까지의 단계를 순서대로 쓰고, `<script>`와 `<script defer>`가 첫 화면의 시각을 어떻게 바꾸는지 설명하라.
2. `div`에 클릭 동작을 붙인 것과 `button`의 차이를 세 가지 쓰라.
3. `#a .b p`, `.b .c`, `p.c`의 우선순위를 세 칸으로 쓰고, 상속받은 값과 직접 고른 규칙 가운데 어느 쪽이 이기는지 쓰라.
4. `content-box`와 `border-box`에서 테두리까지의 너비를 구하는 식을 각각 쓰라.
5. `flex: 1`과 `flex: 1 1 auto`가 너비를 나누는 방법의 차이를 쓰고, Grid를 고르는 기준을 쓰라.
