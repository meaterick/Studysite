import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "값 찾기, 높이, 가장 큰 값",
    prompt: md`
이진 탐색 트리의 내용을 확인하는 함수 세 개를 완성합니다. 트리에 값을 추가하는 \`insert\`와 트리를 해제하는 \`free_tree\`는 완성되어 있습니다.

**전달받는 값**

- \`root\`: 트리의 루트 주소입니다. 빈 트리이면 \`NULL\`입니다.
- \`key\`: \`contains\`가 찾을 값입니다.
- \`out\`: \`max_key\`가 결과를 저장할 변수의 주소입니다.

**반환하는 값과 규칙**

1. \`contains(root, key)\`는 트리에 \`key\`가 있으면 \`true\`, 없으면 \`false\`를 반환합니다. 노드마다 한 번 비교하고 왼쪽과 오른쪽 가운데 한쪽으로만 내려갑니다.
2. \`height(root)\`는 트리의 높이를 반환합니다. 빈 트리는 0, 노드가 하나이면 1입니다.
3. \`max_key(root, out)\`은 가장 큰 값을 \`*out\`에 저장하고 \`true\`를 반환합니다. 빈 트리이면 \`*out\`을 바꾸지 않고 \`false\`를 반환합니다.

**예**: 40, 20, 60, 10, 30, 50을 차례로 추가한 트리의 결과입니다.

| 호출 | 결과 |
| --- | --- |
| \`contains(root, 30)\` | \`true\` |
| \`contains(root, 35)\` | \`false\` |
| \`height(root)\` | 3 |
| \`max_key(root, &max)\` | \`true\`를 반환하고 \`max\`는 60 |

\`main\`은 \`contains\`의 결과를 \`%d\`로 출력하므로 \`true\`는 1, \`false\`는 0으로 나타납니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int key;
    struct Node *left, *right;
} Node;

Node *insert(Node *root, int key) {
    if (root == NULL) {
        Node *node = calloc(1, sizeof(*node));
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
    return root;
}

void free_tree(Node *root) {
    if (root != NULL) {
        free_tree(root->left);
        free_tree(root->right);
        free(root);
    }
}

bool contains(const Node *root, int key) {
    // TODO: key와 root->key를 비교해 왼쪽이나 오른쪽 한쪽으로만 내려갑니다.
    return false;
}

int height(const Node *root) {
    // TODO: 두 서브트리의 높이 가운데 큰 값에 1을 더해 반환합니다.
    return 0;
}

bool max_key(const Node *root, int *out) {
    // TODO: 가장 큰 값이 있는 노드까지 내려가 그 값을 *out에 저장합니다.
    return false;
}

int main(void) {
    int keys[] = {40, 20, 60, 10, 30, 50};
    Node *root = NULL;
    for (int i = 0; i < 6; i++) {
        root = insert(root, keys[i]);
    }
    int max = 0;
    max_key(root, &max);
    printf("30: %d, 35: %d\n", contains(root, 30), contains(root, 35));    // 30: 1, 35: 0
    printf("높이 %d, 가장 큰 값 %d\n", height(root), max);                    // 높이 3, 가장 큰 값 60
    free_tree(root);
    return 0;
}
`,
    tests: c`
static Node *build(const int keys[], int n) {
    Node *root = NULL;
    for (int i = 0; i < n; i++) {
        root = insert(root, keys[i]);
    }
    return root;
}

TEST("contains: 있는 값과 없는 값") {
    int keys[] = {40, 20, 60, 10, 30, 50};
    Node *root = build(keys, 6);
    for (int i = 0; i < 6; i++) {
        CHECK(contains(root, keys[i]), "추가한 값은 모두 찾아야 합니다");
    }
    CHECK(!contains(root, 35), "35는 추가하지 않은 값입니다");
    CHECK(!contains(root, 0), "0은 추가하지 않은 값입니다");
    CHECK(!contains(NULL, 1), "빈 트리에는 값이 없습니다");
    free_tree(root);
}

TEST("contains: 왼쪽과 오른쪽 가운데 한쪽으로만 내려간다") {
    Node wrong = {25, NULL, NULL};
    Node left = {20, NULL, NULL}, right = {60, &wrong, NULL}, root = {40, &left, &right};
    CHECK(!contains(&root, 25), "25는 40보다 작으므로 오른쪽 서브트리를 확인하지 않아야 합니다");
}

TEST("height: 두 서브트리 가운데 높은 쪽에 1을 더한다") {
    int even[] = {40, 20, 60, 10, 30, 50}, line[] = {1, 2, 3, 4, 5}, left[] = {9, 5, 7, 6};
    Node *a = build(even, 6), *b = build(line, 5), *c = build(left, 4);
    CHECK_EQ(height(a), 3, "40, 20, 60, 10, 30, 50을 차례로 추가한 트리의 높이");
    CHECK_EQ(height(b), 5, "1부터 5까지 차례로 추가한 트리의 높이");
    CHECK_EQ(height(c), 4, "9, 5, 7, 6을 차례로 추가한 트리의 높이");
    CHECK_EQ(height(NULL), 0, "빈 트리의 높이");
    free_tree(a);
    free_tree(b);
    free_tree(c);
}

TEST("max_key: 가장 큰 값") {
    int keys[] = {40, 20, 60, 10, 30, 50}, down[] = {9, 5, 7};
    Node *a = build(keys, 6), *b = build(down, 3);
    int max = -1;
    CHECK_EQ(max_key(a, &max), true, "값이 있는 트리에서 max_key의 반환값");
    CHECK_EQ(max, 60, "가장 큰 값");
    CHECK_EQ(max_key(b, &max), true, "루트에 오른쪽 자식이 없을 때 max_key의 반환값");
    CHECK_EQ(max, 9, "루트의 값이 가장 클 때 *out에 저장된 값");
    max = 123;
    CHECK_EQ(max_key(NULL, &max), false, "빈 트리에서 max_key의 반환값");
    CHECK_EQ(max, 123, "빈 트리일 때 *out의 값(바꾸지 않아야 합니다)");
    free_tree(a);
    free_tree(b);
}
`,
    hints: [
      "세 함수 모두 빈 트리인 경우(`root == NULL`)를 가장 먼저 처리합니다. 그다음 `contains`는 `key`와 `root->key`를 비교해 같으면 끝내고, 다르면 자식 한쪽에 같은 함수를 호출합니다. `height`는 두 자식에 모두 같은 함수를 호출합니다.",
      "`height`는 두 결과 가운데 큰 값에 1을 더합니다. 이 1은 현재 노드 자신을 센 수입니다. 가장 큰 값은 오른쪽 자식이 없을 때까지 오른쪽으로만 내려간 노드에 있습니다. 그 노드에 왼쪽 서브트리가 있어도 모두 더 작은 값이므로 확인하지 않습니다.",
      "`contains`는 빈 트리인 경우와 값이 같은 경우를 먼저 처리하고, 마지막에 다음 줄을 실행합니다. `조건 ? 값1 : 값2`는 조건이 참이면 값1, 거짓이면 값2입니다.\n\n`return contains(key < root->key ? root->left : root->right, key);`\n\n`height`는 두 높이를 먼저 구합니다.\n\n`int left = height(root->left), right = height(root->right);`\n\n`return (left > right ? left : right) + 1;`\n\n`max_key`는 `while (root->right != NULL)`의 본문에서 `root = root->right;`를 실행합니다. 반복이 끝나면 `*out = root->key;`를 실행하고 `true`를 반환합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int key;
    struct Node *left, *right;
} Node;

Node *insert(Node *root, int key) {
    if (root == NULL) {
        Node *node = calloc(1, sizeof(*node));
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
    return root;
}

void free_tree(Node *root) {
    if (root != NULL) {
        free_tree(root->left);
        free_tree(root->right);
        free(root);
    }
}

bool contains(const Node *root, int key) {
    if (root == NULL) {
        return false;
    }
    if (key == root->key) {
        return true;
    }
    return contains(key < root->key ? root->left : root->right, key);
}

int height(const Node *root) {
    if (root == NULL) {
        return 0;
    }
    int left = height(root->left), right = height(root->right);
    return (left > right ? left : right) + 1;
}

bool max_key(const Node *root, int *out) {
    if (root == NULL) {
        return false;
    }
    while (root->right != NULL) {
        root = root->right;
    }
    *out = root->key;
    return true;
}

int main(void) {
    int keys[] = {40, 20, 60, 10, 30, 50};
    Node *root = NULL;
    for (int i = 0; i < 6; i++) {
        root = insert(root, keys[i]);
    }
    int max = 0;
    max_key(root, &max);
    printf("30: %d, 35: %d\n", contains(root, 30), contains(root, 35));    // 30: 1, 35: 0
    printf("높이 %d, 가장 큰 값 %d\n", height(root), max);                    // 높이 3, 가장 큰 값 60
    free_tree(root);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "정렬된 배열로 높이가 가장 낮은 트리 만들기",
    prompt: md`
정렬된 값을 앞에서부터 추가하면 트리가 한 줄로 이어집니다. 가운데 값부터 배치해 높이가 가장 낮은 트리를 만드는 \`build_balanced\`와, 트리의 값을 작은 값부터 배열에 저장하는 \`to_array\`를 완성합니다.

**전달받는 값**

- \`values\`, \`n\`: 작은 값부터 정렬된 배열과 원소의 개수입니다.
- \`root\`: 값을 읽을 트리의 루트 주소입니다. 빈 트리이면 \`NULL\`입니다.
- \`out\`: 결과를 저장할 배열입니다. 모든 값을 저장할 만큼 크다고 가정합니다.

**반환하는 값과 규칙**

1. \`build_balanced(values, n)\`은 만든 트리의 루트 주소를 반환합니다. \`n\`이 0이면 \`NULL\`을 반환합니다.
2. 루트에는 \`n / 2\`번 원소를 저장합니다. 그 앞의 원소들로 왼쪽 서브트리를, 그 뒤의 원소들로 오른쪽 서브트리를 같은 방법으로 만듭니다.
3. \`to_array(root, out)\`은 \`out\`의 0번 원소부터 작은 값의 순서로 저장하고, 저장한 개수를 반환합니다. 빈 트리이면 0을 반환합니다.

**예**: \`values\`가 \`{1, 2, 3, 4, 5, 6, 7}\`이면 루트는 3번 원소인 4입니다. 왼쪽 서브트리는 1, 2, 3으로, 오른쪽 서브트리는 5, 6, 7로 만듭니다. 이 트리로 \`to_array\`를 호출하면 \`out\`은 처음의 배열과 같아지고 7을 반환합니다.

\`new_node\`와 \`free_tree\`는 완성되어 있습니다. \`new_node(key, left, right)\`는 값과 두 자식의 주소를 저장한 새 노드를 만들어 그 주소를 반환합니다. 메모리는 부족하지 않다고 가정합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int key;
    struct Node *left, *right;
} Node;

Node *new_node(int key, Node *left, Node *right) {
    Node *node = malloc(sizeof(*node));
    if (node == NULL) {
        exit(1);
    }
    *node = (Node){key, left, right};
    return node;
}

void free_tree(Node *root) {
    if (root != NULL) {
        free_tree(root->left);
        free_tree(root->right);
        free(root);
    }
}

Node *build_balanced(const int values[], int n) {
    // TODO: 가운데 값을 루트로 하고, 앞의 원소와 뒤의 원소로 두 서브트리를 만듭니다.
    return NULL;
}

int to_array(const Node *root, int out[]) {
    // TODO: 왼쪽 서브트리, 자신, 오른쪽 서브트리 순서로 저장하고 개수를 반환합니다.
    return 0;
}

int main(void) {
    int values[] = {1, 2, 3, 4, 5, 6, 7}, out[7];
    Node *root = build_balanced(values, 7);
    printf("맨 위 %d\n", root == NULL ? 0 : root->key);    // 맨 위 4
    int n = to_array(root, out);
    printf("%d개:", n);
    for (int i = 0; i < n; i++) {
        printf(" %d", out[i]);                               // 7개: 1 2 3 4 5 6 7
    }
    printf("\n");
    free_tree(root);
    return 0;
}
`,
    tests: c`
static int tree_height(const Node *root) {
    if (root == NULL) {
        return 0;
    }
    int l = tree_height(root->left), r = tree_height(root->right);
    return (l > r ? l : r) + 1;
}

TEST("build_balanced: 가운데 값이 루트가 된다") {
    int values[] = {1, 2, 3, 4, 5, 6, 7};
    Node *root = build_balanced(values, 7);
    CHECK(root != NULL, "값이 있으면 루트의 주소를 반환해야 합니다");
    CHECK_EQ(root->key, 4, "루트의 값");
    CHECK(root->left != NULL && root->right != NULL, "루트에 두 자식이 모두 있어야 합니다");
    CHECK_EQ(root->left->key, 2, "루트의 왼쪽 자식의 값");
    CHECK_EQ(root->right->key, 6, "루트의 오른쪽 자식의 값");
    free_tree(root);
}

TEST("build_balanced: 높이가 가장 낮다") {
    int values[1000];
    for (int i = 0; i < 1000; i++) {
        values[i] = i;
    }
    Node *a = build_balanced(values, 7), *b = build_balanced(values, 8), *c = build_balanced(values, 1000);
    CHECK_EQ(tree_height(a), 3, "값이 7개일 때의 높이");
    CHECK_EQ(tree_height(b), 4, "값이 8개일 때의 높이");
    CHECK_EQ(tree_height(c), 10, "값이 1,000개일 때의 높이");
    free_tree(a);
    free_tree(b);
    free_tree(c);
}

TEST("to_array: 작은 값부터 저장한다") {
    Node a = {10, NULL, NULL}, c = {30, NULL, NULL}, b = {20, &a, &c}, e = {50, NULL, NULL}, root = {40, &b, &e};
    int out[5] = {0};
    CHECK_EQ(to_array(&root, out), 5, "to_array의 반환값(저장한 개수)");
    for (int i = 0; i < 5; i++) {
        CHECK_EQ(out[i], (i + 1) * 10, "out의 %d번 원소", i);
    }
}

TEST("배열로 트리를 만들고 다시 배열에 저장하면 처음과 같다") {
    int values[100], out[100];
    for (int i = 0; i < 100; i++) {
        values[i] = i * i;
    }
    for (int n = 0; n <= 100; n += 25) {
        Node *root = build_balanced(values, n);
        CHECK_EQ(to_array(root, out), n, "값이 %d개일 때 to_array의 반환값", n);
        for (int i = 0; i < n; i++) {
            CHECK_EQ(out[i], values[i], "값이 %d개일 때 out의 %d번 원소", n, i);
        }
        free_tree(root);
    }
    CHECK_NO_LEAK("모두 해제한 뒤");
}

TEST("값이 없으면 NULL과 0") {
    int out[1];
    CHECK(build_balanced(NULL, 0) == NULL, "값이 없으면 빈 트리입니다");
    CHECK_EQ(to_array(NULL, out), 0, "빈 트리에서 to_array의 반환값");
}
`,
    hints: [
      "두 함수 모두 비어 있는 경우(`n == 0`, `root == NULL`)를 먼저 처리합니다. `build_balanced`에서는 가운데 인덱스 `mid = n / 2`를 구합니다. 앞의 원소는 `values`부터 `mid`개이고, 뒤의 원소는 `values + mid + 1`부터 시작합니다. 이 두 구간으로 같은 함수를 호출해 두 서브트리를 만듭니다.",
      "가운데 값은 앞과 뒤 어느 구간에도 포함하지 않습니다. 그래서 뒤의 원소는 `n - mid`개가 아니라 `n - mid - 1`개입니다. `to_array`에서 자신의 값을 저장할 위치는 왼쪽 서브트리에서 저장한 개수와 같습니다. 그 개수는 왼쪽 자식으로 호출한 `to_array`의 반환값입니다.",
      "`build_balanced`는 두 서브트리를 만든 뒤 루트를 만듭니다.\n\n`Node *left = build_balanced(values, mid);`\n\n`Node *right = build_balanced(values + mid + 1, n - mid - 1);`\n\n`return new_node(values[mid], left, right);`\n\n`to_array`는 왼쪽에서 저장한 개수를 이용합니다.\n\n`int count = to_array(root->left, out);`\n\n`out[count] = root->key;`\n\n`return count + 1 + to_array(root->right, out + count + 1);`",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int key;
    struct Node *left, *right;
} Node;

Node *new_node(int key, Node *left, Node *right) {
    Node *node = malloc(sizeof(*node));
    if (node == NULL) {
        exit(1);
    }
    *node = (Node){key, left, right};
    return node;
}

void free_tree(Node *root) {
    if (root != NULL) {
        free_tree(root->left);
        free_tree(root->right);
        free(root);
    }
}

Node *build_balanced(const int values[], int n) {
    if (n == 0) {
        return NULL;
    }
    int mid = n / 2;
    Node *left = build_balanced(values, mid);
    Node *right = build_balanced(values + mid + 1, n - mid - 1);
    return new_node(values[mid], left, right);
}

int to_array(const Node *root, int out[]) {
    if (root == NULL) {
        return 0;
    }
    int left = to_array(root->left, out);
    out[left] = root->key;
    return left + 1 + to_array(root->right, out + left + 1);
}

int main(void) {
    int values[] = {1, 2, 3, 4, 5, 6, 7}, out[7];
    Node *root = build_balanced(values, 7);
    printf("맨 위 %d\n", root == NULL ? 0 : root->key);    // 맨 위 4
    int n = to_array(root, out);
    printf("%d개:", n);
    for (int i = 0; i < n; i++) {
        printf(" %d", out[i]);                               // 7개: 1 2 3 4 5 6 7
    }
    printf("\n");
    free_tree(root);
    return 0;
}
`,
  },
]);
