import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-linked-list";

export default defineLesson({
  id: "c-linked-list",
  title: "연결 리스트",
  tier: "core",
  requires: ["c-malloc-free"],
  goal: "값과 다음 원소의 주소를 함께 저장하는 구조체로 연결 리스트를 만든다. 원소를 추가하고, 차례로 읽고, 삭제하며, 배열과 연결 리스트 가운데 상황에 맞는 것을 선택한다.",
  why: "배열은 값을 메모리에 연속으로 저장하므로, 맨 앞에 값을 하나 추가하려면 저장된 값을 모두 한 자리씩 뒤로 옮겨야 한다. 값이 10만 개이면 10만 번 옮긴다. 값마다 다음 값의 주소를 함께 저장하면, 저장된 값을 옮기지 않고 주소 두 개만 바꾸어 추가할 수 있다. 목록의 앞이나 가운데에서 추가와 삭제가 잦은 프로그램에 이 방법을 쓴다.",
  body: md`
### 값과 다음 원소의 주소를 함께 저장한다

배열의 원소는 메모리에 연속으로 저장된다. 그래서 \`{20, 30}\`의 맨 앞에 10을 추가하려면 30과 20을 차례로 한 자리씩 뒤로 옮긴 다음 10을 저장한다. 값이 1,000개이면 1,000번 옮겨야 한다.

값마다 다음 값이 저장된 주소를 함께 저장하면, 값을 연속으로 저장하지 않아도 순서를 알 수 있다. 이렇게 값과 다른 원소의 주소를 함께 저장하는 단위를 **노드(node)**라 하고, C에서는 구조체로 만든다.

**연결 리스트(linked list)**는 값과 다음 원소의 주소를 함께 저장한 노드를 차례로 연결한 자료구조다. **자료구조(data structure)**는 여러 값을 저장하고 찾는 방법을 뜻하며, 배열도 자료구조다. 다음 표는 10, 20, 30을 저장한 연결 리스트의 예다. 주소는 설명을 위해 짧은 수로 표기했다.

| 노드의 주소 | \`value\`(값) | \`next\`(다음 노드의 주소) |
| --- | --- | --- |
| 500 | 10 | 900 |
| 900 | 20 | 300 |
| 300 | 30 | \`NULL\` |

첫 노드의 주소 500에서 10을 읽고, 그 노드의 \`next\`에 저장된 900에서 20을 읽는다. 같은 방법으로 300에서 30을 읽는다. 노드의 순서는 메모리의 위치가 아니라 \`next\`에 저장된 주소로 정해진다. 마지막 노드는 다음 노드가 없으므로 \`next\`에 널 포인터 \`NULL\`을 저장한다.

첫 노드의 주소를 저장하는 변수는 보통 \`head\`라 한다. 위의 표에서는 \`head\`가 500이다. 노드가 하나도 없는 리스트는 **빈 리스트(empty list)**라 하며, 이때 \`head\`는 \`NULL\`이다.

### 새 노드를 맨 앞에 삽입한다

리스트에 노드를 추가하는 일을 **삽입(insertion)**, 리스트에서 노드를 제거하는 일을 **삭제(deletion)**라 한다. 다음 프로그램은 빈 리스트의 맨 앞에 10, 20, 30을 차례로 삽입한다. 그다음 첫 노드부터 값을 출력하고 모든 노드를 해제한다. 결과에서 출력 순서가 삽입한 순서와 같은지 확인한다.

코드에서 처음 나오는 부분의 뜻은 다음과 같다.

- \`struct Node *next;\`: 다음 노드의 주소를 저장하는 멤버다. \`typedef\`로 정하는 이름 \`Node\`는 마지막 줄 \`} Node;\`가 끝나야 쓸 수 있다. 그래서 구조체 안에서는 \`struct Node\`라고 쓴다.
- \`push_front(head, value)\`: 이 프로그램에서 정의한 함수다. 새 노드를 맨 앞에 삽입하고 새 첫 노드의 주소를 반환한다.
- \`malloc(sizeof(*node))\`: \`node\`가 가리킬 노드 하나의 크기만큼 메모리를 할당받는다.
- \`node->next = head;\`: \`node\`가 가리키는 노드의 멤버 \`next\`에 \`head\`에 저장된 주소를 대입한다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;            // 다음 노드의 주소
} Node;

Node *push_front(Node *head, int value) {
    Node *node = malloc(sizeof(*node));
    if (node == NULL) {
        return head;              // 할당받지 못하면 원래 head를 반환한다
    }
    node->value = value;
    node->next = head;            // 새 노드의 다음은 지금의 첫 노드다
    return node;                  // 새 노드가 첫 노드가 된다
}

int main(void) {
    Node *head = NULL;            // 빈 리스트
    for (int i = 1; i <= 3; i++) {
        head = push_front(head, i * 10);
    }
    for (Node *node = head; node != NULL; node = node->next) {
        printf("%d ", node->value);
    }
    printf("\n");

    while (head != NULL) {        // 모든 노드를 해제한다
        Node *next = head->next;  // 해제하기 전에 다음 노드의 주소를 저장한다
        free(head);
        head = next;
    }
    return 0;
}
\`\`\`

\`\`\`output
30 20 10
\`\`\`

출력 순서는 삽입한 순서와 반대다. \`push_front\`를 호출할 때마다 새 노드가 첫 노드가 되기 때문이다. 다음 표는 호출할 때마다 리스트가 어떻게 바뀌는지 나타낸다. 화살표는 왼쪽 노드의 \`next\`에 오른쪽 노드의 주소가 저장되어 있다는 뜻이다.

| 호출 | 새 노드의 \`next\` | 호출한 뒤의 리스트 |
| --- | --- | --- |
| \`push_front(head, 10)\` | \`NULL\` | 10 |
| \`push_front(head, 20)\` | 10을 저장한 노드의 주소 | 20 → 10 |
| \`push_front(head, 30)\` | 20을 저장한 노드의 주소 | 30 → 20 → 10 |

첫 노드가 매번 바뀌므로 \`main\`은 \`head = push_front(head, i * 10);\`처럼 반환값을 \`head\`에 대입한다.

:::warn 흔한 오해: 함수 안에서 head = node;를 실행하면 호출한 쪽의 head도 바뀐다
매개변수 \`head\`는 호출한 쪽의 \`head\`에 저장된 주소를 복사한 별도의 변수다. 매개변수에 대입해도 호출한 쪽의 변수는 바뀌지 않는다. 그래서 새 첫 노드의 주소를 반환하고, 호출한 쪽에서 \`head\`에 대입한다.

다른 방법도 있다. 매개변수를 \`Node **head\`로 선언해 호출한 쪽 변수의 주소를 전달받고, 함수 안에서 \`*head = node;\`를 실행한다.
:::

### 첫 노드부터 차례로 읽는다

첫 노드부터 마지막 노드까지 모든 노드를 차례로 읽는 일을 **순회(traversal)**라 한다. 앞의 프로그램에서는 \`for (Node *node = head; node != NULL; node = node->next)\`가 순회하는 반복문이다. 괄호 안의 세 부분은 다음 일을 한다.

1. \`Node *node = head\`: \`node\`에 첫 노드의 주소를 저장한다.
2. \`node != NULL\`: \`node\`가 \`NULL\`이 아닌 동안 반복한다. 빈 리스트이면 한 번도 반복하지 않는다.
3. \`node = node->next\`: \`node\`에 다음 노드의 주소를 대입한다. 이 동작을 "다음 노드로 이동한다"라고 한다.

마지막 노드의 \`next\`는 \`NULL\`이다. 따라서 마지막 노드를 읽은 뒤에는 \`node\`가 \`NULL\`이 되어 반복이 끝난다.

### 주소를 바꾸는 순서를 지킨다

연결을 바꿀 때는 **아직 필요한 주소를 덮어쓰거나, 그 주소가 저장된 노드를 해제하지 않는다**. 예를 들어 \`head\`에는 첫 노드의 주소 500이, \`node\`에는 새 노드의 주소 700이 저장되어 있다고 하자. 새 노드를 맨 앞에 삽입하는 두 문장의 순서를 비교하면 다음과 같다.

| 실행 순서 | 첫째 문장의 결과 | 둘째 문장의 결과 |
| --- | --- | --- |
| 옳은 순서: \`node->next = head;\` 다음 \`head = node;\` | 새 노드의 \`next\`가 500 | \`head\`가 700 |
| 틀린 순서: \`head = node;\` 다음 \`node->next = head;\` | \`head\`가 700 | 새 노드의 \`next\`도 700 |

틀린 순서에서는 새 노드의 \`next\`에 새 노드 자신의 주소가 저장된다. 순회하면 같은 노드로 계속 이동하므로 반복이 끝나지 않는다. 또한 500을 저장한 변수가 남지 않아, 원래 있던 노드를 읽을 수도 해제할 수도 없다.

해제할 때도 순서가 있다. 해제한 메모리는 읽으면 안 되므로, 그 노드의 \`next\`를 먼저 읽은 다음 해제한다.

- 노드 하나를 삭제할 때: \`prev\`가 앞 노드를, \`target\`이 삭제할 노드를 가리킨다. \`prev->next = target->next;\`를 실행한 다음 \`free(target);\`을 실행한다.
- 모든 노드를 해제할 때: \`Node *next = head->next;\`로 다음 노드의 주소를 저장한다. 그다음 \`free(head);\`와 \`head = next;\`를 차례로 실행한다.

\`for (node = head; node != NULL; node = node->next) free(node);\`는 틀린 코드다. \`free(node)\`를 실행한 뒤에 \`node = node->next\`가 이미 해제한 노드의 \`next\`를 읽는다.

### 가운데 노드를 삭제한다

노드를 삭제하려면 **앞 노드**의 \`next\`에 삭제할 노드의 다음 노드 주소를 대입한다. 노드에는 앞 노드의 주소가 저장되어 있지 않다. 그래서 순회하면서 앞 노드의 주소를 변수 \`prev\`에 함께 저장한다. 첫 노드를 삭제할 때는 앞 노드가 없으므로 \`head\`를 바꾼다.

다음 함수 \`remove_first_match\`는 \`value\`와 같은 값을 저장한 노드 가운데 가장 앞의 노드를 삭제한다. 반환값은 삭제한 뒤의 첫 노드 주소다.

\`for\`의 마지막 부분 \`prev = node, node = node->next\`는 두 대입을 쉼표로 나열한 것이며, 왼쪽부터 차례로 실행된다. 현재 노드의 주소를 \`prev\`에 저장한 다음, \`node\`에 다음 노드의 주소를 대입한다. \`continue\`를 실행해도 이 부분은 실행된다.

\`\`\`c
Node *remove_first_match(Node *head, int value) {
    Node *prev = NULL;                    /* 첫 노드에는 앞 노드가 없다 */
    for (Node *node = head; node != NULL; prev = node, node = node->next) {
        if (node->value != value) {
            continue;
        }
        if (prev == NULL) {
            head = node->next;            /* 첫 노드를 삭제하는 경우 */
        } else {
            prev->next = node->next;      /* 앞 노드가 있는 경우 */
        }
        free(node);
        return head;                      /* 하나를 삭제하면 끝낸다 */
    }
    return head;                          /* 같은 값이 없는 경우 */
}
\`\`\`

다음 표는 리스트 10 → 20 → 30에서 \`remove_first_match(head, 20)\`을 호출했을 때의 과정이다.

| 반복 | \`prev\` | \`node\` | 하는 일 |
| --- | --- | --- | --- |
| 1회 | \`NULL\` | 10을 저장한 노드 | 값이 20이 아니므로 다음 노드로 이동한다. |
| 2회 | 10을 저장한 노드 | 20을 저장한 노드 | 앞 노드의 \`next\`에 30을 저장한 노드의 주소를 대입하고, 현재 노드를 해제한다. |

결과는 10 → 30이다. 첫 노드인 10을 삭제하면 \`head\`가 바뀐다. 그래서 호출하는 쪽은 \`head = remove_first_match(head, 10);\`처럼 반환값을 언제나 \`head\`에 대입한다.

### 배열과 연결 리스트 가운데 선택한다

다음 표는 [[lesson:c-dynamic-array]] 레슨에서 배운 배열과 연결 리스트를 작업별로 비교한다.

| 작업 | 늘어나는 배열 | 연결 리스트 |
| --- | --- | --- |
| 인덱스 \`i\`의 값 읽기 | 위치를 계산해 한 번에 읽는다. | 첫 노드부터 다음 노드로 \`i\`번 이동한다. |
| 맨 앞에 삽입 | 모든 값을 한 자리씩 옮긴다. | 주소 두 개를 바꾼다. |
| 값 하나에 필요한 메모리 | 값의 크기 | 값과 주소의 크기. 노드마다 \`malloc\`을 호출하므로, 할당한 크기 등을 기록하는 메모리도 노드마다 추가된다. |
| 처음부터 끝까지 읽기 | 연속된 메모리를 읽으므로 빠르다. | 떨어져 있는 노드를 읽으므로 느리다. |

마지막 줄의 차이는 컴퓨터가 메모리를 읽는 방식 때문에 생긴다. 컴퓨터는 값 하나를 읽을 때 이웃한 값도 함께 읽어 두므로, 연속된 값을 차례로 읽을 때 빠르다.

대부분의 경우에는 배열이 간단하고 빠르다. 맨 앞이나 가운데에서 삽입과 삭제가 잦고, 그 위치의 노드 주소를 이미 알고 있을 때 연결 리스트를 선택한다. 주소를 모르면 첫 노드부터 이동하며 찾아야 하므로 그만큼 시간이 더 든다.
`,
  exercises,
  experiment: {
    title: "연결을 바꾸는 순서",
    diagram: "c-linked-list",
    instructions: md`
1. **맨 앞에 삽입**을 한 단계씩 실행하면서 \`next\`와 \`head\`가 어느 노드를 가리키는지 확인하십시오.
2. **맨 앞에 삽입(순서가 틀림)**을 실행해, 원래 첫 노드의 주소가 어디에도 남지 않게 되는 줄을 찾으십시오.
3. **가운데 삭제**의 두 가지를 비교해, 틀린 순서에서 어느 줄이 해제한 메모리를 읽는지 찾으십시오.
`,
    expected: md`
- 옳은 순서에서는 어느 단계에서도 리스트에 남아야 할 노드를 \`head\`부터 차례로 읽을 수 있다.
- \`head\`를 먼저 바꾸면 원래 첫 노드(10)의 주소를 저장한 변수가 남지 않는다. 새 노드의 \`next\`에는 자기 자신의 주소가 저장되어, 순회하는 반복이 끝나지 않는다.
- \`free(target)\`을 먼저 실행하면 다음 줄의 \`target->next\`가 이미 해제한 메모리를 읽는다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "노드 `a`, `b`, `c`를 연결한 뒤 `next` 두 개를 바꾸고, `b`부터 차례로 값을 출력하는 프로그램입니다. 출력되는 한 줄을 입력하십시오.",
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
      explanation: "처음에는 `a`(10) → `b`(20) → `c`(30)로 연결되어 있다. `a.next = b.next;`는 `b.next`에 저장된 `c`의 주소를 `a.next`에 대입하므로 10의 다음이 30이 된다. `b.next = &a;`를 실행하면 20의 다음이 10이 된다. 이제 연결은 20 → 10 → 30이고, 반복문은 `b`에서 시작하므로 20, 10, 30을 출력한다.\n\n두 대입의 순서를 바꾸면 `c`의 주소가 저장된 `b.next`를 먼저 덮어쓴다. 그 결과 `a.next`에 `a` 자신의 주소가 저장되어 반복이 끝나지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "연결 리스트의 첫 노드 주소가 `head`에 저장되어 있다. 모든 노드를 해제하는 반복문을 작성하고, 노드를 해제하기 전에 다음 노드의 주소를 별도의 변수에 저장해야 하는 이유를 설명하라.",
      answer: md`
\`\`\`c
while (head != NULL) {
    Node *next = head->next;
    free(head);
    head = next;
}
\`\`\`

\`free(head)\`를 실행하면 그 노드의 메모리를 더는 읽을 수 없다. 그런데 다음 노드의 주소는 그 노드의 멤버 \`next\`에만 저장되어 있다. 따라서 해제하기 전에 \`next\`의 값을 지역 변수에 저장해야 다음 노드로 이동할 수 있다.
`,
      keyPoints: [
        "해제하기 전에 `next`를 변수에 저장하는 반복문을 작성했다.",
        "해제한 노드의 멤버를 읽으면 안 된다고 설명했다.",
        "다음 노드의 주소가 해제할 노드 안에 저장되어 있다고 설명했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "연결 리스트의 첫 노드 주소를 변수 `head`에 저장한다. 노드가 하나도 없는 빈 리스트는 어떻게 나타내는가?",
      choices: ["값이 0인 노드를 하나 만든다.", "`head->next`에 `NULL`을 저장한다.", "`head`에 `NULL`을 저장한다.", "`head`에 `head` 자신의 주소를 저장한다."],
      answer: 2,
      explanation: "빈 리스트에는 첫 노드가 없으므로 `head`에 저장할 노드의 주소가 없다. 그래서 가리키는 대상이 없다는 뜻의 `NULL`을 저장한다.\n\n값이 0인 노드도 노드이므로, 그 노드가 있으면 빈 리스트가 아니다. `head->next`가 `NULL`이면 첫 노드의 다음 노드가 없다는 뜻이므로 노드가 하나인 리스트다. `head` 자신의 주소는 노드의 주소가 아니므로 저장하면 안 된다.",
    },
    {
      key: "c2",
      question: "첫 노드의 주소가 `head`에, 새 노드의 주소가 `node`에 저장되어 있다. 새 노드를 맨 앞에 삽입할 때 `head = node;`를 `node->next = head;`보다 먼저 실행하면 어떻게 되는가?",
      choices: [
        "새 노드의 `next`에 자기 자신의 주소가 저장되고, 나머지 노드의 주소를 알 수 없게 된다.",
        "새 노드가 리스트의 맨 뒤에 삽입된다.",
        "옳은 순서로 실행한 것과 결과가 같다.",
        "컴파일 오류가 발생한다.",
      ],
      answer: 0,
      explanation: "`head = node;`를 먼저 실행하면 `head`에 새 노드의 주소가 저장된다. 이어서 `node->next = head;`를 실행하면 새 노드의 `next`에 새 노드 자신의 주소가 저장된다. 원래 첫 노드의 주소를 저장한 변수가 남지 않으므로 나머지 노드를 읽을 수도 해제할 수도 없다.\n\n맨 뒤에 삽입하려면 마지막 노드의 `next`를 바꾸어야 하는데, 이 두 문장은 마지막 노드를 바꾸지 않는다. 두 문장은 순서와 관계없이 문법에 맞으므로 컴파일 오류도 발생하지 않는다.",
    },
    {
      key: "c3",
      question: "노드가 1,000개인 연결 리스트의 첫 노드 주소가 `head`에 저장되어 있다. 500번째 값은 어떻게 읽는가?",
      choices: [
        "`head[500]`으로 한 번에 읽는다.",
        "`head + 500`으로 노드의 주소를 계산해 읽는다.",
        "가운데 노드에서 시작해 이동한다.",
        "첫 노드부터 `next`에 저장된 주소로 차례로 이동한다.",
      ],
      answer: 3,
      explanation: "각 노드에는 다음 노드의 주소만 저장되어 있다. 그래서 첫 노드부터 다음 노드로 499번 이동해야 500번째 노드의 값을 읽을 수 있다.\n\n`head[500]`과 `head + 500`처럼 위치를 계산하는 방법은 원소가 메모리에 연속으로 저장된 배열에서만 쓸 수 있다. 연결 리스트의 노드는 서로 떨어져 있을 수 있다. 가운데 노드의 주소는 따로 저장되어 있지 않으므로 그 노드에서 시작할 수도 없다. 인덱스로 값을 읽는 일이 잦으면 배열을 선택한다.",
    },
    {
      key: "c4",
      question: "연결 리스트에서 `prev`는 앞 노드를, `target`은 바로 다음 노드를 가리킨다. `target`이 가리키는 노드를 삭제하는 옳은 순서는?",
      choices: [
        "`free(target); prev->next = target->next;`",
        "`prev->next = target->next; free(target);`",
        "`target->next = prev->next; free(target);`",
        "`prev = target->next; free(target);`",
      ],
      answer: 1,
      explanation: "앞 노드의 `next`에 `target`의 다음 노드 주소를 먼저 대입하고, 그다음 `target`을 해제해야 한다.\n\n`free(target);`을 먼저 실행하면 이미 해제한 노드에서 `target->next`를 읽는다. `target->next = prev->next;`는 삭제할 노드의 `next`를 바꾸고, `prev = target->next;`는 변수 `prev`만 바꾼다. 두 경우 모두 앞 노드의 `next`에는 해제한 노드의 주소가 그대로 남는다.",
    },
    {
      key: "c5",
      question: "`push_front`는 새 노드를 맨 앞에 삽입하고 새 첫 노드의 주소를 반환하는 함수다. `push_front(head, 5);`처럼 호출만 하고 반환값을 저장하지 않으면 어떻게 되는가?",
      choices: [
        "값 5가 리스트의 맨 뒤에 삽입된다.",
        "호출한 쪽의 `head`에 새 노드의 주소가 자동으로 저장된다.",
        "호출한 쪽의 `head`는 원래 첫 노드를 가리키고, 새 노드는 읽을 수도 해제할 수도 없다.",
        "호출한 쪽의 `head`가 `NULL`이 된다.",
      ],
      answer: 2,
      explanation: "새 첫 노드의 주소는 반환값으로만 전달된다. 반환값을 저장하지 않으면 새 노드의 주소를 알 수 없어 해제하지 못하므로 메모리 누수가 된다. `head = push_front(head, 5);`로 작성해야 한다.\n\n함수는 `head`에 저장된 주소의 복사본을 전달받는다. 따라서 호출한 쪽의 `head`는 새 노드의 주소로도 `NULL`로도 바뀌지 않는다. 새 노드의 다음이 원래 첫 노드이므로, 5가 맨 뒤에 삽입되는 것도 아니다.",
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
      note: "같은 형식의 구조체를 가리키는 멤버를 설명하는 부분 (영문)",
    },
    {
      title: "MIT OCW · Practical Programming in C (영문)",
      url: "https://ocw.mit.edu/courses/6-087-practical-programming-in-c-january-iap-2010/",
      note: "연결 리스트와 트리를 다루는 공개 강의 (영문)",
    },
  ],
});
