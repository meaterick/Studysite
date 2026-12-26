import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-enum-union";

export default defineLesson({
  id: "c-enum-union",
  title: "열거형과 공용체",
  tier: "supplement",
  requires: ["c-structs"],
  goal: "정해진 몇 가지 값에 열거형으로 이름을 붙이고, 여러 자료형 가운데 하나를 저장하는 값을 종류 표시와 공용체로 만든다.",
  why: "신호등의 상태를 0, 1, 2로 저장하면 코드를 읽을 때마다 각 수가 무엇을 뜻하는지 확인해야 한다. 또 표의 셀 하나에 숫자나 문자열이 저장되는 프로그램은 지금 저장된 값이 어느 쪽인지도 함께 기록해야 한다. 이 레슨에서는 정해진 수에 이름을 붙이는 방법과, 종류가 다른 값을 저장하면서 그 종류를 기록하는 방법을 배운다.",
  body: md`
### 정해진 값에 이름을 붙인다

신호등의 상태는 빨강, 초록, 노랑 세 가지뿐이다. 이 상태를 0, 1, 2로 저장하면 \`now == 2\`라는 조건만 보고는 어떤 색인지 알 수 없다. **열거형(enum)**은 이처럼 서로 관련된 정수 상수에 이름을 붙여 묶은 자료형이다. 상수는 프로그램이 실행되는 동안 바뀌지 않는 값이고, \`enum\`은 열거를 뜻하는 영어 enumeration을 줄인 말이다.

열거형은 \`enum\` 뒤의 중괄호 안에 이름을 쉼표로 나열해 선언한다. 각 이름의 값은 다음 규칙에 따라 정해진다.

- \`이름 = 값\`으로 작성하면 그 값이 된다.
- 값을 지정하지 않으면 바로 앞 이름의 값보다 1 크다. 첫 이름이면 0이다.

\`enum { SMALL, LARGE = 5, EXTRA };\`에 이 규칙을 적용한 결과는 다음과 같다.

| 이름 | 값 | 이유 |
| --- | --- | --- |
| \`SMALL\` | 0 | 첫 이름이고 값을 지정하지 않았다. |
| \`LARGE\` | 5 | \`= 5\`로 지정했다. |
| \`EXTRA\` | 6 | 바로 앞의 값 5보다 1 크다. |

다음 코드는 신호등의 상태를 열거형으로 나타낸다. \`typedef\`를 함께 썼으므로 \`Light\`를 \`int\`처럼 자료형의 이름으로 사용한다. \`next_light\` 함수는 현재 상태를 전달받아 다음 상태를 반환한다. 결과에서 상태가 바뀌는 순서를 확인한다.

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

열거형의 값은 정수이므로 \`%d\`로 출력하면 0, 1, 2가 나온다. 같은 이유로 \`names[now]\`처럼 배열의 인덱스로도 쓸 수 있다. \`now\`가 \`GREEN\`이면 값이 1이므로 \`names[1]\`인 "초록"을 읽는다. 그래서 \`names\`의 문자열은 열거형의 이름과 같은 순서로 작성해야 한다.

셋째 줄을 출력한 뒤에는 \`case YELLOW: return RED;\`가 실행되므로 넷째 줄은 다시 빨강이다. \`switch\` 다음에 있는 \`return RED;\`는 \`now\`가 세 값 가운데 어느 것도 아닐 때만 실행된다.

### 처리하지 않은 값을 경고로 확인한다

열거형의 값을 \`switch\`로 처리할 때 \`case\`를 하나 빠뜨리면 컴파일러가 경고를 출력한다. 다음 코드의 \`label\` 함수는 명령을 전달받아 화면에 표시할 이름을 반환한다. 명령은 세 가지인데 \`REMOVE\`의 \`case\`를 일부러 작성하지 않았다. 결과에서 경고와 마지막 줄을 확인한다.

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

영어로 된 줄은 열거형의 값 \`REMOVE\`를 \`switch\`에서 처리하지 않았다는 뜻이다. 경고는 오류가 아니므로 프로그램은 실행된다. \`REMOVE\`와 일치하는 \`case\`가 없어서 \`switch\` 다음에 있는 \`return "?";\`가 실행되고 \`?\`가 출력되었다.

\`switch\`에 \`default\`를 작성하면 빠진 값을 \`default\`가 처리하므로 이 경고가 나오지 않는다. 나중에 \`Command\`에 새 값을 추가해도 어느 \`switch\`를 고쳐야 하는지 알 수 없다. 그래서 열거형을 처리하는 \`switch\`에는 모든 값을 \`case\`로 작성하고 \`default\`는 쓰지 않는 편이 낫다.

### 여러 자료형 가운데 하나를 저장한다

표를 다루는 프로그램에서 셀 하나에는 정수나 문자열이 저장된다. 구조체에 \`int number\`와 \`char text[12]\`를 모두 두면 둘 가운데 하나는 항상 쓰이지 않는다. **공용체(union)**는 여러 멤버가 같은 메모리를 함께 사용하는 자료형이다. 선언하는 방법은 구조체와 같고, \`struct\` 대신 \`union\`을 쓴다.

모든 멤버가 같은 주소에서 시작하므로 한 멤버에 값을 저장하면 다른 멤버의 값을 덮어쓴다. 변수 \`v\`를 \`union { int number; char text[12]; } v;\`로 선언하고 값을 두 번 저장하면 메모리는 다음과 같이 바뀐다. 바이트 번호는 \`v\`의 시작 주소에서 떨어진 거리다.

| 차례로 실행한 문장 | 0~3번 바이트 | 4번 바이트 | 읽을 수 있는 멤버 |
| --- | --- | --- | --- |
| \`v.number = 2500;\` | 정수 2500 | 정해지지 않음 | \`number\` |
| \`strcpy(v.text, "milk");\` | 문자 \`m\`, \`i\`, \`l\`, \`k\` | 널 문자 | \`text\` |

둘째 문장까지 실행한 뒤 \`v.number\`를 읽으면 2500이 아니라 네 문자의 코드를 정수 하나로 해석한 값이 나온다. 따라서 공용체는 **마지막에 값을 저장한 멤버**로 읽어야 한다.

### 저장한 값의 종류를 함께 기록한다

공용체에는 어느 멤버에 값을 저장했는지가 기록되지 않는다. 그래서 종류를 나타내는 열거형과 공용체를 구조체 하나로 묶는다. 다음 코드의 \`Cell\`에서 \`kind\`는 종류이고 공용체는 값이다. \`print_cell\` 함수는 \`kind\`를 먼저 확인하고 그 종류에 맞는 멤버를 출력한다.

코드에 처음 나오는 표기는 다음과 같다.

- \`union { … };\`: 구조체 안에 이름 없이 선언한 공용체다. 이 공용체의 멤버는 구조체의 멤버처럼 \`cell->number\`로 읽는다.
- \`{KIND_INT, .number = 2500}\`: 구조체의 초깃값이다. \`KIND_INT\`는 첫 멤버인 \`kind\`에 저장된다. \`.number = 2500\`은 이름이 \`number\`인 멤버에 2500을 저장한다는 뜻이다.
- \`%zu\`: \`sizeof\`로 구한 크기를 출력하는 서식 지정자다.

\`\`\`c-run
#include <stdio.h>

typedef enum { KIND_INT, KIND_TEXT } Kind;

typedef struct {
    Kind kind;                 // 지금 저장한 값의 종류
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

첫 셀은 \`kind\`가 \`KIND_INT\`이므로 \`number\`를 출력하고, 둘째 셀은 \`KIND_TEXT\`이므로 \`text\`를 큰따옴표와 함께 출력한다. \`Cell\`의 크기는 \`kind\`의 4바이트와 공용체의 12바이트를 더한 16바이트다. 공용체를 쓰지 않고 두 멤버를 따로 두면 4 + 4 + 12 = 20바이트가 된다.

저장하는 값의 종류를 바꿀 때는 \`kind\`와 멤버를 함께 바꾼다. 문자열이 저장된 셀에 \`cell.number = 5;\`만 실행하면 \`kind\`는 여전히 \`KIND_TEXT\`다. 그러면 \`print_cell\`이 정수를 문자열로 출력한다. 다음 \`set_number\`처럼 두 문장을 함수 하나에 작성하고 이 함수로만 정수를 저장하면 한쪽을 빠뜨리지 않는다.

\`\`\`c
void set_number(Cell *cell, int number) {
    cell->kind = KIND_INT;
    cell->number = number;
}
\`\`\`

### 구조체와 공용체를 비교한다

두 자료형은 선언하는 모양이 비슷하지만 멤버를 저장하는 위치가 다르다.

| 비교할 점 | 구조체 | 공용체 |
| --- | --- | --- |
| 멤버의 위치 | 멤버마다 다르다. | 모두 같은 주소에서 시작한다. |
| 크기 | 모든 멤버를 더한 크기 이상 | 가장 큰 멤버의 크기 이상 |
| 동시에 저장하는 값 | 모든 멤버의 값 | 멤버 하나의 값 |

크기가 "이상"인 이유는 [[lesson:c-structs]]에서 배운 메모리 정렬 때문이다. 예를 들어 \`double\`(8바이트)과 \`char[12]\`가 멤버인 공용체에서 가장 큰 멤버는 12바이트다. 그런데 공용체를 배열에 저장할 때 다음 원소의 \`double\`도 8의 배수인 주소에 저장하려면 공용체의 크기가 8의 배수여야 한다. 12 이상인 가장 작은 8의 배수는 16이므로 이 공용체의 크기는 16바이트다.

:::warn 흔한 오해: 열거형 변수에는 정한 값만 저장된다
C의 열거형은 정수이므로 \`Light now = 7;\`도 컴파일된다. 파일이나 입력에서 읽은 수 \`value\`를 열거형 변수에 저장할 때는 먼저 \`value >= RED && value <= YELLOW\`처럼 범위를 확인한다. 확인하지 않고 \`names[now]\`를 읽으면 배열의 범위를 벗어난다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "값을 지정한 이름과 지정하지 않은 이름이 섞인 열거형을 보고, 이 프로그램이 출력하는 한 줄을 작성하십시오.",
      code: c`
#include <stdio.h>

enum { LOW = 1, MIDDLE = 5, HIGH, MAX = 10, OVER };

int main(void) {
    printf("%d %d\n", HIGH, OVER);
    return 0;
}
`,
      expected: "6 11",
      explanation: "값을 지정하지 않은 이름은 바로 앞 이름의 값보다 1 크다. `HIGH`는 `MIDDLE`의 값 5보다 1 큰 6이고, `OVER`는 `MAX`의 값 10보다 1 큰 11이다. 나열한 순서대로 2와 4가 되는 것이 아니다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "정수나 문자열 가운데 하나를 저장하는 공용체가 있다. ① 저장한 값의 종류를 함께 기록하지 않으면 생기는 문제, ② 값을 읽기 전에 할 일, ③ 저장하는 값의 종류를 바꿀 때 할 일을 차례로 쓰라.",
      answer: md`
공용체에는 어느 멤버에 값을 저장했는지가 기록되지 않는다. 문자열을 저장한 메모리를 정수로 읽으면 문자 코드를 정수 하나로 해석한 값이 나온다. 정수를 저장한 메모리를 문자열로 읽으면 널 문자를 찾지 못해 배열의 범위를 벗어날 수 있다.

그래서 종류를 나타내는 열거형을 함께 저장하고, 값을 읽기 전에 항상 종류를 먼저 확인한다.

저장하는 값의 종류를 바꿀 때는 종류와 멤버를 **함께** 바꾼다. 두 문장을 함수 하나에 작성하고 그 함수로만 값을 바꾸면 한쪽만 바꾸는 실수를 막을 수 있다.
`,
      keyPoints: [
        "어느 멤버에 값을 저장했는지가 공용체에 기록되지 않는다고 썼다.",
        "값을 읽기 전에 종류를 확인한다고 썼다.",
        "종류와 값을 함께 바꾼다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`enum { A, B = 4, C };`로 선언한 열거형에서 `C`의 값은?",
      choices: ["2", "4", "5", "정해지지 않는다."],
      answer: 2,
      explanation: "값을 지정하지 않은 이름은 바로 앞 이름의 값보다 1 크다. `B`가 4이므로 `C`는 5다. 2는 어느 이름에도 값을 지정하지 않았을 때의 값이고, 4는 `B`의 값이다. 규칙이 정해져 있으므로 값은 항상 같다.",
    },
    {
      key: "c2",
      question: "멤버가 `int`(4바이트), `double`(8바이트), `char[12]`(12바이트)인 공용체의 크기는 세 멤버를 더한 24바이트가 아니라 16바이트다. 그 이유는?",
      choices: [
        "멤버가 같은 메모리를 함께 쓰고, 가장 큰 12바이트를 8의 배수로 맞추기 때문이다.",
        "`char` 배열을 압축해 저장하기 때문이다.",
        "`int` 멤버를 저장하지 않기 때문이다.",
        "공용체는 언제나 16바이트이기 때문이다.",
      ],
      answer: 0,
      explanation: "공용체의 멤버는 같은 메모리를 쓰므로 크기는 가장 큰 멤버를 기준으로 정해진다. 가장 큰 멤버는 12바이트이지만 `double`을 8의 배수인 주소에 저장해야 하므로 크기를 16바이트로 맞춘다.\n\n공용체는 값을 압축하지 않으며, 세 멤버 모두 값을 저장할 수 있다. 크기는 멤버에 따라 달라지므로 항상 16바이트인 것도 아니다.",
    },
    {
      key: "c3",
      question: "열거형을 처리하는 `switch`에서 `default`를 작성하지 않는 편이 나은 이유는?",
      choices: [
        "`default`가 있으면 실행이 느려지기 때문이다.",
        "열거형에는 `default`를 쓸 수 없기 때문이다.",
        "값이 하나라도 빠지면 컴파일되지 않기 때문이다.",
        "열거형에 값을 추가했을 때, 빠진 `case`를 컴파일러가 경고로 알려 주기 때문이다.",
      ],
      answer: 3,
      explanation: "모든 값을 `case`로 작성하고 `default`를 쓰지 않으면, 새 값을 추가했을 때 경고를 보고 고칠 `switch`를 찾을 수 있다. `default`가 있으면 빠진 값을 `default`가 처리하므로 경고가 나오지 않는다.\n\n`default`를 쓰는 것은 문법에 맞고 실행 속도와도 관계가 없다. 빠진 값이 있어도 오류가 아니라 경고이므로 컴파일은 된다.",
    },
    {
      key: "c4",
      question: "본문의 `Cell` 변수 `cell`에 지금 문자열이 저장되어 있어 `kind`가 `KIND_TEXT`다. 이 셀에 정수 5를 저장하려면?",
      choices: [
        "`cell.number = 5;`만 실행한다.",
        "`cell.kind = KIND_INT;`와 `cell.number = 5;`를 함께 실행한다.",
        "`cell.text = \"5\";`를 실행한다.",
        "`cell.kind = 5;`를 실행한다.",
      ],
      answer: 1,
      explanation: "종류와 값을 함께 바꾸어야 `print_cell`이 `number`를 읽는다. `number`만 바꾸면 `kind`가 여전히 `KIND_TEXT`이므로 정수가 저장된 메모리를 문자열로 출력한다.\n\n`text`는 배열이므로 `=`로 문자열을 대입할 수 없고, 대입하더라도 정수가 아니라 문자열이다. `kind`에는 저장할 값이 아니라 종류를 저장한다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · C 열거형 선언",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/c-enumeration-declarations",
      note: "열거형의 문법과 값이 정해지는 규칙",
    },
    {
      title: "Microsoft Learn · 공용 구조체 선언",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/union-declarations",
      note: "공용체를 선언하는 문법(이 문서는 공용체를 공용 구조체라고 쓴다)",
    },
    {
      title: "Beej's Guide to C Programming · Enumerated Types (영문)",
      url: "https://beej.us/guide/bgc/html/split/enumerated-types-enum.html",
      note: "열거형을 선언하는 방법과 값의 규칙 (영문)",
    },
  ],
});
