import { defineModule, md } from "../../kit";
import jsValuesVariables from "./js-values-variables";
import jsControlFlow from "./js-control-flow";
import jsFunctionsScope from "./js-functions-scope";
import jsArrays from "./js-arrays";
import jsObjectsReferences from "./js-objects-references";
import jsErrorsDebugging from "./js-errors-debugging";
import jsClosuresThis from "./js-closures-this";
import jsClassesPrototypes from "./js-classes-prototypes";

export default defineModule({
  slug: "javascript-basics",
  track: "javascript",
  order: 1,
  title: "JavaScript 기초",
  summary: "JavaScript는 웹 페이지에서 계산하고 화면의 내용을 바꾸는 데 쓰는 프로그래밍 언어다. 값을 저장해 계산하고, 조건에 따라 다르게 처리하고, 목록을 정리하고, 오류가 났을 때 원인을 찾는 방법을 배운다.",
  anchor: md`
장바구니에 24,000원짜리 상품을 담았다. 배송비 3,000원을 더해 27,000원이 나와야 하는데 합계가 240003000원으로 표시된다. 정렬 버튼을 누르면 다른 화면에 있는 목록의 순서까지 바뀐다. 이름을 고치다가 취소해도 고친 이름이 남아 있다. 세 문제는 값의 종류, 목록을 정렬하는 방법, 데이터를 복사하는 방법을 잘못 알고 코드를 작성할 때 생긴다. 이 모듈에서 각각의 규칙을 배워 원인을 찾고 고친다.
`,
  objectives: [
    "값의 자료형을 구분하고, 입력 칸에서 읽은 문자열을 수로 변환해 계산한다.",
    "말로 된 규칙을 조건문과 반복문으로 작성하고, 조건의 결과가 바뀌는 경계의 값에서도 맞는지 확인한다.",
    "함수를 전달하는 코드와 호출하는 코드를 구분하고, 변수를 사용할 수 있는 범위를 판정한다.",
    "배열 메서드를 이어서 호출해 조건에 맞는 항목만 남기고, 정렬하고, 합계나 개수를 구한다.",
    "참조만 복사한 것과 객체를 새로 만든 것을 구분하고, 원본을 바꾸지 않는 새 배열과 객체를 만든다.",
  ],
  checkpoint: "조건에 맞는 상품만 남겨 정렬한 뒤 이름을 추출하는 함수와, 원본을 바꾸지 않고 장바구니의 수량을 바꾸는 함수를 작성해 실습의 채점 항목을 모두 통과했다.",
  lessons: [jsValuesVariables, jsControlFlow, jsFunctionsScope, jsArrays, jsObjectsReferences, jsErrorsDebugging, jsClosuresThis, jsClassesPrototypes],
  recall: [
    { prompt: "`\"5\" + 1`, `\"5\" - 1`, `Number(\"\")`, `0 || 7`, `0 ?? 7`의 결과를 쓰고 이유를 한 줄씩 설명하라." },
    { prompt: "`button.addEventListener(\"click\", save)`와 `button.addEventListener(\"click\", save())`의 차이를 `save`가 실행되는 시점과 전달되는 값으로 설명하라." },
    { prompt: "`map`, `filter`, `find`, `reduce`가 각각 무엇을 반환하는지 쓰고, `sort`와 `toSorted`의 차이를 설명하라." },
    { prompt: "배열이 들어 있는 객체 `a`를 `const b = a`, `const b = { ...a }`, `const b = structuredClone(a)`로 각각 복사했다. `b` 안의 배열을 바꾸면 `a` 안의 배열도 바뀌는지 각각 쓰라." },
    { prompt: "프로그램을 실행하다가 `Cannot read properties of undefined (reading 'x')`라는 오류가 났다. 원인을 찾는 순서를 쓰라." },
  ],
});
