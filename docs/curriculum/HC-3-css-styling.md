<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-3 CSS로 꾸미기

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/css-styling/index.ts)

읽기 쉬운 색과 글꼴, 배경과 그림자를 지정하고, 마우스나 키보드를 사용할 때 달라지는 모양을 만들며, 나중에 고치기 쉽게 CSS를 정리한다.

## 목표 문제

다음은 온라인 상점의 상품 카드 하나가 지켜야 할 조건이다. 명도 대비는 글자와 배경의 밝기 차이를 나타내는 비율이며, 값이 클수록 글자를 읽기 쉽다.

```text
1. 사진은 가로세로 비율을 유지하면서 4:3 영역을 빈 곳 없이 채운다.
2. 상품 이름이 길면 두 줄까지만 표시한다.
3. 가격은 붉은색이고, 흰 배경과의 명도 대비가 4.5 이상이다.
4. 마우스를 올리면 그림자가 짙어지지만 옆 카드는 움직이지 않는다.
5. 작은 화면에 쓰는 카드는 여백만 절반이고 나머지는 같다.
```

이 모듈을 마치면 조건마다 어떤 CSS 속성과 값을 쓸지 정하고, 그 값을 선택한 이유를 설명할 수 있다.

## 학습 목표

- 글자와 배경의 명도 대비(밝기 차이의 비율)를 계산해 기준에 맞는 색을 선택한다.
- 한글 본문의 줄 높이, 한 줄의 길이, 줄바꿈 규칙을 지정하고, 영역보다 긴 문장은 한 줄이나 두 줄로 줄여 표시한다.
- 마우스·키보드·폼의 상태나 형제 요소 사이의 순서로 요소를 선택해 모양을 바꾼다.
- CSS 변수(이름을 붙여 저장한 값)와 calc(길이를 계산하는 함수)를 사용해, 값 하나만 바꾸어 여백이나 색이 다른 요소를 만든다.

## 완료 점검

브랜드 색 하나를 기준으로 버튼의 다섯 상태(기본, 마우스를 올림, 누름, 키보드 초점, 비활성)의 모양을 만들었다. 상태마다 글자와 배경의 명도 대비가 4.5 이상인지 확인했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [색과 명도 대비](#lesson-css-colors-contrast) | 핵심 | 40분 | — |
| 2 | [글꼴과 읽기 좋은 글](#lesson-css-text-fonts) | 핵심 | 40분 | — |
| 3 | [배경, 모서리, 그림자](#lesson-css-backgrounds-shadows) | 핵심 | 35분 | — |
| 4 | [상태와 순서로 선택하기](#lesson-css-states-pseudo) | 핵심 | 45분 | — |
| 5 | [변수와 계산](#lesson-css-variables-calc) | 핵심 | 40분 | — |
| 6 | [레이어와 중첩으로 정리하기](#lesson-css-layers-nesting) | 보충 | 40분 | — |
| 7 | [폼과 표 꾸미기](#lesson-css-forms-tables) | 보충 | 45분 | — |

## 핵심 레슨

<a id="lesson-css-colors-contrast"></a>

### 1. 색과 명도 대비

핵심 · 40분 · [본문 원본](../../src/content/modules/css-styling/css-colors-contrast.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-colors-contrast.ts)

**학습 목표:** 색을 네 가지 표기법으로 작성하고 두 색을 섞으며, 글자와 배경의 명도 대비(밝기 차이의 비율)를 계산해 읽기 쉬운 색을 선택한다.

**쓰이는 곳:** 흰 배경에 연한 회색으로 쓴 글자는 밝은 곳에서 휴대폰으로 보면 읽기 어렵다. 글자와 배경의 밝기 차이를 수로 계산하면, 눈으로 어림하지 않아도 읽을 수 있는 색인지 확인할 수 있다. 또 버튼에는 평소의 색과 마우스를 올렸을 때의 색처럼 비슷한 색이 여러 개 필요하다. 기준이 되는 색 하나에 다른 색을 섞으면 나머지 색을 만들 수 있다.

**본문 절:** 색을 표기하는 네 가지 방법 · 반투명한 색과 반투명한 요소 · 명도 대비를 계산하기 · 색 하나에서 여러 색 만들기 · 색만으로 뜻을 전달하지 않기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 그림 1

**실습**

- `ex1` 명도만 낮춰 읽기 쉽게 만들기 (CSS)
- `ex2` 브랜드 색 하나로 버튼 세 개와 오버레이 꾸미기 (CSS)

**브라우저 실험 · 글자색의 명도와 대비**

1. 바탕을 흰색, 명도를 50%에 두십시오. 바탕은 글자 뒤의 배경색입니다. 글자색의 계열을 회색, 파랑, 초록, 노랑으로 바꾸며 대비를 기록하십시오.
2. 글자색의 계열을 노랑에 두고 명도를 조금씩 낮추십시오. 본문 글자의 기준인 4.5를 처음 넘는 명도가 몇 %인지 찾으십시오.
3. 바탕을 어두운 남색으로 바꾸십시오. 2번에서 찾은 명도의 노랑과 명도 50%인 노랑의 대비를 비교하십시오.

**서술형**

- `d1` 사진 위에 흰 글자를 놓으려고, 글자를 담은 요소에 `background: black; opacity: 0.6;`을 지정해 사진이 비쳐 보이게 했다. 그런데 배경뿐 아니라 글자도 흐려졌다. 이유와 고친 CSS를 쓰고, 고친 요소가 흰 배경 위에 있으면 어떤 색으로 보이는지 계산하라.

**참고 자료**

- [MDN · CSS 색상 값](https://developer.mozilla.org/ko/docs/Web/CSS/color_value) — 색을 표기하는 모든 형식
- [MDN · color-mix()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix) — 섞는 비율을 정하는 규칙(영문)
- [WCAG 2.2 · Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — 대비의 기준값과 계산 방법(영문)

<a id="lesson-css-text-fonts"></a>

### 2. 글꼴과 읽기 좋은 글

핵심 · 40분 · [본문 원본](../../src/content/modules/css-styling/css-text-fonts.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-text-fonts.ts)

**학습 목표:** 글꼴 목록과 줄 높이, 한 줄의 길이, 줄바꿈 규칙을 지정해 한글 본문을 읽기 쉽게 만들고, 넘치는 문장을 한 줄이나 두 줄로 줄여 표시한다.

**쓰이는 곳:** 웹 페이지의 내용은 대부분 텍스트다. 한 줄이 너무 길거나 위아래의 줄이 너무 가까우면 다음 줄의 시작을 찾기 어려워 읽는 속도가 떨어진다. 따로 지정하지 않으면 한글 단어의 중간에서 줄이 바뀌기도 한다. 상품 이름처럼 길이가 제각각인 문장은 화면의 배치를 어긋나게 한다. 이 문제들은 CSS 선언 몇 개로 해결할 수 있다.

**본문 절:** 글꼴은 후보를 나열해 지정한다 · 글꼴 파일을 내려받게 하기 · 줄 높이는 단위 없이 지정한다 · 한 줄의 길이 · 한글의 줄바꿈 · 넘치는 문장 줄이기 · 숫자의 자리 맞추기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 기사 본문을 읽기 쉽게 만들기 (CSS)
- `ex2` 상품 카드의 긴 문장 줄이기 (CSS)

**서술형**

- `d1` `body { font-size: 16px; line-height: 160%; }`를 지정한 페이지에서 글자 크기가 28 px인 제목이 두 줄이 되자 윗줄과 아랫줄이 겹쳤다. 제목의 줄 높이를 계산해 겹치는 이유를 설명하고 CSS를 고쳐라.

**참고 자료**

- [MDN · font-family](https://developer.mozilla.org/ko/docs/Web/CSS/font-family) — 글꼴 목록과 총칭 글꼴
- [MDN · word-break](https://developer.mozilla.org/ko/docs/Web/CSS/word-break) — 한글과 영어의 줄바꿈 비교
- [MDN · line-height](https://developer.mozilla.org/ko/docs/Web/CSS/line-height) — 단위 없는 값을 권장하는 이유

<a id="lesson-css-backgrounds-shadows"></a>

### 3. 배경, 모서리, 그림자

핵심 · 35분 · [본문 원본](../../src/content/modules/css-styling/css-backgrounds-shadows.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-backgrounds-shadows.ts)

**학습 목표:** 배경색과 배경 이미지를 겹쳐 지정하고, 이미지를 요소에 맞출 때 그려지는 크기를 계산한다. 요소의 크기를 바꾸지 않는 선과 그림자로 선택한 항목을 표시한다.

**쓰이는 곳:** 사진 위에 표시한 제목, 원 모양의 프로필 사진, 선택한 카드를 둘러싼 파란 선은 웹 페이지에서 자주 쓰는 모양이다. 모두 CSS 속성 몇 개로 만들 수 있다. 다만 속성을 잘못 선택하면 카드를 선택하는 순간 카드가 커져 옆에 있는 카드의 위치까지 바뀐다.

**본문 절:** 배경색과 배경 이미지 · 그러데이션 · 배경 여러 개를 겹치기 · 이미지를 요소의 크기에 맞추기 · 둥근 모서리와 그림자 · 요소의 크기를 바꾸지 않고 표시하기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 사진 위에 제목 표시하기 (CSS)
- `ex2` 선택해도 크기가 바뀌지 않는 카드 (CSS)

**서술형**

- `d1` 가로 800 px, 세로 600 px인 사진을 너비와 높이가 모두 200 px인 요소에 `cover`로 맞춘다. 너비와 높이에 맞추는 배율, 사진이 그려지는 크기, 잘리는 길이를 차례로 계산하라. 이어서 `contain`이면 결과가 어떻게 달라지는지 쓰라.

**참고 자료**

- [MDN · background](https://developer.mozilla.org/ko/docs/Web/CSS/background) — 배경 여러 개를 겹치는 방법과 단축 속성에 값을 쓰는 순서
- [MDN · object-fit](https://developer.mozilla.org/ko/docs/Web/CSS/object-fit) — 값마다 이미지가 그려지는 모습 비교
- [MDN · box-shadow](https://developer.mozilla.org/ko/docs/Web/CSS/box-shadow) — 그림자의 이동, 흐림, 퍼짐, 색을 지정하는 방법

<a id="lesson-css-states-pseudo"></a>

### 4. 상태와 순서로 선택하기

핵심 · 45분 · [본문 원본](../../src/content/modules/css-styling/css-states-pseudo.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-states-pseudo.ts)

**학습 목표:** 마우스, 키보드, 폼의 상태에 따라 요소의 모양을 바꾸고, 순서나 안쪽 요소의 상태로 요소를 선택하며, HTML을 바꾸지 않고 CSS로 장식을 추가한다.

**쓰이는 곳:** 버튼을 눌러도 모양이 그대로이면 사용자는 눌렸는지 알 수 없어 같은 버튼을 여러 번 누른다. 마우스 없이 키보드로 이동하는 사용자는 지금 어느 버튼에 있는지 보여야 다음 동작을 할 수 있다. 이런 표시는 JavaScript 없이 CSS만으로 만들 수 있으므로 작성하고 관리할 코드가 줄어든다.

**본문 절:** 요소의 상태로 선택하기 · 형제 요소의 순서로 선택하기 · 괄호 안에 선택자를 쓰는 의사 클래스 · CSS로 내용을 추가하는 의사 요소

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 버튼의 네 가지 상태 (CSS)
- `ex2` 선택한 배송 방법과 주문 목록 꾸미기 (CSS)

**서술형**

- `d1` 상품 목록을 담은 `<section>`의 첫 번째 자식은 `<h2>`이고, 그 뒤에 클래스가 `item`인 상품이 네 개 있다. 첫 번째 상품의 배경색을 바꾸려고 `.item:nth-child(1)`을 선택자로 썼지만 어느 요소에도 적용되지 않았다. 적용되지 않은 이유를 설명하고, 첫 번째 상품을 선택하는 선택자를 작성하라.

**참고 자료**

- [MDN · 의사 클래스와 의사 요소](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Pseudo_classes_and_elements) — 의사 클래스와 의사 요소의 종류와 사용 예
- [MDN · :has()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has) — 안쪽 요소나 다음 형제 요소를 조건으로 선택하는 방법 (영문)
- [MDN · :nth-child()](https://developer.mozilla.org/ko/docs/Web/CSS/:nth-child) — n이 들어간 식을 읽는 방법

<a id="lesson-css-variables-calc"></a>

### 5. 변수와 계산

핵심 · 40분 · [본문 원본](../../src/content/modules/css-styling/css-variables-calc.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-variables-calc.ts)

**학습 목표:** CSS 변수의 값이 어느 요소에서 정해지는지 판정하고, calc·min·max로 단위가 다른 길이를 계산한다. 변수의 값만 바꾸어 여백이나 색이 다른 카드와 배지를 만든다.

**쓰이는 곳:** 간격과 색을 여러 규칙에 직접 입력하면 하나를 바꿀 때 수십 곳을 찾아 고쳐야 한다. 값에 이름을 붙여 한 곳에 저장하면 그 한 줄만 고치면 된다. 여백이 좁은 카드나 색이 다른 안내 표시도 저장한 값만 다르게 정해 만들 수 있다.

**본문 절:** CSS 변수는 자식 요소에 상속된다 · 변수가 없거나 값이 맞지 않을 때 · calc: 단위가 다른 길이를 계산한다 · min·max·clamp: 상한과 하한을 정한다 · 변수의 값만 바꾸어 종류를 구분한다 · 요소마다 다른 수를 전달한다 · 다른 변수로 계산한 변수는 다시 계산되지 않는다

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 변수 하나로 여백을 바꾸는 카드 (CSS)
- `ex2` 변수로 계산하는 진행 막대와 배지 (CSS)

**서술형**

- `d1` `:root`에 `--base: 8px;`과 `--wide: calc(var(--base) * 3);`을 작성했다. `.big`에는 `--base: 20px;`과 `padding: var(--wide);`를 작성했다. `.big`의 안쪽 여백은 몇 px인가? 그 이유와, 안쪽 여백이 60 px이 되게 고치는 방법을 쓰라.

**참고 자료**

- [MDN · CSS 사용자 지정 속성 사용하기](https://developer.mozilla.org/ko/docs/Web/CSS/Using_CSS_custom_properties) — 변수의 상속과 예비 값, 맞지 않는 값의 처리
- [MDN · calc()](https://developer.mozilla.org/ko/docs/Web/CSS/calc) — 연산 기호 양옆의 공백과 단위의 규칙
- [MDN · min()](https://developer.mozilla.org/ko/docs/Web/CSS/min) — 상한을 정하는 예

## 보충 레슨

<a id="lesson-css-layers-nesting"></a>

### 6. 레이어와 중첩으로 정리하기

보충 · 40분 · [본문 원본](../../src/content/modules/css-styling/css-layers-nesting.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-layers-nesting.ts)

**학습 목표:** 한 요소에 여러 선언이 적용될 때 어느 선언이 우선 적용되는지 다섯 단계로 판정하고, 레이어와 중첩으로 규칙을 묶어 !important 없이 관리한다.

**쓰이는 곳:** 다른 사람이 만든 CSS를 가져와 사용하면 버튼의 색 하나를 바꾸려 해도 가져온 규칙이 계속 적용되는 일이 많다. 그때마다 조건이 더 자세한 규칙을 추가하면 어느 규칙이 적용되는지 알기 어려워진다. 규칙을 묶음으로 나누고 묶음의 순서를 정하면 짧은 규칙으로도 원하는 모양을 적용할 수 있다.

**본문 절:** 우선 적용되는 선언을 정하는 순서 · 레이어: 묶음의 순서를 먼저 정한다 · 중첩: 한 컴포넌트의 규칙을 모아 작성한다 · 클래스 이름과 레이어를 나누는 기준

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` !important 없이 라이브러리의 모양 바꾸기 (CSS)
- `ex2` 카드의 규칙을 중첩으로 모으기 (CSS)

**브라우저 실험 · 두 선언 가운데 우선 적용되는 선언**

1. 두 선언을 모두 레이어 밖에 두고 A의 선택자를 `#main .title`, B의 선택자를 `.title`로 정하십시오. 몇 번째 비교에서 적용할 선언이 정해지는지 기록하십시오.
2. A만 `lib` 레이어로 옮기고 결과를 확인하십시오. 다음에는 A를 `lib`, B를 `app` 레이어에 두고 다시 확인하십시오.
3. 2번의 마지막 상태에서 두 선언에 모두 `!important`를 붙이십시오. 우선 적용되는 선언이 어떻게 바뀌는지 확인하십시오.
4. 레이어와 `!important`를 처음 상태로 되돌린 뒤 A의 선택자를 `:where(#main) .title`로 바꾸십시오. `:where()`는 괄호 안의 선택자에 맞는 요소를 선택하는 문법이므로, 이 선택자도 `#main .title`과 같은 요소를 선택합니다. 몇 번째 비교에서 정해지는지 확인하십시오.

**서술형**

- `d1` 사이트의 기존 CSS는 모두 레이어 밖에 있다. 링크로 만든 버튼에 사용할 새 규칙 `.btn { color: white; }`만 `@layer components`에 넣었다. 그런데 기존 규칙 `a { color: gray; }`가 적용되어 버튼의 글자가 회색으로 표시된다. 그 이유와 고치는 순서를 쓰라.

**참고 자료**

- [MDN · 캐스케이드 레이어](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Cascade_layers) — 레이어의 순서와 !important의 관계 (영문)
- [MDN · CSS nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Nesting/Using) — &의 뜻과 명시도 (영문)
- [CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/) — 적용할 선언을 정하는 전체 순서 (영문)

<a id="lesson-css-forms-tables"></a>

### 7. 폼과 표 꾸미기

보충 · 45분 · [본문 원본](../../src/content/modules/css-styling/css-forms-tables.ts) · [실습 원본](../../src/content/modules/css-styling/labs/css-forms-tables.ts)

**학습 목표:** 입력 칸과 버튼에 본문의 글꼴을 적용하고, 누르기 쉬운 크기와 간격을 지정한다. 초점과 입력 오류를 분명하게 표시하고, 스크롤해도 머리 행이 계속 보이는 표를 만든다.

**쓰이는 곳:** 회원 가입 화면의 입력 칸과 버튼, 수를 정리한 표에는 브라우저가 미리 정해 둔 모양이 있다. 그대로 두면 입력 칸의 글자 크기가 본문보다 작고, 스마트폰에서는 입력 칸을 누를 때 화면이 저절로 확대되기도 한다. 행이 많은 표를 아래로 스크롤하면 열의 이름이 있는 맨 위의 머리 행이 사라져, 각 수가 무엇을 나타내는지 알 수 없다. 이 레슨에서는 이런 문제를 CSS로 해결한다.

**본문 절:** 폼 요소는 글꼴을 상속받지 않는다 · 누르는 영역의 크기와 간격 · accent-color로 체크박스의 색 바꾸기 · 입력 오류 표시하기 · 스크롤해도 머리 행이 보이는 표 · position: sticky로 고정하기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 손가락으로 누르기 쉬운 가입 폼 (CSS)
- `ex2` 머리 행이 고정되는 긴 표 (CSS)

**서술형**

- `d1` 높이를 제한한 스크롤 영역에 긴 표를 넣었다. 표에는 `border-collapse: collapse`를 지정했다. 머리 셀에는 `position: sticky; top: 0; border-bottom: 2px solid gray;`를 지정했다. 아래로 스크롤하자 머리 행은 고정되었지만 두 가지 문제가 생겼다. 첫째, 머리 행의 텍스트가 스크롤해서 올라온 행의 텍스트와 겹쳐 읽을 수 없다. 둘째, 머리 아래의 선이 사라졌다. 두 문제의 이유와 고치는 방법을 각각 설명하라.

**참고 자료**

- [MDN · 웹 폼 스타일링](https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Styling_web_forms) — 폼 요소의 글꼴과 크기를 맞추는 방법
- [MDN · accent-color](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/accent-color) — 색을 바꿀 수 있는 폼 요소의 종류 (영문)
- [WCAG 2.2 · Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) — 누르는 영역의 최소 크기 (영문)

## 백지 복습

1. 흰 배경 위에 불투명도가 40%인 검은색 `rgb(0 0 0 / 40%)`를 칠하면 어떤 색으로 보이는지 계산하라. 요소에 `opacity: 40%`를 지정할 때와 무엇이 다른지도 쓰라.
2. 부모 요소에 `line-height: 1.5`를 지정할 때와 `line-height: 150%`를 지정할 때, 글자 크기가 다른 자식 요소가 상속받는 값을 비교하라.
3. 이미지를 요소에 맞추는 값 `contain`과 `cover`가 배율을 정하는 규칙을 각각 쓰라. $600 \times 300$ 크기의 이미지를 $200 \times 200$ 크기의 요소에 맞출 때 그려지는 크기도 각각 계산하라.
4. `border`, `outline`, `box-shadow` 가운데 배치할 때 공간을 차지하는 것은 무엇인지 쓰라. 선택한 카드를 표시할 때 어느 것을 써야 하는지도 이유와 함께 쓰라.
5. 같은 이름의 CSS 변수를 `:root`와 `.compact`에 각각 지정했을 때 `.compact` 안의 요소에는 어느 값이 적용되는지 쓰라. 변수의 값이 그 속성에 쓸 수 없는 값이면 무엇이 적용되는지도 쓰라.
