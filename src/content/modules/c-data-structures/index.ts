import { defineModule, md } from "../../kit";
import cStackQueue from "./c-stack-queue";
import cRecursion from "./c-recursion";
import cSorting from "./c-sorting";
import cBinarySearch from "./c-binary-search";
import cHashTable from "./c-hash-table";
import cBinarySearchTree from "./c-binary-search-tree";

export default defineModule({
  slug: "c-data-structures",
  track: "c",
  order: 5,
  title: "자료구조와 알고리즘",
  summary: "값을 담는 방법과 찾고 정렬하는 방법을 직접 만들고, 자료가 많아질 때의 차이를 비교한다.",
  anchor: md`
회원 100만 명의 이름과 전화번호가 있다. 이름 하나를 찾는 데 앞에서부터 비교하면 최대 100만 번, 정렬해 두고 반씩 줄이면 20번, 해시 테이블에 담으면 한두 번 비교한다.

컴퓨터를 바꾸어서 얻을 수 있는 차이가 아니다. **어떻게 담아 두었는지**가 만드는 차이다. 이 모듈에서는 자주 쓰는 구조를 직접 만들고, 언제 무엇을 고를지 비교 횟수로 따져 본다.
`,
  objectives: [
    "스택과 원형 큐를 배열로 만들고 알맞은 곳에 쓴다.",
    "갈라지는 문제를 재귀 함수로 풀고 끝나는 조건을 확인한다.",
    "정렬 방법의 비교 횟수를 견주고 qsort로 구조체를 정렬한다.",
    "이분 탐색의 경계를 옳게 다룬다.",
    "해시 테이블을 만들어 글로 값을 찾는다.",
  ],
  checkpoint: "주어진 문제에서 자주 하는 일(넣기, 찾기, 순서대로 훑기)을 보고 알맞은 자료구조를 고르고, 그 구조를 메모리 오류 없이 만들 수 있다.",
  lessons: [cStackQueue, cRecursion, cSorting, cBinarySearch, cHashTable, cBinarySearchTree],
  recall: [
    { prompt: "원형 큐에서 다음 값이 들어갈 칸과, 꺼낸 뒤의 head를 구하는 식을 쓰라." },
    { prompt: "재귀 함수에 반드시 있어야 하는 두 가지를 쓰고, 하나라도 없을 때 생기는 일을 적으라." },
    { prompt: "선택 정렬과 병합 정렬에서 값의 수가 10배가 될 때 비교 횟수가 약 몇 배가 되는지 쓰라." },
    { prompt: "범위를 [lo, hi)로 정한 이분 탐색의 코드를 보지 않고 쓰라." },
    { prompt: "해시 테이블에서 글로 값을 찾는 단계를 순서대로 쓰라." },
  ],
});
