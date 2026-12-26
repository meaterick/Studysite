import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "문의 다음 상태 구하기",
    prompt: md`
문의 상태는 열림, 닫힘, 잠김 가운데 하나입니다. 현재 상태와 명령을 전달받아 다음 상태를 반환하는 함수 \`next_state(now, command)\`를 완성합니다.

**전달받는 값**

- \`now\`: 현재 상태입니다. \`DOOR_OPEN\`(열림), \`DOOR_CLOSED\`(닫힘), \`DOOR_LOCKED\`(잠김) 가운데 하나입니다.
- \`command\`: 명령을 나타내는 문자열입니다.

**반환하는 값**: 다음 상태입니다. 아래 표에서 \`now\`의 행과 \`command\`의 열이 만나는 셀을 확인합니다. "그대로"는 \`now\`를 반환한다는 뜻입니다.

| 현재 상태 | \`open\` | \`close\` | \`lock\` | \`unlock\` |
| --- | --- | --- | --- | --- |
| \`DOOR_OPEN\` | 그대로 | \`DOOR_CLOSED\` | 그대로 | 그대로 |
| \`DOOR_CLOSED\` | \`DOOR_OPEN\` | 그대로 | \`DOOR_LOCKED\` | 그대로 |
| \`DOOR_LOCKED\` | 그대로 | 그대로 | 그대로 | \`DOOR_CLOSED\` |

표에 없는 명령이면 상태를 바꾸지 않고 \`now\`를 반환합니다.

**예**: \`next_state(DOOR_OPEN, "close")\`는 \`DOOR_CLOSED\`를, \`next_state(DOOR_LOCKED, "open")\`은 \`DOOR_LOCKED\`를 반환합니다.
`,
    starter: c`
#include <stdio.h>
#include <string.h>

typedef enum { DOOR_OPEN, DOOR_CLOSED, DOOR_LOCKED } Door;

Door next_state(Door now, const char *command) {
    switch (now) {
        case DOOR_OPEN:
            // TODO: 열림 상태를 바꾸는 명령이면 새 상태를 반환합니다.
            break;
        case DOOR_CLOSED:
            // TODO: 닫힘 상태를 바꾸는 명령이면 새 상태를 반환합니다.
            break;
        case DOOR_LOCKED:
            // TODO: 잠김 상태를 바꾸는 명령이면 새 상태를 반환합니다.
            break;
    }
    return now;
}

int main(void) {
    const char *names[] = {"열림", "닫힘", "잠김"};
    const char *commands[] = {"close", "lock", "open", "unlock", "open"};
    Door door = DOOR_OPEN;
    for (int i = 0; i < 5; i++) {
        door = next_state(door, commands[i]);
        printf("%s → %s\n", commands[i], names[door]);
    }
    // close → 닫힘, lock → 잠김, open → 잠김, unlock → 닫힘,
    // open → 열림
    return 0;
}
`,
    tests: c`
TEST("상태를 바꾸는 명령이면 표의 새 상태를 반환한다") {
    CHECK_EQ(next_state(DOOR_OPEN, "close"), DOOR_CLOSED, "열림에서 close");
    CHECK_EQ(next_state(DOOR_CLOSED, "open"), DOOR_OPEN, "닫힘에서 open");
    CHECK_EQ(next_state(DOOR_CLOSED, "lock"), DOOR_LOCKED, "닫힘에서 lock");
    CHECK_EQ(next_state(DOOR_LOCKED, "unlock"), DOOR_CLOSED, "잠김에서 unlock");
}

TEST("표에 '그대로'라고 적힌 명령이면 현재 상태를 반환한다") {
    CHECK_EQ(next_state(DOOR_OPEN, "open"), DOOR_OPEN, "열림에서 open");
    CHECK_EQ(next_state(DOOR_OPEN, "lock"), DOOR_OPEN, "열림에서 lock");
    CHECK_EQ(next_state(DOOR_OPEN, "unlock"), DOOR_OPEN, "열림에서 unlock");
    CHECK_EQ(next_state(DOOR_CLOSED, "close"), DOOR_CLOSED, "닫힘에서 close");
    CHECK_EQ(next_state(DOOR_CLOSED, "unlock"), DOOR_CLOSED, "닫힘에서 unlock");
    CHECK_EQ(next_state(DOOR_LOCKED, "open"), DOOR_LOCKED, "잠김에서 open");
    CHECK_EQ(next_state(DOOR_LOCKED, "close"), DOOR_LOCKED, "잠김에서 close");
    CHECK_EQ(next_state(DOOR_LOCKED, "lock"), DOOR_LOCKED, "잠김에서 lock");
}

TEST("표에 없는 명령이면 현재 상태를 반환한다") {
    CHECK_EQ(next_state(DOOR_CLOSED, "kick"), DOOR_CLOSED, "닫힘에서 kick");
    CHECK_EQ(next_state(DOOR_LOCKED, ""), DOOR_LOCKED, "잠김에서 빈 문자열");
}
`,
    hints: [
      "표에서 \"그대로\"가 아닌 셀을 먼저 찾습니다. 열림에는 하나, 닫힘에는 둘, 잠김에는 하나가 있습니다. 이 명령일 때만 새 상태를 반환합니다. 나머지 명령은 `break;`로 `switch`를 끝내면 마지막의 `return now;`가 실행됩니다.",
      "명령은 문자열이므로 `==`로 비교하면 내용이 아니라 주소를 비교합니다. 내용이 같은지는 `strcmp(command, \"close\") == 0`으로 확인합니다. `strcmp`는 두 문자열이 같을 때 0을 반환합니다.",
      "`case DOOR_CLOSED:`에서는 명령 두 개를 확인합니다. 먼저 `if (strcmp(command, \"open\") == 0) { return DOOR_OPEN; }`을 작성합니다. 이어서 `if (strcmp(command, \"lock\") == 0) { return DOOR_LOCKED; }`를 작성하고 `break;`로 끝냅니다. 열림과 잠김에서는 같은 모양의 `if`를 하나씩 작성합니다.",
    ],
    solution: c`
#include <stdio.h>
#include <string.h>

typedef enum { DOOR_OPEN, DOOR_CLOSED, DOOR_LOCKED } Door;

Door next_state(Door now, const char *command) {
    switch (now) {
        case DOOR_OPEN:
            if (strcmp(command, "close") == 0) {
                return DOOR_CLOSED;
            }
            break;
        case DOOR_CLOSED:
            if (strcmp(command, "open") == 0) {
                return DOOR_OPEN;
            }
            if (strcmp(command, "lock") == 0) {
                return DOOR_LOCKED;
            }
            break;
        case DOOR_LOCKED:
            if (strcmp(command, "unlock") == 0) {
                return DOOR_CLOSED;
            }
            break;
    }
    return now;
}

int main(void) {
    const char *names[] = {"열림", "닫힘", "잠김"};
    const char *commands[] = {"close", "lock", "open", "unlock", "open"};
    Door door = DOOR_OPEN;
    for (int i = 0; i < 5; i++) {
        door = next_state(door, commands[i]);
        printf("%s → %s\n", commands[i], names[door]);
    }
    // close → 닫힘, lock → 잠김, open → 잠김, unlock → 닫힘,
    // open → 열림
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "정수나 문자열을 저장하는 셀",
    prompt: md`
표의 셀은 비어 있거나, 정수를 저장하거나, 문자열을 저장합니다. 입력한 문자열로 셀을 만드는 \`make_cell\`과 정수만 더하는 \`sum_cells\`를 완성합니다.

**\`make_cell(text)\`**: 문자열 \`text\`를 전달받아 \`Cell\` 하나를 반환합니다. 다음 순서로 종류를 정합니다.

1. \`text\`가 빈 문자열이면 \`kind\`를 \`CELL_EMPTY\`로 정합니다.
2. \`text\` **전체가** 정수이면 \`kind\`를 \`CELL_NUMBER\`로 정하고 \`number\`에 그 값을 저장합니다.
3. 그 밖에는 \`kind\`를 \`CELL_TEXT\`로 정하고 \`text\` 멤버에 문자열을 저장합니다. 15바이트를 넘으면 앞의 15바이트만 저장합니다.

예를 들어 \`"2500"\`은 정수이고, \`"12kg"\`은 뒤에 문자가 있으므로 문자열입니다.

**\`sum_cells(cells, n)\`**: 셀의 배열과 셀의 개수 \`n\`을 전달받아, 정수가 저장된 셀의 합을 반환합니다. 정수 셀이 없으면 0을 반환합니다. 예를 들어 셀이 \`"10"\`, \`"abc"\`, \`""\`, \`"-3"\`으로 만든 네 개이면 7을 반환합니다.

전체가 정수인지는 [[lesson:c-line-input|한 줄 입력과 검사]]에서 배운 \`strtol\`로 확인합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef enum { CELL_EMPTY, CELL_NUMBER, CELL_TEXT } CellKind;

typedef struct {
    CellKind kind;
    union {
        int number;
        char text[16];
    };
} Cell;

Cell make_cell(const char *text) {
    Cell cell = {CELL_EMPTY};
    // TODO: 종류를 정하고, 그 종류에 맞는 멤버에 값을 저장합니다.
    return cell;
}

int sum_cells(const Cell cells[], int n) {
    // TODO: 정수가 저장된 셀의 값만 더합니다.
    return 0;
}

int main(void) {
    const char *inputs[] = {"milk", "2500", "", "3", "12kg"};
    const char *names[] = {"빈 셀", "정수", "문자열"};
    Cell cells[5];
    for (int i = 0; i < 5; i++) {
        cells[i] = make_cell(inputs[i]);
        printf("\"%s\" → %s\n", inputs[i], names[cells[i].kind]);
    }
    // milk → 문자열, 2500 → 정수, 빈 문자열 → 빈 셀,
    // 3 → 정수, 12kg → 문자열
    printf("합계 %d\n", sum_cells(cells, 5));    // 합계 2503
    return 0;
}
`,
    tests: c`
TEST("make_cell: 정수") {
    Cell a = make_cell("2500");
    CHECK_EQ(a.kind, CELL_NUMBER, "\"2500\"의 종류");
    CHECK_EQ(a.number, 2500, "\"2500\"의 값");
    Cell b = make_cell("-7");
    CHECK_EQ(b.kind, CELL_NUMBER, "\"-7\"의 종류");
    CHECK_EQ(b.number, -7, "\"-7\"의 값");
}

TEST("make_cell: 문자열") {
    Cell a = make_cell("milk");
    CHECK_EQ(a.kind, CELL_TEXT, "\"milk\"의 종류");
    CHECK_STR(a.text, "milk", "\"milk\"를 저장한 text");
    Cell b = make_cell("12kg");
    CHECK_EQ(b.kind, CELL_TEXT, "\"12kg\"의 종류");
    CHECK_STR(b.text, "12kg", "\"12kg\"을 저장한 text");
}

TEST("make_cell: 빈 문자열과 긴 문자열") {
    CHECK_EQ(make_cell("").kind, CELL_EMPTY, "빈 문자열의 종류");
    Cell a = make_cell("strawberry ice cream");
    CHECK_EQ(a.kind, CELL_TEXT, "긴 문자열의 종류");
    CHECK_STR(a.text, "strawberry ice ", "앞의 15바이트만 저장한 text");
}

TEST("sum_cells: 정수만 더한다") {
    Cell cells[] = {make_cell("10"), make_cell("abc"), make_cell(""), make_cell("-3")};
    CHECK_EQ(sum_cells(cells, 4), 7, "10, abc, 빈 셀, -3 가운데 정수의 합");
    Cell texts[] = {make_cell("x"), make_cell("y")};
    CHECK_EQ(sum_cells(texts, 2), 0, "정수 셀이 없을 때의 합");
}
`,
    hints: [
      "`make_cell`은 빈 문자열인지, 전체가 정수인지를 차례로 확인하고 나머지를 문자열로 처리합니다. `kind`를 정할 때 그 종류에 맞는 멤버에도 바로 값을 저장합니다. `sum_cells`는 반복문에서 `kind`가 `CELL_NUMBER`인 셀의 `number`만 더합니다.",
      "`strtol(text, &end, 10)`은 문자열의 앞부분을 십진수로 읽고, 읽기를 멈춘 위치의 주소를 `end`에 저장합니다. `*end`가 널 문자이면 끝까지 읽은 것이므로 전체가 정수입니다. 빈 문자열에서도 `*end`는 널 문자이므로 빈 문자열인지를 먼저 확인해야 합니다.",
      "빈 문자열이 아니면 `char *end; long value = strtol(text, &end, 10);`으로 읽습니다. `*end == '\\0'`이면 `cell.kind = CELL_NUMBER; cell.number = (int)value;`를 실행합니다. 아니면 `cell.kind = CELL_TEXT;`와 `snprintf(cell.text, sizeof(cell.text), \"%s\", text);`를 실행합니다. `snprintf`는 널 문자를 포함해 16바이트까지만 저장하므로 긴 문자열은 15바이트에서 잘립니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef enum { CELL_EMPTY, CELL_NUMBER, CELL_TEXT } CellKind;

typedef struct {
    CellKind kind;
    union {
        int number;
        char text[16];
    };
} Cell;

Cell make_cell(const char *text) {
    Cell cell = {CELL_EMPTY};
    if (text[0] == '\0') {
        return cell;
    }
    char *end;
    long value = strtol(text, &end, 10);
    if (*end == '\0') {
        cell.kind = CELL_NUMBER;
        cell.number = (int)value;
    } else {
        cell.kind = CELL_TEXT;
        snprintf(cell.text, sizeof(cell.text), "%s", text);
    }
    return cell;
}

int sum_cells(const Cell cells[], int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) {
        if (cells[i].kind == CELL_NUMBER) {
            sum += cells[i].number;
        }
    }
    return sum;
}

int main(void) {
    const char *inputs[] = {"milk", "2500", "", "3", "12kg"};
    const char *names[] = {"빈 셀", "정수", "문자열"};
    Cell cells[5];
    for (int i = 0; i < 5; i++) {
        cells[i] = make_cell(inputs[i]);
        printf("\"%s\" → %s\n", inputs[i], names[cells[i].kind]);
    }
    // milk → 문자열, 2500 → 정수, 빈 문자열 → 빈 셀,
    // 3 → 정수, 12kg → 문자열
    printf("합계 %d\n", sum_cells(cells, 5));    // 합계 2503
    return 0;
}
`,
  },
]);
