import { defineModule, md } from "../../kit";
import assignment from "./assignment";
import cachePerformance from "./c-cache-performance";
import debuggingTests from "./c-debugging-tests";
import errorHandling from "./c-error-handling";
import fileIo from "./c-file-io";
import headersFiles from "./c-headers-files";
import preprocessorBits from "./c-preprocessor-bits";
import undefinedBehavior from "./c-undefined-behavior";

export default defineModule({
  slug: "c-programs",
  track: "c",
  order: 6,
  title: "프로그램 만들기",
  summary: "프로그램의 코드를 여러 파일로 나누고, 자료를 파일에 저장하고 다시 읽는다. 오류를 처리하고 테스트로 확인하는 방법, 비트 단위의 계산을 배운다. C 표준이 결과를 정하지 않은 잘못된 코드와, 메모리를 읽는 순서가 실행 속도에 주는 영향도 다룬다.",
  anchor: md`
가계부 프로그램을 만든다고 하자. 사용자가 입력한 지출을 추가하고, 종류별 합계를 구하고, 종료하기 전에 파일에 저장하는 프로그램이다. 코드가 300줄을 넘자 한 파일에서 고칠 곳을 찾기 어려워졌다. 어느 날은 저장 파일의 내용이 잘못되었는데도, 프로그램이 오류를 알리지 않고 빈 목록만 보여 주었다.

이 프로그램을 계속 고쳐 쓰려면 세 가지를 정해야 한다. 코드를 파일로 어떻게 나눌 것인가? 잘못된 자료를 사용자에게 어떻게 알릴 것인가? 한 곳을 고친 뒤 다른 기능이 그대로 동작하는지 어떻게 확인할 것인가?
`,
  objectives: [
    "프로그램을 헤더 파일과 소스 파일로 나누고, 다른 파일이 사용할 함수와 한 파일에서만 사용할 함수를 구분한다.",
    "파일을 한 줄씩 읽어 형식이 잘못된 줄을 찾아내고, 목적에 맞는 모드로 열어 저장한다.",
    "실패한 이유를 구분해 반환하고, 함수가 어느 위치에서 끝나도 파일을 닫고 메모리를 해제한다.",
    "조건의 결과가 바뀌는 경곗값을 선택해 입력과 예상 결과의 표로 테스트를 만들고, 실패한 입력을 줄여 원인을 찾는다.",
    "작은 프로그램을 여러 파일로 나누어 설계하고 완성한다.",
  ],
  checkpoint: "한 파일로 된 프로그램을 헤더 파일과 소스 파일로 나누고, 파일을 읽을 때 생기는 실패를 네 가지로 구분하며, 경곗값을 확인하는 테스트를 만들 수 있다.",
  lessons: [headersFiles, fileIo, errorHandling, debuggingTests, preprocessorBits, undefinedBehavior, cachePerformance],
  assignment,
  recall: [
    { prompt: "헤더 파일에 작성해도 되는 것과 작성하면 안 되는 것을 두 가지씩 쓰라. 함수의 정의를 헤더에 작성하면 어느 단계에서 어떤 오류가 발생하는지도 쓰라." },
    { prompt: "파일을 `\"r\"`, `\"w\"`, `\"a\"` 모드로 열 때, 파일이 이미 있는 경우와 없는 경우에 각각 어떻게 동작하는지 쓰라." },
    { prompt: "정상 결과는 표준 출력에, 오류 메시지는 표준 오류에 출력하는 이유를 쓰라. 프로그램의 종료 코드는 어디에 쓰이는지도 쓰라." },
    { prompt: "`score >= 60`이면 합격으로 판정하는 함수를 테스트하려고 한다. 어떤 값을 입력할지 선택하고, 그 값으로 어떤 실수를 찾아낼 수 있는지 쓰라." },
    { prompt: "한 함수에서 파일을 열고 메모리를 할당하는 것처럼 자원을 여러 개 사용할 때, 정리하는 코드를 한곳에 모으는 방법을 쓰라. 포인터를 처음에 `NULL`로 초기화하는 이유도 쓰라." },
  ],
});
