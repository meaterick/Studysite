import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "파일 권한 읽고 바꾸기",
    prompt: md`
운영체제의 하나인 리눅스는 파일마다 누가 읽고, 쓰고, 실행할 수 있는지를 권한으로 정합니다. 이 권한을 나타내는 정수를 읽고 바꾸는 함수 네 개를 완성합니다.

**권한을 나타내는 정수**

리눅스는 파일의 권한을 비트 9개로 나타냅니다. 소유자, 그룹(여러 사용자를 묶은 단위), 그 밖의 사용자가 왼쪽부터 세 비트씩 사용합니다. 세 비트는 왼쪽부터 읽기(4), 쓰기(2), 실행(1)입니다. 다음 표는 권한이 \`0754\`인 파일의 예입니다.

| 구분 | 소유자 | 그룹 | 그 밖의 사용자 |
| --- | --- | --- | --- |
| 비트 번호 | 8, 7, 6 | 5, 4, 3 | 2, 1, 0 |
| \`0754\`의 비트 | \`111\` | \`101\` | \`100\` |
| 문자로 나타낸 권한 | \`rwx\` | \`r-x\` | \`r--\` |

\`0754\`처럼 0으로 시작하는 정수는 **8진수(octal)**입니다. 8진수는 한 자리가 0~7을 나타내는 수입니다. 한 자리가 세 비트이므로, 숫자 하나가 소유자, 그룹, 그 밖의 사용자 가운데 하나의 권한을 나타냅니다.

**전달받는 값**

- \`mode\`: 권한 비트 9개를 저장한 정수입니다.
- \`who\`: 권한을 나타내는 세 비트 가운데 가장 오른쪽 비트의 번호입니다. \`OWNER\`(6), \`GROUP\`(3), \`OTHER\`(0) 가운데 하나입니다.
- \`bit\`: \`READ\`(4), \`WRITE\`(2), \`EXEC\`(1) 가운데 하나입니다.
- \`out\`: 결과 문자열을 저장할 배열입니다. 문자 9개와 널 문자를 저장할 수 있습니다.

**함수가 할 일**

1. \`can(mode, who, bit)\`: 해당 권한이 켜져 있으면 \`true\`, 꺼져 있으면 \`false\`를 반환합니다.
2. \`allow(mode, who, bit)\`: 해당 권한만 켠 새 정수를 반환합니다. 이미 켜져 있으면 \`mode\`와 같은 값입니다.
3. \`deny(mode, who, bit)\`: 해당 권한만 끈 새 정수를 반환합니다. 이미 꺼져 있으면 \`mode\`와 같은 값입니다.
4. \`mode_text(mode, out)\`: 권한을 문자 아홉 개로 바꾸어 \`out\`에 저장합니다. 켜진 비트는 위치에 따라 \`r\`, \`w\`, \`x\`로, 꺼진 비트는 \`-\`로 나타내고 끝에 널 문자를 저장합니다. 반환값은 없습니다.

**예**

| 호출 | 결과 |
| --- | --- |
| \`can(0754, GROUP, WRITE)\` | \`false\` |
| \`allow(0600, GROUP, READ)\` | \`0640\` |
| \`deny(0777, OTHER, WRITE)\` | \`0775\` |
| \`mode_text(0754, out)\` | \`out\`에 \`"rwxr-xr--"\`를 저장 |

\`main\`의 \`%o\`는 정수를 8진수로 출력하는 서식 지정자입니다. 채점 결과에는 정수가 10진수로 표시됩니다. 예를 들어 \`0640\`은 416으로 표시됩니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

enum { READ = 4, WRITE = 2, EXEC = 1 };
enum { OTHER = 0, GROUP = 3, OWNER = 6 };

bool can(unsigned mode, int who, unsigned bit) {
    // TODO: bit를 왼쪽으로 who자리 옮겨 마스크를 만들고, mode의 그 비트가 1인지 확인합니다.
    return false;
}

unsigned allow(unsigned mode, int who, unsigned bit) {
    // TODO: 같은 마스크를 만들어 mode의 그 비트만 켭니다.
    return mode;
}

unsigned deny(unsigned mode, int who, unsigned bit) {
    // TODO: 같은 마스크를 만들어 mode의 그 비트만 끕니다.
    return mode;
}

void mode_text(unsigned mode, char out[10]) {
    // TODO: 8번 비트(소유자의 읽기)부터 0번 비트까지 문자 아홉 개로 저장하고, 끝에 널 문자를 저장합니다.
    out[0] = '\0';
}

int main(void) {
    char text[10];
    unsigned mode = 0754;
    mode_text(mode, text);
    printf("%o %s\n", mode, text);            // 754 rwxr-xr--
    mode = allow(mode, OTHER, WRITE);
    mode = deny(mode, OWNER, EXEC);
    mode_text(mode, text);
    printf("%o %s\n", mode, text);            // 656 rw-r-xrw-
    return 0;
}
`,
    tests: c`
TEST("can: 켜진 권한만 true") {
    CHECK_EQ(can(0754, OWNER, WRITE), true, "0754에서 소유자의 쓰기");
    CHECK_EQ(can(0754, GROUP, WRITE), false, "0754에서 그룹의 쓰기");
    CHECK_EQ(can(0754, GROUP, EXEC), true, "0754에서 그룹의 실행");
    CHECK_EQ(can(0754, OTHER, READ), true, "0754에서 그 밖의 사용자의 읽기");
    CHECK_EQ(can(0754, OTHER, EXEC), false, "0754에서 그 밖의 사용자의 실행");
}

TEST("allow: 한 비트만 켠다") {
    CHECK_EQ(allow(0600, GROUP, READ), 0640, "0600에서 그룹의 읽기를 켠 값(10진수)");
    CHECK_EQ(allow(0640, GROUP, READ), 0640, "이미 켜진 권한을 켠 값(10진수)");
    CHECK_EQ(allow(0, OWNER, EXEC), 0100, "0에서 소유자의 실행을 켠 값(10진수)");
}

TEST("deny: 한 비트만 끄고, 꺼져 있으면 그대로 둔다") {
    CHECK_EQ(deny(0777, OTHER, WRITE), 0775, "0777에서 그 밖의 사용자의 쓰기를 끈 값(10진수)");
    CHECK_EQ(deny(0640, OTHER, READ), 0640, "이미 꺼진 권한을 끈 값(10진수)");
    CHECK_EQ(deny(0755, OWNER, READ), 0355, "0755에서 소유자의 읽기를 끈 값(10진수)");
}

TEST("mode_text: 권한을 문자 아홉 개로 나타낸다") {
    char text[10];
    mode_text(0754, text);
    CHECK_STR(text, "rwxr-xr--", "0754");
    mode_text(0, text);
    CHECK_STR(text, "---------", "0");
    mode_text(0777, text);
    CHECK_STR(text, "rwxrwxrwx", "0777");
    mode_text(0421, text);
    CHECK_STR(text, "r---w---x", "0421");
}
`,
    hints: [
      "먼저 대상 비트 하나만 1인 마스크를 만듭니다. `bit`를 왼쪽으로 `who`자리 옮긴 `bit << who`가 그 마스크입니다. 예를 들어 `WRITE << GROUP`은 `2 << 3`이며, 이진수로 `000 010 000`입니다. 확인할 때는 마스크와 `&`, 켤 때는 마스크와 `|`를 사용합니다. 끌 때는 `~`로 모든 비트를 반대로 바꾼 마스크와 `&`를 사용합니다.",
      "`mode_text`에서 `out[i]`는 `8 - i`번 비트를 나타냅니다. 그 비트를 오른쪽 끝으로 옮긴 `(mode >> (8 - i)) & 1`이 1이면 켜져 있습니다. 문자는 `r`, `w`, `x`가 세 개마다 반복되므로 문자열 `\"rwx\"`의 인덱스로 `i % 3`을 사용합니다. 마지막에 `out[9]`에 `'\\0'`을 저장해야 문자열이 됩니다.",
      "`can`은 `return (mode & (bit << who)) != 0;`입니다. `allow`는 `return mode | (bit << who);`입니다. `deny`는 `return mode & ~(bit << who);`입니다. `mode_text`에서는 `const char letters[] = \"rwx\";`를 선언하고 `i`를 0부터 8까지 반복합니다. `((mode >> (8 - i)) & 1) != 0`이면 `out[i] = letters[i % 3];`, 아니면 `out[i] = '-';`을 실행합니다. 반복이 끝나면 `out[9] = '\\0';`을 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

enum { READ = 4, WRITE = 2, EXEC = 1 };
enum { OTHER = 0, GROUP = 3, OWNER = 6 };

bool can(unsigned mode, int who, unsigned bit) {
    return (mode & (bit << who)) != 0;
}

unsigned allow(unsigned mode, int who, unsigned bit) {
    return mode | (bit << who);
}

unsigned deny(unsigned mode, int who, unsigned bit) {
    return mode & ~(bit << who);
}

void mode_text(unsigned mode, char out[10]) {
    const char letters[] = "rwx";
    for (int i = 0; i < 9; i++) {
        if (((mode >> (8 - i)) & 1) != 0) {
            out[i] = letters[i % 3];
        } else {
            out[i] = '-';
        }
    }
    out[9] = '\0';
}

int main(void) {
    char text[10];
    unsigned mode = 0754;
    mode_text(mode, text);
    printf("%o %s\n", mode, text);            // 754 rwxr-xr--
    mode = allow(mode, OTHER, WRITE);
    mode = deny(mode, OWNER, EXEC);
    mode_text(mode, text);
    printf("%o %s\n", mode, text);            // 656 rw-r-xrw-
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "색을 묶고, 추출하고, 섞기",
    prompt: md`
색 하나를 정수 하나로 다루는 매크로 한 개와 함수 두 개를 완성합니다. 색은 \`0xRRGGBB\` 모양의 16진수이며, \`RR\`은 빨강, \`GG\`는 초록, \`BB\`는 파랑의 세기입니다. 각 값은 8비트이고 0~255입니다.

**전달받는 값**

- \`color\`, \`a\`, \`b\`(\`mix\`의 매개변수): \`0xRRGGBB\` 모양의 색입니다.
- \`shift\`: 추출할 8비트 가운데 가장 오른쪽 비트의 번호입니다. 빨강은 16, 초록은 8, 파랑은 0입니다.
- \`r\`, \`g\`, \`b\`(\`rgb\`의 매개변수): 빨강, 초록, 파랑의 값입니다. 각각 0~255입니다.

**결과**

1. \`CHANNEL(color, shift)\` 매크로: \`color\`의 \`shift\`번 비트부터 왼쪽으로 8비트만 추출한 값이 됩니다.
2. \`rgb(r, g, b)\`: 세 값을 \`0xRRGGBB\` 모양으로 묶은 정수를 반환합니다.
3. \`mix(a, b)\`: 두 색의 빨강, 초록, 파랑을 **따로** 평균 낸 색을 반환합니다. 평균의 소수점 아래는 버립니다.

\`CHANNEL\`은 인자에 식을 입력해도 올바르게 계산해야 합니다. 채점에서는 \`red | blue\`, \`step + step\`, \`1 ? 8 : 0\` 같은 식을 입력합니다. \`조건 ? 값1 : 값2\`는 조건이 참이면 \`값1\`, 거짓이면 \`값2\`가 되는 식이므로 \`1 ? 8 : 0\`은 8입니다.

**예**

| 식 | 결과 |
| --- | --- |
| \`CHANNEL(0x3366CC, 16)\` | \`0x33\` |
| \`rgb(255, 165, 0)\` | \`0xFFA500\` |
| \`mix(0xFF0000, 0x0000FF)\` | \`0x7F007F\` |

마지막 예에서 빨강과 파랑은 각각 255와 0의 평균인 127.5에서 소수점 아래를 버린 127(\`0x7F\`)입니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

// TODO: 오른쪽 8비트만 남기고, 인자에 식을 입력해도 올바르게 계산하도록 괄호를 칩니다.
#define CHANNEL(color, shift) color >> shift

uint32_t rgb(unsigned r, unsigned g, unsigned b) {
    // TODO: r은 16자리, g는 8자리 왼쪽으로 옮긴 뒤 b와 합칩니다.
    return 0;
}

uint32_t mix(uint32_t a, uint32_t b) {
    // TODO: 빨강, 초록, 파랑의 평균을 따로 계산한 뒤 rgb로 묶습니다.
    return (a + b) / 2;
}

int main(void) {
    uint32_t orange = rgb(255, 165, 0);
    printf("%06X\n", (unsigned)orange);                      // FFA500
    printf("%u\n", (unsigned)CHANNEL(orange, 8));            // 165
    printf("%06X\n", (unsigned)mix(0xFF0000, 0x0000FF));     // 7F007F
    return 0;
}
`,
    tests: c`
TEST("CHANNEL: 지정한 8비트만 추출한다") {
    uint32_t color = 0x3366CC;
    CHECK_EQ(CHANNEL(color, 16), 0x33, "0x3366CC의 빨강");
    CHECK_EQ(CHANNEL(color, 8), 0x66, "0x3366CC의 초록");
    CHECK_EQ(CHANNEL(color, 0), 0xCC, "0x3366CC의 파랑");
}

TEST("CHANNEL: 인자에 식을 입력해도 올바르게 계산한다") {
    uint32_t red = 0x330000, blue = 0x0000CC;
    int step = 8;
    CHECK_EQ(CHANNEL(red | blue, 16), 0x33, "CHANNEL(red | blue, 16)");
    CHECK_EQ(CHANNEL(red | blue, 0), 0xCC, "CHANNEL(red | blue, 0)");
    CHECK_EQ(CHANNEL(0x3366CC, step + step), 0x33, "CHANNEL(0x3366CC, step + step)");
    CHECK_EQ(CHANNEL(0x3366CC, 1 ? 8 : 0), 0x66, "CHANNEL(0x3366CC, 1 ? 8 : 0)");
    CHECK_EQ(2 * CHANNEL(0x3366CC, 16) + 1, 2 * 0x33 + 1, "2 * CHANNEL(0x3366CC, 16) + 1");
}

TEST("rgb: 세 값을 묶는다") {
    CHECK_HEX(rgb(255, 165, 0), 0xFFA500, "rgb(255, 165, 0)");
    CHECK_HEX(rgb(1, 2, 3), 0x010203, "rgb(1, 2, 3)");
    CHECK_HEX(rgb(0, 0, 255), 0x0000FF, "rgb(0, 0, 255)");
}

TEST("mix: 빨강, 초록, 파랑의 평균을 따로 계산한다") {
    CHECK_HEX(mix(0xFF0000, 0x0000FF), 0x7F007F, "빨강과 파랑을 섞은 색");
    CHECK_HEX(mix(0x102030, 0x302010), 0x202020, "0x102030과 0x302010을 섞은 색");
    CHECK_HEX(mix(0x010101, 0x000000), 0x000000, "1과 0의 평균은 소수점 아래를 버린 0");
    CHECK_HEX(mix(0xABCDEF, 0xABCDEF), 0xABCDEF, "같은 색을 섞은 색");
}
`,
    hints: [
      "`CHANNEL`부터 완성합니다. 추출할 8비트가 오른쪽 끝에 오도록 `shift`자리 옮긴 뒤, `& 0xFF`로 오른쪽 8비트만 남깁니다. 매크로는 인자를 그대로 넣으므로 `color`와 `shift`에 각각 괄호를 치고, 전체도 괄호로 감쌉니다.",
      "`rgb`는 `r`을 16자리, `g`를 8자리 왼쪽으로 옮긴 뒤 `b`와 `|`로 합칩니다. `mix`에서 두 색을 그대로 더해 2로 나누면 빨강을 나눈 나머지는 초록의 비트로, 초록을 나눈 나머지는 파랑의 비트로 옮겨 갑니다. 예를 들어 `0x010000 / 2`는 `0x008000`이 되어, 원래 0이던 초록이 128이 됩니다. 그래서 `CHANNEL`로 세 값을 추출해 평균을 따로 계산한 뒤 `rgb`로 묶습니다.",
      "매크로는 `#define CHANNEL(color, shift) (((color) >> (shift)) & 0xFF)`입니다. `rgb`는 `return (r << 16) | (g << 8) | b;`입니다. `mix`에서 빨강의 평균은 `(CHANNEL(a, 16) + CHANNEL(b, 16)) / 2`입니다. 초록은 16을 8로, 파랑은 0으로 바꾸어 같은 식으로 계산합니다. 세 평균을 `rgb`의 인자로 전달하고 그 결과를 반환합니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

#define CHANNEL(color, shift) (((color) >> (shift)) & 0xFF)

uint32_t rgb(unsigned r, unsigned g, unsigned b) {
    return (r << 16) | (g << 8) | b;
}

uint32_t mix(uint32_t a, uint32_t b) {
    return rgb((CHANNEL(a, 16) + CHANNEL(b, 16)) / 2,
               (CHANNEL(a, 8) + CHANNEL(b, 8)) / 2,
               (CHANNEL(a, 0) + CHANNEL(b, 0)) / 2);
}

int main(void) {
    uint32_t orange = rgb(255, 165, 0);
    printf("%06X\n", (unsigned)orange);                      // FFA500
    printf("%u\n", (unsigned)CHANNEL(orange, 8));            // 165
    printf("%06X\n", (unsigned)mix(0xFF0000, 0x0000FF));     // 7F007F
    return 0;
}
`,
  },
]);
