import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "파일 권한 읽고 바꾸기",
    prompt: md`
리눅스는 파일의 권한을 비트 9개로 나타냅니다. 왼쪽부터 소유자, 그룹, 그 밖의 사람이 세 비트씩 쓰고, 세 비트는 차례로 읽기(4), 쓰기(2), 실행(1)입니다. \`who\`는 그 세 비트가 시작하는 자리, \`bit\`는 \`READ\`, \`WRITE\`, \`EXEC\` 가운데 하나입니다.

- \`can(mode, who, bit)\`: 권한이 있으면 \`true\`
- \`allow(mode, who, bit)\`: 권한을 켠 새 값
- \`deny(mode, who, bit)\`: 권한을 끈 새 값. 이미 꺼져 있으면 그대로입니다.
- \`mode_text(mode, out)\`: \`rwxr-xr--\`처럼 아홉 글자로 적습니다. 꺼진 자리는 \`-\`입니다.

\`0754\`처럼 0으로 시작하는 수는 8진수입니다. 숫자 하나가 세 비트와 맞아 권한을 적을 때 씁니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

enum { READ = 4, WRITE = 2, EXEC = 1 };
enum { OTHER = 0, GROUP = 3, OWNER = 6 };

bool can(unsigned mode, int who, unsigned bit) {
    // TODO: bit를 who 칸 옮겨 확인합니다.
    return false;
}

unsigned allow(unsigned mode, int who, unsigned bit) {
    // TODO
    return mode;
}

unsigned deny(unsigned mode, int who, unsigned bit) {
    // TODO
    return mode;
}

void mode_text(unsigned mode, char out[10]) {
    // TODO: 가장 왼쪽 비트(소유자의 읽기)부터 아홉 글자를 적습니다.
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
    CHECK_EQ(can(0754, OTHER, READ), true, "0754에서 그 밖의 사람의 읽기");
    CHECK_EQ(can(0754, OTHER, EXEC), false, "0754에서 그 밖의 사람의 실행");
}

TEST("allow: 한 비트만 켠다") {
    CHECK_EQ(allow(0600, GROUP, READ), 0640, "0600에서 그룹의 읽기를 켠 값(10진수)");
    CHECK_EQ(allow(0640, GROUP, READ), 0640, "이미 켜진 권한을 켠 값(10진수)");
    CHECK_EQ(allow(0, OWNER, EXEC), 0100, "0에서 소유자의 실행을 켠 값(10진수)");
}

TEST("deny: 한 비트만 끄고, 꺼져 있으면 그대로 둔다") {
    CHECK_EQ(deny(0777, OTHER, WRITE), 0775, "0777에서 그 밖의 사람의 쓰기를 끈 값(10진수)");
    CHECK_EQ(deny(0640, OTHER, READ), 0640, "이미 꺼진 권한을 끈 값(10진수)");
    CHECK_EQ(deny(0755, OWNER, READ), 0355, "0755에서 소유자의 읽기를 끈 값(10진수)");
}

TEST("mode_text: 아홉 글자로 적는다") {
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
      "세 함수 모두 `bit << who`가 가리키는 비트 하나를 다룹니다. 확인은 `&`, 켜기는 `|`, 끄기는 `& ~`입니다.",
      "`mode_text`의 i번째 글자는 오른쪽에서 `8 - i`번째 비트입니다. 글자는 세 개씩 되풀이되므로 `\"rwx\"[i % 3]`으로 고를 수 있습니다. 끝에 `\\0`을 넣어야 문자열이 됩니다.",
      "`return (mode & bit << who) != 0;`, `return mode | bit << who;`, `return mode & ~(bit << who);`이고, 글자는 `out[i] = mode >> (8 - i) & 1 ? \"rwx\"[i % 3] : '-';`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

enum { READ = 4, WRITE = 2, EXEC = 1 };
enum { OTHER = 0, GROUP = 3, OWNER = 6 };

bool can(unsigned mode, int who, unsigned bit) {
    return (mode & bit << who) != 0;
}

unsigned allow(unsigned mode, int who, unsigned bit) {
    return mode | bit << who;
}

unsigned deny(unsigned mode, int who, unsigned bit) {
    return mode & ~(bit << who);
}

void mode_text(unsigned mode, char out[10]) {
    for (int i = 0; i < 9; i++) {
        out[i] = mode >> (8 - i) & 1 ? "rwx"[i % 3] : '-';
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
    title: "색을 묶고, 풀고, 섞기",
    prompt: md`
색 하나를 \`0xRRGGBB\` 모양의 정수로 다룹니다.

- \`CHANNEL(color, shift)\` 매크로: \`shift\` 칸 위에 있는 8비트를 꺼냅니다. 빨강은 16, 초록은 8, 파랑은 0입니다. 인자에 식을 넣어도 맞아야 합니다.
- \`rgb(r, g, b)\`: 세 값을 묶습니다. 각 값은 0에서 255 사이입니다.
- \`mix(a, b)\`: 빨강, 초록, 파랑을 **따로** 평균 낸 색입니다. 소수점 아래는 버립니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

// TODO: 인자에 식이 와도 맞도록 괄호를 칩니다.
#define CHANNEL(color, shift) color >> shift

uint32_t rgb(unsigned r, unsigned g, unsigned b) {
    // TODO
    return 0;
}

uint32_t mix(uint32_t a, uint32_t b) {
    // TODO: 색마다 따로 평균을 냅니다.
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
TEST("CHANNEL: 8비트만 꺼낸다") {
    uint32_t color = 0x3366CC;
    CHECK_EQ(CHANNEL(color, 16), 0x33, "0x3366CC의 빨강");
    CHECK_EQ(CHANNEL(color, 8), 0x66, "0x3366CC의 초록");
    CHECK_EQ(CHANNEL(color, 0), 0xCC, "0x3366CC의 파랑");
}

TEST("CHANNEL: 인자에 식을 넣어도 맞는다") {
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

TEST("mix: 색마다 따로 평균을 낸다") {
    CHECK_HEX(mix(0xFF0000, 0x0000FF), 0x7F007F, "빨강과 파랑을 섞은 색");
    CHECK_HEX(mix(0x102030, 0x302010), 0x202020, "0x102030과 0x302010을 섞은 색");
    CHECK_HEX(mix(0x010101, 0x000000), 0x000000, "1과 0의 평균은 소수점 아래를 버린 0");
    CHECK_HEX(mix(0xABCDEF, 0xABCDEF), 0xABCDEF, "같은 색을 섞은 색");
}
`,
    hints: [
      "`CHANNEL`은 옮긴 뒤 아래 8비트만 남겨야 하므로 `& 0xFF`가 필요합니다. 매개변수마다, 그리고 전체에 괄호를 칩니다.",
      "두 색을 통째로 더해 반으로 나누면 한 색의 나머지가 아래 색으로 내려갑니다. 빨강, 초록, 파랑을 꺼내 따로 평균을 낸 뒤 `rgb`로 묶습니다.",
      "`#define CHANNEL(color, shift) (((color) >> (shift)) & 0xFF)`이고, `rgb`는 `r << 16 | g << 8 | b`입니다. `mix`는 `rgb((CHANNEL(a, 16) + CHANNEL(b, 16)) / 2, …, …)`입니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

#define CHANNEL(color, shift) (((color) >> (shift)) & 0xFF)

uint32_t rgb(unsigned r, unsigned g, unsigned b) {
    return r << 16 | g << 8 | b;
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
