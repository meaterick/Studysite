import { defineModule, md } from "../../kit";
import assignment from "./assignment";
import higherOrder from "./js-higher-order";
import inheritanceComposition from "./js-inheritance-composition";
import iteratorsGenerators from "./js-iterators-generators";
import propertyProxy from "./js-property-proxy";
import recursionTrees from "./js-recursion-trees";
import searchSortCost from "./js-search-sort-cost";

export default defineModule({
  slug: "javascript-patterns",
  track: "javascript",
  order: 3,
  title: "함수와 알고리즘",
  summary: "재귀로 겹친 자료를 다루고, 함수를 조립하고, 필요한 만큼만 계산하며, 자료가 늘어도 빠른 방법을 고른다.",
  anchor: md`
댓글마다 답글이 달리고 답글에도 답글이 달리는 게시판이 있다. 댓글이 200개일 때는 빨랐던 화면이 2만 개가 되자 몇 초씩 멈춘다. 몇 겹인지 모르는 댓글을 빠짐없이 돌면서, 앞의 열 개만 먼저 보여 주고, 사람마다 쓴 댓글의 수를 빠르게 구하려면 무엇을 어떻게 고쳐야 하는가?
`,
  objectives: [
    "몇 겹인지 모르는 자료를 재귀로 돌며 합치고, 찾고, 새로 만들 수 있다.",
    "함수를 받거나 돌려주는 함수로 비교와 검사를 조립할 수 있다.",
    "제너레이터로 값을 하나씩 만들어, 끝이 없거나 큰 자료에서 필요한 만큼만 처리할 수 있다.",
    "자료가 늘 때 일이 몇 배로 느는지 비교하고, 정렬과 이진 탐색, Map 가운데 알맞은 방법을 고를 수 있다.",
  ],
  checkpoint: "답글이 여러 겹인 댓글을 재귀로 펼치고, 작성자와 시각의 순서로 정렬하는 비교 함수를 조립하고, 앞의 열 개만 계산하는 제너레이터를 만들고, 작성자별 개수를 한 번만 돌아 구하는 코드를 쓰면서 각 단계의 비용을 설명할 수 있으면 통과다.",
  lessons: [recursionTrees, higherOrder, iteratorsGenerators, searchSortCost, propertyProxy, inheritanceComposition],
  recall: [
    { prompt: "재귀 함수에 꼭 있어야 하는 두 부분을 쓰고, 폴더의 크기를 더하는 함수에서 각각 어느 줄인지 설명하라." },
    { prompt: "`by((x) => x.price)`처럼 비교 함수를 만들어 돌려주는 함수를 기억해서 쓰고, 가격이 같을 때 이름으로 비교하게 넓혀 보라." },
    { prompt: "배열의 `map`과 `filter`를 이어 쓸 때와 제너레이터로 이어 쓸 때, 앞의 세 개만 필요하면 처리하는 항목의 수가 어떻게 다른지 쓰라." },
    { prompt: "항목이 1,000개에서 10만 개로 늘 때 `includes`를 반복하는 코드와 Set을 쓰는 코드의 일은 각각 몇 배가 되는가?" },
    { prompt: "이진 탐색을 쓰기 위한 조건과, 한 번 비교할 때마다 남은 범위가 어떻게 바뀌는지 쓰라." },
  ],
  assignment,
});
