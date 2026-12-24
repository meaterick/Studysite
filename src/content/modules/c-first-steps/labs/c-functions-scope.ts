import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "윤년과 달의 날수",
    faulty: true,
    prompt: md`
함수 두 개의 정의를 첫 줄부터 직접 적습니다. 원형만 있는 지금 상태로 **실행**하면 본문이 없다는 오류가 나옵니다.

| 함수 | 결과 |
| --- | --- |
| \`bool is_leap(int year)\` | 윤년이면 \`true\` |
| \`int days_in_month(int year, int month)\` | 그 달의 날수. \`month\`가 1~12가 아니면 0 |

- 4로 나누어떨어지는 해는 윤년입니다. 다만 100으로 나누어떨어지면 윤년이 아니고, 그 가운데 400으로 나누어떨어지면 다시 윤년입니다. 2024년과 2000년은 윤년, 2023년과 1900년은 아닙니다.
- 2월은 윤년이면 29일, 아니면 28일입니다. 4·6·9·11월은 30일, 나머지는 31일입니다.
- \`days_in_month\`는 \`is_leap\`을 불러 씁니다.
- 하나씩 시험하려면 아직 만들지 않은 함수를 부르는 줄의 앞에 \`//\`를 붙여 둡니다.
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

// TODO: is_leap의 정의를 적습니다.

// TODO: days_in_month의 정의를 적습니다.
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

TEST("days_in_month: 2월은 윤년에 따라 다르다") {
    CHECK_EQ(days_in_month(2024, 2), 29, "days_in_month(2024, 2)");
    CHECK_EQ(days_in_month(2023, 2), 28, "days_in_month(2023, 2)");
    CHECK_EQ(days_in_month(1900, 2), 28, "days_in_month(1900, 2)");
}

TEST("days_in_month: 나머지 달") {
    int expected[] = {31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    for (int month = 1; month <= 12; month++) {
        if (month != 2) {
            CHECK_EQ(days_in_month(2025, month), expected[month - 1], "days_in_month(2025, %d)", month);
        }
    }
}

TEST("days_in_month: 없는 달은 0") {
    CHECK_EQ(days_in_month(2024, 0), 0, "days_in_month(2024, 0)");
    CHECK_EQ(days_in_month(2024, 13), 0, "days_in_month(2024, 13)");
}
`,
    hints: [
      "정의의 첫 줄은 원형과 같습니다. 세미콜론 대신 `{ }`로 본문을 감쌉니다. `is_leap`을 먼저 완성해 시험한 뒤 `days_in_month`로 넘어갑니다.",
      "윤년은 좁은 조건부터 확인하면 쉽습니다. 400으로 나누어떨어지는지, 100으로 나누어떨어지는지, 4로 나누어떨어지는지 순서로 봅니다.",
      "`is_leap`의 본문은 `return year % 400 == 0 || (year % 4 == 0 && year % 100 != 0);` 한 줄로 쓸 수 있습니다. `days_in_month`는 `switch (month)`에서 2월이면 `return is_leap(year) ? 29 : 28;`입니다. `조건 ? a : b`는 조건이 참이면 `a`, 거짓이면 `b`가 되는 식입니다.",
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
    title: "사라지는 값 고치기",
    faulty: true,
    prompt: md`
번호표를 뽑는 함수와 합을 구하는 함수가 언제나 같은 값을 돌려줍니다. 변수가 언제 만들어지고 사라지는지 생각하며 고칩니다.

- \`next_ticket()\`은 부를 때마다 1, 2, 3, …을 차례로 돌려줍니다. 99 다음은 다시 1입니다.
- \`sum_range(from, to)\`는 \`from\`부터 \`to\`까지의 합을 돌려줍니다. \`from\`이 더 크면 0입니다.
- 전역 변수는 만들지 않습니다. **실행**해 나오는 경고도 함께 읽습니다.
`,
    starter: c`
#include <stdio.h>

int next_ticket(void) {
    int last = 0;
    last = last + 1;
    // TODO: 번호가 이어지게 고치고, 99 다음은 1로 돌아가게 합니다.
    return last;
}

int sum_range(int from, int to) {
    int sum = 0;
    for (int i = from; i <= to; i++) {
        // TODO: 바깥의 sum에 더하게 고칩니다.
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
TEST("next_ticket: 부를 때마다 다음 번호를 돌려준다") {
    for (int i = 1; i <= 5; i++) {
        CHECK_EQ(next_ticket(), i, "%d번째로 부른 next_ticket()", i);
    }
}

TEST("next_ticket: 99 다음은 1이다") {
    int last = 0;
    for (int i = 1; i <= 99; i++) {
        last = next_ticket();
    }
    CHECK_EQ(last, 99, "99번째로 부른 next_ticket()");
    CHECK_EQ(next_ticket(), 1, "100번째로 부른 next_ticket()");
    CHECK_EQ(next_ticket(), 2, "101번째로 부른 next_ticket()");
}

TEST("sum_range: from부터 to까지 더한다") {
    CHECK_EQ(sum_range(1, 10), 55, "sum_range(1, 10)");
    CHECK_EQ(sum_range(3, 3), 3, "sum_range(3, 3)");
    CHECK_EQ(sum_range(-2, 2), 0, "sum_range(-2, 2)");
}

TEST("sum_range: from이 더 크면 0이다") {
    CHECK_EQ(sum_range(5, 1), 0, "sum_range(5, 1)");
}
`,
    hints: [
      "`next_ticket`의 `last`는 부를 때마다 0으로 새로 만들어집니다. 함수가 끝나도 값이 남는 변수가 필요합니다.",
      "`sum_range`의 반복문 안에 있는 `int sum`은 바깥의 `sum`을 가리는 새 변수입니다. 이미 있는 변수에 넣을 때는 자료형을 적지 않습니다.",
      "`static int last = 0;`으로 바꾸고 `last = last % 99 + 1;`로 다음 번호를 구합니다. `sum_range`에서는 `sum = sum + i;`로 고칩니다.",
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
