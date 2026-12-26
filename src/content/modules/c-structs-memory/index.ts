import { defineModule, md } from "../../kit";
import cStructs from "./c-structs";
import cMallocFree from "./c-malloc-free";
import cDynamicArray from "./c-dynamic-array";
import cLinkedList from "./c-linked-list";
import cMemoryErrors from "./c-memory-errors";
import cEnumUnion from "./c-enum-union";

export default defineModule({
  slug: "c-structs-memory",
  track: "c",
  order: 4,
  title: "구조체와 동적 메모리",
  summary: "이름과 점수처럼 관련된 값을 하나로 묶는 자료형을 만든다. 프로그램이 실행되는 중에 필요한 크기의 메모리를 요청해 사용하고, 사용을 마치면 반납하는 방법을 배운다.",
  anchor: md`
몇 줄이 입력될지 모르는 목록을 저장하는 프로그램이 있다. 배열의 원소 수를 100개로 정하면 101번째 줄을 저장할 수 없다. 100만 개로 정하면 실행할 때마다 대부분의 공간을 쓰지 않아 메모리를 낭비한다.

프로그램이 실행되는 중에 필요한 만큼 메모리를 요청하고 부족할 때 늘리면 두 문제를 모두 피할 수 있다. 대신 **얼마나 요청했는지, 언제 반납하는지**를 코드로 직접 관리해야 한다. 이 모듈에서는 메모리를 요청하고 반납하는 규칙과, 규칙을 어겼을 때 생기는 오류를 찾는 방법을 배운다.
`,
  objectives: [
    "관련된 값을 구조체로 묶고, 구조체를 배열에 저장하거나 함수에 전달한다.",
    "malloc으로 필요한 크기의 메모리를 할당받고, 사용을 마치면 free로 한 번만 해제한다.",
    "저장된 원소 수(길이)와 저장할 수 있는 원소 수(용량)를 관리하며 크기가 늘어나는 배열을 만든다.",
    "각 값에 다음 값의 주소를 함께 저장하는 연결 리스트를 만들고, 값을 추가하고, 차례로 읽고, 삭제한다.",
    "오류 메시지를 읽고 메모리 오류의 종류와 원인을 찾는다.",
  ],
  checkpoint: "늘어나는 배열과 연결 리스트를 메모리 누수 없이 만들고, 메모리 오류 메시지에서 원인이 되는 줄을 찾을 수 있다.",
  lessons: [cStructs, cMallocFree, cDynamicArray, cLinkedList, cMemoryErrors, cEnumUnion],
  recall: [
    { prompt: "구조체 변수에서 멤버를 읽는 방법과 구조체를 가리키는 포인터에서 멤버를 읽는 방법을 각각 쓰라." },
    { prompt: "malloc으로 int n개를 저장할 메모리를 할당받는 문장부터 해제하는 문장까지 네 단계를 순서대로 쓰라." },
    { prompt: "배열의 용량을 1개씩 늘릴 때와 두 배씩 늘릴 때, 기존 원소를 복사하는 횟수를 비교하라." },
    { prompt: "연결 리스트의 중간에 있는 노드를 삭제하는 순서를 쓰고, 순서를 바꾸면 어떤 오류가 생기는지 설명하라." },
    { prompt: "메모리 오류 다섯 가지의 이름을 쓰고, 각 오류를 예방하는 방법을 하나씩 쓰라." },
  ],
});
