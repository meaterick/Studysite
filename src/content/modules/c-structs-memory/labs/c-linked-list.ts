import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "넣고, 세고, 해제하기",
    prompt: md`
정수를 담는 연결 리스트의 세 함수를 완성합니다.

- \`push_front(head, value)\`는 새 노드를 맨 앞에 넣고 **새 첫 노드**를 돌려줍니다. 메모리를 받지 못하면 원래 \`head\`를 돌려줍니다.
- \`list_length(head)\`는 노드의 수를 돌려줍니다.
- \`list_free(head)\`는 모든 노드를 해제합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *push_front(Node *head, int value) {
    // TODO: 새 노드를 만들어 맨 앞에 잇습니다.
    return head;
}

int list_length(const Node *head) {
    // TODO: NULL을 만날 때까지 셉니다.
    return 0;
}

void list_free(Node *head) {
    // TODO: 다음 주소를 적어 두며 모두 해제합니다.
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
TEST("push_front: 빈 리스트에 넣는다") {
    Node *head = push_front(NULL, 7);
    CHECK(head != NULL, "새 노드를 돌려줍니다");
    CHECK_EQ(head->value, 7, "첫 노드의 값");
    CHECK(head->next == NULL, "마지막 노드의 next는 NULL입니다");
    free(head);
}

TEST("push_front: 새 노드가 맨 앞이 된다") {
    Node old = {30, NULL};
    Node *head = push_front(&old, 20);
    CHECK(head != &old, "새 첫 노드를 돌려줍니다");
    CHECK_EQ(head->value, 20, "첫 노드의 값");
    CHECK(head->next == &old, "원래 첫 노드를 가리킵니다");
    free(head);
}

TEST("push_front: 메모리를 받지 못하면 원래 리스트를 돌려준다") {
    Node old = {30, NULL};
    FAIL_MALLOC(1);
    CHECK(push_front(&old, 20) == &old, "malloc이 실패하면 원래 head입니다");
}

TEST("list_length: 노드를 센다") {
    Node third = {3, NULL}, second = {2, &third}, first = {1, &second};
    CHECK_EQ(list_length(&first), 3, "노드가 셋일 때");
    CHECK_EQ(list_length(&third), 1, "노드가 하나일 때");
    CHECK_EQ(list_length(NULL), 0, "빈 리스트");
}

TEST("list_free: 모두 해제한다") {
    Node *head = NULL;
    for (int i = 0; i < 5; i++) {
        head = push_front(head, i);
    }
    CHECK_EQ(LIVE_BLOCKS(), 5, "해제하기 전에 받아 둔 메모리의 수");
    list_free(head);
    CHECK_NO_LEAK("해제한 뒤");
    list_free(NULL);
}
`,
    hints: [
      "`push_front`는 노드를 하나 받아 값과 `next`를 채우고 그 주소를 돌려줍니다. 새 노드의 `next`에는 지금의 `head`가 들어갑니다.",
      "`list_free`에서 `free(head);` 다음에 `head->next`를 읽으면 이미 해제한 메모리를 읽습니다. 해제하기 전에 `Node *next = head->next;`를 적어 둡니다.",
      "세기는 `for (const Node *node = head; node != NULL; node = node->next) count++;`, 해제는 `while (head != NULL) { Node *next = head->next; free(head); head = next; }`입니다.",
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
    title: "순서를 지켜 넣기",
    prompt: md`
작은 값부터 이어진 리스트에 순서를 지켜 넣는 \`insert_sorted\`를 완성합니다.

- 새 노드를 알맞은 자리에 넣고 **첫 노드**를 돌려줍니다. 가장 작은 값이면 새 노드가 첫 노드입니다.
- 같은 값이 있으면 그 값들의 뒤에 넣습니다.
- 빈 리스트에도 넣을 수 있습니다. 메모리를 받지 못하면 원래 \`head\`를 돌려줍니다.

넣을 자리의 **앞 노드**를 찾는 것이 핵심입니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *insert_sorted(Node *head, int value) {
    // TODO: 새 노드를 만들고, 맨 앞에 넣는 경우와 그 밖의 경우를 나누어 잇습니다.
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

TEST("빈 리스트에 넣는다") {
    int want[] = {7};
    expect(insert_sorted(NULL, 7), want, 1, "하나 넣은 뒤");
}

TEST("앞, 가운데, 뒤에 넣는다") {
    Node *head = NULL;
    int input[] = {20, 10, 30, 25};
    for (int i = 0; i < 4; i++) {
        head = insert_sorted(head, input[i]);
    }
    int want[] = {10, 20, 25, 30};
    expect(head, want, 4, "20, 10, 30, 25를 넣은 뒤");
}

TEST("같은 값은 뒤에 넣는다") {
    Node *head = insert_sorted(NULL, 5);
    head = insert_sorted(head, 9);
    Node *first = head;
    head = insert_sorted(head, 5);
    CHECK(head == first, "먼저 있던 5가 앞에 남습니다");
    int want[] = {5, 5, 9};
    expect(head, want, 3, "5를 하나 더 넣은 뒤");
}

TEST("메모리를 받지 못하면 리스트가 그대로다") {
    Node *head = insert_sorted(NULL, 1);
    FAIL_MALLOC(1);
    CHECK(insert_sorted(head, 2) == head, "원래 head를 돌려줍니다");
    CHECK(head->next == NULL, "아무것도 이어지지 않습니다");
    free(head);
    CHECK_NO_LEAK("해제한 뒤");
}
`,
    hints: [
      "두 경우로 나눕니다. 리스트가 비었거나 새 값이 첫 값보다 작으면 맨 앞에 넣고 새 노드를 돌려줍니다. 그 밖에는 앞 노드를 찾습니다.",
      "앞 노드는 `prev->next`가 `NULL`이거나 `prev->next->value`가 새 값보다 **클** 때 멈춥니다. `NULL`인지 먼저 확인해야 합니다. 같은 값에서 멈추면 앞에 들어갑니다.",
      "`Node *prev = head; while (prev->next != NULL && prev->next->value <= value) prev = prev->next;` 다음에 `node->next = prev->next; prev->next = node; return head;`입니다. 두 대입의 순서를 바꾸면 안 됩니다.",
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
