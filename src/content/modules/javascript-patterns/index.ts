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
  summary: "몇 단계까지 이어지는지 모르는 자료를 처리하고, 작은 함수를 조합해 필요한 함수를 만들며, 자료가 늘어도 처리 시간이 크게 늘지 않는 방법을 선택한다.",
  anchor: md`
댓글마다 답글을 달 수 있고, 그 답글에도 다시 답글을 달 수 있는 게시판이 있다. 댓글이 200개일 때는 바로 표시되던 화면이 2만 개가 되자 몇 초씩 멈춘다.

이 모듈에서는 답글이 몇 단계까지 이어지는지 몰라도 모든 댓글을 빠짐없이 처리하는 방법을 먼저 배운다. 그다음 앞의 열 개만 먼저 처리하는 방법과 작성자별 댓글 수를 빠르게 구하는 방법을 배워, 화면이 멈추는 문제를 해결한다.
`,
  objectives: [
    "몇 단계까지 이어지는지 모르는 자료를 재귀(함수가 자기 자신을 호출하는 방식)로 처리해 합계를 구하고, 항목을 찾고, 새 자료를 만든다.",
    "함수를 전달받거나 반환하는 함수로 정렬 기준과 입력 검사 규칙을 조합한다.",
    "제너레이터(값을 요청할 때마다 하나씩 만드는 함수)로 끝이 없거나 큰 자료에서 필요한 만큼만 처리한다.",
    "자료가 늘어날 때 연산 횟수가 몇 배로 늘어나는지 계산한다. 정렬, 이진 탐색(정렬된 자료에서 찾을 범위를 절반씩 줄이는 방법), Map 가운데 알맞은 방법을 선택한다.",
  ],
  checkpoint: "답글이 여러 단계로 이어진 댓글을 재귀로 처리해 하나의 목록으로 만들고, 작성자와 시각을 차례로 비교하는 함수로 정렬했다. 앞의 열 개만 계산하는 제너레이터를 만들고, 목록을 한 번만 반복해 작성자별 댓글 수를 구했다. 댓글이 늘어날 때 각 단계의 연산 횟수가 어떻게 늘어나는지 설명할 수 있다.",
  lessons: [recursionTrees, higherOrder, iteratorsGenerators, searchSortCost, propertyProxy, inheritanceComposition],
  recall: [
    { prompt: "재귀 함수에 반드시 있어야 하는 두 부분을 쓰고, 폴더의 전체 크기를 구하는 함수에서 각각 어느 줄에 해당하는지 설명하라." },
    { prompt: "`by((x) => x.price)`로 호출하면 가격을 비교하는 함수를 반환하는 함수 `by`를 작성하라. 가격이 같을 때 이름을 비교하도록 확장한 코드도 쓰라." },
    { prompt: "큰 배열에서 조건에 맞는 결과를 앞의 세 개만 구하려 한다. 배열의 `map`과 `filter`를 이어서 호출할 때와 제너레이터를 이어서 사용할 때, 처리하는 항목의 수가 어떻게 다른지 쓰라." },
    { prompt: "중복된 항목을 찾을 때, 항목마다 배열의 `includes`로 확인하는 코드와 `Set`으로 확인하는 코드가 있다. 항목이 1,000개에서 10만 개로 늘어나면 두 코드의 연산 횟수가 각각 몇 배가 되는지 계산하라." },
    { prompt: "이진 탐색을 사용할 수 있는 조건을 쓰고, 한 번 비교할 때마다 찾을 범위가 어떻게 바뀌는지 쓰라." },
  ],
  assignment,
});
