<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-4 CSS 배치와 움직임

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/css-layout-motion/index.ts)

크기가 정해지는 규칙에서 시작해 겹치기, Flexbox와 Grid로 부품과 화면 틀을 만들고, 짧은 움직임을 더한다. 마지막에는 지금까지 배운 것으로 안내 페이지를 완성한다.

## 목표 문제

행사 안내 페이지의 화면 틀이다. 휴대폰에서는 한 줄로, 넓은 화면에서는 신청 폼이 오른쪽에 붙어 따라 내려온다. 이 모듈을 마치면 이 틀을 HTML을 바꾸지 않고 CSS만으로 만든다.

```text
좁은 화면          넓은 화면
┌──────────┐    ┌───────────────────────┐
│ 머리말   │    │ 머리말(붙어 있음)     │
├──────────┤    ├───────────────┬───────┤
│ 소개     │    │ 소개          │ 신청  │
├──────────┤    ├───────────────┤ (붙어 │
│ 시간표   │    │ 시간표        │  있음)│
├──────────┤    ├───────────────┴───────┤
│ 신청     │    │ 꼬리말                │
└──────────┘    └───────────────────────┘
```

## 학습 목표

- 폭과 높이가 어디에서 정해지는지 판정하고, 내용이 늘어도 깨지지 않는 크기를 적는다.
- position과 쌓임 맥락으로 겹친 요소의 자리와 순서를 정한다.
- Flexbox와 Grid로 부품과 화면 틀을 만들고 화면의 폭에 맞춰 바꾼다.
- 전환과 키프레임으로 짧은 움직임을 만들고, 움직임을 줄이려는 사용자에게 맞춘다.

## 완료 점검

옆 단이 있는 페이지를 폭 360 px과 1,000 px에서 모두 만들고, 긴 이름과 긴 주소를 넣어도 가로 스크롤이 생기지 않는지 확인할 수 있으면 통과다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [크기가 정해지는 규칙](#lesson-css-flow-sizing) | 핵심 | 30분 | — |
| 2 | [자리 옮기기와 겹치는 순서](#lesson-css-position-stacking) | 핵심 | 35분 | — |
| 3 | [Flexbox로 만드는 부품](#lesson-css-flex-patterns) | 핵심 | 30분 | — |
| 4 | [Grid로 짜는 화면 틀](#lesson-css-grid-areas) | 핵심 | 35분 | — |
| 5 | [전환과 움직임](#lesson-css-transitions-animations) | 핵심 | 40분 | — |
| 6 | [놓인 자리에 맞추는 컨테이너 쿼리](#lesson-css-container-queries) | 보충 | 30분 | — |
| 7 | [CSS가 듣지 않을 때](#lesson-css-debugging) | 보충 | 30분 | — |

## 핵심 레슨

<a id="lesson-css-flow-sizing"></a>

### 1. 크기가 정해지는 규칙

핵심 · 30분 · [본문 원본](../../src/content/modules/css-layout-motion/css-flow-sizing.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-flow-sizing.ts)

**학습 목표:** 폭과 높이가 각각 무엇으로 정해지는지 판정하고, 내용이 늘거나 화면이 달라져도 깨지지 않는 크기를 적는다.

**쓰이는 곳:** 시안의 글이 세 줄이라고 상자의 높이를 72 px로 적어 두면, 글이 네 줄이 되거나 사용자가 글자를 키우는 순간 아래 내용과 겹친다. 크기를 정하는 쪽이 어디인지 알면 이런 문제를 미리 피한다.

**본문 절:** 폭은 바깥에서, 높이는 안에서 정해진다 · 내용에 맞춘 폭 · 높이는 되도록 적지 않는다 · 화면을 기준으로 한 단위 · 글의 방향을 따르는 이름

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 글이 늘어도 깨지지 않는 상자 (CSS)
- `ex2` 짧아도 화면을 채우는 페이지 (CSS)

**서술형**

- `d1` 로그인 카드를 화면 가운데에 놓으려고 감싸는 `<div>`에 `height: 100%; display: grid; place-items: center;`를 주었는데 카드가 화면 위쪽에 붙어 있다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · CSS의 크기 조절](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Sizing) — 고유 크기와 외부에서 정하는 크기
- [MDN · <length>의 뷰포트 단위](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) — svh, lvh, dvh의 차이 (영문)
- [MDN · 논리 속성과 값](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values) — 방향을 따르는 이름의 전체 목록 (영문)

<a id="lesson-css-position-stacking"></a>

### 2. 자리 옮기기와 겹치는 순서

핵심 · 35분 · [본문 원본](../../src/content/modules/css-layout-motion/css-position-stacking.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-position-stacking.ts)

**학습 목표:** position의 다섯 값이 무엇을 기준으로 움직이는지 구분하고, 겹친 요소의 순서를 쌓임 맥락으로 설명한다.

**쓰이는 곳:** 메뉴에 `z-index: 9999`를 주어도 다른 상자에 가려지는 일이 있다. 숫자를 키우는 대신 어느 묶음끼리 비교되는지 찾아야 고칠 수 있다.

**본문 절:** 다섯 가지 position · sticky가 움직이지 않을 때 · 겹치는 순서 · 언제나 맨 위에 와야 할 때

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 딱지와 카드 전체를 덮는 링크 (CSS)
- `ex2` 가려지는 메뉴와 사라지는 머리말 (CSS)

**브라우저 실험 · 부모의 순서와 자식의 순서**

1. 부모의 z-index를 `auto`, 불투명도를 1에 두고 자식의 z-index를 1, 10, 999로 바꾸며 맨 위에 보이는 상자를 기록하십시오. 옆 상자의 순서는 2입니다.
2. 자식을 999로 두고 부모의 z-index를 1로 바꾸십시오. 다음에는 3으로 바꾸십시오.
3. 부모의 z-index를 다시 `auto`로 두고 불투명도만 0.9로 바꾸십시오.

**서술형**

- `d1` 머리말의 펼침 메뉴에 `z-index: 9999`를 주었는데 본문의 카드(`position: relative; z-index: 2`)에 가려진다. 머리말은 `position: sticky; top: 0; z-index: 1`이다. 까닭을 쌓임 맥락으로 설명하고 두 가지 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 포지셔닝](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Positioning) — 다섯 값을 차례로 바꾸어 보는 예제
- [MDN · 쌓임 맥락](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_positioned_layout/Stacking_context) — 맥락을 만드는 조건의 전체 목록
- [MDN · 최상위 층](https://developer.mozilla.org/en-US/docs/Glossary/Top_layer) — 대화 상자와 팝오버가 그려지는 층 (영문)

<a id="lesson-css-flex-patterns"></a>

### 3. Flexbox로 만드는 부품

핵심 · 30분 · [본문 원본](../../src/content/modules/css-layout-motion/css-flex-patterns.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-flex-patterns.ts)

**학습 목표:** 줄바꿈하는 목록, 사진과 글이 나란한 줄, 아래가 맞춰진 카드를 만들고, 내용이 길어질 때 어느 요소가 줄어들지 정한다.

**쓰이는 곳:** 짧은 글로 만들 때는 멀쩡하던 배치가 긴 이름 하나에 무너진다. 어떤 요소가 줄어들고 어떤 요소가 버틸지 정해 두면 어떤 글이 들어와도 모양이 유지된다.

**본문 절:** 넘치면 다음 줄로 넘기기 · 버틸 것과 줄어들 것 정하기 · 아래가 맞춰진 카드 · 보이는 순서와 읽는 순서

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 긴 이름에도 무너지지 않는 댓글 (CSS)
- `ex2` 검색 줄과 아래가 맞춰진 카드 (CSS)

**서술형**

- `d1` `display: flex`인 줄에 40 px 아이콘과 긴 파일 이름이 있다. 이름이 길면 아이콘이 찌그러지고, 이름에 `text-overflow: ellipsis`를 주어도 `…`이 나오지 않는다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 플렉스 항목의 비율 조절하기](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Controlling_flex_item_ratios) — min-content와 줄어드는 계산 (영문)
- [MDN · 플렉스 항목 순서 바꾸기](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Ordering_items) — order와 접근성 (영문)
- [MDN · Flexbox](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Flexbox) — 기본 속성 다시 보기

<a id="lesson-css-grid-areas"></a>

### 4. Grid로 짜는 화면 틀

핵심 · 35분 · [본문 원본](../../src/content/modules/css-layout-motion/css-grid-areas.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-grid-areas.ts)

**학습 목표:** 이름 붙인 자리로 화면의 틀을 만들어 폭에 따라 바꾸고, 열의 수와 칸의 너비를 계산하며, 카드끼리 줄을 맞춘다.

**쓰이는 곳:** 옆 단이 있는 화면을 좁은 화면에서 한 줄로 바꾸는 일은 거의 모든 사이트에 있다. 자리를 그림처럼 적어 두면 HTML을 건드리지 않고 폭마다 틀만 바꿀 수 있다.

**본문 절:** 자리에 이름을 붙이기 · 번호로 자리를 정하기 · 열의 수를 저절로 정하기: `auto-fill`과 `auto-fit` · 카드끼리 줄을 맞추기: subgrid · 채워지는 순서

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 폭에 따라 바뀌는 화면 틀 (CSS)
- `ex2` 줄을 맞춘 상품 목록 (CSS)

**브라우저 실험 · 열의 수와 칸의 너비**

1. 부모 900 px, 최소 200 px, 간격 20 px, 항목 2개에서 `auto-fill`과 `auto-fit`의 칸 너비를 기록하십시오.
2. 부모의 너비를 줄이며 열이 넷에서 셋으로 바뀌는 지점을 찾으십시오. 본문의 식으로 미리 계산하십시오.
3. 부모를 900 px로 되돌리고 항목을 하나씩 늘리십시오. 몇 개부터 두 방법의 결과가 같아지는지 확인하십시오.
4. 부모를 240 px, 최소를 300 px로 바꾸어 무슨 일이 생기는지 보십시오.

**서술형**

- `d1` `grid-template-columns: 200px 1fr`인 화면에서 본문에 긴 코드 한 줄이 들어가자 옆 단은 그대로인데 페이지에 가로 스크롤이 생겼다. 코드에는 `overflow: auto`가 있다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 그리드](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Grids) — 이름 붙인 자리와 번호로 놓기
- [MDN · grid-template-areas](https://developer.mozilla.org/ko/docs/Web/CSS/grid-template-areas) — 직사각형 규칙과 예제
- [MDN · 서브그리드](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid) — 바깥의 행과 열을 물려받기 (영문)

<a id="lesson-css-transitions-animations"></a>

### 5. 전환과 움직임

핵심 · 40분 · [본문 원본](../../src/content/modules/css-layout-motion/css-transitions-animations.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-transitions-animations.ts)

**학습 목표:** 값이 바뀌는 과정을 전환으로 보여 주고, 키프레임으로 되풀이되는 움직임을 만들며, 움직임을 줄이려는 사용자에게 맞춘다.

**쓰이는 곳:** 목록에서 항목이 순식간에 사라지면 무엇이 바뀌었는지 놓치기 쉽다. 짧은 움직임은 바뀐 것과 그 까닭을 이어 준다. 반대로 길거나 큰 움직임은 기다리게 하고 어지럽게 만든다.

**본문 절:** 전환: 두 값 사이를 이어 주기 · 시간 곡선 · transform: 자리를 밀지 않고 옮기기 · 무엇을 움직일까 · 키프레임 애니메이션: 되풀이되거나 저절로 시작하는 움직임 · 움직임을 줄이기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 떠오르는 카드 (CSS)
- `ex2` 불러오는 중 표시와 나타나는 알림 (CSS)

**브라우저 실험 · 시간 곡선에 따른 움직임**

1. 지난 시간을 50%에 두고 다섯 곡선의 움직인 거리를 기록하십시오. 본문의 표와 비교하십시오.
2. `ease-out`과 `ease-in`에서 상자의 간격이 넓은 곳이 어디인지 비교하십시오.
3. `ease`에서 거리의 절반을 움직이는 데 걸리는 시간이 어느 정도인지 찾으십시오.

**서술형**

- `d1` 버튼에 마우스를 올리면 `margin-top`이 0에서 −4px로 바뀌도록 `transition: all 1s`를 적었다. 아래의 글이 함께 움직이고 반응이 느리다. 문제 세 가지를 짚고 고친 CSS를 쓰라.

**참고 자료**

- [MDN · CSS 트랜지션 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_transitions/Using_CSS_transitions) — 속성, 시간, 곡선, 지연
- [MDN · CSS 애니메이션 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_animations/Using_CSS_animations) — 키프레임과 되풀이
- [web.dev · 애니메이션 가이드](https://web.dev/articles/animations-guide) — 배치와 칠을 다시 하지 않는 속성 (영문)

## 보충 레슨

<a id="lesson-css-container-queries"></a>

### 6. 놓인 자리에 맞추는 컨테이너 쿼리

보충 · 30분 · [본문 원본](../../src/content/modules/css-layout-motion/css-container-queries.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-container-queries.ts)

**학습 목표:** 화면이 아니라 놓인 자리의 폭에 따라 부품의 모양을 바꾸고, 미디어 쿼리와 나누어 쓸 곳을 정한다.

**쓰이는 곳:** 같은 상품 카드가 본문에서는 넓게, 옆 단에서는 좁게 놓인다. 화면의 폭은 하나인데 카드의 폭은 둘이라 미디어 쿼리로는 두 모양을 함께 맞출 수 없다.

**본문 절:** 화면의 폭과 놓인 자리의 폭 · 컨테이너는 자기 모양을 바꿀 수 없다 · 이름을 붙여 고르기 · 자리에 비례하는 길이 · 미디어 쿼리와 나누어 쓰기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 두 자리에 놓이는 상품 카드 (CSS)
- `ex2` 칸의 크기에 맞는 통계 상자 (CSS)

**서술형**

- `d1` `.card { container-type: inline-size; } @container (min-width: 300px) { .card { display: flex; } }`를 적었는데 카드가 넓어져도 바뀌지 않는다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · CSS 컨테이너 쿼리](https://developer.mozilla.org/ko/docs/Web/CSS/CSS_containment/Container_queries) — 종류, 이름, 단위
- [web.dev · 컨테이너 쿼리 배우기](https://web.dev/learn/css/container-queries) — 미디어 쿼리와 비교한 설명 (영문)

<a id="lesson-css-debugging"></a>

### 7. CSS가 듣지 않을 때

보충 · 30분 · [본문 원본](../../src/content/modules/css-layout-motion/css-debugging.ts) · [실습 원본](../../src/content/modules/css-layout-motion/labs/css-debugging.ts)

**학습 목표:** CSS가 바라는 대로 되지 않을 때 원인을 네 단계로 좁히고, 조용히 버려진 선언과 가로 넘침을 찾아 고친다.

**쓰이는 곳:** CSS는 틀려도 오류를 내지 않는다. 순서 없이 값을 바꾸다 보면 고친 까닭을 모른 채 다른 곳이 깨진다. 확인하는 순서를 정해 두면 몇 분 안에 원인을 찾는다.

**본문 절:** 원인을 좁히는 네 단계 · 조용히 버려지는 선언 · 맞게 적었지만 듣지 않는 선언 · 가로 넘침을 만드는 요소 찾기 · 하나씩 바꾸고, 조건을 바꿔 본다

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 조용히 버려진 선언 찾기 (CSS)
- `ex2` 가로 스크롤의 원인 없애기 (CSS)

**서술형**

- `d1` `.badge { display: inline; width: 80px color: white; background: crimson; margin-top: 10px; }`에서 듣지 않는 선언을 모두 찾아 까닭을 쓰고 고치라.

**참고 자료**

- [MDN · CSS 디버깅](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Debugging_CSS) — 개발자 도구로 규칙과 값을 확인하는 방법
- [web.dev · CSS 디버깅](https://web.dev/learn/css/debugging) — 원인을 나누는 방법 (영문)

## 백지 복습

1. `width: auto`와 `height: auto`가 각각 무엇으로 정해지는지 적고, `height: 50%`가 듣지 않는 경우를 설명해 보라.
2. `z-index: 999`인 자식이 `z-index: 2`인 다른 상자에 가려지는 예를 그림으로 그리고 까닭을 적어 보라.
3. Flexbox의 자식이 줄어들지 않아 넘칠 때 무엇을 적는지, Grid의 `1fr`에서는 무엇을 적는지 나란히 적어 보라.
4. 폭 860 px, 최소 200 px, 간격 20 px에서 열의 수를 계산하고, 항목이 둘일 때 `auto-fill`과 `auto-fit`의 차이를 적어 보라.
5. `transform`으로 옮길 때와 `margin`으로 옮길 때 이웃한 요소와 브라우저가 하는 일이 어떻게 다른지 적어 보라.

## 과제: 행사 안내 페이지

저장 키 `html-css-event-page` · 자기 점검 · [과제 원본](../../src/content/modules/css-layout-motion/assignment.ts)

이 분야에서 배운 것을 묶어 도서관 행사의 안내 페이지를 만듭니다. HTML 파일 하나와 CSS 파일 셋이 있고, 모두 합친 화면이 바로 아래에 나타납니다. JavaScript는 쓰지 않습니다.

**핵심** 단계 세 개(문서의 뼈대, 색과 글, 화면 틀)를 차례로 완료하면 휴대폰과 컴퓨터에서 모두 쓸 수 있는 페이지가 됩니다. **보충** 단계에서 상태와 움직임을 더하고 설계를 설명합니다.

### 요구사항

- CSS를 모두 지워도 제목, 메뉴, 시간표, 신청 폼의 뜻이 그대로 읽힌다.
- 키보드만으로 메뉴를 오가고, 시간표를 스크롤하고, 신청할 수 있다.
- 모든 글의 대비가 4.5 이상이고, 브라우저의 글자를 두 배로 키워도 옆으로 넘치지 않는다.
- 너비 320px에서는 한 줄로, 900px부터는 두 단으로 보인다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 문서의 뼈대 | 핵심 | 코드 `page-html` |
| 색과 글 | 핵심 | 코드 `theme-css` |
| 화면 틀과 부품 | 핵심 | 코드 `layout-css` |
| 상태와 움직임, 설계 설명 | 보충 | 코드 `states-css`, 답안 `states-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 문서의 뼈대 | 제목, 메뉴, 목록, 표, 폼이 뜻에 맞는 요소로 되어 있고, 이름표와 표의 제목 칸이 바르게 연결되어 있다. |
| 색과 글 | 색을 변수 몇 개로 정해 일관되게 쓰고, 모든 글의 대비가 충분하며, 사용자의 글자 크기를 따른다. |
| 화면 틀과 부품 | 좁은 화면과 넓은 화면의 틀이 모두 자연스럽고, 긴 글과 큰 글자에서도 넘치지 않는다. |
| 상태와 움직임 | 올림, 초점, 오류를 눈으로 구분할 수 있고, 움직임이 짧으며 줄이려는 사용자를 배려한다. |
| 설계 설명 | 대비의 값, 가려지는 까닭, 넘침을 고친 선언, 뜻이 남는 까닭을 자기 코드에 기대어 구체적으로 쓴다. |

### 자동 테스트

- `document`: 구역, 제목, 메뉴
- `document`: 그림과 행사 정보
- `document`: 시간표
- `document`: 신청 폼
- `theme`: 색은 변수로만 정한다
- `theme`: 글과 버튼의 대비
- `theme`: 글의 크기와 줄
- `layout`: 붙어 있는 머리말과 메뉴
- `layout`: 한 줄과 두 단
- `layout`: 따라오는 신청
- `layout`: 좁은 화면과 큰 글자
- `layout`: 행사 정보와 폼의 칸
- `states`: 올림, 초점, 잘못 적은 칸
- `states`: 움직임과 줄이기

### 선택 심화 문제

- `ch1` 기기의 설정과 고른 테마
- `ch2` 한 달 달력
