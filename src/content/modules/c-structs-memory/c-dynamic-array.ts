import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-dynamic-array";

export default defineLesson({
  id: "c-dynamic-array",
  title: "늘어나는 배열",
  tier: "core",
  requires: ["c-malloc-free"],
  goal: "길이와 용량을 가진 배열을 만들어 모자랄 때 두 배로 늘리고, 두 배로 늘리는 까닭을 복사 횟수로 설명한다.",
  why: "입력이 몇 개일지 모를 때 가장 많이 쓰는 자료구조다. Python의 리스트와 Java의 ArrayList도 안에서 이 방식으로 동작한다.",
  body: md`
### 길이와 용량을 따로 센다

늘어나는 배열은 세 가지를 함께 기억한다. 메모리의 주소, 지금 담긴 개수(**길이**), 받아 둔 칸 수(**용량**)다. 길이가 용량과 같아지면 더 큰 메모리로 옮긴다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    int length;                // 담긴 개수
    int capacity;              // 받아 둔 칸 수
} IntList;

bool list_push(IntList *list, int value) {
    if (list->length == list->capacity) {
        int capacity = list->capacity == 0 ? 4 : list->capacity * 2;
        int *data = realloc(list->data, capacity * sizeof(*data));
        if (data == NULL) {
            return false;      // 원래 메모리는 그대로 남아 있다
        }
        list->data = data;
        list->capacity = capacity;
    }
    list->data[list->length] = value;
    list->length++;
    return true;
}

int main(void) {
    IntList list = {0};        // 빈 목록: 주소 NULL, 길이 0, 용량 0
    for (int i = 0; i < 10; i++) {
        if (!list_push(&list, i * i)) {
            break;
        }
    }
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);
    printf("마지막 값 %d\n", list.data[list.length - 1]);
    free(list.data);
    return 0;
}
\`\`\`

\`\`\`output
길이 10, 용량 16
마지막 값 81
\`\`\`

용량은 4 → 8 → 16으로 두 번 늘었다. \`realloc(주소, 새 크기)\`는 크기를 바꾼 메모리의 주소를 돌려준다. 제자리에서 늘릴 수 없으면 새 자리를 받아 **내용을 복사하고 옛 자리를 해제**한다. 주소가 \`NULL\`이면 \`malloc\`과 같다.

### 왜 두 배인가

한 번에 한 칸씩 늘리면 넣을 때마다 이미 있던 값을 모두 복사할 수 있다. 1,000개를 넣는 동안 복사하는 값의 수를 세면 차이가 크다.

| 늘리는 방법 | 메모리를 새로 받는 횟수 | 복사한 값의 수 |
| --- | --- | --- |
| 한 칸씩 | 1,000 | 499,500 |
| 100칸씩 | 10 | 4,500 |
| 두 배씩 | 11 | 1,023 |

(1칸에서 시작하고 늘릴 때마다 복사한다고 볼 때)

두 배씩 늘리면 복사한 수가 넣은 개수의 두 배를 넘지 않는다. 넣은 개수가 10배가 되면 한 칸씩 늘리는 방법의 복사는 약 100배, 두 배씩 늘리는 방법은 약 10배가 된다. 대신 받아 둔 칸의 절반 가까이가 빌 수 있다.

### 옮겨 간 뒤에는 옛 주소를 쓸 수 없다

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *data = malloc(2 * sizeof(*data));
    data[0] = 1;
    data[1] = 2;
    int *first = &data[0];                          // 원소를 가리켜 둔다
    data = realloc(data, 100 * sizeof(*data));      // 자리가 옮겨질 수 있다
    printf("%d\n", *first);
    free(data);
    return 0;
}
\`\`\`

\`\`\`output
10번째 줄: 이미 해제한 메모리를 읽으려고 했습니다. 5번째 줄에서 할당한 8바이트이고 9번째 줄에서 해제했습니다.
\`\`\`

옮겨지지 않았을 때는 우연히 맞는 값이 나와 더 찾기 어렵다. 늘어날 수 있는 배열에서는 원소의 주소 대신 **번호**를 기억한다. 이 사이트는 \`realloc\`을 부를 때마다 자리를 옮겨 이 실수를 드러낸다.

:::warn 흔한 오해: data = realloc(data, 새 크기);면 충분하다
실패하면 \`realloc\`은 \`NULL\`을 돌려주고 원래 메모리는 그대로 둔다. 바로 \`data\`에 넣으면 원래 주소를 잃어버려 값도 잃고 해제도 할 수 없다. 다른 변수에 받아 확인한 뒤 넣는다.
:::

:::warn 흔한 오해: 용량만큼 값이 들어 있다
용량은 받아 둔 칸 수이고, 쓸 수 있는 값은 0번부터 길이 − 1번까지다. 용량까지 돌면 넣은 적이 없는 값을 읽는다.
:::
`,
  exercises,
  experiment: {
    title: "늘리는 방법에 따른 복사 횟수",
    diagram: "c-array-growth",
    instructions: md`
1. 넣은 값의 수를 500으로 두고 세 방법이 옮긴 값의 수를 적으십시오.
2. 1,000으로 늘려 각 방법이 옮긴 값의 수가 몇 배가 되는지 비교하십시오.
3. **두 배씩**에서 쓰지 않는 칸이 가장 많은 개수를 찾으십시오.
`,
    expected: md`
- 500개에서 1,000개로 늘리면 한 칸씩은 124,750개에서 499,500개로 약 네 배, 두 배씩은 511개에서 1,023개로 약 두 배가 된다. 100칸씩은 1,000개에서 4,500개로 늘어, 한 칸씩보다 훨씬 적지만 늘어나는 속도는 비슷하다.
- 두 배씩은 용량을 막 늘린 520개에서 504칸이 빈다. 빈 칸을 받아 두는 대신 복사를 줄이는 것이다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int capacity = 0, moved = 0;
    for (int length = 0; length < 9; length++) {
        if (length == capacity) {
            capacity = capacity == 0 ? 2 : capacity * 2;
            moved += length;
        }
    }
    printf("%d %d\n", capacity, moved);
    return 0;
}
`,
      expected: "16 14",
      explanation: "용량은 길이가 0, 2, 4, 8일 때 2, 4, 8, 16으로 늘어난다. 늘릴 때마다 이미 있던 0 + 2 + 4 + 8 = 14개를 옮긴다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "늘어나는 배열을 매번 100칸씩 늘리는 방법과 두 배씩 늘리는 방법을, 100만 개를 넣을 때의 복사 횟수로 비교하고 두 배씩 늘리는 방법의 단점을 쓰라.",
      answer: md`
100칸씩 늘리면 만 번 옮기고, 옮길 때마다 0, 100, 200, … 개를 복사한다. 모두 더하면 약 \`10000 * 1000000 / 2\` = 50억 번이다. 두 배씩 늘리면 약 20번 옮기고 복사한 수는 모두 더해 넣은 개수의 두 배, 200만 번을 넘지 않는다.

단점은 빈 칸이다. 용량을 막 늘린 직후에는 받은 메모리의 절반 가까이를 쓰지 않는다. 개수를 미리 알면 처음부터 그만큼 받는 편이 낫다.
`,
      keyPoints: [
        "100칸씩 늘리면 복사 횟수가 개수의 제곱에 비례해 커진다고 썼다.",
        "두 배씩 늘리면 복사 횟수가 개수에 비례한다고 썼다.",
        "쓰지 않는 칸이 생긴다는 단점을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "길이가 5이고 용량이 8인 배열에서 쓸 수 있는 값의 번호는?",
      choices: ["0 ~ 7", "0 ~ 4", "1 ~ 5", "0 ~ 5"],
      answer: 1,
      explanation: "담긴 개수가 5이므로 0번부터 4번까지다. 5~7번 칸은 받아 두었지만 넣은 값이 없다. 다음에 넣는 값은 5번 칸에 들어간다.",
    },
    {
      key: "c2",
      question: "`realloc`이 실패해 `NULL`을 돌려주면 원래 메모리는?",
      choices: [
        "해제된다.",
        "0으로 채워진다.",
        "크기만 줄어든다.",
        "내용과 함께 그대로 남는다.",
      ],
      answer: 3,
      explanation: "실패하면 원래 메모리를 건드리지 않는다. 그래서 결과를 다른 변수에 받아 확인해야 원래 주소를 잃지 않는다.",
    },
    {
      key: "c3",
      question: "`int *p = &list.data[0];`을 저장한 뒤 `list_push`를 불렀다. `p`를 쓰면 안 될 수 있는 까닭은?",
      choices: [
        "배열이 늘어나며 다른 자리로 옮겨 가면 옛 자리는 해제되기 때문이다.",
        "`list_push`가 0번 칸의 값을 지우기 때문이다.",
        "포인터는 한 번만 쓸 수 있기 때문이다.",
        "길이가 늘면 주소가 한 칸씩 밀리기 때문이다.",
      ],
      answer: 0,
      explanation: "용량이 모자라면 `realloc`이 새 자리로 복사하고 옛 자리를 해제한다. 옮기지 않았을 때는 문제가 드러나지 않아 더 위험하다. 번호 0을 기억하면 언제나 맞다.",
    },
    {
      key: "c4",
      question: "넣은 개수가 10배가 될 때 한 칸씩 늘리는 배열의 복사 횟수는 약 몇 배가 되는가?",
      choices: ["10배", "20배", "100배", "변하지 않는다."],
      answer: 2,
      explanation: "0 + 1 + 2 + … 개를 복사하므로 개수의 제곱에 비례한다. 1,000개에서 499,500번이면 10,000개에서는 약 5천만 번이다. 10배가 되는 것은 두 배씩 늘리는 방법이다.",
    },
    {
      key: "c5",
      question: "`IntList list = {0};`으로 시작해도 `realloc(list.data, …)`가 동작하는 까닭은?",
      choices: [
        "`realloc`에 `NULL`을 넘기면 `malloc`과 같은 일을 하기 때문이다.",
        "`{0}`이 메모리를 한 칸 받기 때문이다.",
        "용량이 0이면 `realloc`이 아무 일도 하지 않기 때문이다.",
        "전역 변수에 자리가 있기 때문이다.",
      ],
      answer: 0,
      explanation: "`{0}`은 포인터를 `NULL`로, 두 정수를 0으로 채운다. `NULL`을 받은 `realloc`은 새 메모리를 받아 돌려주므로 처음 넣을 때를 따로 다루지 않아도 된다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · realloc",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/realloc",
      note: "자리를 옮기는 경우와 실패했을 때의 동작",
    },
    {
      title: "Open Data Structures (영문)",
      url: "https://opendatastructures.org/",
      note: "배열로 만든 목록의 복사 횟수를 계산하는 무료 교재 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Manual Memory Allocation (영문)",
      url: "https://beej.us/guide/bgc/html/split/manual-memory-allocation.html",
      note: "realloc으로 줄 단위 입력을 읽는 예 (영문)",
    },
  ],
});
