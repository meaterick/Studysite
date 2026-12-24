import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "재고표 한 줄 맞춰 출력하기",
    prompt: md`
상품 번호, 가격, 개수를 받아 재고표의 한 줄을 출력하는 \`print_item\`을 완성합니다. 함수는 [[lesson:c-functions-scope]]에서 배우므로 지금은 \`print_item\`의 중괄호 안만 채웁니다. 괄호 안의 \`number\`, \`price\`, \`count\`는 값이 이미 들어 있는 변수입니다.

\`\`\`text
[007]    12.50 x   3
[120]  1999.00 x  15
\`\`\`

| 부분 | 모양 |
| --- | --- |
| 번호 | 세 칸, 앞을 0으로 채우고 대괄호로 감쌉니다. |
| 가격 | 한 칸 띄운 뒤 여덟 칸, 소수점 아래 두 자리 |
| 개수 | \` x \` 뒤에 세 칸 |
`,
    starter: c`
#include <stdio.h>

void print_item(int number, double price, int count) {
    // TODO: 서식을 고쳐 표의 모양에 맞춥니다.
    printf("%d %f %d\n", number, price, count);
}

int main(void) {
    print_item(7, 12.5, 3);
    print_item(120, 1999.0, 15);
    return 0;
}
`,
    tests: c`
TEST("번호를 세 칸으로 맞추고 앞을 0으로 채운다") {
    const char *line = OUTPUT_OF(print_item(7, 12.5, 3));
    CHECK(line[0] == '[' && line[4] == ']', "번호가 [007] 모양이 아닙니다. 출력: %s", LINE_OF(line, 1));
    CHECK_BYTES(line, "[007]", 5, "print_item(7, 12.5, 3)의 앞 다섯 글자");
}

TEST("print_item(7, 12.5, 3)의 한 줄") {
    CHECK_OUTPUT(OUTPUT_OF(print_item(7, 12.5, 3)), "[007]    12.50 x   3\n", "출력");
}

TEST("다른 값도 같은 자리에 맞춘다") {
    CHECK_OUTPUT(OUTPUT_OF(print_item(120, 1999.0, 15)), "[120]  1999.00 x  15\n", "print_item(120, 1999.0, 15)");
    CHECK_OUTPUT(OUTPUT_OF(print_item(45, 0.999, 100)), "[045]     1.00 x 100\n", "print_item(45, 0.999, 100)");
}
`,
    hints: [
      "서식을 하나씩 바꾸어 실행하며 표의 모양과 비교합니다. 대괄호와 `x`는 따옴표 안에 글자로 적습니다.",
      "앞을 0으로 채우는 서식은 `%03d`, 여덟 칸에 소수점 아래 두 자리로 적는 서식은 `%8.2f`입니다.",
      "`printf(\"[%03d] %8.2f x %3d\\n\", number, price, count);`로 한 번에 적습니다.",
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
변수를 모두 \`int\`로 선언해 값이 바뀌어 저장됩니다. **실행**해 경고와 출력을 읽고, 자료형과 서식을 고쳐 다음과 같이 출력합니다.

\`\`\`text
조회수 5230000000회
평점 4.7
등급 A
다음 등급 B
\`\`\`

- 변수에 넣는 값은 그대로 두고 자료형을 바꿉니다.
- 다음 등급은 \`grade\`에 1을 더한 글자입니다.
`,
    starter: c`
#include <stdio.h>

int main(void) {
    // TODO: 값에 맞는 자료형으로 바꿉니다.
    int views = 5230000000;
    int rating = 4.7;
    int grade = 'A';

    // TODO: 자료형에 맞는 서식으로 바꿉니다.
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

TEST("등급과 다음 등급을 글자로 출력한다") {
    const char *out = RUN_MAIN("");
    CHECK_STR(LINE_OF(out, 3), "등급 A", "셋째 줄");
    CHECK_STR(LINE_OF(out, 4), "다음 등급 B", "넷째 줄");
}
`,
    hints: [
      "경고마다 어느 변수에 어떤 값이 들어가지 않는지 적혀 있습니다. 52억은 `int`의 최댓값인 약 21억보다 크고, 4.7은 정수가 아닙니다.",
      "자료형을 바꾸면 서식도 함께 바꿔야 합니다. `long long`은 `%lld`, `double`은 `%f`입니다. `grade`에는 이미 65가 들어 있으므로 서식만 바꾸면 글자로 나옵니다.",
      "`long long views`, `double rating`으로 선언하고 `%lld`, `%.1f`, `%c`로 출력합니다. `grade + 1`도 `%c`로 적으면 B가 됩니다.",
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
