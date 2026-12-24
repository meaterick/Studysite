import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-malloc-free";

export default defineLesson({
  id: "c-malloc-free",
  title: "실행 중에 메모리 받기",
  tier: "core",
  requires: ["c-structs"],
  goal: "malloc으로 필요한 만큼 메모리를 받아 확인하고 쓰며, 다 쓴 뒤 정확히 한 번 해제한다.",
  why: "파일의 크기나 입력의 개수는 실행해 보아야 안다. 배열을 크게 잡아 두면 낭비이고 작게 잡으면 넘친다. 실행 중에 필요한 만큼 받으면 둘 다 피할 수 있지만, 돌려주는 일은 프로그램을 쓰는 사람의 몫이 된다.",
  body: md`
### 필요한 만큼 받고 돌려준다

\`malloc(바이트 수)\`는 그만큼의 메모리를 찾아 **시작 주소**를 돌려준다. 받은 자리는 배열처럼 쓰고, 다 쓰면 \`free\`로 돌려준다. 두 함수는 \`<stdlib.h>\`에 있다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 5;                                      // 실행할 때 정해지는 개수
    int *squares = malloc(n * sizeof(*squares));    // int 다섯 칸
    if (squares == NULL) {
        printf("메모리가 모자랍니다\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        squares[i] = i * i;
    }
    printf("%d %d\n", squares[0], squares[4]);
    free(squares);                                  // 돌려준다
    return 0;
}
\`\`\`

\`\`\`output
0 16
\`\`\`

| 순서 | 할 일 | 빠뜨리면 |
| --- | --- | --- |
| 1 | \`개수 * sizeof(*포인터)\`로 크기를 구한다. | 모자란 메모리를 넘어 쓴다. |
| 2 | \`NULL\`인지 확인한다. | 메모리가 없을 때 멈춘다. |
| 3 | 값을 넣고 쓴다. | 받은 자리에는 정해지지 않은 값이 들어 있다. |
| 4 | \`free\`를 **한 번** 부른다. | 쓰지 않는 메모리가 계속 쌓인다. |

0으로 채운 메모리가 필요하면 \`calloc(개수, 한 칸의 크기)\`를 쓴다.

### 변수가 놓이는 곳

[[diagram:c-memory-areas]]

지역 변수는 함수가 끝나면 저절로 사라진다. \`malloc\`으로 받은 메모리는 **힙**에 있어, 함수가 끝나도 \`free\`를 부를 때까지 남는다. 그래서 함수가 만든 결과를 호출한 쪽에 넘길 수 있다.

### 누가 해제할지 정한다

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* text의 복사본을 새 메모리에 만들어 돌려준다. 받은 쪽이 free해야 한다. */
char *copy_text(const char *text) {
    size_t size = strlen(text) + 1;      // 끝 표시까지
    char *copy = malloc(size);
    if (copy != NULL) {
        memcpy(copy, text, size);        // size바이트를 그대로 옮긴다
    }
    return copy;
}

int main(void) {
    char *name = copy_text("mina");
    if (name == NULL) {
        return 1;
    }
    name[0] = 'M';
    printf("%s\n", name);
    free(name);
    return 0;
}
\`\`\`

\`\`\`output
Mina
\`\`\`

새 메모리를 돌려주는 함수는 **받은 쪽이 해제해야 한다**는 것을 주석에 적는다. 정하지 않으면 아무도 해제하지 않거나 두 번 해제한다.

### 돌려주지 않으면

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *data = malloc(4 * sizeof(*data));
    data[0] = 7;
    printf("%d\n", data[0]);
    return 0;                            // free가 없다
}
\`\`\`

\`\`\`output
7
해제하지 않은 메모리가 1곳(16바이트) 있습니다. 할당한 곳은 5번째 줄입니다.
\`\`\`

이렇게 남은 메모리를 **메모리 누수**라고 한다. 프로그램이 끝나면 운영체제가 모두 거두어 가므로 잠깐 실행하는 프로그램에서는 드러나지 않는다. 며칠씩 켜 두는 서버에서는 조금씩 쌓여 결국 메모리가 모자란다. 이 사이트는 끝날 때 남은 메모리를 알려 준다.

:::warn 흔한 오해: malloc(5)는 int 다섯 칸을 준다
단위는 **바이트**다. \`malloc(5)\`는 5바이트이고 \`int\` 하나를 담고 1바이트가 남는다. 언제나 \`개수 * sizeof(*포인터)\`로 적는다. 포인터의 자료형을 바꾸어도 크기가 저절로 맞는다.
:::

:::warn 흔한 오해: free를 부르면 포인터가 NULL이 된다
\`free(data)\`는 메모리만 돌려주고 \`data\`에 든 주소는 그대로 둔다. 그 주소로 읽거나 다시 해제하면 안 된다. 계속 쓰일 변수라면 \`data = NULL;\`을 바로 넣는다. \`free(NULL)\`은 아무 일도 하지 않는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`total`은 받아 둔 메모리의 바이트 수를 셉니다. 출력되는 값을 적으십시오. `int`는 4바이트입니다.",
      code: c`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int total = 0;
    int *a = malloc(6 * sizeof(*a));
    total += 6 * sizeof(*a);
    int *b = a;
    a = malloc(2 * sizeof(*a));
    total += 2 * sizeof(*a);
    free(b);
    total -= 6 * sizeof(*b);
    printf("%d\n", total);
    free(a);
    return 0;
}
`,
      expected: "8",
      explanation: "출력하는 순간에는 24바이트와 8바이트를 받았고, `b`가 가리키는 24바이트를 돌려주었다. `b = a`는 주소를 복사할 뿐 새 메모리를 받지 않는다. `b`가 없었다면 `a`에 새 주소를 넣는 순간 24바이트를 해제할 방법이 없어진다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "지역 배열 `char buffer[100];`을 돌려주는 함수와 `malloc(100)`으로 받은 메모리를 돌려주는 함수를 비교하라. 각각 쓸 수 있는지와 호출한 쪽이 할 일을 쓰라.",
      answer: md`
지역 배열은 함수가 끝나면 자리가 사라지므로, 주소를 돌려주어도 쓸 수 없다.

\`malloc\`으로 받은 메모리는 힙에 있어 함수가 끝나도 남는다. 호출한 쪽은 돌려받은 값이 \`NULL\`인지 확인하고, 다 쓴 뒤 \`free\`를 한 번 불러야 한다. 새 메모리를 받지 않으려면 호출한 쪽이 배열을 만들어 주소와 크기를 넘기는 방법도 있다.
`,
      keyPoints: [
        "지역 배열은 함수가 끝나면 쓸 수 없다고 썼다.",
        "malloc으로 받은 메모리는 해제할 때까지 남는다고 썼다.",
        "호출한 쪽이 NULL을 확인하고 해제한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`double` 100개를 담을 메모리를 받는 문장은?",
      choices: [
        "`double *p = malloc(100);`",
        "`double *p = malloc(sizeof(p) * 100);`",
        "`double *p = malloc(100 * sizeof(*p));`",
        "`double p = malloc(100 * sizeof(double));`",
      ],
      answer: 2,
      explanation: "`sizeof(*p)`는 가리키는 `double`의 크기 8이므로 800바이트를 받는다. `sizeof(p)`는 주소의 크기이고, 100은 바이트 수라 모자란다. 돌려받는 것은 주소이므로 포인터에 담는다.",
    },
    {
      key: "c2",
      question: "`malloc`이 `NULL`을 돌려주는 때는?",
      choices: [
        "요청한 메모리를 줄 수 없을 때",
        "받은 메모리에 0이 들어 있을 때",
        "프로그램이 끝날 때",
        "이미 해제한 메모리를 다시 받을 때",
      ],
      answer: 0,
      explanation: "줄 수 없으면 `NULL`로 알린다. 확인하지 않고 쓰면 그 자리에서 멈춘다. 받은 메모리의 내용과는 관계가 없고, 내용은 정해져 있지 않다.",
    },
    {
      key: "c3",
      question: "`free(p);` 다음에 해도 되는 일은?",
      choices: ["`printf(\"%d\", *p);`", "`free(p);`", "`p[0] = 0;`", "`p = NULL;`"],
      answer: 3,
      explanation: "포인터 변수에 다른 값을 넣는 것은 괜찮다. 나머지는 돌려준 메모리를 읽고, 두 번 해제하고, 쓰는 일이라 모두 오류다.",
    },
    {
      key: "c4",
      question: "`int *a = malloc(40); a = malloc(80);`의 문제는?",
      choices: [
        "두 번째 `malloc`이 언제나 실패한다.",
        "처음 받은 40바이트의 주소를 잃어버려 해제할 수 없다.",
        "처음 받은 메모리가 80바이트로 늘어난다.",
        "컴파일되지 않는다.",
      ],
      answer: 1,
      explanation: "주소를 덮어쓰면 처음 메모리를 가리키는 것이 없어 누수가 된다. 크기를 바꾸려면 `realloc`을 쓰고, 새로 받으려면 먼저 `free(a);`를 부른다.",
    },
    {
      key: "c5",
      question: "함수가 끝난 뒤에도 쓸 수 있는 자리는?",
      choices: [
        "함수 안에서 `malloc`으로 받은 메모리",
        "함수의 매개변수",
        "함수 안의 `int data[10];`",
        "반복문 안에서 선언한 변수",
      ],
      answer: 0,
      explanation: "힙의 메모리는 `free`를 부를 때까지 남는다. 나머지는 모두 함수나 블록이 끝나면 사라지는 지역 변수다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · malloc",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/malloc",
      note: "돌려주는 값과 실패했을 때의 동작",
    },
    {
      title: "Microsoft Learn · free",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/free",
      note: "해제할 수 있는 주소와 주의할 점",
    },
    {
      title: "Beej's Guide to C Programming · Manual Memory Allocation (영문)",
      url: "https://beej.us/guide/bgc/html/split/manual-memory-allocation.html",
      note: "메모리를 받고 돌려주는 방법 (영문)",
    },
  ],
});
