import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-headers-files";

export default defineLesson({
  id: "c-headers-files",
  title: "여러 파일과 헤더",
  tier: "core",
  requires: ["c-structs", "c-functions-scope"],
  goal: "프로그램을 헤더 파일과 소스 파일로 나누어 작성하고, 헤더에 작성할 내용과 소스 파일에만 둘 내용을 구분한다. 정의가 없거나 두 개일 때 생기는 링크 오류의 원인을 찾아 고친다.",
  why: "코드 수천 줄이 파일 하나에 있으면 고칠 곳을 찾기 어렵고, 한 줄만 바꾸어도 전체를 다시 컴파일해야 한다. 기능마다 파일을 나누면 필요한 파일만 읽고 고칠 수 있고, 다른 프로그램에서도 그 파일을 가져다 쓸 수 있다. `printf`를 쓸 때 첫 줄에 작성한 `#include <stdio.h>`도 다른 파일의 내용을 가져오는 코드였다. 이 레슨에서는 그런 파일을 직접 만든다.",
  body: md`
### 선언과 정의

함수를 다른 파일로 옮기면, 그 함수를 호출하는 파일을 컴파일할 때 컴파일러가 함수의 매개변수와 반환형(반환값의 자료형)을 알 수 없다. 그래서 함수의 본문은 한 파일에만 두고, 호출하는 파일에는 함수의 이름, 매개변수, 반환형만 작성한다. 두 가지를 구분하는 용어가 선언과 정의다.

- **선언(declaration)**: 함수나 변수의 이름과 자료형을 컴파일러에 알리는 문장. 함수 원형이 함수의 선언이다.
- **정의(definition)**: 함수가 실행할 본문을 작성하거나, 변수를 저장할 메모리를 마련하는 코드.

| | 선언 | 정의 |
| --- | --- | --- |
| 함수의 예 | \`int twice(int n);\` | \`int twice(int n) { return n * 2; }\` |
| 담고 있는 내용 | 이름, 매개변수, 반환형 | 실행할 본문까지 모두 |
| 작성할 수 있는 횟수 | 여러 파일에 여러 번 | 프로그램 전체에서 한 번 |

### 헤더 파일과 소스 파일

여러 파일이 같은 함수를 호출하면 파일마다 같은 선언이 필요하다. 이 선언을 한곳에 모아 둔 파일이 **헤더 파일(header file)**이며, 이름이 \`.h\`로 끝난다. 함수의 정의는 이름이 \`.c\`로 끝나는 **소스 파일(source file)**에 작성한다.

다음 프로그램은 수를 더해 합계를 저장하는 기능을 \`counter.h\`와 \`counter.c\`로 나누고, \`main.c\`에서 사용한다. 이 사이트에서는 \`// ===== 파일 이름 =====\` 줄로 파일을 구분한다. \`main.c\`에 두 함수의 본문이 없는데도 호출할 수 있는지 확인한다.

\`\`\`c-run
// ===== counter.h =====
#ifndef COUNTER_H
#define COUNTER_H

void counter_add(int n);      // 선언: 본문이 없고 세미콜론으로 끝난다
int counter_value(void);

#endif

// ===== counter.c =====
#include "counter.h"

static int total = 0;         // 이 파일에서만 사용할 수 있는 변수

void counter_add(int n) {     // 정의: 본문이 있다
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

\`counter_add(3)\`과 \`counter_add(4)\`는 \`counter.c\`의 \`total\`에 3과 4를 더했다. \`counter_value()\`는 그 합계 7을 반환했다. \`main.c\`는 \`counter.h\`에서 두 함수의 선언을 가져왔으므로 본문이 없어도 컴파일된다. \`#ifndef\`, \`#define\`, \`#endif\`와 \`static\`은 아래에서 설명한다.

\`#include\`는 지정한 파일의 내용을 그 위치에 그대로 복사하는 전처리 지시문이다. 전처리 지시문은 \`#\`으로 시작하는 줄이며, 컴파일하기 전에 처리된다. 직접 만든 헤더의 이름은 큰따옴표(\`"counter.h"\`)로, 표준 라이브러리의 헤더 이름은 꺾쇠(\`<stdio.h>\`)로 묶는다.

\`counter.c\`도 자신의 헤더를 포함한다. 그러면 컴파일러가 선언과 정의를 함께 읽으므로, 매개변수나 반환형이 서로 다를 때 오류로 알려 준다.

### 파일마다 컴파일한 뒤 링크한다

컴파일러는 소스 파일을 하나씩 따로 컴파일해 파일마다 기계어를 만든다. 이 기계어를 저장한 파일을 **목적 파일(object file)**이라 하며, 이름이 \`.o\`로 끝난다. 그다음 **링커(linker)**라는 프로그램이 목적 파일들을 연결해 실행 파일 하나를 만든다. 이 작업이 링크다.

다음 그림에서 소스 파일이 각각 컴파일된 뒤 하나로 연결되는 순서를 확인한다.

[[diagram:c-build-files]]

자신의 컴퓨터에서는 터미널에 다음 명령을 입력한다. 왼쪽이 명령이고 오른쪽은 설명이다.

\`\`\`text
gcc -c main.c                    main.c를 컴파일해 main.o를 만든다
gcc -c counter.c                 counter.c를 컴파일해 counter.o를 만든다
gcc main.o counter.o -o app      두 목적 파일을 링크해 실행 파일 app을 만든다
gcc main.c counter.c -o app      위의 세 단계를 한 번에 처리한다
\`\`\`

\`-c\`는 링크하지 않고 컴파일까지만 하라는 뜻이고, \`-o\` 뒤에는 만들 파일의 이름을 지정한다. 헤더 파일은 소스 파일에 복사되어 함께 컴파일되므로 명령에 입력하지 않는다.

\`counter.c\`의 본문만 고쳤다면 \`counter.o\`만 다시 만들고 링크하면 된다. 파일이 많으면 다시 컴파일할 파일을 자동으로 찾아 주는 Make나 CMake 같은 도구를 사용한다.

### 헤더와 소스 파일에 둘 내용

헤더에는 다른 파일이 사용할 내용을, 소스 파일에는 그 파일 안에서만 필요한 내용을 작성한다.

| 헤더 파일(\`.h\`) | 소스 파일(\`.c\`) |
| --- | --- |
| 함수의 선언 | 함수의 정의 |
| 여러 파일이 쓰는 \`struct\`, \`enum\`, \`typedef\` | 이 파일만 쓰는 자료형 |
| 여러 파일이 쓰는 \`#define\` 상수 | \`static\` 변수와 \`static\` 함수 |
| 함수의 사용 방법을 설명한 주석 | 함수의 동작 원리를 설명한 주석 |

\`#define MAX_SIZE 100\`을 작성하면 그 아래에 있는 \`MAX_SIZE\`가 컴파일하기 전에 모두 100으로 바뀐다. 이렇게 이름을 붙인 값이 \`#define\` 상수다. 자료형과 \`#define\` 상수는 메모리를 마련하거나 기계어를 만들지 않으므로, 헤더를 포함한 여러 소스 파일에 같은 내용이 들어가도 된다.

함수나 전역 변수의 정의 앞에 \`static\`을 붙이면 그 이름을 **같은 소스 파일 안에서만** 사용할 수 있다. 이런 함수를 **static 함수**라 한다. 다른 파일에서 호출할 수 없으므로, 고칠 때 이 파일만 확인하면 된다. 또 다른 소스 파일에 같은 이름이 있어도 서로 다른 함수나 변수로 취급되므로 정의가 중복되지 않는다. 함수 안의 지역 변수에 붙인 \`static\`은 함수가 끝나도 값을 유지한다는 뜻이므로 구분한다.

### 인클루드 가드

헤더는 다른 헤더를 포함할 수 있다. 예를 들어 \`shape.h\`가 \`point.h\`를 포함하고, \`main.c\`가 두 헤더를 모두 포함하는 경우가 있다. 그러면 \`main.c\`에 \`point.h\`의 내용이 두 번 복사된다. \`point.h\`에 구조체가 있으면 같은 구조체를 두 번 정의한 것이 되어 컴파일 오류가 발생한다.

**인클루드 가드(include guard)**는 같은 헤더가 여러 번 포함되어도 내용을 한 번만 사용하게 하는 전처리 지시문이다. \`counter.h\`에서는 다음 세 줄이다.

| 지시문 | 뜻 |
| --- | --- |
| \`#ifndef COUNTER_H\` | \`COUNTER_H\`라는 이름이 정의되지 않았으면 \`#endif\`까지의 내용을 사용한다. 이미 정의되었으면 제외한다. |
| \`#define COUNTER_H\` | \`COUNTER_H\`라는 이름을 정의한다. |
| \`#endif\` | \`#ifndef\`의 범위를 끝낸다. |

처음 포함할 때는 이름이 없으므로 내용을 사용하고 이름을 정의한다. 두 번째에는 이름이 이미 있으므로 내용이 제외된다. 이름은 헤더마다 달라야 하므로, 보통 파일 이름을 대문자로 바꾸어 \`COUNTER_H\`처럼 정한다.

### 정의를 헤더에 작성하면

다음 코드는 \`twice\`의 정의를 헤더에 작성했다. \`area.c\`의 \`perimeter\`는 직사각형의 둘레를 구하는 함수이며 \`twice\`를 호출한다. 두 소스 파일이 이 헤더를 포함할 때 어떤 오류가 발생하는지 확인한다.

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
연결 단계: 'twice'의 정의가 두 파일에 있습니다. 정의는 .c 파일 하나에만 두고 헤더에는 선언만 작성하십시오.
    duplicate symbol: twice
\`\`\`

\`area.c\`와 \`main.c\`는 따로 컴파일되므로 두 목적 파일에 \`twice\`의 정의가 하나씩 들어간다. 링커는 둘 가운데 어느 것을 사용할지 정할 수 없어 오류를 낸다. 메시지의 "연결 단계"는 링크하는 단계를 뜻하고, \`duplicate symbol: twice\`는 \`twice\`라는 이름이 중복되었다는 뜻이다. 이처럼 링크할 때 발생하는 오류를 **링크 오류(link error)**라 한다.

인클루드 가드가 있어도 이 오류는 생긴다. 가드는 **소스 파일 하나를 컴파일하는 동안** 두 번째 내용을 제외할 뿐이다. 다음 소스 파일을 컴파일할 때는 \`UTIL_H\`가 정의되지 않은 상태에서 시작하므로 헤더의 내용을 다시 사용한다. 고치려면 헤더에는 선언 \`int twice(int n);\`만 두고, 정의는 \`util.c\`를 만들어 옮긴다.

:::warn 흔한 오해: #include "counter.h"를 작성하면 counter.c도 링크된다
\`#include\`는 헤더의 선언을 복사할 뿐이고 \`counter.c\`를 찾지 않는다. \`gcc main.c -o app\`처럼 \`counter.c\`를 빠뜨리면 \`main.c\`는 컴파일되지만, 링크할 때 \`counter_add\`의 정의가 없다는 오류가 발생한다. 두 소스 파일을 모두 컴파일하고 링크해야 한다.
:::

:::warn 흔한 오해: 여러 파일이 쓰는 전역 변수는 헤더에 정의한다
헤더에 \`int total = 0;\`을 작성하면 함수와 마찬가지로 정의가 중복된다. 변수는 \`static\`을 붙여 소스 파일에 두고, \`counter_value\`처럼 값을 읽는 함수를 제공한다. 변수를 꼭 함께 써야 하면 헤더에는 \`extern int total;\`을, 소스 파일 하나에는 \`int total = 0;\`을 작성한다. \`extern\`은 정의가 다른 곳에 있다고 알리는 선언이다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "두 소스 파일 `a.c`와 `main.c`에 이름이 같은 `static` 변수 `count`가 있습니다. `return ++count;`는 `count`를 1 늘린 뒤 그 값을 반환합니다. 출력되는 한 줄을 입력하십시오.",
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
      explanation: "출력은 `11 12 1`이다. 전역 변수에 `static`을 붙이면 그 파일에서만 사용하는 변수가 되므로, 두 `count`는 서로 다른 변수다. `next_a`를 두 번 호출하면 `a.c`의 `count`가 10에서 11, 12로 바뀐다. `main`의 `count++`는 `main.c`의 `count`만 0에서 1로 바꾼다. 두 변수가 하나라면 세 번째 수가 13이겠지만, 그렇지 않다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "함수를 호출했는데 선언만 있고 정의가 없는 오류와, 서로 다른 소스 파일에 같은 함수의 정의가 하나씩 있는 오류가 있다. 두 오류는 컴파일과 링크 가운데 각각 어느 단계에서 발생하는가? 그 이유를 설명하고, 두 오류가 자주 생기는 원인을 하나씩 쓰라.",
      answer: md`
두 오류 모두 **링크 단계**에서 발생한다. 컴파일러는 소스 파일을 하나씩 따로 컴파일하므로, 다른 파일에 정의가 있는지와 몇 개 있는지를 알 수 없다. 목적 파일을 모두 연결하는 링커가 이를 확인한다.

정의가 없는 오류는 헤더만 포함하고 그 함수가 정의된 \`.c\` 파일을 함께 컴파일하지 않았을 때 자주 생긴다. 선언과 정의의 이름을 다르게 작성했을 때도 생긴다.

정의가 두 개인 오류는 함수의 본문이나 전역 변수의 정의를 헤더에 작성하고, 그 헤더를 여러 소스 파일에서 포함했을 때 생긴다.
`,
      keyPoints: [
        "두 오류 모두 링크(연결) 단계에서 발생한다고 썼다.",
        "정의가 없는 오류의 원인으로 정의가 있는 소스 파일을 빠뜨린 경우를 썼다.",
        "정의가 두 개인 오류의 원인으로 헤더에 정의를 작성한 경우를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "여러 소스 파일이 포함하는 헤더 파일이 있다. 이 헤더에 작성하면 링크 오류가 발생하는 것은?",
      choices: ["`int area(int w, int h);`", "`int area(int w, int h) { return w * h; }`", "`typedef struct { int w, h; } Size;`", "`#define MAX_SIZE 100`"],
      answer: 1,
      explanation: "본문이 있는 함수의 정의를 헤더에 작성하면, 헤더를 포함한 소스 파일마다 정의가 하나씩 생겨 링크할 때 중복된다. `int area(int w, int h);`는 선언이므로 여러 파일에 있어도 된다. `typedef`로 만든 자료형과 `#define` 상수는 메모리나 기계어를 만들지 않으므로 중복되지 않는다.",
    },
    {
      key: "c2",
      question: "인클루드 가드가 방지하는 것은?",
      choices: [
        "두 소스 파일이 같은 헤더를 포함하는 것",
        "헤더에 작성한 함수의 정의가 링크할 때 중복되는 것",
        "다른 사람이 헤더의 내용을 고치는 것",
        "한 소스 파일에 같은 헤더의 내용이 두 번 포함되는 것",
      ],
      answer: 3,
      explanation: "가드는 소스 파일 하나를 컴파일하는 동안 같은 헤더가 다시 포함되면 두 번째 내용을 제외한다. 다음 소스 파일을 컴파일할 때는 가드의 이름이 정의되지 않은 상태에서 시작하므로, 여러 소스 파일이 같은 헤더를 포함하는 것은 막지 않는다. 그래서 헤더에 작성한 정의가 링크할 때 중복되는 것도 방지하지 못한다. 파일을 고치지 못하게 하는 기능은 없다.",
    },
    {
      key: "c3",
      question: "`counter.c`에 `static int total = 0;`이 있다. `main.c`에서 이 변수를 출력하려고 `extern int total;`을 작성하고 `total`을 사용했다. 결과는?",
      choices: [
        "링크할 때 `total`의 정의가 없다는 오류가 발생한다.",
        "`counter.c`에 있는 `total`의 값이 출력된다.",
        "항상 0이 출력된다.",
        "`counter.c`를 컴파일할 때 오류가 발생한다.",
      ],
      answer: 0,
      explanation: "`static`을 붙인 전역 변수는 그 소스 파일 안에서만 사용할 수 있다. `extern`은 정의가 다른 곳에 있다고 알리는 선언이므로 `main.c`는 컴파일된다. 하지만 링커가 `main.c`에서 사용할 수 있는 `total`의 정의를 찾지 못해 오류를 낸다. 실행 파일이 만들어지지 않으므로 어떤 값도 출력되지 않는다. `counter.c`에는 잘못된 코드가 없어 정상으로 컴파일된다.",
    },
    {
      key: "c4",
      question: "`main.c`와 `counter.c`로 만든 프로그램이 있고, 두 파일의 `.o`도 남아 있다. `counter.c`의 함수 본문만 고쳤을 때, 실행 파일을 새로 만드는 데 꼭 필요한 작업은?",
      choices: [
        "모든 파일을 다시 컴파일한다.",
        "헤더 파일을 다시 컴파일한다.",
        "`counter.c`를 컴파일하고 다시 링크한다.",
        "링크만 다시 한다.",
      ],
      answer: 2,
      explanation: "고친 `counter.c`를 컴파일해 `counter.o`를 새로 만들고, 남아 있는 `main.o`와 링크하면 된다. 다른 소스 파일은 바뀌지 않았으므로 다시 컴파일하지 않아도 된다. 링크만 다시 하면 고치기 전의 `counter.o`가 사용된다. 헤더 파일은 따로 컴파일하지 않는다. 다만 헤더를 고쳤다면 그 헤더를 포함한 모든 소스 파일을 다시 컴파일해야 한다.",
    },
    {
      key: "c5",
      question: "`counter.c`가 자신의 헤더인 `counter.h`를 포함하는 이유는?",
      choices: [
        "포함하지 않으면 다른 파일이 `counter.c`의 함수를 호출할 수 없어서",
        "선언과 정의가 서로 다르면 컴파일러가 오류로 알려 주어서",
        "프로그램의 실행 속도가 빨라져서",
        "`static` 변수를 사용하려면 헤더가 필요해서",
      ],
      answer: 1,
      explanation: "두 파일을 함께 읽으면 컴파일러가 선언과 정의를 비교할 수 있다. 헤더에는 반환형을 `int`로, 소스 파일에는 `long`으로 작성했다면 컴파일 오류가 발생한다. 포함하지 않으면 각각 컴파일되어, 실행할 때 잘못된 값이 나올 수 있다. 다른 파일은 헤더의 선언만 있으면 함수를 호출할 수 있다. 포함 여부는 실행 속도나 `static` 변수의 사용과 관계없다.",
    },
  ],
  references: [
    {
      title: "Beej's Guide to C Programming · Multifile Projects (영문)",
      url: "https://beej.us/guide/bgc/html/split/multifile-projects.html",
      note: "헤더, 인클루드 가드, static과 extern (영문)",
    },
    {
      title: "Microsoft Learn · C 전처리기 참조",
      url: "https://learn.microsoft.com/ko-kr/cpp/preprocessor/preprocessor",
      note: "#include와 #ifndef의 동작",
    },
    {
      title: "GCC · Overall Options (영문)",
      url: "https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html",
      note: "-c와 -o로 컴파일과 링크를 나누어 실행하기 (영문)",
    },
  ],
});
