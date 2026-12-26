import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-functions-scope";

export default defineLesson({
  id: "c-functions-scope",
  title: "함수와 변수의 범위",
  tier: "core",
  requires: ["c-control-flow"],
  goal: "프로그램이 할 일을 함수로 나누어 작성하고, 변수가 언제 만들어지고 사라지는지를 근거로 실행 결과를 예측한다.",
  why: "프로그램이 길어지면 같은 계산이 여러 곳에 필요해진다. 배송비 계산을 세 곳에 따로 작성하면, 요금이 바뀌었을 때 한 곳을 빠뜨리고 고쳐 틀린 금액이 나올 수 있다. 계산을 함수 하나로 묶으면 한 곳만 고치면 되고, 그 계산만 따로 시험할 수 있다.",
  body: md`
### 함수를 정의하고 호출한다

같은 계산이 여러 곳에 필요하면 함수로 묶어 한 번만 작성한다. **함수(function)**는 특정한 작업을 하는 문장들을 묶어 이름을 붙인 것이다. 아래 코드는 함수 두 개를 작성하고 \`main\`에서 호출한다. 프로그램은 \`main\`부터 실행되며, 다른 함수는 호출할 때 실행된다.

\`\`\`c-run
#include <stdio.h>

// 두 수 가운데 큰 수를 구한다
int max_of(int a, int b) {
    if (a > b) {
        return a;
    }
    return b;
}

// '-'를 length개 출력하고 줄을 바꾼다
void print_line(int length) {
    for (int i = 0; i < length; i++) {
        printf("-");
    }
    printf("\n");
}

int main(void) {
    int best = max_of(3, 8);
    print_line(10);
    printf("%d %d\n", best, max_of(max_of(4, 9), 7));
    return 0;
}
\`\`\`

\`\`\`output
----------
8 9
\`\`\`

\`max_of\`와 \`print_line\`처럼 본문까지 작성한 것을 함수의 **정의(definition)**라 한다. 본문은 \`{ }\` 안의 문장들이다. 첫 줄 \`int max_of(int a, int b)\`의 각 부분은 다음과 같다.

| 부분 | 이름 | 뜻 |
| --- | --- | --- |
| \`int\` | 반환형 | 함수가 결과로 전달하는 값의 자료형. 없으면 \`void\`로 표기한다. |
| \`max_of\` | 함수 이름 | 호출할 때 사용하는 이름 |
| \`int a, int b\` | **매개변수(parameter)** | 함수가 전달받은 값을 저장하는 변수. 없으면 \`void\`로 표기한다. |

따라서 \`int main(void)\`는 \`main\`이 전달받는 값 없이 실행되고 \`int\`를 반환한다는 뜻이다. 함수를 호출할 때 괄호 안에 적어 전달하는 값을 **인자(argument)**라 한다. 함수가 실행을 마치고 호출한 곳에 전달하는 결과는 **반환값(return value)**이라 한다. \`int best = max_of(3, 8);\`은 다음 순서로 실행된다.

1. 인자 3과 8이 순서대로 \`a\`와 \`b\`에 저장된다.
2. \`a > b\`가 거짓이므로 \`return a;\`를 실행하지 않는다.
3. \`return b;\`가 \`b\`의 값 8을 반환하고, 8이 \`best\`에 저장된다.

\`return\`은 값을 반환하면서 **함수를 바로 끝낸다**. \`a > b\`가 참이면 \`return a;\`에서 끝나고 \`return b;\`는 실행되지 않는다. 반환형이 \`void\`인 \`print_line\`은 본문을 모두 실행하면 끝난다.

반환값은 다른 식에도 사용할 수 있다. \`max_of(max_of(4, 9), 7)\`은 안쪽 호출의 반환값 9를 인자로 사용하므로 \`max_of(9, 7)\`과 같다. 저장하지도 사용하지도 않은 반환값은 사라진다.

:::warn 흔한 오해: return을 빠뜨려도 결과가 반환된다
반환형이 \`void\`가 아닌 함수가 \`return\` 없이 끝나면 반환값은 정해져 있지 않다. 우연히 맞는 값이 나올 수도 있다. ‘return 없이 끝날 수 있다’는 경고가 나오면 모든 경우에 \`return\`이 있는지 확인한다.
:::

### 인자의 값은 복사되어 전달된다

함수가 매개변수를 바꾸면 인자로 전달한 변수도 바뀌는지 확인한다. 아래 코드의 \`add_ten\`은 전달받은 값에 10을 더해 출력한다.

\`\`\`c-run
#include <stdio.h>

void add_ten(int n) {
    n = n + 10;
    printf("함수 안 %d\n", n);
}

int main(void) {
    int score = 80;
    add_ten(score);
    printf("main   %d\n", score);
    return 0;
}
\`\`\`

\`\`\`output
함수 안 90
main   80
\`\`\`

\`main\`의 \`score\`는 80 그대로다. \`add_ten(score)\`는 \`score\`의 값 80을 복사해 매개변수 \`n\`에 저장한다. \`n\`은 \`score\`와 다른 변수이므로 90이 되어도 \`score\`는 바뀌지 않는다. 이 방식을 **값에 의한 전달(pass by value)**이라 한다.

바꾼 값을 \`main\`에서 사용하려면 반환형을 \`int\`로 바꾸고 \`return n;\`으로 반환한 뒤, \`score = add_ten(score);\`처럼 대입한다. 함수가 호출한 쪽의 변수를 직접 바꾸는 방법은 [[lesson:c-out-parameters]]에서 다룬다.

### 호출하기 전에 선언한다

컴파일러는 코드를 위에서 아래로 처리하므로, 호출하는 줄보다 위에 함수의 정의나 선언이 없으면 오류를 낸다. 정의를 \`main\` 아래에 두려면 위에 **함수 원형(function prototype)**을 작성한다. 함수 원형은 본문 없이 이름, 매개변수의 자료형, 반환형만 적은 선언이다. 정의의 첫 줄에서 \`{\`를 지우고 세미콜론을 붙이면 된다.

아래 코드의 \`half\`는 정수를 2로 나눈 값을 반환한다. 원형과 정의의 위치를 확인한다.

\`\`\`c-run
#include <stdio.h>

double half(int n);             // 원형: 이름과 자료형만 선언한다

int main(void) {
    printf("%.1f\n", half(5));
    return 0;
}

double half(int n) {            // 정의: 본문까지 작성한다
    return n / 2.0;
}
\`\`\`

\`\`\`output
2.5
\`\`\`

원형이 있으므로 정의보다 위에서 \`half(5)\`를 호출할 수 있다. \`5 / 2.0\`은 정수끼리의 나눗셈이 아니므로 2.5다.

### 지역 변수는 함수가 끝나면 사라진다

함수나 \`{ }\` 안에서 선언해 그 안에서만 사용할 수 있는 변수를 **지역 변수(local variable)**라 한다. 지역 변수와 매개변수는 함수를 호출할 때 만들어지고, 함수가 끝나면 사라진다. 같은 함수를 다시 호출해도 앞 호출에서 저장한 값은 남아 있지 않다.

이 변수들은 **스택(stack)**에 저장된다. 스택은 호출한 함수의 지역 변수와, 그 함수가 끝난 뒤 이어서 실행할 위치를 저장하는 메모리 영역이다. 함수가 끝나면 그 공간은 다음에 호출하는 함수가 다시 사용한다.

코드에서 이름을 사용할 수 있는 구역을 **범위(scope)**라 한다. 지역 변수의 범위는 선언한 곳부터 그 변수를 감싼 \`{ }\`의 끝까지다. 범위 밖에서 이름을 사용하면 컴파일 오류가 난다. 서로 다른 함수의 \`i\`는 이름만 같은 다른 변수다.

다음은 1부터 3까지 더하려고 했지만 0을 출력하는 코드다.

\`\`\`c
int total = 0;
for (int i = 1; i <= 3; i++) {
    int total = 0;       // 안쪽 total: 반복할 때마다 새로 만들어진다
    total = total + i;   // 안쪽 total에 더한다
}
printf("%d\n", total);   // 바깥 total을 출력하므로 0
\`\`\`

:::warn 흔한 오해: 이름이 같으면 같은 변수다
안쪽 \`{ }\`에서 \`int total\`이라고 다시 선언하면 바깥의 \`total\`과 다른 **새 변수**가 만들어진다. 안쪽에서 더한 값은 새 변수와 함께 사라진다. 이미 있는 변수에 대입할 때는 자료형을 다시 적지 않는다.
:::

### 함수가 끝나도 값이 남는 변수

함수를 호출한 횟수를 세려면 함수가 끝나도 값이 남는 변수가 필요하다. 이런 변수는 두 가지다.

- **static 지역 변수**: 함수 안에서 자료형 앞에 \`static\`을 붙여 선언한 변수
- **전역 변수(global variable)**: 모든 함수의 바깥에서 선언해 여러 함수가 사용할 수 있는 변수

아래 코드의 \`visit\`은 세 종류의 변수에 1씩 더해 출력한다. 세 번 호출했을 때 어느 값이 늘어나는지 확인한다.

\`\`\`c-run
#include <stdio.h>

int visits = 0;             // 전역 변수: 모든 함수가 사용할 수 있다

void visit(void) {
    int today = 0;          // 지역 변수: 호출할 때마다 새로 만들어진다
    static int total = 0;   // static 지역 변수: 한 번만 만들어지고 값이 남는다
    today++;
    total++;
    visits++;
    printf("%d %d %d\n", today, total, visits);
}

int main(void) {
    visit();
    visit();
    visit();
    return 0;
}
\`\`\`

\`\`\`output
1 1 1
1 2 2
1 3 3
\`\`\`

\`today\`는 호출할 때마다 0으로 새로 만들어지므로 언제나 1이다. \`total\`과 \`visits\`는 앞 호출의 값이 남아 있어 1, 2, 3으로 늘어난다. \`static int total = 0;\`의 초기화는 한 번만 하므로, 다시 호출해도 \`total\`은 0이 되지 않는다. 세 종류의 차이는 다음과 같다.

| 종류 | 값이 남는 기간 | 이름의 범위 | 초깃값이 없으면 |
| --- | --- | --- | --- |
| 지역 변수 | 선언한 \`{ }\`가 끝날 때까지 | 선언한 \`{ }\` 안 | 정해지지 않은 값 |
| \`static\` 지역 변수 | 프로그램이 끝날 때까지 | 선언한 \`{ }\` 안 | 0 |
| 전역 변수 | 프로그램이 끝날 때까지 | 선언한 곳 아래의 모든 함수 | 0 |

전역 변수는 어느 함수에서나 바꿀 수 있어, 값이 틀렸을 때 바꾼 곳을 찾기 어렵다. 필요한 값은 매개변수로 전달하고 결과는 \`return\`으로 반환하는 방법을 먼저 사용한다.
`,
  experiment: {
    title: "함수를 호출할 때 스택에 저장되는 변수",
    diagram: "c-call-stack",
    instructions: md`
그림의 \`square\`는 전달받은 수 \`n\`의 제곱을 반환하는 함수입니다. \`main\`은 \`square\`를 두 번 호출해 반환값을 \`first\`와 \`second\`에 저장합니다.

1. 단계를 하나씩 넘기며 \`square\`가 시작될 때 어떤 변수가 추가되고, 끝날 때 어떤 변수가 사라지는지 확인하십시오.
2. 두 번째 호출의 \`n\`이 첫 번째 호출의 \`n\`과 값이 다른 이유를 설명하십시오.
3. \`first\`에 값이 저장되기 전과 저장된 뒤의 상태를 비교하십시오.
`,
    expected: md`
- 함수를 호출할 때마다 그 함수의 변수가 새로 만들어지고, \`return\`으로 함수가 끝나면 함께 사라진다. 두 호출의 \`n\`은 서로 다른 변수이며, 각각 인자 3과 4를 복사한 값이 저장된다.
- \`square\`가 끝난 뒤에도 9와 16을 사용할 수 있는 것은 반환값을 \`first\`와 \`second\`에 저장했기 때문이다.
- 값을 저장하기 전의 변수에는 정해지지 않은 값이 들어 있으므로 읽지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`next`에는 `static` 변수가 있고, `twice`는 매개변수의 값을 바꾸어 반환합니다. 다음 프로그램을 실행했을 때 출력되는 내용을 줄바꿈까지 그대로 입력하십시오.",
      code: c`
#include <stdio.h>

int next(void) {
    static int count = 10;
    count += 5;
    return count;
}

int twice(int n) {
    n = n * 2;
    return n;
}

int main(void) {
    int n = next();
    twice(n);
    printf("%d\n", n);
    printf("%d\n", twice(next()));
    return 0;
}
`,
      expected: "15\n40",
      explanation: "첫 줄은 15, 둘째 줄은 40이다. `static` 변수 `count`에는 10이 한 번만 저장되고, 함수가 끝나도 값이 남는다. 그래서 첫 번째 `next()`는 15를, 두 번째 `next()`는 20을 반환한다.\n\n`twice(n);`은 `n`의 값 15를 복사해 전달하고 반환값 30을 저장하지 않으므로 `main`의 `n`은 15 그대로다. 둘째 줄은 `twice(20)`의 반환값이다. 첫 줄을 30으로 예상했다면 `twice`가 `main`의 `n`을 바꾼다고 본 것이다. 둘째 줄을 30으로 예상했다면 `count`가 다시 10에서 시작한다고 본 것이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`main`의 변수 `score`를 0으로 바꾸려고 `void reset(int score) { score = 0; }`을 정의하고 `reset(score);`로 호출했다. 그런데 `main`의 `score`는 0이 되지 않았다. 이유를 설명하고, 지금까지 배운 방법으로 고친 함수와 그 함수를 호출하는 코드를 작성하라.",
      answer: md`
함수를 호출하면 인자의 값이 복사되어 매개변수에 저장된다. \`reset\`의 \`score\`는 \`main\`의 \`score\`와 이름만 같은 다른 변수다. \`reset\`은 자신의 매개변수만 0으로 바꾸고, 그 변수는 함수가 끝나면 사라진다. 그래서 \`main\`의 \`score\`는 바뀌지 않는다.

값을 반환하는 함수로 고친다. \`int reset(void) { return 0; }\`으로 정의하고 \`score = reset();\`으로 호출한다. 반환값을 \`score\`에 대입해야 \`main\`의 \`score\`가 0이 된다.
`,
      keyPoints: [
        "인자의 값이 복사되므로 두 `score`는 서로 다른 변수라고 설명했다.",
        "`return`으로 값을 반환하는 함수로 고쳤다.",
        "호출하는 쪽에서 반환값을 변수에 대입했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "함수 `void add(int n) { n += 5; }`를 정의하고 `main`에서 `int a = 1; add(a);`를 실행했다. 그 뒤 `a`의 값은?",
      choices: ["1", "5", "6", "정해지지 않은 값"],
      answer: 0,
      explanation: "`add(a)`는 `a`의 값 1을 복사해 매개변수 `n`에 저장한다. `n`은 6이 되지만 함수가 끝나면 사라지고, `a`는 1로 남는다. `a`가 6이 되려면 `add`가 `return n;`으로 값을 반환하고, `a = add(a);`로 대입해야 한다. 5는 더하는 수이며 `a`에 저장되지 않는다. `a`는 1로 초기화했으므로 정해지지 않은 값도 아니다.",
    },
    {
      key: "c2",
      question: "`main`이 아닌 함수에서 `return 값;`을 실행하면 어떻게 되는가?",
      choices: [
        "값을 저장해 두고 함수의 나머지 문장을 계속 실행한다.",
        "값을 화면에 출력하고 함수가 끝난다.",
        "값을 호출한 곳에 반환하고 함수가 바로 끝난다.",
        "프로그램 전체가 끝난다.",
      ],
      answer: 2,
      explanation: "`return`은 값을 호출한 곳에 반환하고 함수를 바로 끝낸다. 그 아래의 문장은 실행하지 않는다. `return`은 화면에 아무것도 출력하지 않으므로, 출력하려면 `printf`를 호출해야 한다. 프로그램 전체가 끝나는 것은 `main`에서 `return`을 실행했을 때다.",
    },
    {
      key: "c3",
      question: "`main`보다 아래에 정의한 함수를 `main`에서 호출하려면 어떻게 해야 하는가?",
      choices: [
        "`main` 위에 함수 원형을 작성한다.",
        "함수 이름 앞에 `static`을 붙인다.",
        "`main` 안에서 함수를 다시 정의한다.",
        "아무것도 하지 않아도 된다.",
      ],
      answer: 0,
      explanation: "컴파일러는 소스 코드를 위에서 아래로 처리하므로, 호출하는 줄보다 위에 함수의 이름, 매개변수의 자료형, 반환형을 알리는 원형이 있어야 한다. 원형이 없으면 컴파일 오류가 나므로 아무것도 하지 않으면 안 된다. `static`을 붙여도 호출하는 줄보다 위에 선언이 생기지는 않는다. C에서는 함수 안에서 다른 함수를 정의할 수 없다.",
    },
    {
      key: "c4",
      question: "함수를 호출한 횟수를 세려고 함수 안에 `int count = 0; count++;`를 작성했더니, 몇 번을 호출해도 `count`가 1이다. 전역 변수를 사용하지 않고 고치는 방법은?",
      choices: [
        "`const int count = 0;`으로 바꾼다.",
        "`count`를 `long long`으로 바꾼다.",
        "`return count;`를 추가한다.",
        "`static int count = 0;`으로 바꾼다.",
      ],
      answer: 3,
      explanation: "지역 변수는 함수를 호출할 때마다 새로 만들어져 0에서 시작한다. `static`을 붙이면 한 번만 만들어지고 함수가 끝나도 값이 남으므로 1, 2, 3으로 늘어난다. `const` 변수는 값을 바꿀 수 없어 `count++`가 컴파일 오류가 된다. `long long`은 저장할 수 있는 수의 범위만 넓힌다. `return count;`를 추가해도 `count`는 매번 0에서 시작하므로 1만 반환한다.",
    },
    {
      key: "c5",
      question: "함수에 값을 전달하고 결과를 받을 때, 전역 변수보다 매개변수와 반환값을 먼저 사용하는 이유는?",
      choices: [
        "전역 변수는 함수가 끝나면 사라지기 때문이다.",
        "함수가 전달받는 값과 반환하는 값이 분명해, 틀린 값을 만든 곳을 찾기 쉽기 때문이다.",
        "전역 변수에는 정수만 저장할 수 있기 때문이다.",
        "매개변수는 메모리를 사용하지 않기 때문이다.",
      ],
      answer: 1,
      explanation: "매개변수와 반환값만 사용하는 함수는 첫 줄에서 전달받는 값과 반환하는 값의 자료형을 알 수 있다. 같은 인자로 호출하면 결과도 같으므로 따로 시험할 수 있다. 전역 변수는 어느 함수에서나 바꿀 수 있어, 값이 틀렸을 때 확인할 곳이 많아진다. 전역 변수는 프로그램이 끝날 때까지 남고, 모든 자료형으로 선언할 수 있다. 매개변수도 변수이므로 메모리에 저장된다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 함수(C)",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c",
      note: "함수의 정의, 함수 원형, 매개변수",
    },
    {
      title: "Microsoft Learn · 수명, 범위, 표시 영역 및 링크",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/lifetime-scope-visibility-and-linkage",
      note: "변수의 값이 남는 기간과 이름을 사용할 수 있는 범위",
    },
    {
      title: "Beej's Guide to C Programming · Functions (영문)",
      url: "https://beej.us/guide/bgc/html/split/functions.html",
      note: "인자의 값 복사와 함수 원형 (영문)",
    },
  ],
});
