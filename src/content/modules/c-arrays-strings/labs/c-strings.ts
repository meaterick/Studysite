import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "비밀번호 규칙 확인하기",
    prompt: md`
비밀번호가 규칙을 모두 지키는지 확인하는 함수 \`is_strong(password)\`를 완성합니다.

**전달받는 값**: \`password\`는 비밀번호를 저장한 문자열입니다.

**반환하는 값**: 다음 규칙을 모두 지키면 \`true\`, 하나라도 어기면 \`false\`를 반환합니다. \`bool\`은 참(\`true\`)과 거짓(\`false\`)을 저장하는 자료형이며, \`<stdbool.h>\`를 포함하면 쓸 수 있습니다. \`%d\`로 출력하면 각각 1과 0으로 표시됩니다.

1. 길이가 8 이상입니다.
2. 숫자가 하나 이상 있습니다.
3. 영문자가 하나 이상 있습니다.
4. 공백이 없습니다.

| 비밀번호 | 결과 | 이유 |
| --- | --- | --- |
| \`hello2026\` | \`true\` | 네 규칙을 모두 지켰습니다. |
| \`hello\` | \`false\` | 길이가 5이고 숫자가 없습니다. |
| \`20261224\` | \`false\` | 영문자가 없습니다. |

반복문 하나로 문자열을 처음부터 끝까지 확인하면서 길이, 숫자, 영문자, 공백을 함께 검사합니다.
`,
    starter: c`
#include <ctype.h>
#include <stdbool.h>
#include <stdio.h>

bool is_strong(const char password[]) {
    int length = 0;
    bool has_digit = false, has_letter = false;
    // TODO: 널 문자를 만날 때까지 문자를 하나씩 확인하고,
    // 규칙을 모두 지켰는지 반환합니다.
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
TEST("규칙을 모두 지킨 비밀번호이면 true를 반환한다") {
    CHECK_EQ(is_strong("hello2026"), true, "is_strong(\"hello2026\")");
    CHECK_EQ(is_strong("1234567a"), true, "is_strong(\"1234567a\")");
    CHECK_EQ(is_strong("Z!!!!!!9"), true, "is_strong(\"Z!!!!!!9\")");
}

TEST("길이가 8보다 짧으면 false를 반환한다") {
    CHECK_EQ(is_strong("abc1234"), false, "길이가 7인 is_strong(\"abc1234\")");
    CHECK_EQ(is_strong(""), false, "is_strong(\"\")");
}

TEST("숫자나 영문자가 하나도 없으면 false를 반환한다") {
    CHECK_EQ(is_strong("20261224"), false, "숫자만 is_strong(\"20261224\")");
    CHECK_EQ(is_strong("abcdefgh"), false, "영문자만 is_strong(\"abcdefgh\")");
}

TEST("공백이 있으면 false를 반환한다") {
    CHECK_EQ(is_strong("hello 2026"), false, "is_strong(\"hello 2026\")");
    CHECK_EQ(is_strong("hello2026 "), false, "끝에 공백이 있는 is_strong(\"hello2026 \")");
}
`,
    hints: [
      "먼저 문자열의 끝까지 확인하는 반복문 `for (int i = 0; password[i] != '\\0'; i++)`를 작성합니다. 반복할 때마다 `length`를 1 늘리고 문자의 종류를 확인합니다. 길이가 8 이상인지는 반복이 끝난 뒤에 확인합니다.",
      "숫자와 영문자는 하나만 있어도 규칙을 지키므로, 찾았을 때 `has_digit`이나 `has_letter`를 `true`로 바꿉니다. 다른 문자를 만났을 때 다시 `false`로 바꾸면 안 됩니다. 공백은 하나만 있어도 규칙을 어기므로 바로 `return false;`를 실행합니다.",
      "반복문의 처음에 `unsigned char ch = password[i];`로 문자를 저장합니다. 공백은 `if (isspace(ch)) { return false; }`로 확인합니다. 숫자는 `if (isdigit(ch)) { has_digit = true; }`로, 영문자는 `if (isalpha(ch)) { has_letter = true; }`로 확인합니다. 마지막 줄은 `return length >= 8 && has_digit && has_letter;`로 바꿉니다.",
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
문자열에서 숫자가 아닌 문자를 모두 지우고 숫자만 남기는 함수 \`keep_digits(text)\`를 완성합니다.

**전달받는 값**: \`text\`는 전화번호처럼 숫자와 다른 문자가 섞인 문자열입니다.

**반환하는 값**: 없습니다. 전달받은 배열 \`text\`의 내용을 직접 바꿉니다.

1. 숫자의 순서를 유지하면서 배열의 앞에서부터 차례로 저장합니다.
2. 마지막 숫자 바로 뒤에 널 문자를 저장합니다. 숫자가 하나도 없으면 빈 문자열이 됩니다.
3. 새 배열을 만들지 않습니다. 읽을 문자의 인덱스와 저장할 위치의 인덱스를 서로 다른 변수로 관리하면 배열 하나로 처리할 수 있습니다.

다음 예에서 화살표의 왼쪽은 전달한 문자열, 오른쪽은 함수를 실행한 뒤의 문자열입니다.

\`\`\`text
"010-1234 5678"  →  "01012345678"
"(02) 555-0199"  →  "025550199"
\`\`\`
`,
    starter: c`
#include <ctype.h>
#include <stdio.h>

void keep_digits(char text[]) {
    int out = 0;    // 다음 숫자를 저장할 인덱스
    // TODO: 숫자만 앞에서부터 저장하고, 마지막 숫자
    // 뒤에 널 문자를 저장합니다.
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

TEST("지울 문자가 없으면 바뀌지 않는다") {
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

TEST("마지막 숫자 바로 뒤에 널 문자를 저장한다") {
    char a[] = "7-------";
    keep_digits(a);
    CHECK_EQ(a[0], '7', "첫 번째 문자");
    CHECK_EQ(a[1], '\0', "마지막 숫자 바로 뒤의 문자");
}
`,
    hints: [
      "먼저 `i`를 0부터 늘리며 널 문자를 만날 때까지 `text[i]`를 읽는 반복문을 작성합니다. `out`은 다음 숫자를 저장할 인덱스입니다. `text[i]`가 숫자일 때만 `text[out]`에 저장하고 `out`을 1 늘립니다.",
      "`out`은 항상 `i`보다 작거나 같으므로, 아직 읽지 않은 문자를 다른 값으로 바꾸지 않습니다. 반복이 끝나면 `text[out]`에 널 문자를 저장해야 합니다. 저장하지 않으면 뒤쪽에 남아 있는 원래 문자까지 문자열에 포함됩니다.",
      "반복문 안에는 `if (isdigit((unsigned char)text[i])) { text[out] = text[i]; out++; }`를 작성합니다. 반복문이 끝난 다음 줄에는 `text[out] = '\\0';`을 작성합니다.",
    ],
    solution: c`
#include <ctype.h>
#include <stdio.h>

void keep_digits(char text[]) {
    int out = 0;    // 다음 숫자를 저장할 인덱스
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
