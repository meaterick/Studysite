import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-memory-errors";

export default defineLesson({
  id: "c-memory-errors",
  title: "메모리 오류 찾기",
  tier: "core",
  requires: ["c-malloc-free", "c-pointer-array"],
  goal: "오류 메시지에서 할당·해제·사용한 줄을 읽어 메모리 오류의 종류를 가려내고, 원인이 되는 줄을 고친다.",
  why: "메모리 오류는 실수한 줄이 아니라 한참 뒤의 엉뚱한 줄에서 드러나곤 한다. 큰 프로그램의 심각한 보안 결함 가운데 많은 수가 이 오류에서 나온다. 종류를 알면 어디를 봐야 할지 빨리 정할 수 있다.",
  body: md`
### 다섯 가지 오류

| 오류 | 무엇을 했는가 | 보통의 환경에서 보이는 모습 | 막는 습관 |
| --- | --- | --- | --- |
| 범위 초과 | 받은 크기를 넘어 읽거나 썼다. | 다른 값이 바뀌거나, 나중에 \`free\`에서 멈춘다. | \`개수 * sizeof(*p)\`, 문자열은 + 1 |
| 해제 뒤 사용 | \`free\`한 메모리를 읽거나 썼다. | 한동안 맞는 값이 나오다가 갑자기 달라진다. | 해제한 뒤 \`NULL\`을 넣는다. |
| 두 번 해제 | 같은 메모리를 두 번 \`free\`했다. | 그 자리나 나중의 \`malloc\`에서 멈춘다. | 해제할 곳을 한 곳으로 정한다. |
| 누수 | \`free\`를 빠뜨렸다. | 오래 실행하면 메모리가 계속 늘어난다. | 함수를 빠져나가는 모든 길을 확인한다. |
| 초기화 안 됨 | 값을 넣기 전에 읽었다. | 실행할 때마다 결과가 다르다. | 받은 직후 채우거나 \`calloc\`을 쓴다. |

### 메시지에서 세 줄을 찾는다

이 사이트의 메시지에는 **사용한 줄, 할당한 줄, 해제한 줄**이 나온다. 고칠 곳은 대개 사용한 줄이 아니라 나머지 두 줄 가운데 하나다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    const char *text = "hello";
    char *copy = malloc(strlen(text));      // 끝 표시 자리가 없다
    strcpy(copy, text);
    printf("%s\n", copy);
    free(copy);
    return 0;
}
\`\`\`

\`\`\`output
8번째 줄: strcpy에 필요한 공간은 6바이트인데 7번째 줄에서 할당한 메모리의 크기는 5바이트입니다.
\`\`\`

멈춘 곳은 8번째 줄이지만 원인은 7번째 줄의 크기다. \`strlen(text) + 1\`로 고친다.

### 빠져나가는 길마다 확인한다

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

/* limit 이하인 값의 평균. 없으면 0 */
int average_below(const int values[], int n, int limit) {
    int *kept = malloc(n * sizeof(*kept));
    if (kept == NULL) {
        return 0;
    }
    int count = 0, sum = 0;
    for (int i = 0; i < n; i++) {
        if (values[i] <= limit) {
            kept[count] = values[i];
            count++;
        }
    }
    if (count == 0) {
        return 0;                           // kept를 해제하지 않고 나간다
    }
    for (int i = 0; i < count; i++) {
        sum += kept[i];
    }
    free(kept);
    return sum / count;
}

int main(void) {
    int data[] = {50, 60, 70};
    printf("%d\n", average_below(data, 3, 10));
    return 0;
}
\`\`\`

\`\`\`output
0
해제하지 않은 메모리가 1곳(12바이트) 있습니다. 할당한 곳은 6번째 줄입니다.
\`\`\`

마지막의 \`free\`는 있지만 가운데의 \`return\`으로 나갈 때는 지나지 않는다. \`return\`이 여러 개이면 받아 둔 메모리가 있는지 하나씩 확인한다. 자원이 많으면 끝의 정리 코드 하나로 모으는 방법을 [[lesson:c-error-handling]]에서 다룬다.

### 검사 도구를 켠다

보통의 컴파일에는 이런 검사가 없다. 개발하는 동안에는 도구를 켜 두고, 테스트를 모두 통과시킨 뒤 배포용으로는 끈다.

| 도구 | 켜는 방법 | 찾는 것 |
| --- | --- | --- |
| AddressSanitizer | \`gcc -g -fsanitize=address main.c\` | 범위 초과, 해제 뒤 사용, 두 번 해제, 누수 |
| UndefinedBehaviorSanitizer | \`gcc -g -fsanitize=undefined main.c\` | 정수 넘침, 잘못된 시프트 |
| Valgrind | \`valgrind ./main\` | 다시 컴파일하지 않고 검사한다. 느리지만 초기화 안 된 값도 찾는다. |

도구는 **실행한 길**에서 생긴 오류만 찾는다. 위의 누수는 조건에 맞는 값이 있을 때만 시험하면 나오지 않는다.

:::warn 흔한 오해: 결과가 맞으니 메모리도 옳다
해제한 메모리에도 한동안 옛 값이 남아 있어 맞는 결과가 나올 수 있다. 다른 컴퓨터나 다른 입력에서 갑자기 틀린다. 결과가 맞는지와 별개로 검사 도구를 통과해야 한다.
:::

:::warn 흔한 오해: 오류를 없애려고 free를 지운다
두 번 해제가 나온다고 \`free\`를 지우면 누수로 바뀔 뿐이다. 누가 해제할지 정하고, 그곳에서만 한 번 해제한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "아래 코드는 메모리를 옳게 다룹니다. 출력되는 글을 줄바꿈까지 그대로 적으십시오.",
      code: c`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(3 * sizeof(*a));
    if (a == NULL) {
        return 1;
    }
    for (int i = 0; i < 3; i++) {
        a[i] = i + 1;
    }
    int *b = a;
    b[1] = 20;
    printf("%d\n", a[0] + a[1] + a[2]);
    free(b);
    a = NULL;
    printf("%d\n", a == NULL);
    return 0;
}
`,
      expected: "24\n1",
      explanation: "`b = a`는 같은 메모리를 가리키므로 `b[1] = 20`은 `a[1]`을 바꾼다. 합은 1 + 20 + 3 = 24다. 메모리는 하나뿐이라 `a`와 `b` 가운데 한 번만 해제한다. `free(a)`를 더 부르면 두 번 해제가 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "“12번째 줄: 이미 해제한 메모리를 읽으려고 했습니다. 5번째 줄에서 할당한 16바이트이고 9번째 줄에서 해제했습니다.”라는 메시지를 보고 확인할 줄과 순서를 쓰라.",
      answer: md`
먼저 9번째 줄을 본다. 이 메모리를 정말 여기서 해제해야 하는지, 뒤에서 더 쓰는 코드가 있는지 확인한다. 아직 쓸 것이라면 해제를 12번째 줄 뒤로 옮긴다.

9번째 줄의 해제가 옳다면 12번째 줄에서 옛 주소를 쓰는 까닭을 찾는다. 다른 포인터가 같은 메모리를 가리키고 있거나, \`realloc\`이 자리를 옮긴 뒤 옛 주소를 쓴 것일 수 있다. 5번째 줄은 어떤 메모리인지 알아보는 데 쓴다.
`,
      keyPoints: [
        "해제한 줄이 옳은 때인지 먼저 확인한다고 썼다.",
        "사용한 줄에서 옛 주소를 쓰는 까닭을 찾는다고 썼다.",
        "할당한 줄로 어떤 메모리인지 알아낸다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`char *copy = malloc(strlen(text)); strcpy(copy, text);`의 오류는?",
      choices: ["누수", "해제 뒤 사용", "두 번 해제", "범위 초과"],
      answer: 3,
      explanation: "끝 표시까지 옮기면 받은 크기보다 1바이트를 더 쓴다. 이 두 줄만으로는 해제한 적이 없으므로 나머지 두 오류는 아니다. 크기에 1을 더한다.",
    },
    {
      key: "c2",
      question: "두 포인터 `a`와 `b`가 같은 메모리를 가리킨다. `free(a);` 다음에 할 일로 옳은 것은?",
      choices: [
        "`free(b);`로 `b`도 해제한다.",
        "`b`로는 계속 읽을 수 있다.",
        "두 포인터 모두 쓰지 않는다.",
        "`b`에 새 메모리가 생긴다.",
      ],
      answer: 2,
      explanation: "메모리는 하나이므로 한 번 해제하면 두 주소 모두 쓸 수 없다. `free(b)`는 두 번 해제이고, `*b`는 해제 뒤 사용이다.",
    },
    {
      key: "c3",
      question: "`return`이 세 개인 함수가 시작할 때 `malloc`을 불렀다. 확인할 것은?",
      choices: [
        "마지막 `return` 앞에만 `free`가 있는지",
        "`malloc` 뒤의 모든 `return` 앞에서 해제하는지",
        "`free`가 세 번 넘게 나오는지",
        "첫 번째 `return`이 0을 돌려주는지",
      ],
      answer: 1,
      explanation: "어느 길로 나가도 한 번 해제해야 한다. 마지막에만 있으면 일찍 나갈 때 누수가 생긴다. 해제하는 문장의 수가 아니라 길마다 한 번인지가 중요하다. 메모리를 호출한 쪽에 돌려주는 길은 예외다.",
    },
    {
      key: "c4",
      question: "AddressSanitizer를 켜고 실행했는데 아무 메시지가 없었다. 옳은 해석은?",
      choices: [
        "이번에 실행한 길에서는 찾을 수 있는 오류가 없었다.",
        "프로그램에 메모리 오류가 없다.",
        "배포할 때도 켜 두어야 한다.",
        "모든 입력에서 결과가 옳다.",
      ],
      answer: 0,
      explanation: "검사 도구는 실제로 실행한 코드만 본다. 빈 입력, 아주 긴 입력, 실패하는 경우처럼 다른 길로도 실행해야 한다. 결과가 옳은지는 따로 확인한다.",
    },
    {
      key: "c5",
      question: "해제한 메모리를 읽었는데도 옳은 값이 나왔다. 까닭은?",
      choices: [
        "`free`가 실제로는 해제하지 않았기 때문이다.",
        "컴파일러가 실수를 고쳐 주었기 때문이다.",
        "그 메모리가 아직 다른 용도로 쓰이지 않아 옛 값이 남아 있었기 때문이다.",
        "포인터가 `NULL`로 바뀌었기 때문이다.",
      ],
      answer: 2,
      explanation: "`free`는 내용을 지우지 않는다. 다음 `malloc`이 같은 자리를 받아 쓰면 그때부터 틀린 값이 나온다. 우연히 맞은 결과라 믿을 수 없다.",
    },
  ],
  references: [
    {
      title: "AddressSanitizer · Clang documentation (영문)",
      url: "https://clang.llvm.org/docs/AddressSanitizer.html",
      note: "찾을 수 있는 오류의 목록과 켜는 방법 (영문)",
    },
    {
      title: "The Valgrind Quick Start Guide (영문)",
      url: "https://valgrind.org/docs/manual/quick-start.html",
      note: "메시지를 읽는 방법 (영문)",
    },
    {
      title: "SEI CERT · MEM30-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/MEM30-C.+Do+not+access+freed+memory",
      note: "해제한 메모리를 쓰지 않는 규칙과 예 (영문)",
    },
  ],
});
