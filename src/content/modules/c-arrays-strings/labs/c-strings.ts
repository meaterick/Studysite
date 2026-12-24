import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "비밀번호 규칙 확인하기",
    prompt: md`
비밀번호가 다음 규칙을 모두 지키면 \`true\`를 돌려주는 \`is_strong\`을 완성합니다.

- 길이가 8 이상입니다.
- 숫자가 하나 이상, 영문자가 하나 이상 있습니다.
- 빈칸이 없습니다.

문자열을 처음부터 끝까지 한 번만 보면서 길이, 숫자, 영문자, 빈칸을 함께 확인합니다.
`,
    starter: c`
#include <ctype.h>
#include <stdbool.h>
#include <stdio.h>

bool is_strong(const char password[]) {
    int length = 0;
    bool has_digit = false, has_letter = false;
    // TODO: 끝 표시를 만날 때까지 한 글자씩 확인합니다.
    return false;
}

int main(void) {
    printf("%d\n", is_strong("hello2026"));    // 1
    printf("%d\n", is_strong("hello"));        // 0
    printf("%d\n", is_strong("20261224"));     // 0
    return 0;
}
`,
    tests: c`
TEST("규칙을 모두 지킨 비밀번호") {
    CHECK_EQ(is_strong("hello2026"), true, "is_strong(\"hello2026\")");
    CHECK_EQ(is_strong("1234567a"), true, "is_strong(\"1234567a\")");
    CHECK_EQ(is_strong("Z!!!!!!9"), true, "is_strong(\"Z!!!!!!9\")");
}

TEST("8글자보다 짧으면 안 된다") {
    CHECK_EQ(is_strong("abc1234"), false, "7글자 is_strong(\"abc1234\")");
    CHECK_EQ(is_strong(""), false, "is_strong(\"\")");
}

TEST("숫자나 영문자가 하나도 없으면 안 된다") {
    CHECK_EQ(is_strong("20261224"), false, "숫자만 is_strong(\"20261224\")");
    CHECK_EQ(is_strong("abcdefgh"), false, "영문자만 is_strong(\"abcdefgh\")");
}

TEST("빈칸이 있으면 안 된다") {
    CHECK_EQ(is_strong("hello 2026"), false, "is_strong(\"hello 2026\")");
    CHECK_EQ(is_strong("hello2026 "), false, "끝에 빈칸 is_strong(\"hello2026 \")");
}
`,
    hints: [
      "반복은 `for (int i = 0; password[i] != '\\0'; i++)`입니다. 글자마다 `length`를 늘리고 종류를 확인합니다.",
      "숫자와 영문자는 하나라도 있으면 되므로 찾았을 때 `true`로 바꿔 둡니다. 빈칸은 하나라도 있으면 안 되므로 만나는 즉시 `return false;`입니다.",
      "`if (isdigit(ch)) has_digit = true; else if (isalpha(ch)) has_letter = true;`처럼 확인하고, 끝에서 `return length >= 8 && has_digit && has_letter;`입니다. `ch`는 `unsigned char ch = password[i];`로 만듭니다.",
    ],
    solution: c`
#include <ctype.h>
#include <stdbool.h>
#include <stdio.h>

bool is_strong(const char password[]) {
    int length = 0;
    bool has_digit = false, has_letter = false;
    for (int i = 0; password[i] != '\0'; i++) {
        unsigned char ch = password[i];
        if (isspace(ch)) {
            return false;
        }
        if (isdigit(ch)) {
            has_digit = true;
        } else if (isalpha(ch)) {
            has_letter = true;
        }
        length++;
    }
    return length >= 8 && has_digit && has_letter;
}

int main(void) {
    printf("%d\n", is_strong("hello2026"));    // 1
    printf("%d\n", is_strong("hello"));        // 0
    printf("%d\n", is_strong("20261224"));     // 0
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "전화번호에서 숫자만 남기기",
    prompt: md`
문자열에서 숫자가 아닌 글자를 지워 앞으로 당기는 \`keep_digits\`를 완성합니다. 넘겨받은 배열을 그대로 고칩니다.

\`\`\`text
"010-1234 5678"  →  "01012345678"
"(02) 555-0199"  →  "025550199"
\`\`\`

- 새 배열을 만들지 않습니다. 읽는 자리와 쓰는 자리를 따로 세면 배열 하나로 할 수 있습니다.
- 마지막에 끝 표시를 넣습니다.
`,
    starter: c`
#include <ctype.h>
#include <stdio.h>

void keep_digits(char text[]) {
    int out = 0;    // 다음 숫자를 쓸 자리
    // TODO: 숫자만 앞으로 옮기고 끝 표시를 넣습니다.
}

int main(void) {
    char phone[] = "010-1234 5678";
    keep_digits(phone);
    printf("%s\n", phone);    // 01012345678
    return 0;
}
`,
    tests: c`
TEST("숫자만 남긴다") {
    char a[] = "010-1234 5678";
    keep_digits(a);
    CHECK_STR(a, "01012345678", "\"010-1234 5678\"의 결과");
    char b[] = "(02) 555-0199";
    keep_digits(b);
    CHECK_STR(b, "025550199", "\"(02) 555-0199\"의 결과");
}

TEST("지울 글자가 없으면 그대로다") {
    char a[] = "12345";
    keep_digits(a);
    CHECK_STR(a, "12345", "\"12345\"의 결과");
}

TEST("숫자가 없으면 빈 문자열이 된다") {
    char a[] = "a-b c";
    keep_digits(a);
    CHECK_STR(a, "", "\"a-b c\"의 결과");
    char b[] = "";
    keep_digits(b);
    CHECK_STR(b, "", "빈 문자열의 결과");
}

TEST("끝 표시를 숫자 바로 뒤에 넣는다") {
    char a[] = "7-------";
    keep_digits(a);
    CHECK_EQ(a[0], '7', "첫 글자");
    CHECK_EQ(a[1], '\0', "숫자 바로 뒤의 칸");
}
`,
    hints: [
      "`i`는 원래 글을 끝까지 읽는 자리, `out`은 숫자를 쓸 자리입니다. 숫자를 만났을 때만 `out`이 늘어납니다.",
      "`out`은 언제나 `i`보다 작거나 같으므로 아직 읽지 않은 글자를 덮어쓰지 않습니다. 반복이 끝난 뒤 `out` 자리에 끝 표시를 넣지 않으면 뒤쪽에 옛 글자가 남습니다.",
      "`if (isdigit((unsigned char)text[i])) { text[out] = text[i]; out++; }`를 반복하고, 끝나면 `text[out] = '\\0';`입니다.",
    ],
    solution: c`
#include <ctype.h>
#include <stdio.h>

void keep_digits(char text[]) {
    int out = 0;    // 다음 숫자를 쓸 자리
    for (int i = 0; text[i] != '\0'; i++) {
        if (isdigit((unsigned char)text[i])) {
            text[out] = text[i];
            out++;
        }
    }
    text[out] = '\0';
}

int main(void) {
    char phone[] = "010-1234 5678";
    keep_digits(phone);
    printf("%s\n", phone);    // 01012345678
    return 0;
}
`,
  },
]);
