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
  summary: "코드를 여러 파일로 나누고 파일에 자료를 저장한다. 오류를 처리하고 테스트하는 방법과 비트 연산, 정의되지 않은 동작, 캐시를 배운다.",
  anchor: md`
가계부 프로그램을 만든다. 명령을 받아 지출을 더하고, 종류마다 합계를 내고, 끄기 전에 파일에 저장한다. 코드가 300줄을 넘자 한 파일에서 고칠 곳을 찾기 어려워졌고, 저장 파일이 망가졌을 때 프로그램이 조용히 빈 목록을 보여 주었다.

파일을 어떻게 나누고, 잘못된 자료를 어떻게 알리고, 고친 뒤 다른 곳이 망가지지 않았는지 어떻게 확인할까?
`,
  objectives: [
    "프로그램을 헤더와 소스 파일로 나누고, 다른 파일에 보일 것과 감출 것을 정한다.",
    "파일을 한 줄씩 읽어 검사하고, 목적에 맞는 모드로 저장한다.",
    "실패한 까닭을 구분해 돌려주고, 어느 길로 끝나도 파일과 메모리를 정리한다.",
    "경계값을 골라 표로 된 테스트를 만들고, 실패한 경우를 줄여 원인을 찾는다.",
    "작은 프로그램을 여러 파일로 설계하고 완성한다.",
  ],
  checkpoint: "한 파일로 된 프로그램을 헤더와 소스로 나누고, 파일 읽기의 실패를 네 가지로 구분하며, 경계값 테스트를 만들 수 있다.",
  lessons: [headersFiles, fileIo, errorHandling, debuggingTests, preprocessorBits, undefinedBehavior, cachePerformance],
  assignment,
  recall: [
    { prompt: "헤더에 적어도 되는 것과 적으면 안 되는 것을 두 가지씩 쓰고, 정의를 헤더에 두면 어느 단계에서 무슨 오류가 나는지 쓰라." },
    { prompt: "`\"r\"`, `\"w\"`, `\"a\"` 모드가 파일이 있을 때와 없을 때 각각 어떻게 동작하는지 쓰라." },
    { prompt: "표준 출력과 표준 오류를 나누는 까닭, 종료 코드가 쓰이는 곳을 쓰라." },
    { prompt: "`score >= 60`이면 합격인 함수를 시험할 값을 고르고, 그 값이 드러내는 실수를 쓰라." },
    { prompt: "자원을 여러 개 얻는 함수에서 정리 코드를 한곳에 모으는 방법과, 처음에 `NULL`을 넣어 두는 까닭을 쓰라." },
  ],
});
