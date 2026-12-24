import { c, defineAssignment, md } from "../../kit";

export default defineAssignment({
  key: "c-ledger",
  kind: "module",
  title: "명령줄 가계부",
  summary: md`
글, 구조체, 동적 배열, 정렬, 파일, 오류 처리를 묶어 가계부 프로그램을 만듭니다. 파일은 다섯 개이고, 모두 함께 컴파일되어 한 프로그램이 됩니다.

\`main.c\`는 \`add\`, \`list\`, \`sum\`, \`quit\` 명령을 이미 처리합니다. 입력 칸에 명령을 적고 **실행**을 누르면, 지금까지 만든 함수가 프로그램에서 하는 일을 볼 수 있습니다. 프로그램이 저장한 파일은 다음 실행에도 남습니다.

**핵심** 단계 세 개(지출 한 건, 장부, 파일)를 완료하면 쓸 수 있는 가계부가 됩니다. **보충** 단계에서 명령을 더하고, 망가진 파일을 덮어쓰지 않게 고치고, 설계를 설명합니다.
`,
  requirements: [
    "한 줄을 날짜, 종류, 금액, 메모로 나누고, 잘못된 줄은 어디가 잘못되었는지 구분한다.",
    "지출이 몇 건이든 담을 수 있고, 메모리가 모자라도 이미 적은 지출을 잃지 않는다.",
    "종류마다의 합계를 큰 것부터 보여 준다.",
    "저장한 파일을 다시 읽으면 똑같은 장부가 되고, 망가진 파일은 덮어쓰지 않는다.",
    "경고 없이 컴파일되고, 메모리와 열린 파일을 남기지 않는다.",
    "모든 자동 테스트가 통과한다.",
  ],
  stdin: "add 2026-12-24 식비 8500 준과 점심\nadd 2026-12-24 교통 1500\nadd 2026-12-25 식비 12000\nlist\nsum\nquit\n",
  tasks: [
    {
      id: "record",
      title: "지출 한 건",
      tier: "core",
      instructions: md`
\`ledger.h\`는 모든 파일이 함께 쓰는 약속입니다([[lesson:c-headers-files]]). 구조체와 함수의 이름을 먼저 읽습니다. 고치지 않아도 됩니다.

지출 한 건은 명령에서도 파일에서도 같은 모양의 한 줄입니다.

\`\`\`text
2026-12-24 식비 8500 준과 점심
\`\`\`

\`record.c\`의 두 함수를 완성합니다. \`parse_record(line, out)\`은 한 줄을 검사해 \`out\`을 채우고 \`PARSE_OK\`를 돌려줍니다([[lesson:c-string-functions]], [[lesson:c-line-input]]). 잘못되었으면 \`out\`을 **그대로 두고** 아래 표에서 먼저 나오는 까닭을 돌려줍니다.

| 부분 | 규칙 | 어겼을 때 |
| --- | --- | --- |
| 날짜 | 열 글자 \`2026-12-24\`. 달은 1~12, 날은 1~31 | \`PARSE_BAD_DATE\` |
| 종류 | 1~15바이트 | \`PARSE_BAD_CATEGORY\` |
| 금액 | 1에서 10억 사이의 정수. \`8500원\`처럼 다른 글자가 붙으면 안 된다 | \`PARSE_BAD_AMOUNT\` |
| 메모 | 금액 뒤의 빈칸 다음부터 줄 끝까지, 63바이트까지. 없으면 빈 글 | \`PARSE_LONG_MEMO\` |

- 줄 끝의 줄바꿈은 메모에 넣지 않습니다.
- 달마다 다른 날의 수는 확인하지 않습니다.

\`print_record(out, record)\`는 같은 모양의 한 줄을 \`out\`에 씁니다. 메모가 없으면 금액 바로 뒤에서 줄을 바꿉니다.
`,
      cells: [
        {
          kind: "code",
          id: "ledger-h",
          label: "ledger.h",
          lang: "c",
          starter: c`
#ifndef LEDGER_H
#define LEDGER_H

#include <stdbool.h>
#include <stdio.h>

/* ── record.c: 지출 한 건 ── */

typedef struct {
    char date[11];          // 2026-12-24
    char category[16];      // 식비
    int amount;             // 8500
    char memo[64];          // 준과 점심 (없으면 빈 글)
} Record;

typedef enum { PARSE_OK, PARSE_BAD_DATE, PARSE_BAD_CATEGORY, PARSE_BAD_AMOUNT, PARSE_LONG_MEMO } ParseResult;

ParseResult parse_record(const char *line, Record *out);
void print_record(FILE *out, const Record *record);

/* ── ledger.c: 지출 여러 건 ── */

typedef struct {
    Record *records;
    int length, capacity;
} Ledger;                   // 빈 장부는 {0}

typedef struct {
    char category[16];
    long long amount;
} Total;

bool ledger_add(Ledger *ledger, const Record *record);
bool ledger_remove(Ledger *ledger, int number);             // number는 1부터 센다
Total *ledger_totals(const Ledger *ledger, int *count);     // 부른 쪽이 free한다
void ledger_free(Ledger *ledger);

/* ── storage.c: 파일 ── */

typedef enum { STORE_OK, STORE_NO_FILE, STORE_BAD_LINE, STORE_FAILED } StoreResult;

StoreResult ledger_save(const Ledger *ledger, const char *file_name);
StoreResult ledger_load(Ledger *ledger, const char *file_name, int *bad_line);

#endif
`,
        },
        {
          kind: "code",
          id: "record-c",
          label: "record.c",
          lang: "c",
          starter: c`
#include <ctype.h>
#include <stdlib.h>
#include <string.h>
#include "ledger.h"

ParseResult parse_record(const char *line, Record *out) {
    // TODO: 네 부분으로 나누어 차례로 검사하고, 모두 맞으면 out을 채웁니다.
    return PARSE_BAD_DATE;
}

void print_record(FILE *out, const Record *record) {
    // TODO: 종류, 금액, 메모도 씁니다.
    fprintf(out, "%s\n", record->date);
}
`,
        },
      ],
    },
    {
      id: "ledger",
      title: "장부",
      tier: "core",
      instructions: md`
\`ledger.c\`의 네 함수를 완성합니다([[lesson:c-dynamic-array]], [[lesson:c-sorting]]). 빈 장부는 \`Ledger ledger = {0};\`입니다.

| 함수 | 하는 일 |
| --- | --- |
| \`ledger_add\` | 끝에 복사해 넣고 \`true\`를 돌려줍니다. 자리가 없으면 배열을 늘립니다. 늘리지 못하면 장부를 **그대로 두고** \`false\`를 돌려줍니다. |
| \`ledger_remove\` | 1부터 센 \`number\`번째를 지우고 뒤의 것을 당깁니다. 없는 번호이면 \`false\`입니다. |
| \`ledger_totals\` | 종류마다의 합계를 담은 배열을 돌려주고, 종류의 수를 \`*count\`에 넣습니다. 금액이 큰 것부터이고, 금액이 같으면 \`strcmp\`의 순서입니다. |
| \`ledger_free\` | 메모리를 해제하고 빈 장부로 만듭니다. 그 뒤에 다시 넣을 수 있어야 합니다. |

- \`ledger_totals\`의 배열은 부른 쪽이 \`free\`합니다. 장부가 비었거나 메모리가 모자라면 \`NULL\`을 돌려주고 \`*count\`는 0입니다.
- 한 건이 10억까지이므로 세 건만 더해도 \`int\`의 범위를 넘을 수 있습니다.
`,
      cells: [
        {
          kind: "code",
          id: "ledger-c",
          label: "ledger.c",
          lang: "c",
          starter: c`
#include <stdlib.h>
#include <string.h>
#include "ledger.h"

bool ledger_add(Ledger *ledger, const Record *record) {
    // TODO: 자리가 없으면 늘리고 끝에 넣습니다.
    return false;
}

bool ledger_remove(Ledger *ledger, int number) {
    // TODO: 뒤의 것을 한 칸씩 당깁니다.
    return false;
}

Total *ledger_totals(const Ledger *ledger, int *count) {
    // TODO: 종류마다 더한 뒤 정렬합니다.
    *count = 0;
    return NULL;
}

void ledger_free(Ledger *ledger) {
    // TODO: 배열을 해제하고 빈 장부로 만듭니다.
}
`,
        },
      ],
    },
    {
      id: "storage",
      title: "파일에 저장하고 불러오기",
      tier: "core",
      instructions: md`
\`storage.c\`의 두 함수를 완성합니다([[lesson:c-file-io]], [[lesson:c-error-handling]]).

\`ledger_save(ledger, file_name)\`은 한 건에 한 줄씩 씁니다. 파일을 열거나 쓰지 못하면 \`STORE_FAILED\`입니다.

\`ledger_load(ledger, file_name, bad_line)\`은 파일의 내용으로 장부를 바꿉니다. 있던 지출은 버립니다.

| 결과 | 때 |
| --- | --- |
| \`STORE_OK\` | 모두 읽었을 때 |
| \`STORE_NO_FILE\` | 파일을 열 수 없을 때 |
| \`STORE_BAD_LINE\` | \`parse_record\`가 거절한 줄이 있을 때. 1부터 센 줄 번호를 \`*bad_line\`에 넣습니다. |
| \`STORE_FAILED\` | 메모리가 모자랄 때 |

- \`STORE_OK\`가 아니면 장부는 부르기 전 그대로입니다.
- 빈 줄은 건너뜁니다. 줄 번호를 셀 때는 빈 줄도 셉니다.
- 어느 결과이든 파일을 닫고, 중간까지 읽은 지출을 해제합니다.
`,
      cells: [
        {
          kind: "code",
          id: "storage-c",
          label: "storage.c",
          lang: "c",
          starter: c`
#include <string.h>
#include "ledger.h"

StoreResult ledger_save(const Ledger *ledger, const char *file_name) {
    // TODO: 파일을 열어 한 건에 한 줄씩 쓰고 닫습니다.
    return STORE_FAILED;
}

StoreResult ledger_load(Ledger *ledger, const char *file_name, int *bad_line) {
    // TODO: 새 장부에 읽어 들인 뒤, 끝까지 성공했을 때만 바꿉니다.
    return STORE_NO_FILE;
}
`,
        },
      ],
    },
    {
      id: "commands",
      title: "명령을 더하고 설계 설명하기",
      tier: "supplement",
      instructions: md`
\`main.c\`를 고칩니다. 이미 있는 명령의 출력은 바꾸지 않습니다. 파일 이름은 실행 인자로 받고, 없으면 \`ledger.txt\`입니다.

**명령 두 개를 더합니다.**
- \`remove 2\`는 2번을 지우고 \`2번을 지웠습니다\`를 출력합니다. 없는 번호이면 \`그런 번호가 없습니다: 9\`처럼 받은 글을 붙입니다.
- \`month 2026-12\`는 그달의 지출을 \`list\`와 같은 번호로 보여 주고, \`2026-12 합계 20500원\`으로 끝냅니다.

**파일을 읽고 쓰지 못할 때를 처리합니다.** 지금 코드는 파일이 망가졌으면 빈 장부로 시작하고, 끝낼 때 그 파일을 덮어써서 지출을 모두 잃습니다. 다음 세 경우에 표준 오류에 까닭을 쓰고 종료 코드 1로 끝냅니다. 읽지 못했을 때는 파일을 건드리지 않습니다.

| 때 | 표준 오류 |
| --- | --- |
| 읽을 수 없는 줄이 있다 | \`ledger.txt의 2번째 줄이 잘못되었습니다\` |
| 읽다가 메모리가 모자란다 | \`ledger.txt를 읽지 못했습니다\` |
| 저장하지 못했다 | \`ledger.txt에 저장하지 못했습니다\` |

파일이 없는 것은 오류가 아닙니다. 빈 장부로 시작합니다.
`,
      cells: [
        {
          kind: "code",
          id: "main-c",
          label: "main.c",
          lang: "c",
          starter: c`
#include <stdlib.h>
#include <string.h>
#include "ledger.h"

static void add_command(Ledger *ledger, const char *text) {
    static const char *reasons[] = {
        [PARSE_BAD_DATE] = "날짜는 2026-12-24처럼 적습니다",
        [PARSE_BAD_CATEGORY] = "종류는 15바이트(한글 다섯 글자)까지입니다",
        [PARSE_BAD_AMOUNT] = "금액은 1에서 10억 사이의 정수입니다",
        [PARSE_LONG_MEMO] = "메모는 63바이트까지입니다",
    };
    Record record;
    ParseResult result = parse_record(text, &record);
    if (result != PARSE_OK) {
        printf("추가하지 못했습니다: %s\n", reasons[result]);
    } else if (!ledger_add(ledger, &record)) {
        printf("추가하지 못했습니다: 장부에 넣을 수 없습니다\n");
    } else {
        printf("추가: ");
        print_record(stdout, &record);
    }
}

static void list_command(const Ledger *ledger) {
    for (int i = 0; i < ledger->length; i++) {
        printf("%d. ", i + 1);
        print_record(stdout, &ledger->records[i]);
    }
    printf("모두 %d건\n", ledger->length);
}

static void sum_command(const Ledger *ledger) {
    int count;
    long long all = 0;
    Total *totals = ledger_totals(ledger, &count);
    for (int i = 0; i < count; i++) {
        printf("%s %lld\n", totals[i].category, totals[i].amount);
        all += totals[i].amount;
    }
    free(totals);
    printf("합계 %lld원\n", all);
}

int main(int argc, char *argv[]) {
    const char *file_name = argc > 1 ? argv[1] : "ledger.txt";
    Ledger ledger = {0};
    int bad_line = 0;
    ledger_load(&ledger, file_name, &bad_line);     // TODO: 결과에 따라 알리고 끝냅니다.

    char line[200];
    while (fgets(line, sizeof(line), stdin) != NULL) {
        line[strcspn(line, "\n")] = '\0';
        if (strcmp(line, "quit") == 0) {
            break;
        } else if (strncmp(line, "add ", 4) == 0) {
            add_command(&ledger, line + 4);
        } else if (strcmp(line, "list") == 0) {
            list_command(&ledger);
        } else if (strcmp(line, "sum") == 0) {
            sum_command(&ledger);
        } else {                                    // TODO: remove와 month를 더합니다.
            printf("모르는 명령입니다: %s\n", line);
        }
    }

    ledger_save(&ledger, file_name);                // TODO: 결과에 따라 알리고 끝냅니다.
    ledger_free(&ledger);
    return 0;
}
`,
        },
        {
          kind: "text",
          id: "commands-answer",
          prompt: "(1) `ledger_totals`가 돌려준 메모리를 어느 함수가 언제 해제하는지와 그 약속을 헤더에 적어 두어야 하는 까닭, (2) 파일을 읽다가 실패했을 때 원래 장부와 파일이 그대로 남도록 지키는 코드의 줄, (3) 지출이 10만 건이고 종류가 1만 가지일 때 `ledger_totals`가 글을 비교하는 횟수의 어림값과 그것을 줄이는 방법을 설명해 주십시오.",
          minChars: 250,
          template: "1. 메모리를 해제하는 곳과 헤더에 적는 까닭:\n\n2. 장부와 파일을 지키는 줄:\n\n3. 비교 횟수와 줄이는 방법:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "지출 한 건", points: 25, guide: "네 부분을 버퍼를 넘지 않게 나누고 까닭을 구분하며, 쓴 줄을 다시 읽으면 같은 지출이 된다." },
    { id: "r2", label: "장부", points: 25, guide: "배열을 늘리다 실패해도 지출을 잃지 않고, 합계를 옳은 순서로 돌려주며, 해제할 책임이 분명하다." },
    { id: "r3", label: "파일", points: 20, guide: "성공했을 때만 장부를 바꾸고, 어느 길로 끝나도 파일을 닫고 메모리를 해제한다." },
    { id: "r4", label: "명령", points: 15, guide: "명령을 더해도 기존 출력이 그대로이고, 실패를 표준 오류와 종료 코드로 알리며, 망가진 파일을 덮어쓰지 않는다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "해제할 책임, 장부와 파일을 지킨 줄, 비교 횟수와 줄이는 방법을 자기 코드에 기대어 구체적으로 쓴다." },
  ],
  autoTests: [
    {
      id: "t-parse",
      taskId: "record",
      title: "parse_record: 한 줄을 네 부분으로 나눈다",
      code: c`
Record r;
CHECK_EQ(parse_record("2026-12-24 식비 8500 준과 점심\n", &r), PARSE_OK, "메모가 있는 줄의 결과");
CHECK_STR(r.date, "2026-12-24", "날짜");
CHECK_STR(r.category, "식비", "종류");
CHECK_EQ(r.amount, 8500, "금액");
CHECK_STR(r.memo, "준과 점심", "메모");
CHECK_EQ(parse_record("2026-01-31 book 1", &r), PARSE_OK, "메모와 줄바꿈이 없는 줄의 결과");
CHECK_STR(r.memo, "", "적지 않은 메모");
CHECK_EQ(r.amount, 1, "금액");
CHECK_EQ(parse_record("2026-01-31 x 1", &r), PARSE_OK, "종류가 한 글자인 줄의 결과");
CHECK_EQ(parse_record("2026-01-01 가나다라마 1000000000 0123456789012345678901234567890123456789012345678901234567890ab\n", &r), PARSE_OK, "종류 15바이트, 금액 10억, 메모 63바이트인 줄의 결과");
CHECK_STR(r.category, "가나다라마", "15바이트인 종류");
CHECK_EQ(strlen(r.memo), 63, "메모의 길이");
`,
      hint: "`char date[32]` 같은 넉넉한 버퍼에 `sscanf(line, \"%31s %31s %31s %n\", date, category, amount, &used)`로 나누면, 메모는 `line + used`에서 시작합니다. 크기를 확인한 뒤에 `out`으로 옮깁니다.",
    },
    {
      id: "t-parse-bad",
      taskId: "record",
      title: "parse_record: 잘못된 까닭을 구분하고 out을 그대로 둔다",
      code: c`
struct { const char *line; ParseResult expected; } cases[] = {
    {"", PARSE_BAD_DATE},
    {"2026-1-2 식비 100", PARSE_BAD_DATE},
    {"2026/12/24 식비 100", PARSE_BAD_DATE},
    {"2026-13-01 식비 100", PARSE_BAD_DATE},
    {"2026-00-01 식비 100", PARSE_BAD_DATE},
    {"2026-12-32 식비 100", PARSE_BAD_DATE},
    {"2026-12-24가 식비 100", PARSE_BAD_DATE},
    {"2026-1a-24 식비 100", PARSE_BAD_DATE},
    {"x026-12-24 식비 100", PARSE_BAD_DATE},
    {"2026-12-24", PARSE_BAD_CATEGORY},
    {"2026-12-24 abcdefghijklmnop 100", PARSE_BAD_CATEGORY},
    {"2026-12-24 aaaaaaaaaabbbbbbbbbbccccccccccdddddddddd 100", PARSE_BAD_CATEGORY},
    {"2026-12-24 식비", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 점심", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 8500원", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 0", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 -100", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 1000000001", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 99999999999999", PARSE_BAD_AMOUNT},
    {"2026-12-24 식비 100 0123456789012345678901234567890123456789012345678901234567890abc", PARSE_LONG_MEMO},
    {"2026-99-24 식비 점심", PARSE_BAD_DATE},
};
for (int i = 0; i < (int)(sizeof(cases) / sizeof(cases[0])); i++) {
    Record r = {"old", "old", 7, "old"};
    CHECK_EQ(parse_record(cases[i].line, &r), cases[i].expected, "\"%s\"의 결과(0 OK, 1 날짜, 2 종류, 3 금액, 4 메모)", cases[i].line);
    CHECK(strcmp(r.date, "old") == 0 && strcmp(r.category, "old") == 0 && r.amount == 7 && strcmp(r.memo, "old") == 0, "\"%s\"는 잘못된 줄인데 out이 바뀌었습니다", cases[i].line);
}
`,
      hint: "금액은 `strtol(amount, &end, 10)`으로 바꾸고, `end == amount`이면 숫자가 없는 것이고 `*end != '\\0'`이면 다른 글자가 붙은 것입니다. `out`에는 네 가지를 모두 확인한 뒤에 씁니다.",
    },
    {
      id: "t-print",
      taskId: "record",
      title: "print_record: 다시 읽을 수 있는 한 줄을 쓴다",
      code: c`
Record a = {"2026-12-24", "식비", 8500, "준과 점심"}, b = {"2026-12-25", "book", 12000, ""}, again;
CHECK_STR(OUTPUT_OF(print_record(stdout, &a)), "2026-12-24 식비 8500 준과 점심\n", "메모가 있는 지출의 출력");
CHECK_STR(OUTPUT_OF(print_record(stdout, &b)), "2026-12-25 book 12000\n", "메모가 없는 지출의 출력");
CHECK_EQ(parse_record("2026-12-24 식비 8500   준과  점심 \n", &again), PARSE_OK, "빈칸이 여러 개인 줄의 결과");
CHECK_STR(OUTPUT_OF(print_record(stdout, &again)), "2026-12-24 식비 8500 준과  점심 \n", "읽은 지출을 다시 쓴 줄. 메모 안의 빈칸은 그대로 남습니다");
`,
      hint: "`fprintf(out, …)`로 씁니다. `printf`로 쓰면 파일에 저장할 때 화면에 나옵니다. 빈칸과 메모는 `memo[0] != '\\0'`일 때만 씁니다.",
    },
    {
      id: "t-add",
      taskId: "ledger",
      title: "ledger_add, ledger_free: 늘어나도 잃지 않는다",
      code: c`
Ledger ledger = {0};
Record r = {"2026-12-24", "식비", 0, "점심"};
for (int i = 1; i <= 1000; i++) {
    r.amount = i;
    CHECK(ledger_add(&ledger, &r), "%d번째로 넣은 결과가 false입니다", i);
}
CHECK_EQ(ledger.length, 1000, "1,000건을 넣은 뒤의 length");
for (int i = 0; i < 1000; i++) {
    CHECK_EQ(ledger.records[i].amount, i + 1, "%d번의 금액", i + 1);
}
CHECK_STR(ledger.records[999].memo, "점심", "1000번의 메모");
CHECK(MALLOC_CALLS() <= 20, "메모리를 %d번 받았습니다. 자리가 모자랄 때마다 두 배로 늘리면 20번을 넘지 않습니다", (int)MALLOC_CALLS());
int full = ledger.length;
while (ledger.length < ledger.capacity) {
    ledger_add(&ledger, &r);
}
full = ledger.length;
FAIL_MALLOC(1);
CHECK(!ledger_add(&ledger, &r), "메모리가 모자랄 때는 false를 돌려주어야 합니다");
CHECK_EQ(ledger.length, full, "넣지 못한 뒤의 length");
CHECK_EQ(ledger.records[0].amount, 1, "넣지 못한 뒤 1번의 금액");
ledger_free(&ledger);
CHECK(ledger.records == NULL && ledger.length == 0 && ledger.capacity == 0, "ledger_free 뒤에는 빈 장부여야 합니다");
CHECK_NO_LEAK("ledger_free를 부른 뒤");
CHECK(ledger_add(&ledger, &r), "해제한 장부에 다시 넣은 결과가 false입니다");
CHECK_EQ(ledger.length, 1, "해제한 뒤 한 건을 넣었을 때의 length");
ledger_free(&ledger);
`,
      hint: "`realloc`의 결과는 다른 포인터에 받아 `NULL`인지 확인한 뒤 `ledger->records`에 넣습니다. `ledger_free`는 `free`한 뒤 `*ledger = (Ledger){0};`으로 비웁니다.",
    },
    {
      id: "t-remove",
      taskId: "ledger",
      title: "ledger_remove: 지우고 당긴다",
      code: c`
Ledger ledger = {0};
Record r = {"2026-12-24", "식비", 0, ""};
for (int i = 1; i <= 8; i++) {
    r.amount = i;
    ledger_add(&ledger, &r);
}
CHECK_EQ(ledger.length, 8, "여덟 건을 넣은 뒤의 length");
CHECK(!ledger_remove(&ledger, 0) && !ledger_remove(&ledger, 9) && !ledger_remove(&ledger, -1), "0, 9, -1번은 없으므로 false를 돌려주어야 합니다");
CHECK_EQ(ledger.length, 8, "없는 번호를 지운 뒤의 length");
CHECK(ledger_remove(&ledger, 8), "마지막 8번을 지운 결과가 false입니다");
CHECK(ledger_remove(&ledger, 1), "1번을 지운 결과가 false입니다");
CHECK(ledger_remove(&ledger, 3), "남은 것 가운데 3번을 지운 결과가 false입니다");
int expected[] = {2, 3, 5, 6, 7};
CHECK_EQ(ledger.length, 5, "세 건을 지운 뒤의 length");
for (int i = 0; i < 5; i++) {
    CHECK_EQ(ledger.records[i].amount, expected[i], "세 건을 지운 뒤 %d번의 금액", i + 1);
}
ledger_free(&ledger);
CHECK_NO_LEAK("장부를 해제한 뒤");
`,
      hint: "`number`번째의 자리는 `number - 1`입니다. `for (int i = number; i < ledger->length; i++)`로 `records[i - 1] = records[i]`를 되풀이하면 배열 끝을 넘어 읽지 않습니다.",
    },
    {
      id: "t-totals",
      taskId: "ledger",
      title: "ledger_totals: 종류마다 더해 큰 것부터 돌려준다",
      code: c`
Ledger ledger = {0};
int count = -1;
CHECK(ledger_totals(&ledger, &count) == NULL, "빈 장부의 결과는 NULL이어야 합니다");
CHECK_EQ(count, 0, "빈 장부의 count");
Record records[] = {
    {"2026-12-01", "bus", 1500, ""}, {"2026-12-01", "food", 8500, ""}, {"2026-12-02", "rent", 1000000000, ""},
    {"2026-12-02", "art", 1500, ""}, {"2026-12-03", "rent", 1000000000, ""}, {"2026-12-03", "food", 500, ""}, {"2026-12-04", "rent", 1000000000, ""},
};
for (int i = 0; i < 7; i++) {
    ledger_add(&ledger, &records[i]);
}
Total *totals = ledger_totals(&ledger, &count);
CHECK(totals != NULL, "지출이 있는 장부의 결과가 NULL입니다");
CHECK_EQ(count, 4, "종류의 수");
const char *names[] = {"rent", "food", "art", "bus"};
long long amounts[] = {3000000000, 9000, 1500, 1500};
for (int i = 0; i < 4; i++) {
    CHECK_STR(totals[i].category, names[i], "%d번째 종류", i + 1);
    CHECK_EQ(totals[i].amount, amounts[i], "%s의 합계", names[i]);
}
CHECK_STR(ledger.records[0].category, "bus", "합계를 구한 뒤 장부의 1번. 장부의 순서는 그대로여야 합니다");
free(totals);
FAIL_MALLOC(1);
count = -1;
CHECK(ledger_totals(&ledger, &count) == NULL, "메모리가 모자랄 때는 NULL을 돌려주어야 합니다");
CHECK_EQ(count, 0, "메모리가 모자랄 때의 count");
ledger_free(&ledger);
CHECK_NO_LEAK("합계와 장부를 해제한 뒤");
`,
      hint: "종류는 지출의 수보다 많을 수 없으므로 `length`개를 담을 배열을 받아 두면 됩니다. 비교 함수에서 `long long`의 차이를 `int`로 돌려주면 값이 잘리므로, 크기를 비교해 1이나 -1을 돌려줍니다.",
    },
    {
      id: "t-save",
      taskId: "storage",
      title: "ledger_save: 한 건에 한 줄씩 쓴다",
      code: c`
Record records[] = {{"2026-12-24", "식비", 8500, "준과 점심"}, {"2026-12-25", "book", 12000, ""}};
Ledger ledger = {records, 2, 2}, empty = {0};
WRITE_FILE("out.txt", "예전에 저장한 아주 긴 줄입니다. 남아 있으면 안 됩니다.\n");
CHECK_EQ(ledger_save(&ledger, "out.txt"), STORE_OK, "저장한 결과");
CHECK_STR(READ_FILE("out.txt"), "2026-12-24 식비 8500 준과 점심\n2026-12-25 book 12000\n", "저장한 파일의 내용");
CHECK_EQ(ledger_save(&empty, "empty.txt"), STORE_OK, "빈 장부를 저장한 결과");
CHECK_STR(READ_FILE("empty.txt"), "", "빈 장부를 저장한 파일의 내용");
CHECK_EQ(ledger_save(&ledger, "없는폴더/out.txt"), STORE_FAILED, "열 수 없는 파일에 저장한 결과");
CHECK_NO_LEAK("저장한 뒤");
`,
      hint: "`fopen(file_name, \"w\")`가 `NULL`이면 바로 `STORE_FAILED`를 돌려줍니다. 쓴 내용은 `fclose`할 때 파일에 옮겨지므로 `fclose`의 결과도 확인합니다.",
    },
    {
      id: "t-load",
      taskId: "storage",
      title: "ledger_load: 파일의 내용으로 장부를 바꾼다",
      code: c`
Ledger ledger = {0};
Record old = {"2025-01-01", "old", 1, ""};
int bad_line = -1;
ledger_add(&ledger, &old);
WRITE_FILE("in.txt", "2026-12-24 식비 8500 준과 점심\n\n   \n2026-12-25 book 12000");
CHECK_EQ(ledger_load(&ledger, "in.txt", &bad_line), STORE_OK, "읽은 결과(0 OK, 1 파일 없음, 2 잘못된 줄, 3 실패)");
CHECK_EQ(ledger.length, 2, "읽은 뒤의 length. 있던 지출은 버리고 빈 줄은 건너뜁니다");
CHECK_STR(ledger.records[0].memo, "준과 점심", "1번의 메모");
CHECK_STR(ledger.records[1].category, "book", "2번의 종류");
CHECK_EQ(ledger.records[1].amount, 12000, "2번의 금액. 파일의 마지막 줄에는 줄바꿈이 없습니다");
WRITE_FILE("empty.txt", "");
CHECK_EQ(ledger_load(&ledger, "empty.txt", &bad_line), STORE_OK, "빈 파일을 읽은 결과");
CHECK_EQ(ledger.length, 0, "빈 파일을 읽은 뒤의 length");
for (int i = 1; i <= 100; i++) {
    Record r = {"2026-12-24", "식비", i, "메모"};
    ledger_add(&ledger, &r);
}
CHECK_EQ(ledger_save(&ledger, "many.txt"), STORE_OK, "100건을 저장한 결과");
CHECK_EQ(ledger_load(&ledger, "many.txt", &bad_line), STORE_OK, "저장한 파일을 다시 읽은 결과");
CHECK_EQ(ledger.length, 100, "저장한 파일을 다시 읽은 뒤의 length");
CHECK_EQ(ledger.records[99].amount, 100, "저장한 파일을 다시 읽은 뒤 100번의 금액");
ledger_free(&ledger);
CHECK_NO_LEAK("장부를 해제한 뒤");
`,
      hint: "`Ledger loaded = {0};`에 읽어 들이고, 끝까지 성공하면 `ledger_free(ledger); *ledger = loaded;`로 바꿉니다. 빈 줄은 `line[strspn(line, \" \\n\")] == '\\0'`으로 알 수 있습니다.",
    },
    {
      id: "t-load-bad",
      taskId: "storage",
      title: "ledger_load: 실패하면 장부를 그대로 둔다",
      code: c`
Ledger ledger = {0};
Record old = {"2025-01-01", "old", 77, ""};
int bad_line = -1;
ledger_add(&ledger, &old);
CHECK_EQ(ledger.length, 1, "한 건을 넣은 뒤의 length");
CHECK_EQ(ledger_load(&ledger, "nothing.txt", &bad_line), STORE_NO_FILE, "없는 파일을 읽은 결과(0 OK, 1 파일 없음, 2 잘못된 줄, 3 실패)");
WRITE_FILE("bad.txt", "2026-12-24 식비 8500\n\n2026-12-25 식비 많이\n2026-12-26 식비 1\n");
CHECK_EQ(ledger_load(&ledger, "bad.txt", &bad_line), STORE_BAD_LINE, "3번째 줄이 잘못된 파일을 읽은 결과");
CHECK_EQ(bad_line, 3, "잘못된 줄의 번호. 빈 줄도 셉니다");
CHECK_EQ(ledger.length, 1, "실패한 뒤의 length");
CHECK_EQ(ledger.records[0].amount, 77, "실패한 뒤 1번의 금액");
WRITE_FILE("good.txt", "2026-12-24 식비 8500\n");
FAIL_MALLOC(1);
CHECK_EQ(ledger_load(&ledger, "good.txt", &bad_line), STORE_FAILED, "메모리가 모자랄 때의 결과");
CHECK_EQ(ledger.length, 1, "메모리가 모자라 실패한 뒤의 length");
ledger_free(&ledger);
CHECK_NO_LEAK("장부를 해제한 뒤. 읽다가 실패했을 때도 파일을 닫고 읽던 지출을 해제해야 합니다");
`,
      hint: "결과를 변수에 담아 반복을 끝내고, 파일을 닫는 곳은 한 군데만 둡니다. 성공하지 않았으면 `ledger_free(&loaded)`를 부릅니다.",
    },
    {
      id: "t-commands",
      taskId: "commands",
      title: "remove와 month",
      code: c`
WRITE_FILE("ledger.txt", "2026-12-24 식비 8500 준과 점심\n2026-11-02 교통 1500\n2026-12-25 식비 12000\n");
CHECK_OUTPUT(RUN_MAIN("list\nsum\n"), "1. 2026-12-24 식비 8500 준과 점심\n2. 2026-11-02 교통 1500\n3. 2026-12-25 식비 12000\n모두 3건\n식비 20500\n교통 1500\n합계 22000원\n", "list와 sum의 출력. 앞의 세 단계를 마쳐야 나옵니다");
CHECK_OUTPUT(RUN_MAIN("month 2026-12\nmonth 2026-1\nmonth 2025-12\nquit\n"), "1. 2026-12-24 식비 8500 준과 점심\n3. 2026-12-25 식비 12000\n2026-12 합계 20500원\n2026-1 합계 0원\n2025-12 합계 0원\n", "month의 출력");
CHECK_OUTPUT(RUN_MAIN("remove 2\nremove 9\nremove 둘\nfoo\nlist\nquit\n"), "2번을 지웠습니다\n그런 번호가 없습니다: 9\n그런 번호가 없습니다: 둘\n모르는 명령입니다: foo\n1. 2026-12-24 식비 8500 준과 점심\n2. 2026-12-25 식비 12000\n모두 2건\n", "remove의 출력");
CHECK_EQ(EXIT_CODE(), 0, "종료 코드");
CHECK_STR(READ_FILE("ledger.txt"), "2026-12-24 식비 8500 준과 점심\n2026-12-25 식비 12000\n", "2번을 지우고 끝낸 뒤의 파일");
CHECK_NO_LEAK("프로그램이 끝난 뒤");
`,
      hint: "`strncmp(line, \"remove \", 7) == 0`이면 `line + 7`이 번호를 적은 글입니다. 달은 `strlen(month) == 7 && strncmp(record->date, month, 7) == 0`으로 비교하면 `2026-1`이 10월부터 12월까지 맞는 일이 없습니다.",
    },
    {
      id: "t-broken",
      taskId: "commands",
      title: "망가진 파일을 덮어쓰지 않는다",
      code: c`
const char *broken = "2026-12-24 식비 8500\nhello\n";
WRITE_FILE("ledger.txt", broken);
CHECK_OUTPUT(RUN_MAIN("list\nquit\n"), "", "2번째 줄이 망가진 파일로 시작했을 때의 표준 출력");
CHECK_EQ(EXIT_CODE(), 1, "망가진 파일로 시작했을 때의 종료 코드");
CHECK_OUTPUT(ERROR_OUTPUT(), "ledger.txt의 2번째 줄이 잘못되었습니다\n", "표준 오류");
CHECK_STR(READ_FILE("ledger.txt"), broken, "끝낸 뒤의 파일. 그대로 남아야 합니다");
WRITE_FILE("my.txt", "2026-12-24 식비 8500\n");
FAIL_MALLOC(1);
RUN_ARGS("quit\n", "my.txt");
CHECK_EQ(EXIT_CODE(), 1, "읽다가 메모리가 모자랄 때의 종료 코드");
CHECK_OUTPUT(ERROR_OUTPUT(), "my.txt를 읽지 못했습니다\n", "표준 오류");
CHECK_STR(READ_FILE("my.txt"), "2026-12-24 식비 8500\n", "읽지 못한 파일은 그대로 남아야 합니다");
CHECK_OUTPUT(RUN_ARGS("add 2026-12-24 책 100\nquit\n", "없는폴더/my.txt"), "추가: 2026-12-24 책 100\n", "저장할 수 없는 이름으로 시작했을 때의 표준 출력");
CHECK_EQ(EXIT_CODE(), 1, "저장하지 못했을 때의 종료 코드");
CHECK_OUTPUT(ERROR_OUTPUT(), "없는폴더/my.txt에 저장하지 못했습니다\n", "표준 오류");
CHECK_NO_LEAK("프로그램이 끝난 뒤");
`,
      hint: "`ledger_load`의 결과를 변수에 담고, `STORE_OK`와 `STORE_NO_FILE`이 아니면 `fprintf(stderr, …)`로 알린 뒤 `return 1`로 끝냅니다. 저장한 결과는 `ledger_free`를 부르기 전에 변수에 담아 둡니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "c",
      title: "따옴표가 든 CSV 한 줄 나누기",
      prompt: md`
표 계산 프로그램이 내보내는 CSV의 한 줄을 나누는 \`split_csv(line, fields, max)\`를 만듭니다. \`line\`을 고쳐 쓰고, 칸마다 시작하는 주소를 \`fields\`에 넣고, 칸의 수를 돌려줍니다. 메모리를 새로 받지 않습니다.

- 칸은 쉼표로 나뉩니다. 빈 칸은 빈 글이고, 빈 줄은 빈 칸 하나입니다. 줄 끝의 줄바꿈은 없앱니다.
- 큰따옴표로 시작하는 칸은 닫는 큰따옴표까지입니다. 그 안의 쉼표는 글자이고, 큰따옴표 두 개 \`""\`는 큰따옴표 한 글자입니다. 감싼 큰따옴표는 결과에 넣지 않습니다.
- 다음이면 \`-1\`을 돌려줍니다. 큰따옴표가 닫히지 않았을 때, 닫는 큰따옴표 뒤에 쉼표나 줄 끝이 아닌 글자가 있을 때, 칸이 \`max\`개보다 많을 때입니다.

예를 들어 \`"lunch, ""jun""",8500\`은 \`lunch, "jun"\`과 \`8500\`의 두 칸입니다.
`,
      starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

int split_csv(char *line, char *fields[], int max) {
    // TODO: 읽는 자리와 쓰는 자리를 따로 두고 한 글자씩 옮깁니다.
    int count = 0;
    for (char *field = strtok(line, ",\n"); field != NULL && count < max; field = strtok(NULL, ",\n")) {
        fields[count++] = field;
    }
    return count;
}

int main(void) {
    char line[] = "2026-12-24,,\"lunch, \"\"jun\"\"\",8500\n";
    char *fields[8];
    int count = split_csv(line, fields, 8);
    for (int i = 0; i < count; i++) {
        printf("%d: [%s]\n", i, fields[i]);
    }
    return 0;
}
`,
      tests: c`
static void check_split(const char *text, const char *const *expected, int count) {
    char line[80];
    char *fields[4];
    int shown = strcspn(text, "\n");
    snprintf(line, sizeof(line), "%s", text);
    CHECK_EQ(split_csv(line, fields, 4), count, "[%.*s]의 칸의 수", shown, text);
    for (int i = 0; i < count; i++) {
        CHECK_STR(fields[i], expected[i], "[%.*s]의 %d번 칸", shown, text, i);
    }
}
#define SPLIT(text, count, ...) check_split(text, (const char *const[]){__VA_ARGS__}, count)

TEST("쉼표로 나누고 줄바꿈을 없앤다") {
    SPLIT("a,bc,d\n", 3, "a", "bc", "d");
    SPLIT("one", 1, "one");
}

TEST("빈 칸도 센다") {
    SPLIT("a,,c,\n", 4, "a", "", "c", "");
    SPLIT("\n", 1, "");
    SPLIT(",", 2, "", "");
}

TEST("큰따옴표 안의 쉼표는 글자이다") {
    SPLIT("\"lunch, jun\",8500\n", 2, "lunch, jun", "8500");
    SPLIT("a,\"\",\",\"\n", 3, "a", "", ",");
}

TEST("큰따옴표 두 개는 한 글자이다") {
    SPLIT("\"say \"\"hi\"\"\",1\n", 2, "say \"hi\"", "1");
    SPLIT("\"\"\"\"", 1, "\"");
}

TEST("잘못된 줄은 -1") {
    const char *wrong[] = {"\"abc", "a,\"b,c\n", "\"a\"b,c", "1,2,3,4,5", "\"a\"\"", "a,b,c,d,"};
    for (int i = 0; i < 6; i++) {
        char line[40];
        char *fields[4];
        snprintf(line, sizeof(line), "%s", wrong[i]);
        CHECK_EQ(split_csv(line, fields, 4), -1, "[%.*s]의 결과(max는 4)", (int)strcspn(wrong[i], "\n"), wrong[i]);
    }
}
`,
      hints: [
        "`strtok`은 이어진 쉼표를 하나로 보아 빈 칸을 건너뛰고, 큰따옴표도 모릅니다. 읽는 포인터 `read`와 쓰는 포인터 `write`를 따로 두십시오. `\"\"`를 한 글자로 줄이면 쓰는 자리가 읽는 자리보다 뒤처지므로 같은 배열에 써도 됩니다.",
        "칸마다 할 일은 세 단계입니다. 시작 주소를 `fields`에 넣고, 글자를 옮기고, 칸을 끝낸 글자(쉼표, 줄바꿈, 끝)를 확인합니다. `'\\0'`을 쓰기 전에 그 글자를 변수에 담아 두지 않으면 읽을 글자를 덮어쓸 수 있습니다.",
        "큰따옴표로 시작한 칸은 `read++; while (*read != '\"' || read[1] == '\"') { if (*read == '\\0') return -1; if (*read == '\"') read++; *write++ = *read++; } read++;`로 옮깁니다. 그 뒤에 `char end = *read; if (end != ',' && end != '\\n' && end != '\\0') return -1; *write++ = '\\0';`를 두고, `end`가 쉼표일 때만 `read++`로 다음 칸을 읽습니다.",
      ],
      solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

int split_csv(char *line, char *fields[], int max) {
    const char *read = line;
    char *write = line;
    int count = 0;
    while (true) {
        if (count == max) {
            return -1;
        }
        fields[count++] = write;
        if (*read == '"') {
            read++;
            while (*read != '"' || read[1] == '"') {
                if (*read == '\0') {
                    return -1;
                }
                if (*read == '"') {
                    read++;                 // "" 가운데 하나를 건너뛴다
                }
                *write++ = *read++;
            }
            read++;
        } else {
            while (*read != ',' && *read != '\n' && *read != '\0') {
                *write++ = *read++;
            }
        }
        char end = *read;                   // 덮어쓰기 전에 담아 둔다
        if (end != ',' && end != '\n' && end != '\0') {
            return -1;
        }
        *write++ = '\0';
        if (end != ',') {
            return count;
        }
        read++;
    }
}

int main(void) {
    char line[] = "2026-12-24,,\"lunch, \"\"jun\"\"\",8500\n";
    char *fields[8];
    int count = split_csv(line, fields, 8);
    for (int i = 0; i < count; i++) {
        printf("%d: [%s]\n", i, fields[i]);
    }
    return 0;
}
`,
    },
    {
      key: "ch2",
      lang: "c",
      title: "작은 메모리 할당기",
      prompt: md`
큰 메모리 하나를 받아 두고 나누어 주는 할당기를 만듭니다. \`malloc\`과 \`free\`가 안에서 하는 일입니다.

- \`pool_init(pool, size)\`: \`size\`바이트를 한 번 \`malloc\`합니다. 받지 못하면 \`false\`입니다. \`size\`는 16 이상인 8의 배수입니다.
- \`pool_alloc(pool, size)\`: 쓰지 않는 자리에서 \`size\`바이트를 떼어 주소를 돌려줍니다. 주소는 8의 배수여야 합니다. 자리가 없거나 \`size\`가 1보다 작으면 \`NULL\`입니다.
- \`pool_free(pool, p)\`: 자리를 돌려받습니다. \`p\`가 \`NULL\`이면 아무 일도 하지 않습니다.
- \`pool_destroy(pool)\`: 받아 둔 메모리를 해제합니다.

블록마다 바로 앞에 8바이트 머리말(\`Header\`)을 두고 크기와 쓰는 중인지를 적습니다. 블록은 빈틈없이 이어져 있으므로, 머리말의 크기를 더하면 다음 머리말이 나옵니다.

\`\`\`text
[머리말 | 100바이트를 담는 104바이트][머리말 | 쓰지 않는 904바이트]
\`\`\`

이웃한 빈 자리는 합쳐져야 합니다. 100바이트 여러 개를 모두 돌려받은 뒤에는 그 자리에서 큰 블록 하나를 줄 수 있어야 합니다.
`,
      starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    unsigned char *memory;
    int size;
} Pool;

typedef struct {
    int size;           // 머리말을 뺀 크기. 8의 배수
    bool used;
} Header;

#define HEADER ((int)sizeof(Header))    // 8

static Header *header_at(const Pool *pool, int at) {
    return (Header *)(pool->memory + at);
}

bool pool_init(Pool *pool, int size) {
    // TODO: 메모리를 받고, 전체를 쓰지 않는 블록 하나로 만듭니다.
    *pool = (Pool){NULL, 0};
    return false;
}

void *pool_alloc(Pool *pool, int size) {
    // TODO: 앞에서부터 크기가 맞는 빈 블록을 찾아, 남으면 둘로 나눕니다.
    return NULL;
}

void pool_free(Pool *pool, void *p) {
    // TODO: p 바로 앞의 머리말을 고칩니다.
}

void pool_destroy(Pool *pool) {
    free(pool->memory);
    *pool = (Pool){NULL, 0};
}

/* 블록의 모양을 눈으로 확인하는 함수 */
void pool_print(const Pool *pool) {
    printf("%d바이트: ", pool->size);
    for (int at = 0; at < pool->size; at += HEADER + header_at(pool, at)->size) {
        printf("[%d %s]", header_at(pool, at)->size, header_at(pool, at)->used ? "사용" : "빈 자리");
    }
    printf("\n");
}

int main(void) {
    Pool pool;
    pool_init(&pool, 256);
    void *a = pool_alloc(&pool, 100);
    void *b = pool_alloc(&pool, 20);
    pool_print(&pool);      // 256바이트: [104 사용][24 사용][104 빈 자리]
    pool_free(&pool, a);
    pool_free(&pool, b);
    pool_alloc(&pool, 200);
    pool_print(&pool);      // 256바이트: [200 사용][40 빈 자리]
    pool_destroy(&pool);
    return 0;
}
`,
      tests: c`
#include <stdint.h>
#include <string.h>

TEST("8의 배수인 주소를 서로 겹치지 않게 준다") {
    Pool pool;
    unsigned char *p[8];
    CHECK(pool_init(&pool, 1024), "1024바이트로 시작한 결과가 false입니다");
    for (int i = 0; i < 8; i++) {
        p[i] = pool_alloc(&pool, 100);
        CHECK(p[i] != NULL, "1024바이트에서 100바이트를 %d번째로 받지 못했습니다. 블록마다 8바이트 머리말과 104바이트면 여덟 개가 들어갑니다", i + 1);
        CHECK_EQ((uintptr_t)p[i] % 8, 0, "%d번째 주소를 8로 나눈 나머지", i + 1);
        memset(p[i], i + 1, 100);
    }
    for (int i = 0; i < 8; i++) {
        for (int k = 0; k < 100; k++) {
            CHECK_EQ(p[i][k], i + 1, "%d번째 블록의 %d번 바이트. 다르면 다른 블록이나 머리말과 겹친 것입니다", i + 1, k);
        }
    }
    CHECK_EQ(MALLOC_CALLS(), 1, "malloc을 부른 횟수. pool_init에서 한 번만 부릅니다");
    pool_destroy(&pool);
    CHECK_NO_LEAK("pool_destroy를 부른 뒤");
}

TEST("자리가 없으면 NULL") {
    Pool pool;
    CHECK(pool_init(&pool, 128), "128바이트로 시작한 결과가 false입니다");
    CHECK(pool_alloc(&pool, 0) == NULL && pool_alloc(&pool, -8) == NULL, "0바이트와 -8바이트를 달라고 하면 NULL이어야 합니다");
    CHECK(pool_alloc(&pool, 121) == NULL, "121바이트는 머리말과 함께 128바이트에 들어가지 않습니다");
    void *whole = pool_alloc(&pool, 120);
    CHECK(whole != NULL, "128바이트 전체를 쓰는 120바이트를 받지 못했습니다");
    CHECK(pool_alloc(&pool, 1) == NULL, "빈 자리가 없을 때는 NULL이어야 합니다");
    pool_free(&pool, NULL);
    pool_free(&pool, whole);
    CHECK(pool_alloc(&pool, 1) != NULL, "돌려받은 뒤에는 다시 줄 수 있어야 합니다");
    pool_destroy(&pool);
}

TEST("돌려받은 자리를 다시 쓴다") {
    Pool pool;
    CHECK(pool_init(&pool, 256), "256바이트로 시작한 결과가 false입니다");
    unsigned char *a = pool_alloc(&pool, 64), *b = pool_alloc(&pool, 64), *c = pool_alloc(&pool, 64);
    CHECK(a != NULL && b != NULL && c != NULL, "256바이트에서 64바이트 세 개를 받지 못했습니다");
    memset(a, 1, 64);
    memset(c, 3, 64);
    pool_free(&pool, b);
    unsigned char *d = pool_alloc(&pool, 24), *e = pool_alloc(&pool, 24);
    CHECK(d == b, "앞에서부터 찾으면 돌려받은 자리의 첫 주소를 주어야 합니다");
    CHECK(e != NULL && e > d && e < c, "64바이트가 비었던 자리에는 24바이트 두 개와 머리말 하나가 들어갑니다");
    memset(d, 4, 24);
    memset(e, 5, 24);
    CHECK_EQ(a[63], 1, "앞 블록의 마지막 바이트");
    CHECK_EQ(c[0], 3, "뒤 블록의 첫 바이트");
    pool_destroy(&pool);
}

TEST("이웃한 빈 자리를 합친다") {
    int orders[3][4] = {{0, 1, 2, 3}, {3, 2, 1, 0}, {1, 3, 0, 2}};
    for (int t = 0; t < 3; t++) {
        Pool pool;
        void *p[4];
        CHECK(pool_init(&pool, 480), "480바이트로 시작한 결과가 false입니다");
        for (int i = 0; i < 4; i++) {
            p[i] = pool_alloc(&pool, 112);
            CHECK(p[i] != NULL, "480바이트에서 112바이트를 %d번째로 받지 못했습니다", i + 1);
        }
        for (int i = 0; i < 4; i++) {
            pool_free(&pool, p[orders[t][i]]);
        }
        CHECK(pool_alloc(&pool, 472) != NULL, "네 블록을 %d, %d, %d, %d번 순서로 모두 돌려받은 뒤 472바이트를 주지 못했습니다", orders[t][0], orders[t][1], orders[t][2], orders[t][3]);
        pool_destroy(&pool);
    }
}

TEST("메모리를 받지 못하면 false") {
    Pool pool;
    FAIL_MALLOC(1);
    CHECK(!pool_init(&pool, 128), "malloc이 실패하면 false를 돌려주어야 합니다");
}
`,
      hints: [
        "블록의 자리는 `at = 0`에서 시작해 `at += HEADER + header_at(pool, at)->size`로 넘어가고, `at < pool->size`인 동안 훑습니다. `pool_print`가 같은 방법을 씁니다. 받은 크기는 먼저 `(size + 7) / 8 * 8`로 올립니다.",
        "합치는 일은 `pool_alloc`이 훑을 때 하면 간단합니다. 지금 블록이 비었고 다음 블록도 비었으면, 다음 블록의 머리말과 크기를 지금 블록에 더합니다. 나눌 때는 남는 크기가 머리말과 8바이트를 담을 수 있을 때만 나눕니다. 그보다 작으면 통째로 줍니다.",
        "빈 블록 `h`를 만나면 `int next = at + HEADER + h->size; while (next < pool->size && !header_at(pool, next)->used) { h->size += HEADER + header_at(pool, next)->size; next = at + HEADER + h->size; }`로 합칩니다. `h->size - size >= HEADER + 8`이면 `*header_at(pool, at + HEADER + size) = (Header){h->size - size - HEADER, false}; h->size = size;`로 나눕니다. 주소는 `pool->memory + at + HEADER`이고, `pool_free`의 머리말은 `(Header *)((unsigned char *)p - HEADER)`입니다.",
      ],
      solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    unsigned char *memory;
    int size;
} Pool;

typedef struct {
    int size;           // 머리말을 뺀 크기. 8의 배수
    bool used;
} Header;

#define HEADER ((int)sizeof(Header))    // 8

static Header *header_at(const Pool *pool, int at) {
    return (Header *)(pool->memory + at);
}

bool pool_init(Pool *pool, int size) {
    *pool = (Pool){malloc(size), size};
    if (pool->memory == NULL) {
        return false;
    }
    *header_at(pool, 0) = (Header){size - HEADER, false};
    return true;
}

void *pool_alloc(Pool *pool, int size) {
    if (size < 1) {
        return NULL;
    }
    size = (size + 7) / 8 * 8;
    for (int at = 0; at < pool->size; at += HEADER + header_at(pool, at)->size) {
        Header *h = header_at(pool, at);
        if (h->used) {
            continue;
        }
        int next = at + HEADER + h->size;
        while (next < pool->size && !header_at(pool, next)->used) {     // 뒤의 빈 자리를 합친다
            h->size += HEADER + header_at(pool, next)->size;
            next = at + HEADER + h->size;
        }
        if (h->size < size) {
            continue;
        }
        if (h->size - size >= HEADER + 8) {                             // 남는 자리를 나눈다
            *header_at(pool, at + HEADER + size) = (Header){h->size - size - HEADER, false};
            h->size = size;
        }
        h->used = true;
        return pool->memory + at + HEADER;
    }
    return NULL;
}

void pool_free(Pool *pool, void *p) {
    if (p != NULL) {
        Header *h = (Header *)((unsigned char *)p - HEADER);
        h->used = false;
    }
}

void pool_destroy(Pool *pool) {
    free(pool->memory);
    *pool = (Pool){NULL, 0};
}

/* 블록의 모양을 눈으로 확인하는 함수 */
void pool_print(const Pool *pool) {
    printf("%d바이트: ", pool->size);
    for (int at = 0; at < pool->size; at += HEADER + header_at(pool, at)->size) {
        printf("[%d %s]", header_at(pool, at)->size, header_at(pool, at)->used ? "사용" : "빈 자리");
    }
    printf("\n");
}

int main(void) {
    Pool pool;
    pool_init(&pool, 256);
    void *a = pool_alloc(&pool, 100);
    void *b = pool_alloc(&pool, 20);
    pool_print(&pool);      // 256바이트: [104 사용][24 사용][104 빈 자리]
    pool_free(&pool, a);
    pool_free(&pool, b);
    pool_alloc(&pool, 200);
    pool_print(&pool);      // 256바이트: [200 사용][40 빈 자리]
    pool_destroy(&pool);
    return 0;
}
`,
    },
  ],
  gradingNotes: "설계 설명 (3)의 기대값: 앞에서부터 찾으면 지출 하나마다 평균 약 5천 번, 모두 약 5억 번 비교한다. 종류로 정렬한 뒤 이웃끼리 더하거나 해시 테이블로 찾으면 수십만~수백만 번으로 준다. (2)에서는 새 장부에 읽은 뒤 성공했을 때만 바꾸는 줄과, main이 저장하기 전에 끝나는 줄을 모두 짚어야 한다.",
});
