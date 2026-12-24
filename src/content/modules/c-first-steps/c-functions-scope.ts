import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-functions-scope";

export default defineLesson({
  id: "c-functions-scope",
  title: "함수와 변수의 범위",
  tier: "core",
  requires: ["c-control-flow"],
  goal: "일을 함수로 나누어 작성하고, 함수의 변수가 언제 생기고 사라지는지 근거로 결과를 예측한다.",
  why: "프로그램이 길어지면 같은 계산을 여러 곳에 적게 되고, 한 곳만 고쳐 틀린 결과가 나온다. 계산을 함수 하나에 모으면 한 번만 고치고 따로 시험할 수 있다.",
  body: md`
### 함수를 만들고 부른다

\`\`\`c-run
#include <stdio.h>

int max_of(int a, int b) {
    if (a > b) {
        return a;
    }
    return b;
}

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

\`int max_of(int a, int b)\`의 부분마다 이름이 있다.

| 부분 | 이름 | 뜻 |
| --- | --- | --- |
| \`int\` | 반환형 | 돌려주는 값의 자료형. 돌려줄 값이 없으면 \`void\`를 적는다. |
| \`max_of\` | 함수 이름 | 부를 때 쓰는 이름 |
| \`int a, int b\` | 매개변수 | 넘겨받을 값을 담는 변수. 없으면 \`void\`를 적는다. |
| \`return a;\` | 반환 | 값을 돌려주고 **함수를 바로 끝낸다**. 뒤의 문장은 실행하지 않는다. |

\`max_of(3, 8)\`은 함수를 실행한 뒤 돌려받은 값 8로 바뀐다. 그래서 변수에 넣거나, 다른 함수에 그대로 넘길 수 있다. 결과를 넣지도 쓰지도 않으면 계산한 값은 사라진다.

### 넘긴 값은 복사된다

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

\`add_ten(score)\`는 변수 \`score\`가 아니라 **그 값 80**을 넘긴다. \`n\`은 80이 들어 있는 다른 변수이므로 \`n\`을 바꾸어도 \`score\`는 그대로다. 결과를 받으려면 \`return\`으로 돌려주고 \`score = add_ten(score);\`처럼 다시 넣는다. 함수가 바깥 변수를 직접 바꾸게 하는 방법은 [[lesson:c-out-parameters]]에서 다룬다.

### 부르기 전에 선언한다

컴파일러는 위에서 아래로 읽는다. 아직 나오지 않은 함수를 부르면 이름을 모른다는 오류가 난다. 본문을 아래에 두려면 **원형(prototype)**을 먼저 적는다. 원형은 첫 줄에 세미콜론을 붙인 것이다.

\`\`\`c-run
#include <stdio.h>

double half(int n);             // 원형: 이런 함수가 있다고 알린다

int main(void) {
    printf("%.1f\n", half(5));
    return 0;
}

double half(int n) {            // 정의: 실제로 하는 일
    return n / 2.0;
}
\`\`\`

\`\`\`output
2.5
\`\`\`

### 지역 변수는 함수와 함께 사라진다

함수 안에서 만든 **지역 변수**와 매개변수는 함수를 부를 때 만들어지고, 함수가 끝나면 사라진다. 이 변수들이 놓이는 곳을 **스택(stack)**이라고 한다. 함수를 부르면 그 함수의 변수가 스택 위에 쌓이고, 끝나면 그만큼 비워진다. 같은 함수를 두 번 불러도 첫 번째에 쓰던 변수의 값은 남아 있지 않다.

이름을 쓸 수 있는 구간을 **범위(scope)**라고 한다. 지역 변수의 범위는 선언한 자리부터 그 변수를 감싼 \`{ }\`의 끝까지다. 그래서 서로 다른 함수의 \`i\`나 \`total\`은 이름만 같고 관계가 없다.

### 사라지지 않는 변수

\`\`\`c-run
#include <stdio.h>

int visits = 0;             // 전역 변수: 모든 함수가 함께 쓴다

void visit(void) {
    int today = 0;          // 지역 변수: 부를 때마다 새로 만든다
    static int total = 0;   // static 지역 변수: 한 번만 만들고 값이 남는다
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

| 종류 | 언제까지 남는가 | 어디서 쓸 수 있는가 | 처음 값을 적지 않으면 |
| --- | --- | --- | --- |
| 지역 변수 | 함수가 끝날 때까지 | 선언한 \`{ }\` 안 | 정해지지 않은 값 |
| \`static\` 지역 변수 | 프로그램이 끝날 때까지 | 선언한 \`{ }\` 안 | 0 |
| 전역 변수 | 프로그램이 끝날 때까지 | 파일의 모든 함수 | 0 |

전역 변수는 어느 함수에서나 바꿀 수 있어, 값이 틀렸을 때 바꾼 곳을 찾기 어렵다. 필요한 값은 매개변수로 넘기고 결과는 \`return\`으로 받는 쪽을 먼저 생각한다.

:::warn 흔한 오해: 이름이 같으면 같은 변수다
안쪽 \`{ }\`에서 \`int total = 0;\`이라고 다시 선언하면 바깥의 \`total\`을 **가리는 새 변수**가 만들어진다. 안쪽에서 더한 값은 안쪽 변수와 함께 사라지고 바깥의 \`total\`은 0으로 남는다. 이미 있는 변수에 넣을 때는 자료형을 다시 적지 않는다.
:::

:::warn 흔한 오해: return을 빠뜨려도 알아서 돌려준다
값을 돌려주기로 한 함수가 \`return\` 없이 끝나면 돌려받은 값은 정해져 있지 않다. 우연히 맞는 값이 나올 수도 있어 찾기 어렵다. ‘return 없이 끝날 수 있다’는 경고가 나오면 모든 경우에 \`return\`이 있는지 확인한다.
:::
`,
  experiment: {
    title: "함수를 부를 때 스택에 쌓이는 변수",
    diagram: "c-call-stack",
    instructions: md`
1. 단계를 하나씩 넘기며 \`square\`가 시작될 때 무엇이 쌓이고, 끝날 때 무엇이 사라지는지 확인하십시오.
2. \`square\`는 두 번 불립니다. 두 번째 \`n\`의 값이 첫 번째와 다른 까닭을 설명하십시오.
3. \`first\`에 값이 들어가기 전과 뒤의 상태를 비교하십시오.
`,
    expected: md`
- 부를 때마다 그 함수의 변수가 새로 만들어지고, \`return\`하면 함께 사라진다. 두 번의 \`n\`은 서로 다른 변수이고 각각 3과 4의 복사본이다.
- 함수가 끝나도 9와 16이 남은 것은 \`return\`으로 돌려받아 \`first\`와 \`second\`에 넣었기 때문이다.
- 값을 넣기 전의 변수에는 정해지지 않은 값이 있으므로 읽지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 글을 줄바꿈까지 그대로 적으십시오.",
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
      explanation: "`static` 변수는 한 번만 10으로 만들어지고 값이 남아 15, 20이 차례로 나온다. `twice(n);`은 돌려받은 값을 쓰지 않으므로 `n`은 15 그대로다. 두 번째 줄은 `twice(20)`의 결과인 40이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`void reset(int score) { score = 0; }`을 만들고 `reset(score);`를 불렀지만 `score`가 0이 되지 않았다. 까닭을 설명하고, 지금까지 배운 방법으로 고친 함수와 부르는 코드를 쓰라.",
      answer: md`
함수를 부르면 값이 복사되어 매개변수에 들어간다. \`reset\` 안의 \`score\`는 이름만 같은 다른 변수이고, 함수가 끝나면 사라진다. 그래서 \`main\`의 \`score\`는 바뀌지 않는다.

값을 돌려주는 함수로 고친다. \`int reset(void) { return 0; }\`을 만들고 \`score = reset();\`으로 부른다. 돌려받은 값을 변수에 넣어야 한다.
`,
      keyPoints: [
        "넘긴 값이 복사되어 서로 다른 변수라고 썼다.",
        "return으로 돌려주는 함수로 고쳤다.",
        "부르는 쪽에서 돌려받은 값을 변수에 넣었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`void add(int n) { n += 5; }`를 만들고 `int a = 1; add(a);`를 실행한 뒤 `a`의 값은?",
      choices: ["1", "5", "6", "정해지지 않은 값"],
      answer: 0,
      explanation: "`add`가 받은 `n`은 `a`의 값을 복사한 새 변수다. `n`은 6이 되지만 함수가 끝나면 사라지고 `a`는 1로 남는다. 6이 되려면 `return n;`으로 돌려주고 `a = add(a);`로 받아야 한다.",
    },
    {
      key: "c2",
      question: "`return`을 만나면 함수는 어떻게 되는가?",
      choices: [
        "값을 기억해 두고 나머지 문장을 마저 실행한다.",
        "값을 출력하고 끝난다.",
        "값을 돌려주고 그 자리에서 끝난다.",
        "프로그램 전체가 끝난다.",
      ],
      answer: 2,
      explanation: "`return`은 함수를 바로 끝내고 부른 자리로 값을 돌려준다. 화면에는 아무것도 출력하지 않으며, 출력하려면 `printf`가 필요하다. 프로그램 전체가 끝나는 것은 `main`에서 `return`했을 때다.",
    },
    {
      key: "c3",
      question: "`main`보다 아래에 정의한 함수를 `main`에서 부르려면?",
      choices: [
        "`main` 위에 함수의 원형을 적는다.",
        "함수 이름 앞에 `static`을 붙인다.",
        "`main` 안에서 함수를 다시 정의한다.",
        "아무것도 하지 않아도 된다.",
      ],
      answer: 0,
      explanation: "컴파일러는 위에서부터 읽으므로, 부르기 전에 반환형과 매개변수를 알려 주는 원형이 있어야 한다. 함수 안에서는 다른 함수를 정의할 수 없다. 오래된 컴파일러는 원형이 없어도 짐작해 받아들였지만 지금은 오류다.",
    },
    {
      key: "c4",
      question: "함수를 부른 횟수를 세려고 함수 안에 `int count = 0; count++;`를 적었더니 언제나 1이다. 전역 변수를 쓰지 않고 고치는 방법은?",
      choices: [
        "`const int count = 0;`으로 바꾼다.",
        "`count`를 `long long`으로 바꾼다.",
        "`return count;`를 추가한다.",
        "`static int count = 0;`으로 바꾼다.",
      ],
      answer: 3,
      explanation: "지역 변수는 부를 때마다 새로 만들어져 0부터 시작한다. `static`을 붙이면 한 번만 만들어지고 함수가 끝나도 값이 남는다. `const`는 값을 바꿀 수 없게 하므로 `count++`가 오류가 된다.",
    },
    {
      key: "c5",
      question: "전역 변수보다 매개변수와 반환값을 먼저 쓰라고 하는 까닭은?",
      choices: [
        "전역 변수는 함수가 끝나면 사라지기 때문이다.",
        "함수가 무엇을 받고 바꾸는지 첫 줄에 드러나, 틀린 값을 만든 곳을 찾기 쉽기 때문이다.",
        "전역 변수는 정수만 담을 수 있기 때문이다.",
        "매개변수를 쓰면 메모리를 쓰지 않기 때문이다.",
      ],
      answer: 1,
      explanation: "전역 변수는 어느 함수든 바꿀 수 있어 값이 틀렸을 때 확인할 곳이 많아진다. 매개변수와 반환값만 쓰는 함수는 같은 값을 넣으면 같은 결과가 나와 따로 시험할 수 있다. 전역 변수는 프로그램이 끝날 때까지 남고, 모든 자료형을 담을 수 있다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 함수(C)",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c",
      note: "함수의 정의, 원형, 매개변수",
    },
    {
      title: "Microsoft Learn · 수명, 범위, 표시 영역 및 링크",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/lifetime-scope-visibility-and-linkage",
      note: "변수가 남아 있는 기간과 쓸 수 있는 구간",
    },
    {
      title: "Beej's Guide to C Programming · Functions (영문)",
      url: "https://beej.us/guide/bgc/html/split/functions.html",
      note: "값의 복사와 원형 (영문)",
    },
  ],
});
