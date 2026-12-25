import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "주소를 전달받아 변수의 값 바꾸기",
    prompt: md`
\`main\`에 있는 변수의 주소를 전달받아 값을 바꾸는 함수 두 개를 완성합니다. 두 함수 모두 반환하는 값은 없습니다.

\`raise_to(value, minimum)\`은 변수의 값이 최솟값보다 작지 않게 합니다.

- **전달받는 값**: \`value\`는 \`int\` 변수의 주소이고, \`minimum\`은 최솟값입니다.
- **규칙**: \`value\`가 가리키는 변수의 값이 \`minimum\`보다 작으면 그 변수에 \`minimum\`을 저장합니다. 작지 않으면 바꾸지 않습니다.

\`sort_two(a, b)\`는 두 변수의 값을 작은 순서로 정리합니다.

- **전달받는 값**: \`a\`와 \`b\`는 각각 \`int\` 변수의 주소입니다.
- **규칙**: 실행한 뒤 두 값 가운데 작은 값은 \`a\`가 가리키는 변수에, 큰 값은 \`b\`가 가리키는 변수에 있어야 합니다.

| 호출하기 전 | 호출 | 호출한 뒤 |
| --- | --- | --- |
| \`price\`는 300 | \`raise_to(&price, 500)\` | \`price\`는 500 |
| \`price\`는 700 | \`raise_to(&price, 500)\` | \`price\`는 700 |
| \`x\`는 9, \`y\`는 4 | \`sort_two(&x, &y)\` | \`x\`는 4, \`y\`는 9 |
| \`x\`는 -2, \`y\`는 3 | \`sort_two(&x, &y)\` | \`x\`는 -2, \`y\`는 3 |
`,
    starter: c`
#include <stdio.h>

void raise_to(int *value, int minimum) {
    // TODO: *value가 minimum보다 작으면 *value에 minimum을 저장합니다.
}

void sort_two(int *a, int *b) {
    // TODO: *a가 *b보다 크면 두 변수의 값을 서로 바꿉니다.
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
TEST("raise_to: 최솟값보다 작으면 최솟값을 저장한다") {
    int v = 300;
    raise_to(&v, 500);
    CHECK_EQ(v, 500, "값이 300이고 최솟값이 500일 때");
    v = -8;
    raise_to(&v, 0);
    CHECK_EQ(v, 0, "값이 -8이고 최솟값이 0일 때");
}

TEST("raise_to: 최솟값보다 작지 않으면 바꾸지 않는다") {
    int v = 700;
    raise_to(&v, 500);
    CHECK_EQ(v, 700, "값이 700이고 최솟값이 500일 때");
}

TEST("sort_two: 첫 번째 변수의 값이 더 크면 서로 바꾼다") {
    int x = 9, y = 4;
    sort_two(&x, &y);
    CHECK_EQ(x, 4, "첫 번째 변수의 값");
    CHECK_EQ(y, 9, "두 번째 변수의 값");
}

TEST("sort_two: 이미 작은 순서이면 바꾸지 않는다") {
    int x = -2, y = 3;
    sort_two(&x, &y);
    CHECK_EQ(x, -2, "첫 번째 변수의 값");
    CHECK_EQ(y, 3, "두 번째 변수의 값");
}
`,
    hints: [
      "매개변수 `value`, `a`, `b`에는 주소가 저장되어 있으므로, 변수의 값을 읽거나 바꿀 때는 앞에 `*`를 붙입니다. `raise_to`부터 작성합니다. `if`로 `*value`와 `minimum`을 비교하고, `*value`가 더 작을 때만 대입합니다. `sort_two`도 먼저 `*a`와 `*b`를 비교합니다.",
      "`sort_two`에서 `*a = *b;`를 먼저 실행하면 `*a`의 원래 값이 없어집니다. 그 전에 `int kept = *a;`로 원래 값을 따로 저장합니다. `int *kept = a;`로 작성하면 값이 아니라 주소가 복사되므로 원래 값이 남지 않습니다.",
      "`raise_to`에는 `if (*value < minimum) { *value = minimum; }`을 작성합니다. `sort_two`에는 `if (*a > *b) { int kept = *a; *a = *b; *b = kept; }`를 작성합니다.",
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
    title: "찾은 원소의 주소 반환하기",
    prompt: md`
재고 수량을 저장한 배열에서 값을 찾아 다른 값으로 바꾸는 함수 두 개를 완성합니다. \`replace_first\`는 \`find\`를 호출해 바꿀 원소를 찾습니다.

\`find(values, n, target)\`은 값이 있는 원소를 찾습니다.

- **전달받는 값**: \`int\` 배열 \`values\`, 원소의 개수 \`n\`, 찾을 값 \`target\`입니다.
- **반환하는 값**: \`target\`과 같은 **첫 번째 원소의 주소**입니다. 같은 원소가 없으면 \`NULL\`입니다.

\`replace_first(values, n, from, to)\`는 찾은 원소의 값을 바꿉니다.

- **전달받는 값**: 배열 \`values\`, 원소의 개수 \`n\`, 찾을 값 \`from\`, 새로 저장할 값 \`to\`입니다.
- **반환하는 값**: 값을 바꾸었으면 \`true\`, 찾지 못했으면 \`false\`입니다.

1. \`from\`과 같은 원소가 여러 개이면 첫 번째 원소만 바꿉니다.
2. 찾지 못하면 배열을 바꾸지 않습니다.

\`bool\`은 참 \`true\`와 거짓 \`false\`를 저장하는 자료형이며, \`<stdbool.h>\`를 포함하면 쓸 수 있습니다. \`%d\`로 출력하면 \`true\`는 1, \`false\`는 0입니다.

\`stock\`이 \`{5, 0, 12, 0}\`일 때 결과는 다음과 같습니다.

| 호출 | 반환값 | 호출한 뒤의 \`stock\` |
| --- | --- | --- |
| \`find(stock, 4, 0)\` | \`&stock[1]\` | \`{5, 0, 12, 0}\` |
| \`find(stock, 4, 7)\` | \`NULL\` | \`{5, 0, 12, 0}\` |
| \`replace_first(stock, 4, 0, 20)\` | \`true\` | \`{5, 20, 12, 0}\` |
| \`replace_first(stock, 4, 99, 1)\` | \`false\` | \`{5, 0, 12, 0}\` |
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

int *find(int values[], int n, int target) {
    // TODO: target과 같은 첫 번째 원소를 찾으면 그 원소의 주소를 반환합니다.
    return NULL;
}

bool replace_first(int values[], int n, int from, int to) {
    int *found = find(values, n, from);
    // TODO: found가 NULL이 아니면 찾은 원소에 to를 저장하고 true를 반환합니다.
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
TEST("find: 값이 같은 첫 번째 원소의 주소를 반환한다") {
    int a[] = {5, 0, 12, 0};
    CHECK(find(a, 4, 0) == &a[1], "0은 1번 원소에 처음 나오므로 &a[1]을 반환해야 합니다");
    CHECK(find(a, 4, 5) == &a[0], "5는 0번 원소에 있으므로 &a[0]을 반환해야 합니다");
}

TEST("find: 찾는 값이 없으면 NULL을 반환한다") {
    int a[] = {5, 0, 12, 0};
    CHECK(find(a, 4, 7) == NULL, "7은 배열에 없으므로 NULL을 반환해야 합니다");
    CHECK(find(a, 2, 12) == NULL, "n이 2이고 앞의 두 원소에는 12가 없으므로 NULL을 반환해야 합니다");
}

TEST("replace_first: 첫 번째로 찾은 원소만 바꾼다") {
    int a[] = {5, 0, 12, 0};
    CHECK_EQ(replace_first(a, 4, 0, 20), true, "0을 20으로 바꿀 때의 반환값");
    CHECK_EQ(a[1], 20, "첫 번째 0이 있던 1번 원소의 값");
    CHECK_EQ(a[3], 0, "두 번째 0이 있던 3번 원소의 값");
}

TEST("replace_first: 찾는 값이 없으면 바꾸지 않고 false를 반환한다") {
    int a[] = {1, 2};
    CHECK_EQ(replace_first(a, 2, 9, 0), false, "배열에 없는 9를 바꾸려고 할 때의 반환값");
    CHECK_EQ(a[0], 1, "0번 원소의 값");
    CHECK_EQ(a[1], 2, "1번 원소의 값");
}
`,
    hints: [
      "`find`부터 작성합니다. `for` 문으로 0번 원소부터 마지막 원소까지 차례로 `target`과 비교합니다. 같은 값이 나오면 바로 그 원소의 주소를 반환합니다. 반복이 끝날 때까지 나오지 않으면 `NULL`을 반환합니다. `replace_first`는 `find`가 반환한 `found`를 확인하고 작성합니다.",
      "`find`가 반환할 것은 원소의 값이 아니라 주소 `&values[i]`입니다. `int copy = values[i]; return &copy;`처럼 지역 변수의 주소를 반환하면 함수가 끝난 뒤에는 쓸 수 없습니다. `replace_first`에서는 `*found`를 사용하기 전에 `found`가 `NULL`인지 확인합니다.",
      "`find`의 반복문 안에는 `if (values[i] == target) { return &values[i]; }`를 작성합니다. `replace_first`에는 `if (found == NULL) { return false; }`를 먼저 작성하고, 이어서 `*found = to; return true;`를 작성합니다.",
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
