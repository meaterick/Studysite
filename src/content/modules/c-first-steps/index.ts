import { defineModule, md } from "../../kit";
import cCompileRun from "./c-compile-run";
import cVariablesTypes from "./c-variables-types";
import cOperatorsConversions from "./c-operators-conversions";
import cControlFlow from "./c-control-flow";
import cFunctionsScope from "./c-functions-scope";
import cScanfInput from "./c-scanf-input";

export default defineModule({
  slug: "c-first-steps",
  track: "c",
  order: 1,
  title: "C 시작하기",
  summary: "C 언어로 코드를 작성해 실행하고 오류를 고치는 방법부터 배워, 입력받은 값을 계산해 결과를 출력하는 작은 프로그램을 완성한다.",
  anchor: md`
화씨온도를 섭씨온도로 바꾸는 프로그램이 어떤 값을 입력해도 0도를 출력한다. 조회수를 세는 프로그램은 조회수가 약 21억을 넘는 순간 음수를 출력한다. 숫자를 입력해야 하는 프로그램에 \`abc\`를 입력하면 같은 동작을 끝없이 반복한다.

세 문제는 모두 C가 값을 저장하고 계산하고 입력받는 규칙 때문에 생긴다. 이 모듈에서는 그 규칙을 작은 프로그램으로 하나씩 확인하고, 세 문제의 원인을 찾아 고친다.
`,
  objectives: [
    "C 코드가 실행되기까지의 네 단계(전처리·컴파일·링크·실행) 가운데 오류가 난 단계를 구분하고, 오류 메시지의 줄 번호와 설명을 읽어 코드를 고친다.",
    "저장할 값에 맞는 자료형(값의 종류와 범위를 정하는 규칙)과 서식 지정자(`printf`로 출력할 형식을 정하는 표시)를 선택한다. 정수끼리 나눈 결과와 형 변환(값의 자료형을 바꾸는 일)의 결과를 예측한다.",
    "주어진 규칙을 조건문(조건에 따라 실행할 코드를 정하는 문장)과 반복문(같은 코드를 여러 번 실행하는 문장)으로 작성하고, 구간이 바뀌는 값에서 결과가 맞는지 확인한다.",
    "프로그램이 할 일을 함수(이름을 붙여 두고 호출해 실행하는 코드)로 나누어 작성하고, 변수(값을 저장하는 메모리 공간)가 언제 만들어지고 사라지는지 설명한다.",
    "`scanf`(입력을 읽어 변수에 저장하는 함수)의 반환값으로 입력을 바르게 읽었는지 확인하고, 입력이 끝날 때까지 값을 읽는다.",
  ],
  checkpoint: "입력이 끝날 때까지 점수를 읽어 개수·평균·최댓값을 출력하는 프로그램을 작성했다. 숫자가 아닌 값을 입력해도 프로그램이 끝없이 반복하거나 비정상적으로 종료되지 않는다. 실습의 채점 항목을 모두 통과했다.",
  lessons: [cCompileRun, cVariablesTypes, cOperatorsConversions, cControlFlow, cFunctionsScope, cScanfInput],
  recall: [
    { prompt: "C 소스 코드가 실행되기까지 거치는 네 단계를 차례로 쓰고, 단계마다 발견되는 문제의 예를 하나씩 들라." },
    { prompt: "`int`, `long long`, `double`, `char`의 값을 `printf`로 출력할 때 쓰는 서식 지정자를 각각 쓰라. 값의 자료형과 서식 지정자가 맞지 않으면 어떤 문제가 생기는지 설명하라." },
    { prompt: "`5 / 9`, `5 / 9.0`, `-7 / 2`, `-7 % 2`의 결과를 쓰고, 그 값이 나오는 이유를 각각 한 문장으로 설명하라." },
    { prompt: "지역 변수, 전역 변수, `static` 지역 변수가 각각 언제 만들어지고 언제 사라지는지 비교하라." },
    { prompt: "`while (scanf(\"%d\", &x) == 1)`은 정수를 하나씩 읽는 반복문이다. 이 반복이 끝나는 두 가지 경우를 쓰라." },
  ],
});
