import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "찾기, 높이, 가장 큰 값",
    prompt: md`
이진 탐색 트리를 읽는 세 함수를 완성합니다. 트리를 만드는 \`insert\`와 \`free_tree\`는 완성되어 있습니다.

- \`contains(root, key)\`는 값이 있는지 돌려줍니다. 모든 노드를 훑지 않고 한 길로만 내려갑니다.
- \`height(root)\`는 트리의 높이를 돌려줍니다. 빈 트리는 0, 노드가 하나이면 1입니다.
- \`max_key(root, out)\`은 가장 큰 값을 \`*out\`에 쓰고 \`true\`를 돌려줍니다. 빈 트리이면 \`false\`입니다.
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
    // TODO: 비교하며 왼쪽이나 오른쪽으로 내려갑니다.
    return false;
}

int height(const Node *root) {
    // TODO: 두 갈래 가운데 높은 쪽 + 1입니다.
    return 0;
}

bool max_key(const Node *root, int *out) {
    // TODO: 가장 큰 값은 어느 쪽 끝에 있습니까?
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
        CHECK(contains(root, keys[i]), "넣은 값은 모두 찾습니다");
    }
    CHECK(!contains(root, 35), "35는 넣지 않았습니다");
    CHECK(!contains(root, 0), "0은 넣지 않았습니다");
    CHECK(!contains(NULL, 1), "빈 트리에는 아무것도 없습니다");
    free_tree(root);
}

TEST("contains: 한 길로만 내려간다") {
    Node wrong = {25, NULL, NULL};
    Node left = {20, NULL, NULL}, right = {60, &wrong, NULL}, root = {40, &left, &right};
    CHECK(!contains(&root, 25), "25는 40보다 작으므로 오른쪽 갈래를 보지 않습니다");
}

TEST("height: 높은 쪽 갈래를 따른다") {
    int even[] = {40, 20, 60, 10, 30, 50}, line[] = {1, 2, 3, 4, 5}, left[] = {9, 5, 7, 6};
    Node *a = build(even, 6), *b = build(line, 5), *c = build(left, 4);
    CHECK_EQ(height(a), 3, "40, 20, 60, 10, 30, 50을 넣었을 때");
    CHECK_EQ(height(b), 5, "1부터 5까지 차례로 넣었을 때");
    CHECK_EQ(height(c), 4, "9, 5, 7, 6을 넣었을 때");
    CHECK_EQ(height(NULL), 0, "빈 트리");
    free_tree(a);
    free_tree(b);
    free_tree(c);
}

TEST("max_key: 가장 큰 값") {
    int keys[] = {40, 20, 60, 10, 30, 50}, down[] = {9, 5, 7};
    Node *a = build(keys, 6), *b = build(down, 3);
    int max = -1;
    CHECK_EQ(max_key(a, &max), true, "돌려준 값");
    CHECK_EQ(max, 60, "가장 큰 값");
    CHECK_EQ(max_key(b, &max), true, "오른쪽 갈래가 없을 때 돌려준 값");
    CHECK_EQ(max, 9, "맨 위가 가장 클 때");
    max = 123;
    CHECK_EQ(max_key(NULL, &max), false, "빈 트리에서 돌려준 값");
    CHECK_EQ(max, 123, "빈 트리에서는 *out을 바꾸지 않는다");
    free_tree(a);
    free_tree(b);
}
`,
    hints: [
      "세 함수 모두 빈 트리(`root == NULL`)를 먼저 다룹니다. 그다음 `contains`는 한쪽으로, `height`는 양쪽으로 갑니다.",
      "가장 큰 값은 오른쪽으로 더 내려갈 수 없는 노드에 있습니다. 그 노드에 왼쪽 갈래가 있어도 모두 자신보다 작으므로 볼 필요가 없습니다.",
      "`if (root == NULL) return false; if (key == root->key) return true; return contains(key < root->key ? root->left : root->right, key);`이고, `height`는 `int l = height(root->left), r = height(root->right); return (l > r ? l : r) + 1;`입니다.",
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
    title: "정렬된 배열로 고른 트리 만들기",
    prompt: md`
정렬된 배열로 높이가 가장 낮은 트리를 만드는 \`build_balanced\`와, 트리의 값을 정렬된 순서로 배열에 옮기는 \`to_array\`를 완성합니다.

- \`build_balanced(values, n)\`은 **가운데 값**을 맨 위에 두고, 앞의 절반과 뒤의 절반으로 왼쪽과 오른쪽을 만듭니다. 값이 없으면 \`NULL\`입니다. 가운데는 \`n / 2\`번입니다.
- \`to_array(root, out)\`은 작은 값부터 \`out\`에 쓰고, 쓴 개수를 돌려줍니다. \`out\`의 크기는 넉넉하다고 가정합니다.

\`new_node\`와 \`free_tree\`는 완성되어 있습니다. 메모리는 모자라지 않는다고 가정합니다.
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
    // TODO: 가운데 값을 맨 위에 두고 두 절반을 갈래로 만듭니다.
    return NULL;
}

int to_array(const Node *root, int out[]) {
    // TODO: 왼쪽, 자신, 오른쪽 순서로 쓰고 개수를 돌려줍니다.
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

TEST("가운데 값이 맨 위에 온다") {
    int values[] = {1, 2, 3, 4, 5, 6, 7};
    Node *root = build_balanced(values, 7);
    CHECK(root != NULL, "값이 있으면 트리를 돌려줍니다");
    CHECK_EQ(root->key, 4, "맨 위의 값");
    CHECK(root->left != NULL && root->right != NULL, "두 갈래가 모두 있습니다");
    CHECK_EQ(root->left->key, 2, "왼쪽의 값");
    CHECK_EQ(root->right->key, 6, "오른쪽의 값");
    free_tree(root);
}

TEST("높이가 가장 낮다") {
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

TEST("to_array: 정렬된 순서로 옮긴다") {
    Node a = {10, NULL, NULL}, c = {30, NULL, NULL}, b = {20, &a, &c}, e = {50, NULL, NULL}, root = {40, &b, &e};
    int out[5] = {0};
    CHECK_EQ(to_array(&root, out), 5, "쓴 개수");
    for (int i = 0; i < 5; i++) {
        CHECK_EQ(out[i], (i + 1) * 10, "%d번 칸", i);
    }
}

TEST("만들고 다시 옮기면 처음과 같다") {
    int values[100], out[100];
    for (int i = 0; i < 100; i++) {
        values[i] = i * i;
    }
    for (int n = 0; n <= 100; n += 25) {
        Node *root = build_balanced(values, n);
        CHECK_EQ(to_array(root, out), n, "값이 %d개일 때 쓴 개수", n);
        for (int i = 0; i < n; i++) {
            CHECK_EQ(out[i], values[i], "값이 %d개일 때 %d번 칸", n, i);
        }
        free_tree(root);
    }
    CHECK_NO_LEAK("모두 해제한 뒤");
}

TEST("값이 없으면 NULL과 0") {
    int out[1];
    CHECK(build_balanced(NULL, 0) == NULL, "값이 없으면 빈 트리입니다");
    CHECK_EQ(to_array(NULL, out), 0, "빈 트리에서 쓴 개수");
}
`,
    hints: [
      "가운데가 `mid = n / 2`번이면 앞의 절반은 `values`부터 `mid`개이고, 뒤의 절반은 그다음 칸부터입니다. 가운데 값은 어느 쪽에도 들어가지 않습니다.",
      "`to_array`에서 왼쪽을 옮긴 개수를 알아야 자신을 쓸 자리를 정할 수 있습니다. 반환값이 바로 그 개수입니다.",
      "`return new_node(values[mid], build_balanced(values, mid), build_balanced(values + mid + 1, n - mid - 1));`이고, `int left = to_array(root->left, out); out[left] = root->key; return left + 1 + to_array(root->right, out + left + 1);`입니다.",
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
