import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "삽입하고, 개수를 세고, 해제하기",
    prompt: md`
정수를 저장하는 연결 리스트의 함수 세 개를 완성합니다. 맨 앞에 노드를 삽입하는 \`push_front\`, 노드의 개수를 세는 \`list_length\`, 모든 노드를 해제하는 \`list_free\`입니다.

**전달받는 값**

- \`head\`: 첫 노드의 주소입니다. 빈 리스트이면 \`NULL\`입니다. 세 함수가 모두 전달받습니다.
- \`value\`: 새 노드에 저장할 정수입니다. \`push_front\`만 전달받습니다.

**반환하는 값**

- \`push_front(head, value)\`: 삽입한 뒤의 **첫 노드 주소**
- \`list_length(head)\`: 노드의 개수
- \`list_free(head)\`: 반환하는 값이 없습니다.

**규칙**

1. \`push_front\`는 새 노드의 메모리를 할당받아 \`value\`를 저장하고, 리스트의 맨 앞에 연결합니다.
2. \`push_front\`가 메모리를 할당받지 못하면 원래 \`head\`를 반환합니다.
3. \`list_length\`는 빈 리스트이면 0을 반환합니다.
4. \`list_free\`는 모든 노드를 해제합니다. 빈 리스트이면 아무 일도 하지 않습니다.

**예**

시작 코드의 \`main\`은 빈 리스트의 맨 앞에 30, 20, 10을 차례로 삽입합니다. 세 함수를 완성하면 다음과 같이 출력됩니다.

\`\`\`text
3개
10 20 30
\`\`\`
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *push_front(Node *head, int value) {
    // TODO: 새 노드를 만들어 맨 앞에 연결하고, 새 노드의 주소를 반환합니다.
    return head;
}

int list_length(const Node *head) {
    // TODO: 첫 노드부터 NULL이 나올 때까지 이동하며 노드의 개수를 셉니다.
    return 0;
}

void list_free(Node *head) {
    // TODO: 다음 노드의 주소를 저장한 뒤 현재 노드를
    // 해제하는 일을 반복합니다.
}

int main(void) {
    Node *head = NULL;
    head = push_front(head, 30);
    head = push_front(head, 20);
    head = push_front(head, 10);
    printf("%d개\n", list_length(head));    // 3개
    for (Node *node = head; node != NULL; node = node->next) {
        printf("%d ", node->value);          // 10 20 30
    }
    printf("\n");
    list_free(head);
    return 0;
}
`,
    tests: c`
TEST("push_front: 빈 리스트에 삽입한다") {
    Node *head = push_front(NULL, 7);
    CHECK(head != NULL, "새 노드의 주소를 반환합니다");
    CHECK_EQ(head->value, 7, "첫 노드의 값");
    CHECK(head->next == NULL, "마지막 노드의 next는 NULL입니다");
    free(head);
}

TEST("push_front: 새 노드가 첫 노드가 된다") {
    Node old = {30, NULL};
    Node *head = push_front(&old, 20);
    CHECK(head != &old, "새 첫 노드의 주소를 반환합니다");
    CHECK_EQ(head->value, 20, "첫 노드의 값");
    CHECK(head->next == &old, "새 노드의 next가 원래 첫 노드를 가리킵니다");
    free(head);
}

TEST("push_front: 메모리를 할당받지 못하면 원래 head를 반환한다") {
    Node old = {30, NULL};
    FAIL_MALLOC(1);
    CHECK(push_front(&old, 20) == &old, "malloc이 실패하면 원래 head를 반환합니다");
}

TEST("list_length: 노드의 개수를 센다") {
    Node third = {3, NULL}, second = {2, &third}, first = {1, &second};
    CHECK_EQ(list_length(&first), 3, "노드가 셋일 때");
    CHECK_EQ(list_length(&third), 1, "노드가 하나일 때");
    CHECK_EQ(list_length(NULL), 0, "빈 리스트");
}

TEST("list_free: 모든 노드를 해제한다") {
    Node *head = NULL;
    for (int i = 0; i < 5; i++) {
        head = push_front(head, i);
    }
    CHECK_EQ(LIVE_BLOCKS(), 5, "해제하기 전에 할당되어 있는 노드의 수");
    list_free(head);
    CHECK_NO_LEAK("해제한 뒤");
    list_free(NULL);
}
`,
    hints: [
      "`push_front`부터 작성합니다. 먼저 노드 하나의 메모리를 할당받고, 할당받지 못했는지 확인합니다. 그다음 새 노드의 `value`와 `next`를 저장하고 새 노드의 주소를 반환합니다. 새 노드의 `next`에는 현재의 `head`를 저장합니다. 나머지 두 함수는 `NULL`이 나올 때까지 다음 노드로 이동하는 반복문으로 작성합니다.",
      "`list_free`에서 `free(head);` 다음에 `head->next`를 읽으면 이미 해제한 메모리를 읽습니다. 해제하기 전에 `Node *next = head->next;`로 다음 노드의 주소를 저장합니다. `list_length`의 매개변수는 노드의 내용을 바꾸지 않는다는 뜻의 `const Node *`입니다. 순회에 쓰는 변수도 `const Node *node`로 선언합니다.",
      "`push_front`는 `node->value = value;`, `node->next = head;`, `return node;`를 차례로 실행합니다. `list_length`는 `for (const Node *node = head; node != NULL; node = node->next)` 안에서 `count++;`를 실행합니다. `list_free`는 `while (head != NULL)` 안에서 `Node *next = head->next;`, `free(head);`, `head = next;`를 차례로 실행합니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *push_front(Node *head, int value) {
    Node *node = malloc(sizeof(*node));
    if (node == NULL) {
        return head;
    }
    node->value = value;
    node->next = head;
    return node;
}

int list_length(const Node *head) {
    int count = 0;
    for (const Node *node = head; node != NULL; node = node->next) {
        count++;
    }
    return count;
}

void list_free(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int main(void) {
    Node *head = NULL;
    head = push_front(head, 30);
    head = push_front(head, 20);
    head = push_front(head, 10);
    printf("%d개\n", list_length(head));    // 3개
    for (Node *node = head; node != NULL; node = node->next) {
        printf("%d ", node->value);          // 10 20 30
    }
    printf("\n");
    list_free(head);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "크기 순서에 맞는 위치에 삽입하기",
    prompt: md`
작은 값부터 차례로 연결된 리스트에 새 값을 삽입하는 함수 \`insert_sorted(head, value)\`를 완성합니다. 삽입한 뒤에도 작은 값부터 차례로 연결되어 있어야 합니다.

**전달받는 값**

- \`head\`: 첫 노드의 주소입니다. 빈 리스트이면 \`NULL\`입니다.
- \`value\`: 삽입할 정수입니다.

**반환하는 값**

삽입한 뒤의 **첫 노드 주소**를 반환합니다.

**규칙**

1. 새 노드를 만들어 \`value\`를 저장하고, 크기 순서에 맞는 위치에 연결합니다.
2. \`value\`가 가장 작으면 새 노드가 첫 노드가 됩니다.
3. 같은 값이 이미 있으면 그 값들의 뒤에 삽입합니다.
4. 빈 리스트에 삽입하면 새 노드 하나로 이루어진 리스트가 됩니다.
5. 메모리를 할당받지 못하면 리스트를 바꾸지 않고 원래 \`head\`를 반환합니다.

**예**

다음 표는 삽입하기 전과 후의 리스트입니다. 화살표는 다음 노드로 연결된다는 뜻입니다.

| 삽입하기 전 | \`value\` | 삽입한 뒤 |
| --- | --- | --- |
| 10 → 20 → 30 | 25 | 10 → 20 → 25 → 30 |
| 10 → 20 → 30 | 5 | 5 → 10 → 20 → 30 |
| 5 → 9 | 5 | 5 → 5(새 노드) → 9 |
| 빈 리스트 | 7 | 7 |
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *insert_sorted(Node *head, int value) {
    // TODO: 새 노드를 만들고, 맨 앞에 삽입하는 경우와 그 밖의
    // 경우를 나누어 연결합니다.
    return head;
}

int main(void) {
    int values[] = {30, 10, 20, 40, 5};
    Node *head = NULL;
    for (int i = 0; i < 5; i++) {
        head = insert_sorted(head, values[i]);
    }
    printf("작은 순서:");
    while (head != NULL) {
        printf(" %d", head->value);    // 5 10 20 30 40
        Node *next = head->next;
        free(head);
        head = next;
    }
    printf("\n");
    return 0;
}
`,
    tests: c`
static void expect(Node *head, const int values[], int n, const char *what) {
    Node *node = head;
    for (int i = 0; i < n; i++) {
        if (node == NULL) {
            CHECK_EQ(i, n, "%s: 노드의 수", what);
        }
        CHECK_EQ(node->value, values[i], "%s: %d번째 값", what, i + 1);
        node = node->next;
    }
    CHECK(node == NULL, "마지막 노드의 next는 NULL입니다");
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

TEST("빈 리스트에 삽입한다") {
    int want[] = {7};
    expect(insert_sorted(NULL, 7), want, 1, "값 하나를 삽입한 뒤");
}

TEST("맨 앞, 가운데, 맨 뒤에 삽입한다") {
    Node *head = NULL;
    int input[] = {20, 10, 30, 25};
    for (int i = 0; i < 4; i++) {
        head = insert_sorted(head, input[i]);
    }
    int want[] = {10, 20, 25, 30};
    expect(head, want, 4, "20, 10, 30, 25를 삽입한 뒤");
}

TEST("같은 값이 있으면 그 뒤에 삽입한다") {
    Node *head = insert_sorted(NULL, 5);
    head = insert_sorted(head, 9);
    Node *first = head;
    head = insert_sorted(head, 5);
    CHECK(head == first, "먼저 삽입한 5가 첫 노드로 남습니다");
    int want[] = {5, 5, 9};
    expect(head, want, 3, "5를 하나 더 삽입한 뒤");
}

TEST("메모리를 할당받지 못하면 리스트를 바꾸지 않는다") {
    Node *head = insert_sorted(NULL, 1);
    FAIL_MALLOC(1);
    CHECK(insert_sorted(head, 2) == head, "원래 head를 반환합니다");
    CHECK(head->next == NULL, "새 노드가 연결되지 않습니다");
    free(head);
    CHECK_NO_LEAK("해제한 뒤");
}
`,
    hints: [
      "먼저 새 노드를 만들어 `value`를 저장한 다음, 두 경우로 나눕니다. 리스트가 비었거나 새 값이 첫 노드의 값보다 작으면 맨 앞에 삽입하고 새 노드의 주소를 반환합니다. 그 밖의 경우에는 새 노드의 바로 앞에 올 노드를 찾아 그 뒤에 연결하고 `head`를 반환합니다.",
      "앞에 올 노드를 가리키는 변수를 `prev`라 합니다. `prev->next`가 `NULL`이거나, 다음 노드의 값 `prev->next->value`가 새 값보다 **클** 때 이동을 멈춥니다. `prev->next`가 `NULL`이면 다음 노드의 값을 읽을 수 없으므로 `NULL`인지 먼저 확인합니다. 같은 값에서 멈추면 새 노드가 같은 값의 앞에 삽입되므로 규칙 3에 어긋납니다.",
      "`Node *prev = head;`로 첫 노드에서 시작합니다. `while (prev->next != NULL && prev->next->value <= value)` 안에서 `prev = prev->next;`를 반복합니다. 반복이 끝나면 `node->next = prev->next;`, `prev->next = node;`, `return head;`를 차례로 실행합니다. 두 대입의 순서를 바꾸면 뒤에 있던 노드의 주소를 알 수 없게 됩니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *insert_sorted(Node *head, int value) {
    Node *node = malloc(sizeof(*node));
    if (node == NULL) {
        return head;
    }
    node->value = value;
    if (head == NULL || value < head->value) {
        node->next = head;
        return node;
    }
    Node *prev = head;
    while (prev->next != NULL && prev->next->value <= value) {
        prev = prev->next;
    }
    node->next = prev->next;
    prev->next = node;
    return head;
}

int main(void) {
    int values[] = {30, 10, 20, 40, 5};
    Node *head = NULL;
    for (int i = 0; i < 5; i++) {
        head = insert_sorted(head, values[i]);
    }
    printf("작은 순서:");
    while (head != NULL) {
        printf(" %d", head->value);    // 5 10 20 30 40
        Node *next = head->next;
        free(head);
        head = next;
    }
    printf("\n");
    return 0;
}
`,
  },
]);
