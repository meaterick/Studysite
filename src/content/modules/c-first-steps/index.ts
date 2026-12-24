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
  summary: "컴파일 과정과 오류를 읽는 법, 자료형과 연산, 조건과 반복, 함수, 입력을 익혀 작은 프로그램을 완성한다.",
  anchor: md`
화씨를 섭씨로 바꾸는 프로그램이 언제나 0도를 출력한다. 조회수를 세는 프로그램은 21억을 넘는 순간 음수를 보여 준다. 숫자를 입력하는 칸에 글자를 넣으면 프로그램이 끝나지 않는다. 자료형과 연산, 입력의 규칙으로 세 문제의 원인을 찾아 고친다.
`,
  objectives: [
    "오류를 알린 단계(전처리·컴파일·링크·실행)를 구분하고, 줄 번호와 안내를 읽어 고친다.",
    "값에 맞는 자료형과 printf 서식을 고르고, 정수 나눗셈과 형 변환의 결과를 예측한다.",
    "조건문과 반복문으로 규칙을 옮기고, 경계의 값에서 맞는지 확인한다.",
    "일을 함수로 나누고, 변수가 언제 생기고 사라지는지 설명한다.",
    "scanf의 반환값으로 입력이 맞는지 확인하고, 입력이 끝날 때까지 읽는다.",
  ],
  checkpoint: "점수를 끝까지 읽어 개수·평균·최댓값을 출력하고, 잘못된 입력에서도 멈추지 않는 프로그램을 작성해 실습 항목을 모두 통과했다.",
  lessons: [cCompileRun, cVariablesTypes, cOperatorsConversions, cControlFlow, cFunctionsScope, cScanfInput],
  recall: [
    { prompt: "소스 코드가 실행되기까지의 네 단계를 쓰고, 단계마다 드러나는 문제를 하나씩 들라." },
    { prompt: "`int`, `long long`, `double`, `char`에 맞는 `printf` 서식을 쓰고, 서식이 다르면 무슨 일이 생기는지 설명하라." },
    { prompt: "`5 / 9`, `5 / 9.0`, `-7 / 2`, `-7 % 2`의 결과를 쓰고 까닭을 한 줄씩 설명하라." },
    { prompt: "지역 변수, 전역 변수, `static` 지역 변수가 언제 생기고 사라지는지 비교하라." },
    { prompt: "`while (scanf(\"%d\", &x) == 1)`이 끝나는 두 가지 경우를 쓰라." },
  ],
});
