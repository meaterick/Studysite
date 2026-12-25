<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-3 CSS로 꾸미기

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/css-styling/index.ts)

읽기 쉬운 색과 글꼴을 고르고, 배경과 그림자, 상태에 따른 모양을 만든다. 값을 변수로 모으고 레이어로 묶어 나중에 고치기 쉬운 CSS를 쓴다.

## 목표 문제

다음은 상품 카드 하나에 필요한 모양이다. 이 모듈을 마치면 줄마다 어떤 속성을 쓸지, 왜 그 값을 골랐는지 말할 수 있다.

```text
사진은 원래 비율을 지키며 4:3 상자를 꽉 채운다.
이름이 길면 두 줄까지만 보인다.
가격은 흰 바탕에서 대비 4.5 이상인 붉은색이다.
마우스를 올리면 그림자가 짙어지지만 옆 카드는 움직이지 않는다.
작은 화면용 카드는 간격만 절반이다.
```

## 학습 목표

- 글자와 바탕의 명도 대비를 계산해 기준에 맞는 색을 고른다.
- 한글 본문의 줄 높이, 줄 길이, 줄바꿈을 정하고 넘치는 글을 줄인다.
- 마우스, 키보드, 폼의 상태와 형제의 순서로 요소를 골라 모양을 바꾼다.
- CSS 변수와 calc로 값 하나만 바꾸면 되는 변형을 만든다.

## 완료 점검

브랜드 색 하나에서 버튼의 평소, 올림, 누름, 초점, 비활성 모양을 만들고, 각 상태의 글자와 바탕이 대비 4.5를 넘는지 확인할 수 있으면 통과다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [색과 명도 대비](#lesson-css-colors-contrast) | 핵심 | 35분 | — |
| 2 | [글꼴과 읽기 좋은 글](#lesson-css-text-fonts) | 핵심 | 35분 | — |
| 3 | [배경, 모서리, 그림자](#lesson-css-backgrounds-shadows) | 핵심 | 30분 | — |
| 4 | [상태와 순서로 고르기](#lesson-css-states-pseudo) | 핵심 | 35분 | — |
| 5 | [변수와 계산](#lesson-css-variables-calc) | 핵심 | 35분 | — |
| 6 | [레이어와 중첩으로 정리하기](#lesson-css-layers-nesting) | 보충 | 35분 | — |
| 7 | [폼과 표 꾸미기](#lesson-css-forms-tables) | 보충 | 30분 | — |

## 핵심 레슨

<a id="lesson-css-colors-contrast"></a>

### 1. 색과 명도 대비

핵심 · 35분 · [본문 원본](../../src/content/modules/css-styling/css-colors-contrast.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-colors-contrast.ts)

**학습 목표:** 색을 네 가지 방법으로 적고 섞으며, 글자와 바탕의 명도 대비를 계산해 읽기 쉬운 색을 고른다.

**쓰이는 곳:** 연한 회색 글자는 밝은 곳에서 휴대폰으로 보면 읽히지 않는다. 대비를 수로 확인하면 눈대중으로 고르지 않아도 되고, 색 하나에서 버튼의 여러 상태를 만들어 낼 수 있다.

**본문 절:** 색을 적는 네 가지 방법 · 반투명한 색과 반투명한 요소 · 명도 대비를 계산하기 · 색 하나에서 여러 색 만들기 · 색만으로 뜻을 전하지 않기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 그림 1

**실습**

- `ex1` 명도만 낮춰 읽기 쉽게 만들기 (CSS)
- `ex2` 브랜드 색 하나로 버튼 네 개 만들기 (CSS)

**브라우저 실험 · 글자색의 명도와 대비**

1. 바탕을 흰색, 명도를 50%에 두고 글자색의 계열을 회색, 파랑, 초록, 노랑으로 바꾸며 대비를 기록하십시오.
2. 노랑에서 본문 기준인 4.5를 넘기려면 명도를 몇 %까지 낮춰야 하는지 찾으십시오.
3. 바탕을 어두운 남색으로 바꾸고, 2번에서 찾은 노랑과 명도 50%인 노랑의 대비를 비교하십시오.

**서술형**

- `d1` 사진 위에 어두운 막을 깔고 흰 글자를 얹으려고 막에 `background: black; opacity: 0.6;`을 주었더니 글자도 흐려졌다. 까닭과 고친 CSS를 쓰고, 흰 바탕 위에서 막이 어떤 색으로 보이는지 계산하라.

**참고 자료**

- [MDN · CSS 색상 값](https://developer.mozilla.org/ko/docs/Web/CSS/color_value) — 색을 적는 모든 형식
- [MDN · color-mix()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix) — 섞는 비율을 정하는 규칙 (영문)
- [WCAG 2.2 · Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — 기준값과 계산 방법 (영문)

<a id="lesson-css-text-fonts"></a>

### 2. 글꼴과 읽기 좋은 글

핵심 · 35분 · [본문 원본](../../src/content/modules/css-styling/css-text-fonts.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-text-fonts.ts)

**학습 목표:** 글꼴 목록과 줄 높이, 줄 길이, 줄바꿈 규칙을 정해 한글 본문을 읽기 좋게 만들고, 넘치는 글을 한 줄이나 두 줄로 줄인다.

**쓰이는 곳:** 페이지의 대부분은 글이다. 줄 높이와 줄 길이가 맞지 않으면 다음 줄을 찾느라 읽는 속도가 떨어지고, 한글은 낱말 가운데에서 줄이 끊기기 쉽다.

**본문 절:** 글꼴은 후보의 목록이다 · 줄 높이는 단위 없이 적는다 · 한 줄의 길이 · 한글의 줄바꿈 · 넘치는 글 줄이기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 기사 본문을 읽기 좋게 (CSS)
- `ex2` 상품 목록의 긴 글 줄이기 (CSS)

**서술형**

- `d1` `body { font-size: 16px; line-height: 160%; }`인 페이지에서 28 px 제목이 두 줄이 되자 윗줄과 아랫줄이 겹쳤다. 제목의 줄 높이를 계산해 까닭을 밝히고 고치라.

**참고 자료**

- [MDN · font-family](https://developer.mozilla.org/ko/docs/Web/CSS/font-family) — 글꼴 목록과 총칭 글꼴
- [MDN · word-break](https://developer.mozilla.org/ko/docs/Web/CSS/word-break) — 한글과 영어의 줄바꿈 비교
- [MDN · line-height](https://developer.mozilla.org/ko/docs/Web/CSS/line-height) — 단위 없는 값을 권하는 까닭

<a id="lesson-css-backgrounds-shadows"></a>

### 3. 배경, 모서리, 그림자

핵심 · 30분 · [본문 원본](../../src/content/modules/css-styling/css-backgrounds-shadows.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-backgrounds-shadows.ts)

**학습 목표:** 배경을 여러 겹으로 쌓고 그림이 상자를 채우는 방식을 계산하며, 자리를 차지하지 않는 테두리와 그림자로 상태를 표시한다.

**쓰이는 곳:** 사진 위의 글, 둥근 프로필 사진, 고른 카드의 표시처럼 자주 만드는 모양은 속성 몇 개로 끝난다. 어느 속성이 자리를 차지하는지 모르면 고르는 순간 옆의 카드가 밀린다.

**본문 절:** 배경은 여러 겹을 쌓는다 · 그러데이션도 그림이다 · 그림이 상자를 채우는 방식 · 둥근 모서리와 그림자

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 사진 위의 글 (CSS)
- `ex2` 고를 때 밀리지 않는 카드 (CSS)

**서술형**

- `d1` 가로 800, 세로 600인 사진을 가로 200 px, 세로 200 px 상자에 `cover`로 넣는다. 배율과 그려지는 크기, 잘리는 양을 계산하고, `contain`이면 어떻게 달라지는지 쓰라.

**참고 자료**

- [MDN · background](https://developer.mozilla.org/ko/docs/Web/CSS/background) — 여러 겹과 줄임 표현의 순서
- [MDN · object-fit](https://developer.mozilla.org/ko/docs/Web/CSS/object-fit) — 값마다 달라지는 모습
- [MDN · box-shadow](https://developer.mozilla.org/ko/docs/Web/CSS/box-shadow) — 그림자의 값 네 개

<a id="lesson-css-states-pseudo"></a>

### 4. 상태와 순서로 고르기

핵심 · 35분 · [본문 원본](../../src/content/modules/css-styling/css-states-pseudo.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-states-pseudo.ts)

**학습 목표:** 마우스와 키보드, 폼의 상태에 따라 모양을 바꾸고, 순서나 자식의 상태로 요소를 고르며, HTML을 늘리지 않고 장식을 더한다.

**쓰이는 곳:** 버튼을 눌렀는지, 지금 어디에 초점이 있는지 보이지 않으면 사용자는 같은 버튼을 여러 번 누른다. 상태를 CSS로 표시하면 스크립트로 클래스를 붙였다 떼는 코드가 줄어든다.

**본문 절:** 상태를 고르는 선택자 · 순서로 고르기 · 묶고, 빼고, 자식을 보고 고르기 · HTML에 없는 상자: `::before`와 `::after`

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 버튼의 네 가지 상태 (CSS)
- `ex2` 고른 항목과 줄무늬 목록 (CSS)

**서술형**

- `d1` 상품 목록의 첫 자식은 `<h2>`이고 그 뒤에 `.item`이 네 개 있다. `.item:nth-child(1)`에 준 모양이 아무 데도 나오지 않는다. 까닭을 쓰고, 첫 번째 상품을 고르는 선택자를 쓰라.

**참고 자료**

- [MDN · 의사 클래스와 의사 요소](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Pseudo_classes_and_elements) — 상태와 가상 요소의 목록
- [MDN · :has()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has) — 자식과 형제의 상태로 고르기 (영문)
- [MDN · :nth-child()](https://developer.mozilla.org/ko/docs/Web/CSS/:nth-child) — 식을 읽는 방법

<a id="lesson-css-variables-calc"></a>

### 5. 변수와 계산

핵심 · 35분 · [본문 원본](../../src/content/modules/css-styling/css-variables-calc.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-variables-calc.ts)

**학습 목표:** CSS 변수의 값이 어느 요소에서 정해지는지 판정하고, calc·min·max로 단위가 다른 길이를 계산해 변형이 쉬운 부품을 만든다.

**쓰이는 곳:** 간격과 색을 파일 곳곳에 직접 적으면 하나를 바꿀 때 수십 곳을 찾아야 한다. 변수로 모아 두면 한 줄만 바꾸고, 작은 카드나 어두운 구역 같은 변형도 값만 바꾸어 만든다.

**본문 절:** 변수는 물려받는 속성이다 · 값이 없거나 맞지 않을 때 · calc: 단위가 다른 길이를 계산한다 · min과 max는 이름과 반대로 느껴진다 · 변형은 변수만 바꾼다 · 값으로 그리는 화면

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 값 하나로 좁아지는 카드 (CSS)
- `ex2` 값으로 그리는 진행 막대와 딱지 (CSS)

**서술형**

- `d1` `:root { --base: 8px; --wide: calc(var(--base) * 3); }`, `.big { --base: 20px; padding: var(--wide); }`일 때 `.big`의 안쪽 여백은 몇 px인가? 까닭과 60 px이 되게 고치는 방법을 쓰라.

**참고 자료**

- [MDN · CSS 사용자 지정 속성 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/Using_CSS_custom_properties) — 상속과 예비 값, 맞지 않는 값
- [MDN · calc()](https://developer.mozilla.org/ko/docs/Web/CSS/calc) — 연산자의 빈칸과 단위
- [MDN · min()](https://developer.mozilla.org/ko/docs/Web/CSS/min) — 상한을 정하는 예

## 보충 레슨

<a id="lesson-css-layers-nesting"></a>

### 6. 레이어와 중첩으로 정리하기

보충 · 35분 · [본문 원본](../../src/content/modules/css-styling/css-layers-nesting.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-layers-nesting.ts)

**학습 목표:** 겹친 선언이 이기는 순서를 끝까지 판정하고, 레이어와 중첩으로 규칙을 묶어 !important 없이 관리한다.

**쓰이는 곳:** 외부 라이브러리의 규칙을 덮어쓰려고 선택자를 늘리고 !important를 붙이다 보면 어느 규칙이 쓰이는지 아무도 알 수 없게 된다. 레이어는 우선순위를 다투기 전에 묶음의 순서로 승부를 정한다.

**본문 절:** 이기는 선언을 정하는 순서 · 레이어: 묶음의 순서를 먼저 정한다 · 중첩: 한 부품의 규칙을 모아 적는다 · 이름과 파일을 나누는 방법

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` !important 없이 라이브러리 이기기 (CSS)
- `ex2` 카드의 규칙을 한곳에 모으기 (CSS)

**브라우저 실험 · 두 선언 가운데 이기는 쪽**

1. 두 선언을 모두 레이어 밖에 두고 A의 선택자를 `#main .title`, B의 선택자를 `.title`로 정하십시오. 몇 번째 비교에서 갈리는지 기록하십시오.
2. A만 `lib` 레이어로 옮기십시오. 다음에는 A를 `lib`, B를 `app` 레이어에 두십시오.
3. 2번의 상태에서 두 선언에 모두 `!important`를 붙이십시오. 이기는 쪽이 어떻게 바뀌는지 확인하십시오.
4. 레이어와 `!important`를 되돌린 뒤 A의 선택자를 `:where(#main) .title`로 바꾸십시오.

**서술형**

- `d1` 사이트의 모든 CSS는 레이어 밖에 있다. 새로 만든 버튼 규칙만 `@layer components`에 넣었더니 옛 규칙 `a { color: gray; }`에게 졌다. 까닭과 고치는 순서를 쓰라.

**참고 자료**

- [MDN · 캐스케이드 레이어](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Cascade_layers) — 순서와 !important의 관계 (영문)
- [MDN · CSS nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Nesting/Using) — &의 뜻과 우선순위 (영문)
- [CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/) — 선언을 비교하는 전체 순서 (영문)

<a id="lesson-css-forms-tables"></a>

### 7. 폼과 표 꾸미기

보충 · 30분 · [본문 원본](../../src/content/modules/css-styling/css-forms-tables.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-forms-tables.ts)

**학습 목표:** 입력 칸을 본문의 글꼴에 맞추고 초점과 오류를 드러내며, 스크롤해도 머리가 남는 표를 만든다.

**쓰이는 곳:** 폼과 표는 브라우저가 정한 모양이 남아 있어 손대지 않으면 다른 부분과 어울리지 않는다. 글자가 작으면 휴대폰이 화면을 멋대로 확대하고, 머리가 사라진 긴 표는 무엇을 나타내는 수인지 알 수 없다.

**본문 절:** 입력 칸은 글꼴을 물려받지 않는다 · 누르기 쉬운 크기와 간격 · 체크박스의 색은 한 줄로 · 오류를 드러내기 · 표: 선과 줄무늬, 남는 머리

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 손가락으로 쓰기 좋은 폼 (CSS)
- `ex2` 머리가 남는 긴 표 (CSS)

**서술형**

- `d1` 긴 표의 머리에 `position: sticky; top: 0;`을 주었다. 스크롤하자 머리는 남았지만 아래 행의 글과 겹쳐 읽을 수 없고, 머리 아래의 선이 사라졌다. 두 문제의 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 웹 폼 스타일링](https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Styling_web_forms) — 글꼴과 크기를 맞추는 방법
- [MDN · accent-color](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/accent-color) — 바꿀 수 있는 입력 칸의 종류 (영문)
- [WCAG 2.2 · Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) — 누르는 칸의 최소 크기 (영문)

## 백지 복습

1. 흰 바탕에 `rgb(0 0 0 / 40%)`를 칠하면 어떤 색으로 보이는지 계산하고, `opacity: 40%`와 무엇이 다른지 적어 보라.
2. `line-height: 1.5`와 `line-height: 150%`가 자식에게 물려주는 값을 비교해 보라.
3. `contain`과 `cover`가 배율을 고르는 규칙을 적고, $600 \times 300$ 그림을 $200 \times 200$ 상자에 넣어 계산해 보라.
4. `border`, `outline`, `box-shadow` 가운데 자리를 차지하는 것은 무엇이며, 고른 카드의 표시에는 무엇을 써야 하는지 적어 보라.
5. `:root`와 `.compact`에서 같은 변수를 정했을 때 어느 값이 쓰이는지, 값이 맞지 않으면 무엇이 쓰이는지 적어 보라.
