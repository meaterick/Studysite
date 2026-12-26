import { defineModule, md } from "../../kit";
import cArrays from "./c-arrays";
import cStrings from "./c-strings";
import cStringFunctions from "./c-string-functions";
import cLineInput from "./c-line-input";
import c2dArrays from "./c-2d-arrays";

export default defineModule({
  slug: "c-arrays-strings",
  track: "c",
  order: 2,
  title: "배열과 문자열",
  summary: "같은 종류의 값 여러 개를 한 이름으로 묶어 저장하는 배열과, 문자를 배열에 저장하는 문자열을 다룬다. 문자열을 입력받아 비교하고 이어 붙이며, 정해 둔 저장 공간을 넘지 않게 처리하는 방법을 익힌다.",
  anchor: md`
주소록 프로그램에 새 이름을 입력했더니 다른 사람의 전화번호가 바뀌었다. 이름을 저장할 공간을 10바이트로 정해 두었는데 그보다 긴 이름이 입력되어, 바로 뒤의 메모리에 있던 전화번호가 이름의 뒷부분으로 바뀐 것이다. C는 저장할 내용이 공간보다 긴지 자동으로 검사하지 않는다. 이 모듈에서는 정해 둔 공간 안에서만 값을 읽고 저장하는 방법과, 공간이 모자라거나 입력이 잘못되었을 때 이를 확인하는 방법을 배운다.
`,
  objectives: [
    "배열의 모든 원소를 범위 안에서 차례로 확인하며 합계, 최댓값, 개수를 구한다.",
    "문자열을 저장하는 데 필요한 바이트 수를 계산하고, 널 문자를 만날 때까지 문자를 차례로 확인한다.",
    "strcmp로 문자열을 비교하고, snprintf로 문자열을 만들면서 뒷부분이 잘렸는지 확인한다.",
    "fgets로 한 줄을 읽고 strtol로 정수로 변환하면서 잘못된 입력을 찾아낸다.",
    "2차원 배열에서 한 원소의 주변 원소를 확인할 때 배열의 범위를 벗어나지 않게 한다.",
  ],
  checkpoint: "‘이름 개수’ 형식의 줄을 입력이 끝날 때까지 읽어, 형식이 틀린 줄은 줄 번호를 출력하고 올바른 줄에 있는 개수만 더하는 프로그램을 만들었다.",
  lessons: [cArrays, cStrings, cStringFunctions, cLineInput, c2dArrays],
  recall: [
    { prompt: "원소가 n개인 배열에서 쓸 수 있는 인덱스의 범위를 쓰고, 범위를 벗어난 인덱스를 썼을 때 C가 어떻게 동작하는지 설명한다." },
    { prompt: "\"banana\"를 저장하는 데 필요한 바이트 수와 그 이유를 쓰고, strlen과 sizeof의 차이를 설명한다." },
    { prompt: "strcmp의 결과가 0일 때의 뜻과, 두 문자열이 같은지 확인하는 조건에 == 0을 쓰는 이유를 설명한다." },
    { prompt: "snprintf의 반환값으로 문자열의 뒷부분이 잘렸는지 확인하는 방법을 설명한다." },
    { prompt: "문자열 전체가 정수로 변환되었는지 strtol로 확인할 때 필요한 조건 두 가지를 쓴다." },
  ],
});
