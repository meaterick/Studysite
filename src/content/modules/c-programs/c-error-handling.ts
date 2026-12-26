import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-error-handling";

export default defineLesson({
  id: "c-error-handling",
  title: "오류 처리",
  tier: "core",
  requires: ["c-file-io", "c-malloc-free"],
  goal: "실패한 이유를 구분하는 값을 함수가 반환하게 하고, 오류 메시지는 표준 오류에, 성공 여부는 종료 코드에 나타낸다. 함수의 어느 단계에서 실패해도 연 파일을 닫고 할당받은 메모리를 해제하는 코드를 작성한다.",
  why: "프로그램이 읽으려는 파일이 없거나 파일의 내용이 잘못된 경우는 언제든 생길 수 있다. 무엇이 잘못되었는지 알리고 멈추는 프로그램이라면 사용자가 원인을 고칠 수 있다. 아무 표시 없이 틀린 결과를 출력하는 프로그램이라면 사용자는 그 결과를 맞는 것으로 알고 사용한다. 사람이 화면을 보지 않는 시간에 자동으로 실행되는 프로그램일수록 실패했다는 사실을 분명하게 알려야 한다.",
  body: md`
### 함수마다 실패를 알리는 방법이 다르다

파일을 여는 함수 \`fopen\`은 읽으려는 파일이 없으면 실패한다. C에서는 함수가 실패해도 프로그램이 자동으로 멈추지 않고, 오류 메시지가 자동으로 출력되지도 않는다. 함수는 실패했다는 사실을 주로 반환값으로 알린다. 따라서 함수를 호출한 코드가 반환값을 확인해야 한다.

다음 표는 표준 라이브러리 함수가 실패했을 때 무엇을 확인해야 하는지 정리한 것이다.

| 함수 | 하는 일 | 실패했을 때 |
| --- | --- | --- |
| \`fopen\`, \`malloc\` | 파일 열기, 메모리 할당 | \`NULL\`을 반환한다. |
| \`fgets\` | 한 줄 읽기 | \`NULL\`을 반환한다. 파일의 끝이라 읽을 내용이 없을 때도 같다. |
| \`scanf\`, \`sscanf\`, \`fscanf\` | 형식에 맞추어 값 읽기 | 저장한 값의 개수를 반환하므로, 반환값이 요청한 개수보다 작다. |
| \`strtol\` | 문자열을 정수로 변환 | 변환을 멈춘 위치가 문자열의 시작 위치와 같다. |
| \`fclose\`, \`remove\`, \`rename\` | 파일 닫기, 파일 삭제, 파일 이름 변경 | 0이 아닌 값을 반환한다. |

### 실패한 이유를 구분하는 값을 반환한다

함수가 \`bool\`을 반환하면 호출한 코드는 성공했는지 실패했는지만 알 수 있다. 실패하는 이유가 여러 가지이면 이유마다 정수를 하나씩 정하고 그 정수를 반환한다. 이렇게 실패의 종류를 나타내는 값을 **오류 코드(error code)**라 한다.

오류 코드에는 [[lesson:c-enum-union]]에서 배운 열거형(\`enum\`)으로 이름을 붙인다. 값을 따로 지정하지 않으면 이름을 작성한 순서대로 0, 1, 2, …가 된다. 아래 코드에서는 \`READ_OK\`가 0, \`READ_NO_FILE\`이 1이다.

다음 코드의 \`read_level\`은 파일에서 1~100의 정수 하나를 읽는 함수다. 오류 코드를 반환하고, 읽은 정수는 \`level\`이 가리키는 변수에 저장한다. 코드 아래쪽의 \`// ===== a.txt =====\`는 그다음 줄이 \`a.txt\`의 내용이라는 표시다. \`d.txt\`는 만들지 않았다. 네 파일의 결과가 어떻게 다른지 확인한다.

\`\`\`c-run
#include <stdio.h>

typedef enum { READ_OK, READ_NO_FILE, READ_BAD_NUMBER, READ_OUT_OF_RANGE } ReadResult;

ReadResult read_level(const char *file_name, int *level) {
    FILE *in = fopen(file_name, "r");
    if (in == NULL) {
        return READ_NO_FILE;
    }
    int value;
    int got = fscanf(in, "%d", &value);     // 저장에 성공한 값의 개수
    fclose(in);                             // 값을 검사하기 전에 파일을 닫는다
    if (got != 1) {
        return READ_BAD_NUMBER;
    }
    if (value < 1 || value > 100) {
        return READ_OUT_OF_RANGE;
    }
    *level = value;                         // 검사를 모두 통과했을 때만 저장한다
    return READ_OK;
}

int main(void) {
    const char *names[] = {"a.txt", "b.txt", "c.txt", "d.txt"};
    const char *messages[] = {"성공", "파일이 없음", "숫자가 아님", "범위를 벗어남"};
    for (int i = 0; i < 4; i++) {
        int level = 1;
        ReadResult result = read_level(names[i], &level);
        printf("%s: %s, level = %d\n", names[i], messages[result], level);
    }
    return 0;
}
// ===== a.txt =====
42
// ===== b.txt =====
high
// ===== c.txt =====
500
\`\`\`

\`\`\`output
a.txt: 성공, level = 42
b.txt: 숫자가 아님, level = 1
c.txt: 범위를 벗어남, level = 1
d.txt: 파일이 없음, level = 1
\`\`\`

파일마다 \`read_level\`이 어느 검사에서 끝났는지 비교하면 다음과 같다.

| 파일 | 끝난 이유 | 반환값 |
| --- | --- | --- |
| \`a.txt\` | 42는 모든 검사를 통과한다. | \`READ_OK\`(0) |
| \`b.txt\` | \`high\`는 정수로 읽을 수 없어 \`got\`이 0이다. | \`READ_BAD_NUMBER\`(2) |
| \`c.txt\` | 500은 100보다 크다. | \`READ_OUT_OF_RANGE\`(3) |
| \`d.txt\` | 파일이 없어 \`in\`이 \`NULL\`이다. | \`READ_NO_FILE\`(1) |

\`messages[result]\`는 반환값을 배열의 인덱스로 사용해 메시지를 선택한다. 그래서 \`messages\`의 순서는 열거형의 순서와 같아야 한다.

실패한 세 경우에는 \`level\`이 모두 1이다. \`read_level\`은 검사를 모두 통과했을 때만 \`*level\`에 값을 저장하므로, 호출하기 전에 대입한 1이 그대로 남는다. 호출한 코드는 이 값을 기본값으로 사용할 수 있다.

\`read_level\`은 메시지를 출력하지 않는다. 같은 실패라도 어떤 프로그램은 기본값으로 계속 실행하고, 어떤 프로그램은 메시지를 출력하고 끝내야 한다. 실패를 어떻게 처리할지는 함수를 호출한 코드가 정한다.

### 표준 오류와 종료 코드로 실패를 알린다

터미널에서 \`app > result.txt\`로 실행하면 \`printf\`로 출력한 내용이 화면에 표시되지 않고 \`result.txt\`에 저장된다. 오류 메시지까지 \`printf\`로 출력하면 메시지가 결과 파일에 섞이고, 사용자는 화면에서 오류를 볼 수 없다. 이 문제를 피하려고 오류는 다음 방법으로 알린다.

- **표준 오류(standard error)**: 오류 메시지를 출력하는 대상이며, 코드에서는 \`stderr\`로 나타낸다. \`printf\`가 출력하는 표준 출력(\`stdout\`)과 별개이므로, \`>\`로 결과를 파일에 저장해도 표준 오류의 내용은 화면에 표시된다.
- **종료 코드(exit code)**: 프로그램이 끝날 때 운영체제에 전달하는 정수이며, \`main\`의 반환값이 종료 코드가 된다. 0은 정상 종료, 0이 아닌 값은 실패를 뜻한다. 이 프로그램을 실행한 다른 프로그램은 종료 코드로 성공 여부를 확인한다.

다음 코드는 없는 파일을 열고, 실패한 이유를 표준 오류에 출력한 뒤 종료 코드 1로 끝난다. 처음 나오는 표기는 세 가지다.

- \`fprintf(stderr, …)\`: \`fprintf\`의 첫 인자에 파일 대신 \`stderr\`를 전달하면 표준 오류에 출력한다.
- \`errno\`: 표준 라이브러리 함수가 실패했을 때 그 이유를 번호로 저장하는 정수다. \`<errno.h>\`를 포함해야 사용할 수 있다.
- \`strerror(errno)\`: \`errno\`의 번호를 사람이 읽을 수 있는 문자열로 변환해 반환한다. \`<string.h>\`에 선언되어 있다.

\`\`\`c-run
#include <errno.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    FILE *in = fopen("nothing.txt", "r");
    if (in == NULL) {
        fprintf(stderr, "nothing.txt: %s\n", strerror(errno));
        return 1;
    }
    fclose(in);
    return 0;
}
\`\`\`

\`\`\`output
nothing.txt: No such file or directory
종료 코드: 1
\`\`\`

\`fopen\`은 실패하면서 \`errno\`에 파일이 없다는 뜻의 번호를 저장했다. \`strerror\`는 이 번호를 \`No such file or directory\`(그런 파일이나 폴더가 없음)라는 문자열로 변환했다. 이어서 \`return 1;\`로 \`main\`이 끝났으므로 종료 코드는 1이다. 이 사이트의 결과 화면은 표준 출력과 표준 오류를 함께 표시하고, 종료 코드가 0이 아니면 마지막 줄에 표시한다.

### 어느 단계에서 실패해도 정리한다

파일을 복사하는 함수는 원본 파일, 복사본 파일, 읽은 내용을 저장할 메모리를 차례로 준비한다. 함수를 끝내기 전에는 연 파일을 닫고 할당받은 메모리를 해제해야 하며, 이 작업을 여기서는 정리라 한다. 어느 단계에서 실패했는지에 따라 정리할 대상이 다르다.

| 실패한 단계 | 정리할 대상 |
| --- | --- |
| 원본 파일 열기 | 없음 |
| 복사본 파일 열기 | 원본 파일 |
| 메모리 할당 | 원본 파일, 복사본 파일 |
| 내용 복사 | 원본 파일, 복사본 파일, 메모리 |

실패할 수 있는 곳마다 정리 코드를 따로 작성하면 같은 코드가 반복되고 일부를 빠뜨리기 쉽다. 빠뜨리면 파일이 열린 채로 남거나 메모리 누수가 생긴다. 그래서 정리 코드는 함수의 끝에 한 번만 작성하고, 실패하면 그 위치로 이동한다.

이동할 때는 **goto 문(goto statement)**을 사용한다. \`done:\`처럼 이름 뒤에 콜론을 붙이면 코드의 그 위치에 이름이 붙는데, 이 이름을 **레이블(label)**이라 한다. \`goto done;\`은 같은 함수 안의 \`done:\`으로 이동해 그다음 문장부터 실행하라는 뜻이다. 사이에 있는 문장은 실행하지 않는다.

다음 코드의 \`copy_file\`은 파일 \`from\`의 내용을 파일 \`to\`에 복사한다. 이진 파일도 바이트를 그대로 복사하도록 \`"rb"\`와 \`"wb"\`로 연다. 처음 나오는 함수는 다음과 같다.

- \`fread(buffer, 1, 4096, in)\`: \`in\`에서 1바이트씩 최대 4096개를 읽어 \`buffer\`에 저장하고, 읽은 개수를 반환한다. 더 읽을 내용이 없으면 0을 반환한다.
- \`fwrite(buffer, 1, n, out)\`: \`buffer\`의 앞에서부터 1바이트씩 \`n\`개를 \`out\`에 쓰고, 쓴 개수를 반환한다. 반환값이 \`n\`과 다르면 실패한 것이다.
- \`ferror(in)\`: \`in\`을 읽는 도중에 오류가 있었으면 0이 아닌 값을 반환한다. \`fread\`는 읽기에 실패했을 때도 0을 반환할 수 있으므로, 파일의 끝과 구분하려면 이 함수로 확인한다.

원본 파일이 있을 때와 없을 때의 반환값을 비교한다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

/* 성공하면 0, 실패하면 -1을 반환한다 */
int copy_file(const char *from, const char *to) {
    int result = -1;
    FILE *in = NULL, *out = NULL;           // 아직 준비하지 않은 것은 NULL로 둔다
    char *buffer = NULL;

    in = fopen(from, "rb");
    if (in == NULL) goto done;
    out = fopen(to, "wb");
    if (out == NULL) goto done;
    buffer = malloc(4096);
    if (buffer == NULL) goto done;

    size_t n;
    while ((n = fread(buffer, 1, 4096, in)) > 0) {      // n에 대입한 뒤 0과 비교한다
        if (fwrite(buffer, 1, n, out) != n) goto done;
    }
    if (ferror(in)) goto done;
    result = 0;                             // 모든 단계에 성공했을 때만 실행된다

done:
    free(buffer);                           // free(NULL)은 아무 동작도 하지 않는다
    if (out != NULL && fclose(out) != 0) result = -1;
    if (in != NULL) fclose(in);
    return result;
}

int main(void) {
    printf("%d\n", copy_file("memo.txt", "copy.txt"));
    printf("%d\n", copy_file("missing.txt", "copy2.txt"));
    return 0;
}
// ===== memo.txt =====
hello
\`\`\`

\`\`\`output
0
-1
\`\`\`

첫째 줄의 0은 모든 단계에 성공해 \`result = 0;\`까지 실행했다는 뜻이다. 둘째 호출에서는 \`missing.txt\`가 없어 첫 \`goto done;\`에서 바로 이동했다. \`result = 0;\`을 실행하지 않았으므로 처음에 대입한 -1을 반환했다.

두 호출은 같은 정리 코드를 실행한다. 준비한 것만 정리할 수 있는 이유는 세 변수를 \`NULL\`로 초기화했기 때문이다. \`if (out != NULL && …)\`는 \`out\`이 \`NULL\`이면 오른쪽의 \`fclose\`를 호출하지 않는다. 초기화하지 않으면 변수에 남아 있던 임의의 값을 주소로 사용하게 된다.

쓰기용 파일은 \`fclose\`의 반환값도 확인한다. \`fwrite\`로 쓴 내용은 메모리에 모였다가 나중에 저장 장치로 옮겨질 수 있다. \`fclose\`는 아직 옮기지 않은 내용을 옮긴 뒤 파일을 닫는다. 저장 장치의 공간이 부족하다는 오류는 이때 처음 드러날 수 있다.

\`goto\`로 여러 위치를 오가면 실행 순서를 파악하기 어렵다. 이 예처럼 **함수 아래쪽의 정리 코드로 이동할 때만** 사용한다.

:::warn 흔한 오해: 오류가 나면 어디서든 exit(1)을 호출하면 된다
\`exit(1)\`은 종료 코드 1로 프로그램 전체를 끝내는 함수다. 함수 안에서 \`exit\`을 호출하면 호출한 코드가 입력을 다시 받거나 다른 파일을 열 기회가 없다. 함수는 실패를 반환값으로 알리고, 프로그램을 끝낼지는 \`main\`이 정한다.
:::

:::warn 흔한 오해: errno가 0이 아니면 방금 호출한 함수가 실패한 것이다
성공한 함수는 \`errno\`를 0으로 되돌리지 않으므로, 전에 실패한 함수가 저장한 번호가 남아 있을 수 있다. 성공한 함수가 \`errno\`의 값을 바꾸는 경우도 있다. 반환값으로 실패를 확인한 **직후에만** \`errno\`를 읽는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`open_part`는 파일을 여는 함수를 대신하는 연습용 함수입니다. 둘째 인자 `ok`가 1이면 성공, 0이면 실패로 처리합니다. `ok ? \"open\" : \"fail\"`은 `ok`가 0이 아니면 `\"open\"`, 0이면 `\"fail\"`이라는 뜻입니다. `build(0)`을 호출하면 A는 열리고 B는 열리지 않습니다. 출력되는 줄을 순서대로 모두 입력하십시오.",
      code: c`
#include <stdio.h>

int open_part(const char *name, int ok) {
    printf("%s %s\n", name, ok ? "open" : "fail");
    return ok;
}

int build(int b_ok) {
    int result = -1, a = 0, b = 0;
    a = open_part("A", 1);
    if (!a) goto done;
    b = open_part("B", b_ok);
    if (!b) goto done;
    result = 0;
done:
    if (b) printf("B close\n");
    if (a) printf("A close\n");
    return result;
}

int main(void) {
    printf("%d\n", build(0));
    return 0;
}
`,
      expected: "A open\nB fail\nA close\n-1",
      explanation: "A는 `open_part(\"A\", 1)`이므로 열리고, B는 `b_ok`가 0이므로 열리지 않는다. 이때 `goto done;`으로 이동하므로 `result = 0;`은 실행되지 않고 `result`는 -1 그대로다. `done:` 다음의 정리 코드에서 `b`는 0이므로 `B close`를 출력하지 않고, `a`는 1이므로 `A close`를 출력한다. 마지막 줄은 `main`이 출력한 반환값 -1이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "파일을 읽는 함수가 실패했을 때, 오류 메시지를 직접 출력하지 않고 오류의 종류를 나타내는 값을 반환하도록 만들었다. 이 방법의 장점 두 가지와, 함수를 호출하는 코드가 반드시 해야 하는 일 한 가지를 쓰라.",
      answer: md`
첫째, 호출하는 코드가 상황에 맞는 처리 방법을 선택할 수 있다. 예를 들어 설정 파일이 없으면 기본값으로 계속 실행하고, 꼭 필요한 자료 파일이 없으면 메시지를 출력하고 끝낼 수 있다.

둘째, 같은 함수를 여러 프로그램에서 다시 사용할 수 있고 시험하기도 쉽다. 화면이 없는 장치에서 실행되는 프로그램이나 창을 표시하는 프로그램에서도 반환값은 똑같이 확인할 수 있다. 시험할 때는 반환값이 기대한 값과 같은지 비교하면 된다.

그 대신 호출하는 코드는 반환값을 **반드시 확인**해야 한다. 확인하지 않으면 실패했다는 사실을 모르는 채 잘못된 값으로 계속 실행하게 된다.
`,
      keyPoints: [
        "호출하는 코드가 상황에 맞는 처리 방법을 선택할 수 있다고 썼다.",
        "여러 프로그램에서 다시 사용할 수 있거나 시험하기 쉽다고 썼다.",
        "호출하는 코드가 반환값을 확인해야 한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "터미널에서 `app data.txt > result.txt`로 실행하면 `app`의 표준 출력이 `result.txt`에 저장된다. 오류 메시지가 `result.txt`에 섞이지 않게 하는 방법은?",
      choices: ["메시지를 표준 오류(`stderr`)에 출력한다.", "메시지 앞에 줄바꿈을 추가한다.", "`printf` 대신 `puts`로 출력한다.", "종료 코드를 0으로 한다."],
      answer: 0,
      explanation: "`>`는 표준 출력만 파일에 저장한다. 표준 오류는 표준 출력과 별개이므로 `fprintf(stderr, …)`로 출력한 메시지는 `result.txt`에 저장되지 않고 화면에 표시된다. 줄바꿈을 추가해도 메시지는 여전히 표준 출력으로 나간다. `puts`도 `printf`처럼 표준 출력에 출력한다. 종료 코드는 성공 여부를 알리는 정수이며, 메시지를 출력하는 대상을 바꾸지 않는다.",
    },
    {
      key: "c2",
      question: "어떤 함수가 파일 두 개를 열어 FILE 포인터를 `in`과 `out`에 저장하고, 할당받은 메모리의 주소를 `buffer`에 저장한다. 어느 단계에서든 실패하면 함수 끝의 정리 코드로 이동한다. 세 변수를 처음에 `NULL`로 초기화하는 이유는?",
      choices: [
        "`fopen`의 반환값은 `NULL`인 변수에만 대입할 수 있어서",
        "변수가 메모리를 적게 사용하기 때문에",
        "아직 준비하지 않은 것을 정리하려다 잘못된 주소를 사용하지 않게 하려고",
        "`goto`가 `NULL`인 변수의 정리를 자동으로 생략해서",
      ],
      answer: 2,
      explanation: "두 번째 파일을 여는 데 실패하면 `buffer`에는 아직 할당받은 주소가 없다. `NULL`로 초기화해 두면 `free(NULL)`은 아무 동작도 하지 않고, 파일은 `NULL`인지 비교해 제외할 수 있다. 초기화하지 않으면 변수에 남아 있던 임의의 값을 주소로 사용해 잘못된 메모리를 해제한다.\n\n반환값은 변수에 어떤 값이 있든 대입할 수 있고, `NULL`을 대입해도 변수의 크기는 같다. `goto`는 실행할 위치만 바꾸며 변수의 값을 확인하지 않는다.",
    },
    {
      key: "c3",
      question: "`errno`의 값을 읽어야 하는 시점은?",
      choices: [
        "프로그램을 시작한 직후",
        "반환값으로 실패를 확인한 직후",
        "함수를 호출할 때마다, 성공 여부와 관계없이",
        "프로그램을 끝내기 직전에 한 번",
      ],
      answer: 1,
      explanation: "실패한 함수가 `errno`에 번호를 저장한 뒤에 다른 함수를 호출하면 값이 바뀔 수 있다. 그래서 실패를 확인한 직후에 읽는다. 프로그램을 시작한 직후에는 아직 실패한 함수가 없다. 성공한 함수는 `errno`를 0으로 되돌리지 않으므로, 성공 여부와 관계없이 읽으면 전에 저장된 번호를 이번 실패로 잘못 판정한다. 끝내기 직전에는 그사이에 호출한 다른 함수가 값을 바꾸었을 수 있다.",
    },
    {
      key: "c4",
      question: "파일에 결과를 저장하는 함수가 `fclose`의 반환값까지 확인하는 이유는?",
      choices: [
        "파일의 이름을 다시 확인하려고",
        "닫지 않은 파일의 수를 세려고",
        "닫은 파일에 다시 쓰려고",
        "메모리에 모아 둔 내용을 저장 장치로 옮기다 실패한 것이 이때 드러날 수 있어서",
      ],
      answer: 3,
      explanation: "`fprintf`가 성공해도 출력한 내용은 아직 메모리에 있을 수 있다. `fclose`가 이 내용을 저장 장치로 옮길 때 공간이 부족하면 `fclose`가 실패한다. 반환값을 확인하지 않으면 저장되지 않았는데도 저장했다고 알리게 된다. `fclose`의 반환값은 닫기에 성공했는지만 나타내므로 파일의 이름이나 닫지 않은 파일의 수는 알 수 없다. 닫은 파일에는 다시 쓸 수 없다.",
    },
    {
      key: "c5",
      question: "함수 `load_config`는 설정 파일을 읽으며, 여러 프로그램이 이 함수를 함께 사용한다. 설정 파일이 없을 때 이 함수가 할 일로 알맞은 것은?",
      choices: [
        "`exit(1)`을 호출해 프로그램을 끝낸다.",
        "파일이 없음을 나타내는 값을 반환한다.",
        "메시지를 출력하고, 빈 설정과 함께 성공을 나타내는 값을 반환한다.",
        "파일이 생길 때까지 반복해서 연다.",
      ],
      answer: 1,
      explanation: "설정 파일이 없을 때 기본값을 사용할지 프로그램을 끝낼지는 프로그램마다 다르다. 함수가 오류의 종류를 반환하면 호출한 코드가 알맞은 처리를 선택할 수 있다. `exit(1)`은 호출한 코드가 선택할 기회 없이 프로그램 전체를 끝낸다. 성공을 나타내는 값을 반환하면 호출한 코드는 문제가 있었다는 사실을 알 수 없다. 파일이 생길 때까지 반복하면 파일이 생기지 않는 한 프로그램이 끝나지 않는다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · errno 상수",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/errno-constants",
      note: "errno의 값과 뜻",
    },
    {
      title: "SEI CERT C · ERR33-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/ERR33-C.+Detect+and+handle+standard+library+errors",
      note: "표준 함수마다 실패를 알리는 값 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Exiting a Program (영문)",
      url: "https://beej.us/guide/bgc/html/split/exiting-a-program.html",
      note: "종료 코드와 exit (영문)",
    },
  ],
});
