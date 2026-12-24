import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "늘어나는 목록 만들기",
    prompt: md`
정수를 담는 목록의 두 함수를 완성합니다.

- \`list_push(list, value)\`는 맨 뒤에 값을 넣고 \`true\`를 돌려줍니다. 자리가 없으면 용량을 **두 배**로 늘립니다. 처음 용량은 4입니다.
- 메모리를 받지 못하면 목록을 바꾸지 않고 \`false\`를 돌려줍니다. 이미 담긴 값도 잃지 않아야 합니다.
- \`list_free(list)\`는 메모리를 해제하고 빈 목록으로 되돌립니다. 되돌린 목록은 다시 쓸 수 있습니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    int length;
    int capacity;
} IntList;

bool list_push(IntList *list, int value) {
    // TODO: 자리가 없으면 늘리고, 맨 뒤에 넣습니다.
    return false;
}

void list_free(IntList *list) {
    // TODO: 메모리를 해제하고 빈 목록으로 되돌립니다.
}

int main(void) {
    IntList list = {0};
    for (int i = 1; i <= 6; i++) {
        list_push(&list, i * 10);
    }
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);    // 길이 6, 용량 8
    list_free(&list);
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);    // 길이 0, 용량 0
    return 0;
}
`,
    tests: c`
TEST("넣은 순서대로 담긴다") {
    IntList list = {0};
    for (int i = 0; i < 100; i++) {
        CHECK_EQ(list_push(&list, i * 3), true, "%d번째로 넣은 결과", i + 1);
    }
    CHECK_EQ(list.length, 100, "길이");
    for (int i = 0; i < 100; i++) {
        CHECK_EQ(list.data[i], i * 3, "%d번 칸", i);
    }
    list_free(&list);
}

TEST("용량은 4에서 시작해 두 배씩 늘어난다") {
    IntList list = {0};
    list_push(&list, 1);
    CHECK_EQ(list.capacity, 4, "하나 넣었을 때의 용량");
    for (int i = 0; i < 4; i++) {
        list_push(&list, 1);
    }
    CHECK_EQ(list.capacity, 8, "다섯 개 넣었을 때의 용량");
    for (int i = 0; i < 4; i++) {
        list_push(&list, 1);
    }
    CHECK_EQ(list.capacity, 16, "아홉 개 넣었을 때의 용량");
    CHECK_EQ(MALLOC_CALLS(), 3, "메모리를 받은 횟수");
    list_free(&list);
}

TEST("메모리를 받지 못하면 목록이 그대로 남는다") {
    IntList list = {0};
    for (int i = 0; i < 4; i++) {
        list_push(&list, i + 1);
    }
    FAIL_MALLOC(1);
    CHECK_EQ(list_push(&list, 99), false, "늘리지 못했을 때 돌려준 값");
    CHECK_EQ(list.length, 4, "길이");
    CHECK_EQ(list.capacity, 4, "용량");
    CHECK(list.data != NULL, "담긴 값의 주소를 잃지 않습니다");
    CHECK_EQ(list.data[3], 4, "마지막 값");
    CHECK_EQ(list_push(&list, 5), true, "그다음에 다시 넣은 결과");
    list_free(&list);
}

TEST("list_free 뒤에는 빈 목록이고 다시 쓸 수 있다") {
    IntList list = {0};
    list_push(&list, 1);
    list_free(&list);
    CHECK(list.data == NULL, "주소가 NULL로 돌아갑니다");
    CHECK_EQ(list.length, 0, "길이");
    CHECK_EQ(list.capacity, 0, "용량");
    CHECK_EQ(list_push(&list, 7), true, "다시 넣은 결과");
    CHECK_EQ(list.data[0], 7, "0번 칸");
    list_free(&list);
    CHECK_NO_LEAK("모두 해제한 뒤");
}
`,
    hints: [
      "`list->length == list->capacity`일 때만 늘립니다. 새 용량을 지역 변수에 구해 두고, 메모리를 받은 것을 확인한 뒤 구조체에 넣습니다.",
      "`list->data = realloc(list->data, …)`로 바로 받으면 실패했을 때 원래 주소가 `NULL`로 덮입니다. 크기는 칸 수가 아니라 바이트이므로 `sizeof(*data)`를 곱합니다.",
      "`int *data = realloc(list->data, capacity * sizeof(*data)); if (data == NULL) return false;` 다음에 `list->data = data; list->capacity = capacity;`이고, 해제는 `free(list->data); *list = (IntList){0};`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    int length;
    int capacity;
} IntList;

bool list_push(IntList *list, int value) {
    if (list->length == list->capacity) {
        int capacity = list->capacity == 0 ? 4 : list->capacity * 2;
        int *data = realloc(list->data, capacity * sizeof(*data));
        if (data == NULL) {
            return false;
        }
        list->data = data;
        list->capacity = capacity;
    }
    list->data[list->length] = value;
    list->length++;
    return true;
}

void list_free(IntList *list) {
    free(list->data);
    *list = (IntList){0};
}

int main(void) {
    IntList list = {0};
    for (int i = 1; i <= 6; i++) {
        list_push(&list, i * 10);
    }
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);    // 길이 6, 용량 8
    list_free(&list);
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);    // 길이 0, 용량 0
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "가운데에 넣고 빼기",
    prompt: md`
앞에서 만든 목록에 가운데를 다루는 두 함수를 더합니다. \`list_push\`는 완성되어 있습니다.

- \`list_insert(list, index, value)\`는 \`index\`번 자리에 넣고 뒤의 값들을 한 칸씩 미룹니다. \`index\`가 길이와 같으면 맨 뒤입니다.
- \`list_remove(list, index)\`는 \`index\`번 값을 빼고 뒤의 값들을 한 칸씩 당깁니다.
- 번호가 범위를 벗어나면 목록을 바꾸지 않고 \`false\`를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    int length;
    int capacity;
} IntList;

bool list_push(IntList *list, int value) {
    if (list->length == list->capacity) {
        int capacity = list->capacity == 0 ? 4 : list->capacity * 2;
        int *data = realloc(list->data, capacity * sizeof(*data));
        if (data == NULL) {
            return false;
        }
        list->data = data;
        list->capacity = capacity;
    }
    list->data[list->length] = value;
    list->length++;
    return true;
}

bool list_insert(IntList *list, int index, int value) {
    // TODO: 번호를 확인하고, 자리를 하나 늘린 뒤, 뒤에서부터 한 칸씩 미룹니다.
    return false;
}

bool list_remove(IntList *list, int index) {
    // TODO: 번호를 확인하고, 뒤의 값을 한 칸씩 당깁니다.
    return false;
}

int main(void) {
    IntList list = {0};
    for (int i = 1; i <= 4; i++) {
        list_push(&list, i * 10);
    }
    list_insert(&list, 1, 15);
    list_remove(&list, 3);
    for (int i = 0; i < list.length; i++) {
        printf("%d ", list.data[i]);    // 10 15 20 40
    }
    printf("\n");
    free(list.data);
    return 0;
}
`,
    tests: c`
static IntList make(int n) {
    IntList list = {0};
    for (int i = 1; i <= n; i++) {
        list_push(&list, i * 10);
    }
    return list;
}

TEST("list_insert: 뒤의 값을 미루고 넣는다") {
    IntList list = make(4);
    int expected[] = {10, 15, 20, 30, 40};
    CHECK_EQ(list_insert(&list, 1, 15), true, "돌려준 값");
    CHECK_EQ(list.length, 5, "길이");
    for (int i = 0; i < 5; i++) {
        CHECK_EQ(list.data[i], expected[i], "%d번 칸", i);
    }
    free(list.data);
}

TEST("list_insert: 맨 앞과 맨 뒤, 빈 목록") {
    IntList list = {0};
    CHECK_EQ(list_insert(&list, 0, 5), true, "빈 목록의 0번에 넣은 결과");
    CHECK_EQ(list_insert(&list, 1, 9), true, "맨 뒤에 넣은 결과");
    CHECK_EQ(list_insert(&list, 0, 1), true, "맨 앞에 넣은 결과");
    CHECK_EQ(list.data[0], 1, "0번 칸");
    CHECK_EQ(list.data[1], 5, "1번 칸");
    CHECK_EQ(list.data[2], 9, "2번 칸");
    free(list.data);
}

TEST("list_remove: 뒤의 값을 당긴다") {
    IntList list = make(4);
    CHECK_EQ(list_remove(&list, 1), true, "1번을 뺀 결과");
    CHECK_EQ(list.length, 3, "길이");
    CHECK_EQ(list.data[0], 10, "0번 칸");
    CHECK_EQ(list.data[1], 30, "1번 칸");
    CHECK_EQ(list.data[2], 40, "2번 칸");
    CHECK_EQ(list_remove(&list, 2), true, "마지막을 뺀 결과");
    CHECK_EQ(list.length, 2, "마지막을 뺀 뒤의 길이");
    CHECK_EQ(list_remove(&list, 0), true, "맨 앞을 뺀 결과");
    CHECK_EQ(list.data[0], 30, "맨 앞을 뺀 뒤의 0번 칸");
    free(list.data);
}

TEST("범위를 벗어난 번호는 false") {
    IntList list = make(3);
    CHECK_EQ(list_insert(&list, 4, 1), false, "길이보다 큰 번호에 넣기");
    CHECK_EQ(list_insert(&list, -1, 1), false, "음수 번호에 넣기");
    CHECK_EQ(list_remove(&list, 3), false, "길이와 같은 번호 빼기");
    CHECK_EQ(list_remove(&list, -1), false, "음수 번호 빼기");
    CHECK_EQ(list.length, 3, "길이");
    free(list.data);
}
`,
    hints: [
      "넣을 수 있는 번호는 0부터 길이까지, 뺄 수 있는 번호는 0부터 길이 − 1까지로 서로 다릅니다.",
      "미룰 때는 **뒤에서부터** 옮깁니다. 앞에서부터 옮기면 첫 값이 뒤로 계속 복사됩니다. 당길 때는 앞에서부터 옮깁니다. 자리를 늘리는 일은 `list_push(list, value)`에 맡기면 됩니다.",
      "넣기는 `if (!list_push(list, value)) return false;` 다음 `for (int i = list->length - 1; i > index; i--) list->data[i] = list->data[i - 1]; list->data[index] = value;`, 빼기는 `for (int i = index; i < list->length - 1; i++) list->data[i] = list->data[i + 1]; list->length--;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    int length;
    int capacity;
} IntList;

bool list_push(IntList *list, int value) {
    if (list->length == list->capacity) {
        int capacity = list->capacity == 0 ? 4 : list->capacity * 2;
        int *data = realloc(list->data, capacity * sizeof(*data));
        if (data == NULL) {
            return false;
        }
        list->data = data;
        list->capacity = capacity;
    }
    list->data[list->length] = value;
    list->length++;
    return true;
}

bool list_insert(IntList *list, int index, int value) {
    if (index < 0 || index > list->length) {
        return false;
    }
    if (!list_push(list, value)) {
        return false;
    }
    for (int i = list->length - 1; i > index; i--) {
        list->data[i] = list->data[i - 1];
    }
    list->data[index] = value;
    return true;
}

bool list_remove(IntList *list, int index) {
    if (index < 0 || index >= list->length) {
        return false;
    }
    for (int i = index; i < list->length - 1; i++) {
        list->data[i] = list->data[i + 1];
    }
    list->length--;
    return true;
}

int main(void) {
    IntList list = {0};
    for (int i = 1; i <= 4; i++) {
        list_push(&list, i * 10);
    }
    list_insert(&list, 1, 15);
    list_remove(&list, 3);
    for (int i = 0; i < list.length; i++) {
        printf("%d ", list.data[i]);    // 10 15 20 40
    }
    printf("\n");
    free(list.data);
    return 0;
}
`,
  },
]);
