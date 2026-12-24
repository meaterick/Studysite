import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-preprocessor-bits";

export default defineLesson({
  id: "c-preprocessor-bits",
  title: "전처리기와 비트 연산",
  tier: "supplement",
  requires: ["c-operators-conversions", "c-functions-scope"],
  goal: "매크로를 안전하게 적고 조건에 따라 코드를 넣으며, 비트 연산으로 여러 상태를 정수 하나에 담고 꺼낸다.",
  why: "파일 권한, 네트워크 주소, 색, 하드웨어 레지스터는 정수의 비트마다 다른 뜻을 담는다. C로 된 라이브러리의 헤더는 매크로와 비트 플래그로 가득하므로, 읽을 줄 알아야 쓸 수 있다.",
  body: md`
### 매크로는 글을 바꾸어 넣는다

전처리기는 컴파일하기 전에 코드의 글을 바꾼다. 계산하지 않고 **적은 그대로** 바꾸므로, 매개변수마다 괄호를 치고 전체도 괄호로 감싼다.

\`\`\`c-run
#include <stdio.h>

#define DOUBLE_BAD(x) x + x
#define DOUBLE(x) ((x) + (x))
#define COUNT(a) (sizeof(a) / sizeof((a)[0]))

int main(void) {
    int t[] = {3, 1, 4, 1, 5};
    printf("%d %d\n", DOUBLE_BAD(5) * 3, DOUBLE(5) * 3);    // 5 + 5 * 3
    printf("%zu\n", COUNT(t));
    return 0;
}
\`\`\`

\`\`\`output
20 30
5
\`\`\`

괄호를 쳐도 남는 문제가 있다. \`DOUBLE(n++)\`는 \`((n++) + (n++))\`가 되어 \`n\`을 두 번 늘린다. 함수로 만들 수 있으면 함수로 만든다. 컴파일러가 짧은 함수는 알아서 그 자리에 펼친다.

### 조건에 따라 코드를 넣는다

\`\`\`c
#ifdef DEBUG
#define LOG(...) fprintf(stderr, __VA_ARGS__)
#else
#define LOG(...) ((void)0)      // 아무 일도 하지 않는다
#endif
\`\`\`

\`gcc -DDEBUG app.c\`로 컴파일하면 \`DEBUG\`가 정의되어 기록이 나오고, 그냥 컴파일하면 사라진다. 운영체제마다 다른 코드를 넣을 때도 \`#ifdef _WIN32\`처럼 쓴다. 헤더의 가드도 같은 기능이다([[lesson:c-headers-files]]).

### 비트 하나에 상태 하나

켜짐과 꺼짐만 있는 상태가 여럿이면 정수 하나의 비트에 나누어 담는다. \`1 << n\`은 n번째 비트만 1인 수다.

| 하려는 일 | 적는 법 |
| --- | --- |
| 켜기 | \`mode \\|= WRITE;\` |
| 끄기 | \`mode &= ~WRITE;\` |
| 뒤집기 | \`mode ^= WRITE;\` |
| 켜져 있는지 확인 | \`(mode & WRITE) != 0\` |

\`\`\`c-run
#include <stdio.h>

enum { READ = 1 << 0, WRITE = 1 << 1, EXEC = 1 << 2 };    // 001, 010, 100

int main(void) {
    unsigned mode = READ | WRITE;       // 011
    printf("%u\n", mode);
    mode |= EXEC;                       // 111
    mode &= ~WRITE;                     // 101
    printf("%u\n", mode);
    printf("%d %d\n", (mode & READ) != 0, (mode & WRITE) != 0);
    return 0;
}
\`\`\`

\`\`\`output
3
5
1 0
\`\`\`

\`|\`는 어느 한쪽이라도 1이면 1, \`&\`는 양쪽이 모두 1일 때만 1이다. \`~WRITE\`는 WRITE 자리만 0이고 나머지는 모두 1이므로, \`&\`를 하면 그 자리만 꺼진다.

### 여러 비트를 묶어 넣고 꺼낸다

색 \`0x3366CC\`는 빨강, 초록, 파랑을 8비트씩 이어 붙인 수다. 원하는 묶음을 오른쪽 끝으로 옮긴 뒤 \`0xFF\`와 \`&\`를 하면 그 8비트만 남는다.

\`\`\`c-run
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint32_t color = 0x3366CC;
    unsigned red = color >> 16 & 0xFF;
    unsigned green = color >> 8 & 0xFF;
    unsigned blue = color & 0xFF;
    printf("%u %u %u\n", red, green, blue);

    green = 255;
    color = red << 16 | green << 8 | blue;      // 다시 이어 붙인다
    printf("%06X\n", (unsigned)color);
    return 0;
}
\`\`\`

\`\`\`output
51 102 204
33FFCC
\`\`\`

비트를 다룰 때는 부호 없는 자료형을 쓴다. 음수를 오른쪽으로 옮긴 결과는 컴파일러마다 다를 수 있다.

:::warn 흔한 오해: mode & READ == 0으로 꺼져 있는지 확인한다
\`==\`를 \`&\`보다 먼저 계산하므로 \`mode & (READ == 0)\`, 곧 언제나 0이 된다. \`(mode & READ) == 0\`처럼 괄호를 친다. \`&&\`와 \`&\`도 다르다. \`mode && READ\`는 둘 다 0이 아닌지만 본다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "매크로와 비트 연산의 결과입니다. 출력되는 세 줄을 적으십시오.",
      code: c`
#include <stdio.h>

#define SQUARE(x) x * x

int main(void) {
    printf("%d\n", SQUARE(1 + 2));
    printf("%d\n", 5 & 3);
    printf("%d\n", 5 | 3);
    return 0;
}
`,
      expected: "5\n1\n7",
      explanation: "`SQUARE(1 + 2)`는 `1 + 2 * 1 + 2`로 바뀌어 9가 아니라 5다. 5는 101, 3은 011이므로 `&`는 001(1), `|`는 111(7)이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "켜고 끄는 설정 8개를 `bool` 변수 8개로 두는 방법과 정수 하나의 비트로 담는 방법을 비교하고, 비트로 담는 것이 알맞은 경우를 쓰라.",
      answer: md`
\`bool\` 변수로 두면 이름만으로 뜻이 드러나고 실수가 적지만, 설정을 함수에 넘기거나 저장할 때 8개를 모두 적어야 한다. 비트로 담으면 1바이트에 모두 들어가고 \`open(name, READ | WRITE)\`처럼 한 번에 넘길 수 있으며, 여러 개를 한 번에 확인하거나 끌 수 있다. 대신 \`|=\`와 \`&= ~\`를 정확히 써야 한다.

여러 설정을 묶어 넘기거나 저장할 때, 파일 형식과 하드웨어처럼 비트의 자리가 정해져 있을 때, 같은 자료가 아주 많아 크기가 중요할 때 비트로 담는다.
`,
      keyPoints: [
        "변수로 두면 읽기 쉽다는 점을 썼다.",
        "비트로 담으면 작고 한 번에 넘길 수 있다는 점을 썼다.",
        "비트로 담기에 알맞은 경우를 하나 이상 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`#define AREA(w, h) w * h`일 때 `AREA(2 + 1, 4)`의 값은?",
      choices: ["12", "6", "컴파일 오류", "9"],
      answer: 1,
      explanation: "`2 + 1 * 4`로 바뀌어 6이다. `((w) * (h))`로 적어야 12가 된다. 매크로는 값을 계산해 넘기지 않으므로 함수와 결과가 다르다.",
    },
    {
      key: "c2",
      question: "`flags`에서 `BOLD` 비트만 끄는 문장은?",
      choices: ["`flags &= ~BOLD;`", "`flags -= BOLD;`", "`flags &= BOLD;`", "`flags ^= ~BOLD;`"],
      answer: 0,
      explanation: "`~BOLD`는 그 자리만 0이라 나머지를 지킨다. 빼기는 이미 꺼져 있을 때 다른 비트를 망가뜨리고, `&= BOLD`는 거꾸로 BOLD만 남긴다.",
    },
    {
      key: "c3",
      question: "`uint32_t v = 0xABCD12;`에서 가운데 묶음 `0xCD`를 꺼내는 식은?",
      choices: ["`v >> 16 & 0xFF`", "`v & 0xFF00`", "`v << 8 & 0xFF`", "`v >> 8 & 0xFF`"],
      answer: 3,
      explanation: "오른쪽으로 8칸 옮기면 0xABCD가 되고 아래 8비트가 0xCD다. `v & 0xFF00`은 자리가 그대로 남아 0xCD00이 된다. 16칸을 옮기면 0xAB가 나온다.",
    },
    {
      key: "c4",
      question: "`gcc -DDEBUG app.c`가 하는 일은?",
      choices: [
        "디버거를 실행한다.",
        "오류가 있는 줄을 지운다.",
        "`#define DEBUG`를 코드의 맨 앞에 적은 것처럼 컴파일한다.",
        "`DEBUG`라는 이름의 함수를 부른다.",
      ],
      answer: 2,
      explanation: "코드를 고치지 않고도 `#ifdef DEBUG` 안의 코드를 넣거나 뺄 수 있다. 디버거가 쓰는 정보를 넣는 옵션은 `-g`다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · C 전처리기 참조",
      url: "https://learn.microsoft.com/ko-kr/cpp/preprocessor/preprocessor",
      note: "#define과 조건 컴파일",
    },
    {
      title: "Microsoft Learn · C 비트 연산자",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/c-bitwise-operators",
      note: "&, |, ^의 정의와 예",
    },
    {
      title: "Beej's Guide to C Programming · Bitwise Operations (영문)",
      url: "https://beej.us/guide/bgc/html/split/bitwise-operations.html",
      note: "비트 연산과 시프트 (영문)",
    },
  ],
});
