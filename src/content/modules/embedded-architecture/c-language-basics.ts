import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-language-basics";

export default defineLesson({
  id: "c-language-basics",
  title: "C 언어 첫걸음: 컴파일, 자료형과 배열",
  tier: "core",
  requires: ["embedded-systems-mcu"],
  goal: "C 프로그램을 컴파일해 실행하고, 자료형·함수·반복문·배열로 짧은 함수를 작성하며, 컴파일 오류의 줄 번호를 읽고 고친다.",
  why: "펌웨어는 대부분 C로 쓴다. 파이썬과 다른 문법 몇 가지를 익히면 다음 레슨부터 나오는 포인터와 레지스터 코드를 직접 고쳐 실행할 수 있다.",
  body: md`
이 레슨은 펌웨어를 읽고 고치는 데 필요한 C 문법만 다룬다. C를 처음부터 차례로 배우려면 C 언어 분야의 [[lesson:c-compile-run]]부터 시작한다.

### C 프로그램은 먼저 컴파일한다

파이썬은 코드를 위에서부터 읽으면서 실행한다. C는 **컴파일러(compiler)**가 파일 전체를 기계어로 바꾼 뒤에 실행한다. 바꿀 수 없는 줄이 하나라도 있으면 프로그램은 아예 시작하지 않는다.

아래 셀의 **실행**을 누르면 브라우저 안에서 컴파일과 실행이 차례로 일어난다. 실행은 언제나 \`main\` 함수에서 시작한다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    printf("LED 준비 완료\n");
    return 0;
}
\`\`\`

\`\`\`output
LED 준비 완료
\`\`\`

| 코드 | 뜻 |
| --- | --- |
| \`#include <stdio.h>\` | \`printf\`를 쓰기 위해 표준 입출력 헤더를 불러온다. |
| \`int main(void)\` | 정수(\`int\`)를 돌려주고 받는 값이 없는(\`void\`) 함수 \`main\`을 정의한다. |
| \`{ }\` | 함수의 범위를 정한다. 들여쓰기는 사람이 읽기 위한 것이고 실행에 영향을 주지 않는다. |
| \`;\` | 문장이 끝났음을 나타낸다. |
| \`\n\` | 줄을 바꾼다. \`printf\`는 줄을 저절로 바꾸지 않는다. |

### 변수는 자료형과 함께 선언한다

C에서는 변수를 처음 만들 때 **자료형(type)**을 적는다. 자료형은 변수의 크기와 계산 방법을 정하며, 나중에 바꿀 수 없다.

\`\`\`c-run
#include <stdint.h>
#include <stdio.h>

int main(void) {
    int half = 7 / 2;           // 정수끼리 나누면 몫만 남는다
    double exact = 7 / 2.0;     // 한쪽이 실수면 실수로 나눈다
    uint8_t level = 255;        // 부호 없는 8비트: 0~255
    level = level + 1;          // 256은 8비트에 들어가지 않아 0이 된다

    printf("half=%d exact=%.1f level=%d\n", half, exact, level);
    printf("0x%02X 0x%08X\n", 165, 165);
    return 0;
}
\`\`\`

\`\`\`output
half=3 exact=3.5 level=0
0xA5 0x000000A5
\`\`\`

\`printf\`의 \`%\` 자리에는 뒤에 적은 값이 차례로 들어간다. 값의 자료형에 맞는 서식을 써야 한다.

| 서식 | 값 | 예 |
| --- | --- | --- |
| \`%d\` | 정수 | \`3\` |
| \`%u\` | 부호 없는 정수 | \`4294967295\` |
| \`%02X\` | 16진수, 두 자리가 되도록 앞을 0으로 채움 | \`0A\` |
| \`%.1f\` | 실수, 소수점 아래 한 자리 | \`3.5\` |
| \`%c\` · \`%s\` | 글자 하나 · 문자열 | \`A\` · \`T1\` |

임베디드 C에서는 크기가 분명한 \`uint8_t\`, \`int16_t\`, \`uint32_t\` 같은 고정 폭 자료형을 주로 쓴다. 이 이름들은 \`<stdint.h>\`에 있다.

### 함수는 값의 복사본을 받는다

함수를 정의할 때는 돌려주는 값과 받는 값의 자료형을 모두 적는다. 함수는 부르는 곳보다 앞에 있어야 한다.

\`\`\`c-run
#include <stdio.h>

int square(int n) {
    n = n * n;                  // 복사본 n만 바뀐다
    return n;
}

int main(void) {
    int side = 6;
    int area = square(side);
    printf("side=%d area=%d\n", side, area);
    return 0;
}
\`\`\`

\`\`\`output
side=6 area=36
\`\`\`

\`square\`가 \`n\`을 바꾸어도 \`main\`의 \`side\`는 6 그대로다. 함수가 받은 \`n\`은 \`side\`의 값을 복사한 새 변수이기 때문이다. 호출한 쪽의 변수를 바꾸는 방법은 다음 레슨 [[lesson:embedded-c-pointers-structs]]에서 다룬다.

### 조건문과 반복문

조건은 괄호 안에 쓰고, 실행할 범위는 중괄호로 묶는다.

| Python | C |
| --- | --- |
| \`for i in range(5):\` | \`for (int i = 0; i < 5; i++) { }\` |
| \`while x < 3:\` | \`while (x < 3) { }\` |
| \`elif\` | \`else if\` |
| \`and\` · \`or\` · \`not\` | \`&&\` · \`\|\|\` · \`!\` |
| \`True\` · \`False\` | \`true\` · \`false\` (\`<stdbool.h>\`), 정수로는 0이 거짓이고 나머지는 모두 참 |

\`for\`의 괄호 안에는 **시작값, 반복 조건, 한 번 돌 때마다 할 일**을 세미콜론으로 나누어 적는다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int hot = 0;
    for (int celsius = 25; celsius <= 40; celsius += 5) {
        if (celsius >= 35) {
            hot++;              // hot = hot + 1과 같다
            printf("%d도: 팬 켜기\n", celsius);
        } else if (celsius >= 30) {
            printf("%d도: 주의\n", celsius);
        }
    }
    printf("팬을 켠 횟수: %d\n", hot);
    return 0;
}
\`\`\`

\`\`\`output
30도: 주의
35도: 팬 켜기
40도: 팬 켜기
팬을 켠 횟수: 2
\`\`\`

### 배열은 자기 길이를 모른다

**배열(array)**은 자료형이 같은 칸을 정해진 개수만큼 이어 붙인 것이다. 칸 수는 선언할 때 정하며 늘리거나 줄일 수 없다. 배열을 함수에 넘기면 칸 수는 전달되지 않으므로 따로 넘겨야 한다.

\`\`\`c-run
#include <stdio.h>

int sum(const int values[], int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        total += values[i];
    }
    return total;
}

int main(void) {
    int samples[4] = {12, 15, 11, 18};
    char name[] = "T1";
    printf("%s 센서의 합: %d\n", name, sum(samples, 4));
    printf("글자 코드: %d %d %d\n", name[0], name[1], name[2]);
    return 0;
}
\`\`\`

\`\`\`output
T1 센서의 합: 56
글자 코드: 84 49 0
\`\`\`

- \`const\`는 이 함수가 배열의 값을 바꾸지 않겠다는 표시다. 바꾸는 코드를 쓰면 컴파일 오류가 난다.
- 문자열은 글자(\`char\`)의 배열이다. 큰따옴표로 적으면 마지막 글자 뒤에 끝을 나타내는 값 0이 붙는다. 이 값을 \`'\0'\`으로 적는다.

C는 배열의 범위를 확인하지 않는다. 칸이 4개인 배열의 \`samples[4]\`에 값을 쓰면 옆에 있는 다른 변수가 바뀔 수 있다. 이 사이트의 실행 환경은 크기를 아는 배열이면 범위를 벗어난 줄에서 멈추고 알려 주지만, 실제 MCU는 그대로 실행한다.

### 컴파일 오류 읽기

맨 위의 셀에서 \`printf\` 줄의 세미콜론을 지우고 실행하면 다음과 같이 나온다.

\`\`\`text
4번째 줄: 문장 끝에 세미콜론(;)이 빠졌습니다.
    printf("LED 준비 완료\n")
                             ^
    expected ';' after expression
\`\`\`

1. **줄 번호**를 보고 그 줄과 바로 윗줄을 확인한다. 세미콜론이나 괄호가 빠지면 다음 줄에서 오류가 날 때도 있다.
2. \`^\`가 가리키는 자리를 본다.
3. 오류가 여러 개면 **첫 번째**부터 고친다. 하나가 빠져서 뒤쪽 줄까지 잘못 읽히는 일이 많다.

:::warn 흔한 실수
- **\`if (x = 3)\`으로 비교한다.** \`=\`는 값을 넣는 기호라 조건이 언제나 참이 된다. 비교는 \`==\`다.
- **\`for (...);\`처럼 괄호 뒤에 세미콜론을 붙인다.** 반복할 내용이 비어 버리고, 아래 중괄호 안은 한 번만 실행된다.
- **지역 변수에 값을 넣지 않고 쓴다.** 함수 안에서 \`int total;\`로만 선언한 변수에는 0이 아니라 정해지지 않은 값이 들어 있다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "정수 나눗셈에 주의해 출력을 예측해 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int total = 0;
    for (int i = 1; i <= 4; i++) {
        total += i;
    }
    printf("%d %d %.1f\n", total, total / 4, total / 4.0);
    return 0;
}
`,
      expected: "10 2 2.5",
      explanation: "1부터 4까지 더하면 10이다. `total / 4`는 정수끼리의 나눗셈이라 몫 2만 남고, `total / 4.0`은 한쪽이 실수라 2.5가 된다.",
    },
    {
      key: "p2",
      lang: "c",
      question: "함수를 두 번 부른 뒤의 출력을 예측해 적으십시오.",
      code: c`
#include <stdio.h>

void add_one(int n) {
    n = n + 1;
}

int main(void) {
    int count = 5;
    add_one(count);
    add_one(count);
    printf("%d\n", count);
    return 0;
}
`,
      expected: "5",
      explanation: "`add_one`은 `count`의 값을 복사한 `n`을 바꾼다. `main`의 `count`는 바뀌지 않으므로 5가 출력된다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "10줄짜리 C 프로그램의 8번째 줄에서 세미콜론이 빠졌다. 실행 단추를 누르면 어떻게 되는가?",
      choices: [
        "7번째 줄까지 실행되고 8번째 줄에서 멈춘다.",
        "컴파일이 실패해 한 줄도 실행되지 않는다.",
        "8번째 줄만 건너뛰고 나머지는 실행된다.",
        "컴파일러가 세미콜론을 채워 넣고 정상으로 실행한다.",
      ],
      answer: 1,
      explanation: "C는 파일 전체를 기계어로 바꾼 뒤에 실행하므로 한 곳이라도 바꿀 수 없으면 프로그램이 만들어지지 않는다. 앞줄까지 실행되는 것은 파이썬이 실행 도중에 오류를 만났을 때의 동작이다. 컴파일러는 고칠 자리를 알려 줄 뿐 코드를 고치지 않는다.",
    },
    {
      key: "c2",
      question: "`int a = 5;`와 `int b = 2;`가 있을 때 `double r = a / b;`를 실행한 뒤 `r`의 값은?",
      choices: ["2.0", "2.5", "3.0", "컴파일 오류가 나서 값이 없다."],
      answer: 0,
      explanation: "`a / b`는 정수끼리의 나눗셈이라 먼저 2로 계산되고, 그 결과가 실수 2.0으로 바뀌어 저장된다. 2.5를 얻으려면 `a / 2.0`이나 `(double)a / b`처럼 나누기 전에 한쪽을 실수로 만들어야 한다.",
    },
    {
      key: "c3",
      question: "`int sum(const int values[], int count)`에서 `count`를 따로 받는 까닭은?",
      choices: [
        "`const`로 받은 배열은 반복문에서 읽을 수 없기 때문이다.",
        "배열을 함수에 넘길 때 칸 수는 함께 전달되지 않기 때문이다.",
        "배열의 칸 수가 실행 도중에 저절로 늘어나기 때문이다.",
        "`count`를 넘겨야 배열의 값이 복사되기 때문이다.",
      ],
      answer: 1,
      explanation: "C의 배열은 길이를 따로 기록하지 않으므로 함수는 넘겨받은 배열이 몇 칸인지 알 수 없다. `const`는 쓰기만 막고 읽기는 막지 않는다. 배열의 칸 수는 선언할 때 정해져 바뀌지 않는다.",
    },
    {
      key: "c4",
      question: "함수 안에서 `int total;`로 선언하고 바로 `total += 10;`을 실행했다. `total`의 값은?",
      choices: ["0", "10", "정해지지 않은 값", "컴파일러가 정하는 가장 작은 정수"],
      answer: 2,
      explanation: "지역 변수는 값을 넣기 전까지 정해지지 않은 값을 가진다. 거기에 10을 더해도 결과를 알 수 없다. 10을 얻으려면 `int total = 0;`처럼 처음 값을 정해야 한다. 0으로 초기화되는 것은 함수 밖의 전역 변수와 `static` 변수다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "칸이 8개인 배열을 처리하는 함수에 실수로 `count`를 9로 넘겼다. 실제 MCU에서 어떤 일이 생길 수 있는지, 왜 오류 메시지가 나오지 않는지 설명하라.",
      answer: md`
함수는 0번부터 8번 칸까지 읽거나 쓴다. 8번 칸은 배열에 속하지 않으므로 바로 뒤에 놓인 다른 변수를 읽거나 바꾸게 된다. C는 배열의 길이를 기록하지 않고 접근할 때 범위를 확인하지도 않으므로 메시지 없이 계속 실행된다. 오류가 난 곳과 증상이 나타나는 곳이 달라 원인을 찾기 어렵다.
`,
      keyPoints: [
        "배열 바로 뒤에 놓인 다른 값을 읽거나 덮어쓴다고 설명했다.",
        "C가 배열의 길이를 기록하지 않고 범위를 확인하지 않는다고 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "Beej's Guide to C Programming",
      url: "https://beej.us/guide/bgc/",
      note: "다른 언어를 아는 사람을 위한 무료 C 교재 (영문)",
    },
    {
      title: "cppreference · C language",
      url: "https://en.cppreference.com/w/c/language",
      note: "C 문법과 자료형의 정확한 정의를 찾는 참고서 (영문)",
    },
  ],
});
