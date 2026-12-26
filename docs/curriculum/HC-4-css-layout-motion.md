<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-4 CSS 배치와 움직임

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/css-layout-motion/index.ts)

요소의 크기가 정해지는 규칙을 배우고, 화면 너비에 따라 바뀌는 배치와 짧은 움직임을 CSS로 작성해 행사 안내 페이지를 완성한다.

## 목표 문제

다음은 행사 안내 페이지의 배치를 나타낸 그림이다. 휴대폰처럼 좁은 화면에서는 모든 부분이 위에서 아래로 한 열에 놓인다. 넓은 화면에서는 신청 폼이 소개와 시간표의 오른쪽에 놓인다. `*`로 표시한 부분은 페이지를 스크롤해도 화면에 계속 표시된다.

```text
좁은 화면       넓은 화면
┌──────────┐    ┌───────────────────────┐
│ 머리말   │    │ 머리말*               │
├──────────┤    ├───────────────┬───────┤
│ 소개     │    │ 소개          │ 신청* │
├──────────┤    ├───────────────┤       │
│ 시간표   │    │ 시간표        │       │
├──────────┤    ├───────────────┴───────┤
│ 신청     │    │ 꼬리말                │
├──────────┤    └───────────────────────┘
│ 꼬리말   │
└──────────┘
```

이 모듈을 마치면 HTML은 바꾸지 않고 CSS만으로 두 배치를 만들 수 있다.

## 학습 목표

- 너비와 높이가 각각 무엇을 기준으로 계산되는지 판정하고, 내용이 늘어도 넘치거나 겹치지 않도록 크기를 지정한다.
- position(요소의 위치를 정하는 속성)과 쌓임 맥락(앞뒤 순서를 함께 비교하는 요소의 묶음)으로 겹친 요소의 위치와 순서를 정한다.
- Flexbox와 Grid로 카드나 목록 같은 부품과 페이지 전체의 배치를 만들고, 화면 너비에 맞춰 바꾼다.
- 전환(값이 일정한 시간 동안 단계적으로 바뀌게 하는 기능)과 키프레임(시점마다 지정한 모양)으로 짧은 움직임을 만든다. 움직임을 줄이도록 설정한 사용자에게는 움직임을 없앤다.

## 완료 점검

본문 옆에 보조 영역이 있는 페이지를 화면 너비 360 px과 1,000 px에 맞게 배치했다. 긴 이름과 긴 웹 주소를 넣어도 가로 스크롤이 생기지 않는지 확인했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [크기가 정해지는 규칙](#lesson-css-flow-sizing) | 핵심 | 40분 | — |
| 2 | [자리 옮기기와 겹치는 순서](#lesson-css-position-stacking) | 핵심 | 45분 | — |
| 3 | [Flexbox로 만드는 부품](#lesson-css-flex-patterns) | 핵심 | 35분 | — |
| 4 | [Grid로 구성하는 화면 배치](#lesson-css-grid-areas) | 핵심 | 50분 | — |
| 5 | [전환과 움직임](#lesson-css-transitions-animations) | 핵심 | 45분 | — |
| 6 | [놓인 자리에 맞추는 컨테이너 쿼리](#lesson-css-container-queries) | 보충 | 35분 | — |
| 7 | [CSS가 적용되지 않을 때](#lesson-css-debugging) | 보충 | 40분 | — |

## 핵심 레슨

<a id="lesson-css-flow-sizing"></a>

### 1. 크기가 정해지는 규칙

핵심 · 40분 · [본문 원본](../../src/content/modules/css-layout-motion/css-flow-sizing.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-flow-sizing.ts)

**학습 목표:** 너비와 높이가 각각 무엇을 기준으로 계산되는지 판정하고, 내용이 늘거나 화면 크기가 달라져도 넘치거나 겹치지 않도록 크기를 지정한다.

**쓰이는 곳:** 안내 문장이 세 줄이라서 배경을 칠한 영역의 높이를 72 px로 고정하는 경우가 있다. 이때 문장이 네 줄로 늘거나 사용자가 글자 크기를 키우면 문장이 영역 밖으로 나와 아래 내용과 겹친다. 크기가 무엇을 기준으로 정해지는지 알면 이런 문제가 생기지 않는 값을 지정할 수 있다.

**본문 절:** 일반 흐름: 배치를 지정하지 않았을 때 · 너비는 부모에, 높이는 내용에 맞춘다 · 내용에 맞추는 너비 · 높이는 고정하지 않는다 · 뷰포트를 기준으로 하는 단위 · 논리 속성: 문장의 방향을 기준으로 한 이름

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 내용이 길어져도 넘치지 않는 안내 영역 (CSS)
- `ex2` 내용이 짧아도 화면을 채우는 페이지 (CSS)

**서술형**

- `d1` 로그인 카드를 화면 가운데에 놓으려고 카드를 감싼 `<div>`에 `height: 100%; display: grid; place-items: center;`를 지정했다. `place-items: center`는 자식을 가로와 세로의 가운데에 놓는 선언이다. `<div>`의 부모인 `<body>`에는 높이를 지정하지 않았다. 카드는 가로로는 가운데에 있지만 세로로는 화면 위쪽에 있다. 그 이유와 고치는 방법을 쓰라.

**참고 자료**

- [MDN · CSS의 크기 조절](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Sizing) — 이미지처럼 원래 크기가 있는 요소의 크기와 CSS로 지정한 크기
- [MDN · <length>의 뷰포트 단위](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) — svh, lvh, dvh의 차이 (영문)
- [MDN · 논리 속성과 값](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values) — 논리 속성의 전체 목록 (영문)

<a id="lesson-css-position-stacking"></a>

### 2. 자리 옮기기와 겹치는 순서

핵심 · 45분 · [본문 원본](../../src/content/modules/css-layout-motion/css-position-stacking.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-position-stacking.ts)

**학습 목표:** position의 다섯 값이 요소를 무엇을 기준으로 옮기는지 구분해 사용한다. 요소가 다른 요소에 가려질 때 어느 요소의 순서를 고쳐야 하는지 쌓임 맥락으로 찾아 설명한다.

**쓰이는 곳:** 상품 사진 위에 할인 표시를 놓거나 메뉴를 화면 위쪽에 고정하려면 요소를 원래 자리에서 옮겨야 한다. 옮긴 요소가 다른 요소와 겹치면 어느 쪽이 위에 보일지도 정해야 한다. 이때 메뉴의 순서를 나타내는 숫자를 9999로 키워도 계속 가려지는 경우가 있다. 숫자를 서로 비교하는 범위를 알아야 이 문제를 고칠 수 있다.

**본문 절:** 요소를 옮기는 position · 카드의 모서리에 배지 놓기 · 화면에 고정하는 fixed와 sticky · 겹치는 순서를 정하는 z-index · 순서를 비교하는 범위인 쌓임 맥락 · 언제나 맨 위에 그려지는 최상위 레이어

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 배지와 카드 전체를 덮는 링크 (CSS)
- `ex2` 가려지는 메뉴와 사라지는 머리말 (CSS)

**브라우저 실험 · 부모의 순서와 자식의 순서**

그림에는 부모와 그 안의 자식, 그리고 부모의 형제인 옆 상자가 겹쳐 있습니다. 옆 상자의 z-index는 2입니다. 값을 바꿀 때마다 맨 위에 보이는 상자를 기록하십시오.

1. 부모의 z-index를 `auto`로, 부모의 opacity를 1로 두고 자식의 z-index를 1, 10, 999로 바꾸십시오.
2. 자식을 999로 두고 부모의 z-index를 1로 바꾸십시오. 다음에는 3으로 바꾸십시오.
3. 부모의 z-index를 다시 `auto`로 두고 부모의 opacity만 0.9로 바꾸십시오.

**서술형**

- `d1` 머리말에는 `position: sticky; top: 0; z-index: 1`이 있다. 머리말 안의 펼침 메뉴에는 `position: absolute; z-index: 9999`가 있다. 본문의 카드에는 `position: relative; z-index: 2`가 있다. 메뉴를 펼치면 카드에 가려진다. 그 이유를 쌓임 맥락으로 설명하고, 고치는 방법을 두 가지 쓰라.

**참고 자료**

- [MDN · 포지셔닝](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Positioning) — 다섯 값을 차례로 바꾸어 보는 예제
- [MDN · 쌓임 맥락](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_positioned_layout/Stacking_context) — 쌓임 맥락을 만드는 조건의 전체 목록
- [MDN · 최상위 레이어](https://developer.mozilla.org/en-US/docs/Glossary/Top_layer) — 대화 상자와 팝오버가 그려지는 최상위 레이어의 정의 (영문)

<a id="lesson-css-flex-patterns"></a>

### 3. Flexbox로 만드는 부품

핵심 · 35분 · [본문 원본](../../src/content/modules/css-layout-motion/css-flex-patterns.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-flex-patterns.ts)

**학습 목표:** 한 줄에 들어가지 않는 자식을 다음 줄로 넘기는 목록, 사진과 텍스트가 나란한 줄, 버튼의 위치가 맞는 카드를 Flexbox로 만든다. 내용이 길어질 때 어느 요소가 줄어들지 지정한다.

**쓰이는 곳:** 짧은 이름으로 확인할 때는 문제가 없던 댓글 목록도 긴 이름이 하나 들어오면 사진이 사라지거나 텍스트가 화면 밖으로 나갈 수 있다. 공간이 부족할 때 줄어들 요소와 크기를 유지할 요소를 미리 정해 두면 내용의 길이가 달라져도 배치가 유지된다.

**본문 절:** 한 줄에 들어가지 않으면 다음 줄로 넘기기 · 크기를 유지할 요소와 줄어들 요소 정하기 · 버튼의 위치가 맞는 카드 · 화면의 순서와 읽는 순서

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 이름이 길어도 배치가 유지되는 댓글 (CSS)
- `ex2` 검색 줄과 버튼의 위치가 맞는 카드 (CSS)

**서술형**

- `d1` 파일 목록의 한 줄에 `display: flex`를 지정했고 자식은 둘이다. 하나는 배경 이미지로 아이콘을 표시하는 너비 40 px의 빈 `<div>`다. 다른 하나는 파일 이름 `.name`이 들어 있는 `.text`다. `.name`에는 `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`를 지정했다. 그런데 이름이 길면 아이콘의 너비가 줄어들고 `…`도 나오지 않는다. 두 현상의 이유와 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 플렉스 항목의 비율 조절하기](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Controlling_flex_item_ratios) — flex의 세 값과 내용의 최소 너비(min-content) (영문)
- [MDN · 플렉스 항목 순서 바꾸기](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Ordering_items) — order와 접근성 (영문)
- [MDN · Flexbox](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Flexbox) — 기본 속성 다시 보기

<a id="lesson-css-grid-areas"></a>

### 4. Grid로 구성하는 화면 배치

핵심 · 50분 · [본문 원본](../../src/content/modules/css-layout-motion/css-grid-areas.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-grid-areas.ts)

**학습 목표:** 영역에 이름을 붙여 화면을 배치하고 화면 너비에 따라 배치를 바꾼다. 목록에 들어가는 열의 수와 너비를 계산하고, 여러 카드의 내용이 같은 높이에서 시작하게 만든다.

**쓰이는 곳:** 넓은 화면에서는 메뉴를 본문의 왼쪽에 두고, 휴대폰처럼 좁은 화면에서는 본문의 위나 아래에 두는 사이트가 많다. 화면마다 HTML을 따로 만들면 같은 내용을 여러 번 고쳐야 한다. CSS에 화면 너비별 배치만 따로 작성하면 HTML 하나로 모든 화면에 대응할 수 있다.

**본문 절:** 영역에 이름을 붙여 배치하기 · 화면 너비에 따라 배치 바꾸기 · 그리드 선의 번호로 위치 정하기 · 위치를 지정하지 않은 항목의 자동 배치 · 열의 수를 자동으로 정하기: `auto-fill`과 `auto-fit` · 여러 카드의 행을 맞추기: `subgrid`

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 화면 너비에 따라 바뀌는 페이지 배치 (CSS)
- `ex2` 행의 높이를 맞춘 상품 목록 (CSS)

**브라우저 실험 · 열의 수와 열의 너비**

1. 부모의 너비를 900 px, 열의 최소 너비를 200 px, 간격을 20 px, 항목의 수를 2개로 맞추십시오. `auto-fill`과 `auto-fit`에서 열 하나의 너비가 각각 얼마인지 기록하십시오.
2. 열이 네 개에서 세 개로 바뀌는 부모의 너비를 본문의 방법으로 먼저 계산하십시오. 그다음 부모의 너비를 줄이면서 계산한 값과 맞는지 확인하십시오.
3. 부모를 900 px로 되돌리고 항목을 하나씩 늘리십시오. 항목이 몇 개일 때부터 두 방법의 결과가 같아지는지 확인하십시오.
4. 부모의 너비를 240 px, 열의 최소 너비를 300 px로 바꾸고, 부모를 넘는 너비가 얼마인지 확인하십시오.

**서술형**

- `d1` 왼쪽 열에 메뉴, 오른쪽 열에 본문을 놓은 페이지가 있다. 열은 `grid-template-columns: 200px 1fr`로 정했다. 본문 안의 `pre` 요소에 줄바꿈이 없는 긴 코드 한 줄을 넣자, 메뉴의 너비는 그대로인데 페이지 전체에 가로 스크롤이 생겼다. `pre`에는 `overflow: auto`가 지정되어 있다. 페이지가 가로로 넘친 이유와 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 그리드](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Grids) — 영역의 이름과 그리드 선의 번호로 요소를 배치하는 방법
- [MDN · grid-template-areas](https://developer.mozilla.org/ko/docs/Web/CSS/grid-template-areas) — 영역의 이름을 작성하는 규칙과 예제
- [MDN · 서브그리드](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid) — 부모 그리드의 행과 열을 자식 그리드에서 사용하는 방법(영문)

<a id="lesson-css-transitions-animations"></a>

### 5. 전환과 움직임

핵심 · 45분 · [본문 원본](../../src/content/modules/css-layout-motion/css-transitions-animations.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-transitions-animations.ts)

**학습 목표:** 값이 단계적으로 바뀌도록 전환을 지정하고, 키프레임으로 반복되는 움직임을 만들며, 움직임을 줄이도록 설정한 사용자에게는 움직임을 없앤다.

**쓰이는 곳:** 목록에서 항목이 순식간에 사라지면 무엇이 바뀌었는지 알기 어렵다. 항목이 짧은 시간 동안 흐려지며 사라지면 어느 항목이 없어졌는지 알 수 있다. 반대로 움직임이 길거나 크면 사용자가 기다려야 하고, 어지러움을 느끼는 사람도 있다. 그래서 어디에 얼마 동안 움직임을 쓸지 정하는 기준이 필요하다.

**본문 절:** 전환: 값이 단계적으로 바뀌게 하기 · 시간 함수: 바뀌는 속도 정하기 · transform: 다른 요소의 배치를 바꾸지 않고 옮기기 · 움직임이 끊기지 않는 속성 선택하기 · 키프레임 애니메이션: 반복되거나 자동으로 시작하는 움직임 · 동작 줄이기 설정 확인하기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 마우스를 올리면 떠오르는 카드 (CSS)
- `ex2` 회전하는 표시와 나타나는 알림 (CSS)

**브라우저 실험 · 시간 함수에 따른 움직임**

1. 지난 시간을 50%로 맞추고 다섯 가지 시간 함수의 움직인 거리를 기록하십시오. 본문의 표와 같은지 확인하십시오.
2. `ease-out`과 `ease-in`을 차례로 선택하고, '시간 10%마다의 상자 위치'에서 상자 사이의 간격을 비교하십시오. 간격이 넓은 곳은 같은 시간에 더 많이 움직인 곳입니다. 처음과 끝 가운데 어느 쪽이 넓은지 기록하십시오.
3. 지난 시간을 0%부터 조금씩 늘리면서, `ease`에서 움직인 거리가 50%를 넘는 시점을 찾으십시오.

**서술형**

- `d1` 마우스를 올리면 버튼이 4px 위로 올라가는 효과를 만들었다. 마우스를 올렸을 때 버튼의 `margin-top`을 0에서 `-4px`로 바꾸고, 버튼에 `transition: all 1s`를 지정했다. 그런데 버튼 아래의 문장까지 함께 움직이고 반응도 느리다. 이 CSS의 문제 세 가지와 각각의 해결 방법을 설명하고, 고친 CSS를 작성하라.

**참고 자료**

- [MDN · CSS 트랜지션 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_transitions/Using_CSS_transitions) — 속성, 시간, 시간 함수, 기다리는 시간을 지정하는 방법
- [MDN · CSS 애니메이션 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_animations/Using_CSS_animations) — 키프레임을 작성하고 반복하는 방법
- [web.dev · 애니메이션 가이드](https://web.dev/articles/animations-guide) — 배치와 그리기를 다시 하지 않는 속성 (영문)

## 보충 레슨

<a id="lesson-css-container-queries"></a>

### 6. 놓인 자리에 맞추는 컨테이너 쿼리

보충 · 35분 · [본문 원본](../../src/content/modules/css-layout-motion/css-container-queries.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-container-queries.ts)

**학습 목표:** 화면이 아니라 요소가 놓인 자리의 너비에 따라 요소의 모양을 바꾸고, 미디어 쿼리와 컨테이너 쿼리 가운데 알맞은 것을 선택한다.

**쓰이는 곳:** 쇼핑몰의 같은 상품 카드가 본문에는 넓게, 본문 옆의 좁은 영역에는 좁게 놓일 때가 있다. 넓은 자리에서는 사진 옆에 설명을 두고, 좁은 자리에서는 사진 아래에 설명을 두어야 읽기 쉽다. 두 카드는 같은 화면에 함께 있으므로 화면의 너비만 확인해서는 두 모양을 구별할 수 없다. 카드가 놓인 자리의 너비를 확인하는 방법이 필요하다.

**본문 절:** 화면의 너비와 놓인 자리의 너비 · 컨테이너 자신의 모양은 바꿀 수 없다 · 이름을 붙여 비교할 컨테이너 선택하기 · 컨테이너의 너비에 비례하는 길이 · 미디어 쿼리와 컨테이너 쿼리 가운데 선택하기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 본문과 사이드바에 놓이는 상품 카드 (CSS)
- `ex2` 영역의 너비에 맞추는 통계 항목 (CSS)

**서술형**

- `d1` 카드의 너비가 300px 이상이면 카드 안의 사진과 설명을 가로로 놓으려고 한다. 그래서 `.card { container-type: inline-size; }`와 `@container (min-width: 300px) { .card { display: flex; } }`를 작성했다. 그런데 카드가 300px보다 넓어져도 배치가 바뀌지 않는다. 페이지에 다른 컨테이너는 없다. 이유를 설명하고 고치는 방법을 쓰라.

**참고 자료**

- [MDN · CSS 컨테이너 쿼리](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_containment/Container_queries) — 컨테이너의 종류와 이름, 컨테이너 단위
- [web.dev · 컨테이너 쿼리 배우기](https://web.dev/learn/css/container-queries) — 미디어 쿼리와 비교한 설명 (영문)

<a id="lesson-css-debugging"></a>

### 7. CSS가 적용되지 않을 때

보충 · 40분 · [본문 원본](../../src/content/modules/css-layout-motion/css-debugging.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-debugging.ts)

**학습 목표:** CSS가 예상대로 적용되지 않을 때 개발자 도구로 네 단계를 확인해 원인을 찾고, 잘못 작성한 선언과 가로 넘침을 고친다.

**쓰이는 곳:** CSS를 잘못 작성해도 브라우저는 화면에 오류 메시지를 표시하지 않는다. 원인을 모른 채 값을 여러 개 바꾸면, 고쳐지더라도 이유를 알 수 없고 다른 부분의 모양이 달라지기도 한다. 확인하는 순서를 정해 두면 원인을 먼저 찾고 필요한 곳만 고칠 수 있다.

**본문 절:** 개발자 도구에서 볼 곳 · 원인을 찾는 네 단계 · 오류 메시지 없이 무시되는 선언 · 올바르게 작성했지만 적용되지 않는 선언 · 가로 넘침을 만드는 요소 찾기 · 하나씩 바꾸고 다른 조건에서도 확인하기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 적용되지 않는 선언 고치기 (CSS)
- `ex2` 가로 스크롤의 원인 없애기 (CSS)

**서술형**

- `d1` `<span class="badge">`에 다음 CSS를 적용했다. `.badge { display: inline; width: 80px color: white; background: crimson; margin-top: 10px; }` 적용되지 않는 선언을 모두 찾아 이유를 쓰고, 너비·글자색·위쪽 여백이 모두 적용되도록 고치라.

**참고 자료**

- [MDN · CSS 디버깅](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Debugging_CSS) — 개발자 도구로 규칙과 값을 확인하는 방법
- [web.dev · CSS 디버깅](https://web.dev/learn/css/debugging) — 적용되지 않는 원인을 나누어 찾는 방법 (영문)

## 백지 복습

1. 블록 요소의 `width: auto`와 `height: auto`가 각각 무엇을 기준으로 정해지는지 쓰고, `height: 50%`를 지정해도 적용되지 않는 경우를 설명하라.
2. `z-index: 999`인 자식 요소가 `z-index: 2`인 다른 요소에 가려지는 예를 그림으로 그리고, 그 이유를 쌓임 맥락으로 설명하라.
3. 자식 요소가 내용의 너비보다 줄어들지 않아 부모를 넘칠 때, Flexbox에서는 자식에 어떤 속성을 지정하는지 쓰라. Grid에서는 열의 크기 `1fr`을 어떤 값으로 바꾸는지도 쓰라.
4. 너비가 860 px인 Grid에서 열의 최소 너비가 200 px이고 간격이 20 px일 때 들어가는 열의 수를 계산하라. 항목이 두 개뿐이면 `auto-fill`과 `auto-fit`의 결과가 어떻게 다른지도 쓰라.
5. 요소를 `transform`으로 옮길 때와 `margin`으로 옮길 때, 주변 요소의 위치와 브라우저가 다시 하는 작업이 각각 어떻게 다른지 쓰라.

## 과제: 행사 안내 페이지

저장 키 `html-css-event-page` · 자기 점검 · [과제 원본](../../src/content/modules/css-layout-motion/assignment.ts)

이 분야에서 배운 HTML과 CSS를 사용해 도서관 행사의 안내 페이지를 만듭니다. 페이지는 행사 소개, 시간표, 참가 신청의 세 구역으로 이루어집니다.

파일 네 개를 작성합니다. `index.html`에는 내용을, `theme.css`에는 색과 텍스트의 모양을, `layout.css`에는 배치를, `states.css`에는 상태에 따라 바뀌는 모양과 움직임을 작성합니다. 네 파일을 합친 화면이 바로 아래에 나타납니다. JavaScript는 사용하지 않습니다.

**핵심** 단계 세 개(문서의 구조, 색과 텍스트, 화면 배치)를 차례로 완료하면 휴대폰과 컴퓨터에서 모두 사용할 수 있는 페이지가 됩니다. **보충** 단계에서는 상태에 따른 모양과 움직임을 추가하고, 자신의 설계를 설명합니다.

### 요구사항

- CSS를 모두 지워도 제목, 메뉴, 시간표, 신청 폼의 내용과 역할을 그대로 알 수 있다.
- 마우스 없이 키보드만으로 메뉴의 링크를 열고, 시간표를 스크롤하고, 신청 폼을 제출할 수 있다.
- 모든 텍스트의 명도 대비가 4.5 이상이고, 브라우저의 글자 크기를 두 배로 키워도 페이지가 가로로 넘치지 않는다.
- 화면 너비 320px에서는 세 구역이 한 열로, 900px 이상에서는 두 열로 배치된다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 문서의 구조 | 핵심 | 코드 `page-html` |
| 색과 텍스트 | 핵심 | 코드 `theme-css` |
| 화면 배치 | 핵심 | 코드 `layout-css` |
| 상태와 움직임, 설계 설명 | 보충 | 코드 `states-css`, 답안 `states-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 문서의 구조 | 제목, 메뉴, 목록, 표, 폼이 의미에 맞는 요소로 작성되어 있고, 입력 칸의 레이블과 표의 제목 셀이 바르게 연결되어 있다. |
| 색과 텍스트 | 색을 변수 몇 개로 정해 일관되게 사용하고, 모든 텍스트의 대비가 충분하며, 사용자가 설정한 글자 크기에 따라 텍스트의 크기가 바뀐다. |
| 화면 배치 | 좁은 화면과 넓은 화면의 배치가 모두 자연스럽고, 텍스트가 길거나 글자 크기가 커도 넘치지 않는다. |
| 상태와 움직임 | 마우스 포인터를 올린 상태, 초점을 받은 상태, 오류 상태를 눈으로 구분할 수 있다. 움직임이 짧고, 동작 줄이기를 설정한 사용자에게는 움직임을 적용하지 않는다. |
| 설계 설명 | 대비의 값, 제목이 가려지는 이유, 넘침을 고친 선언, CSS 없이도 의미를 알 수 있는 이유를 자신의 코드를 근거로 구체적으로 설명한다. |

### 자동 테스트

- `document`: 구역, 제목, 메뉴
- `document`: 그림과 행사 정보
- `document`: 시간표
- `document`: 신청 폼
- `theme`: 변수로 지정한 색
- `theme`: 텍스트와 버튼의 대비
- `theme`: 텍스트의 크기와 줄
- `layout`: 고정된 머리말과 메뉴
- `layout`: 한 열과 두 열
- `layout`: 머리말 아래에 고정되는 신청 구역
- `layout`: 좁은 화면과 큰 글자 크기
- `layout`: 행사 정보와 폼의 입력 칸
- `states`: 마우스, 초점, 잘못 입력한 칸
- `states`: 움직임과 동작 줄이기 설정

### 선택 심화 문제

- `ch1` 기기의 설정과 선택한 테마
- `ch2` 한 달 달력
