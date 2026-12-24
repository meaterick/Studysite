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
  summary: "값을 묶어 새 자료형을 만들고, 필요한 만큼 메모리를 받아 쓰고 돌려준다.",
  anchor: md`
입력이 몇 줄일지 모르는 목록을 받아 보관하는 프로그램이 있다. 배열을 100칸으로 잡으면 101번째 줄에서 넘치고, 100만 칸으로 잡으면 대부분의 실행에서 낭비다.

실행 중에 메모리를 받아 늘리면 둘 다 피할 수 있다. 대신 **얼마나 받았는지, 언제 돌려주는지**를 프로그램이 스스로 관리해야 한다. 이 모듈에서는 그 규칙과, 규칙을 어겼을 때 찾아내는 방법을 배운다.
`,
  objectives: [
    "관련된 값을 구조체로 묶어 배열과 함수에서 다룬다.",
    "malloc과 free로 필요한 만큼 메모리를 받고 한 번 해제한다.",
    "길이와 용량을 가진 늘어나는 배열을 만든다.",
    "연결 리스트에 넣고, 훑고, 지운다.",
    "오류 메시지를 읽어 메모리 오류의 종류와 원인을 찾는다.",
  ],
  checkpoint: "늘어나는 배열과 연결 리스트를 메모리 누수 없이 만들고, 메모리 오류 메시지에서 원인이 되는 줄을 찾을 수 있다.",
  lessons: [cStructs, cMallocFree, cDynamicArray, cLinkedList, cMemoryErrors, cEnumUnion],
  recall: [
    { prompt: "구조체 변수와 구조체의 주소에서 멤버를 읽는 두 가지 방법을 쓰라." },
    { prompt: "malloc으로 int n개를 받는 문장부터 해제까지의 네 단계를 순서대로 쓰라." },
    { prompt: "배열을 한 칸씩 늘릴 때와 두 배씩 늘릴 때의 복사 횟수를 비교하라." },
    { prompt: "연결 리스트의 가운데 노드를 지우는 순서와, 순서를 바꾸면 생기는 오류를 쓰라." },
    { prompt: "메모리 오류 다섯 가지의 이름을 쓰고 각각을 막는 습관을 하나씩 적으라." },
  ],
});
