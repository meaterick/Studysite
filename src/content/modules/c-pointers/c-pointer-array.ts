import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-pointer-array";

export default defineLesson({
  id: "c-pointer-array",
  title: "포인터와 배열",
  tier: "core",
  requires: ["c-address-pointer", "c-strings"],
  goal: "포인터에 정수를 더해 배열과 문자열을 훑고, 배열과 포인터가 같은 점과 다른 점을 구별한다.",
  why: "C의 문자열 함수는 찾은 자리를 포인터로 돌려주고, 배열을 받는 함수는 실제로 포인터를 받는다. 덧셈 한 번에 몇 바이트를 움직이는지 알아야 끝을 넘지 않는다.",
  body: md`
### 배열 이름은 첫 칸의 주소로 바뀐다

식 안에서 배열 이름을 쓰면 대부분 **첫 번째 칸의 주소**로 바뀐다. 포인터에 정수 \`i\`를 더하면 \`i\`바이트가 아니라 **\`i\`칸** 뒤의 주소가 된다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int a[4] = {10, 20, 30, 40};
    int *p = a;                               // &a[0]과 같다
    printf("%d %d\n", *p, *(p + 2));          // a[0]과 a[2]
    printf("%d %d\n", p[1], a[1]);            // 포인터에도 대괄호를 쓸 수 있다
    p++;                                      // 다음 칸으로 옮긴다
    printf("%d, 처음에서 %d칸\n", *p, (int)(p - a));
    return 0;
}
\`\`\`

\`\`\`output
10 30
20 20
20, 처음에서 1칸
\`\`\`

| 식 | 같은 뜻 | 값의 예 |
| --- | --- | --- |
| \`a[i]\` | \`*(a + i)\` | \`a[2]\` = 30 |
| \`&a[i]\` | \`a + i\` | 2번 칸의 주소 |
| \`p - a\` | 두 자리 사이의 칸 수 | 1 |

\`int\`가 4바이트이면 \`p + 1\`은 주소가 4 커지고, \`double *\`이면 8 커진다. 포인터의 자료형이 한 칸의 크기를 정한다.

### 시작과 끝으로 범위를 나타낸다

배열의 마지막 칸 **다음 자리**를 가리키는 포인터를 끝으로 삼으면, 칸 수를 세지 않고 돌 수 있다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int a[4] = {10, 20, 30, 40};
    int sum = 0;
    const int *end = a + 4;                   // 마지막 칸 다음의 자리
    for (const int *p = a; p < end; p++) {
        sum += *p;
    }
    printf("%d\n", sum);
    return 0;
}
\`\`\`

\`\`\`output
100
\`\`\`

\`end\`는 비교에만 쓴다. 그 자리에는 값이 없으므로 \`*end\`는 배열을 벗어난 접근이다. 끝 다음보다 더 먼 자리나 배열의 앞은 주소를 만드는 것부터 허용되지 않는다.

### 문자열에서 자리를 옮긴다

\`strchr\`와 \`strstr\`는 찾은 자리를 돌려준다. 그 자리부터 끝 표시까지도 하나의 문자열이므로 바로 출력하거나 다시 검색할 수 있다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char mail[] = "mina@example.com";
    char *at = strchr(mail, '@');
    if (at != NULL) {
        printf("%s\n", at + 1);               // @ 다음부터
        printf("%d글자\n", (int)(at - mail)); // @ 앞의 길이
        *at = '\0';                           // 여기서 끊는다
        printf("%s\n", mail);
    }
    return 0;
}
\`\`\`

\`\`\`output
example.com
4글자
mina
\`\`\`

### 배열과 포인터는 다르다

| | \`int a[10]\` | \`int *p\` |
| --- | --- | --- |
| 차지하는 자리 | \`int\` 열 칸 | 주소 하나 |
| \`sizeof\` | 40 | 이 사이트에서는 4, 64비트 컴퓨터에서는 8 |
| \`= \`로 바꾸기 | 할 수 없다. | 다른 곳을 가리키게 할 수 있다. |

함수의 매개변수에 적은 \`int values[]\`는 배열이 아니라 \`int *values\`와 **같은 선언**이다. [[lesson:c-arrays]]에서 함수 안의 \`sizeof(values)\`가 배열의 크기를 알려 주지 않고, 함수가 바꾼 값이 원래 배열에 남은 까닭이 이것이다.

:::warn 흔한 오해: 주소가 4바이트 단위이니 p + 4가 다음 칸이다
컴파일러가 칸의 크기를 곱해 준다. 다음 칸은 언제나 \`p + 1\`이다. \`p + 4\`는 네 칸 뒤, 곧 16바이트 뒤다.
:::

:::info *p++은 읽고 나서 옮긴다
\`*p++\`은 지금 자리의 값을 내고, 그다음 \`p\`를 한 칸 옮긴다. \`(*p)++\`은 자리는 그대로 두고 **값**을 1 늘린다. 헷갈리면 두 문장으로 나누어 쓴다.
:::
`,
  exercises,
  experiment: {
    title: "자료형에 따라 달라지는 덧셈",
    diagram: "c-pointer-arithmetic",
    instructions: md`
1. 자료형을 \`int\`로 두고 \`i\`를 0에서 4까지 옮기며 \`p + i\`의 주소가 얼마씩 커지는지 적으십시오.
2. \`char\`와 \`double\`로 바꾸어 같은 \`i\`에서 주소가 어떻게 달라지는지 비교하십시오.
3. \`i\`를 5와 6, −1로 옮겨 읽을 수 있는 자리와 없는 자리를 확인하십시오.
`,
    expected: md`
- 한 칸 옮길 때 \`char\`는 1, \`int\`는 4, \`double\`은 8만큼 주소가 커진다. 가리키는 칸의 번호는 자료형과 관계없이 \`i\`다.
- 다섯 칸짜리 배열에서 \`p + 5\`는 끝을 나타내는 자리라 주소만 쓸 수 있고 값은 읽을 수 없다. \`p + 6\`과 \`p - 1\`은 주소를 만드는 것도 허용되지 않는다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 글을 줄바꿈까지 그대로 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int a[5] = {1, 3, 5, 7, 9};
    int *p = a + 1;
    int *q = a + 4;
    printf("%d %d\n", *(p + 2), p[-1]);
    printf("%d\n", (int)(q - p));
    return 0;
}
`,
      expected: "7 1\n3",
      explanation: "`p`는 1번 칸을 가리킨다. `p + 2`는 3번 칸(7), `p[-1]`은 0번 칸(1)이다. 음수 번호도 배열 안이면 쓸 수 있다. 두 포인터의 차는 바이트가 아니라 칸 수이므로 3이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`strchr(path, '/')`가 돌려준 포인터를 확인하지 않고 `+ 1` 하면 생기는 문제를 설명하고, `/` 다음의 글을 출력하는 코드를 쓰라. `/`가 없으면 전체를 출력한다.",
      answer: md`
\`/\`가 없으면 \`strchr\`가 \`NULL\`을 돌려준다. \`NULL\`에 1을 더한 주소에는 글이 없으므로, 그 자리를 읽으면 프로그램이 멈추거나 엉뚱한 값을 읽는다.

\`\`\`c
const char *slash = strchr(path, '/');
printf("%s\n", slash == NULL ? path : slash + 1);
\`\`\`
`,
      keyPoints: [
        "없으면 NULL을 돌려준다고 썼다.",
        "NULL에 더한 자리는 읽을 수 없다고 썼다.",
        "NULL인지 확인하고 두 경우를 나누었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`int a[6]; int *p = a;`일 때 `*(p + 3)`과 같은 것은?",
      choices: ["`a[2]`", "`&a[3]`", "`a + 3`", "`a[3]`"],
      answer: 3,
      explanation: "`a[i]`는 `*(a + i)`와 같은 뜻이다. `a + 3`과 `&a[3]`은 값이 아니라 그 칸의 주소다.",
    },
    {
      key: "c2",
      question: "`double d[4]; double *p = d;`에서 `d`가 1000번지에 있다면 `p + 2`의 주소는?",
      choices: ["1002", "1016", "1008", "1032"],
      answer: 1,
      explanation: "`double`은 8바이트이므로 두 칸은 16바이트다. 1002는 바이트 단위로 센 값이고, 1008은 한 칸 뒤, 1032는 배열의 끝이다.",
    },
    {
      key: "c3",
      question: "`int a[5];`에서 `a + 5`에 대한 설명으로 옳은 것은?",
      choices: [
        "주소로 비교할 수 있지만 `*(a + 5)`로 읽으면 안 된다.",
        "마지막 칸의 주소다.",
        "만들기만 해도 오류다.",
        "첫 번째 칸으로 돌아온다.",
      ],
      answer: 0,
      explanation: "마지막 칸 바로 다음 자리의 주소는 끝을 나타내는 데 쓰도록 허용된다. 마지막 칸은 `a + 4`다. 그보다 더 먼 `a + 6`은 주소를 만드는 것부터 허용되지 않는다.",
    },
    {
      key: "c4",
      question: "`void f(int values[])`에서 `sizeof(values)`가 배열의 크기가 아닌 까닭은?",
      choices: [
        "배열을 복사하면서 크기가 줄기 때문이다.",
        "`sizeof`는 함수 안에서 쓸 수 없기 때문이다.",
        "매개변수의 `int values[]`는 `int *values`와 같은 선언이기 때문이다.",
        "크기를 `int values[10]`처럼 적지 않았기 때문이다.",
      ],
      answer: 2,
      explanation: "함수는 첫 칸의 주소만 받는다. `int values[10]`이라고 적어도 포인터로 바뀌므로 결과는 같다. 칸 수는 따로 넘겨받아야 한다.",
    },
    {
      key: "c5",
      question: "`char s[] = \"key=42\"; char *eq = strchr(s, '=');`일 때 `eq + 1`을 `%s`로 출력하면?",
      choices: ["`=42`", "`key`", "`2`", "`42`"],
      answer: 3,
      explanation: "`eq`는 `=`이 있는 자리이고, 한 칸 뒤부터 끝 표시까지가 `42`다. `eq`를 그대로 출력하면 `=42`가 나온다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 포인터 산술 연산",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/pointer-arithmetic",
      note: "포인터 덧셈과 뺄셈의 규칙",
    },
    {
      title: "Beej's Guide to C Programming · Pointers II (영문)",
      url: "https://beej.us/guide/bgc/html/split/pointers2.html",
      note: "포인터 산술과 배열과의 관계 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Arrays (영문)",
      url: "https://beej.us/guide/bgc/html/split/arrays.html",
      note: "배열이 포인터로 바뀌는 자리 (영문)",
    },
  ],
});
