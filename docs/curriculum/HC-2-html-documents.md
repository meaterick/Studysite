<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-2 HTML로 문서 만들기

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/html-documents/index.ts)

글의 뜻에 맞는 태그를 고르고 링크, 이미지, 표, 폼을 바르게 적는다. 화면이 넓든 좁든, 마우스를 쓰든 낭독기로 듣든 같은 내용이 전해지는 문서를 만든다.

## 목표 문제

다음 안내문을 어떤 HTML로 적을까? 이 모듈을 마치면 줄마다 알맞은 요소를 고르고 까닭을 말할 수 있다.

```text
한강 달리기 대회 안내
신청: 3월 2일까지  ·  문의: 02-345-6789
준비물 — 운동화, 물, 번호표
코스별 출발 시각 — 5 km 9시 / 10 km 8시 30분 / 하프 8시
신청서 — 이름, 생일, 코스, 비상 연락처
```

## 학습 목표

- 내용의 뜻에 맞는 글·목록·인용·코드 요소를 고른다.
- 상대 경로가 가리키는 주소를 계산하고 목적지를 말하는 링크를 만든다.
- 화면의 폭과 배율에 맞는 이미지를 내놓고 대체 글을 붙인다.
- 합친 칸이 있는 표와 이름표가 이어진 폼을 만들고, 폼이 보내는 값을 판정한다.

## 완료 점검

이름, 전화번호, 코스를 받는 신청 폼에서 이름표가 이어지고, 필수 항목이 비면 제출되지 않으며, 서버로 어떤 이름과 값이 가는지 말할 수 있으면 통과다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [글과 목록, 특수 문자 적기](#lesson-html-text-content) | 핵심 | 35분 | — |
| 2 | [링크와 파일의 경로](#lesson-html-links-paths) | 핵심 | 35분 | — |
| 3 | [이미지와 영상 넣기](#lesson-html-images-media) | 핵심 | 35분 | — |
| 4 | [표로 자료 정리하기](#lesson-html-tables) | 핵심 | 35분 | — |
| 5 | [폼과 입력 칸](#lesson-html-form-inputs) | 핵심 | 40분 | — |
| 6 | [브라우저가 해 주는 입력 검사](#lesson-html-form-validation) | 핵심 | 30분 | — |
| 7 | [head에 적는 문서의 정보](#lesson-html-head-metadata) | 보충 | 30분 | — |
| 8 | [접는 글, 대화 상자, 버튼의 이름](#lesson-html-disclosure-dialog) | 보충 | 35분 | — |

## 핵심 레슨

<a id="lesson-html-text-content"></a>

### 1. 글과 목록, 특수 문자 적기

핵심 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-text-content.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-text-content.ts)

**학습 목표:** 문단과 목록, 인용, 코드를 뜻에 맞는 태그로 적고, 합쳐지는 빈칸과 태그로 읽히는 글자를 의도한 대로 화면에 보이게 쓴다.

**쓰이는 곳:** 도움말, 뉴스, 요리법처럼 글이 대부분인 화면은 이 태그들만으로 완성된다. 빈칸과 `<`를 읽는 규칙을 모르면 글이 띄어지거나 통째로 사라지는데, 브라우저는 오류를 알려 주지 않는다.

**본문 절:** 빈칸과 줄바꿈은 하나로 합쳐진다 · 태그로 읽히는 글자 적기 · 목록 세 가지 · 인용과 글 속의 표시

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 요리법을 목록으로 정리하기 (HTML)
- `ex2` 코드가 들어 있는 도움말 (HTML)

**서술형**

- `d1` 게시판에 `<p>할인율은 a<b일 때만 적용</p>`라고 올렸더니 "할인율은 a"까지만 보였다. 까닭을 설명하고 고친 HTML을 쓰라.

**참고 자료**

- [MDN · HTML 텍스트 기초](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Headings_and_paragraphs) — 제목과 문단의 역할
- [MDN · 문자 참조](https://developer.mozilla.org/en-US/docs/Glossary/Character_reference) — 문자 참조의 형식과 자주 쓰는 이름 (영문)
- [HTML Standard · Text-level semantics](https://html.spec.whatwg.org/multipage/text-level-semantics.html) — 글 속에 쓰는 태그의 정확한 뜻 (영문)

<a id="lesson-html-links-paths"></a>

### 2. 링크와 파일의 경로

핵심 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-links-paths.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-links-paths.ts)

**학습 목표:** 상대 경로가 가리키는 주소를 계산하고, 페이지 안의 위치와 메일, 전화로 가는 링크를 목적이 드러나는 글로 만든다.

**쓰이는 곳:** 내 컴퓨터에서는 되던 링크와 그림이 서버에 올리면 끊어지는 일은 대부분 경로를 잘못 적어 생긴다. 계산 규칙은 이미지, CSS, 스크립트를 부르는 주소에도 똑같이 쓰인다.

**본문 절:** 상대 경로를 계산하는 규칙 · 페이지 안의 위치로 가기 · 링크의 글은 목적지를 말한다 · 새 창, 메일, 전화, 내려받기

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 끊어진 링크와 그림 고치기 (HTML)
- `ex2` 긴 안내문에 목차 달기 (HTML)

**브라우저 실험 · 상대 경로가 가리키는 주소**

1. 지금 주소를 `/guide/start.html`에 두고 링크를 `delivery.html`, `../index.html`, `/cart`로 바꾸며 단계마다 남는 경로를 기록하십시오.
2. 링크를 `delivery.html`로 두고 지금 주소를 `/guide/`와 `/guide`로 바꾸어 결과를 비교하십시오.
3. 지금 주소가 `/guide/`일 때 `../../img/logo.png`가 가리키는 곳을 먼저 예상한 뒤 확인하십시오.

**서술형**

- `d1` `https://blog.example/2026/03/`에서 `<img src="img/cat.png">`가 보이다가, 주소를 `https://blog.example/2026/03`으로 바꾸자 보이지 않는다. 두 경우에 요청하는 주소를 쓰고, 주소가 바뀌어도 보이게 하는 방법을 쓰라.

**참고 자료**

- [MDN · 링크 만들기](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Creating_links) — 경로와 문서 안 링크의 예
- [MDN · <a> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/a) — target, rel, download 속성
- [WCAG 2.2 · Link Purpose (In Context)](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html) — 링크의 글이 목적을 드러내야 하는 까닭과 예 (영문)

<a id="lesson-html-images-media"></a>

### 3. 이미지와 영상 넣기

핵심 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-images-media.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-images-media.ts)

**학습 목표:** 그림이 늦게 와도 글이 밀리지 않게 크기를 적고, 화면의 폭과 배율에 맞는 파일을 브라우저가 고르게 하며, 그림의 설명과 영상의 자막을 붙인다.

**쓰이는 곳:** 페이지가 내려받는 양에서 가장 큰 몫은 대개 이미지다. 크기와 후보 파일을 알려 주는 속성 몇 개로 휴대폰 사용자의 데이터와 기다리는 시간을 줄이고, 읽던 글이 갑자기 밀려나는 일을 막는다.

**본문 절:** 크기를 미리 적는 까닭 · 화면에 맞는 파일 고르기 · 폭에 따라 다른 그림: picture · 먼저 받을 그림과 나중에 받을 그림 · 설명이 붙는 그림과 영상

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 그림 1

**실습**

- `ex1` 글이 밀리지 않는 그림과 설명 (HTML)
- `ex2` 폭과 배율에 맞는 파일 내놓기 (HTML)

**브라우저 실험 · 브라우저가 고르는 이미지**

1. 화면 폭 1,280 px에서 배율을 1, 2, 3으로 바꾸며 필요한 픽셀과 고른 파일을 기록하십시오.
2. 배율 2에서 `sizes`를 "적지 않음"으로 바꾸십시오. 필요한 픽셀이 몇 배가 되고 받는 양이 얼마나 늘어나는지 확인하십시오.
3. 화면 폭을 390 px로 줄이고 배율을 3으로 두십시오. `sizes`를 적은 경우와 적지 않은 경우의 결과를 비교하십시오.

**서술형**

- `d1` 기사 페이지에서 그림이 나타날 때마다 글이 아래로 밀리고, 휴대폰에서도 가로 2,400 px인 파일을 받는다. 두 문제의 원인과 고치는 속성을 각각 쓰라.

**참고 자료**

- [MDN · 반응형 이미지](https://developer.mozilla.org/ko/docs/Web/HTML/Guides/Responsive_images) — srcset, sizes, picture의 예
- [web.dev · Cumulative Layout Shift](https://web.dev/articles/optimize-cls) — 크기를 적지 않은 이미지가 화면을 밀어내는 까닭 (영문)
- [MDN · <video> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/video) — 재생 단추와 자막

<a id="lesson-html-tables"></a>

### 4. 표로 자료 정리하기

핵심 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-tables.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-tables.ts)

**학습 목표:** 표를 머리·본문·합계로 나누고, 합친 칸이 차지하는 자리를 세어 행마다 칸의 수가 맞는 표를 만든다.

**쓰이는 곳:** 시간표, 요금표, 재고처럼 행과 열이 만나는 자료는 표가 가장 읽기 쉽다. 칸을 합칠 때 자리를 잘못 세면 열이 한 칸씩 밀려 다른 사람의 시간이나 다른 상품의 가격으로 읽힌다.

**본문 절:** 표가 알맞은 자료 · 머리, 본문, 합계로 나누기 · 칸을 합치면 자리를 세어야 한다 · 여러 열을 묶는 머리 · 좁은 화면에서 넘치는 표

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 합친 칸이 있는 시간표 (HTML)
- `ex2` 요금표의 머리와 합계 나누기 (HTML)

**서술형**

- `d1` 열이 다섯 개인 표의 첫 행에 `<td rowspan="3">` 하나와 `<td colspan="2">` 하나, 보통 칸 두 개가 있다. 둘째 행과 셋째 행에는 보통 칸을 몇 개씩 적어야 하는지 세고, 둘째 행에 다섯 개를 적으면 어떻게 되는지 쓰라.

**참고 자료**

- [MDN · HTML 표 기초](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/HTML_table_basics) — 행과 열, 합친 칸
- [W3C WAI · Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/) — 머리가 여러 겹인 표를 적는 방법 (영문)
- [HTML Standard · Tabular data](https://html.spec.whatwg.org/multipage/tables.html) — 칸의 자리를 정하는 규칙 (영문)

<a id="lesson-html-form-inputs"></a>

### 5. 폼과 입력 칸

핵심 · 40분 · [본문 원본](../../src/content/modules/html-documents/html-form-inputs.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-form-inputs.ts)

**학습 목표:** 받을 값에 맞는 입력 요소와 종류를 골라 이름표를 잇고, 폼을 보낼 때 어떤 이름과 값이 가는지 판정한다.

**쓰이는 곳:** 가입, 주문, 검색, 문의는 모두 폼이다. 이름표가 빠지면 누를 곳이 작아지고 무엇을 적는 칸인지 알 수 없으며, `name`이 빠지면 적은 값이 서버에 가지 않는다.

**본문 절:** 폼이 보내는 것은 이름과 값의 짝이다 · 이름표를 잇는 두 가지 방법 · 받을 값에 맞는 종류 고르기 · 고르는 칸과 묶음 · 버튼의 종류

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 이름표와 종류가 맞는 가입 폼 (HTML)
- `ex2` 주문 폼이 보내는 값 맞추기 (HTML)

**브라우저 실험 · 폼이 보내는 값**

1. 처음 상태에서 보내는 값을 기록하십시오. 화면에는 칸이 여섯 개인데 몇 개가 가는지 세어 보십시오.
2. "선물 포장"을 켰다가 끄며 보내는 글이 어떻게 바뀌는지 확인하십시오. `value`가 없을 때 가는 값도 확인하십시오.
3. "회원 등급" 칸을 `disabled`와 `readonly`로 바꾸어 비교하십시오.
4. 이름에 빈칸이 든 글을 고르고, 빈칸과 한글이 어떻게 바뀌는지 확인하십시오.

**서술형**

- `d1` 설문 폼에 `<input type="checkbox" name="agree">`가 있다. 서버에서 `agree`가 `false`인지 확인하는 코드를 썼는데 동의하지 않은 사람이 걸러지지 않았다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · 웹 폼 구성 방법](https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/How_to_structure_a_web_form) — fieldset, label과 입력 칸의 구성
- [MDN · <input>: 입력 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/input) — type마다 받는 값과 속성
- [HTML Standard · Constructing the entry list](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-form-data-set) — 폼이 보낼 값을 모으는 정확한 순서 (영문)

<a id="lesson-html-form-validation"></a>

### 6. 브라우저가 해 주는 입력 검사

핵심 · 30분 · [본문 원본](../../src/content/modules/html-documents/html-form-validation.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-form-validation.ts)

**학습 목표:** 필수 여부와 길이, 범위, 형식을 속성으로 적어 잘못된 값을 제출 전에 막고, 자동 완성과 휴대폰 자판을 값에 맞게 고른다.

**쓰이는 곳:** 스크립트를 한 줄도 쓰지 않고 빈칸과 잘못된 형식을 막을 수 있다. 자동 완성을 켜 두면 사용자는 이름과 주소를 다시 적지 않아도 되고, 잘못 적는 일도 줄어든다.

**본문 절:** 조건을 속성으로 적기 · 자주 어긋나는 규칙 · 형식을 미리 알려 주기 · 자동 완성과 자판 · 검사를 건너뛰는 버튼

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 예약 폼의 조건 적기 (HTML)
- `ex2` 형식 검사와 자동 완성 (HTML)

**서술형**

- `d1` `<input name="zip" pattern="[0-9]{5}">`에서 우편번호를 비워도 제출된다. 까닭과 고친 HTML을 쓰고, 이 검사가 있어도 서버에서 다시 검사해야 하는 까닭을 쓰라.

**참고 자료**

- [MDN · 클라이언트 측 폼 검증](https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Form_validation) — 속성으로 하는 검사와 예
- [MDN · autocomplete 속성](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete) — 값의 전체 목록 (영문)
- [MDN · :user-invalid](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid) — 언제 맞는지에 대한 설명 (영문)

## 보충 레슨

<a id="lesson-html-head-metadata"></a>

### 7. head에 적는 문서의 정보

보충 · 30분 · [본문 원본](../../src/content/modules/html-documents/html-head-metadata.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-head-metadata.ts)

**학습 목표:** 검색 결과와 공유 카드에 쓰이는 정보를 head에 적고, CSS와 스크립트를 부르는 방법에 따라 실행되는 때를 구분한다.

**쓰이는 곳:** 주소를 메신저에 붙이면 나오는 제목과 그림, 검색 결과의 설명, 탭의 아이콘은 모두 `<head>`에서 온다. 적지 않으면 브라우저와 검색 엔진이 본문에서 아무 글이나 골라 쓴다.

**본문 절:** 제목과 설명 · 주소를 공유하면 나오는 카드 · 대표 주소와 아이콘 · 스크립트가 실행되는 때 · 먼저 받을 것 알리기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2

**실습**

- `ex1` 공유 카드가 나오는 강좌 페이지 (HTML)
- `ex2` 스크립트를 부르는 방법 고르기 (HTML)

**서술형**

- `d1` 메신저에 상품 주소를 붙였더니 제목은 나오는데 그림이 나오지 않는다. head에는 `<meta property="og:image" content="/img/cup.jpg">`가 있다. 고칠 곳과 까닭을 쓰라.

**참고 자료**

- [MDN · head에 들어가는 것](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Webpage_metadata) — 제목, 설명, 아이콘
- [The Open Graph protocol](https://ogp.me/) — 카드에 쓰이는 이름의 목록 (영문)
- [MDN · <script> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/script) — async와 defer의 차이

<a id="lesson-html-disclosure-dialog"></a>

### 8. 접는 글, 대화 상자, 버튼의 이름

보충 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-disclosure-dialog.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-disclosure-dialog.ts)

**학습 목표:** 펼치고 접는 글과 대화 상자, 떠 있는 상자를 HTML 요소로 만들고, 아이콘만 있는 버튼에 이름을 붙인다.

**쓰이는 곳:** 자주 묻는 질문, 삭제 확인, 메뉴를 `<div>`로 만들면 키보드로 열 수 없고 낭독기가 버튼으로 알지 못한다. HTML에 있는 요소를 쓰면 초점과 닫기 키가 처음부터 동작한다.

**본문 절:** 펼치고 접는 글 · 대화 상자: dialog · 떠 있는 상자: popover · 버튼의 이름

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 하나씩 펼치는 질문과 도움말 상자 (HTML)
- `ex2` div로 만든 도구 모음 고치기 (HTML)

**서술형**

- `d1` `<div class="modal">`과 `z-index: 9999`로 만든 삭제 확인 상자가 있다. 열려 있는 동안 Tab 키를 누르면 뒤쪽 화면의 링크로 초점이 간다. 까닭과 `<dialog>`로 바꾸면 달라지는 점을 쓰라.

**참고 자료**

- [MDN · <dialog> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/dialog) — showModal과 닫는 방법
- [MDN · Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API) — popover 속성의 동작 (영문)
- [W3C · Accessible Name and Description Computation](https://www.w3.org/TR/accname-1.2/) — 이름을 정하는 순서 (영문)

## 백지 복습

1. 지금 주소가 `/a/b/c.html`일 때 `d.html`, `../d.html`, `/d.html`이 가리키는 경로를 각각 적어 보라.
2. `srcset`의 `800w`와 `sizes`의 `340px`이 각각 무엇을 뜻하는지, 배율이 2인 화면에서 필요한 픽셀은 몇인지 적어 보라.
3. 폼을 제출할 때 값이 가지 않는 칸 세 가지를 적어 보라.
4. `required`, `pattern`, `type="email"`이 각각 무엇을 막고 무엇을 막지 못하는지 적어 보라.
5. `<details>`, `popover`, `<dialog>` 가운데 삭제 확인, 자주 묻는 질문, 정렬 메뉴에 알맞은 것을 고르고 까닭을 적어 보라.
