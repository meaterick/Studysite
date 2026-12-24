import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-enum-union";

export default defineLesson({
  id: "c-enum-union",
  title: "열거형과 공용체",
  tier: "supplement",
  requires: ["c-structs"],
  goal: "정해진 몇 가지 값을 열거형으로 이름 짓고, 여러 자료형 가운데 하나를 담는 값을 종류 표시와 공용체로 만든다.",
  why: "신호등의 상태를 0, 1, 2로 적으면 코드를 읽을 때마다 뜻을 떠올려야 한다. 표의 한 칸에 숫자나 글이 들어가는 프로그램에서는 지금 무엇이 들었는지도 함께 적어 두어야 한다. 앞의 문제는 열거형으로, 뒤의 문제는 공용체로 푼다.",
  body: md`
### 정해진 값에 이름을 붙인다

**열거형**(\`enum\`)은 정수에 이름을 붙인 자료형이다. 값을 따로 적지 않으면 0부터 1씩 늘어난다.

\`\`\`c-run
#include <stdio.h>

typedef enum { RED, GREEN, YELLOW } Light;     // 0, 1, 2

Light next_light(Light now) {
    switch (now) {
        case RED: return GREEN;
        case GREEN: return YELLOW;
        case YELLOW: return RED;
    }
    return RED;
}

int main(void) {
    const char *names[] = {"빨강", "초록", "노랑"};
    Light now = RED;
    for (int i = 0; i < 4; i++) {
        printf("%d %s\n", now, names[now]);
        now = next_light(now);
    }
    return 0;
}
\`\`\`

\`\`\`output
0 빨강
1 초록
2 노랑
0 빨강
\`\`\`

\`switch\`에 빠진 값이 있으면 컴파일러가 알려 준다. 그래서 열거형을 쓰는 \`switch\`에는 \`default\`를 적지 않는 편이 낫다. \`default\`가 있으면 나중에 값을 늘렸을 때 고칠 곳을 알려 주지 않는다.

\`\`\`c-run
#include <stdio.h>

typedef enum { ADD, REMOVE, LIST } Command;

const char *label(Command command) {
    switch (command) {
        case ADD: return "추가";
        case LIST: return "목록";
    }
    return "?";
}

int main(void) {
    printf("%s\n", label(REMOVE));
    return 0;
}
\`\`\`

\`\`\`output
경고 · 6번째 줄: 열거형의 값 가운데 case가 없는 것이 있습니다.
    switch (command) {
            ^~~~~~~
    enumeration value 'REMOVE' not handled in switch
?
\`\`\`

### 여러 자료형 가운데 하나를 담는다

**공용체**(\`union\`)는 멤버들이 **같은 자리**를 함께 쓴다. 크기는 가장 큰 멤버에 맞추고, 한 번에 하나의 멤버만 담는다. 마지막에 넣은 멤버로 읽어야 뜻이 있는 값이 나온다.

공용체만으로는 지금 무엇이 들었는지 알 수 없으므로, 종류를 나타내는 열거형과 함께 구조체로 묶는다.

\`\`\`c-run
#include <stdio.h>

typedef enum { KIND_INT, KIND_TEXT } Kind;

typedef struct {
    Kind kind;                 // 지금 담긴 것의 종류
    union {
        int number;
        char text[12];
    };
} Cell;

void print_cell(const Cell *cell) {
    switch (cell->kind) {
        case KIND_INT: printf("%d\n", cell->number); break;
        case KIND_TEXT: printf("\"%s\"\n", cell->text); break;
    }
}

int main(void) {
    Cell row[] = {
        {KIND_INT, .number = 2500},
        {KIND_TEXT, .text = "milk"},
    };
    for (int i = 0; i < 2; i++) {
        print_cell(&row[i]);
    }
    printf("%zu바이트\n", sizeof(Cell));
    return 0;
}
\`\`\`

\`\`\`output
2500
"milk"
16바이트
\`\`\`

구조체 안에 이름 없이 넣은 공용체의 멤버는 \`cell->number\`처럼 바로 쓴다. 두 멤버를 나란히 두었다면 4 + 4 + 12 = 20바이트이지만, 자리를 함께 써서 16바이트다.

| | 구조체 | 공용체 |
| --- | --- | --- |
| 멤버의 자리 | 저마다 따로 | 모두 같은 자리 |
| 크기 | 모두 더한 것 이상 | 가장 큰 멤버 이상 |
| 동시에 담는 값 | 모든 멤버 | 하나 |

:::warn 흔한 오해: 열거형 변수에는 정한 값만 들어간다
C의 열거형은 정수이므로 \`Light now = 7;\`도 컴파일된다. 파일이나 입력에서 읽은 수를 열거형에 넣을 때는 범위를 먼저 확인한다. 확인하지 않고 \`names[now]\`를 읽으면 배열의 범위를 벗어난다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

enum { LOW = 1, MIDDLE = 5, HIGH, MAX = 10, OVER };

int main(void) {
    printf("%d %d\n", HIGH, OVER);
    return 0;
}
`,
      expected: "6 11",
      explanation: "값을 적지 않은 이름은 바로 앞의 값보다 1 크다. `HIGH`는 5 다음인 6이고 `OVER`는 10 다음인 11이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "공용체를 종류 표시 없이 쓰면 생기는 문제를 설명하고, 종류를 바꿀 때 함께 해야 할 일을 쓰라.",
      answer: md`
공용체에는 비트만 남고 무엇을 넣었는지는 남지 않는다. 글을 넣은 자리를 정수로 읽으면 글자 코드가 이어진 엉뚱한 수가 나오고, 정수를 넣은 자리를 글로 읽으면 끝 표시를 찾지 못할 수도 있다.

그래서 종류를 나타내는 열거형을 함께 두고, 읽기 전에 언제나 확인한다. 값을 새로 넣을 때는 종류와 멤버를 **함께** 바꾸어야 한다. 이 두 문장을 함수 하나에 모아 두면 하나만 바꾸는 실수를 막는다.
`,
      keyPoints: [
        "무엇을 넣었는지 공용체에 남지 않는다고 썼다.",
        "읽기 전에 종류를 확인한다고 썼다.",
        "값과 종류를 함께 바꾼다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`enum { A, B = 4, C };`에서 `C`의 값은?",
      choices: ["2", "4", "5", "정해지지 않는다."],
      answer: 2,
      explanation: "값을 적지 않은 이름은 앞의 이름보다 1 크다. `A`는 0, `B`는 4, `C`는 5다. 순서대로 0, 1, 2가 되는 것은 아무 값도 적지 않았을 때다.",
    },
    {
      key: "c2",
      question: "`int`(4바이트), `double`(8바이트), `char[12]`를 멤버로 가진 공용체의 크기가 24가 아니라 16인 까닭은?",
      choices: [
        "멤버가 같은 자리를 쓰고, 가장 큰 12바이트를 8의 배수로 맞추기 때문이다.",
        "`char` 배열을 압축해 담기 때문이다.",
        "`int`를 담지 않기 때문이다.",
        "공용체는 언제나 16바이트이기 때문이다.",
      ],
      answer: 0,
      explanation: "가장 큰 멤버는 12바이트이지만 `double`을 8의 배수인 자리에 놓아야 하므로 16으로 맞춘다. 더한 크기가 되는 것은 구조체다.",
    },
    {
      key: "c3",
      question: "열거형을 다루는 `switch`에서 `default`를 적지 않는 편이 나은 까닭은?",
      choices: [
        "`default`가 있으면 느려지기 때문이다.",
        "열거형에는 `default`를 쓸 수 없기 때문이다.",
        "값이 하나라도 빠지면 컴파일되지 않기 때문이다.",
        "값을 늘렸을 때 빠진 `case`를 컴파일러가 경고로 알려 주기 때문이다.",
      ],
      answer: 3,
      explanation: "모든 값을 `case`로 적어 두면 새 값이 생겼을 때 고칠 곳을 찾기 쉽다. `default`가 있으면 빠진 값이 그쪽으로 처리되어 경고가 나오지 않는다. 경고이므로 컴파일은 된다.",
    },
    {
      key: "c4",
      question: "`KIND_TEXT`인 `Cell`에 숫자를 넣으려면?",
      choices: [
        "`cell.number = 5;`만 한다.",
        "`cell.kind = KIND_INT;`와 `cell.number = 5;`를 함께 한다.",
        "`cell.text = \"5\";`로 바꾼다.",
        "`cell.kind = 5;`로 바꾼다.",
      ],
      answer: 1,
      explanation: "멤버만 바꾸면 종류는 여전히 글이라, 읽는 쪽이 숫자의 비트를 글로 출력하려 한다. 종류와 값을 언제나 함께 바꾼다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · C 열거형 선언",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/c-enumeration-declarations",
      note: "값이 정해지는 규칙",
    },
    {
      title: "Microsoft Learn · 공용 구조체 선언",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/union-declarations",
      note: "멤버가 자리를 함께 쓰는 자료형",
    },
    {
      title: "Beej's Guide to C Programming · Enumerated Types (영문)",
      url: "https://beej.us/guide/bgc/html/split/enumerated-types-enum.html",
      note: "열거형의 이름과 값 (영문)",
    },
  ],
});
