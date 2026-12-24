import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-scanf-input";

export default defineLesson({
  id: "c-scanf-input",
  title: "입력과 출력",
  tier: "core",
  requires: ["c-functions-scope"],
  goal: "scanf의 반환값으로 입력이 맞는지 확인하고, 입력이 끝날 때까지 읽어 계산한다.",
  why: "사용자는 숫자 칸에 글자를 넣고, 파일은 중간에 끝난다. 입력이 언제나 맞다고 가정한 프로그램은 틀린 값을 계산하거나 끝나지 않는 반복에 빠진다.",
  body: md`
### scanf는 읽은 개수를 돌려준다

\`scanf\`는 키보드로 들어온 글을 서식에 맞게 읽어 변수에 넣는다. 이 사이트에서는 실행하기 전에 **입력** 칸에 적어 둔 글을 프로그램이 읽어 간다. 읽은 글은 터미널에서 친 것처럼 화면에도 나타난다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int age = 0;
    printf("나이: ");
    int count = scanf("%d", &age);
    printf("읽은 값 %d개, 내년 나이 %d\n", count, age + 1);
    return 0;
}
\`\`\`

\`\`\`stdin
25
\`\`\`

\`\`\`output
나이: 25
읽은 값 1개, 내년 나이 26
\`\`\`

- 변수 이름 앞의 \`&\`는 **그 변수가 있는 자리**를 뜻한다. \`scanf\`는 값을 넣을 자리를 알아야 하므로 \`&\`를 붙인다. 까닭은 [[lesson:c-address-pointer]]에서 다룬다.
- 돌려주는 값은 **성공적으로 넣은 변수의 개수**다. 읽은 값이 아니다.

| 자료형 | \`printf\` | \`scanf\` |
| --- | --- | --- |
| \`int\` | \`%d\` | \`%d\` |
| \`long long\` | \`%lld\` | \`%lld\` |
| \`double\` | \`%f\` | **\`%lf\`** |
| \`char\` | \`%c\` | \`%c\` |

\`double\`만 서식이 다르다. \`scanf\`에서 \`%f\`는 4바이트 \`float\`라는 뜻이라 \`double\` 변수에 쓰면 값이 깨진다.

### 맞지 않는 입력은 그대로 남는다

숫자를 기다리는데 글자가 들어오면 \`scanf\`는 아무것도 넣지 않고 0을 돌려준다. 그래서 **돌려받은 개수를 먼저 확인**하고 값을 쓴다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int age = 0;
    printf("나이: ");
    if (scanf("%d", &age) != 1) {
        printf("숫자를 입력하십시오.\n");
        return 1;                       // 0이 아닌 값: 문제가 있어 끝냈다
    }
    printf("내년 나이 %d\n", age + 1);
    return 0;
}
\`\`\`

\`\`\`stdin
스물다섯
\`\`\`

\`\`\`output
나이: 스물다섯
숫자를 입력하십시오.
종료 코드: 1
\`\`\`

\`main\`이 돌려주는 값을 **종료 코드**라고 한다. 0은 성공이고, 다른 값은 실패다. 이 프로그램을 부른 다른 프로그램은 화면 대신 종료 코드로 결과를 판단한다.

읽지 못한 글자는 사라지지 않고 **그 자리에 남는다**. 그대로 다시 \`scanf\`를 부르면 같은 글자를 또 만나 또 실패한다. 다시 물으려면 그 줄의 나머지를 버려야 한다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int n;
    printf("개수: ");
    while (scanf("%d", &n) != 1) {
        int c;
        while ((c = getchar()) != '\n' && c != EOF) {
            // 줄 끝까지 한 글자씩 읽어 버린다
        }
        if (c == EOF) {
            printf("입력이 끝났습니다.\n");
            return 1;
        }
        printf("숫자를 입력하십시오.\n개수: ");
    }
    printf("%d개를 주문합니다.\n", n);
    return 0;
}
\`\`\`

\`\`\`stdin
많이
3
\`\`\`

\`\`\`output
개수: 많이
숫자를 입력하십시오.
개수: 3
3개를 주문합니다.
\`\`\`

\`getchar()\`는 한 글자를 읽어 돌려주고, 입력이 끝났으면 \`EOF\`(이 환경에서는 −1)를 돌려준다. 모든 글자와 \`EOF\`를 구분해야 하므로 결과는 \`char\`가 아니라 \`int\`에 담는다.

### 끝날 때까지 읽기

몇 개가 들어올지 모를 때는 **읽는 데 성공한 동안** 반복한다. 이 한 줄이 입력을 다루는 가장 흔한 모양이다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    double x, sum = 0;
    int n = 0;
    while (scanf("%lf", &x) == 1) {     // 값이 있는 동안
        sum += x;
        n++;
    }
    printf("%d개, 합 %.1f\n", n, sum);
    return 0;
}
\`\`\`

\`\`\`stdin
3.5 4
2.5
\`\`\`

\`\`\`output
3.5 4
2.5
3개, 합 10.0
\`\`\`

반복은 두 경우에 끝난다. 입력이 끝나면 \`scanf\`가 \`EOF\`를, 숫자가 아닌 글자를 만나면 0을 돌려주며, 둘 다 1이 아니다. 터미널에서 입력의 끝을 알리려면 리눅스와 맥은 Ctrl+D, 윈도우는 Ctrl+Z를 누르고 Enter를 친다.

숫자 서식은 앞의 빈칸과 줄바꿈을 저절로 건너뛴다. **\`%c\`는 건너뛰지 않는다**. 숫자를 읽은 뒤 \`scanf("%c", &op)\`를 부르면 남아 있던 줄바꿈이 들어온다. 앞에 빈칸을 넣은 \`" %c"\`로 적으면 빈칸과 줄바꿈을 건너뛴다.

:::warn 흔한 오해: 변수에 0이 들어 있으면 0을 입력한 것이다
\`scanf\`가 실패하면 변수는 **바뀌지 않는다**. 0으로 시작한 변수가 0으로 남아 있어도 사용자가 0을 넣었는지, 글자를 넣었는지 알 수 없다. 구별하는 방법은 돌려받은 개수뿐이다.
:::

:::warn 흔한 오해: while (scanf(…) != EOF)이면 충분하다
글자가 하나 섞이면 \`scanf\`는 \`EOF\`가 아니라 0을 계속 돌려주고, 글자는 그대로 남아 있으므로 반복이 끝나지 않는다. \`== 1\`처럼 **원하는 개수와 비교**한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`sscanf`는 키보드 대신 문자열에서 읽는 `scanf`입니다. 출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int a = 0, b = 0;
    int n = sscanf("7 x 9", "%d %d", &a, &b);
    printf("%d %d %d\n", n, a, b);
    return 0;
}
`,
      expected: "1 7 0",
      explanation: "7을 `a`에 넣은 뒤 `x`에서 멈춘다. 넣은 변수가 하나이므로 1을 돌려주고, `b`는 처음 값 0으로 남는다. 뒤의 9까지 건너뛰어 읽지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`while (scanf(\"%d\", &n) != EOF) { sum += n; }`에 `3 4 다섯 6`을 넣으면 어떤 일이 생기는지 `scanf`가 돌려주는 값을 순서대로 적어 설명하고, 고친 조건을 쓰라.",
      answer: md`
3과 4를 읽을 때 1을 돌려준다. 그다음 \`다섯\`은 숫자가 아니므로 0을 돌려주고 글자는 남는다. 0은 \`EOF\`가 아니라서 반복이 이어지고, 같은 글자를 또 만나 0을 돌려주는 일이 끝없이 되풀이된다. 그동안 \`n\`은 4로 남아 있어 \`sum\`에 4가 계속 더해진다.

조건을 \`while (scanf("%d", &n) == 1)\`로 고치면 글자를 만났을 때 반복이 끝난다.
`,
      keyPoints: [
        "3과 4에서 1을, 다섯에서 0을 돌려준다고 썼다.",
        "읽지 못한 글자가 남아 반복이 끝나지 않는다고 썼다.",
        "조건을 == 1로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "입력이 `42`일 때 `int r = scanf(\"%d\", &n);`을 실행하면 `r`은?",
      choices: ["42", "0", "1", "2"],
      answer: 2,
      explanation: "`scanf`가 돌려주는 값은 넣은 변수의 개수다. 하나를 넣었으므로 1이고, 읽은 값 42는 `n`에 들어간다. 2는 읽은 글자의 수인데 `scanf`는 글자 수를 돌려주지 않는다.",
    },
    {
      key: "c2",
      question: "`double x;`에 값을 읽는 코드로 알맞은 것은?",
      choices: ["`scanf(\"%lf\", &x);`", "`scanf(\"%f\", &x);`", "`scanf(\"%lf\", x);`", "`scanf(\"%.2f\", &x);`"],
      answer: 0,
      explanation: "`scanf`에서 `double`은 `%lf`이고, 넣을 자리를 알려야 하므로 `&`가 필요하다. `%f`는 `float`의 서식이라 8바이트 변수의 절반만 채운다. `scanf`의 서식에는 소수점 자릿수를 적을 수 없다.",
    },
    {
      key: "c3",
      question: "`while (scanf(\"%d\", &n) != 1) { printf(\"다시: \"); }`에 글자 `abc`를 넣으면?",
      choices: [
        "한 번만 `다시: `를 출력하고 다음 입력을 기다린다.",
        "`다시: `를 세 번 출력하고 끝난다.",
        "`다시: `를 끝없이 출력한다.",
        "`n`에 `a`의 번호가 들어간다.",
      ],
      answer: 2,
      explanation: "읽지 못한 `abc`가 그대로 남아 `scanf`가 같은 글자에서 계속 실패한다. 줄의 나머지를 `getchar`로 읽어 버려야 다음 입력으로 넘어간다. 글자를 하나씩 건너뛰지 않으므로 세 번에서 끝나지도 않는다.",
    },
    {
      key: "c4",
      question: "`int c = getchar();`에서 결과를 `char`가 아니라 `int`에 담는 까닭은?",
      choices: [
        "글자가 한 번에 네 개씩 들어오기 때문이다.",
        "모든 글자와 구별되는 `EOF`까지 담아야 하기 때문이다.",
        "`char`에는 한글만 담을 수 있기 때문이다.",
        "`int`가 `char`보다 빨리 읽히기 때문이다.",
      ],
      answer: 1,
      explanation: "`getchar`는 0~255의 글자 번호나, 입력의 끝을 뜻하는 `EOF`를 돌려준다. `char`는 256가지만 담을 수 있어 `EOF`가 어떤 글자와 겹친다. 글자는 한 번에 하나씩 들어온다.",
    },
    {
      key: "c5",
      question: "`scanf(\"%d\", &n);` 다음에 연산 기호 한 글자를 읽으려고 한다. 알맞은 코드는?",
      choices: ["`scanf(\"%c\", &op);`", "`scanf(\"%s\", &op);`", "`scanf(\"%c\", op);`", "`scanf(\" %c\", &op);`"],
      answer: 3,
      explanation: "숫자를 읽은 뒤에는 줄바꿈이나 빈칸이 남아 있다. `%c`는 그것도 글자로 읽으므로, 서식 앞에 빈칸을 두어 건너뛴다. `%s`는 문자열과 끝 표시까지 쓰므로 `char` 하나에 담을 수 없다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · scanf",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/scanf-scanf-l-wscanf-wscanf-l",
      note: "돌려주는 값과 서식",
    },
    {
      title: "scanf(3) · Linux manual page (영문)",
      url: "https://man7.org/linux/man-pages/man3/scanf.3.html",
      note: "서식마다 빈칸을 건너뛰는지, 언제 멈추는지 (영문)",
    },
    {
      title: "CS50x (영문)",
      url: "https://cs50.harvard.edu/x/",
      note: "C로 시작하는 하버드의 공개 강의 (영문)",
    },
  ],
});
