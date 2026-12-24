import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-linked-list";

export default defineLesson({
  id: "c-linked-list",
  title: "연결 리스트",
  tier: "core",
  requires: ["c-malloc-free"],
  goal: "다음 노드의 주소를 담은 구조체를 이어 넣고, 훑고, 지우며, 배열과 비교해 언제 쓸지 고른다.",
  why: "앞에 값을 하나 넣으려고 배열은 모든 값을 한 칸씩 민다. 연결 리스트는 주소 두 개만 바꾼다. 해시 테이블, 운영체제의 대기열, 파일 시스템이 모두 이 구조를 쓴다.",
  body: md`
### 다음을 가리키는 구조체

**노드**는 값 하나와 다음 노드의 주소를 담은 구조체다. 마지막 노드의 \`next\`는 \`NULL\`이고, 첫 노드의 주소를 담은 변수를 보통 \`head\`라고 한다. \`head\`가 \`NULL\`이면 빈 리스트다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;            // 아직 Node라는 이름을 쓸 수 없어 struct를 붙인다
} Node;

Node *push_front(Node *head, int value) {
    Node *node = malloc(sizeof(*node));
    if (node == NULL) {
        return head;              // 넣지 못하면 원래 리스트를 돌려준다
    }
    node->value = value;
    node->next = head;            // 지금의 첫 노드를 가리킨다
    return node;                  // 새 노드가 첫 노드가 된다
}

int main(void) {
    Node *head = NULL;
    for (int i = 1; i <= 3; i++) {
        head = push_front(head, i * 10);
    }
    for (Node *node = head; node != NULL; node = node->next) {
        printf("%d ", node->value);
    }
    printf("\n");

    while (head != NULL) {        // 모두 해제한다
        Node *next = head->next;  // 해제하기 전에 다음 주소를 적어 둔다
        free(head);
        head = next;
    }
    return 0;
}
\`\`\`

\`\`\`output
30 20 10
\`\`\`

나중에 넣은 값이 앞에 온다. 훑을 때는 \`node = node->next\`로 옮겨 가며 \`NULL\`에서 멈춘다.

### 순서가 중요하다

주소를 바꾸는 일에는 순서가 있다. **아직 쓸 주소를 먼저 덮어쓰지 않는다.**

| 하는 일 | 옳은 순서 | 뒤바꾸면 |
| --- | --- | --- |
| 맨 앞에 넣기 | \`node->next = head;\` 다음 \`head = node;\` | 새 노드가 자기 자신을 가리키고, 나머지를 잃는다. |
| 지우기 | \`prev->next = target->next;\` 다음 \`free(target);\` | 해제한 노드에서 \`next\`를 읽는다. |
| 모두 해제하기 | \`next\`를 적어 두고 \`free(node);\` | 해제한 노드에서 \`next\`를 읽는다. |

\`for (node = head; node != NULL; node = node->next) free(node);\`는 세 번째 실수다. 해제한 뒤에 그 노드의 \`next\`를 읽는다.

### 가운데를 지울 때

앞 노드의 \`next\`를 바꾸어야 하므로 **앞 노드의 주소**를 함께 기억하며 훑는다. 첫 노드를 지울 때는 앞 노드가 없으므로 \`head\`가 바뀐다.

\`\`\`c
Node *remove_first_match(Node *head, int value) {
    Node *prev = NULL;
    for (Node *node = head; node != NULL; prev = node, node = node->next) {
        if (node->value != value) {
            continue;
        }
        if (prev == NULL) {
            head = node->next;            /* 첫 노드를 지운다 */
        } else {
            prev->next = node->next;
        }
        free(node);
        return head;                      /* 지운 뒤에는 더 훑지 않는다 */
    }
    return head;
}
\`\`\`

첫 노드가 바뀔 수 있으므로 함수는 새 \`head\`를 돌려주고, 부르는 쪽은 \`head = remove_first_match(head, 20);\`처럼 받는다.

### 배열과 비교한다

| 하는 일 | 늘어나는 배열 | 연결 리스트 |
| --- | --- | --- |
| \`i\`번째 값 읽기 | 바로 읽는다. | 처음부터 \`i\`번 따라간다. |
| 맨 앞에 넣기 | 모든 값을 한 칸씩 민다. | 주소 두 개를 바꾼다. |
| 값 하나에 드는 메모리 | 값의 크기 | 값 + 주소, 할당마다 관리 정보가 더 든다. |
| 처음부터 끝까지 훑기 | 이어진 메모리를 읽어 빠르다. | 흩어진 노드를 찾아다녀 느리다. |

대부분의 경우에는 배열이 간단하고 빠르다. 앞이나 가운데에서 넣고 빼는 일이 잦고, 그 자리의 노드를 이미 가지고 있을 때 연결 리스트를 고른다.

:::warn 흔한 오해: 함수 안에서 head = node;로 바꾸면 된다
매개변수 \`head\`는 주소의 복사본이라 호출한 쪽의 \`head\`는 바뀌지 않는다. 새 첫 노드를 돌려주어 받게 하거나, \`Node **head\`로 변수의 주소를 받는다.
:::
`,
  exercises,
  experiment: {
    title: "연결을 바꾸는 순서",
    diagram: "c-linked-list",
    instructions: md`
1. **맨 앞에 넣기**를 한 단계씩 실행하며 \`next\`와 \`head\`가 가리키는 곳을 따라가십시오.
2. **맨 앞에 넣기(순서가 틀림)**를 실행해 나머지 노드에 닿을 수 없게 되는 줄을 찾으십시오.
3. **가운데 지우기**의 두 가지를 비교해, 틀린 순서에서 어느 줄이 해제한 메모리를 읽는지 찾으십시오.
`,
    expected: md`
- 옳은 순서에서는 언제나 \`head\`부터 따라가면 모든 노드에 닿는다.
- \`head\`를 먼저 바꾸면 10번 노드를 가리키던 것이 사라지고, 새 노드가 자기 자신을 가리켜 훑는 반복이 끝나지 않는다.
- \`free(target)\`을 먼저 부르면 다음 줄의 \`target->next\`가 해제한 메모리를 읽는다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

int main(void) {
    Node c = {30, NULL};
    Node b = {20, &c};
    Node a = {10, &b};
    a.next = b.next;
    b.next = &a;
    for (Node *node = &b; node != NULL; node = node->next) {
        printf("%d ", node->value);
    }
    printf("\n");
    return 0;
}
`,
      expected: "20 10 30",
      explanation: "처음에는 10 → 20 → 30이다. `a.next = b.next`로 10이 30을 가리키고, `b.next = &a`로 20이 10을 가리킨다. 20부터 훑으면 20, 10, 30이다. 두 노드의 순서가 바뀌었다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "연결 리스트를 모두 해제하는 반복을 쓰고, 다음 주소를 따로 적어 두는 까닭을 설명하라.",
      answer: md`
\`\`\`c
while (head != NULL) {
    Node *next = head->next;
    free(head);
    head = next;
}
\`\`\`

\`free(head)\`를 부르면 그 노드의 메모리는 더 쓸 수 없다. 다음 노드의 주소는 그 메모리 안의 \`next\`에만 들어 있으므로, 해제하기 전에 지역 변수로 옮겨 두어야 다음 노드로 갈 수 있다.
`,
      keyPoints: [
        "해제하기 전에 next를 저장하는 코드를 썼다.",
        "해제한 노드의 멤버를 읽으면 안 된다고 썼다.",
        "다음 노드의 주소가 해제할 노드 안에 있다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "빈 연결 리스트를 나타내는 방법은?",
      choices: ["값이 0인 노드 하나", "`head->next`가 `NULL`", "`head`가 `NULL`", "`head`가 자기 자신을 가리킴"],
      answer: 2,
      explanation: "노드가 하나도 없으면 `head`가 가리킬 것이 없다. `head->next`가 `NULL`이면 노드가 하나인 리스트이고, 값이 0인 노드도 노드 하나로 센다.",
    },
    {
      key: "c2",
      question: "맨 앞에 넣을 때 `head = node;`를 `node->next = head;`보다 먼저 실행하면?",
      choices: [
        "`node`가 자기 자신을 가리키고 나머지 노드를 잃는다.",
        "맨 뒤에 들어간다.",
        "결과가 같다.",
        "컴파일되지 않는다.",
      ],
      answer: 0,
      explanation: "`head`가 이미 새 노드로 바뀌었으므로 `node->next`에는 자기 주소가 들어간다. 원래 첫 노드의 주소를 담은 변수가 없어 해제할 수도 없다.",
    },
    {
      key: "c3",
      question: "노드 1,000개짜리 연결 리스트에서 500번째 값을 읽으려면?",
      choices: [
        "`head[500]`으로 바로 읽는다.",
        "`head + 500`을 따라간다.",
        "가운데 노드에서 시작한다.",
        "처음부터 `next`를 차례로 따라간다.",
      ],
      answer: 3,
      explanation: "노드가 메모리에 이어져 있지 않으므로 번호로 자리를 계산할 수 없다. 각 노드는 바로 다음 노드의 주소만 안다. 번호로 읽는 일이 잦으면 배열을 쓴다.",
    },
    {
      key: "c4",
      question: "`prev`와 `target`이 이어진 두 노드일 때 `target`을 지우는 옳은 순서는?",
      choices: [
        "`free(target); prev->next = target->next;`",
        "`prev->next = target->next; free(target);`",
        "`target->next = prev->next; free(target);`",
        "`prev = target->next; free(target);`",
      ],
      answer: 1,
      explanation: "앞 노드를 다음 노드에 먼저 잇고 해제한다. 첫 번째는 해제한 노드에서 `next`를 읽는다. `prev = …`는 변수만 바꿀 뿐 리스트의 연결을 바꾸지 않는다.",
    },
    {
      key: "c5",
      question: "`push_front(head, 5);`라고만 쓰고 결과를 받지 않으면?",
      choices: [
        "값이 맨 뒤에 들어간다.",
        "`head`가 저절로 바뀐다.",
        "호출한 쪽의 `head`가 옛 첫 노드를 가리켜, 새 노드를 쓸 수도 해제할 수도 없다.",
        "`head`가 `NULL`이 된다.",
      ],
      answer: 2,
      explanation: "새 첫 노드의 주소는 반환값으로만 알려 준다. 받지 않으면 새 노드를 가리키는 것이 없어 누수가 된다. `head = push_front(head, 5);`라고 쓴다.",
    },
  ],
  references: [
    {
      title: "Open Data Structures (영문)",
      url: "https://opendatastructures.org/",
      note: "연결 리스트의 연산과 비용을 다루는 무료 교재 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Structs II (영문)",
      url: "https://beej.us/guide/bgc/html/split/structs-ii-more-fun-with-structs.html",
      note: "자기 자신을 가리키는 구조체 (영문)",
    },
    {
      title: "MIT OCW · Practical Programming in C (영문)",
      url: "https://ocw.mit.edu/courses/6-087-practical-programming-in-c-january-iap-2010/",
      note: "연결 리스트와 트리를 다루는 공개 강의 (영문)",
    },
  ],
});
