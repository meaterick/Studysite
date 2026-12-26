import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "재고표 한 줄을 형식에 맞춰 출력하기",
    prompt: md`
상품의 번호, 가격, 개수를 정해진 형식의 한 줄로 출력하는 함수 \`print_item\`을 완성합니다. 함수를 만드는 방법은 [[lesson:c-functions-scope]]에서 배우므로, 지금은 \`print_item\`의 중괄호 안에 있는 \`printf\` 문장만 고칩니다.

**전달받는 값**: 소괄호 안의 세 변수에는 값이 이미 저장되어 있습니다. 새로 선언하지 않고 이름을 그대로 사용합니다.

| 변수 | 자료형 | 뜻 |
| --- | --- | --- |
| \`number\` | \`int\` | 상품 번호 |
| \`price\` | \`double\` | 가격 |
| \`count\` | \`int\` | 개수 |

**출력하는 형식**
1. 번호는 너비 3으로 출력합니다. 앞의 남은 자리는 0으로 채우고, 번호의 앞뒤에 \`[\`와 \`]\`를 붙입니다.
2. 공백 하나를 출력한 뒤, 가격을 너비 8, 소수점 아래 두 자리로 출력합니다.
3. 공백, 영문자 \`x\`, 공백을 차례로 출력한 뒤, 개수를 너비 3으로 출력합니다. 앞의 남은 자리는 공백으로 채웁니다.
4. 마지막에 줄을 바꿉니다.

**예**: 시작 코드의 \`main\`은 \`print_item(7, 12.5, 3)\`과 \`print_item(120, 1999.0, 15)\`를 차례로 호출합니다. 완성하면 다음과 같이 출력됩니다.

\`\`\`text
[007]    12.50 x   3
[120]  1999.00 x  15
\`\`\`
`,
    starter: c`
#include <stdio.h>

void print_item(int number, double price, int count) {
    // TODO: 서식 지정자를 고치고 필요한 문자를 추가해
    // 정해진 형식으로 출력합니다.
    printf("%d %f %d\n", number, price, count);
}

int main(void) {
    print_item(7, 12.5, 3);
    print_item(120, 1999.0, 15);
    return 0;
}
`,
    tests: c`
TEST("번호를 너비 3으로 출력하고 앞을 0으로 채운다") {
    const char *line = OUTPUT_OF(print_item(7, 12.5, 3));
    CHECK(line[0] == '[' && line[4] == ']', "번호가 [007] 형식이 아닙니다. 출력: %s", LINE_OF(line, 1));
    CHECK_BYTES(line, "[007]", 5, "print_item(7, 12.5, 3)의 앞 다섯 문자");
}

TEST("print_item(7, 12.5, 3)의 한 줄 전체가 예와 같다") {
    CHECK_OUTPUT(OUTPUT_OF(print_item(7, 12.5, 3)), "[007]    12.50 x   3\n", "출력");
}

TEST("다른 값도 같은 형식으로 출력한다") {
    CHECK_OUTPUT(OUTPUT_OF(print_item(120, 1999.0, 15)), "[120]  1999.00 x  15\n", "print_item(120, 1999.0, 15)");
    CHECK_OUTPUT(OUTPUT_OF(print_item(45, 0.999, 100)), "[045]     1.00 x 100\n", "print_item(45, 0.999, 100)");
}
`,
    hints: [
      "출력할 한 줄을 번호, 가격, 개수의 세 부분으로 나누어 생각합니다. 먼저 번호의 `%d`만 고쳐 실행하고, 예의 `[007]`과 같은지 비교합니다. 그다음 가격과 개수를 같은 방법으로 고칩니다. 대괄호, `x`, 공백은 따옴표 안에 입력하면 그대로 출력됩니다.",
      "번호와 개수는 너비가 3으로 같지만 앞을 채우는 문자가 다릅니다. `%03d`는 0으로, `%3d`는 공백으로 채웁니다. 가격은 너비 8에 소수점 아래 두 자리이므로 `%8.2f`입니다. 너비 8에는 소수점과 소수점 아래의 두 자리도 포함됩니다.",
      "세 부분을 이으면 `printf(\"[%03d] %8.2f x %3d\\n\", number, price, count);`가 됩니다. 쉼표 뒤의 변수는 서식 지정자와 같은 순서로 씁니다.",
    ],
    solution: c`
#include <stdio.h>

void print_item(int number, double price, int count) {
    printf("[%03d] %8.2f x %3d\n", number, price, count);
}

int main(void) {
    print_item(7, 12.5, 3);
    print_item(120, 1999.0, 15);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "값에 맞는 자료형으로 고치기",
    faulty: true,
    prompt: md`
조회수, 평점, 등급을 출력하는 프로그램에서 잘못된 자료형과 서식 지정자를 고칩니다. 지금은 세 변수를 모두 \`int\`로 선언하고 \`%d\`로 출력해 결과가 틀립니다. 먼저 **실행**해 경고와 출력을 읽고, 어느 변수의 값이 달라졌는지 확인합니다.

**출력해야 하는 결과**

\`\`\`text
조회수 5230000000회
평점 4.7
등급 A
다음 등급 B
\`\`\`

**규칙**
1. \`=\` 오른쪽의 값은 그대로 두고, 각 변수의 자료형을 값에 맞게 바꿉니다.
2. \`printf\`의 서식 지정자를 출력할 값에 맞게 바꿉니다.
3. 평점은 소수점 아래 한 자리까지 출력합니다.
4. 다음 등급은 \`grade\`에 1을 더한 값을 문자로 출력합니다.
`,
    starter: c`
#include <stdio.h>

int main(void) {
    // TODO: 세 변수의 자료형을 저장할 값에 맞게 바꿉니다.
    int views = 5230000000;
    int rating = 4.7;
    int grade = 'A';

    // TODO: 서식 지정자를 출력할 값의 자료형에 맞게 바꿉니다.
    printf("조회수 %d회\n", views);
    printf("평점 %d\n", rating);
    printf("등급 %d\n", grade);
    printf("다음 등급 %d\n", grade + 1);
    return 0;
}
`,
    tests: c`
TEST("조회수 52억 3천만을 그대로 출력한다") {
    CHECK_STR(LINE_OF(RUN_MAIN(""), 1), "조회수 5230000000회", "첫째 줄");
}

TEST("평점을 소수점 아래 한 자리로 출력한다") {
    CHECK_STR(LINE_OF(RUN_MAIN(""), 2), "평점 4.7", "둘째 줄");
}

TEST("등급과 다음 등급을 문자로 출력한다") {
    const char *out = RUN_MAIN("");
    CHECK_STR(LINE_OF(out, 3), "등급 A", "셋째 줄");
    CHECK_STR(LINE_OF(out, 4), "다음 등급 B", "넷째 줄");
}
`,
    hints: [
      "변수마다 저장할 값의 종류와 크기를 먼저 확인합니다. 5230000000은 `int`의 최댓값인 약 21억보다 큰 정수이고, 4.7은 소수점이 있는 수이며, `'A'`는 문자 하나입니다. 본문의 자료형 표에서 각각에 맞는 자료형을 찾습니다.",
      "자료형만 바꾸고 `%d`를 그대로 두면 값이 여전히 틀리게 출력됩니다. `long long`은 `%lld`, `double`은 `%f`, 문자는 `%c`로 출력합니다. 평점을 `%f`로 출력하면 4.700000이 되므로 소수점 아래 자릿수도 지정해야 합니다.",
      "`long long views`, `double rating`, `char grade`로 선언하고 `%lld`, `%.1f`, `%c`로 출력합니다. `grade + 1`은 66이므로 `%c`로 출력하면 B가 됩니다.",
    ],
    solution: c`
#include <stdio.h>

int main(void) {
    long long views = 5230000000;
    double rating = 4.7;
    char grade = 'A';

    printf("조회수 %lld회\n", views);
    printf("평점 %.1f\n", rating);
    printf("등급 %c\n", grade);
    printf("다음 등급 %c\n", grade + 1);
    return 0;
}
`,
  },
]);
