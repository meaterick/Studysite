import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-variables-types";

export default defineLesson({
  id: "c-variables-types",
  title: "변수와 자료형",
  tier: "core",
  requires: ["c-compile-run"],
  goal: "값의 범위와 종류에 맞는 자료형으로 변수를 선언하고, 자료형에 맞는 서식으로 출력한다.",
  why: "C의 변수는 크기가 정해져 있다. 조회수를 `int`에 담으면 21억을 넘는 순간 음수가 되고, 서식을 잘못 고르면 맞는 값도 엉뚱하게 출력된다.",
  body: md`
### 선언하고 값을 넣는다

**변수**는 값을 담는 칸이다. C에서는 변수를 만들 때 이름 앞에 **자료형(type)**을 적는다. 이것을 **선언**이라고 한다. 자료형은 칸의 크기와 값을 읽는 방법을 정하며, 나중에 바꿀 수 없다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int count = 3;          // 정수를 담는 변수 count를 만들고 3을 넣는다
    printf("%d\n", count);

    count = 5;              // 같은 변수에 새 값을 넣는다
    count = count + 2;      // 오른쪽을 먼저 계산해 7을 넣는다
    printf("%d\n", count);
    return 0;
}
\`\`\`

\`\`\`output
3
7
\`\`\`

\`=\`는 양쪽이 같다는 뜻이 아니라 **오른쪽의 값을 왼쪽 변수에 넣으라**는 뜻이다. 처음 만들 때만 자료형을 적고, 그 뒤에는 이름만 쓴다.

이름에는 영문자, 숫자, 밑줄(\`_\`)을 쓸 수 있고 숫자로 시작할 수 없다. 대문자와 소문자는 다른 글자로 본다.

### 자료형마다 담을 수 있는 값이 다르다

\`\`\`c-run
#include <limits.h>
#include <stdio.h>

int main(void) {
    printf("char      %zu바이트\n", sizeof(char));
    printf("int       %zu바이트  %d ~ %d\n", sizeof(int), INT_MIN, INT_MAX);
    printf("long long %zu바이트  최댓값 %lld\n", sizeof(long long), LLONG_MAX);
    printf("float     %zu바이트\n", sizeof(float));
    printf("double    %zu바이트\n", sizeof(double));
    return 0;
}
\`\`\`

\`\`\`output
char      1바이트
int       4바이트  -2147483648 ~ 2147483647
long long 8바이트  최댓값 9223372036854775807
float     4바이트
double    8바이트
\`\`\`

\`sizeof\`는 자료형이나 변수가 차지하는 바이트 수를 알려 준다. 1바이트는 8비트다.

| 자료형 | 담는 값 | 쓰는 곳 |
| --- | --- | --- |
| \`int\` | 약 −21억 ~ 21억의 정수 | 개수, 번호, 나이 |
| \`long long\` | 약 −922경 ~ 922경의 정수 | 조회수, 파일 크기, 세계 인구 |
| \`double\` | 소수점이 있는 수, 유효 숫자 약 15자리 | 평균, 비율, 측정값 |
| \`float\` | 소수점이 있는 수, 유효 숫자 약 7자리 | 메모리를 아껴야 하는 많은 값 |
| \`char\` | 글자 하나(1바이트) | \`'A'\`, \`'\n'\` |
| \`bool\` | \`true\`, \`false\` | 참·거짓. \`<stdbool.h>\`가 필요하다. |

\`long\`의 크기는 환경마다 다르다. 이 사이트와 64비트 윈도우에서는 4바이트, 64비트 리눅스와 맥에서는 8바이트다. 큰 정수가 필요하면 어디서나 8바이트인 \`long long\`을 쓴다.

### 서식은 자료형에 맞춘다

\`printf\`는 따옴표 안의 \`%\` 자리에 뒤에 적은 값을 차례로 넣는다. \`printf\`는 넘겨받은 값의 자료형을 알 수 없으므로, 서식으로 알려 주어야 한다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int number = 7;
    long long people = 8100000000;
    double price = 12.5;
    char grade = 'A';
    char name[] = "Mina";       // 글자를 이어 담은 문자열

    printf("%d %lld %.2f %c %s\n", number, people, price, grade, name);
    printf("[%5d] [%-5d] [%05d]\n", number, number, number);
    printf("[%8.2f] [%-6s]\n", price, name);
    return 0;
}
\`\`\`

\`\`\`output
7 8100000000 12.50 A Mina
[    7] [7    ] [00007]
[   12.50] [Mina  ]
\`\`\`

| 서식 | 값 | 서식 | 뜻 |
| --- | --- | --- | --- |
| \`%d\` | \`int\` | \`%5d\` | 다섯 칸을 차지하고 오른쪽에 맞춘다. |
| \`%lld\` | \`long long\` | \`%-5d\` | 다섯 칸을 차지하고 왼쪽에 맞춘다. |
| \`%f\` | \`double\` | \`%05d\` | 다섯 칸이 되도록 앞을 0으로 채운다. |
| \`%c\` | 글자 하나 | \`%.2f\` | 소수점 아래 두 자리까지 반올림해 적는다. |
| \`%s\` | 문자열 | \`%8.2f\` | 여덟 칸에 소수점 아래 두 자리로 적는다. |

칸 수는 바이트로 센다. 한글은 한 글자가 3바이트라서 \`%-6s\`로 맞추면 영문과 줄이 어긋난다.

### 컴파일러가 알려 주는 어긋남

자료형이 담을 수 없는 값을 넣거나 서식이 맞지 않으면 **경고**가 나온다. 경고가 있어도 프로그램은 실행되지만 결과는 틀린다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int people = 8100000000;
    double ratio = 0.25;
    printf("%d\n", people);
    printf("%d\n", ratio);
    return 0;
}
\`\`\`

\`\`\`output
경고 · 7번째 줄: 서식과 넘긴 값의 자료형이 다릅니다(서식 int, 넘긴 값 double).
    printf("%d\n", ratio);
            ~~     ^~~~~
    format specifies type 'int' but the argument has type 'double'
경고 · 4번째 줄: int에 들어가지 않는 값이라 바뀌어 저장됩니다(8100000000 → -489934592).
    int people = 8100000000;
        ~~~~~~   ^~~~~~~~~~
    implicit conversion from 'long long' to 'int' changes value from 8100000000 to -489934592
-489934592
0
\`\`\`

첫 경고는 서식을 \`%f\`로, 둘째 경고는 자료형을 \`long long\`으로 고치라는 뜻이다.

### 글자는 작은 정수다

\`char\`에는 글자의 번호가 들어 있다. \`'A'\`는 65번이고 \`'B'\`는 그다음인 66번이다. 그래서 글자에 1을 더하면 다음 글자가 되고, 숫자 글자에서 \`'0'\`을 빼면 수가 된다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    char letter = 'A';
    printf("%c %d\n", letter, letter);
    printf("%c %d\n", letter + 1, letter + 1);
    printf("%d %d\n", '0', '7' - '0');
    return 0;
}
\`\`\`

\`\`\`output
A 65
B 66
48 7
\`\`\`

작은따옴표 \`'A'\`는 글자 하나, 큰따옴표 \`"A"\`는 문자열이다. 문자열은 [[lesson:c-strings]]에서 다룬다.

### 바뀌지 않을 값에는 const를 붙인다

\`const double TAX = 0.1;\`처럼 적으면 이 변수에 다른 값을 넣는 코드는 컴파일되지 않는다. 세율처럼 정해진 값에 이름을 붙여 두면, 뜻이 드러나고 실수로 바꾸는 일도 막는다.

:::warn 흔한 오해: double은 소수를 정확히 담는다
\`double\`은 2진수로 값을 담으므로 0.1이나 0.2를 정확히 담지 못한다. \`0.1 + 0.2\`를 \`%.2f\`로 적으면 0.30이지만, \`%.17f\`로 적으면 0.30000000000000004다. 그래서 두 실수가 같은지 \`==\`로 비교하지 않고, 돈은 원이나 센트 단위의 정수로 계산한다.
:::

:::warn 흔한 오해: 값을 넣지 않은 변수는 0이다
함수 안에서 \`int total;\`로 선언만 하면 0이 아니라 **정해지지 않은 값**이 들어 있다. 선언할 때 처음 값을 함께 적는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 빈칸까지 그대로 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int n = 42;
    double ratio = 2.0 / 3;
    printf("[%4d][%-4d][%.3f]\n", n, n, ratio);
    return 0;
}
`,
      expected: "[  42][42  ][0.667]",
      explanation: "`%4d`는 네 칸의 오른쪽에, `%-4d`는 왼쪽에 맞추므로 42의 앞과 뒤에 빈칸이 두 개씩 붙는다. `2.0 / 3`은 0.6666…이고 소수점 아래 세 자리로 반올림해 0.667이 된다.",
    },
    {
      key: "p2",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    char c = 'C';
    c = c + 2;
    int digit = '9' - '4';
    printf("%c %d\n", c, digit);
    return 0;
}
`,
      expected: "E 5",
      explanation: "글자는 번호로 저장되므로 C에 2를 더하면 E가 된다. 숫자 글자의 번호는 차례로 이어져 있어 `'9' - '4'`는 5다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "동영상 사이트의 조회수를 `int`로 저장했다. 어떤 문제가 생기는지, 어떤 자료형으로 바꿔야 하는지, 출력하는 코드는 무엇을 함께 고쳐야 하는지 쓰라.",
      answer: md`
\`int\`는 4바이트이고 최댓값이 2,147,483,647이다. 조회수가 이 값을 넘으면 담을 수 없어 잘못된 값이 저장된다. 8바이트인 \`long long\`으로 바꾸면 약 922경까지 담을 수 있다. 출력할 때는 서식도 \`%d\`에서 \`%lld\`로 바꾸어야 한다. 서식을 그대로 두면 \`printf\`가 값을 4바이트로 읽어 틀린 값을 출력한다.
`,
      keyPoints: [
        "int의 최댓값이 약 21억이라 더 큰 값을 담을 수 없다고 썼다.",
        "long long처럼 더 큰 정수형으로 바꾼다고 썼다.",
        "printf의 서식도 %lld로 바꾼다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "세계 인구 81억을 저장하려고 한다. 알맞은 선언은?",
      choices: ["`int people = 8100000000;`", "`char people = 8100000000;`", "`float people = 8100000000;`", "`long long people = 8100000000;`"],
      answer: 3,
      explanation: "81억은 `int`의 최댓값인 약 21억보다 크므로 `long long`이 필요하다. `char`는 1바이트라 더 작다. `float`는 유효 숫자가 약 7자리라서 한 명 단위까지 정확하게 담지 못한다.",
    },
    {
      key: "c2",
      question: "`double temp = 21.5;`를 `21.5`로 출력하는 코드는?",
      choices: ["`printf(\"%d\\n\", temp);`", "`printf(\"%.1f\\n\", temp);`", "`printf(\"%lld\\n\", temp);`", "`printf(\"temp\\n\");`"],
      answer: 1,
      explanation: "`double`은 `%f`로 출력하고, `.1`은 소수점 아래 한 자리까지 적으라는 뜻이다. `%d`와 `%lld`는 정수용이라 엉뚱한 값이 나온다. 따옴표 안에 변수 이름을 적으면 이름이 그대로 출력된다.",
    },
    {
      key: "c3",
      question: "`printf(\"%05d\", 42);`의 출력은?",
      choices: ["`42000`", "`   42`", "`00042`", "`42.00`"],
      answer: 2,
      explanation: "`%05d`는 다섯 칸이 되도록 앞을 0으로 채운다. 빈칸으로 채우는 것은 `%5d`다. 값 자체가 바뀌는 것이 아니라 출력하는 모양만 달라진다.",
    },
    {
      key: "c4",
      question: "`'7'`과 `7`의 차이로 옳은 것은?",
      choices: [
        "둘은 같은 값이고 적는 방법만 다르다.",
        "`'7'`은 글자의 번호 55이고, `7`은 수 7이다.",
        "`'7'`은 문자열이라 계산할 수 없다.",
        "`7`은 `char`에 넣을 수 없다.",
      ],
      answer: 1,
      explanation: "작은따옴표로 적은 글자는 그 글자의 번호를 나타내는 정수다. 숫자 글자는 48번 `'0'`부터 이어지므로 `'7'`은 55다. 정수이므로 계산할 수 있고, `'7' - '0'`은 7이다. 문자열은 큰따옴표로 적는다.",
    },
    {
      key: "c5",
      question: "`if (0.1 + 0.2 == 0.3)`의 조건이 거짓이 되는 까닭은?",
      choices: [
        "`double`이 0.1, 0.2, 0.3을 2진수로 정확히 담지 못해 끝자리가 달라지기 때문이다.",
        "`==`가 실수를 비교할 때는 언제나 거짓이기 때문이다.",
        "0.1과 0.2가 `int`로 바뀌어 0이 되기 때문이다.",
        "`+`가 `==`보다 나중에 계산되기 때문이다.",
      ],
      answer: 0,
      explanation: "2진수로는 0.1을 끝까지 적을 수 없어 가까운 값으로 저장하고, 더한 결과의 마지막 자리가 0.3을 저장한 값과 달라진다. 0.5처럼 정확히 담기는 값은 `==`로 비교해도 참이 된다. 정수로 바뀌는 일은 없고, `+`는 `==`보다 먼저 계산된다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 기본 형식의 저장소",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/storage-of-basic-types",
      note: "자료형마다 차지하는 바이트 수",
    },
    {
      title: "Microsoft Learn · printf의 형식 사양",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/format-specification-syntax-printf-and-wprintf-functions",
      note: "폭, 정밀도, 자료형 글자의 전체 목록",
    },
    {
      title: "What Every Computer Scientist Should Know About Floating-Point Arithmetic (영문)",
      url: "https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html",
      note: "실수를 2진수로 담을 때 생기는 오차 (영문, 심화)",
    },
  ],
});
