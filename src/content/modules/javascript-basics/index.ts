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
  summary: "값과 자료형, 조건과 반복, 함수, 배열과 객체, 오류를 읽는 법을 익혀 데이터를 원하는 모양으로 바꾼다.",
  anchor: md`
장바구니 화면을 열면 합계가 240003000원으로 나온다. 정렬 단추를 누르면 다른 화면의 순서까지 바뀌고, 편집을 취소해도 이름이 고쳐져 있다. 문자열과 수, 원본을 바꾸는 메서드, 참조의 세 가지 규칙으로 이 문제들의 원인을 찾아 고친다.
`,
  objectives: [
    "값의 자료형을 구분하고 입력 칸에서 읽은 글을 수로 바꾸어 계산한다.",
    "조건과 반복으로 규칙을 옮기고, 경계의 값에서 맞는지 확인한다.",
    "함수를 값으로 넘기는 것과 실행하는 것을 구분하고, 이름이 보이는 범위를 판정한다.",
    "배열 메서드를 이어 목록을 거르고 정렬하고 요약한다.",
    "참조와 복사를 구분하고, 원본을 바꾸지 않는 새 배열과 객체를 만든다.",
  ],
  checkpoint: "상품 목록을 거르고 정렬해 이름만 꺼내고, 원본을 바꾸지 않고 장바구니의 수량을 고치는 함수를 작성해 실습 항목을 모두 통과했다.",
  lessons: [jsValuesVariables, jsControlFlow, jsFunctionsScope, jsArrays, jsObjectsReferences, jsErrorsDebugging, jsClosuresThis, jsClassesPrototypes],
  recall: [
    { prompt: "`\"5\" + 1`, `\"5\" - 1`, `Number(\"\")`, `0 || 7`, `0 ?? 7`의 결과를 쓰고 까닭을 한 줄씩 설명하라." },
    { prompt: "`addEventListener(\"click\", save)`와 `addEventListener(\"click\", save())`의 차이를 쓰라." },
    { prompt: "`map`, `filter`, `find`, `reduce`가 각각 무엇을 돌려주는지 쓰고, `sort`와 `toSorted`의 차이를 설명하라." },
    { prompt: "`const b = a`, `{ ...a }`, `structuredClone(a)`에서 안쪽 배열이 함께 쓰이는지 각각 쓰라." },
    { prompt: "오류 문장 `Cannot read properties of undefined (reading 'x')`를 만났을 때 원인을 찾는 순서를 쓰라." },
  ],
});
