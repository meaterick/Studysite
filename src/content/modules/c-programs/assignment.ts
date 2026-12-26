import { c, defineAssignment, md } from "../../kit";

export default defineAssignment({
  key: "c-ledger",
  kind: "module",
  title: "명령줄 가계부",
  summary: md`
지출을 기록하는 명령줄 프로그램을 만듭니다. 사용자가 명령을 한 줄씩 입력하면 프로그램은 지출을 추가하거나, 목록과 합계를 출력합니다. 종료할 때는 모든 지출을 파일에 저장합니다. 문자열, 구조체, 늘어나는 배열(동적 배열), 정렬, 파일, 오류 처리 레슨에서 배운 내용을 함께 사용합니다.

다음 표는 완성한 프로그램에 명령을 위에서부터 차례로 입력했을 때의 출력입니다.

| 입력하는 명령 | 하는 일 | 출력 |
| --- | --- | --- |
| \`add 2026-12-24 식비 8500 준과 점심\` | 지출 한 건 추가 | \`추가: 2026-12-24 식비 8500 준과 점심\` |
| \`list\` | 모든 지출을 번호와 함께 출력 | \`1. 2026-12-24 식비 8500 준과 점심\`, 다음 줄에 \`모두 1건\` |
| \`sum\` | 종류별 합계와 전체 합계 출력 | \`식비 8500\`, 다음 줄에 \`합계 8500원\` |
| \`quit\` | 파일에 저장하고 종료 | 없음 |

프로그램은 파일 다섯 개로 나뉘어 있고, 함께 컴파일하면 실행 파일 하나가 됩니다. 과제마다 고치는 파일이 다릅니다.

| 파일 | 내용 | 고치는 과제 |
| --- | --- | --- |
| \`ledger.h\` | 모든 파일이 함께 사용하는 구조체와 함수의 선언 | 고치지 않음 |
| \`record.c\` | 지출 한 건을 검사하고 출력하는 함수 | 지출 한 건 |
| \`ledger.c\` | 지출 여러 건을 저장하고 합계를 구하는 함수 | 장부 |
| \`storage.c\` | 파일에 저장하고 불러오는 함수 | 파일에 저장하고 불러오기 |
| \`main.c\` | 명령을 읽고 알맞은 함수를 호출하는 \`main\` | 명령을 추가하고 설계 설명하기 |

**핵심** 과제 세 개를 표의 순서대로 완성합니다. 앞 과제에서 만든 함수를 뒤 과제에서 사용하기 때문입니다. 세 과제를 마치면 위의 네 명령이 모두 동작합니다. 그다음 **보충** 과제에서 명령 두 개를 추가하고, 잘못된 파일을 덮어쓰지 않게 고치고, 설계를 설명합니다.

\`main.c\`에는 네 명령을 처리하는 코드가 이미 있습니다. 입력 칸에 명령을 한 줄에 하나씩 입력하고 **실행**을 누르면 지금까지 만든 함수의 동작을 확인할 수 있습니다. 함수를 완성하기 전에는 \`add\` 명령이 \`추가하지 못했습니다\`로 시작하는 문장을 출력합니다. 프로그램이 저장한 파일은 다음에 실행할 때도 남아 있습니다. 따라서 세 과제를 완성한 뒤에는 앞의 실행에서 추가한 지출도 \`list\`의 출력에 나옵니다.
`,
  requirements: [
    "지출 한 건이 쓰인 한 줄을 날짜, 종류, 금액, 메모로 나누고, 잘못된 줄이면 네 부분 가운데 어디가 잘못되었는지 알린다.",
    "저장할 수 있는 지출의 수를 미리 제한하지 않는다. 메모리를 더 할당받지 못해도 이미 저장한 지출은 그대로 남는다.",
    "종류별 합계를 금액이 큰 것부터 출력한다.",
    "저장한 파일을 다시 읽으면 저장하기 전과 같은 장부가 된다. 형식이 잘못된 줄이 있는 파일은 덮어쓰지 않는다.",
    "컴파일할 때 경고가 없다. 프로그램이 끝나기 전에 할당받은 메모리를 모두 해제하고, 연 파일을 모두 닫는다.",
    "모든 자동 테스트를 통과한다.",
  ],
  stdin: "add 2026-12-24 식비 8500 준과 점심\nadd 2026-12-24 교통 1500\nadd 2026-12-25 식비 12000\nlist\nsum\nquit\n",
  tasks: [
    {
      id: "record",
      title: "지출 한 건",
      tier: "core",
      instructions: md`
지출 한 건을 처리하는 함수 두 개를 \`record.c\`에 만듭니다. \`parse_record\`는 한 줄의 문자열을 검사해 구조체에 저장하고, \`print_record\`는 구조체의 값을 다시 한 줄로 출력합니다.

### 먼저 읽을 파일

\`ledger.h\`는 네 개의 \`.c\` 파일이 모두 \`#include\`로 포함하는 헤더 파일입니다([[lesson:c-headers-files]]). 구조체, 열거형, 함수의 선언이 들어 있으며 고치지 않습니다. 이 과제에서는 다음 두 가지를 사용합니다.

- \`Record\`: 지출 한 건을 저장하는 구조체입니다. 멤버는 날짜 \`date\`, 종류 \`category\`, 금액 \`amount\`, 메모 \`memo\`입니다.
- \`ParseResult\`: \`parse_record\`의 결과를 나타내는 열거형입니다. \`PARSE_OK\`는 성공이고, 나머지 네 값은 잘못된 부분이 어디인지를 나타냅니다.

지출 한 건은 명령으로 입력할 때도, 파일에 저장할 때도 같은 형식의 한 줄입니다. 날짜, 종류, 금액, 메모의 순서로 쓰고 사이를 공백으로 구분합니다.

\`\`\`text
2026-12-24 식비 8500 준과 점심
\`\`\`

### parse_record(line, out)

한 줄을 네 부분으로 나누어 검사하고, 모두 올바르면 \`Record\`에 저장합니다([[lesson:c-string-functions]], [[lesson:c-line-input]]).

- **전달받는 값**: \`line\`은 검사할 한 줄의 문자열입니다. 끝에 줄바꿈이 있을 수도 있고 없을 수도 있습니다. \`out\`은 결과를 저장할 \`Record\`의 주소입니다.
- **반환하는 값**: 모두 올바르면 \`PARSE_OK\`입니다. 잘못된 부분이 있으면 아래 표에서 그 부분에 해당하는 값입니다.

| 검사하는 부분 | 올바른 값 | 잘못되었을 때 반환하는 값 |
| --- | --- | --- |
| 날짜 | \`2026-12-24\`와 같은 형식의 문자 10개. 월은 1~12, 일은 1~31 | \`PARSE_BAD_DATE\` |
| 종류 | 1~15바이트. 한글은 한 글자가 3바이트이므로 다섯 글자까지 | \`PARSE_BAD_CATEGORY\` |
| 금액 | 1 이상 10억 이하의 정수. 숫자 뒤에 다른 문자가 붙은 \`8500원\`은 잘못된 값 | \`PARSE_BAD_AMOUNT\` |
| 메모 | 63바이트까지. 메모는 없어도 됨 | \`PARSE_LONG_MEMO\` |

규칙은 다음과 같습니다.

1. 표의 순서대로 검사하고, 처음으로 잘못된 부분에 해당하는 값을 반환합니다. 날짜, 종류, 금액이 나오기 전에 줄이 끝나면 그 부분이 잘못된 것으로 취급합니다.
2. 네 부분이 모두 올바를 때만 \`*out\`에 저장합니다. 잘못된 부분이 있으면 \`*out\`을 **바꾸지 않습니다**.
3. 메모는 금액 뒤의 공백이 끝난 다음 문자부터 줄 끝까지입니다. 메모 안의 공백은 그대로 저장하고, 줄 끝의 줄바꿈은 저장하지 않습니다. 메모가 없으면 빈 문자열을 저장합니다.
4. 달마다 날의 수가 다른 것은 확인하지 않습니다. 따라서 \`2026-02-31\`도 올바른 날짜로 취급합니다.

| \`line\` | 반환하는 값 | 이유 |
| --- | --- | --- |
| \`2026-12-24 식비 8500 준과 점심\` | \`PARSE_OK\` | 네 부분이 모두 올바름 |
| \`2026-12-24 식비 8500\` | \`PARSE_OK\` | 메모는 없어도 됨 |
| \`2026-12-24 식비 8500원\` | \`PARSE_BAD_AMOUNT\` | 숫자 뒤에 \`원\`이 있음 |
| \`2026-12-24\` | \`PARSE_BAD_CATEGORY\` | 종류가 빠져 있음 |
| \`2026-99-24 식비 점심\` | \`PARSE_BAD_DATE\` | 날짜와 금액이 모두 잘못되었으나 날짜를 먼저 검사함 |

### print_record(out, record)

\`Record\` 하나를 위와 같은 형식의 한 줄로 출력합니다.

- **전달받는 값**: \`out\`은 출력할 대상을 나타내는 \`FILE\` 포인터입니다. 화면에 출력할 때는 \`stdout\`이고, 파일에 쓸 때는 \`fopen\`이 반환한 포인터입니다. \`record\`는 출력할 지출의 주소입니다.
- **반환하는 값**: 없습니다.

1. 날짜, 종류, 금액, 메모를 이 순서로 출력하고, 사이에 공백을 하나씩 출력합니다. 마지막에 줄바꿈을 출력합니다.
2. 메모가 빈 문자열이면 금액 바로 뒤에 줄바꿈을 출력합니다. 예를 들어 \`2026-12-25 book 12000\`에서 줄이 끝나며, 금액 뒤에 공백이 없습니다.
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
    char date[11];          // 날짜: 2026-12-24 (문자 10개와 널 문자)
    char category[16];      // 종류: 식비 (15바이트까지와 널 문자)
    int amount;             // 금액: 8500
    char memo[64];          // 메모: 준과 점심 (63바이트까지와 널 문자, 없으면 빈 문자열)
} Record;

// parse_record의 결과: 성공, 잘못된 날짜, 잘못된 종류, 잘못된 금액, 너무 긴 메모
typedef enum { PARSE_OK, PARSE_BAD_DATE, PARSE_BAD_CATEGORY, PARSE_BAD_AMOUNT, PARSE_LONG_MEMO } ParseResult;

ParseResult parse_record(const char *line, Record *out);
void print_record(FILE *out, const Record *record);

/* ── ledger.c: 지출 여러 건 ── */

typedef struct {
    Record *records;        // 지출을 저장하는 동적 배열의 시작 주소
    int length, capacity;   // 저장된 지출의 수, 배열의 용량
} Ledger;                   // 빈 장부는 Ledger ledger = {0};으로 선언

typedef struct {
    char category[16];
    long long amount;
} Total;

bool ledger_add(Ledger *ledger, const Record *record);
bool ledger_remove(Ledger *ledger, int number);             // number는 1부터 시작하는 번호
Total *ledger_totals(const Ledger *ledger, int *count);     // 반환한 배열은 호출한 함수가 free로 해제
void ledger_free(Ledger *ledger);

/* ── storage.c: 파일 ── */

// 저장하거나 불러온 결과: 성공, 파일 없음, 잘못된 줄, 그 밖의 실패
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
    // TODO: line을 날짜, 종류, 금액, 메모로 나누어 이 순서로 검사합니다.
    // 모두 올바르면 *out에 저장하고 PARSE_OK를 반환합니다.
    return PARSE_BAD_DATE;
}

void print_record(FILE *out, const Record *record) {
    // TODO: 지금은 날짜만 출력합니다. 종류, 금액, 메모도 출력하도록 고칩니다.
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
지출 여러 건을 저장하는 장부를 만듭니다. 장부는 \`ledger.h\`에 정의된 구조체 \`Ledger\`이고, 지출은 크기를 늘릴 수 있는 동적 배열에 저장합니다([[lesson:c-dynamic-array]]). \`ledger.c\`의 네 함수를 아래의 순서대로 완성합니다.

| \`Ledger\`의 멤버 | 뜻 | 빈 장부의 값 |
| --- | --- | --- |
| \`records\` | \`Record\` 배열의 시작 주소 | \`NULL\` |
| \`length\` | 지금 저장된 지출의 수 | 0 |
| \`capacity\` | 배열을 다시 할당하지 않고 저장할 수 있는 지출의 수 | 0 |

빈 장부는 \`Ledger ledger = {0};\`으로 선언합니다.

### ledger_add(ledger, record)

지출 한 건을 장부의 끝에 추가합니다.

- **전달받는 값**: \`ledger\`는 장부의 주소이고, \`record\`는 추가할 지출의 주소입니다.
- **반환하는 값**: 추가했으면 \`true\`, 메모리를 할당받지 못했으면 \`false\`입니다.

1. \`length\`와 \`capacity\`가 같으면 배열에 빈 공간이 없으므로 용량을 늘립니다.
2. 1,000건을 추가하는 동안 메모리를 할당받는 횟수는 20번을 넘지 않아야 합니다. 용량을 두 배씩 늘리면 이 조건을 만족합니다.
3. 용량을 늘리지 못하면 장부를 **바꾸지 않고** \`false\`를 반환합니다. 이미 저장한 지출도 그대로 남아 있어야 합니다.
4. 빈 공간이 있으면 \`*record\`를 마지막 지출 다음에 복사하고, \`length\`를 1 늘립니다.

예를 들어 \`length\`와 \`capacity\`가 모두 8일 때 한 건을 추가하면 \`length\`는 9, \`capacity\`는 16이 됩니다.

### ledger_free(ledger)

장부의 메모리를 해제하고 빈 장부로 만듭니다. 전달받는 값은 장부의 주소이고, 반환하는 값은 없습니다. 함수가 끝나면 세 멤버는 위 표의 빈 장부의 값이어야 합니다. 그래야 해제한 장부에 \`ledger_add\`로 지출을 다시 추가할 수 있습니다.

### ledger_remove(ledger, number)

지출 한 건을 지웁니다.

- **전달받는 값**: \`ledger\`는 장부의 주소이고, \`number\`는 지울 지출의 번호입니다. 번호는 \`list\` 명령이 출력하는 번호와 같으며 1부터 시작합니다.
- **반환하는 값**: 지웠으면 \`true\`, 없는 번호이면 \`false\`입니다.

1. \`number\`가 1보다 작거나 \`length\`보다 크면 없는 번호입니다. 이때는 장부를 바꾸지 않습니다.
2. 지운 지출보다 뒤에 있던 지출을 모두 한 위치씩 앞으로 옮기고, \`length\`를 1 줄입니다.

예를 들어 금액이 차례로 10, 20, 30인 장부에서 2번을 지우면 10, 30이 남고 \`length\`는 2가 됩니다.

### ledger_totals(ledger, count)

종류별 합계를 구해 새 배열로 반환합니다. 배열의 원소는 종류 \`category\`와 합계 \`amount\`를 저장하는 구조체 \`Total\`입니다.

- **전달받는 값**: \`ledger\`는 장부의 주소이고, \`count\`는 종류의 수를 저장할 \`int\` 변수의 주소입니다.
- **반환하는 값**: 새로 할당받은 \`Total\` 배열의 시작 주소입니다. 장부가 비었거나 메모리를 할당받지 못했으면 \`NULL\`입니다.

1. 종류가 같은 지출의 금액을 모두 더해, 종류마다 원소 하나를 만듭니다.
2. 금액이 큰 것부터 정렬합니다([[lesson:c-sorting]]). 금액이 같으면 \`strcmp\`로 비교해 앞서는 종류를 먼저 둡니다.
3. \`*count\`에 종류의 수를 저장합니다. \`NULL\`을 반환할 때는 0을 저장합니다.
4. 장부에 저장된 지출의 순서는 바꾸지 않습니다.
5. 반환한 배열은 이 함수를 호출한 함수가 \`free\`로 해제합니다.

| 장부에 저장된 순서 | 종류 | 금액 |
| --- | --- | --- |
| 1 | \`bus\` | 1500 |
| 2 | \`food\` | 8500 |
| 3 | \`art\` | 1500 |
| 4 | \`food\` | 500 |

이 장부의 결과는 \`food\` 9000, \`art\` 1500, \`bus\` 1500의 순서이고 \`*count\`는 3입니다. \`art\`와 \`bus\`는 금액이 같으므로 \`strcmp\`의 순서를 따릅니다.

합계는 \`long long\`으로 계산합니다. 금액 한 건이 10억까지이므로 세 건만 더해도 30억이 되어, \`int\`의 최댓값인 약 21억을 넘을 수 있습니다.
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
    // TODO: 빈 공간이 없으면 배열의 용량을 늘리고, 마지막 지출 다음에 *record를 복사합니다.
    return false;
}

bool ledger_remove(Ledger *ledger, int number) {
    // TODO: 번호를 확인하고, 지울 지출보다 뒤에 있는 지출을 한 위치씩 앞으로 옮깁니다.
    return false;
}

Total *ledger_totals(const Ledger *ledger, int *count) {
    // TODO: 새 배열에 종류별 합계를 저장하고, 정렬한 뒤 배열의 주소를 반환합니다.
    *count = 0;
    return NULL;
}

void ledger_free(Ledger *ledger) {
    // TODO: 배열을 해제하고, 세 멤버를 빈 장부의 값으로 바꿉니다.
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
장부를 파일에 저장하는 함수와 파일에서 불러오는 함수를 \`storage.c\`에 만듭니다([[lesson:c-file-io]], [[lesson:c-error-handling]]). 파일에는 지출 한 건을 한 줄로 저장합니다. 두 함수의 결과는 \`ledger.h\`에 정의된 열거형 \`StoreResult\`로 반환합니다.

### ledger_save(ledger, file_name)

장부의 모든 지출을 파일에 씁니다.

- **전달받는 값**: \`ledger\`는 저장할 장부의 주소이고, \`file_name\`은 파일 이름입니다.
- **반환하는 값**: 모두 저장했으면 \`STORE_OK\`, 파일을 열거나 쓰지 못했으면 \`STORE_FAILED\`입니다.

1. 파일에 원래 있던 내용은 지우고 새로 씁니다.
2. 앞에서 만든 \`print_record\`를 사용해 한 건에 한 줄씩 씁니다. 빈 장부를 저장하면 내용이 없는 파일이 됩니다.
3. 성공했을 때도 실패했을 때도 연 파일은 닫습니다.

### ledger_load(ledger, file_name, bad_line)

파일을 한 줄씩 읽어, 장부의 내용을 파일의 내용으로 바꿉니다. 장부에 원래 있던 지출은 해제합니다.

- **전달받는 값**: \`ledger\`는 내용을 바꿀 장부의 주소이고, \`file_name\`은 파일 이름입니다. \`bad_line\`은 잘못된 줄의 번호를 저장할 \`int\` 변수의 주소입니다.
- **반환하는 값**: 다음 표의 값입니다.

| 반환하는 값 | 경우 |
| --- | --- |
| \`STORE_OK\` | 끝까지 읽었을 때 |
| \`STORE_NO_FILE\` | 파일을 열 수 없을 때 |
| \`STORE_BAD_LINE\` | \`parse_record\`가 \`PARSE_OK\`를 반환하지 않은 줄이 있을 때. 그 줄의 번호를 \`*bad_line\`에 저장 |
| \`STORE_FAILED\` | 메모리를 할당받지 못했을 때 |

1. \`STORE_OK\`가 아니면 장부는 함수를 호출하기 전과 같아야 합니다. 그래서 다른 장부에 먼저 읽고, 끝까지 성공했을 때만 \`*ledger\`를 바꿉니다.
2. 공백과 줄바꿈만 있는 빈 줄은 검사하지 않고 다음 줄을 읽습니다.
3. 줄 번호는 1부터 시작하며 빈 줄도 셉니다.
4. 어떤 값을 반환하든 연 파일을 닫습니다. 실패했으면 그때까지 읽은 지출의 메모리도 해제합니다.
5. 내용이 없는 파일을 읽으면 \`STORE_OK\`를 반환하고 장부는 빈 장부가 됩니다.

예를 들어 파일의 내용이 다음과 같으면 금액이 숫자가 아닌 줄에서 멈춥니다. 빈 줄도 세므로 \`*bad_line\`에 3을 저장하고 \`STORE_BAD_LINE\`을 반환합니다.

\`\`\`text
2026-12-24 식비 8500

2026-12-25 식비 많이
2026-12-26 식비 1
\`\`\`

\`ledger_save\`가 쓴 한 줄은 가장 길어도 102바이트입니다. 따라서 한 줄을 읽을 배열은 \`main.c\`와 같이 \`char line[200]\`이면 충분합니다.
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
    // TODO: 파일을 열고, print_record로 한 건에 한 줄씩 쓴 뒤 닫습니다.
    return STORE_FAILED;
}

StoreResult ledger_load(Ledger *ledger, const char *file_name, int *bad_line) {
    // TODO: 새로 선언한 빈 장부에 읽고, 끝까지 성공했을 때만 *ledger를 바꿉니다.
    return STORE_NO_FILE;
}
`,
        },
      ],
    },
    {
      id: "commands",
      title: "명령을 추가하고 설계 설명하기",
      tier: "supplement",
      instructions: md`
\`main.c\`에 명령 두 개를 추가하고, 파일을 읽거나 저장하지 못했을 때의 처리를 고칩니다. 마지막으로 설계에 관한 질문 세 개에 답합니다. 이미 있는 명령의 출력은 바꾸지 않습니다.

\`main\`은 파일에서 장부를 불러오고, 명령을 한 줄씩 읽어 처리한 뒤, 장부를 파일에 저장합니다. 파일 이름은 명령줄 인자로 전달받고, 인자가 없으면 \`ledger.txt\`를 사용합니다. 이 부분은 이미 작성되어 있습니다. 시작 코드의 \`argc > 1 ? argv[1] : "ledger.txt"\`는 \`argc > 1\`이 참이면 값이 \`argv[1]\`이고, 거짓이면 \`"ledger.txt"\`인 식입니다.

### 1. 명령 추가하기

\`remove 2\`처럼 입력하면 그 번호의 지출을 지웁니다.

1. 지웠으면 \`2번을 지웠습니다\`를 출력합니다.
2. 없는 번호이거나 번호가 숫자가 아니면 \`그런 번호가 없습니다: \` 뒤에 사용자가 입력한 문자열을 붙여 출력합니다. \`remove 9\`이면 \`그런 번호가 없습니다: 9\`, \`remove 둘\`이면 \`그런 번호가 없습니다: 둘\`입니다.

\`month 2026-12\`처럼 입력하면 그달의 지출과 합계를 출력합니다.

1. 날짜가 그달인 지출을 \`list\`와 같은 형식으로 출력합니다. 번호도 \`list\`가 출력하는 번호와 같습니다.
2. 마지막 줄에 \`2026-12 합계 20500원\`처럼 합계를 출력합니다. 그달의 지출이 없으면 이 줄만 출력하며 합계는 0원입니다.
3. 달은 \`2026-12\`처럼 문자 일곱 개를 모두 입력해야 합니다. \`month 2026-1\`은 10월부터 12월까지의 지출을 출력하지 않고 \`2026-1 합계 0원\`을 출력합니다.

예를 들어 \`list\`의 출력이 다음과 같다고 가정합니다.

\`\`\`text
1. 2026-12-24 식비 8500 준과 점심
2. 2026-11-02 교통 1500
3. 2026-12-25 식비 12000
모두 3건
\`\`\`

이때 \`month 2026-12\`의 출력은 다음과 같습니다. 11월의 지출인 2번은 출력하지 않습니다.

\`\`\`text
1. 2026-12-24 식비 8500 준과 점심
3. 2026-12-25 식비 12000
2026-12 합계 20500원
\`\`\`

### 2. 파일을 읽거나 저장하지 못했을 때 처리하기

시작 코드는 \`ledger_load\`와 \`ledger_save\`의 반환값을 확인하지 않습니다. 그래서 파일에 잘못된 줄이 있으면 빈 장부로 시작하고, 종료할 때 그 장부를 같은 파일에 저장합니다. 그 결과 파일에 있던 지출이 모두 없어집니다.

다음 세 경우에 표준 오류로 이유를 출력하고 종료 코드 1로 끝나도록 고칩니다.

| 경우 | 표준 오류에 출력하는 문장 |
| --- | --- |
| 파일에 잘못된 줄이 있음 | \`ledger.txt의 2번째 줄이 잘못되었습니다\` |
| 읽는 동안 메모리를 할당받지 못함 | \`ledger.txt를 읽지 못했습니다\` |
| 파일에 저장하지 못함 | \`ledger.txt에 저장하지 못했습니다\` |

1. \`ledger.txt\`는 예입니다. 실제로 사용한 파일 이름과 잘못된 줄의 번호를 출력합니다.
2. 파일을 읽지 못했으면 명령을 처리하지 않고 바로 끝냅니다. 파일에는 아무것도 쓰지 않습니다.
3. 저장하지 못했으면 장부의 메모리를 해제한 뒤 끝냅니다.
4. 파일이 없는 것은 오류가 아닙니다. 프로그램을 처음 실행한 경우이므로 빈 장부로 시작합니다.

### 3. 설계 설명하기

이 과제의 마지막에 있는 질문 세 개에 번호 순서대로 답합니다. 자신이 작성한 코드의 함수 이름과 줄을 근거로 제시합니다.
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

/* add 명령. text는 "add " 다음부터의 문자열 */
static void add_command(Ledger *ledger, const char *text) {
    // [PARSE_BAD_DATE] = "…"은 인덱스가 PARSE_BAD_DATE인 원소의 초깃값을 지정하는 문법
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

/* list 명령 */
static void list_command(const Ledger *ledger) {
    for (int i = 0; i < ledger->length; i++) {
        printf("%d. ", i + 1);
        print_record(stdout, &ledger->records[i]);
    }
    printf("모두 %d건\n", ledger->length);
}

/* sum 명령 */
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
    // TODO: 반환값을 확인합니다. 파일을 읽지 못했으면 이유를 출력하고 종료 코드 1로 끝냅니다.
    ledger_load(&ledger, file_name, &bad_line);

    char line[200];
    while (fgets(line, sizeof(line), stdin) != NULL) {
        line[strcspn(line, "\n")] = '\0';           // 줄 끝의 줄바꿈을 없앰
        if (strcmp(line, "quit") == 0) {
            break;
        } else if (strncmp(line, "add ", 4) == 0) {
            add_command(&ledger, line + 4);
        } else if (strcmp(line, "list") == 0) {
            list_command(&ledger);
        } else if (strcmp(line, "sum") == 0) {
            sum_command(&ledger);
        } else {                                    // TODO: 이 줄 앞에 remove와 month를 추가합니다.
            printf("모르는 명령입니다: %s\n", line);
        }
    }

    // TODO: 반환값을 확인합니다. 저장하지 못했으면 이유를 출력하고 종료 코드 1로 끝냅니다.
    ledger_save(&ledger, file_name);
    ledger_free(&ledger);
    return 0;
}
`,
        },
        {
          kind: "text",
          id: "commands-answer",
          prompt: "자신이 작성한 코드를 근거로 다음 세 가지를 설명해 주십시오.\n\n1. `ledger_totals`가 반환한 메모리를 어느 함수가 언제 해제합니까? 이 규칙을 헤더 파일에 작성해 두어야 하는 이유는 무엇입니까?\n2. 파일을 읽다가 실패했을 때 원래 장부를 바뀌지 않게 하는 코드는 어느 줄입니까? 원래 파일을 바뀌지 않게 하는 코드는 어느 줄입니까?\n3. 지출이 10만 건이고 종류가 1만 가지일 때, `ledger_totals`는 문자열을 대략 몇 번 비교합니까? 비교하는 횟수를 줄이는 방법은 무엇입니까?",
          minChars: 250,
          template: "1. 메모리를 해제하는 함수와 시점, 헤더 파일에 작성해 두는 이유:\n\n2. 장부를 바뀌지 않게 하는 줄과 파일을 바뀌지 않게 하는 줄:\n\n3. 문자열을 비교하는 횟수와 줄이는 방법:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "지출 한 건", points: 25, guide: "배열의 크기를 넘지 않게 네 부분으로 나누고, 잘못된 이유를 구분한다. 출력한 줄을 다시 읽으면 같은 지출이 된다." },
    { id: "r2", label: "장부", points: 25, guide: "배열을 늘리지 못해도 저장한 지출을 잃지 않고, 합계를 올바른 순서로 반환한다. 할당받은 메모리를 어느 함수가 해제하는지 분명하다." },
    { id: "r3", label: "파일", points: 20, guide: "끝까지 읽었을 때만 장부를 바꾼다. 성공했을 때도 실패했을 때도 파일을 닫고, 필요 없는 메모리를 해제한다." },
    { id: "r4", label: "명령", points: 15, guide: "명령을 추가해도 기존 명령의 출력이 그대로이다. 실패를 표준 오류와 종료 코드로 알리고, 잘못된 파일을 덮어쓰지 않는다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "메모리를 해제할 책임, 장부와 파일을 바뀌지 않게 하는 줄, 비교 횟수와 줄이는 방법을 자신의 코드를 근거로 구체적으로 설명한다." },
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
CHECK_STR(r.memo, "", "메모가 없는 줄의 메모");
CHECK_EQ(r.amount, 1, "금액");
CHECK_EQ(parse_record("2026-01-31 x 1", &r), PARSE_OK, "종류가 한 글자인 줄의 결과");
CHECK_EQ(parse_record("2026-01-01 가나다라마 1000000000 0123456789012345678901234567890123456789012345678901234567890ab\n", &r), PARSE_OK, "종류 15바이트, 금액 10억, 메모 63바이트인 줄의 결과");
CHECK_STR(r.category, "가나다라마", "15바이트인 종류");
CHECK_EQ(strlen(r.memo), 63, "메모의 길이");
`,
      hint: "먼저 `sscanf`로 한 줄을 나눕니다. `sscanf`는 표준 입력 대신 문자열에서 값을 읽는 함수입니다. `char date[32] = \"\";`처럼 크기가 32인 배열 `date`, `category`, `amount`를 빈 문자열로 선언하고, `int used = 0;`도 선언합니다. 그다음 `sscanf(line, \"%31s %31s %31s %n\", date, category, amount, &used);`를 호출합니다. `%31s`는 다음 공백까지 최대 31바이트를 읽고, `%n`은 지금까지 읽은 바이트 수를 `used`에 저장합니다. `%n` 앞의 공백은 금액 뒤에 이어진 공백을 모두 읽습니다. 따라서 메모는 `line + used`에서 시작합니다. 메모의 길이는 줄바꿈을 뺀 `strcspn(line + used, \"\\n\")`입니다. `Record`의 배열은 더 작으므로, 길이를 확인한 뒤에 `*out`으로 복사합니다. 메모는 그 길이만큼만 복사하고 끝에 널 문자를 저장합니다.",
    },
    {
      id: "t-parse-bad",
      taskId: "record",
      title: "parse_record: 잘못된 이유를 구분하고 out을 바꾸지 않는다",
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
      hint: "날짜, 종류, 금액, 메모의 순서로 검사하고, 잘못된 부분을 찾으면 바로 해당하는 값을 반환합니다. 날짜는 길이가 10이고, `date[4]`와 `date[7]`이 `'-'`이고, 나머지가 모두 숫자인지 확인합니다. 그다음 월 `strtol(date + 5, NULL, 10)`과 일 `strtol(date + 8, NULL, 10)`의 범위를 검사합니다. 금액은 `long value = strtol(amount, &end, 10);`으로 변환합니다. `int` 변수에 저장하면 `int`의 범위를 넘는 금액이 다른 값으로 바뀌어 올바른 금액으로 잘못 판정될 수 있습니다. `end == amount`이면 숫자가 없고, `*end != '\\0'`이면 숫자 뒤에 다른 문자가 있습니다. `*out`에는 네 부분을 모두 검사한 뒤에 저장합니다. 검사하는 도중에 저장하면 잘못된 줄인데도 `*out`이 바뀝니다.",
    },
    {
      id: "t-print",
      taskId: "record",
      title: "print_record: 다시 읽을 수 있는 한 줄을 출력한다",
      code: c`
Record a = {"2026-12-24", "식비", 8500, "준과 점심"}, b = {"2026-12-25", "book", 12000, ""}, again;
CHECK_STR(OUTPUT_OF(print_record(stdout, &a)), "2026-12-24 식비 8500 준과 점심\n", "메모가 있는 지출의 출력");
CHECK_STR(OUTPUT_OF(print_record(stdout, &b)), "2026-12-25 book 12000\n", "메모가 없는 지출의 출력");
CHECK_EQ(parse_record("2026-12-24 식비 8500   준과  점심 \n", &again), PARSE_OK, "공백이 여러 개인 줄의 결과");
CHECK_STR(OUTPUT_OF(print_record(stdout, &again)), "2026-12-24 식비 8500 준과  점심 \n", "읽은 지출을 다시 쓴 줄. 메모 안의 공백은 그대로 남습니다");
`,
      hint: "`printf`는 항상 표준 출력에 쓰므로, `print_record`에서 사용하면 파일에 저장할 때도 화면에 출력됩니다. `fprintf(out, …)`를 사용하면 `out`이 나타내는 대상에 씁니다. 먼저 날짜, 종류, 금액을 출력합니다. `record->memo[0] != '\\0'`이면 메모가 있다는 뜻이므로 공백 하나와 메모를 출력합니다. 줄바꿈은 마지막에 한 번만 출력합니다.",
    },
    {
      id: "t-add",
      taskId: "ledger",
      title: "ledger_add, ledger_free: 배열을 늘려도 저장한 지출이 그대로 남는다",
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
CHECK(MALLOC_CALLS() <= 20, "메모리를 %d번 할당받았습니다. 빈 공간이 없을 때마다 용량을 두 배로 늘리면 20번을 넘지 않습니다", (int)MALLOC_CALLS());
int full = ledger.length;
while (ledger.length < ledger.capacity) {
    ledger_add(&ledger, &r);
}
full = ledger.length;
FAIL_MALLOC(1);
CHECK(!ledger_add(&ledger, &r), "메모리를 할당받지 못하면 false를 반환해야 합니다");
CHECK_EQ(ledger.length, full, "넣지 못한 뒤의 length");
CHECK_EQ(ledger.records[0].amount, 1, "넣지 못한 뒤 1번의 금액");
ledger_free(&ledger);
CHECK(ledger.records == NULL && ledger.length == 0 && ledger.capacity == 0, "ledger_free 뒤에는 빈 장부여야 합니다");
CHECK_NO_LEAK("ledger_free를 호출한 뒤");
CHECK(ledger_add(&ledger, &r), "해제한 장부에 다시 넣은 결과가 false입니다");
CHECK_EQ(ledger.length, 1, "해제한 뒤 한 건을 넣었을 때의 length");
ledger_free(&ledger);
`,
      hint: "`ledger->length == ledger->capacity`이면 `realloc`으로 용량을 두 배로 늘립니다. 0은 두 배를 해도 0이므로, 용량이 0이면 8처럼 정해 둔 값으로 늘립니다. `realloc`의 반환값은 먼저 다른 포인터 변수에 저장하고, `NULL`이 아닐 때만 `ledger->records`에 대입합니다. 바로 대입하면 실패했을 때 원래 배열의 주소를 잃습니다. `ledger_free`에서는 `free(ledger->records);` 다음에 `*ledger = (Ledger){0};`을 실행합니다. `(Ledger){0}`은 모든 멤버가 0이나 `NULL`인 `Ledger` 값입니다.",
    },
    {
      id: "t-remove",
      taskId: "ledger",
      title: "ledger_remove: 지출 하나를 지우고 뒤의 지출을 앞으로 옮긴다",
      code: c`
Ledger ledger = {0};
Record r = {"2026-12-24", "식비", 0, ""};
for (int i = 1; i <= 8; i++) {
    r.amount = i;
    ledger_add(&ledger, &r);
}
CHECK_EQ(ledger.length, 8, "여덟 건을 넣은 뒤의 length");
CHECK(!ledger_remove(&ledger, 0) && !ledger_remove(&ledger, 9) && !ledger_remove(&ledger, -1), "0, 9, -1번은 없으므로 false를 반환해야 합니다");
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
      hint: "먼저 `number`가 1보다 작거나 `ledger->length`보다 크면 `false`를 반환합니다. `number`번째 지출의 인덱스는 `number - 1`이고, 바로 뒤에 있는 지출의 인덱스는 `number`입니다. `for (int i = number; i < ledger->length; i++)`로 반복하면서 `records[i]`를 `records[i - 1]`에 복사합니다. `i`가 `length`보다 작을 때만 읽으므로 배열의 범위를 넘지 않습니다. 반복이 끝나면 `length`를 1 줄입니다.",
    },
    {
      id: "t-totals",
      taskId: "ledger",
      title: "ledger_totals: 종류별 합계를 금액이 큰 것부터 반환한다",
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
CHECK(ledger_totals(&ledger, &count) == NULL, "메모리를 할당받지 못하면 NULL을 반환해야 합니다");
CHECK_EQ(count, 0, "메모리가 모자랄 때의 count");
ledger_free(&ledger);
CHECK_NO_LEAK("합계와 장부를 해제한 뒤");
`,
      hint: "종류의 수는 지출의 수보다 많을 수 없으므로 `Total`을 `length`개 저장할 배열을 할당받습니다. 지출마다 같은 종류가 이 배열에 있는지 `strcmp`로 확인합니다. 있으면 금액을 더하고, 없으면 새 원소로 추가합니다. 마지막에 `qsort`로 정렬합니다. 비교 함수에서 두 합계의 차이를 그대로 반환하면 안 됩니다. `long long`인 차이가 `int`의 범위를 넘으면 값이 달라지기 때문입니다. 앞의 합계가 더 크면 -1, 더 작으면 1을 반환하고, 같으면 `strcmp`의 결과를 반환합니다.",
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
      hint: "`fopen(file_name, \"w\")`로 파일을 열고, 반환값이 `NULL`이면 바로 `STORE_FAILED`를 반환합니다. 지출마다 `print_record`를 호출해 한 줄씩 씁니다. 쓴 내용의 일부는 메모리에 남아 있다가 `fclose`를 호출할 때 파일에 기록됩니다. 그래서 `fclose`의 반환값도 확인하며, 0이 아니면 저장하지 못한 것입니다. 쓰는 동안 오류가 있었는지는 `fclose`를 호출하기 전에 `ferror(file)`로 확인합니다. 0이 아니면 오류가 있었다는 뜻입니다.",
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
      hint: "`Ledger loaded = {0};`으로 빈 장부를 선언하고, 파일의 지출을 `ledger`가 아니라 `loaded`에 추가합니다. `fgets`로 한 줄을 읽을 때마다 줄 번호를 1 늘립니다. `strspn(line, \" \\n\")`은 `line`의 앞부분에 공백과 줄바꿈이 몇 개 이어지는지 반환합니다. 그 위치의 문자가 널 문자이면, 곧 `line[strspn(line, \" \\n\")] == '\\0'`이면 빈 줄입니다. 끝까지 성공하면 `ledger_free(ledger);`로 원래 지출을 해제하고 `*ledger = loaded;`로 바꿉니다.",
    },
    {
      id: "t-load-bad",
      taskId: "storage",
      title: "ledger_load: 실패하면 장부를 바꾸지 않는다",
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
      hint: "`StoreResult result = STORE_OK;`를 선언하고 줄을 읽기 시작합니다. 잘못된 줄이 있거나 `ledger_add`가 `false`를 반환하면 `result`에 결과를 저장하고 `break`로 반복을 끝냅니다. 반복문 안에서 바로 `return`하면 파일을 닫지 않고 함수가 끝납니다. 파일은 반복문 다음의 한 곳에서만 닫습니다. `result`가 `STORE_OK`가 아니면 `ledger_free(&loaded)`를 호출하고 `*ledger`는 바꾸지 않습니다.",
    },
    {
      id: "t-commands",
      taskId: "commands",
      title: "main: remove와 month 명령을 처리한다",
      code: c`
WRITE_FILE("ledger.txt", "2026-12-24 식비 8500 준과 점심\n2026-11-02 교통 1500\n2026-12-25 식비 12000\n");
CHECK_OUTPUT(RUN_MAIN("list\nsum\n"), "1. 2026-12-24 식비 8500 준과 점심\n2. 2026-11-02 교통 1500\n3. 2026-12-25 식비 12000\n모두 3건\n식비 20500\n교통 1500\n합계 22000원\n", "list와 sum의 출력. 앞의 세 과제를 완성해야 이 출력이 나옵니다");
CHECK_OUTPUT(RUN_MAIN("month 2026-12\nmonth 2026-1\nmonth 2025-12\nquit\n"), "1. 2026-12-24 식비 8500 준과 점심\n3. 2026-12-25 식비 12000\n2026-12 합계 20500원\n2026-1 합계 0원\n2025-12 합계 0원\n", "month의 출력");
CHECK_OUTPUT(RUN_MAIN("remove 2\nremove 9\nremove 둘\nfoo\nlist\nquit\n"), "2번을 지웠습니다\n그런 번호가 없습니다: 9\n그런 번호가 없습니다: 둘\n모르는 명령입니다: foo\n1. 2026-12-24 식비 8500 준과 점심\n2. 2026-12-25 식비 12000\n모두 2건\n", "remove의 출력");
CHECK_EQ(EXIT_CODE(), 0, "종료 코드");
CHECK_STR(READ_FILE("ledger.txt"), "2026-12-24 식비 8500 준과 점심\n2026-12-25 식비 12000\n", "2번을 지우고 끝낸 뒤의 파일");
CHECK_NO_LEAK("프로그램이 끝난 뒤");
`,
      hint: "`strncmp(line, \"remove \", 7) == 0`이면 `remove` 명령이고, 번호는 `line + 7`에서 시작하는 문자열입니다. 이 문자열을 `strtol`로 변환하고, 숫자가 없거나 숫자 뒤에 다른 문자가 있으면 없는 번호로 처리합니다. `month` 명령도 같은 방법으로 달의 문자열을 구합니다. 그 길이가 7이고 `strncmp(record->date, month, 7) == 0`이면 그달의 지출입니다. 길이를 확인하지 않고 입력한 길이만큼만 비교하면, `2026-1`이 10월부터 12월까지의 날짜와 같다고 판정됩니다.",
    },
    {
      id: "t-broken",
      taskId: "commands",
      title: "main: 잘못된 파일을 덮어쓰지 않고 종료 코드 1로 끝낸다",
      code: c`
const char *broken = "2026-12-24 식비 8500\nhello\n";
WRITE_FILE("ledger.txt", broken);
CHECK_OUTPUT(RUN_MAIN("list\nquit\n"), "", "2번째 줄이 잘못된 파일로 시작했을 때의 표준 출력");
CHECK_EQ(EXIT_CODE(), 1, "잘못된 줄이 있는 파일로 시작했을 때의 종료 코드");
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
      hint: "`ledger_load`의 반환값을 변수에 저장합니다. 그 값이 `STORE_OK`도 `STORE_NO_FILE`도 아니면 `fprintf(stderr, …)`로 이유를 출력하고 `return 1;`로 끝냅니다. `ledger_save`를 호출하기 전에 끝나므로 파일은 바뀌지 않습니다. 저장할 때는 `ledger_save`의 반환값을 변수에 저장하고, `ledger_free`를 호출한 다음에 그 변수를 확인합니다. 메모리를 해제하기 전에 `return`하면 메모리 누수가 생깁니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "c",
      title: "큰따옴표가 들어 있는 CSV 한 줄 나누기",
      prompt: md`
표 계산 프로그램은 표를 CSV 파일로 저장할 수 있습니다. **CSV(comma-separated values)**는 표의 한 행을 한 줄로 쓰고, 값 사이를 쉼표로 구분하는 텍스트 형식입니다. 쉼표로 구분한 값 하나를 **필드(field)**라 합니다. 값 안에 쉼표가 들어 있으면 구분하는 쉼표와 구별할 수 없으므로, 그 값은 큰따옴표로 감쌉니다.

CSV 한 줄을 필드로 나누는 함수 \`split_csv(line, fields, max)\`를 만듭니다.

- **전달받는 값**: \`line\`은 나눌 한 줄이 저장된 배열이며, 함수가 그 내용을 고쳐 씁니다. \`fields\`는 각 필드가 시작하는 주소를 저장할 포인터 배열입니다. \`max\`는 \`fields\`에 저장할 수 있는 필드의 수입니다.
- **반환하는 값**: 필드의 수입니다. 잘못된 줄이면 -1입니다.

규칙은 다음과 같습니다.

1. 쉼표가 나올 때마다 필드를 나눕니다. 쉼표 사이에 문자가 없으면 그 필드는 빈 문자열입니다. 빈 줄은 빈 문자열인 필드 하나입니다.
2. 줄 끝의 줄바꿈은 필드에 포함하지 않습니다.
3. 큰따옴표로 시작하는 필드는 닫는 큰따옴표까지입니다. 그 안의 쉼표는 필드를 나누지 않으며 값에 포함됩니다. 값을 감싼 큰따옴표는 값에 포함하지 않습니다.
4. 감싼 큰따옴표 안에서 큰따옴표 두 개 \`""\`는 큰따옴표 문자 하나를 나타냅니다.
5. 메모리를 새로 할당받지 않습니다. 필드의 값은 \`line\` 배열 안에 널 문자로 끝나는 문자열로 저장합니다.

다음 세 경우는 잘못된 줄입니다.

- 닫는 큰따옴표가 없을 때
- 닫는 큰따옴표 바로 뒤에 쉼표나 줄 끝이 아닌 문자가 있을 때
- 필드가 \`max\`개보다 많을 때

다음은 \`max\`가 4일 때의 예입니다.

| \`line\` | 반환하는 값 | 필드의 값 또는 이유 |
| --- | --- | --- |
| \`a,,c\` | 3 | \`a\`, 빈 문자열, \`c\` |
| \`"lunch, ""jun""",8500\` | 2 | \`lunch, "jun"\`, \`8500\` |
| \`"abc\` | -1 | 닫는 큰따옴표가 없음 |
| \`"a"b,c\` | -1 | 닫는 큰따옴표 뒤에 \`b\`가 있음 |
| \`1,2,3,4,5\` | -1 | 필드가 다섯 개임 |
`,
      starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

int split_csv(char *line, char *fields[], int max) {
    // TODO: 아래 코드는 빈 필드와 큰따옴표를 처리하지 못합니다.
    // 읽을 위치와 쓸 위치를 서로 다른 포인터에 저장하고, 문자를 하나씩 옮기도록 고칩니다.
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
    CHECK_EQ(split_csv(line, fields, 4), count, "[%.*s]의 필드의 수", shown, text);
    for (int i = 0; i < count; i++) {
        CHECK_STR(fields[i], expected[i], "[%.*s]의 fields[%d]", shown, text, i);
    }
}
#define SPLIT(text, count, ...) check_split(text, (const char *const[]){__VA_ARGS__}, count)

TEST("쉼표로 나누고 줄바꿈은 포함하지 않는다") {
    SPLIT("a,bc,d\n", 3, "a", "bc", "d");
    SPLIT("one", 1, "one");
}

TEST("빈 문자열인 필드도 센다") {
    SPLIT("a,,c,\n", 4, "a", "", "c", "");
    SPLIT("\n", 1, "");
    SPLIT(",", 2, "", "");
}

TEST("큰따옴표 안의 쉼표는 값에 포함한다") {
    SPLIT("\"lunch, jun\",8500\n", 2, "lunch, jun", "8500");
    SPLIT("a,\"\",\",\"\n", 3, "a", "", ",");
}

TEST("큰따옴표 안의 큰따옴표 두 개는 문자 하나이다") {
    SPLIT("\"say \"\"hi\"\"\",1\n", 2, "say \"hi\"", "1");
    SPLIT("\"\"\"\"", 1, "\"");
}

TEST("잘못된 줄이면 -1을 반환한다") {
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
        "시작 코드의 `strtok`은 지정한 문자가 있는 위치에서 문자열을 나누고, 호출할 때마다 나눈 부분 하나의 주소를 반환하는 함수입니다. 이어진 쉼표를 하나로 취급하므로 빈 필드를 찾지 못하고, 큰따옴표도 구별하지 않습니다. 그래서 `strtok`을 사용하지 않고 문자를 하나씩 확인합니다. 읽을 위치를 가리키는 `read`와 쓸 위치를 가리키는 `write`를 모두 `line`에서 시작합니다. `read`가 가리키는 문자를 `write`의 위치에 저장하고, 두 포인터를 다음 위치로 옮깁니다. 큰따옴표를 빼면 저장하는 문자가 읽은 문자보다 적어지므로 `write`는 `read`보다 앞서지 않습니다. 따라서 같은 배열에 써도 아직 읽지 않은 문자를 덮어쓰지 않습니다.",
        "필드마다 세 가지 일을 차례로 합니다. 첫째, 필드의 수가 이미 `max`이면 -1을 반환하고, 아니면 `fields`에 `write`를 저장합니다. 둘째, 필드가 끝날 때까지 문자를 옮깁니다. 셋째, 필드가 끝난 위치의 문자가 쉼표, 줄바꿈, 널 문자 가운데 무엇인지 확인합니다. 틀리기 쉬운 곳은 셋째입니다. `read`와 `write`가 같은 위치일 때 널 문자를 먼저 쓰면 확인할 문자가 없어집니다. 확인할 문자를 변수에 저장한 뒤에 널 문자를 씁니다.",
        "큰따옴표로 시작한 필드는 `read++;`로 여는 큰따옴표를 지난 뒤 `while (*read != '\"' || read[1] == '\"')`로 반복합니다. 이 조건은 닫는 큰따옴표에서만 거짓이 됩니다. 반복문 안에서는 `if (*read == '\\0') return -1;`로 줄 끝인지 확인하고, `if (*read == '\"') read++;`로 `\"\"`의 첫 번째를 지납니다. 그다음 `*write++ = *read++;`로 문자 하나를 복사하고, 두 포인터를 다음 위치로 옮깁니다. 반복이 끝나면 `read++;`로 닫는 큰따옴표를 지납니다. 필드가 끝난 위치의 문자는 `char end = *read;`로 저장합니다. `end`가 쉼표, 줄바꿈, 널 문자가 아니면 -1을 반환하고, 맞으면 `*write++ = '\\0';`을 실행합니다. `end`가 쉼표이면 `read++;` 다음에 새 필드를 시작하고, 아니면 필드의 수를 반환합니다.",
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
                    read++;                 // "" 가운데 첫 번째는 옮기지 않는다
                }
                *write++ = *read++;
            }
            read++;
        } else {
            while (*read != ',' && *read != '\n' && *read != '\0') {
                *write++ = *read++;
            }
        }
        char end = *read;                   // 널 문자로 덮어쓰기 전에 저장해 둔다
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
\`malloc\`과 \`free\`처럼 메모리를 할당하고 해제하는 함수를 직접 만듭니다. 이런 함수들을 **메모리 할당기(memory allocator)**라 합니다. 먼저 큰 메모리 하나를 \`malloc\`으로 할당받습니다. 그다음에는 \`malloc\`을 호출하지 않고, 이 메모리를 나누어 요청받은 크기만큼 할당합니다.

### 메모리의 구성

큰 메모리를 여러 구간으로 나누어 관리하며, 이 구간 하나를 **블록(block)**이라 합니다. 블록은 사용 중이거나 비어 있습니다. 블록마다 앞의 8바이트에 블록의 크기와 사용 여부를 저장합니다. 이 8바이트를 **머리말(header)**이라 하며, 시작 코드의 구조체 \`Header\`로 나타냅니다. 머리말에 저장하는 크기는 머리말 8바이트를 뺀 크기입니다.

다음은 1024바이트에서 100바이트를 한 번 할당한 상태입니다. 크기를 8의 배수로 맞추므로 100바이트를 요청받으면 104바이트를 할당합니다.

\`\`\`text
[머리말 8바이트 | 사용 중인 104바이트][머리말 8바이트 | 비어 있는 904바이트]
\`\`\`

블록은 빈틈없이 이어져 있습니다. 머리말의 위치에 머리말의 크기 8과 머리말에 저장된 크기를 더하면 다음 머리말의 위치입니다. 위의 예에서 첫 머리말의 위치는 0이고, 다음 머리말의 위치는 0 + 8 + 104 = 112입니다.

### 만들 함수

\`Pool\`은 \`malloc\`으로 할당받은 메모리의 시작 주소와 크기를 저장하는 구조체입니다. 모든 함수의 \`pool\`은 \`Pool\`의 주소입니다.

| 함수 | 하는 일 | 반환하는 값 |
| --- | --- | --- |
| \`pool_init(pool, size)\` | \`size\`바이트를 \`malloc\`으로 할당받고, 전체를 빈 블록 하나로 만듭니다. \`size\`는 16 이상인 8의 배수입니다. | 성공하면 \`true\`, 할당받지 못하면 \`false\` |
| \`pool_alloc(pool, size)\` | 빈 블록에서 \`size\`바이트를 할당합니다. | 머리말 바로 뒤의 주소. 크기가 충분한 빈 블록이 없거나 \`size\`가 1보다 작으면 \`NULL\` |
| \`pool_free(pool, p)\` | 주소가 \`p\`인 블록을 빈 블록으로 바꿉니다. \`p\`는 \`pool_alloc\`이 반환한 주소이거나 \`NULL\`입니다. \`NULL\`이면 아무 일도 하지 않습니다. | 없음 |
| \`pool_destroy(pool)\` | \`pool_init\`에서 할당받은 메모리를 해제합니다. 시작 코드에 완성되어 있습니다. | 없음 |

\`pool_alloc\`의 규칙은 다음과 같습니다.

1. 반환하는 주소는 8의 배수여야 합니다. \`double\`처럼 주소가 8의 배수인 위치에 저장해야 하는 자료형이 있기 때문입니다([[lesson:c-structs]]). 요청받은 크기를 8의 배수로 올리면 모든 블록이 8의 배수인 위치에서 시작합니다.
2. 앞의 블록부터 차례로 확인해, 크기가 충분한 첫 번째 빈 블록을 사용합니다.
3. 빈 블록이 요청받은 크기보다 크면 둘로 나누고, 남은 부분을 새 빈 블록으로 만듭니다. 남은 부분이 머리말과 8바이트를 저장하기에 부족하면 나누지 않고 블록 전체를 할당합니다.
4. 이웃한 빈 블록은 합쳐서 사용합니다. 예를 들어 100바이트 블록 여러 개를 모두 해제한 뒤에는, 그 공간을 합한 큰 블록 하나를 할당할 수 있어야 합니다.

### 완성한 뒤의 출력

시작 코드의 \`main\`은 256바이트에서 100바이트와 20바이트를 할당합니다. 그다음 둘을 해제하고 200바이트를 할당합니다. \`pool_print\`는 블록마다 머리말을 뺀 크기와 사용 여부를 출력하며, 빈 블록을 \`빈 자리\`로 표시합니다.

\`\`\`text
256바이트: [104 사용][24 사용][104 빈 자리]
256바이트: [200 사용][40 빈 자리]
\`\`\`

첫 줄은 머리말까지 더하면 (8 + 104) + (8 + 24) + (8 + 104) = 256바이트입니다. 둘째 줄은 이웃한 빈 블록 세 개를 하나로 합친 뒤 200바이트와 나머지로 나눈 결과입니다.
`,
      starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    unsigned char *memory;  // malloc으로 할당받은 메모리의 시작 주소
    int size;
} Pool;

typedef struct {
    int size;           // 머리말을 뺀 블록의 크기. 8의 배수
    bool used;          // 사용 중이면 true, 비어 있으면 false
} Header;

#define HEADER ((int)sizeof(Header))    // 머리말의 크기 8바이트

/* 메모리의 시작에서 at바이트 떨어진 위치에 있는 머리말의 주소를 반환하는 함수 */
static Header *header_at(const Pool *pool, int at) {
    return (Header *)(pool->memory + at);
}

bool pool_init(Pool *pool, int size) {
    // TODO: size바이트를 할당받고, 맨 앞에 머리말을 저장해 전체를 빈 블록 하나로 만듭니다.
    *pool = (Pool){NULL, 0};
    return false;
}

void *pool_alloc(Pool *pool, int size) {
    // TODO: 앞의 블록부터 확인해 크기가 충분한 빈 블록을 찾고, 크기가 남으면 둘로 나눕니다.
    return NULL;
}

void pool_free(Pool *pool, void *p) {
    // TODO: p 바로 앞에 있는 머리말을 찾아 빈 블록으로 표시합니다.
}

void pool_destroy(Pool *pool) {
    free(pool->memory);
    *pool = (Pool){NULL, 0};
}

/* 모든 블록의 크기와 사용 여부를 앞에서부터 출력하는 함수 */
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

TEST("8의 배수인 주소를 반환하고 블록이 서로 겹치지 않는다") {
    Pool pool;
    unsigned char *p[8];
    CHECK(pool_init(&pool, 1024), "1024바이트로 시작한 결과가 false입니다");
    for (int i = 0; i < 8; i++) {
        p[i] = pool_alloc(&pool, 100);
        CHECK(p[i] != NULL, "1024바이트에서 100바이트를 %d번째로 할당받지 못했습니다. 블록 하나가 머리말 8바이트와 104바이트이므로 여덟 개를 할당할 수 있습니다", i + 1);
        CHECK_EQ((uintptr_t)p[i] % 8, 0, "%d번째 주소를 8로 나눈 나머지", i + 1);
        memset(p[i], i + 1, 100);
    }
    for (int i = 0; i < 8; i++) {
        for (int k = 0; k < 100; k++) {
            CHECK_EQ(p[i][k], i + 1, "%d번째 블록의 %d번 바이트. 다르면 다른 블록이나 머리말과 겹친 것입니다", i + 1, k);
        }
    }
    CHECK_EQ(MALLOC_CALLS(), 1, "malloc을 호출한 횟수. pool_init에서 한 번만 호출합니다");
    pool_destroy(&pool);
    CHECK_NO_LEAK("pool_destroy를 호출한 뒤");
}

TEST("할당할 공간이 없으면 NULL을 반환한다") {
    Pool pool;
    CHECK(pool_init(&pool, 128), "128바이트로 시작한 결과가 false입니다");
    CHECK(pool_alloc(&pool, 0) == NULL && pool_alloc(&pool, -8) == NULL, "요청한 크기가 0이나 -8이면 NULL을 반환해야 합니다");
    CHECK(pool_alloc(&pool, 121) == NULL, "121바이트에 머리말 8바이트를 더하면 128바이트를 넘으므로 NULL을 반환해야 합니다");
    void *whole = pool_alloc(&pool, 120);
    CHECK(whole != NULL, "120바이트를 할당받지 못했습니다. 머리말 8바이트를 더하면 128바이트 전체를 사용합니다");
    CHECK(pool_alloc(&pool, 1) == NULL, "빈 블록이 없으면 NULL을 반환해야 합니다");
    pool_free(&pool, NULL);
    pool_free(&pool, whole);
    CHECK(pool_alloc(&pool, 1) != NULL, "해제한 블록은 다시 할당할 수 있어야 합니다");
    pool_destroy(&pool);
}

TEST("해제한 블록을 다시 할당한다") {
    Pool pool;
    CHECK(pool_init(&pool, 256), "256바이트로 시작한 결과가 false입니다");
    unsigned char *a = pool_alloc(&pool, 64), *b = pool_alloc(&pool, 64), *c = pool_alloc(&pool, 64);
    CHECK(a != NULL && b != NULL && c != NULL, "256바이트에서 64바이트 세 개를 할당받지 못했습니다");
    memset(a, 1, 64);
    memset(c, 3, 64);
    pool_free(&pool, b);
    unsigned char *d = pool_alloc(&pool, 24), *e = pool_alloc(&pool, 24);
    CHECK(d == b, "앞의 블록부터 확인하면 해제한 블록과 같은 주소를 반환해야 합니다");
    CHECK(e != NULL && e > d && e < c, "해제한 64바이트에는 24바이트 두 개와 머리말 하나를 저장할 수 있습니다");
    memset(d, 4, 24);
    memset(e, 5, 24);
    CHECK_EQ(a[63], 1, "앞 블록의 마지막 바이트");
    CHECK_EQ(c[0], 3, "뒤 블록의 첫 바이트");
    pool_destroy(&pool);
}

TEST("이웃한 빈 블록을 합친다") {
    int orders[3][4] = {{0, 1, 2, 3}, {3, 2, 1, 0}, {1, 3, 0, 2}};
    for (int t = 0; t < 3; t++) {
        Pool pool;
        void *p[4];
        CHECK(pool_init(&pool, 480), "480바이트로 시작한 결과가 false입니다");
        for (int i = 0; i < 4; i++) {
            p[i] = pool_alloc(&pool, 112);
            CHECK(p[i] != NULL, "480바이트에서 112바이트를 %d번째로 할당받지 못했습니다", i + 1);
        }
        for (int i = 0; i < 4; i++) {
            pool_free(&pool, p[orders[t][i]]);
        }
        CHECK(pool_alloc(&pool, 472) != NULL, "네 블록을 %d, %d, %d, %d번 순서로 모두 해제한 뒤 472바이트를 할당받지 못했습니다", orders[t][0], orders[t][1], orders[t][2], orders[t][3]);
        pool_destroy(&pool);
    }
}

TEST("malloc이 실패하면 pool_init이 false를 반환한다") {
    Pool pool;
    FAIL_MALLOC(1);
    CHECK(!pool_init(&pool, 128), "malloc이 실패하면 false를 반환해야 합니다");
}
`,
      hints: [
        "`pool_init`부터 완성합니다. 메모리를 할당받고 0번 위치에 머리말을 저장합니다. 이 빈 블록의 크기는 전체에서 머리말의 크기를 뺀 `size - HEADER`입니다. `pool_alloc`에서는 먼저 요청받은 크기를 `(size + 7) / 8 * 8`로 올립니다. 정수 나눗셈은 나머지를 버리므로 100은 107 / 8 * 8, 곧 104가 됩니다. 그다음 블록을 앞에서부터 차례로 확인합니다. 위치 `at`을 0에서 시작해 `at += HEADER + header_at(pool, at)->size`로 옮기면서, `at < pool->size`인 동안 반복합니다. `pool_print`의 반복문도 이 방법을 사용합니다.",
        "빈 블록은 `pool_alloc`이 블록을 차례로 확인할 때 합치면 간단합니다. 지금 확인하는 블록과 다음 블록이 모두 비어 있으면, 다음 블록의 머리말과 크기를 지금 블록의 크기에 더합니다. 다음 블록이 비어 있는 동안 이 일을 반복합니다. 합친 뒤에 크기가 충분한지 확인합니다. 블록을 나눌 때는 남은 크기가 `HEADER + 8` 이상인지 먼저 확인합니다. 그보다 작으면 머리말을 저장한 뒤에 할당할 공간이 남지 않으므로, 나누지 않고 블록 전체를 할당합니다.",
        "빈 블록 `h`의 다음 머리말은 `int next = at + HEADER + h->size;`에 있습니다. `next < pool->size && !header_at(pool, next)->used`인 동안 합칩니다. 반복문 안에서 `h->size += HEADER + header_at(pool, next)->size;`를 실행하고 `next`를 다시 계산합니다. `h->size - size >= HEADER + 8`이면 블록을 나눕니다. 새 머리말은 `*header_at(pool, at + HEADER + size) = (Header){h->size - size - HEADER, false};`로 저장합니다. 그다음 `h->size = size;`로 지금 블록의 크기를 줄입니다. 마지막으로 `h->used = true;`를 실행하고 `pool->memory + at + HEADER`를 반환합니다. `pool_free`에서 머리말의 주소는 `(Header *)((unsigned char *)p - HEADER)`입니다.",
      ],
      solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    unsigned char *memory;  // malloc으로 할당받은 메모리의 시작 주소
    int size;
} Pool;

typedef struct {
    int size;           // 머리말을 뺀 블록의 크기. 8의 배수
    bool used;          // 사용 중이면 true, 비어 있으면 false
} Header;

#define HEADER ((int)sizeof(Header))    // 머리말의 크기 8바이트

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
        while (next < pool->size && !header_at(pool, next)->used) {     // 뒤의 빈 블록을 합친다
            h->size += HEADER + header_at(pool, next)->size;
            next = at + HEADER + h->size;
        }
        if (h->size < size) {
            continue;
        }
        if (h->size - size >= HEADER + 8) {                             // 남은 부분을 새 빈 블록으로 만든다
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

/* 모든 블록의 크기와 사용 여부를 앞에서부터 출력하는 함수 */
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
