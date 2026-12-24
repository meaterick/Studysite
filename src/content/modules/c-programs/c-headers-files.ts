import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-headers-files";

export default defineLesson({
  id: "c-headers-files",
  title: "여러 파일과 헤더",
  tier: "core",
  requires: ["c-structs", "c-functions-scope"],
  goal: "프로그램을 헤더와 소스 파일로 나누고, 헤더에 둘 것과 감출 것을 구분하며, 연결 오류의 원인을 찾는다.",
  why: "수천 줄이 한 파일에 있으면 고칠 곳을 찾기 어렵고, 한 줄만 바꾸어도 모두 다시 컴파일해야 한다. 기능마다 파일을 나누면 각각 따로 읽고 시험하고 다시 쓸 수 있다. 라이브러리를 쓰는 일도 남이 나누어 둔 파일을 쓰는 일이다.",
  body: md`
### 헤더에는 약속만 적는다

기능 하나를 두 파일로 나눈다. **헤더**(\`.h\`)에는 다른 파일이 알아야 할 선언을, **소스 파일**(\`.c\`)에는 실제 내용을 적는다. 이 사이트에서는 \`// ===== 파일 이름 =====\` 줄로 파일을 나누어 적는다.

\`\`\`c-run
// ===== counter.h =====
#ifndef COUNTER_H
#define COUNTER_H

void counter_add(int n);      // 선언: 이름, 매개변수, 반환형
int counter_value(void);

#endif

// ===== counter.c =====
#include "counter.h"

static int total = 0;         // 이 파일에서만 보인다

void counter_add(int n) {
    total += n;
}

int counter_value(void) {
    return total;
}

// ===== main.c =====
#include <stdio.h>
#include "counter.h"

int main(void) {
    counter_add(3);
    counter_add(4);
    printf("%d\n", counter_value());
    return 0;
}
\`\`\`

\`\`\`output
7
\`\`\`

직접 만든 헤더는 큰따옴표로, 표준 라이브러리의 헤더는 꺾쇠로 포함한다. \`counter.c\`도 자기 헤더를 포함해야 선언과 정의가 다를 때 컴파일러가 알려 준다.

[[diagram:c-build-files]]

자기 컴퓨터에서는 다음처럼 만든다.

\`\`\`text
gcc -c main.c                    main.o를 만든다
gcc -c counter.c                 counter.o를 만든다
gcc main.o counter.o -o app      둘을 이어 app을 만든다
gcc main.c counter.c -o app      위의 세 단계를 한 번에 한다
\`\`\`

파일이 많아지면 바뀐 파일만 다시 컴파일하도록 Make나 CMake 같은 도구에 맡긴다.

### 무엇을 어디에 둘까

| 헤더(.h) | 소스 파일(.c) |
| --- | --- |
| 함수의 선언 | 함수의 정의(본문) |
| 여러 파일이 쓰는 \`struct\`, \`enum\`, \`typedef\` | 이 파일만 쓰는 자료형 |
| \`#define\`으로 만든 공개 상수 | \`static\` 변수와 \`static\` 함수 |
| 쓰는 방법을 적은 주석 | 어떻게 동작하는지 적은 주석 |

\`static\`을 붙인 함수와 전역 변수는 다른 파일에서 볼 수 없다. 감출 수 있는 것은 모두 감춘다. 다른 파일이 쓰지 않는 것이 확실하면 마음 놓고 고칠 수 있다.

### 가드가 필요한 까닭

\`#include\`는 헤더의 글을 그 자리에 그대로 붙인다. \`shape.h\`가 \`point.h\`를 포함하고 \`main.c\`가 둘 다 포함하면 \`point.h\`의 내용이 두 번 들어와 구조체를 두 번 정의하게 된다. \`#ifndef\`로 시작하는 세 줄(**인클루드 가드**)은 두 번째부터 내용을 건너뛴다. 이름은 파일 이름을 대문자로 바꾸어 짓는다.

### 정의를 헤더에 두면

\`\`\`c-run
// ===== util.h =====
#ifndef UTIL_H
#define UTIL_H
int twice(int n) { return n * 2; }      // 선언이 아니라 정의다
#endif

// ===== area.c =====
#include "util.h"
int perimeter(int w, int h) { return twice(w + h); }

// ===== main.c =====
#include <stdio.h>
#include "util.h"

int main(void) {
    printf("%d\n", twice(3));
    return 0;
}
\`\`\`

\`\`\`output
연결 단계: 'twice'의 정의가 두 파일에 있습니다. 정의는 .c 파일 하나에만 두고 헤더에는 선언만 적으십시오.
    duplicate symbol: twice
\`\`\`

가드는 **한 파일 안에서** 두 번 들어오는 것만 막는다. \`area.c\`와 \`main.c\`는 따로 컴파일되므로 저마다 \`twice\`를 하나씩 갖게 되고, 이어 붙일 때 겹친다. 헤더에는 \`int twice(int n);\`만 두고 정의는 \`util.c\`로 옮긴다.

:::warn 흔한 오해: #include "counter.h"가 counter.c를 연결해 준다
헤더는 선언을 붙여 넣을 뿐이다. \`counter.c\`를 함께 컴파일하고 연결하지 않으면 "정의가 없다"는 오류가 난다. 직접 만든 파일이든 라이브러리든 마찬가지다.
:::

:::warn 흔한 오해: 모든 전역 변수를 헤더에 적어 함께 쓴다
어느 파일이 언제 바꾸었는지 알기 어려워진다. 변수는 \`static\`으로 감추고 함수를 거쳐 읽고 쓰게 한다. 꼭 함께 써야 하면 헤더에는 \`extern int total;\`로 선언만 하고 정의는 한 파일에만 둔다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "두 소스 파일에 이름이 같은 `static` 변수가 있습니다. 출력되는 한 줄을 적으십시오.",
      code: c`
// ===== a.h =====
int next_a(void);

// ===== a.c =====
#include "a.h"
static int count = 10;
int next_a(void) { return ++count; }

// ===== main.c =====
#include <stdio.h>
#include "a.h"

static int count = 0;

int main(void) {
    int first = next_a();
    int second = next_a();
    count++;
    printf("%d %d %d\n", first, second, count);
    return 0;
}
`,
      expected: "11 12 1",
      explanation: "`static`을 붙인 전역 변수는 파일마다 따로 있다. `next_a`는 `a.c`의 `count`를 11, 12로 늘리고, `main`의 `count++`는 `main.c`의 `count`만 1로 바꾼다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "“선언만 있고 정의가 없는 오류”와 “정의가 두 개인 오류”가 각각 어느 단계에서 나는지, 그리고 자주 생기는 원인을 하나씩 쓰라.",
      answer: md`
두 오류 모두 **연결 단계**에서 난다. 컴파일은 파일마다 따로 하므로 다른 파일에 정의가 있는지, 몇 개인지 알 수 없다.

정의가 없는 오류는 헤더만 포함하고 그 기능의 \`.c\` 파일을 함께 컴파일하지 않았거나, 이름을 다르게 적었을 때 생긴다. 정의가 두 개인 오류는 함수의 본문이나 전역 변수의 정의를 헤더에 적고 여러 파일에서 포함했을 때 생긴다.
`,
      keyPoints: [
        "두 오류 모두 연결 단계에서 난다고 썼다.",
        "정의가 없는 오류의 원인으로 소스 파일을 빠뜨린 경우를 썼다.",
        "정의가 두 개인 오류의 원인으로 헤더에 정의를 둔 경우를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "헤더에 두면 안 되는 것은?",
      choices: ["`int area(int w, int h);`", "`int area(int w, int h) { return w * h; }`", "`typedef struct { int w, h; } Size;`", "`#define MAX_SIZE 100`"],
      answer: 1,
      explanation: "본문이 있는 정의를 두면 헤더를 포함한 파일마다 정의가 생겨 연결할 때 겹친다. 선언, 자료형, 상수는 여러 파일에 들어가도 된다.",
    },
    {
      key: "c2",
      question: "인클루드 가드가 막는 것은?",
      choices: [
        "두 소스 파일이 같은 헤더를 포함하는 것",
        "헤더에 적은 함수의 정의가 겹치는 것",
        "다른 파일이 헤더를 고치는 것",
        "한 소스 파일에 같은 헤더의 내용이 두 번 들어오는 것",
      ],
      answer: 3,
      explanation: "소스 파일을 하나 컴파일하는 동안 두 번째부터 내용을 건너뛴다. 소스 파일마다 처음부터 다시 시작하므로, 여러 파일에서 포함하는 것은 막지 않는다.",
    },
    {
      key: "c3",
      question: "`counter.c`의 `static int total`을 `main.c`에서 읽으려고 `extern int total;`을 적었다. 결과는?",
      choices: [
        "연결할 때 `total`의 정의가 없다는 오류가 난다.",
        "값을 읽을 수 있다.",
        "0이 나온다.",
        "`counter.c`를 컴파일할 때 오류가 난다.",
      ],
      answer: 0,
      explanation: "`static`을 붙이면 이름이 파일 밖으로 나가지 않는다. `extern`은 어딘가에 있다고 약속할 뿐이어서 `main.c`는 컴파일되지만 연결할 때 찾지 못한다.",
    },
    {
      key: "c4",
      question: "`counter.c`의 한 함수 본문만 고쳤다. 다시 해야 하는 일은?",
      choices: [
        "모든 파일을 다시 컴파일한다.",
        "헤더를 다시 컴파일한다.",
        "`counter.c`를 컴파일하고 다시 연결한다.",
        "연결만 다시 한다.",
      ],
      answer: 2,
      explanation: "다른 파일의 `.o`는 그대로 쓸 수 있다. 헤더를 고쳤다면 그 헤더를 포함한 모든 `.c`를 다시 컴파일해야 한다. 헤더는 따로 컴파일하지 않는다.",
    },
    {
      key: "c5",
      question: "`counter.c`가 자기 헤더 `counter.h`를 포함하는 까닭은?",
      choices: [
        "포함하지 않으면 다른 파일이 쓸 수 없어서",
        "선언과 정의가 서로 다르면 컴파일러가 알려 주어서",
        "실행 속도가 빨라져서",
        "`static` 변수를 쓰려면 필요해서",
      ],
      answer: 1,
      explanation: "헤더에는 `int`, 소스에는 `long`을 돌려준다고 적으면 바로 오류가 난다. 포함하지 않으면 각각 컴파일되어 실행할 때 엉뚱한 값이 나올 수 있다.",
    },
  ],
  references: [
    {
      title: "Beej's Guide to C Programming · Multifile Projects (영문)",
      url: "https://beej.us/guide/bgc/html/split/multifile-projects.html",
      note: "헤더, 가드, static과 extern (영문)",
    },
    {
      title: "Microsoft Learn · C 전처리기 참조",
      url: "https://learn.microsoft.com/ko-kr/cpp/preprocessor/preprocessor",
      note: "#include와 #ifndef의 동작",
    },
    {
      title: "GCC · Overall Options (영문)",
      url: "https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html",
      note: "-c와 -o로 단계를 나누어 컴파일하기 (영문)",
    },
  ],
});
