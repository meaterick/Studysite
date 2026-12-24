import { defineModule, md } from "../../kit";
import cAddressPointer from "./c-address-pointer";
import cPointerArray from "./c-pointer-array";
import cOutParameters from "./c-out-parameters";
import cFunctionPointers from "./c-function-pointers";
import cDoublePointers from "./c-double-pointers";

export default defineModule({
  slug: "c-pointers",
  track: "c",
  order: 3,
  title: "포인터",
  summary: "변수의 주소를 담고 따라가는 방법을 그림과 코드로 확인합니다. 배열과 문자열을 포인터로 훑고, 여러 값을 돌려주는 함수를 만들며, 가리키는 곳이 없는 포인터를 가려내는 습관을 들입니다.",
  anchor: md`
\`parse_time("09:30", hour, minute)\`를 불렀더니 프로그램이 멈췄다. 함수는 주소를 기다리는데 정해지지 않은 값을 넘긴 것이다. 이 모듈은 주소가 무엇을 가리키는지 그림으로 따라가고, 함수가 결과를 쓸 자리를 안전하게 넘기는 방법을 다룬다.
`,
  objectives: [
    "&와 *로 변수의 주소를 얻고 그 자리의 값을 읽고 바꾼다.",
    "NULL, 초기화하지 않은 포인터, 사라진 변수를 가리키는 포인터를 구별한다.",
    "포인터 덧셈으로 배열과 문자열을 훑고 끝을 넘지 않는다.",
    "성공 여부를 돌려주고 결과는 넘겨받은 자리에 쓰는 함수를 만든다.",
    "비교 함수를 qsort에 넘기고, 실행 인자 argv를 읽는다.",
  ],
  checkpoint: "‘이름=값’ 한 줄을 나누어 두 자리에 쓰고, 틀린 줄이면 아무것도 바꾸지 않는 함수를 만들었다.",
  lessons: [cAddressPointer, cPointerArray, cOutParameters, cFunctionPointers, cDoublePointers],
  recall: [
    { prompt: "p, *p, &p가 각각 무엇인지 변수 a와 포인터 p를 상자로 그려 설명한다." },
    { prompt: "쓰면 안 되는 포인터 세 가지와 생기는 까닭을 적는다." },
    { prompt: "int 배열에서 p + 1이 주소를 얼마나 옮기는지, 끝 다음 자리를 어디에 쓰는지 설명한다." },
    { prompt: "함수로 결과 두 개와 성공 여부를 돌려주는 선언과 부르는 코드를 적는다." },
    { prompt: "함수의 매개변수에 적은 int a[]와 지역 변수 int a[10]의 차이를 말한다." },
  ],
});
