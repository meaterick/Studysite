import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-binary-search-tree";

export default defineLesson({
  id: "c-binary-search-tree",
  title: "이진 탐색 트리",
  tier: "supplement",
  requires: ["c-recursion", "c-linked-list", "c-binary-search"],
  goal: "왼쪽은 작고 오른쪽은 큰 노드로 트리를 만들어 넣고 찾고 순서대로 훑으며, 넣는 순서에 따라 느려지는 까닭을 설명한다.",
  why: "정렬된 배열은 빨리 찾지만 넣을 때마다 뒤를 밀어야 한다. 해시 테이블은 빨리 넣지만 순서대로 훑을 수 없다. 이진 탐색 트리는 찾기와 넣기를 모두 빠르게 하면서 순서도 지킨다. 데이터베이스의 색인이 이 생각을 넓힌 것이다.",
  body: md`
### 두 갈래로 나뉘는 노드

연결 리스트의 노드는 다음이 하나지만, 트리의 노드는 **왼쪽**과 **오른쪽** 둘을 가리킨다. 이진 탐색 트리에서는 어떤 노드든 왼쪽에 이어진 값은 모두 그보다 작고, 오른쪽은 모두 크다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int key;
    struct Node *left, *right;
} Node;

Node *insert(Node *root, int key) {
    if (root == NULL) {                              // 빈 자리에 새 노드를 단다
        Node *node = calloc(1, sizeof(*node));       // left와 right는 NULL
        if (node != NULL) {
            node->key = key;
        }
        return node;
    }
    if (key < root->key) {
        root->left = insert(root->left, key);
    } else if (key > root->key) {
        root->right = insert(root->right, key);
    }
    return root;                                     // 같은 값은 넣지 않는다
}

void print_in_order(const Node *root) {
    if (root == NULL) {
        return;
    }
    print_in_order(root->left);                      // 작은 것들
    printf("%d ", root->key);
    print_in_order(root->right);                     // 큰 것들
}

void free_tree(Node *root) {
    if (root == NULL) {
        return;
    }
    free_tree(root->left);
    free_tree(root->right);
    free(root);                                      // 두 갈래를 해제한 뒤 자신을 해제한다
}

int main(void) {
    int keys[] = {40, 20, 60, 10, 30, 50};
    Node *root = NULL;
    for (int i = 0; i < 6; i++) {
        root = insert(root, keys[i]);
    }
    print_in_order(root);
    printf("\n");
    free_tree(root);
    return 0;
}
\`\`\`

\`\`\`output
10 20 30 40 50 60
\`\`\`

뒤섞어 넣었지만 왼쪽 → 자신 → 오른쪽 순서로 훑으면 정렬된 순서로 나온다. 만들어진 모양은 다음과 같다.

\`\`\`text
        40
      /    \
    20      60
   /  \    /
  10  30  50
\`\`\`

각 갈래도 다시 이진 탐색 트리이므로 재귀로 다루기 좋다. 모든 함수가 "트리가 비었으면 끝, 아니면 갈래에 맡긴다"는 같은 모양이다.

### 찾기는 한 길만 내려간다

30을 찾으면 40보다 작아 왼쪽, 20보다 커서 오른쪽으로 내려간다. 비교는 세 번이다. 비교 횟수는 노드의 수가 아니라 **트리의 높이**로 정해진다.

| 노드의 수 | 고르게 나뉜 트리의 높이 | 한 줄로 늘어선 트리의 높이 |
| --- | --- | --- |
| 7 | 3 | 7 |
| 1,000 | 10 | 1,000 |
| 1,000,000 | 20 | 1,000,000 |

1, 2, 3, 4, …처럼 **정렬된 순서로 넣으면** 모두 오른쪽에만 달려 연결 리스트와 같아진다. 실제로 쓰는 트리는 넣고 뺄 때마다 모양을 고르게 고친다. 레드-블랙 트리와 B-트리가 그런 구조다.

:::warn 흔한 오해: 부모를 먼저 해제해도 된다
\`free(root)\`를 먼저 부르면 \`root->left\`를 읽을 수 없다. 두 갈래를 모두 해제한 뒤 자신을 해제한다.
:::

:::warn 흔한 오해: 왼쪽 자식만 작으면 이진 탐색 트리다
바로 아래의 자식만이 아니라 왼쪽 갈래에 있는 **모든** 값이 작아야 한다. 40의 왼쪽에 20이 있고 그 20의 오른쪽에 50이 있으면, 20과 50의 관계는 맞아도 40의 왼쪽에 큰 값이 있어 규칙이 깨진다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "이진 탐색 트리에 값을 차례로 넣으며, 새 값이 놓인 깊이를 출력합니다. 맨 위의 깊이는 1입니다. 출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int keys[] = {50, 30, 70, 40}, left[4] = {0}, right[4] = {0};
    printf("1 ");
    for (int i = 1; i < 4; i++) {
        int at = 0, depth = 1, placed = 0;
        while (!placed) {
            int *child = keys[i] < keys[at] ? &left[at] : &right[at];
            depth++;
            if (*child == 0) {
                *child = i;
                placed = 1;
            } else {
                at = *child;
            }
        }
        printf("%d ", depth);
    }
    printf("\n");
    return 0;
}
`,
      expected: "1 2 2 3",
      explanation: "50이 맨 위(1)이고, 30은 그 왼쪽(2), 70은 오른쪽(2)에 놓인다. 40은 50보다 작아 왼쪽의 30으로 가고, 30보다 커서 그 오른쪽(3)에 놓인다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "값 1~7을 넣어 높이가 3인 이진 탐색 트리와 높이가 7인 트리가 되는 순서를 하나씩 쓰고, 7을 찾을 때의 비교 횟수를 비교하라.",
      answer: md`
4, 2, 6, 1, 3, 5, 7의 순서로 넣으면 4가 맨 위, 2와 6이 그 아래, 나머지가 셋째 줄에 놓여 높이가 3이다. 7은 4, 6, 7과 비교해 세 번 만에 찾는다.

1, 2, 3, 4, 5, 6, 7의 순서로 넣으면 모두 오른쪽에만 달려 높이가 7이다. 7을 찾으려면 일곱 번 비교한다. 연결 리스트를 훑는 것과 같다.
`,
      keyPoints: [
        "가운데 값부터 넣어 높이가 3인 순서를 썼다.",
        "정렬된 순서로 넣으면 높이가 7이라고 썼다.",
        "비교 횟수가 높이로 정해진다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "이진 탐색 트리를 왼쪽 → 자신 → 오른쪽 순서로 훑으면 값이 나오는 순서는?",
      choices: ["넣은 순서", "작은 값부터", "큰 값부터", "높은 곳부터"],
      answer: 1,
      explanation: "왼쪽의 모든 값은 자신보다 작고 오른쪽은 모두 크므로 정렬된 순서로 나온다. 왼쪽과 오른쪽을 바꾸어 훑으면 큰 값부터 나온다.",
    },
    {
      key: "c2",
      question: "노드가 1,000개인 이진 탐색 트리에서 값을 찾는 비교 횟수를 정하는 것은?",
      choices: ["트리의 높이", "넣은 값의 합", "가장 큰 값", "맨 위에 있는 값"],
      answer: 0,
      explanation: "한 번 비교할 때마다 한 단계 내려간다. 고르게 나뉘면 10번이면 되지만, 정렬된 순서로 넣어 한 줄이 되면 1,000번까지 비교한다.",
    },
    {
      key: "c3",
      question: "트리를 해제하는 함수에서 `free(root);`를 가장 먼저 부르면?",
      choices: [
        "왼쪽 갈래만 남는다.",
        "문제가 없다.",
        "자식이 자동으로 해제된다.",
        "이어서 읽는 `root->left`가 해제한 메모리를 읽는다.",
      ],
      answer: 3,
      explanation: "자식의 주소가 해제할 노드 안에 있다. 자식을 먼저 맡기고 자신을 마지막에 해제한다. `free`는 자식까지 따라가며 해제하지 않는다.",
    },
    {
      key: "c4",
      question: "전화번호부를 이름순으로 자주 출력하고, 새 이름도 자주 넣는다. 해시 테이블보다 이진 탐색 트리가 나은 까닭은?",
      choices: [
        "글을 담을 수 있어서",
        "메모리를 전혀 쓰지 않아서",
        "정렬하지 않아도 이름순으로 훑을 수 있어서",
        "찾기가 언제나 더 빨라서",
      ],
      answer: 2,
      explanation: "해시 테이블은 순서를 지키지 않으므로 출력할 때마다 정렬해야 한다. 찾기만 하면 해시 테이블이 대개 더 빠르고, 글은 두 구조 모두 담을 수 있다.",
    },
  ],
  references: [
    {
      title: "Open Data Structures (영문)",
      url: "https://opendatastructures.org/",
      note: "이진 탐색 트리와 높이를 고르게 하는 방법 (영문)",
    },
    {
      title: "MIT OCW · Practical Programming in C (영문)",
      url: "https://ocw.mit.edu/courses/6-087-practical-programming-in-c-january-iap-2010/",
      note: "C로 만드는 트리와 해시 테이블 (영문)",
    },
    {
      title: "Princeton COS 226 · Data Structures and Algorithms (영문)",
      url: "https://www.cs.princeton.edu/~rs/AlgsDS07/",
      note: "이진 탐색 트리의 평균과 가장 나쁜 경우 (영문)",
    },
  ],
});
