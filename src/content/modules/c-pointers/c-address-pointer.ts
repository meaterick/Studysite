import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-address-pointer";

export default defineLesson({
  id: "c-address-pointer",
  title: "주소와 포인터",
  tier: "core",
  requires: ["c-arrays"],
  goal: "&로 주소를 얻고 *로 그 자리의 값을 읽고 바꾸며, 가리키는 곳이 없는 포인터를 가려낸다.",
  why: "scanf에 &를 붙이고 배열을 함수에 넘길 때 이미 주소를 썼다. 주소를 직접 다루면 함수가 호출한 쪽의 변수를 바꿀 수 있고, 연결 리스트처럼 이어진 자료도 만들 수 있다. 가리키는 곳을 잘못 다루는 실수는 C에서 가장 흔한 오류의 원인이다.",
  body: md`
### 변수마다 주소가 있다

메모리는 1바이트짜리 칸이 한 줄로 이어진 것이고, 칸마다 번호가 있다. 이 번호가 **주소**다. 변수의 주소는 그 변수가 차지한 첫 칸의 번호이고, 이름 앞에 \`&\`를 붙여 얻는다.

주소를 담는 변수가 **포인터**다. \`int *p\`는 \`int\`가 있는 자리의 주소를 담는다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int a = 5;
    int *p = &a;            // p에 a의 주소를 넣는다
    printf("%d\n", *p);     // p가 가리키는 자리의 값
    *p = 7;                 // 그 자리에 7을 쓴다
    printf("%d\n", a);      // a가 바뀌었다
    return 0;
}
\`\`\`

\`\`\`output
5
7
\`\`\`

| 적은 것 | 뜻 | 위 코드에서 |
| --- | --- | --- |
| \`&a\` | \`a\`의 주소 | \`p\`에 넣은 값 |
| \`p\` | 포인터에 든 주소 | \`&a\`와 같다. |
| \`*p\` | \`p\`가 가리키는 자리. 읽을 수도, 쓸 수도 있다. | \`a\`와 같은 칸 |

\`*\`는 두 곳에서 다른 뜻으로 쓰인다. **선언** \`int *p\`에서는 "\`p\`는 포인터다"라는 표시이고, **식** \`*p = 7\`에서는 "가리키는 자리로 가라"는 연산이다.

### 가리키는 곳을 바꾸는 것과 값을 바꾸는 것

\`p = …\`는 가리키는 곳을 바꾸고, \`*p = …\`는 가리키는 곳에 있는 값을 바꾼다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int a = 1, b = 2;
    int *p = &a;
    *p = b;                      // a의 자리에 b의 값을 복사한다
    printf("%d %d\n", a, b);
    p = &b;                      // 이제 b를 가리킨다. a와 b는 그대로다
    *p = 9;
    printf("%d %d\n", a, b);
    return 0;
}
\`\`\`

\`\`\`output
2 2
2 9
\`\`\`

### 함수가 호출한 쪽의 변수를 바꾼다

함수에 값을 넘기면 복사본이 전달되므로, 함수 안에서 바꾸어도 원래 변수는 그대로다. **주소를 넘기면** 함수가 그 자리에 직접 쓸 수 있다.

\`\`\`c-run
#include <stdio.h>

void swap(int *a, int *b) {
    int kept = *a;
    *a = *b;
    *b = kept;
}

int main(void) {
    int x = 1, y = 2;
    swap(&x, &y);                // 값이 아니라 주소를 넘긴다
    printf("%d %d\n", x, y);
    return 0;
}
\`\`\`

\`\`\`output
2 1
\`\`\`

\`scanf("%d", &n)\`에 \`&\`가 필요한 까닭도 같다. 읽은 값을 어디에 쓸지 알려 주는 것이다.

### 가리키는 곳이 없는 포인터

| 상태 | 생기는 때 | 할 일 |
| --- | --- | --- |
| \`NULL\` | "가리키는 것이 없다"고 직접 넣거나, 함수가 찾지 못했을 때 | \`*p\`를 쓰기 전에 \`if (p != NULL)\`로 확인한다. |
| 정해지지 않은 값 | \`int *p;\`만 적고 주소를 넣지 않았을 때 | 선언할 때 주소나 \`NULL\`을 넣는다. |
| 사라진 자리 | 끝난 함수의 지역 변수를 가리킬 때 | 지역 변수의 주소를 돌려주지 않는다. |

세 경우 모두 \`*p\`를 쓰면 안 된다. 보통의 환경에서 \`NULL\`은 대개 바로 멈추지만, 나머지 둘은 엉뚱한 값을 읽거나 남의 자리를 바꾸고도 계속 실행된다. 이 사이트에서는 모두 줄 번호를 알려 준다.

\`\`\`c-run
#include <stdio.h>

int *make(void) {
    int value = 42;
    return &value;               // 함수가 끝나면 value의 자리는 없어진다
}

int main(void) {
    int *p = make();
    printf("%d\n", *p);
    return 0;
}
\`\`\`

\`\`\`output
경고 · 5번째 줄: 함수가 끝나면 사라지는 변수 'value'의 주소를 돌려줍니다.
    return &value;               // 함수가 끝나면 value의 자리는 없어진다
            ^~~~~
    address of stack memory associated with local variable 'value' returned
10번째 줄: 이미 끝난 함수의 지역 변수를 읽으려고 했습니다. 지역 변수의 주소는 함수가 끝나면 쓸 수 없습니다.
\`\`\`

"찾은 것이 없다"를 알릴 때는 \`NULL\`이 알맞다. 배열의 칸은 배열이 살아 있는 동안 남아 있으므로, 찾은 칸의 주소 \`&values[i]\`는 돌려주어도 된다.

:::warn 흔한 오해: int *p, q;는 포인터 두 개다
\`*\`는 바로 뒤의 이름에만 붙는다. \`p\`는 포인터이고 \`q\`는 그냥 \`int\`다. 한 줄에 하나씩 선언하면 헷갈리지 않는다.
:::

:::warn 흔한 오해: *p = &a로 가리키게 한다
\`int *p = &a;\`는 선언이라 \`p\`에 주소를 넣는다. 이미 선언한 포인터에는 \`p = &a;\`라고 쓴다. \`*p = &a;\`는 가리키는 자리의 \`int\`에 주소를 넣으려는 식이라 컴파일되지 않는다.
:::
`,
  exercises,
  experiment: {
    title: "포인터 문장을 차례로 실행하기",
    diagram: "c-pointer-boxes",
    instructions: md`
1. \`p = &a;\` 다음에 \`*p = 7;\`을 실행하고 바뀐 칸을 확인하십시오.
2. 처음으로 되돌린 뒤 \`p = &a;\`, \`p = &b;\`, \`*p = 7;\`을 차례로 실행하고, 바뀐 변수가 무엇인지 비교하십시오.
3. \`p = NULL;\` 다음에 \`*p = 7;\`을 실행해 보십시오.
`,
    expected: md`
- \`p = …\`를 실행하면 \`p\`의 칸에 든 주소만 바뀌고, \`*p = …\`를 실행하면 그 주소에 있는 변수가 바뀐다.
- \`p = &b;\` 뒤의 \`*p = 7;\`은 \`b\`를 바꾼다. \`a\`는 그대로다.
- \`NULL\`은 변수가 없는 주소라 값을 쓸 수 없다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int a = 3, b = 8;
    int *p = &a;
    int *q = p;
    p = &b;
    *q = *p + 1;
    printf("%d %d %d\n", a, b, *q);
    return 0;
}
`,
      expected: "9 8 9",
      explanation: "`q = p`는 주소를 복사하므로 `q`는 `a`를 가리킨다. 그 뒤에 `p`가 `b`로 옮겨 가도 `q`는 그대로다. `*q = *p + 1`은 `a`에 8 + 1을 넣는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`void reset(int n) { n = 0; }`을 부른 뒤에도 변수가 0이 되지 않는다. 까닭을 설명하고, 함수와 부르는 코드를 고쳐 쓰라.",
      answer: md`
함수에 값을 넘기면 매개변수 \`n\`에 복사된다. 함수는 복사본을 0으로 바꾸고 끝나므로 호출한 쪽의 변수는 그대로다.

주소를 넘겨 그 자리에 쓰게 한다.

\`\`\`c
void reset(int *n) { *n = 0; }

reset(&count);
\`\`\`
`,
      keyPoints: [
        "매개변수에 값이 복사된다고 썼다.",
        "매개변수를 int *로 바꾸고 *n에 썼다.",
        "부를 때 &로 주소를 넘겼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`int x = 4; int *p = &x;` 다음에 `x`를 10으로 바꾸는 문장은?",
      choices: ["`p = 10;`", "`&p = 10;`", "`*p = 10;`", "`*x = 10;`"],
      answer: 2,
      explanation: "`*p`가 가리키는 자리, 곧 `x`에 쓴다. `p = 10`은 가리키는 곳을 10번지로 바꾸려는 문장이라 오류다. `x`는 포인터가 아니므로 `*x`는 쓸 수 없다.",
    },
    {
      key: "c2",
      question: "`int a = 1, b = 5; int *p = &a; p = &b;`를 실행한 뒤 `a`와 `*p`는?",
      choices: ["1과 5", "5와 5", "1과 1", "5와 1"],
      answer: 0,
      explanation: "`p = &b`는 가리키는 곳만 바꾸므로 `a`는 1 그대로이고 `*p`는 `b`의 값 5다. `a`를 5로 만들려면 `p`가 `a`를 가리킬 때 `*p = b;`를 실행한다.",
    },
    {
      key: "c3",
      question: "`int *p;`만 선언하고 `*p = 3;`을 실행하면?",
      choices: [
        "`p`가 새 `int`를 만들어 3을 담는다.",
        "정해지지 않은 자리에 쓰므로 무슨 일이 생길지 알 수 없다.",
        "`p`에 3이 들어간다.",
        "언제나 0번지에 3을 쓴다.",
      ],
      answer: 1,
      explanation: "포인터를 선언해도 가리킬 자리는 생기지 않는다. 넣은 적이 없는 값을 주소로 여겨 쓰게 된다. 먼저 `int n; int *p = &n;`처럼 가리킬 곳을 정한다.",
    },
    {
      key: "c4",
      question: "찾는 값이 없으면 `NULL`을 돌려주는 `int *found = find(a, n, 7);` 다음에 할 일은?",
      choices: [
        "`*found`가 0인지 확인한다.",
        "`found`를 0으로 바꾼다.",
        "`&found`가 `NULL`인지 확인한다.",
        "`found != NULL`인지 확인한 뒤 `*found`를 쓴다.",
      ],
      answer: 3,
      explanation: "`NULL`이 가리키는 자리는 없으므로 주소를 먼저 확인한다. `*found == 0`은 확인하려고 이미 그 자리를 읽는다. `&found`는 포인터 변수 자신의 주소라 언제나 `NULL`이 아니다.",
    },
    {
      key: "c5",
      question: "함수가 지역 변수 `int value`의 주소를 돌려주면 안 되는 까닭은?",
      choices: [
        "함수가 끝나면 그 자리가 다른 용도로 쓰이기 때문이다.",
        "지역 변수에는 주소가 없기 때문이다.",
        "`int`는 주소를 가질 수 없기 때문이다.",
        "반환값은 언제나 `int`여야 하기 때문이다.",
      ],
      answer: 0,
      explanation: "지역 변수의 자리는 함수가 끝나면 다음 함수가 다시 쓴다. 주소는 남지만 거기에 있던 값은 보장되지 않는다. 값을 돌려주거나, 호출한 쪽이 넘긴 자리에 쓴다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 포인터 선언",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/pointer-declarations",
      note: "포인터 선언의 문법",
    },
    {
      title: "Beej's Guide to C Programming · Pointers (영문)",
      url: "https://beej.us/guide/bgc/html/split/pointers.html",
      note: "주소, 역참조, NULL (영문)",
    },
    {
      title: "SEI CERT · EXP33-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/EXP33-C.+Do+not+read+uninitialized+memory",
      note: "초기화하지 않은 값을 쓰지 않는 규칙 (영문)",
    },
  ],
});
