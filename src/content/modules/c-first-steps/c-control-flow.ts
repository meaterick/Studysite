import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-control-flow";

export default defineLesson({
  id: "c-control-flow",
  title: "조건과 반복",
  tier: "core",
  requires: ["c-operators-conversions"],
  goal: "규칙을 조건문과 반복문으로 옮기고, 경계의 값과 반복 횟수가 맞는지 확인한다.",
  why: "요금표, 등급, 합계처럼 업무 규칙은 대부분 ‘어떤 경우에 무엇을 몇 번 한다’로 적힌다. 실수는 200kWh와 201kWh 사이처럼 구간이 바뀌는 자리에서 가장 많이 나온다.",
  body: md`
### 조건은 0이냐 아니냐로 판단한다

비교한 결과는 참이면 1, 거짓이면 0이다. \`if\`는 괄호 안의 값이 **0이면 거짓, 0이 아니면 모두 참**으로 본다.

| 적는 법 | 뜻 | 적는 법 | 뜻 |
| --- | --- | --- | --- |
| \`a == b\` | 같다 | \`a && b\` | 둘 다 참 |
| \`a != b\` | 다르다 | \`a \|\| b\` | 하나라도 참 |
| \`a < b\`, \`a <= b\` | 작다, 작거나 같다 | \`!a\` | 참과 거짓을 뒤집음 |

\`&&\`와 \`||\`는 왼쪽부터 계산하고, 결과가 정해지면 오른쪽을 계산하지 않는다. 그래서 \`n != 0 && 100 / n > 5\`는 \`n\`이 0일 때 나눗셈까지 가지 않아 안전하다.

수학처럼 \`0 < t < 30\`으로 이어 적을 수 없다. \`0 < t && t < 30\`으로 나누어 적는다.

### if는 위에서부터 처음 맞는 하나만 실행한다

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int score = 85;
    if (score >= 90) {
        printf("A\n");
    } else if (score >= 80) {       // 여기까지 왔다면 90보다 작다
        printf("B\n");
    } else {
        printf("C\n");
    }
    return 0;
}
\`\`\`

\`\`\`output
B
\`\`\`

위의 조건을 지나쳤다는 사실이 다음 조건에 더해진다. 그래서 \`score < 90 && score >= 80\`이라고 적지 않아도 된다. 대신 **순서를 바꾸면 결과가 달라진다**. \`score >= 80\`을 먼저 검사하면 95점도 B가 된다.

### switch는 값 하나를 여러 경우와 비교한다

정수나 글자 하나가 무엇과 같은지에 따라 나눌 때는 \`switch\`가 읽기 쉽다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int month = 4;
    switch (month) {
    case 2:
        printf("28일 또는 29일\n");
        break;
    case 4:
    case 6:
    case 9:
    case 11:                        // 네 경우가 같은 문장을 함께 쓴다
        printf("30일\n");
        break;
    default:                        // 맞는 경우가 없을 때
        printf("31일\n");
    }
    return 0;
}
\`\`\`

\`\`\`output
30일
\`\`\`

맞는 \`case\`로 건너뛴 뒤에는 \`break\`를 만날 때까지 **아래 \`case\`의 문장도 계속 실행한다**. \`case 4\`에서 \`case 11\`까지는 이 성질을 이용해 묶었다. 묶을 생각이 아니라면 \`case\`마다 \`break\`를 적는다.

### 반복문 세 가지

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int sum = 0;
    for (int i = 1; i <= 5; i++) {      // 횟수가 정해진 반복
        sum += i;
    }
    printf("합 %d\n", sum);

    int n = 13, steps = 0;
    while (n > 1) {                     // 조건이 참인 동안 반복
        n = n / 2;
        steps++;
    }
    printf("반으로 %d번\n", steps);

    int value = 0, digits = 0;
    do {                                // 먼저 한 번 실행하고 조건을 본다
        value = value / 10;
        digits++;
    } while (value > 0);
    printf("0은 %d자리\n", digits);
    return 0;
}
\`\`\`

\`\`\`output
합 15
반으로 3번
0은 1자리
\`\`\`

\`for\`의 괄호에는 세 가지를 적는다. \`for (int i = 1; i <= 5; i++)\`는 다음 순서로 움직인다.

| 순서 | 하는 일 | \`i\` |
| --- | --- | --- |
| 1 | \`int i = 1\`을 한 번 실행한다. | 1 |
| 2 | \`i <= 5\`가 참이면 본문을 실행하고, 거짓이면 끝낸다. | |
| 3 | \`i++\`를 실행하고 2로 돌아간다. | 2, 3, 4, 5, 6 |

본문은 5번 실행되고, 반복이 끝나는 순간 \`i\`는 6이다. \`i\`는 \`for\` 안에서 만들었으므로 반복이 끝나면 쓸 수 없다.

\`for (int i = 0; i < n; i++)\`는 정확히 \`n\`번 실행된다. 배열의 번호가 0부터 시작하므로 C에서는 이 모양을 가장 많이 쓴다.

### 건너뛰기, 그만두기, 겹쳐 쓰기

\`continue\`는 이번 회의 나머지를 건너뛰고 다음 회로 간다. \`break\`는 그 반복문을 끝낸다. 겹친 반복문에서는 **가장 안쪽 하나**에만 적용된다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    for (int row = 1; row <= 3; row++) {
        for (int col = 1; col <= 5; col++) {
            if (col == 4) {
                break;                  // 안쪽 반복만 끝난다
            }
            printf("%4d", row * col);
        }
        printf("\n");
    }
    return 0;
}
\`\`\`

\`\`\`output
   1   2   3
   2   4   6
   3   6   9
\`\`\`

:::warn 흔한 오해: = 하나로 비교할 수 있다
\`if (level = 3)\`은 \`level\`에 3을 넣고, 그 값 3이 0이 아니므로 언제나 참이다. 비교는 \`==\`다. 컴파일러가 경고하므로 경고를 읽는다.
:::

:::warn 흔한 오해: 괄호 뒤에도 세미콜론을 적는다
\`for (int i = 0; i < 5; i++);\`처럼 끝에 세미콜론을 적으면 **빈 문장을 다섯 번 반복**하고 끝난다. 그 아래의 중괄호는 반복문과 관계없이 한 번만 실행된다. \`while (조건);\`은 조건이 참이면 끝나지 않는다.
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
    int total = 0;
    for (int i = 10; i > 0; i -= 3) {
        if (i == 7) {
            continue;
        }
        total += i;
        printf("%d ", i);
    }
    printf("= %d\n", total);
    return 0;
}
`,
      expected: "10 4 1 = 15",
      explanation: "`i`는 10, 7, 4, 1로 바뀌고 −2에서 끝난다. 7은 `continue`로 건너뛰므로 출력하지도 더하지도 않는다. 합은 10 + 4 + 1 = 15다.",
    },
    {
      key: "p2",
      lang: "c",
      question: "출력되는 글을 줄바꿈까지 그대로 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int menu = 1;
    switch (menu) {
    case 1:
        printf("커피\n");
    case 2:
        printf("홍차\n");
        break;
    default:
        printf("없는 메뉴\n");
    }
    return 0;
}
`,
      expected: "커피\n홍차",
      explanation: "`case 1`에 `break`가 없어 아래 `case 2`의 문장까지 실행하고, 거기서 `break`를 만나 끝난다. `default`는 실행되지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "‘7일 이상 30일 미만으로 빌리면 10% 할인, 30일 이상이면 20% 할인’이라는 규칙을 코드로 옮겼다. 올바른지 확인하려면 어떤 날짜 수를 넣어 보아야 하는지 네 개를 고르고 까닭을 쓰라.",
      answer: md`
6, 7, 29, 30을 넣는다. 규칙이 바뀌는 자리의 바로 앞과 그 값이다. 6과 7에서 \`>\`와 \`>=\`를 혼동했는지 드러나고, 29와 30에서 30일이 어느 구간에 속하는지 드러난다. 10이나 50처럼 구간의 가운데에 있는 값은 부등호를 틀려도 맞는 답이 나와 실수를 찾지 못한다.
`,
      keyPoints: [
        "6, 7, 29, 30처럼 구간이 바뀌는 자리의 양쪽을 골랐다.",
        "이상·미만의 부등호 실수가 경계에서 드러난다고 썼다.",
        "구간 가운데의 값으로는 실수를 찾기 어렵다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`int x = 5; if (x = 0) { printf(\"영\"); }`를 실행하면?",
      choices: [
        "`영`이 출력된다.",
        "아무것도 출력되지 않고 `x`는 0이 된다.",
        "아무것도 출력되지 않고 `x`는 5로 남는다.",
        "컴파일되지 않는다.",
      ],
      answer: 1,
      explanation: "`x = 0`은 비교가 아니라 대입이다. `x`가 0이 되고, 그 값 0이 거짓이라 본문을 실행하지 않는다. 문법으로는 맞는 식이라 컴파일되지만 경고가 나온다.",
    },
    {
      key: "c2",
      question: "`for (int i = 1; i < 10; i += 3)`의 본문은 몇 번 실행되는가?",
      choices: ["2번", "3번", "4번", "9번"],
      answer: 1,
      explanation: "`i`가 1, 4, 7일 때 실행되고 10에서 조건이 거짓이 된다. 조건이 `i <= 10`이었다면 10에서도 실행되어 4번이다.",
    },
    {
      key: "c3",
      question: "`n`이 0일 때 `if (n != 0 && 100 / n > 5)`는 어떻게 되는가?",
      choices: [
        "0으로 나누어 프로그램이 멈춘다.",
        "`100 / n`이 0이 되어 거짓이 된다.",
        "왼쪽이 거짓이라 오른쪽을 계산하지 않고 거짓이 된다.",
        "두 조건을 모두 계산한 뒤 거짓이 된다.",
      ],
      answer: 2,
      explanation: "`&&`는 왼쪽이 거짓이면 결과가 정해지므로 오른쪽을 계산하지 않는다. 그래서 나눗셈을 막는 조건을 왼쪽에 둔다. 순서를 바꾸면 나눗셈을 먼저 해서 멈춘다.",
    },
    {
      key: "c4",
      question: "`score`가 95일 때 `if (score >= 60) … “합격” … else if (score >= 90) … “우수”`의 출력은?",
      choices: ["합격", "우수", "합격과 우수", "아무것도 출력되지 않는다."],
      answer: 0,
      explanation: "위에서부터 처음 참인 조건 하나만 실행한다. 95는 60 이상이므로 합격을 출력하고 끝난다. 우수를 가려내려면 더 좁은 조건인 `score >= 90`을 먼저 적어야 한다.",
    },
    {
      key: "c5",
      question: "겹친 `for` 문의 안쪽에서 `break`를 실행하면?",
      choices: [
        "프로그램이 끝난다.",
        "바깥쪽 반복까지 모두 끝난다.",
        "안쪽 반복만 끝나고 바깥쪽은 이어진다.",
        "안쪽 반복의 다음 회로 넘어간다.",
      ],
      answer: 2,
      explanation: "`break`는 자신을 감싼 가장 안쪽 반복문이나 `switch` 하나만 끝낸다. 다음 회로 넘어가는 것은 `continue`다. 바깥쪽까지 끝내려면 조건을 담는 변수를 두거나 함수로 만들어 `return`한다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 문(C)",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/statements-c",
      note: "if, switch, for, while, do-while, break, continue의 정의",
    },
    {
      title: "Beej's Guide to C Programming · Variables and Statements (영문)",
      url: "https://beej.us/guide/bgc/html/split/variables-and-statements.html",
      note: "조건문과 반복문의 예제 (영문)",
    },
    {
      title: "SEI CERT · EXP45-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/EXP45-C.+Do+not+perform+assignments+in+selection+statements",
      note: "조건 안에서 대입하지 않는 규칙 (영문)",
    },
  ],
});
