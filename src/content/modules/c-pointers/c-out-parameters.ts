import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-out-parameters";

export default defineLesson({
  id: "c-out-parameters",
  title: "함수로 여러 값 돌려주기",
  tier: "core",
  requires: ["c-pointer-array"],
  goal: "결과를 쓸 자리의 주소를 받아 여러 값을 돌려주고, 성공했는지를 반환값으로 알리는 함수를 만든다.",
  why: "C의 함수는 값을 하나만 돌려준다. scanf는 몇 개를 읽었는지를 돌려주고, 읽은 값은 넘겨받은 자리에 쓴다. 이 방식을 익히면 여러 값을 돌려주면서 실패도 놓치지 않는 함수를 만들 수 있다.",
  body: md`
### 결과를 쓸 자리를 받는다

나눗셈의 몫과 나머지를 함께 돌려주려면 \`return\` 하나로는 모자란다. 결과를 쓸 변수의 **주소를 매개변수로** 받아 그 자리에 쓴다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>

bool divide(int a, int b, int *quotient, int *remainder) {
    if (b == 0) {
        return false;                  // 결과를 쓰지 않고 실패를 알린다
    }
    *quotient = a / b;
    *remainder = a % b;
    return true;
}

int main(void) {
    int q, r;                          // 결과를 받을 자리를 만든다
    if (divide(17, 5, &q, &r)) {       // 주소를 넘긴다
        printf("몫 %d, 나머지 %d\n", q, r);
    }
    if (!divide(17, 0, &q, &r)) {
        printf("0으로 나눌 수 없습니다\n");
    }
    return 0;
}
\`\`\`

\`\`\`output
몫 3, 나머지 2
0으로 나눌 수 없습니다
\`\`\`

반환값과 결과를 나누어 두면 **모든 정수가 옳은 결과**인 함수에서도 실패를 알릴 수 있다. 결과로 −1을 돌려주는 방식은 −1이 옳은 답일 때 구별할 수 없다.

### 지킬 약속을 정한다

주소를 받는 함수는 다음 세 가지를 정해 두고, 부르는 쪽이 알 수 있게 적는다.

| 약속 | 이 레슨에서 쓰는 방식 |
| --- | --- |
| 실패하면 결과 자리에 무엇이 남는가 | **건드리지 않는다**. 모든 검사를 끝낸 뒤에 쓴다. |
| 어느 매개변수가 입력이고 어느 것이 결과인가 | 읽기만 하는 주소에는 \`const\`를 붙인다. |
| \`NULL\`을 넘겨도 되는가 | 된다고 적은 것만 허용하고, 쓰기 전에 확인한다. |

글로 적힌 시각을 시와 분으로 나누는 아래 함수는 지역 변수에 먼저 읽고, 옳다는 것을 확인한 뒤에 한꺼번에 쓴다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>

/* "HH:MM"을 읽는다. 옳으면 true와 함께 *hour, *minute에 쓰고, 아니면 아무것도 쓰지 않는다. */
bool parse_time(const char *text, int *hour, int *minute) {
    int h, m;
    char extra;
    if (sscanf(text, "%d:%d%c", &h, &m, &extra) != 2) {
        return false;
    }
    if (h < 0 || h > 23 || m < 0 || m > 59) {
        return false;
    }
    *hour = h;
    *minute = m;
    return true;
}

int main(void) {
    const char *samples[] = {"09:30", "24:00", "9시"};
    for (int i = 0; i < 3; i++) {
        int h = -1, m = -1;
        bool ok = parse_time(samples[i], &h, &m);
        printf("%s → %d (%d, %d)\n", samples[i], ok, h, m);
    }
    return 0;
}
\`\`\`

\`\`\`output
09:30 → 1 (9, 30)
24:00 → 0 (-1, -1)
9시 → 0 (-1, -1)
\`\`\`

실패한 두 줄에서 −1이 그대로 남았다. 읽는 도중에 바로 \`*hour\`에 쓰면, 실패했는데도 24가 남아 부르는 쪽이 옳은 값으로 여길 수 있다.

### 배열은 이미 주소다

배열을 받는 매개변수는 포인터이므로 결과 배열을 채우는 함수에는 \`&\`를 붙이지 않는다. 대신 **몇 칸까지 써도 되는지**를 함께 받는다.

\`\`\`c-run
#include <stdio.h>

/* values에서 짝수만 out에 옮긴다. out에는 최대 capacity개를 쓰고, 쓴 개수를 돌려준다. */
int copy_even(const int values[], int n, int out[], int capacity) {
    int count = 0;
    for (int i = 0; i < n && count < capacity; i++) {
        if (values[i] % 2 == 0) {
            out[count] = values[i];
            count++;
        }
    }
    return count;
}

int main(void) {
    int numbers[] = {3, 8, 5, 12, 4, 10};
    int even[3];
    int count = copy_even(numbers, 6, even, 3);
    for (int i = 0; i < count; i++) {
        printf("%d ", even[i]);
    }
    printf("(%d개)\n", count);
    return 0;
}
\`\`\`

\`\`\`output
8 12 4 (3개)
\`\`\`

:::warn 흔한 오해: 매개변수가 int *이면 int *를 선언해 넘긴다
\`int *q; divide(17, 5, q, …);\`는 컴파일되지만 \`q\`가 가리키는 자리가 없다. 필요한 것은 결과가 들어갈 \`int\`이고, 그 주소를 넘긴다. \`int q; divide(17, 5, &q, …);\`라고 쓴다.
:::

:::warn 흔한 오해: 반환값은 확인하지 않아도 된다
\`parse_time(text, &h, &m);\`만 적고 \`h\`를 쓰면, 실패했을 때 초기화하지 않은 값으로 계산한다. 성공했을 때만 결과를 쓴다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 글을 줄바꿈까지 그대로 적으십시오.",
      code: c`
#include <stdbool.h>
#include <stdio.h>

bool half(int n, int *out) {
    if (n % 2 != 0) {
        return false;
    }
    *out = n / 2;
    return true;
}

int main(void) {
    int value = 40;
    while (half(value, &value)) {
        printf("%d\n", value);
    }
    printf("끝 %d\n", value);
    return 0;
}
`,
      expected: "20\n10\n5\n끝 5",
      explanation: "넘겨받은 값 `n`은 복사본이고 결과는 `value`의 자리에 쓴다. 40 → 20 → 10 → 5까지 바뀌고, 5는 홀수라 `false`가 나와 반복이 끝난다. 실패할 때는 쓰지 않으므로 5가 남는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "나이를 읽는 함수가 실패하면 −1을 돌려주는 방식과, 성공 여부를 돌려주고 나이는 주소로 쓰는 방식을 비교하라. 기온을 읽는 함수라면 어느 쪽을 쓸지 까닭과 함께 쓰라.",
      answer: md`
나이는 음수가 될 수 없으므로 −1을 "읽지 못함"으로 정해도 구별할 수 있고, 부르는 코드가 짧다. 다만 부르는 쪽이 −1을 확인하지 않으면 그대로 계산에 쓰인다.

기온은 −1도가 옳은 값이라 구별할 수 없다. \`bool read_temperature(const char *text, int *out)\`처럼 성공했는지를 반환값으로 알리고 결과는 주소로 쓰는 방식을 고른다. 실패했을 때는 \`*out\`을 바꾸지 않는다고 정해 둔다.
`,
      keyPoints: [
        "−1이 옳은 값이 될 수 있는지로 두 방식을 비교했다.",
        "기온에는 성공 여부와 결과를 나누는 방식을 골랐다.",
        "실패했을 때 결과 자리를 어떻게 하는지 정했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`bool divide(int a, int b, int *q, int *r)`를 옳게 부른 것은?",
      choices: [
        "`int *q, *r; divide(7, 2, q, r);`",
        "`int q, r; divide(7, 2, &q, &r);`",
        "`int q, r; divide(7, 2, q, r);`",
        "`int q, r; divide(7, 2, *q, *r);`",
      ],
      answer: 1,
      explanation: "결과가 들어갈 `int`를 만들고 주소를 넘긴다. 첫 번째는 가리키는 자리가 없는 포인터를 넘기고, 세 번째는 정해지지 않은 값을 넘긴다. `*q`는 포인터가 아닌 변수에 쓸 수 없다.",
    },
    {
      key: "c2",
      question: "실패하면 결과 자리를 건드리지 않는 함수를 만드는 방법은?",
      choices: [
        "시작할 때 결과 자리에 0을 쓴다.",
        "결과 자리에 바로 쓰고, 틀리면 원래 값으로 되돌린다.",
        "결과 자리를 `const`로 받는다.",
        "지역 변수에 읽어 모두 확인한 뒤 결과 자리에 쓴다.",
      ],
      answer: 3,
      explanation: "확인이 끝나기 전에는 넘겨받은 자리에 쓰지 않는다. 0을 먼저 쓰면 실패했을 때도 값이 바뀐다. `const`로 받으면 결과를 쓸 수 없다.",
    },
    {
      key: "c3",
      question: "`int length(const char *text)`에서 `const`가 알려 주는 것은?",
      choices: [
        "`text`가 가리키는 글을 이 함수가 바꾸지 않는다.",
        "`text`에 언제나 같은 주소를 넘겨야 한다.",
        "`text`가 `NULL`이 아니다.",
        "글의 길이가 정해져 있다.",
      ],
      answer: 0,
      explanation: "`const char *`는 가리키는 글자를 이 포인터로는 바꾸지 않겠다는 약속이다. 어기는 코드는 컴파일되지 않는다. 주소가 `NULL`인지는 알려 주지 않으므로 필요하면 확인한다.",
    },
    {
      key: "c4",
      question: "모든 정수가 옳은 결과인 함수에서 실패를 알리기에 알맞은 방식은?",
      choices: [
        "실패하면 0을 돌려준다.",
        "실패하면 −1을 돌려준다.",
        "성공했는지를 돌려주고 결과는 넘겨받은 주소에 쓴다.",
        "실패하면 가장 큰 정수를 돌려준다.",
      ],
      answer: 2,
      explanation: "0, −1, 가장 큰 정수가 모두 옳은 결과일 수 있으므로 값으로는 실패를 구별할 수 없다. 성공 여부와 결과를 나누면 겹치지 않는다.",
    },
    {
      key: "c5",
      question: "`int copy_even(const int values[], int n, int out[], int capacity)`에 `capacity`가 필요한 까닭은?",
      choices: [
        "`values`의 길이를 확인하려고",
        "`out`이 몇 칸인지 함수가 알 수 없어서",
        "`out`에 0을 채우려고",
        "짝수의 개수를 미리 알려 주려고",
      ],
      answer: 1,
      explanation: "함수는 `out`의 첫 칸 주소만 받으므로 몇 칸까지 써도 되는지 모른다. 크기를 받지 않으면 짝수가 많을 때 배열을 넘는다. `n`은 `values`의 개수다.",
    },
  ],
  references: [
    {
      title: "SEI CERT · ERR33-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/ERR33-C.+Detect+and+handle+standard+library+errors",
      note: "함수가 알린 실패를 확인하는 규칙 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Pointers (영문)",
      url: "https://beej.us/guide/bgc/html/split/pointers.html",
      note: "함수에 주소를 넘기는 예 (영문)",
    },
    {
      title: "Microsoft Learn · C 함수",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c",
      note: "매개변수와 반환값의 규칙",
    },
  ],
});
