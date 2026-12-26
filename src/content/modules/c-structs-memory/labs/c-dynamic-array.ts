import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "맨 뒤에 추가하고 해제하기",
    prompt: md`
정수를 저장하는 늘어나는 배열 \`IntList\`의 두 함수를 완성합니다. 멤버 \`data\`는 메모리의 주소, \`length\`는 길이, \`capacity\`는 용량입니다.

**\`list_push(list, value)\`**: 목록의 맨 뒤에 값을 추가합니다.

- 전달받는 값: 목록의 주소 \`list\`, 추가할 정수 \`value\`
- 반환하는 값: 추가했으면 \`true\`, 메모리를 할당받지 못했으면 \`false\`

1. 길이와 용량이 같으면 먼저 용량을 늘립니다. 용량이 0이면 4로, 아니면 **두 배**로 늘립니다.
2. 메모리를 할당받지 못하면 목록의 세 멤버를 바꾸지 않고 \`false\`를 반환합니다. 이미 저장된 값도 그대로 남아 있어야 합니다.
3. 값을 맨 뒤에 저장하고 길이를 1 늘린 뒤 \`true\`를 반환합니다.

**\`list_free(list)\`**: 목록의 메모리를 해제합니다. 반환하는 값은 없습니다.

1. \`data\`의 메모리를 해제합니다.
2. \`data\`는 \`NULL\`, \`length\`와 \`capacity\`는 0으로 바꿉니다. 이 목록에는 \`list_push\`로 다시 값을 추가할 수 있어야 합니다.

예를 들어 빈 목록에 값 6개를 추가하면 길이는 6, 용량은 8입니다. \`list_free\`를 호출하면 길이와 용량이 모두 0이 됩니다.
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
    // TODO: 길이와 용량이 같으면 용량을 늘리고, 값을 맨 뒤에 저장합니다.
    return false;
}

void list_free(IntList *list) {
    // TODO: 메모리를 해제하고, 세 멤버를 NULL, 0, 0으로 바꿉니다.
}

int main(void) {
    IntList list = {0};
    for (int i = 1; i <= 6; i++) {
        list_push(&list, i * 10);
    }
    // 출력: 길이 6, 용량 8
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);
    list_free(&list);
    // 출력: 길이 0, 용량 0
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);
    return 0;
}
`,
    tests: c`
TEST("추가한 순서대로 저장된다") {
    IntList list = {0};
    for (int i = 0; i < 100; i++) {
        CHECK_EQ(list_push(&list, i * 3), true, "%d번째 값을 추가할 때의 반환값", i + 1);
    }
    CHECK_EQ(list.length, 100, "길이");
    for (int i = 0; i < 100; i++) {
        CHECK_EQ(list.data[i], i * 3, "data[%d]의 값", i);
    }
    list_free(&list);
}

TEST("용량은 4에서 시작해 두 배씩 늘어난다") {
    IntList list = {0};
    list_push(&list, 1);
    CHECK_EQ(list.capacity, 4, "값 1개를 추가한 뒤의 용량");
    for (int i = 0; i < 4; i++) {
        list_push(&list, 1);
    }
    CHECK_EQ(list.capacity, 8, "값 5개를 추가한 뒤의 용량");
    for (int i = 0; i < 4; i++) {
        list_push(&list, 1);
    }
    CHECK_EQ(list.capacity, 16, "값 9개를 추가한 뒤의 용량");
    CHECK_EQ(MALLOC_CALLS(), 3, "메모리를 할당받은 횟수");
    list_free(&list);
}

TEST("메모리를 할당받지 못하면 목록이 바뀌지 않는다") {
    IntList list = {0};
    for (int i = 0; i < 4; i++) {
        list_push(&list, i + 1);
    }
    FAIL_MALLOC(1);
    CHECK_EQ(list_push(&list, 99), false, "용량을 늘리지 못했을 때의 반환값");
    CHECK_EQ(list.length, 4, "길이");
    CHECK_EQ(list.capacity, 4, "용량");
    CHECK(list.data != NULL, "실패해도 data에 원래 주소가 남아 있어야 합니다");
    CHECK_EQ(list.data[3], 4, "마지막 값");
    CHECK_EQ(list_push(&list, 5), true, "실패한 뒤 다시 추가할 때의 반환값");
    list_free(&list);
}

TEST("list_free를 호출한 뒤에는 빈 목록이 되고 다시 추가할 수 있다") {
    IntList list = {0};
    list_push(&list, 1);
    list_free(&list);
    CHECK(list.data == NULL, "data가 NULL이어야 합니다");
    CHECK_EQ(list.length, 0, "길이");
    CHECK_EQ(list.capacity, 0, "용량");
    CHECK_EQ(list_push(&list, 7), true, "해제한 뒤 다시 추가할 때의 반환값");
    CHECK_EQ(list.data[0], 7, "data[0]의 값");
    list_free(&list);
    CHECK_NO_LEAK("모두 해제한 뒤");
}
`,
    hints: [
      "`list_push`는 빈 공간이 있는지부터 확인합니다. `list->length == list->capacity`이면 새 용량을 지역 변수에 계산하고 `realloc`을 호출합니다. 반환값이 `NULL`이 아닌 것을 확인한 뒤 구조체의 `data`와 `capacity`를 바꿉니다. 값을 저장하는 일은 그다음입니다.",
      "`list->data = realloc(list->data, …)`처럼 반환값을 바로 대입하면, 실패했을 때 원래 주소가 `NULL`로 바뀝니다. 다른 변수에 먼저 저장하십시오. `realloc`에 전달하는 크기는 원소의 개수가 아니라 바이트 수이므로 `sizeof(*data)`를 곱해야 합니다.",
      "메모리는 `int *data = realloc(list->data, capacity * sizeof(*data));`로 늘립니다. 바로 다음 줄에서 `if (data == NULL) { return false; }`로 확인합니다. 확인한 뒤 `list->data = data;`와 `list->capacity = capacity;`를 실행합니다.\n\n값은 `list->data[list->length] = value;`로 저장하고 `list->length++;`로 길이를 늘립니다. `list_free`에서는 `free(list->data);` 다음에 `list->data = NULL;`, `list->length = 0;`, `list->capacity = 0;`을 실행합니다. `*list = (IntList){0};`은 모든 멤버가 0인 `IntList` 값을 만들어 대입하는 문장이며, 세 대입을 대신할 수 있습니다.",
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
    // 모든 멤버를 0으로 바꿉니다. 포인터는 NULL이 됩니다.
    *list = (IntList){0};
}

int main(void) {
    IntList list = {0};
    for (int i = 1; i <= 6; i++) {
        list_push(&list, i * 10);
    }
    // 출력: 길이 6, 용량 8
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);
    list_free(&list);
    // 출력: 길이 0, 용량 0
    printf("길이 %d, 용량 %d\n", list.length, list.capacity);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "중간 위치에 추가하고 삭제하기",
    prompt: md`
늘어나는 배열 \`IntList\`의 원하는 위치에 값을 추가하고 삭제하는 두 함수를 완성합니다. 맨 뒤에 추가하는 \`list_push\`는 완성되어 있습니다.

**\`list_insert(list, index, value)\`**: 인덱스가 \`index\`인 위치에 \`value\`를 추가합니다.

1. 추가할 수 있는 인덱스는 0부터 길이까지입니다. \`index\`가 길이와 같으면 맨 뒤에 추가합니다.
2. \`index\`와 그 뒤에 있던 값들은 인덱스가 1씩 커지도록 뒤로 옮깁니다.
3. 추가했으면 \`true\`를 반환합니다.

**\`list_remove(list, index)\`**: 인덱스가 \`index\`인 값을 삭제합니다.

1. 삭제할 수 있는 인덱스는 0부터 길이 − 1까지입니다.
2. 삭제한 값의 뒤에 있던 값들은 인덱스가 1씩 작아지도록 앞으로 옮기고, 길이를 1 줄입니다.
3. 삭제했으면 \`true\`를 반환합니다.

두 함수 모두 \`index\`가 범위를 벗어나면 목록을 바꾸지 않고 \`false\`를 반환합니다. \`list_insert\`는 메모리를 할당받지 못했을 때도 \`false\`를 반환합니다.

예를 들어 목록이 \`10 20 30 40\`일 때 \`list_insert(&list, 1, 15)\`를 호출하면 \`10 15 20 30 40\`이 됩니다. 이어서 \`list_remove(&list, 3)\`을 호출하면 \`10 15 20 40\`이 됩니다.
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
    // TODO: 인덱스를 확인하고, 길이를 1 늘린 뒤, 맨 뒤의
    // 값부터 차례로 뒤로 옮깁니다.
    return false;
}

bool list_remove(IntList *list, int index) {
    // TODO: 인덱스를 확인하고, 뒤에 있는 값을 차례로 앞으로 옮긴
    // 뒤, 길이를 1 줄입니다.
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

TEST("list_insert: 뒤의 값을 옮기고 중간에 추가한다") {
    IntList list = make(4);
    int expected[] = {10, 15, 20, 30, 40};
    CHECK_EQ(list_insert(&list, 1, 15), true, "인덱스 1에 추가할 때의 반환값");
    CHECK_EQ(list.length, 5, "길이");
    for (int i = 0; i < 5; i++) {
        CHECK_EQ(list.data[i], expected[i], "data[%d]의 값", i);
    }
    free(list.data);
}

TEST("list_insert: 맨 앞과 맨 뒤, 빈 목록") {
    IntList list = {0};
    CHECK_EQ(list_insert(&list, 0, 5), true, "빈 목록의 인덱스 0에 추가할 때의 반환값");
    CHECK_EQ(list_insert(&list, 1, 9), true, "맨 뒤에 추가할 때의 반환값");
    CHECK_EQ(list_insert(&list, 0, 1), true, "맨 앞에 추가할 때의 반환값");
    CHECK_EQ(list.data[0], 1, "data[0]의 값");
    CHECK_EQ(list.data[1], 5, "data[1]의 값");
    CHECK_EQ(list.data[2], 9, "data[2]의 값");
    free(list.data);
}

TEST("list_remove: 삭제하고 뒤의 값을 앞으로 옮긴다") {
    IntList list = make(4);
    CHECK_EQ(list_remove(&list, 1), true, "인덱스 1을 삭제할 때의 반환값");
    CHECK_EQ(list.length, 3, "길이");
    CHECK_EQ(list.data[0], 10, "data[0]의 값");
    CHECK_EQ(list.data[1], 30, "data[1]의 값");
    CHECK_EQ(list.data[2], 40, "data[2]의 값");
    CHECK_EQ(list_remove(&list, 2), true, "마지막 값을 삭제할 때의 반환값");
    CHECK_EQ(list.length, 2, "마지막 값을 삭제한 뒤의 길이");
    CHECK_EQ(list_remove(&list, 0), true, "첫 번째 값을 삭제할 때의 반환값");
    CHECK_EQ(list.data[0], 30, "첫 번째 값을 삭제한 뒤 data[0]의 값");
    free(list.data);
}

TEST("범위를 벗어난 인덱스는 false를 반환한다") {
    IntList list = make(3);
    CHECK_EQ(list_insert(&list, 4, 1), false, "길이보다 큰 인덱스에 추가할 때의 반환값");
    CHECK_EQ(list_insert(&list, -1, 1), false, "음수 인덱스에 추가할 때의 반환값");
    CHECK_EQ(list_remove(&list, 3), false, "길이와 같은 인덱스를 삭제할 때의 반환값");
    CHECK_EQ(list_remove(&list, -1), false, "음수 인덱스를 삭제할 때의 반환값");
    CHECK_EQ(list.length, 3, "길이");
    free(list.data);
}
`,
    hints: [
      "두 함수 모두 `index`가 범위 안에 있는지부터 확인합니다. 추가할 수 있는 인덱스는 0부터 길이까지이고, 삭제할 수 있는 인덱스는 0부터 길이 − 1까지입니다. 범위가 서로 다르다는 점에 주의하십시오. 그다음 값을 옮기고, 마지막에 저장하거나 길이를 줄입니다.",
      "추가할 때는 **맨 뒤의 값부터** 옮깁니다. 앞의 값부터 옮기면 아직 옮기지 않은 다음 값이 덮어써져, 같은 값이 계속 복사됩니다. 삭제할 때는 반대로 앞의 값부터 옮깁니다.\n\n용량을 늘리는 코드를 다시 작성할 필요는 없습니다. `list_push(list, value)`를 먼저 호출하면 용량을 확인하고 길이를 1 늘려 줍니다.",
      "`list_insert`에서는 `if (!list_push(list, value)) { return false; }`로 길이를 늘립니다. 반복문은 `for (int i = list->length - 1; i > index; i--)`이고, 반복할 일은 `list->data[i] = list->data[i - 1];`입니다. 반복이 끝나면 `list->data[index] = value;`를 실행합니다.\n\n`list_remove`의 반복문은 `for (int i = index; i < list->length - 1; i++)`이고, 반복할 일은 `list->data[i] = list->data[i + 1];`입니다. 반복이 끝나면 `list->length--;`를 실행합니다.",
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
