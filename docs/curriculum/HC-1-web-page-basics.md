<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-1 웹 페이지의 구조와 모양

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/web-page-basics/index.ts)

웹 주소를 입력한 뒤 화면이 표시되기까지의 과정을 배우고, HTML(내용의 구조를 작성하는 언어)과 CSS(색·크기·배치를 지정하는 언어)로 웹 페이지를 만든다.

## 목표 문제

상품 페이지를 열면 0.5초 가까이 흰 화면만 보인다. 화면이 표시된 뒤에는 입력 칸의 오른쪽 끝이 카드 밖으로 넘쳐 있고, 파란색으로 지정한 버튼이 회색으로 보인다.

이 모듈에서는 브라우저가 주소를 읽고 화면을 표시하는 단계를 먼저 배워, 첫 화면이 늦게 나오는 원인을 찾는다. 그다음 요소의 너비를 계산하는 방법과, 모양을 지정한 규칙이 겹칠 때 하나를 적용하는 순서를 배워 나머지 두 문제를 고친다.

## 학습 목표

- 웹 주소를 부분으로 나누어 각 부분의 뜻을 설명하고, 요청을 보낸 뒤 첫 화면이 표시되기까지 걸리는 시간을 단계별로 계산한다.
- 내용의 의미에 맞는 태그(내용의 종류를 나타내는 HTML 표기)로 문서를 구성한다. 스크린 리더(화면의 내용을 음성으로 읽는 프로그램)와 키보드로도 사용할 수 있는지 확인한다.
- 한 요소에 여러 CSS 규칙이 겹칠 때, 우선순위를 계산해 어느 규칙이 적용되는지 판정한다.
- 박스 모델(내용, 안쪽 여백, 테두리, 바깥 여백으로 크기를 계산하는 방식)로 요소의 크기를 구한다. Flexbox와 Grid(요소를 배치하는 CSS 기능)로 화면 너비에 맞춰 배치한다.

## 완료 점검

의미에 맞는 태그로 페이지를 작성하고 카드 목록과 메뉴 막대를 배치했다. 화면 너비가 바뀌어도 내용이 넘치지 않으며, 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [주소를 입력하면 화면이 나오기까지](#lesson-browser-request-render) | 핵심 | 45분 | — |
| 2 | [HTML 문서의 구조와 의미](#lesson-html-structure-semantics) | 핵심 | 45분 | — |
| 3 | [CSS 선택자와 우선순위](#lesson-css-selectors-cascade) | 핵심 | 35분 | — |
| 4 | [박스 모델과 요소의 크기](#lesson-css-box-model) | 핵심 | 45분 | — |
| 5 | [Flexbox와 Grid로 배치하기](#lesson-css-flex-grid) | 핵심 | 45분 | — |
| 6 | [화면 크기와 테마에 맞추기](#lesson-css-responsive) | 보충 | 35분 | — |

## 핵심 레슨

<a id="lesson-browser-request-render"></a>

### 1. 주소를 입력하면 화면이 나오기까지

핵심 · 45분 · [본문 원본](../../src/content/modules/web-page-basics/browser-request-render.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/browser-request-render.ts)

**학습 목표:** 웹 주소의 각 부분이 무엇을 뜻하는지 설명하고, 주소를 입력한 뒤 첫 화면이 나오기까지의 단계를 순서대로 말하며, 단계별 시간을 더해 첫 화면이 나오는 시각을 계산한다.

**쓰이는 곳:** 웹 페이지를 열었는데 흰 화면만 오래 보일 때가 있다. 화면이 나오기까지는 여러 단계를 거치므로, 시간이 오래 걸리는 단계를 알아야 고칠 곳을 찾을 수 있다. 링크를 눌렀을 때 의도하지 않은 페이지가 열리는 문제도 웹 주소를 해석하는 규칙을 알면 원인을 찾을 수 있다.

**본문 절:** 브라우저와 서버 · 주소의 부분 · 상대 주소 · 주소를 입력한 뒤 HTML을 받기까지 · HTML을 받은 뒤 화면이 나오기까지 · 스크립트가 첫 화면을 늦추는 이유

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 상대 주소로 링크 작성하기 (HTML)
- `ex2` 첫 화면을 늦추지 않는 head 작성하기 (HTML)

**브라우저 실험 · 첫 화면이 나오는 시각**

1. 초깃값에서 첫 화면이 나오는 시각과 버튼이 동작하는 시각을 기록하십시오. `<script defer>`로 바꾸고 두 시각이 각각 어떻게 달라지는지 비교하십시오.
2. `<script>`로 되돌리고 스크립트 실행 시간을 0에서 300 ms까지 늘리며 첫 화면이 나오는 시각을 확인하십시오. `<script defer>`로 바꾸고 같은 과정을 반복하십시오.
3. 스크립트 실행 시간을 100 ms로 되돌리고 왕복 시간을 200 ms로 올리십시오. 연결을 `이미 연결됨`으로 바꾸면 HTML이 몇 ms 일찍 도착하는지 확인하고, 그 이유를 계산식으로 설명하십시오.

**서술형**

- `d1` 해외 사용자가 https 페이지를 처음 연다. 왕복 시간은 200 ms, DNS 조회는 20 ms, 서버가 HTML을 만드는 시간은 50 ms다. HTML이 도착하면 `<head>`에서 연결한 CSS 파일과 스크립트 파일을 함께 요청한다. CSS를 받는 데 210 ms가 걸린다. `<script src>`로 연결한 스크립트는 받는 데 300 ms, 실행하는 데 100 ms가 걸린다. 첫 화면이 나오는 시각을 계산하라. 그리고 코드 한 곳을 고쳐 첫 화면을 몇 ms 앞당길 수 있는지 근거와 함께 쓰라.

**참고 자료**

- [MDN · 웹페이지를 표시한다는 것: 브라우저는 어떻게 동작하는가](https://developer.mozilla.org/ko/docs/Web/Performance/Guides/How_browsers_work) — 요청에서 그리기까지의 단계를 더 자세히 설명한 문서
- [MDN · URL이란?](https://developer.mozilla.org/ko/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL) — 주소의 각 부분과 상대 주소를 설명한 문서
- [HTML Standard · The script element](https://html.spec.whatwg.org/multipage/scripting.html#the-script-element) — async와 defer의 정확한 동작을 정한 표준 문서. 두 방법을 비교한 그림이 있다 (영문)

<a id="lesson-html-structure-semantics"></a>

### 2. HTML 문서의 구조와 의미

핵심 · 45분 · [본문 원본](../../src/content/modules/web-page-basics/html-structure-semantics.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/html-structure-semantics.ts)

**학습 목표:** 내용의 의미에 맞는 태그를 선택해 문서를 구성하고, 제목의 단계와 이미지의 대체 텍스트, 표의 머리글 셀을 갖춘 페이지를 작성한다.

**쓰이는 곳:** 웹 페이지를 눈으로만 이용하는 것은 아니다. 시각 장애가 있는 사람은 화면의 내용을 음성으로 읽어 주는 프로그램을 쓰고, 검색 사이트는 프로그램으로 페이지의 내용을 수집한다. 이런 프로그램은 글자의 크기나 색이 아니라 HTML에 적힌 내용의 종류를 읽어 무엇이 제목이고 무엇이 버튼인지 판단한다. 그래서 화면의 모양이 같아도 HTML을 작성한 방법에 따라 페이지를 이용할 수 있는 사람이 달라진다.

**본문 절:** 요소, 태그, 속성 · 문서의 기본 구조 · 의미를 나타내는 태그 · 링크와 버튼 · 이미지의 대체 텍스트 · 표의 머리글 셀

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 의미에 맞는 태그로 바꾸기 (HTML)
- `ex2` 스크린 리더로 이해할 수 있는 표와 이미지 (HTML)

**서술형**

- `d1` 동료가 상품 페이지의 제목을 `<div class="title">`로, 구매 버튼을 `<div class="btn">`으로 작성했다. `class`는 CSS에서 요소를 선택할 때 쓰는 이름이다. 동료는 CSS로 제목의 글자를 크게 하고, 버튼에는 클릭했을 때의 동작을 연결했다. 화면의 모양에는 문제가 없다. 이 페이지에서 어떤 사용자가 무엇을 할 수 없는지 두 가지를 쓰고, 각각 어떤 태그로 바꿔야 하는지 쓰라.

**참고 자료**

- [MDN · HTML로 웹 구성하기](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content) — 태그를 하나씩 익히는 입문 과정
- [MDN · HTML 요소 참고서](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements) — 태그의 용도와 속성을 찾아볼 때 쓰는 참고서
- [W3C WAI · Images Tutorial](https://www.w3.org/WAI/tutorials/images/) — 이미지의 종류에 따라 대체 텍스트를 작성하는 방법 (영문)

<a id="lesson-css-selectors-cascade"></a>

### 3. CSS 선택자와 우선순위

핵심 · 35분 · [본문 원본](../../src/content/modules/web-page-basics/css-selectors-cascade.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-selectors-cascade.ts)

**학습 목표:** 모양을 바꿀 요소만 선택하는 CSS 선택자를 작성하고, 여러 규칙이 겹칠 때 명시도를 계산해 어느 규칙이 적용되는지 판정한다.

**쓰이는 곳:** 웹 페이지에서 버튼 하나의 색만 바꾸려 했는데 다른 버튼까지 바뀌거나, 색을 바꾸는 코드를 추가했는데 화면이 그대로인 일이 흔하다. 앞의 문제는 대상을 넓게 지정했기 때문이고, 뒤의 문제는 같은 버튼의 색을 정하는 다른 코드가 우선 적용되기 때문이다. 대상을 지정하는 방법과 적용 순서를 알면 값을 여러 번 바꿔 보지 않고 원인을 찾을 수 있다.

**본문 절:** CSS 규칙의 구성 · 요소를 선택하는 방법 · 규칙이 겹칠 때 · 상속 · 다시 바꾸기 쉬운 CSS

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 필요한 항목만 선택하기 (CSS)
- `ex2` !important 없이 버튼의 배경색 적용하기 (CSS)

**서술형**

- `d1` `id`가 `form`인 요소 안에 `<button class="button primary">저장</button>`이 있다. CSS에는 `.button { background: gray; }`를 작성하고, 그 뒤에 `.primary { background: blue; }`를 작성했다. `background`는 배경을 정하는 CSS 속성이다. 그런데 버튼의 배경은 회색이다. 다른 CSS 파일을 확인하니 `#form .button { background: gray; }`가 있었다. 명시도를 계산해 회색으로 표시되는 이유를 설명하라. 그리고 `!important`를 쓰거나 id 선택자를 추가하지 않고 파란색으로 바꾸는 방법을 하나 쓰라.

**참고 자료**

- [MDN · CSS 선택자](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_selectors) — 선택자의 종류를 모두 모은 목록
- [MDN · 명시도](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascade/Specificity) — 명시도를 계산하는 규칙과 예외
- [MDN · Handling conflicts](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Handling_conflicts) — 캐스케이드와 상속을 예제로 배우는 입문 문서(영문)

<a id="lesson-css-box-model"></a>

### 4. 박스 모델과 요소의 크기

핵심 · 45분 · [본문 원본](../../src/content/modules/web-page-basics/css-box-model.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-box-model.ts)

**학습 목표:** 내용, 안쪽 여백, 테두리, 바깥 여백의 값으로 요소가 차지하는 너비를 계산하고, 부모 요소보다 넓어진 요소의 CSS를 고친다.

**쓰이는 곳:** 입력 칸의 너비를 화면의 100%로 정했는데 오른쪽 끝이 화면 밖으로 나가는 일이 흔하다. 위아래 문단에 간격을 30과 20으로 정했는데 50이 아니라 30만큼만 벌어지기도 한다. 브라우저가 크기와 간격을 계산하는 규칙을 알면 이런 문제의 원인을 찾아 고칠 수 있다.

**본문 절:** 박스 모델 · width가 정하는 너비 · 블록 요소와 인라인 요소 · 바깥 여백 겹침 · 길이의 단위 · 넘치는 내용

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 너비가 정해진 카드 (CSS)
- `ex2` 화면을 넘치는 가입 폼 고치기 (CSS)

**브라우저 실험 · content-box와 border-box**

1. 초깃값(width 200, padding 20, border 5)에서 테두리까지의 너비를 식으로 계산한 뒤 그림의 값과 비교하십시오.
2. `border-box`로 바꾸고 padding을 0에서 40까지 늘리십시오. 테두리까지의 너비와 내용의 너비 가운데 어느 쪽이 변하는지 확인하십시오.
3. `content-box`로 되돌리고 width를 부모의 너비와 같은 300으로 올리십시오. 부모를 넘치지 않으려면 padding과 border가 얼마여야 하는지 확인하십시오. 같은 값에서 `border-box`로 바꾸면 결과가 어떻게 달라지는지 비교하십시오.

**서술형**

- `d1` 내용의 너비가 360px인 부모 요소 안에 요소 두 개를 나란히 놓으려 한다. 두 요소에 각각 `width: 50%`, `padding: 10px`, `border: 1px solid`를 지정했더니 둘째 요소가 아래 줄로 내려갔다. `box-sizing`은 지정하지 않았고, 두 요소 사이에 다른 간격은 없다. 요소 하나의 테두리까지의 너비를 계산하고, 둘째 요소가 내려간 이유를 설명하라. 이어서 고치는 방법과 고친 뒤 내용의 너비를 쓰라.

**참고 자료**

- [MDN · 박스 모델](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Box_model) — 블록·인라인 요소와 box-sizing을 예제로 설명하는 글
- [MDN · 여백 상쇄 정복](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_box_model/Mastering_margin_collapsing) — 바깥 여백 겹침(이 글에서는 '여백 상쇄')이 일어나는 조건을 정리한 글

<a id="lesson-css-flex-grid"></a>

### 5. Flexbox와 Grid로 배치하기

핵심 · 45분 · [본문 원본](../../src/content/modules/web-page-basics/css-flex-grid.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-flex-grid.ts)

**학습 목표:** 한 방향으로 나열할 때는 Flexbox를, 행과 열을 맞출 때는 Grid를 선택해 요소를 배치하고, 남는 너비가 각 요소에 얼마씩 나뉘는지 계산한다.

**쓰이는 곳:** 웹 페이지의 요소는 대부분 위에서 아래로 차례로 놓인다. 그런데 실제 사이트에는 상점 이름과 버튼이 가로로 나란한 메뉴와 여러 줄로 정렬된 상품 목록이 있다. 요소마다 위치를 직접 계산해 지정하면 화면의 너비가 달라질 때마다 다시 계산해야 한다. 이 레슨에서 배우는 두 가지 배치 방법을 사용하면 그 계산을 브라우저가 한다.

**본문 절:** 한 방향으로 나열하는 Flexbox · 남는 너비를 나누는 flex · 행과 열에 배치하는 Grid · 배치 방법 선택하기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` Flexbox로 메뉴 막대 만들기 (CSS)
- `ex2` Grid로 사이드바와 상품 목록 배치하기 (CSS)

**브라우저 실험 · flex가 너비를 나누는 방법**

1. 컨테이너는 `display: flex`를 지정한 부모 요소입니다. 컨테이너의 너비 480 px, gap 16 px에서 `flex 없음`, `flex: 1 1 auto`, `flex: 1`을 차례로 선택하고 세 요소의 너비를 기록하십시오. 본문의 표와 비교하십시오.
2. `flex: 1 1 auto`를 선택한 상태에서 컨테이너의 너비를 300 px로 줄이십시오. 모자란 너비를 계산하고, 어느 요소가 가장 많이 줄어드는지 확인하십시오.
3. `B에만 flex: 1`을 선택하고 컨테이너의 너비를 바꾸십시오. A와 C의 너비가 달라지지 않는 구간을 찾으십시오.

**서술형**

- `d1` 상품 목록의 부모 요소에 `display: grid`와 `gap: 20px`을 지정했다. 열은 `grid-template-columns: repeat(auto-fill, minmax(200px, 1fr))`로 정했다. 부모의 너비가 900 px일 때와 600 px일 때, 열의 수와 한 열의 너비를 각각 계산하라. 그리고 부모의 너비와 열의 수가 어떤 관계인지 쓰라.

**참고 자료**

- [MDN · flexbox의 기본 개념](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox) — 주축과 교차축, flex 속성의 설명
- [MDN · 그리드 레이아웃의 기본 개념](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout) — 열과 행, fr, minmax의 설명
- [CSS Flexible Box Layout · Resolving Flexible Lengths](https://www.w3.org/TR/css-flexbox-1/#resolve-flexible-lengths) — 남는 너비를 나누는 계산의 정확한 순서 (영문)

## 보충 레슨

<a id="lesson-css-responsive"></a>

### 6. 화면 크기와 테마에 맞추기

보충 · 35분 · [본문 원본](../../src/content/modules/web-page-basics/css-responsive.ts) · [실습 원본](../../src/content/modules/web-page-basics/labs/css-responsive.ts)

**학습 목표:** 좁은 화면의 배치를 기본으로 작성하고, 미디어 쿼리로 넓은 화면의 배치를 추가한다. CSS 변수로 밝은 테마와 어두운 테마를 만든다.

**쓰이는 곳:** 같은 페이지를 너비가 360 px인 휴대폰과 1,440 px인 모니터에서 함께 본다. 모니터에 맞춘 배치를 휴대폰에서 그대로 보여 주면 글자가 작아지거나 내용이 화면 밖으로 나간다. 화면마다 페이지를 따로 만들면 내용을 고칠 때마다 모두 고쳐야 한다. 그래서 하나의 페이지가 화면에 맞춰 모양을 바꾸게 하는 방법이 필요하다.

**본문 절:** 휴대폰에서 페이지가 작게 보이는 이유 · 좁은 화면부터 작성하는 미디어 쿼리 · 미디어 쿼리 없이 크기를 제한하는 값 · CSS 변수로 만드는 테마 · 사용자의 설정에 맞추기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 화면 너비에 따라 바뀌는 배치 (CSS)
- `ex2` CSS 변수로 두 테마 만들기 (CSS)

**서술형**

- `d1` 동료가 카드 목록의 열 수를 정하는 규칙 두 개를 작성했다. `@media (min-width: 900px)`의 세 열 규칙이 앞에 있고, `@media (min-width: 600px)`의 두 열 규칙이 뒤에 있다. 두 규칙의 선택자는 같다. 화면 너비가 1,200 px일 때 몇 열로 보이는지와 그 이유를 쓰고, 세 열로 보이도록 고치는 방법을 쓰라.

**참고 자료**

- [MDN · Responsive web design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design) — 화면 너비에 맞추는 배치와 미디어 쿼리를 처음부터 설명한 문서 (영문)
- [MDN · 사용자 정의 속성 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascading_variables/Using_CSS_custom_properties) — CSS 변수의 상속과, 변수가 정해지지 않았을 때 대신 쓸 값을 지정하는 방법
- [W3C WCAG 2.2 · Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — 글자와 배경의 명도 대비 기준 (영문)

## 백지 복습

1. 주소를 입력한 뒤 첫 화면이 표시되기까지의 단계를 순서대로 쓰라. JavaScript 파일을 `<script>`로 불러올 때와 `<script defer>`로 불러올 때 첫 화면이 표시되는 시각이 어떻게 달라지는지도 설명하라.
2. 클릭하면 동작하는 요소를 `div`로 만들 때와 `button`으로 만들 때의 차이를 세 가지 쓰라. 키보드로 사용할 때와 스크린 리더로 읽을 때의 차이를 포함한다.
3. 선택자 `#a .b p`, `.b .c`, `p.c`의 명시도를 각각 id, 클래스, 태그 이름의 개수를 나타내는 세 수로 쓰라. 부모에게서 상속받은 값과 요소를 직접 선택한 규칙의 값이 다를 때 어느 쪽이 적용되는지도 쓰라.
4. `box-sizing`이 `content-box`일 때와 `border-box`일 때, 요소의 테두리까지 포함한 너비를 구하는 식을 각각 쓰라.
5. `flex: 1`과 `flex: 1 1 auto`가 자식 요소에 너비를 나누는 방법의 차이를 쓰고, Flexbox 대신 Grid를 선택하는 기준을 쓰라.
