import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-error-handling";

export default defineLesson({
  id: "c-error-handling",
  title: "오류 처리",
  tier: "core",
  requires: ["c-file-io", "c-malloc-free"],
  goal: "실패한 까닭을 구분해 돌려주고, 표준 오류와 종료 코드로 알리며, 어느 길로 끝나도 파일과 메모리를 정리한다.",
  why: "파일이 없거나 자료가 틀리는 일은 늘 생긴다. 이때 무엇이 잘못되었는지 알려 주고 멈추는 프로그램과, 틀린 결과를 조용히 내놓는 프로그램은 쓰임이 전혀 다르다. 자동으로 실행되는 프로그램일수록 실패를 분명하게 알려야 한다.",
  body: md`
### 실패를 알리는 방법이 함수마다 다르다

C에는 오류가 났을 때 알아서 멈추거나 위로 알려 주는 기능이 없다. 부른 쪽이 반환값을 확인해야 한다.

| 함수 | 실패했을 때 |
| --- | --- |
| \`fopen\`, \`malloc\`, \`fgets\` | \`NULL\`을 돌려준다. |
| \`scanf\`, \`sscanf\`, \`fscanf\` | 읽은 개수가 기대한 것보다 적다. |
| \`strtol\` | 끝 위치가 처음에서 움직이지 않는다. |
| \`fclose\`, \`remove\`, \`rename\` | 0이 아닌 값을 돌려준다. |

### 까닭을 구분해 돌려준다

\`bool\`은 실패했다는 사실만 알린다. 까닭이 여럿이면 정수에 이름을 붙인 \`enum\`을 돌려준다. 적은 차례대로 0, 1, 2, …의 값을 갖는다.

\`\`\`c-run
#include <stdio.h>

typedef enum { READ_OK, READ_NO_FILE, READ_BAD_NUMBER, READ_OUT_OF_RANGE } ReadResult;

ReadResult read_level(const char *file_name, int *level) {
    FILE *in = fopen(file_name, "r");
    if (in == NULL) {
        return READ_NO_FILE;
    }
    int value;
    int got = fscanf(in, "%d", &value);
    fclose(in);                             // 확인하기 전에 먼저 닫는다
    if (got != 1) {
        return READ_BAD_NUMBER;
    }
    if (value < 1 || value > 100) {
        return READ_OUT_OF_RANGE;
    }
    *level = value;                         // 모두 확인한 뒤에만 쓴다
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

실패하면 \`*level\`을 건드리지 않으므로 미리 넣어 둔 값이 그대로 남는다. 함수는 메시지를 출력하지 않는다. 어떻게 알릴지는 부른 쪽이 정한다.

### 표준 오류와 종료 코드로 알린다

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

- **표준 오류**(\`stderr\`): 결과(\`stdout\`)와 따로 나가는 통로다. \`app > result.txt\`로 결과를 파일에 담아도 오류는 화면에 남는다.
- **종료 코드**: \`main\`이 돌려준 값이다. 0은 성공, 나머지는 실패를 뜻한다. 이 프로그램을 부른 다른 프로그램이 확인한다.
- **\`errno\`**: 라이브러리 함수가 실패한 까닭을 적어 두는 정수다. \`strerror\`가 읽을 수 있는 글로 바꾼다.

### 어느 길로 끝나도 정리한다

파일 두 개와 메모리를 쓰는 함수는 중간에 실패할 곳이 여럿이다. 실패한 곳마다 정리 코드를 적으면 하나씩 빠뜨리기 쉽다. 정리하는 곳을 함수의 끝에 한 번만 적고 \`goto\`로 건너뛴다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

/* 성공하면 0, 실패하면 -1 */
int copy_file(const char *from, const char *to) {
    int result = -1;
    FILE *in = NULL, *out = NULL;           // 아직 얻지 못한 것은 NULL
    char *buffer = NULL;

    in = fopen(from, "rb");
    if (in == NULL) goto done;
    out = fopen(to, "wb");
    if (out == NULL) goto done;
    buffer = malloc(4096);
    if (buffer == NULL) goto done;

    size_t n;
    while ((n = fread(buffer, 1, 4096, in)) > 0) {
        if (fwrite(buffer, 1, n, out) != n) goto done;
    }
    result = 0;

done:
    free(buffer);                           // free(NULL)은 아무 일도 하지 않는다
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

쓴 파일은 \`fclose\`까지 확인한다. 모아 둔 글을 이때 옮기므로 디스크가 가득 찬 오류가 여기서 드러날 수 있다. \`goto\`는 이렇게 **아래의 정리 코드로 건너뛸 때**만 쓴다.

:::warn 흔한 오해: 오류가 나면 어디서든 exit(1)을 부르면 된다
\`exit\`은 프로그램 전체를 끝낸다. 부른 쪽이 다시 묻거나 다른 파일을 시도할 수 없다. 함수는 실패를 돌려주고, 끝낼지는 \`main\`이 정한다.
:::

:::warn 흔한 오해: errno가 0이 아니면 방금 부른 함수가 실패했다
성공한 함수도 \`errno\`를 바꿀 수 있고, 성공했다고 0으로 되돌리지도 않는다. 반환값으로 실패를 확인한 **바로 뒤에만** 읽는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "B를 여는 데 실패하는 경우입니다. 출력되는 줄을 모두 적으십시오.",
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
      explanation: "B를 열지 못해 `done`으로 건너뛰므로 `result`는 -1 그대로다. 정리 코드는 연 것만 닫는다. `b`가 0이므로 B는 지나가고 A만 닫는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "파일을 읽는 함수가 오류 메시지를 직접 출력하지 않고 오류의 종류를 돌려주면 좋은 점을 두 가지 쓰고, 부르는 쪽이 해야 하는 일을 쓰라.",
      answer: md`
첫째, 부르는 쪽이 상황에 맞게 처리할 수 있다. 설정 파일이 없으면 기본값으로 계속하고, 꼭 필요한 파일이 없으면 멈추는 식이다. 둘째, 같은 함수를 화면이 없는 프로그램이나 창을 띄우는 프로그램에서도 쓸 수 있고, 오류의 종류를 값으로 비교해 시험하기도 쉽다.

그 대신 부르는 쪽은 반환값을 **반드시 확인**해야 한다. 확인하지 않으면 오류가 있었다는 사실이 사라진다.
`,
      keyPoints: [
        "부르는 쪽이 처리 방법을 고를 수 있다고 썼다.",
        "여러 곳에서 다시 쓰거나 시험하기 쉽다고 썼다.",
        "부르는 쪽이 반환값을 확인해야 한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`app data.txt > result.txt`로 실행했다. 오류 메시지가 `result.txt`에 섞이지 않게 하려면?",
      choices: ["메시지를 표준 오류(`stderr`)에 쓴다.", "메시지 앞에 줄바꿈을 넣는다.", "`printf` 대신 `puts`를 쓴다.", "종료 코드를 0으로 한다."],
      answer: 0,
      explanation: "`>`는 표준 출력만 파일로 보낸다. `puts`도 표준 출력에 쓰므로 함께 섞인다. 종료 코드는 글이 나가는 곳과 관계가 없다.",
    },
    {
      key: "c2",
      question: "정리 코드로 건너뛰는 함수에서 `in`, `out`, `buffer`를 처음에 `NULL`로 두는 까닭은?",
      choices: [
        "`fopen`이 `NULL`인 변수에만 값을 넣을 수 있어서",
        "메모리를 덜 쓰기 때문에",
        "아직 얻지 못한 것을 정리하려다 잘못된 주소를 쓰지 않게 하려고",
        "`goto`가 `NULL`인 변수만 건너뛰어서",
      ],
      answer: 2,
      explanation: "두 번째 파일을 열다 실패하면 `buffer`에는 아직 아무것도 없다. 값을 정해 두지 않으면 정리 코드가 엉뚱한 주소를 해제한다.",
    },
    {
      key: "c3",
      question: "`errno`를 읽기에 알맞은 때는?",
      choices: [
        "프로그램을 시작하자마자",
        "반환값으로 실패를 확인한 바로 뒤",
        "함수를 부를 때마다, 성공했는지와 관계없이",
        "프로그램을 끝내기 직전에 한 번",
      ],
      answer: 1,
      explanation: "다른 함수를 부르면 값이 바뀔 수 있어 바로 읽어야 한다. 성공한 뒤의 `errno`에는 예전 값이 남아 있을 수 있어 실패의 근거가 되지 못한다.",
    },
    {
      key: "c4",
      question: "파일에 저장하는 함수가 `fclose`의 반환값까지 확인하는 까닭은?",
      choices: [
        "파일의 이름을 다시 확인하려고",
        "닫지 않은 파일의 수를 세려고",
        "닫은 뒤에 다시 쓰려고",
        "남은 글을 옮기다 실패한 것이 이때 드러날 수 있어서",
      ],
      answer: 3,
      explanation: "`fprintf`가 성공해도 글은 메모리에 모여 있을 수 있다. 디스크가 가득 차면 옮기는 순간에 실패한다. 확인하지 않으면 저장되지 않았는데 저장했다고 알리게 된다.",
    },
    {
      key: "c5",
      question: "여러 프로그램이 함께 쓸 `load_config` 함수에서 파일이 없을 때 알맞은 처리는?",
      choices: [
        "`exit(1)`로 프로그램을 끝낸다.",
        "파일이 없음을 나타내는 값을 돌려준다.",
        "메시지를 출력하고 빈 설정을 성공으로 돌려준다.",
        "파일이 생길 때까지 반복해서 연다.",
      ],
      answer: 1,
      explanation: "없을 때 기본값을 쓸지, 멈출지는 프로그램마다 다르다. 성공으로 돌려주면 부르는 쪽이 문제가 있었는지 알 수 없다.",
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
