import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "문의 상태 바꾸기",
    prompt: md`
문은 열림, 닫힘, 잠김 가운데 하나입니다. 명령에 따라 다음 상태를 돌려주는 \`next_state\`를 완성합니다.

| 지금 상태 | \`open\` | \`close\` | \`lock\` | \`unlock\` |
| --- | --- | --- | --- | --- |
| \`DOOR_OPEN\` | 그대로 | \`DOOR_CLOSED\` | 그대로 | 그대로 |
| \`DOOR_CLOSED\` | \`DOOR_OPEN\` | 그대로 | \`DOOR_LOCKED\` | 그대로 |
| \`DOOR_LOCKED\` | 그대로 | 그대로 | 그대로 | \`DOOR_CLOSED\` |

표에 없는 명령을 받으면 상태를 바꾸지 않습니다.
`,
    starter: c`
#include <stdio.h>
#include <string.h>

typedef enum { DOOR_OPEN, DOOR_CLOSED, DOOR_LOCKED } Door;

Door next_state(Door now, const char *command) {
    switch (now) {
        case DOOR_OPEN:
            // TODO: 열려 있을 때의 명령을 다룹니다.
            break;
        case DOOR_CLOSED:
            // TODO: 닫혀 있을 때의 명령을 다룹니다.
            break;
        case DOOR_LOCKED:
            // TODO: 잠겨 있을 때의 명령을 다룹니다.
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
    // close → 닫힘, lock → 잠김, open → 잠김, unlock → 닫힘, open → 열림
    return 0;
}
`,
    tests: c`
TEST("표에 있는 대로 바뀐다") {
    CHECK_EQ(next_state(DOOR_OPEN, "close"), DOOR_CLOSED, "열림에서 close");
    CHECK_EQ(next_state(DOOR_CLOSED, "open"), DOOR_OPEN, "닫힘에서 open");
    CHECK_EQ(next_state(DOOR_CLOSED, "lock"), DOOR_LOCKED, "닫힘에서 lock");
    CHECK_EQ(next_state(DOOR_LOCKED, "unlock"), DOOR_CLOSED, "잠김에서 unlock");
}

TEST("바뀌지 않는 명령은 그대로 둔다") {
    CHECK_EQ(next_state(DOOR_OPEN, "open"), DOOR_OPEN, "열림에서 open");
    CHECK_EQ(next_state(DOOR_OPEN, "lock"), DOOR_OPEN, "열림에서 lock");
    CHECK_EQ(next_state(DOOR_OPEN, "unlock"), DOOR_OPEN, "열림에서 unlock");
    CHECK_EQ(next_state(DOOR_CLOSED, "close"), DOOR_CLOSED, "닫힘에서 close");
    CHECK_EQ(next_state(DOOR_CLOSED, "unlock"), DOOR_CLOSED, "닫힘에서 unlock");
    CHECK_EQ(next_state(DOOR_LOCKED, "open"), DOOR_LOCKED, "잠김에서 open");
    CHECK_EQ(next_state(DOOR_LOCKED, "close"), DOOR_LOCKED, "잠김에서 close");
    CHECK_EQ(next_state(DOOR_LOCKED, "lock"), DOOR_LOCKED, "잠김에서 lock");
}

TEST("모르는 명령은 무시한다") {
    CHECK_EQ(next_state(DOOR_CLOSED, "kick"), DOOR_CLOSED, "닫힘에서 kick");
    CHECK_EQ(next_state(DOOR_LOCKED, ""), DOOR_LOCKED, "잠김에서 빈 명령");
}
`,
    hints: [
      "상태마다 바뀌는 명령은 하나나 둘뿐입니다. 그 명령일 때만 새 상태를 돌려주고, 나머지는 끝의 `return now;`에 맡깁니다.",
      "명령은 글이므로 `==`가 아니라 `strcmp(command, \"close\") == 0`으로 비교합니다.",
      "`case DOOR_CLOSED:`에는 `if (strcmp(command, \"open\") == 0) return DOOR_OPEN; if (strcmp(command, \"lock\") == 0) return DOOR_LOCKED; break;`를 넣습니다.",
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
    // close → 닫힘, lock → 잠김, open → 잠김, unlock → 닫힘, open → 열림
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "숫자나 글을 담는 칸",
    prompt: md`
표의 한 칸은 비었거나, 정수이거나, 글입니다. 입력한 글을 보고 칸을 만드는 \`make_cell\`과 정수만 더하는 \`sum_cells\`를 완성합니다.

- \`make_cell(text)\`는 빈 글이면 \`CELL_EMPTY\`, **전체가** 정수이면 \`CELL_NUMBER\`, 그 밖에는 \`CELL_TEXT\`로 만듭니다. \`"12kg"\`은 글입니다.
- 글은 최대 15바이트까지 담고, 넘으면 자릅니다.
- \`sum_cells(cells, n)\`은 정수인 칸만 더합니다.

[[lesson:c-line-input|한 줄 입력과 검사]]에서 쓴 \`strtol\`로 전체가 정수인지 확인할 수 있습니다.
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
    // TODO: 종류를 정하고, 그 종류에 맞는 멤버에 담습니다.
    return cell;
}

int sum_cells(const Cell cells[], int n) {
    // TODO: 정수인 칸만 더합니다.
    return 0;
}

int main(void) {
    const char *inputs[] = {"milk", "2500", "", "3", "12kg"};
    const char *names[] = {"빈칸", "정수", "글"};
    Cell cells[5];
    for (int i = 0; i < 5; i++) {
        cells[i] = make_cell(inputs[i]);
        printf("\"%s\" → %s\n", inputs[i], names[cells[i].kind]);
    }
    // milk → 글, 2500 → 정수, 빈 글 → 빈칸, 3 → 정수, 12kg → 글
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

TEST("make_cell: 글") {
    Cell a = make_cell("milk");
    CHECK_EQ(a.kind, CELL_TEXT, "\"milk\"의 종류");
    CHECK_STR(a.text, "milk", "담긴 글");
    Cell b = make_cell("12kg");
    CHECK_EQ(b.kind, CELL_TEXT, "\"12kg\"의 종류");
    CHECK_STR(b.text, "12kg", "담긴 글");
}

TEST("make_cell: 빈 글과 긴 글") {
    CHECK_EQ(make_cell("").kind, CELL_EMPTY, "빈 글의 종류");
    Cell a = make_cell("strawberry ice cream");
    CHECK_EQ(a.kind, CELL_TEXT, "긴 글의 종류");
    CHECK_STR(a.text, "strawberry ice ", "15바이트까지 담은 글");
}

TEST("sum_cells: 정수만 더한다") {
    Cell cells[] = {make_cell("10"), make_cell("abc"), make_cell(""), make_cell("-3")};
    CHECK_EQ(sum_cells(cells, 4), 7, "10, abc, 빈칸, -3의 합");
    Cell texts[] = {make_cell("x"), make_cell("y")};
    CHECK_EQ(sum_cells(texts, 2), 0, "정수가 없을 때");
}
`,
    hints: [
      "먼저 빈 글인지 보고, 그다음 정수인지 보고, 나머지를 글로 다룹니다. 종류를 정하면 같은 자리에서 멤버도 채웁니다.",
      "전체가 정수인지는 `strtol`이 멈춘 자리로 압니다. 멈춘 자리의 글자가 끝 표시이면 모두 읽은 것입니다. 빈 글은 이미 걸러 냈습니다.",
      "`char *end; long value = strtol(text, &end, 10); if (*end == '\\0') { cell.kind = CELL_NUMBER; cell.number = (int)value; } else { cell.kind = CELL_TEXT; snprintf(cell.text, sizeof(cell.text), \"%s\", text); }`입니다.",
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
    const char *names[] = {"빈칸", "정수", "글"};
    Cell cells[5];
    for (int i = 0; i < 5; i++) {
        cells[i] = make_cell(inputs[i]);
        printf("\"%s\" → %s\n", inputs[i], names[cells[i].kind]);
    }
    // milk → 글, 2500 → 정수, 빈 글 → 빈칸, 3 → 정수, 12kg → 글
    printf("합계 %d\n", sum_cells(cells, 5));    // 합계 2503
    return 0;
}
`,
  },
]);
