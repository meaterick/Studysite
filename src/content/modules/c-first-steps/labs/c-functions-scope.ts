import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "윤년 판정과 달의 날수 구하기",
    faulty: true,
    prompt: md`
연도가 윤년인지 판정하는 \`is_leap\`과 그 달의 날수를 구하는 \`days_in_month\`를 완성합니다. 윤년은 2월이 29일까지 있는 해입니다. 시작 코드에는 두 함수의 원형만 있으므로, \`main\` 아래에 정의를 첫 줄부터 직접 작성합니다. 지금 상태로 **실행**하면 본문이 없다는 오류가 나옵니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`bool is_leap(int year)\` | 연도 | 윤년이면 \`true\`, 아니면 \`false\` |
| \`int days_in_month(int year, int month)\` | 연도와 월 | 그 달의 날수. \`month\`가 1~12가 아니면 0 |

\`bool\`은 참(\`true\`)과 거짓(\`false\`)만 저장하는 자료형이며, \`stdbool.h\`를 포함하면 사용할 수 있습니다. \`%d\`로 출력하면 참은 1, 거짓은 0으로 나옵니다.

**규칙**

1. 4로 나누어떨어지는 해는 윤년입니다. 2024년은 윤년이고 2023년은 아닙니다.
2. 4로 나누어떨어져도 100으로 나누어떨어지면 윤년이 아닙니다. 1900년은 윤년이 아닙니다.
3. 100으로 나누어떨어져도 400으로 나누어떨어지면 윤년입니다. 2000년은 윤년입니다.
4. 2월은 윤년이면 29일, 아니면 28일입니다. 4·6·9·11월은 30일, 나머지 달은 31일입니다.
5. \`days_in_month\`는 윤년인지 확인할 때 \`is_leap\`을 호출합니다.

예를 들어 \`days_in_month(2024, 2)\`는 29, \`days_in_month(2023, 2)\`는 28, \`days_in_month(2024, 13)\`은 0을 반환합니다.

함수를 하나씩 시험하려면, 아직 정의하지 않은 함수를 호출하는 줄 앞에 \`//\`를 붙여 주석으로 바꿉니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool is_leap(int year);
int days_in_month(int year, int month);

int main(void) {
    printf("%d %d\n", is_leap(2024), is_leap(1900));                   // 1 0
    printf("%d %d\n", days_in_month(2024, 2), days_in_month(2023, 2)); // 29 28
    return 0;
}

// TODO: is_leap의 정의를 작성합니다.

// TODO: days_in_month의 정의를 작성합니다.
`,
    tests: c`
TEST("is_leap: 4로 나누어떨어지는 해") {
    CHECK_EQ(is_leap(2024), true, "is_leap(2024)");
    CHECK_EQ(is_leap(2023), false, "is_leap(2023)");
    CHECK_EQ(is_leap(2026), false, "is_leap(2026)");
}

TEST("is_leap: 100과 400으로 나누어떨어지는 해") {
    CHECK_EQ(is_leap(1900), false, "is_leap(1900)");
    CHECK_EQ(is_leap(2100), false, "is_leap(2100)");
    CHECK_EQ(is_leap(2000), true, "is_leap(2000)");
}

TEST("days_in_month: 2월은 윤년이면 29일, 아니면 28일") {
    CHECK_EQ(days_in_month(2024, 2), 29, "days_in_month(2024, 2)");
    CHECK_EQ(days_in_month(2023, 2), 28, "days_in_month(2023, 2)");
    CHECK_EQ(days_in_month(1900, 2), 28, "days_in_month(1900, 2)");
}

TEST("days_in_month: 2월을 뺀 나머지 달") {
    int expected[] = {31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    for (int month = 1; month <= 12; month++) {
        if (month != 2) {
            CHECK_EQ(days_in_month(2025, month), expected[month - 1], "days_in_month(2025, %d)", month);
        }
    }
}

TEST("days_in_month: 1~12가 아닌 달은 0") {
    CHECK_EQ(days_in_month(2024, 0), 0, "days_in_month(2024, 0)");
    CHECK_EQ(days_in_month(2024, 13), 0, "days_in_month(2024, 13)");
}
`,
    hints: [
      "먼저 `main` 아래에 `is_leap`의 정의를 작성합니다. 첫 줄은 원형에서 세미콜론을 뺀 것과 같고, 이어서 `{ }` 안에 본문을 작성합니다. 나누어떨어지는지는 `year % 4 == 0`처럼 나머지가 0인지로 확인합니다. `is_leap`의 결과가 맞으면 `days_in_month`를 작성해 `month`의 값에 따라 날수를 반환합니다.",
      "윤년의 조건은 확인하는 순서가 중요합니다. 4로 나누어떨어지는지부터 확인해 바로 `true`를 반환하면 1900년도 윤년이 됩니다. 400, 100, 4의 순서로 확인하고, 해당하는 조건에서 바로 `return`합니다. `days_in_month`에서는 `month`가 1~12가 아닌 경우를 빠뜨리지 않습니다.",
      "`is_leap`의 본문은 `return year % 400 == 0 || (year % 4 == 0 && year % 100 != 0);` 한 줄로 작성할 수 있습니다. `days_in_month`는 `switch (month)`로 나눕니다. `case 2:`에서는 `return is_leap(year) ? 29 : 28;`을 실행합니다. `조건 ? a : b`는 조건이 참이면 `a`, 거짓이면 `b`가 되는 식입니다. 4·6·9·11월의 `case`에서는 30을 반환합니다. `default:`에서는 `month`가 1 이상 12 이하이면 31, 아니면 0을 반환합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool is_leap(int year);
int days_in_month(int year, int month);

int main(void) {
    printf("%d %d\n", is_leap(2024), is_leap(1900));                   // 1 0
    printf("%d %d\n", days_in_month(2024, 2), days_in_month(2023, 2)); // 29 28
    return 0;
}

bool is_leap(int year) {
    return year % 400 == 0 || (year % 4 == 0 && year % 100 != 0);
}

int days_in_month(int year, int month) {
    switch (month) {
    case 2:
        return is_leap(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
        return 30;
    default:
        return month >= 1 && month <= 12 ? 31 : 0;
    }
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "사라지는 변수 때문에 틀린 결과 고치기",
    faulty: true,
    prompt: md`
두 함수의 잘못을 고칩니다. \`next_ticket\`은 번호표의 다음 번호를 반환해야 하지만 언제나 1을 반환합니다. \`sum_range\`는 연속한 정수의 합을 반환해야 하지만 언제나 0을 반환합니다. 결과를 저장한 변수가 언제 만들어지고 사라지는지 확인하며 고칩니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`next_ticket()\` | 없음 | 이번 호출의 번호 |
| \`sum_range(from, to)\` | 첫 정수 \`from\`과 마지막 정수 \`to\` | \`from\`부터 \`to\`까지 모든 정수의 합 |

**규칙**

1. \`next_ticket\`은 호출할 때마다 1, 2, 3, …을 차례로 반환합니다.
2. 99를 반환한 다음 호출에서는 다시 1을 반환합니다.
3. \`sum_range\`는 \`from\`과 \`to\`도 합에 포함합니다. \`from\`이 \`to\`보다 크면 0을 반환합니다.
4. 전역 변수는 만들지 않습니다.

예를 들어 \`next_ticket()\`을 두 번 호출하면 1과 2를 차례로 반환하고, \`sum_range(1, 10)\`은 55를 반환합니다. **실행**했을 때 나오는 경고도 함께 읽습니다.
`,
    starter: c`
#include <stdio.h>

int next_ticket(void) {
    int last = 0;
    last = last + 1;
    // TODO: 호출할 때마다 다음 번호가 되게 고치고, 99 다음은 1이 되게 합니다.
    return last;
}

int sum_range(int from, int to) {
    int sum = 0;
    for (int i = from; i <= to; i++) {
        // TODO: 반복문 바깥에서 선언한 sum에 더하도록 고칩니다.
        int sum = sum + i;
    }
    return sum;
}

int main(void) {
    int first = next_ticket();
    int second = next_ticket();
    printf("%d %d\n", first, second);      // 1 2
    printf("%d\n", sum_range(1, 10));      // 55
    return 0;
}
`,
    tests: c`
TEST("next_ticket: 호출할 때마다 다음 번호를 반환한다") {
    for (int i = 1; i <= 5; i++) {
        CHECK_EQ(next_ticket(), i, "%d번째로 호출한 next_ticket()", i);
    }
}

TEST("next_ticket: 99 다음은 1이다") {
    int last = 0;
    for (int i = 1; i <= 99; i++) {
        last = next_ticket();
    }
    CHECK_EQ(last, 99, "99번째로 호출한 next_ticket()");
    CHECK_EQ(next_ticket(), 1, "100번째로 호출한 next_ticket()");
    CHECK_EQ(next_ticket(), 2, "101번째로 호출한 next_ticket()");
}

TEST("sum_range: from부터 to까지 더한다") {
    CHECK_EQ(sum_range(1, 10), 55, "sum_range(1, 10)");
    CHECK_EQ(sum_range(3, 3), 3, "sum_range(3, 3)");
    CHECK_EQ(sum_range(-2, 2), 0, "sum_range(-2, 2)");
}

TEST("sum_range: from이 to보다 크면 0이다") {
    CHECK_EQ(sum_range(5, 1), 0, "sum_range(5, 1)");
}
`,
    hints: [
      "먼저 두 함수에서 결과를 저장하는 변수를 찾고, 그 변수가 언제 만들어지는지 확인합니다. `next_ticket`의 `last`는 호출할 때마다 0으로 새로 만들어집니다. 함수 안에서 선언하지만 함수가 끝나도 값이 남는 변수로 바꾸어야 합니다.",
      "`sum_range`의 반복문 안에 있는 `int sum`은 바깥의 `sum`과 이름만 같은 새 변수입니다. 그래서 바깥의 `sum`은 0으로 남습니다. 이미 있는 변수에 값을 대입할 때는 자료형을 적지 않습니다. `next_ticket`에서는 99 다음의 번호가 100이 되지 않는지도 확인합니다.",
      "`next_ticket`에서는 `static int last = 0;`으로 선언하고 `last = last % 99 + 1;`로 다음 번호를 구합니다. `last`가 99이면 `99 % 99`가 0이므로 1이 되고, 98 이하이면 1만큼 큰 수가 됩니다. `sum_range`의 반복문 안은 `sum = sum + i;`로 고칩니다.",
    ],
    solution: c`
#include <stdio.h>

int next_ticket(void) {
    static int last = 0;
    last = last % 99 + 1;
    return last;
}

int sum_range(int from, int to) {
    int sum = 0;
    for (int i = from; i <= to; i++) {
        sum = sum + i;
    }
    return sum;
}

int main(void) {
    int first = next_ticket();
    int second = next_ticket();
    printf("%d %d\n", first, second);      // 1 2
    printf("%d\n", sum_range(1, 10));      // 55
    return 0;
}
`,
  },
]);
