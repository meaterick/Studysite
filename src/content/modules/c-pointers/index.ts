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
  summary: "변수가 저장된 메모리의 위치를 나타내는 번호를 주소라 하고, 주소를 저장하는 변수를 포인터라 한다. 포인터로 배열과 문자열을 처리하고, 함수 하나에서 여러 결과를 전달받는 방법을 배운다.",
  anchor: md`
\`"09:30"\`에서 시와 분을 추출해 두 변수에 저장하는 함수 \`parse_time\`이 있다. 이 함수를 \`parse_time("09:30", hour, minute)\`으로 호출했더니 시와 분이 저장되지 않고 오류가 났다. 함수가 결과를 저장하려면 변수 \`hour\`와 \`minute\`이 메모리의 어디에 있는지 알아야 한다. 그런데 호출한 코드는 변수의 위치가 아니라 변수에 저장된 값을 전달했다.

메모리에서 변수의 위치를 나타내는 번호를 **주소**라 한다. 이 모듈에서는 변수의 이름, 주소, 저장된 값을 구분하고, 함수가 결과를 저장할 변수의 주소를 올바르게 전달하는 방법을 배운다.
`,
  objectives: [
    "&와 *로 변수의 주소를 구하고, 그 주소에 저장된 값을 읽고 바꾼다.",
    "NULL, 초기화하지 않은 포인터, 이미 사라진 변수를 가리키는 포인터를 구별한다.",
    "포인터에 정수를 더해 배열의 원소와 문자열의 문자를 차례로 읽고, 배열의 범위를 벗어나지 않게 한다.",
    "성공 여부는 반환하고, 결과는 전달받은 주소의 변수에 저장하는 함수를 만든다.",
    "두 값의 순서를 정하는 비교 함수를 정렬 함수 qsort에 전달하고, 프로그램을 실행할 때 입력한 인자를 argv에서 읽는다.",
  ],
  checkpoint: "‘이름=값’ 형식의 한 줄을 나누어 이름과 값을 두 변수에 저장하고, 형식이 틀린 줄이면 아무것도 바꾸지 않는 함수를 만들었다.",
  lessons: [cAddressPointer, cPointerArray, cOutParameters, cFunctionPointers, cDoublePointers],
  recall: [
    { prompt: "int a = 5; int *p = &a;일 때 a와 p의 이름, 주소, 저장된 값을 표로 나타내고 p, *p, &p가 각각 무엇인지 설명한다." },
    { prompt: "사용하면 안 되는 포인터 세 가지를 쓰고, 각각 어떤 경우에 생기는지 설명한다." },
    { prompt: "int 배열을 가리키는 포인터 p에서 p + 1의 주소가 몇 바이트 커지는지, 마지막 원소의 다음 위치를 어디에 쓰는지 설명한다." },
    { prompt: "결과 두 개와 성공 여부를 전달하는 함수의 선언과 그 함수를 호출하는 코드를 작성한다." },
    { prompt: "함수의 매개변수에 작성한 int a[]와 지역 변수 int a[10]의 차이를 설명한다." },
  ],
});
