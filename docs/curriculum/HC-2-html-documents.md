<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# HC-2 HTML로 문서 만들기

[전체 목차](README.md) · 트랙 HC HTML·CSS · [모듈 원본](../../src/content/modules/html-documents/index.ts)

제목, 문단, 목록처럼 내용의 뜻에 맞는 HTML 태그를 선택하고 링크, 이미지, 표를 넣는다. 이름이나 전화번호를 입력받는 부분인 폼(form)도 만든다. 화면의 너비가 달라도, 화면의 내용을 음성으로 읽어 주는 스크린 리더로 들어도 같은 내용을 얻을 수 있는 문서를 작성한다.

## 목표 문제

다음 안내문을 웹 페이지로 만들려면 줄마다 어떤 HTML 요소를 사용해야 하는가? 제목, 날짜와 전화번호, 준비물 목록, 코스별 시각, 신청서는 내용의 종류가 서로 다르다. 이 모듈을 마치면 줄마다 알맞은 요소를 선택하고 그 이유를 설명할 수 있다.

```text
한강 달리기 대회 안내
신청: 3월 2일까지  ·  문의: 02-345-6789
준비물 — 운동화, 물, 번호표
코스별 출발 시각 — 5 km 9시 / 10 km 8시 30분 / 하프 8시
신청서 — 이름, 생일, 코스, 비상 연락처
```

## 학습 목표

- 내용의 뜻에 맞게 문단, 목록, 인용, 코드를 나타내는 요소를 선택한다.
- 상대 경로가 가리키는 주소를 계산하고, 텍스트만 읽어도 목적지를 알 수 있는 링크를 만든다.
- 화면의 너비와 배율에 맞는 이미지 파일을 제공하고, 이미지마다 알맞은 대체 텍스트를 작성한다.
- 여러 셀을 합친 표를 만든다. 입력 칸마다 `<label>`로 이름을 연결한 폼을 만들고, 폼이 서버로 보내는 값을 판정한다.

## 완료 점검

이름, 전화번호, 코스를 입력받는 신청 폼을 만들고 다음 세 가지를 확인하면 통과다. 입력 칸마다 `<label>`로 이름이 연결되어 있다. 필수 항목이 비어 있으면 제출되지 않는다. 제출할 때 서버로 전송되는 이름과 값을 말할 수 있다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [글과 목록, 특수 문자 적기](#lesson-html-text-content) | 핵심 | 45분 | — |
| 2 | [링크와 파일의 경로](#lesson-html-links-paths) | 핵심 | 40분 | — |
| 3 | [이미지와 영상 넣기](#lesson-html-images-media) | 핵심 | 40분 | — |
| 4 | [표로 자료 정리하기](#lesson-html-tables) | 핵심 | 40분 | — |
| 5 | [폼과 입력 칸](#lesson-html-form-inputs) | 핵심 | 45분 | — |
| 6 | [브라우저가 해 주는 입력 검사](#lesson-html-form-validation) | 핵심 | 35분 | — |
| 7 | [head에 적는 문서의 정보](#lesson-html-head-metadata) | 보충 | 35분 | — |
| 8 | [접는 글, 대화 상자, 버튼의 이름](#lesson-html-disclosure-dialog) | 보충 | 40분 | — |

## 핵심 레슨

<a id="lesson-html-text-content"></a>

### 1. 글과 목록, 특수 문자 적기

핵심 · 45분 · [본문 원본](../../src/content/modules/html-documents/html-text-content.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-text-content.ts)

**학습 목표:** 문단, 목록, 인용, 코드를 의미에 맞는 태그로 작성한다. 연속된 공백과 `<`, `&`처럼 브라우저가 정해진 규칙으로 해석하는 문자를 의도한 대로 화면에 표시한다.

**쓰이는 곳:** 도움말, 뉴스, 요리법처럼 내용이 대부분 텍스트인 페이지의 본문은 이 레슨의 태그만으로 작성할 수 있다. 다만 HTML은 공백과 `<` 기호를 문서 편집기와 다르게 처리한다. 이 규칙을 모르면 단어 사이가 잘못 띄어지거나 문장의 일부가 화면에 나타나지 않는다. 브라우저는 이런 잘못을 오류로 알려 주지 않으므로, 작성하는 사람이 규칙을 알고 확인해야 한다.

**본문 절:** 연속된 공백과 줄바꿈은 공백 하나로 표시된다 · 태그로 해석되는 문자를 그대로 표시하기 · 목록의 세 종류 · 인용과 문장 안의 의미를 표시하는 태그

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 요리법을 목록으로 정리하기 (HTML)
- `ex2` 코드가 들어 있는 도움말 (HTML)

**서술형**

- `d1` 게시판에 `<p>할인율은 a<b일 때만 적용</p>`이라는 HTML을 올렸더니 화면에 "할인율은 a"까지만 표시되었다. 뒤의 텍스트가 표시되지 않은 이유를 설명하고, 문장 전체가 표시되도록 고친 HTML을 쓰라. 브라우저가 이런 잘못을 오류로 알려 주는지도 쓰라.

**참고 자료**

- [MDN · HTML 텍스트 기초](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Headings_and_paragraphs) — 제목과 문단의 역할
- [MDN · 문자 참조](https://developer.mozilla.org/en-US/docs/Glossary/Character_reference) — 문자 참조의 형식과 자주 쓰는 이름 (영문)
- [HTML Standard · Text-level semantics](https://html.spec.whatwg.org/multipage/text-level-semantics.html) — 문장 안에서 쓰는 태그의 정확한 정의 (영문)

<a id="lesson-html-links-paths"></a>

### 2. 링크와 파일의 경로

핵심 · 40분 · [본문 원본](../../src/content/modules/html-documents/html-links-paths.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-links-paths.ts)

**학습 목표:** 상대 경로가 가리키는 주소를 단계별로 계산한다. 페이지 안의 위치, 메일, 전화로 연결하는 링크를 만들고, 링크의 텍스트만 읽어도 목적지를 알 수 있게 작성한다.

**쓰이는 곳:** 내 컴퓨터에서는 잘 열리던 링크와 이미지가 웹 사이트에 올린 뒤에는 열리지 않는 일이 있다. 대부분은 파일의 위치를 잘못 적었기 때문이다. 브라우저가 위치를 계산하는 규칙을 알면 원인을 찾아 고칠 수 있다. 링크, 이미지, CSS, JavaScript 파일의 위치를 모두 같은 규칙으로 계산한다.

**본문 절:** 파일의 위치를 적는 두 가지 방법 · 상대 경로를 계산하는 규칙 · 내 컴퓨터와 서버의 차이 · 페이지 안의 위치로 이동하기 · 링크 텍스트로 목적지 알리기 · 새 탭, 메일, 전화, 파일 저장

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 잘못된 링크와 이미지의 경로 고치기 (HTML)
- `ex2` 긴 안내문에 목차와 연락 링크 넣기 (HTML)

**브라우저 실험 · 상대 경로가 가리키는 주소**

1. "지금 주소의 경로"를 `/guide/start.html`로 둡니다. "링크의 href 값"을 `delivery.html`, `../index.html`, `/cart`로 차례로 바꾸면서 단계마다 남는 경로를 기록하십시오.
2. "링크의 href 값"을 `delivery.html`로 둡니다. "지금 주소의 경로"를 `/guide/`와 `/guide`로 바꾸어 결과를 비교하십시오.
3. "지금 주소의 경로"가 `/guide/`일 때 `../../img/logo.png`가 가리키는 경로를 먼저 예상한 뒤 확인하십시오.

**서술형**

- `d1` 주소가 `https://blog.example/2026/03/`인 페이지에 `<img src="img/cat.png">`가 있고 이미지가 보인다. 이 페이지의 주소를 `https://blog.example/2026/03`으로 바꾸자 이미지가 보이지 않는다. 두 경우에 브라우저가 요청하는 이미지의 주소와 그렇게 계산되는 이유를 쓰라. 페이지의 주소가 이렇게 바뀌어도 이미지가 보이게 하는 방법도 쓰라.

**참고 자료**

- [MDN · 링크 만들기](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Creating_links) — 경로를 적는 방법과 페이지 안의 위치로 이동하는 링크의 예
- [MDN · <a> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/a) — `target`, `rel`, `download` 속성의 뜻
- [WCAG 2.2 · Link Purpose (In Context)](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html) — 링크 텍스트로 목적지를 알 수 있어야 하는 이유와 예 (영문)

<a id="lesson-html-images-media"></a>

### 3. 이미지와 영상 넣기

핵심 · 40분 · [본문 원본](../../src/content/modules/html-documents/html-images-media.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-images-media.ts)

**학습 목표:** 이미지의 크기를 지정해 본문이 밀리는 현상을 막고, 화면의 너비와 배율에 맞는 파일을 브라우저가 선택하게 하며, 이미지의 설명과 영상의 자막을 추가한다.

**쓰이는 곳:** 웹 페이지를 열 때 내려받는 자료 가운데 가장 큰 비중을 차지하는 것은 대개 이미지다. 휴대폰에서도 큰 이미지 파일을 그대로 내려받으면 데이터 사용량과 기다리는 시간이 늘어난다. 이미지가 뒤늦게 나타나면서 읽던 문장이 아래로 밀려 내려가는 일도 생긴다. 이 레슨에서는 이미지에 몇 가지 정보를 추가해 두 문제를 막는 방법을 배운다.

**본문 절:** 이미지의 크기를 지정하는 이유 · 화면에 맞는 파일 제공하기: srcset과 sizes · 화면에 따라 다른 이미지 제공하기: picture · 내려받는 시점 정하기: loading과 fetchpriority · 이미지와 설명 묶기: figure · 영상 넣기: video

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 그림 1

**실습**

- `ex1` 본문이 밀리지 않는 이미지와 설명 (HTML)
- `ex2` 너비와 배율에 맞는 이미지 파일 제공하기 (HTML)

**브라우저 실험 · 브라우저가 선택하는 이미지 파일**

1. 화면 너비를 1,280 px로 두고 배율을 1, 2, 3으로 차례로 바꾸십시오. 배율마다 필요한 픽셀과 브라우저가 고른 파일을 기록하십시오.
2. 배율을 2로 두고 `sizes`를 "지정 안 함"으로 바꾸십시오. 필요한 픽셀이 몇 배가 되고 받는 양이 얼마나 늘어나는지 확인하십시오.
3. 화면 너비를 390 px로 줄이고 배율을 3으로 두십시오. `sizes`를 지정한 경우와 "지정 안 함"인 경우의 결과를 비교하십시오.

**서술형**

- `d1` 기사 페이지에 두 가지 문제가 있다. 첫째, 이미지가 표시될 때마다 그 아래의 본문이 밀려 내려간다. 둘째, 휴대폰에서도 가로가 2,400픽셀인 파일을 내려받는다. 두 문제의 원인과 해결에 필요한 `<img>`의 속성을 각각 쓰라. 둘째 문제에 사용한 속성들의 값이 무엇을 뜻하는지도 구분해 쓰라.

**참고 자료**

- [MDN · 반응형 이미지](https://developer.mozilla.org/ko/docs/Web/HTML/Guides/Responsive_images) — srcset, sizes, picture의 예
- [web.dev · Cumulative Layout Shift](https://web.dev/articles/optimize-cls) — 크기를 지정하지 않은 이미지가 본문을 밀어내는 이유 (영문)
- [MDN · <video> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/video) — 재생 버튼을 표시하는 속성과 자막을 추가하는 방법

<a id="lesson-html-tables"></a>

### 4. 표로 자료 정리하기

핵심 · 40분 · [본문 원본](../../src/content/modules/html-documents/html-tables.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-tables.ts)

**학습 목표:** 표의 행을 머리·본문·바닥으로 나누고, 병합한 셀이 차지하는 위치를 세어 모든 행의 열 수가 같은 표를 작성한다.

**쓰이는 곳:** 시간표나 요금표처럼 가로줄과 세로줄의 이름을 함께 보고 찾는 자료는 표가 가장 읽기 쉽다. 표에서는 같은 내용이 이어진 칸을 하나로 합칠 때가 많다. 이때 칸의 수를 잘못 맞추면 뒤의 내용이 옆으로 한 칸씩 밀린다. 그러면 읽는 사람이 다른 요일의 수업이나 다른 상품의 가격으로 잘못 이해한다.

**본문 절:** 표로 나타내기에 알맞은 자료 · 표를 머리, 본문, 바닥으로 나누기 · 셀을 병합할 때 위치 세기 · 여러 열의 이름이 되는 머리 셀 · 화면보다 넓은 표

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 셀을 병합한 시간표 (HTML)
- `ex2` 요금표를 머리·본문·바닥으로 나누기 (HTML)

**서술형**

- `d1` 열이 다섯 개인 표가 있다. 첫 행은 왼쪽부터 `<td rowspan="3">` 하나, `<td colspan="2">` 하나, 병합하지 않은 `<td>` 두 개로 되어 있다. 둘째 행과 셋째 행에는 병합하지 않은 `<td>`를 몇 개씩 작성해야 하는지 계산 과정과 함께 쓰라. 둘째 행에 다섯 개를 작성하면 표가 어떻게 되는지도 쓰라.

**참고 자료**

- [MDN · HTML 표 기초](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/HTML_table_basics) — 표의 행과 열, 셀 병합
- [W3C WAI · Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/) — 머리 행이 여러 개인 표를 작성하는 방법 (영문)
- [HTML Standard · Tabular data](https://html.spec.whatwg.org/multipage/tables.html) — 셀의 위치를 정하는 규칙 (영문)

<a id="lesson-html-form-inputs"></a>

### 5. 폼과 입력 칸

핵심 · 45분 · [본문 원본](../../src/content/modules/html-documents/html-form-inputs.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-form-inputs.ts)

**학습 목표:** 받을 값에 맞는 입력 칸을 만들어 레이블(입력 칸의 이름)을 연결하고, 폼을 제출할 때 서버로 전송되는 이름과 값을 판정한다.

**쓰이는 곳:** 회원 가입, 주문, 검색, 문의 화면에는 값을 입력하는 칸이 있다. 칸의 이름이 표시되지 않으면 사용자는 무엇을 입력해야 하는지 알 수 없다. 화면에는 문제가 없어 보여도 입력한 값이 서버로 전송되지 않는 경우도 있다. 값을 정확하게 받아 서버로 보내려면 화면에 보이지 않는 정보까지 HTML에 지정해야 한다.

**본문 절:** 폼은 입력한 값을 서버로 보낸다 · 입력 칸에 레이블 연결하기 · 받을 값에 맞는 종류 선택하기 · 선택지를 표시하는 입력 칸과 묶음 · 제출할 때 전송되는 값 · 버튼의 종류

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 레이블과 종류가 맞는 가입 폼 (HTML)
- `ex2` 주문 폼이 보내는 값 맞추기 (HTML)

**브라우저 실험 · 폼이 보내는 값**

1. 처음 상태에서 전송되는 값을 기록하십시오. 화면에는 입력 칸이 여섯 개 있습니다. 그 가운데 몇 개가 전송되는지 세고, 나머지가 전송되지 않는 이유를 "제출할 때 전송되는 값"의 표에서 찾으십시오.
2. "선물 포장"을 켰다가 끄면서 전송되는 값이 어떻게 바뀌는지 확인하십시오. 다시 켠 다음 "선물 포장의 value 속성"을 바꾸고, 전송되는 값을 비교하십시오.
3. "회원 등급에 더한 속성"을 `disabled`와 `readonly`로 각각 바꾸고, 전송되는 값을 비교하십시오.
4. "이름 칸의 입력값"에서 공백이 들어 있는 값을 선택하십시오. "요청에 포함된 문자열"에서 공백과 한글이 각각 어떤 문자로 바뀌는지 확인하십시오.

**서술형**

- `d1` 설문 폼에 동의 여부를 받는 체크박스 `<input type="checkbox" name="agree">`가 있다. 서버의 코드는 `agree`의 값이 `false`(거짓)이면 동의하지 않은 것으로 처리한다. 그런데 체크하지 않고 제출한 사람이 한 명도 확인되지 않았다. 체크하지 않았을 때와 체크했을 때 전송되는 것을 각각 쓰고, 서버의 확인 방법을 어떻게 고쳐야 하는지 쓰라.

**참고 자료**

- [MDN · 웹 폼 구성 방법](https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/How_to_structure_a_web_form) — fieldset과 label로 입력 칸을 묶고 이름을 표시하는 방법
- [MDN · <input>: 입력 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/input) — type마다 받는 값과 지정할 수 있는 속성
- [HTML Standard · Constructing the entry list](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-form-data-set) — 폼이 보낼 값을 모으는 정확한 순서 (영문)

<a id="lesson-html-form-validation"></a>

### 6. 브라우저가 해 주는 입력 검사

핵심 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-form-validation.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-form-validation.ts)

**학습 목표:** 필수 여부, 문자 수, 범위, 형식을 HTML 속성으로 지정해 잘못된 값이 제출되지 않게 하고, 받을 값에 맞는 자동 완성과 휴대폰 자판을 지정한다.

**쓰이는 곳:** 회원 가입이나 예약 화면에서는 필수 항목을 비우거나 이메일 주소를 잘못 입력하는 일이 흔하다. HTML에 조건을 지정하면 브라우저가 서버로 보내기 전에 잘못된 입력을 찾아 알려 준다. 브라우저에 저장된 이름과 주소를 자동으로 입력하게 하면 같은 정보를 다시 입력하지 않아도 되고 오타도 줄어든다.

**본문 절:** 입력 조건을 속성으로 지정하기 · 정규 표현식으로 형식 지정하기 · 예상과 다르게 동작하는 조건 · 입력하기 전에 조건 알리기 · 잘못된 입력 칸을 CSS로 표시하기 · 자동 완성과 휴대폰 자판 · 검사하지 않고 제출하는 버튼

**구성:** 확인 문제 5 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 예약 폼에 입력 조건 지정하기 (HTML)
- `ex2` 배송지 폼의 형식 검사와 자동 완성 (HTML)

**서술형**

- `d1` 우편번호를 받는 `<input name="zip" pattern="[0-9]{5}">`이 있는 폼은 우편번호를 비워도 제출된다. 비워도 제출되는 이유와, 비우면 제출되지 않도록 고친 HTML을 쓰라. 이렇게 고쳐도 서버에서 다시 검사해야 하는 이유도 쓰라.

**참고 자료**

- [MDN · 클라이언트 측 폼 검증](https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Form_validation) — 검사 속성을 사용하는 방법과 예
- [MDN · autocomplete 속성](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete) — autocomplete에 지정할 수 있는 값의 전체 목록 (영문)
- [MDN · :user-invalid](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid) — :user-invalid가 입력 칸을 선택하는 시점 (영문)

## 보충 레슨

<a id="lesson-html-head-metadata"></a>

### 7. head에 적는 문서의 정보

보충 · 35분 · [본문 원본](../../src/content/modules/html-documents/html-head-metadata.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-head-metadata.ts)

**학습 목표:** 검색 결과와 공유 카드에 쓰이는 제목, 설명, 그림의 주소를 `<head>`에 작성한다. 스크립트가 실행되는 시점을 `defer`와 `async`로 지정하고, 첫 화면에 필요한 파일을 미리 받게 한다.

**쓰이는 곳:** 메신저에 페이지의 주소를 보내면 제목과 그림이 표시되고, 검색 결과에는 페이지의 설명이 표시된다. 이 정보는 화면에 보이는 본문이 아니라 HTML 문서의 `<head>`에 따로 작성한다. 작성하지 않으면 제목 없이 주소만 표시되거나, 본문의 일부가 설명으로 쓰여 어떤 페이지인지 알기 어렵다.

**본문 절:** head에 작성하는 정보 · 문자 인코딩 · 제목과 설명 · 공유 카드의 정보 · 대표 주소 · 아이콘과 그 밖의 정보 · 스크립트가 실행되는 시점 · 필요한 파일을 미리 받기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2

**실습**

- `ex1` 공유 카드가 나오는 강좌 페이지 (HTML)
- `ex2` 스크립트의 실행 시점 정하기 (HTML)

**서술형**

- `d1` 메신저에 상품 페이지의 주소를 보냈더니 공유 카드에 제목은 표시되는데 그림이 표시되지 않는다. 이 페이지의 `<head>`에는 `<meta property="og:image" content="/img/cup.jpg">`가 있다. 페이지를 보내는 서버의 주소는 `https://shop.example`이다. 고칠 곳과 그 이유를 쓰라.

**참고 자료**

- [MDN · head에 들어가는 것](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Webpage_metadata) — 제목, 설명, 아이콘
- [The Open Graph protocol](https://ogp.me/) — 카드에 쓰이는 이름의 목록 (영문)
- [MDN · <script> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/script) — async와 defer의 차이

<a id="lesson-html-disclosure-dialog"></a>

### 8. 접는 글, 대화 상자, 버튼의 이름

보충 · 40분 · [본문 원본](../../src/content/modules/html-documents/html-disclosure-dialog.ts) · [실습 원본](../../src/content/modules/html-documents/labs/html-disclosure-dialog.ts)

**학습 목표:** 펼치고 접는 영역, 대화 상자, 메뉴처럼 다른 내용 위에 표시되는 영역을 알맞은 HTML 요소와 속성으로 만든다. 아이콘만 있는 버튼에 스크린 리더가 읽을 이름을 지정한다.

**쓰이는 곳:** 자주 묻는 질문, 삭제 확인 창, 정렬 메뉴는 많은 웹 페이지에서 쓰인다. 이를 `<div>`로 만들면 마우스 없이 키보드만 사용하는 사람은 열 수 없고, 스크린 리더는 버튼이라고 알려 주지 않는다. HTML이 제공하는 요소로 만들면 키보드로 열고 닫는 동작이 처음부터 갖추어져 있다.

**본문 절:** 키보드와 초점 · 펼치고 접는 영역: details · 대화 상자: dialog · 메뉴와 도움말: popover · 버튼의 접근 가능한 이름

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 하나씩 펼쳐지는 질문과 도움말 (HTML)
- `ex2` div로 만든 도구 모음 고치기 (HTML)

**서술형**

- `d1` `<div class="modal">`에 `z-index: 9999`를 지정해 삭제 확인 창을 만들었다. 그런데 이 창이 열려 있는 동안 Tab 키를 누르면 창에 가려진 뒤쪽 페이지의 링크로 초점이 이동한다. 그 이유와, `<dialog>`를 `showModal()`로 열도록 바꾸면 달라지는 점을 쓰라.

**참고 자료**

- [MDN · <dialog> 요소](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/dialog) — showModal과 닫는 방법
- [MDN · Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API) — popover 속성의 동작 (영문)
- [W3C · Accessible Name and Description Computation](https://www.w3.org/TR/accname-1.2/) — 접근 가능한 이름을 정하는 순서 (영문)

## 백지 복습

1. 지금 페이지의 경로가 `/a/b/c.html`일 때 `d.html`, `../d.html`, `/d.html`이 가리키는 경로를 각각 쓰라.
2. `srcset`의 `800w`와 `sizes`의 `340px`이 각각 무엇을 뜻하는지 쓰라. 이미지가 340px 너비로 표시되고 화면의 배율이 2이면 너비가 몇 픽셀인 이미지가 필요한지도 쓰라.
3. 폼을 제출해도 값이 서버로 전송되지 않는 입력 칸의 예를 세 가지 쓰라.
4. `required`, `pattern`, `type="email"`이 각각 어떤 입력을 제출하지 못하게 하는지 쓰라. 잘못된 값인데도 통과되는 경우도 하나씩 쓰라.
5. 삭제 확인, 자주 묻는 질문, 정렬 메뉴에 `<details>`, `popover`, `<dialog>` 가운데 알맞은 것을 하나씩 선택하고 그 이유를 쓰라.
