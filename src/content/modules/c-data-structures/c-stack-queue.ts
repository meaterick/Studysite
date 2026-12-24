import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-stack-queue";

export default defineLesson({
  id: "c-stack-queue",
  title: "스택과 큐",
  tier: "core",
  requires: ["c-structs"],
  goal: "배열과 번호 몇 개로 스택과 원형 큐를 만들고, 꺼내는 순서를 보고 둘 가운데 알맞은 것을 고른다.",
  why: "편집기의 되돌리기는 가장 최근 일부터, 프린터는 먼저 온 문서부터 처리한다. 두 가지 순서를 정확히 지키는 자료구조가 스택과 큐다. 함수 호출도 스택으로 관리한다.",
  body: md`
### 넣는 곳과 꺼내는 곳

| | 스택(stack) | 큐(queue) |
| --- | --- | --- |
| 꺼내는 순서 | 나중에 넣은 것부터 | 먼저 넣은 것부터 |
| 넣고 꺼내는 곳 | 한쪽 끝 | 뒤에 넣고 앞에서 꺼낸다. |
| 쓰는 곳 | 되돌리기, 괄호 검사, 함수 호출 | 인쇄 대기열, 메시지, 키보드 입력 |

### 스택은 개수 하나로 만든다

배열의 앞에서부터 채우고 담긴 개수를 센다. \`count\`번 칸이 다음에 넣을 자리이고, 마지막에 넣은 값은 \`count - 1\`번에 있다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>

#define MAX 8

typedef struct {
    int data[MAX];
    int count;
} Stack;

bool push(Stack *s, int value) {
    if (s->count == MAX) {
        return false;                 // 꽉 찼다
    }
    s->data[s->count] = value;
    s->count++;
    return true;
}

bool pop(Stack *s, int *value) {
    if (s->count == 0) {
        return false;                 // 비었다
    }
    s->count--;
    *value = s->data[s->count];
    return true;
}

int main(void) {
    Stack s = {0};
    for (int i = 1; i <= 4; i++) {
        push(&s, i * 10);
    }
    int value;
    while (pop(&s, &value)) {
        printf("%d ", value);
    }
    printf("\n");
    return 0;
}
\`\`\`

\`\`\`output
40 30 20 10
\`\`\`

꺼낸 칸의 값을 지울 필요는 없다. 개수에서 빠진 칸은 쓰지 않는 칸이고, 다음 \`push\`가 덮어쓴다. 개수를 미리 알 수 없으면 [[lesson:c-dynamic-array|늘어나는 배열]]로 같은 일을 한다.

### 큐는 끝에서 처음으로 돌아간다

앞에서 꺼낼 때마다 남은 값을 모두 한 칸씩 당기면 느리다. 대신 **앞의 번호**(\`head\`)를 옮긴다. 배열의 끝에 닿으면 \`% MAX\`로 0번으로 돌아가, 앞에서 비운 칸을 다시 쓴다. 이런 큐를 **원형 큐**라고 한다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>

#define MAX 4

typedef struct {
    int data[MAX];
    int head;                                        // 가장 먼저 넣은 값의 칸
    int count;
} Queue;

bool enqueue(Queue *q, int value) {
    if (q->count == MAX) {
        return false;
    }
    q->data[(q->head + q->count) % MAX] = value;     // 마지막 값의 다음 칸
    q->count++;
    return true;
}

bool dequeue(Queue *q, int *value) {
    if (q->count == 0) {
        return false;
    }
    *value = q->data[q->head];
    q->head = (q->head + 1) % MAX;
    q->count--;
    return true;
}

int main(void) {
    Queue q = {0};
    int value;
    for (int i = 1; i <= 4; i++) {
        enqueue(&q, i);
    }
    printf("다섯째 넣기: %d\n", enqueue(&q, 5));    // 꽉 차서 실패한다
    dequeue(&q, &value);
    dequeue(&q, &value);                             // 1과 2를 꺼낸다
    enqueue(&q, 5);
    printf("5는 %d번 칸에 들어갔다\n", (q.head + q.count - 1) % MAX);
    while (dequeue(&q, &value)) {
        printf("%d ", value);
    }
    printf("\n");
    return 0;
}
\`\`\`

\`\`\`output
다섯째 넣기: 0
5는 0번 칸에 들어갔다
3 4 5
\`\`\`

5는 1을 꺼내 비운 0번 칸에 들어갔지만 꺼내는 순서는 여전히 3, 4, 5다. 배열의 순서와 큐의 순서는 다르다.

| 순서 | \`head\` | \`count\` | 배열 |
| --- | --- | --- | --- |
| 1~4를 넣은 뒤 | 0 | 4 | 1 2 3 4 |
| 두 번 꺼낸 뒤 | 2 | 2 | (1) (2) 3 4 |
| 5를 넣은 뒤 | 2 | 3 | 5 (2) 3 4 |

괄호 안의 값은 이미 꺼낸 값이다.

:::warn 흔한 오해: head와 tail이 같으면 큐가 비었다
앞과 뒤의 번호만 두면 **빈 큐와 꽉 찬 큐에서 두 번호가 모두 같다.** 개수를 따로 세거나, 한 칸을 언제나 비워 두어 구별한다. 이 레슨은 개수를 센다.
:::

:::warn 흔한 오해: 비었을 때 pop은 0을 돌려주면 된다
0이 넣은 값인지 비었다는 뜻인지 구별할 수 없다. 성공했는지는 반환값으로, 꺼낸 값은 주소로 받은 곳에 쓴다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int stack[8], count = 0;
    stack[count++] = 5;
    stack[count++] = 6;
    int a = stack[--count];
    stack[count++] = 7;
    stack[count++] = 8;
    int b = stack[--count];
    int c = stack[--count];
    printf("%d %d %d %d\n", a, b, c, count);
    return 0;
}
`,
      expected: "6 8 7 1",
      explanation: "5, 6을 넣고 하나를 꺼내면 6이다. 7, 8을 넣고 두 번 꺼내면 8, 7이다. 5는 아직 남아 있으므로 `count`는 1이다. `stack[count++]`는 넣고 늘리고, `stack[--count]`는 줄이고 꺼낸다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "크기가 4인 원형 큐에 A, B, C, D를 넣고 두 번 꺼낸 뒤 E를 넣는다. head, count와 각 칸의 내용을 단계별로 쓰고, E가 들어갈 칸을 계산하는 식을 쓰라.",
      answer: md`
넣은 뒤에는 \`head\`가 0, \`count\`가 4이고 0~3번 칸에 A, B, C, D가 있다. 두 번 꺼내면 \`head\`는 2, \`count\`는 2이고 남은 값은 2번의 C와 3번의 D다.

E가 들어갈 칸은 \`(head + count) % 4 = (2 + 2) % 4 = 0\`이다. 넣은 뒤 \`count\`는 3이고 꺼내는 순서는 C, D, E다.
`,
      keyPoints: [
        "두 번 꺼낸 뒤 head가 2, count가 2라고 썼다.",
        "(head + count) % 4 = 0이라는 계산을 썼다.",
        "꺼내는 순서가 C, D, E라고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "웹 브라우저의 **뒤로 가기**를 만들 때 알맞은 자료구조는?",
      choices: ["큐", "정렬된 배열", "연결 리스트의 맨 뒤에서만 넣기", "스택"],
      answer: 3,
      explanation: "가장 최근에 본 페이지로 먼저 돌아가야 하므로 나중에 넣은 것부터 꺼내는 스택이 맞다. 큐를 쓰면 맨 처음 본 페이지로 간다.",
    },
    {
      key: "c2",
      question: "크기가 8인 원형 큐에서 `head`가 6이고 `count`가 3이다. 다음 값이 들어갈 칸은?",
      choices: ["1번", "3번", "7번", "9번"],
      answer: 0,
      explanation: "`(6 + 3) % 8 = 1`이다. 값은 6, 7, 0번에 있고 그다음이 1번이다. 9번은 배열의 범위를 벗어난다.",
    },
    {
      key: "c3",
      question: "배열 큐에서 값을 꺼낼 때 남은 값을 모두 당기는 방법의 문제는?",
      choices: [
        "순서가 뒤집힌다.",
        "꺼낼 때마다 담긴 개수만큼 복사한다.",
        "값을 하나 잃는다.",
        "빈 큐를 구별할 수 없다.",
      ],
      answer: 1,
      explanation: "순서는 맞지만 1,000개가 담겨 있으면 하나 꺼낼 때마다 999개를 옮긴다. 원형 큐는 번호 하나만 바꾼다.",
    },
    {
      key: "c4",
      question: "`pop`이 꺼낸 칸의 값을 0으로 지우지 않아도 되는 까닭은?",
      choices: [
        "C가 자동으로 지우기 때문이다.",
        "그 칸은 다시 쓰이지 않기 때문이다.",
        "`count`에서 빠진 칸은 읽지 않고, 다음 `push`가 덮어쓰기 때문이다.",
        "값이 남아 있으면 `push`가 실패하기 때문이다.",
      ],
      answer: 2,
      explanation: "쓸 수 있는 칸은 0번부터 `count - 1`번까지다. 그 밖의 칸에 무엇이 남아 있든 결과에 영향을 주지 않는다. 그 칸은 다음에 넣을 때 다시 쓰인다.",
    },
    {
      key: "c5",
      question: "꺼내는 함수가 `bool`을 돌려주고 값은 포인터로 받는 까닭은?",
      choices: [
        "비었을 때와 0이 들어 있을 때를 구별하려고",
        "`int`를 돌려줄 수 없어서",
        "더 빠르게 하려고",
        "큐와 스택을 구별하려고",
      ],
      answer: 0,
      explanation: "값만 돌려주면 비었다는 것을 알릴 값이 따로 필요하고, 그 값도 넣을 수 있는 값일 수 있다. 성공했는지를 따로 돌려주면 헷갈리지 않는다.",
    },
  ],
  references: [
    {
      title: "Open Data Structures (영문)",
      url: "https://opendatastructures.org/",
      note: "배열로 만든 스택과 원형 큐를 다루는 무료 교재 (영문)",
    },
    {
      title: "Princeton COS 226 · Data Structures and Algorithms (영문)",
      url: "https://www.cs.princeton.edu/~rs/AlgsDS07/",
      note: "스택과 큐의 구현과 쓰임 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Structs (영문)",
      url: "https://beej.us/guide/bgc/html/split/structs.html",
      note: "구조체의 주소를 함수에 넘기기 (영문)",
    },
  ],
});
