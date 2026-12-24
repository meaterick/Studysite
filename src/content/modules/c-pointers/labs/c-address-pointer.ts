import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "주소로 변수 바꾸기",
    prompt: md`
호출한 쪽의 변수를 바꾸는 두 함수를 완성합니다.

- \`raise_to(value, minimum)\`은 \`value\`가 가리키는 값이 \`minimum\`보다 작으면 \`minimum\`으로 올립니다. 작지 않으면 그대로 둡니다.
- \`sort_two(a, b)\`는 두 값 가운데 작은 값이 \`*a\`, 큰 값이 \`*b\`가 되게 합니다.
`,
    starter: c`
#include <stdio.h>

void raise_to(int *value, int minimum) {
    // TODO: *value가 minimum보다 작으면 바꿉니다.
}

void sort_two(int *a, int *b) {
    // TODO: *a가 *b보다 크면 두 값을 맞바꿉니다.
}

int main(void) {
    int price = 300;
    raise_to(&price, 500);
    printf("%d\n", price);        // 500

    int x = 9, y = 4;
    sort_two(&x, &y);
    printf("%d %d\n", x, y);      // 4 9
    return 0;
}
`,
    tests: c`
TEST("raise_to: 작으면 올린다") {
    int v = 300;
    raise_to(&v, 500);
    CHECK_EQ(v, 500, "300을 500으로 올린 결과");
    v = -8;
    raise_to(&v, 0);
    CHECK_EQ(v, 0, "-8을 0으로 올린 결과");
}

TEST("raise_to: 작지 않으면 그대로 둔다") {
    int v = 700;
    raise_to(&v, 500);
    CHECK_EQ(v, 700, "700에 최솟값 500을 주었을 때");
}

TEST("sort_two: 큰 값이 앞에 있으면 맞바꾼다") {
    int x = 9, y = 4;
    sort_two(&x, &y);
    CHECK_EQ(x, 4, "앞의 값");
    CHECK_EQ(y, 9, "뒤의 값");
}

TEST("sort_two: 이미 순서가 맞으면 그대로 둔다") {
    int x = -2, y = 3;
    sort_two(&x, &y);
    CHECK_EQ(x, -2, "앞의 값");
    CHECK_EQ(y, 3, "뒤의 값");
}
`,
    hints: [
      "매개변수에는 주소가 들어 있습니다. 값을 읽거나 쓸 때는 언제나 앞에 `*`를 붙입니다.",
      "맞바꿀 때 한쪽을 먼저 덮어쓰면 원래 값이 사라집니다. `int kept = *a;`처럼 하나를 따로 담아 둡니다. `int *kept = a;`는 값이 아니라 주소를 복사합니다.",
      "`if (*value < minimum) { *value = minimum; }`, `if (*a > *b) { int kept = *a; *a = *b; *b = kept; }`입니다.",
    ],
    solution: c`
#include <stdio.h>

void raise_to(int *value, int minimum) {
    if (*value < minimum) {
        *value = minimum;
    }
}

void sort_two(int *a, int *b) {
    if (*a > *b) {
        int kept = *a;
        *a = *b;
        *b = kept;
    }
}

int main(void) {
    int price = 300;
    raise_to(&price, 500);
    printf("%d\n", price);        // 500

    int x = 9, y = 4;
    sort_two(&x, &y);
    printf("%d %d\n", x, y);      // 4 9
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "찾은 자리를 돌려주기",
    prompt: md`
재고 목록에서 값을 찾아 고치는 코드입니다. 두 함수를 완성합니다.

- \`find(values, n, target)\`은 \`target\`과 같은 **첫 번째 원소의 주소**를 돌려줍니다. 없으면 \`NULL\`입니다.
- \`replace_first(values, n, from, to)\`는 \`find\`로 찾은 자리의 값을 \`to\`로 바꾸고 \`true\`를 돌려줍니다. 없으면 아무것도 바꾸지 않고 \`false\`를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

int *find(int values[], int n, int target) {
    // TODO: 찾으면 그 원소의 주소를 돌려줍니다.
    return NULL;
}

bool replace_first(int values[], int n, int from, int to) {
    int *found = find(values, n, from);
    // TODO: 찾았는지 확인하고 값을 바꿉니다.
    return false;
}

int main(void) {
    int stock[] = {5, 0, 12, 0};
    printf("%d\n", replace_first(stock, 4, 0, 20));                       // 1
    printf("%d %d %d %d\n", stock[0], stock[1], stock[2], stock[3]);      // 5 20 12 0
    printf("%d\n", replace_first(stock, 4, 99, 1));                       // 0
    return 0;
}
`,
    tests: c`
TEST("find: 첫 번째로 같은 원소의 주소를 돌려준다") {
    int a[] = {5, 0, 12, 0};
    CHECK(find(a, 4, 0) == &a[1], "0은 1번 칸에 처음 나옵니다");
    CHECK(find(a, 4, 5) == &a[0], "5는 0번 칸에 있습니다");
}

TEST("find: 없으면 NULL") {
    int a[] = {5, 0, 12, 0};
    CHECK(find(a, 4, 7) == NULL, "7은 없으므로 NULL입니다");
    CHECK(find(a, 2, 12) == NULL, "앞의 두 칸에는 12가 없습니다");
}

TEST("replace_first: 처음 것 하나만 바꾼다") {
    int a[] = {5, 0, 12, 0};
    CHECK_EQ(replace_first(a, 4, 0, 20), true, "0을 20으로 바꿀 때 돌려준 값");
    CHECK_EQ(a[1], 20, "처음 나온 0이 있던 칸");
    CHECK_EQ(a[3], 0, "두 번째 0이 있던 칸");
}

TEST("replace_first: 없으면 바꾸지 않고 false") {
    int a[] = {1, 2};
    CHECK_EQ(replace_first(a, 2, 9, 0), false, "없는 값 9를 바꿀 때 돌려준 값");
    CHECK_EQ(a[0], 1, "0번 칸");
    CHECK_EQ(a[1], 2, "1번 칸");
}
`,
    hints: [
      "`find`는 배열을 처음부터 보다가 같은 값을 만나는 즉시 그 칸의 주소를 돌려줍니다.",
      "돌려줄 것은 값이 아니라 `&values[i]`입니다. `int copy = values[i]; return &copy;`처럼 지역 변수의 주소를 돌려주면 함수가 끝난 뒤 쓸 수 없습니다.",
      "`replace_first`는 `if (found == NULL) { return false; } *found = to; return true;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

int *find(int values[], int n, int target) {
    for (int i = 0; i < n; i++) {
        if (values[i] == target) {
            return &values[i];
        }
    }
    return NULL;
}

bool replace_first(int values[], int n, int from, int to) {
    int *found = find(values, n, from);
    if (found == NULL) {
        return false;
    }
    *found = to;
    return true;
}

int main(void) {
    int stock[] = {5, 0, 12, 0};
    printf("%d\n", replace_first(stock, 4, 0, 20));                       // 1
    printf("%d %d %d %d\n", stock[0], stock[1], stock[2], stock[3]);      // 5 20 12 0
    printf("%d\n", replace_first(stock, 4, 99, 1));                       // 0
    return 0;
}
`,
  },
]);
