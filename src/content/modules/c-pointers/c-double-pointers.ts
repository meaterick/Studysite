import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-double-pointers";

export default defineLesson({
  id: "c-double-pointers",
  title: "이중 포인터와 문자열 배열",
  tier: "supplement",
  requires: ["c-out-parameters"],
  goal: "문자열을 가리키는 포인터의 배열과 명령줄 인자를 사용하고, 이중 포인터로 호출한 쪽의 포인터를 바꾸는 함수를 작성한다.",
  why: "파일을 복사하는 프로그램은 원본과 사본의 파일 이름을 알아야 한다. 터미널에서는 이런 값을 프로그램 이름 뒤에 입력해 실행하므로, 프로그램이 여러 문자열을 전달받는 방법이 필요하다. 문자열을 앞에서부터 조금씩 읽는 함수는 어디까지 읽었는지도 알려야 한다. 앞의 경우에는 문자열을 가리키는 포인터의 배열을, 뒤의 경우에는 포인터의 주소를 저장하는 포인터를 사용한다.",
  body: md`
### 문자열을 가리키는 포인터 배열

길이가 다른 이름 세 개를 2차원 배열 \`char table[3][12]\`에 저장하면, \`"kim"\`처럼 짧은 이름도 12바이트를 차지한다. 다른 방법도 있다. 문자열을 배열에 직접 저장하지 않고, 각 문자열이 시작되는 주소만 배열에 저장하는 것이다.

\`char *names[3]\`은 원소 세 개의 자료형이 모두 \`char *\`인 배열이다. 각 원소에는 문자열의 첫 번째 문자의 주소가 저장된다. 이런 배열을 **문자열을 가리키는 포인터의 배열(array of pointers to strings)**이라 한다. 문자열의 길이가 서로 달라도 원소 하나의 크기는 언제나 주소 하나의 크기다.

아래 코드는 \`sizeof\`로 구한 두 배열의 크기를 \`%zu\`로 출력한 뒤, \`names\`에서 0번과 2번 이름의 순서를 바꾼다. 두 크기가 왜 다른지, 순서를 바꿀 때 무엇이 바뀌는지 확인한다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    char *names[] = {"kim", "lee", "park minsoo"};
    char table[3][12] = {"kim", "lee", "park minsoo"};
    printf("%zu바이트, %zu바이트\n", sizeof(names), sizeof(table));

    char *kept = names[0];        // 저장된 주소만 서로 바꾼다
    names[0] = names[2];
    names[2] = kept;
    printf("%s, %s, %s\n", names[0], names[1], names[2]);
    return 0;
}
\`\`\`

\`\`\`output
12바이트, 36바이트
park minsoo, lee, kim
\`\`\`

이 실행 환경에서 주소 하나는 4바이트이므로 \`names\`의 크기는 $4 \times 3 = 12$바이트다. 주소가 8바이트인 컴퓨터에서는 $8 \times 3 = 24$바이트가 된다. \`table\`에는 1바이트인 \`char\`가 12개씩 3행 있으므로 $12 \times 3 = 36$바이트다.

순서를 바꾸는 세 줄은 \`names[0]\`과 \`names[2]\`에 저장된 주소를 서로 바꾼다. \`kept\`는 \`names[0]\`에 있던 주소를 잠시 저장하는 변수다. 문자열 \`"kim"\`과 \`"park minsoo"\`는 메모리의 원래 위치에 그대로 있고 문자도 복사하지 않는다.

코드에 \`"kim"\`처럼 큰따옴표로 작성한 문자열은 [[lesson:c-strings]]에서 배운 **문자열 리터럴(string literal)**이다. 두 배열은 문자열이 저장되는 위치가 다르므로 사용할 때 다음과 같은 차이가 있다.

| 비교할 내용 | \`char *names[3]\` | \`char table[3][12]\` |
| --- | --- | --- |
| 배열에 저장된 값 | 주소 세 개. 문자열은 다른 곳에 저장된다. | 문자 36개를 저장하는 공간 |
| 두 문자열의 순서를 바꿀 때 | 주소만 바꾼다. | 문자를 모두 복사한다. |
| 문자열의 문자를 바꿀 때 | 문자열 리터럴을 가리키면 바꿀 수 없다. | 바꿀 수 있다. |

\`names[0][0]\`은 \`names[0]\`이 가리키는 문자열의 첫 번째 문자를 뜻한다. \`names[0][0] = 'K';\`처럼 문자열 리터럴의 문자를 바꾸는 코드는 컴파일되지만 결과가 정해져 있지 않다. 배열을 \`const char *names[]\`로 선언하면 이런 코드를 컴파일할 때 오류로 찾을 수 있다.

### 명령줄 인자와 argv

터미널에서 \`./program add milk 2500\`을 입력하면 현재 폴더에 있는 \`program\`이 실행된다. 이때 프로그램 이름 뒤에 있는 \`add\`, \`milk\`, \`2500\`도 프로그램에 전달된다. 이처럼 프로그램을 실행할 때 프로그램 이름 뒤에 입력해 전달하는 문자열을 **명령줄 인자(command-line argument)**라 한다.

명령줄 인자를 사용하려면 \`main\`을 \`int main(int argc, char *argv[])\`로 정의한다. 두 매개변수에는 다음 값이 전달된다.

| 매개변수 | 전달되는 값 | \`./program add milk 2500\`의 경우 |
| --- | --- | --- |
| \`argc\`(argument count) | 프로그램 이름을 포함한 문자열의 개수 | 4 |
| \`argv\`(argument vector) | 각 문자열을 가리키는 포인터의 배열 | \`argv[1]\`은 \`add\`, \`argv[2]\`는 \`milk\`, \`argv[3]\`은 \`2500\` |

**\`argv[0]\`은 프로그램의 이름**이고, 사용자가 입력한 문자열은 \`argv[1]\`부터 저장된다. 아래 코드는 전달된 문자열의 개수를 출력하고, 각 문자열을 번호와 함께 출력한다. 먼저 명령줄 인자를 입력하지 않았을 때의 결과를 확인한다.

\`\`\`c-run
#include <stdio.h>

int main(int argc, char *argv[]) {
    printf("%d개\n", argc);
    for (int i = 0; i < argc; i++) {
        printf("%d: %s\n", i, argv[i]);
    }
    return 0;
}
\`\`\`

\`\`\`output
1개
0: program
\`\`\`

명령줄 인자를 입력하지 않아도 \`argv[0]\`에 프로그램 이름이 있으므로 \`argc\`는 1이다. 코드 셀 아래의 **실행 인자** 입력 칸에 \`add milk 2500\`을 입력하고 다시 실행하면 \`argc\`는 4가 된다. 이때 1번부터 입력한 문자열이 차례로 출력된다.

숫자를 입력해도 프로그램에는 정수 2500이 아니라 문자열 \`"2500"\`이 전달된다. 계산에 사용하려면 \`strtol\`을 사용해 정수로 변환한다.

\`argv[1]\`을 읽기 전에는 \`argc\`로 명령줄 인자가 있는지 확인한다. 인자가 부족하면 사용법을 출력하고, \`main\`에서 0이 아닌 종료 코드를 반환해 실패를 알린다.

### 포인터의 주소를 저장하는 포인터

포인터 변수도 메모리에 저장되므로 주소가 있다. 포인터 변수의 주소를 저장하는 포인터를 **이중 포인터(double pointer)**라 한다. \`int\` 변수의 주소는 \`int *\`에 저장하고, \`int *\` 변수의 주소는 \`int **\`에 저장한다.

아래 코드에서 \`p\`는 \`a\`를 가리키고 \`pp\`는 \`p\`를 가리킨다. \`*pp\`는 \`pp\`가 가리키는 변수, 곧 \`p\`를 뜻한다. \`*\`를 한 번 더 적용한 \`**pp\`는 \`p\`가 가리키는 변수를 뜻한다. \`pp\`만 사용해 \`p\`와 \`b\`를 바꾼 결과를 확인한다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int a = 1, b = 2;
    int *p = &a;
    int **pp = &p;        // p의 주소를 저장한다
    *pp = &b;             // p에 b의 주소를 저장한다
    **pp = 9;             // p가 가리키는 b에 9를 저장한다
    printf("%d %d %d\n", a, b, *p);
    return 0;
}
\`\`\`

\`\`\`output
1 9 9
\`\`\`

코드를 한 줄씩 실행한 뒤 각 변수의 상태는 다음과 같다.

| 실행한 코드 | \`p\`가 가리키는 변수 | \`a\` | \`b\` |
| --- | --- | --- | --- |
| \`int **pp = &p;\` | \`a\` | 1 | 2 |
| \`*pp = &b;\` | \`b\` | 1 | 2 |
| \`**pp = 9;\` | \`b\` | 1 | 9 |

\`*pp = &b;\`는 \`p = &b;\`와 같은 일을 하므로 \`a\`와 \`b\`의 값은 바뀌지 않고 \`p\`만 바뀐다. 그다음 \`**pp = 9;\`를 실행할 때는 \`p\`가 \`b\`를 가리키므로 \`b\`가 9가 된다. \`*p\`도 \`b\`의 값을 읽으므로 9가 출력된다.

### 호출한 쪽의 포인터를 바꾸는 함수

함수가 호출한 쪽의 \`int\` 변수를 바꾸려면 그 변수의 주소인 \`int *\`를 전달받아야 한다. 포인터 변수도 마찬가지다. 함수가 호출한 쪽의 **포인터를 바꾸려면 그 포인터의 주소**를 전달받아야 하므로, 매개변수가 이중 포인터가 된다.

이 방법은 문자열을 앞에서부터 조금씩 읽는 함수에서 자주 사용한다. 아래 \`skip_spaces\`는 문자열의 앞쪽에 있는 공백을 제외하는 함수다. \`main\`의 포인터 \`text\`가 공백이 아닌 첫 번째 문자를 가리키도록 바꾼다. 매개변수 \`cursor\`에는 \`text\`의 주소가 저장되므로 함수 안의 식은 다음을 뜻한다.

| 식 | 뜻 |
| --- | --- |
| \`cursor\` | \`main\`에 있는 변수 \`text\`의 주소 |
| \`*cursor\` | 변수 \`text\`. 문자의 주소가 저장되어 있다. |
| \`**cursor\` | \`text\`가 가리키는 문자 |
| \`(*cursor)++\` | \`text\`에 저장된 주소를 1 늘려 다음 문자를 가리키게 한다. |

\`\`\`c-run
#include <stdio.h>

void skip_spaces(const char **cursor) {
    while (**cursor == ' ') {     // text가 가리키는 문자가 공백인 동안
        (*cursor)++;              // text가 다음 문자를 가리키게 한다
    }
}

int main(void) {
    const char *text = "   hello";
    skip_spaces(&text);
    printf("[%s]\n", text);
    return 0;
}
\`\`\`

\`\`\`output
[hello]
\`\`\`

\`text\`는 처음에 첫 번째 공백을 가리킨다. 공백이 세 개이므로 \`(*cursor)++\`가 세 번 실행되고, \`text\`는 \`h\`를 가리키게 된다. \`%s\`는 \`text\`가 가리키는 문자부터 널 문자 앞까지 출력하므로 결과는 \`[hello]\`다. 문자열에 공백만 있더라도 널 문자는 공백이 아니므로 문자열의 끝에서 반복이 끝난다.

매개변수를 \`const char *cursor\`로 선언하면 \`text\`에 저장된 주소의 복사본이 전달된다. 함수가 복사본을 바꾸어도 \`main\`의 \`text\`는 바뀌지 않는다. [[lesson:c-address-pointer]]에서 값으로 전달한 \`int\`가 바뀌지 않은 것과 같은 이유다.

:::warn 흔한 오해: *cursor++로 호출한 쪽의 포인터를 바꾼다
\`*cursor++\`에서 \`++\`는 \`*cursor\`가 아니라 \`cursor\`에 적용된다. 그래서 \`text\`가 아니라 매개변수 \`cursor\`에 저장된 주소가 바뀐다. 호출한 쪽의 포인터를 바꾸려면 \`(*cursor)++\`처럼 괄호를 사용해 \`*\`를 먼저 적용한다.
:::

:::warn 흔한 오해: \`char *names[3]\`과 \`char **names\`는 언제나 같다
함수의 매개변수로 선언할 때는 두 표기의 뜻이 같다. 그래서 \`main\`의 \`char *argv[]\`를 \`char **argv\`로 작성하기도 한다. 변수로 선언할 때는 다르다. \`char *names[3]\`은 주소 세 개를 저장할 공간을 만들고, \`char **names\`는 주소 하나를 저장할 공간만 만든다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`move_a`는 문자의 주소를 전달받고, `move_b`는 포인터 변수의 주소를 전달받습니다. 프로그램이 출력하는 내용을 줄바꿈까지 그대로 입력하십시오.",
      code: c`
#include <stdio.h>

void move_a(const char *p) { p++; }
void move_b(const char **p) { (*p)++; }

int main(void) {
    const char *text = "stop";
    move_a(text);
    printf("%s\n", text);
    move_b(&text);
    move_b(&text);
    printf("%s\n", text);
    return 0;
}
`,
      expected: "stop\nop",
      explanation: "`move_a(text)`는 `text`에 저장된 주소의 복사본을 `p`에 전달한다. `p++`는 복사본만 바꾸므로 `text`는 그대로 `s`를 가리키고, 첫째 줄에 `stop`이 출력된다.\n\n`move_b(&text)`는 `text`의 주소를 전달하므로 `(*p)++`가 `text`를 다음 문자의 주소로 바꾼다. 두 번 호출하면 `text`는 `s`에서 두 문자 뒤인 `o`를 가리킨다. 따라서 둘째 줄에는 `op`가 출력된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "함수 `void first_word(const char *start) { start = \"hello\"; }`를 `first_word(text);`로 호출했지만 포인터 변수 `text`가 바뀌지 않았다. 그 이유를 설명하라. 그리고 `text`가 `\"hello\"`를 가리키도록 함수의 매개변수와 본문, 호출하는 코드를 고쳐 쓰라.",
      answer: md`
함수를 호출하면 \`text\`에 저장된 주소가 복사되어 매개변수 \`start\`에 전달된다. 함수가 \`start\`에 다른 주소를 저장해도 바뀌는 것은 복사본이므로, 호출한 쪽의 변수 \`text\`는 그대로다.

\`text\`를 바꾸려면 매개변수를 이중 포인터로 선언해 \`text\`의 주소를 전달받는다. 함수 안에서는 \`*start\`에 새 주소를 저장하고, 호출할 때는 \`&text\`를 전달한다.

\`\`\`c
void first_word(const char **start) { *start = "hello"; }

const char *text = NULL;
first_word(&text);
\`\`\`
`,
      keyPoints: [
        "주소도 값이므로 복사되어 전달된다고 썼다.",
        "매개변수를 이중 포인터로 바꾸고 *start에 새 주소를 저장했다.",
        "호출할 때 포인터 변수의 주소를 전달했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`main`을 `int main(int argc, char *argv[])`로 정의한 프로그램을 `./copy a.txt b.txt`로 실행했다. `argc`와 `argv[1]`의 값은?",
      choices: ["2와 `a.txt`", "3과 `a.txt`", "3과 `./copy`", "2와 `b.txt`"],
      answer: 1,
      explanation: "`argc`는 프로그램 이름까지 포함한 개수이므로 `./copy`, `a.txt`, `b.txt`를 세어 3이다. `argv[0]`이 프로그램 이름 `./copy`이고, 사용자가 입력한 첫 번째 문자열 `a.txt`는 `argv[1]`이다. 2는 프로그램 이름을 빼고 센 개수이며, `b.txt`는 `argv[2]`다.",
    },
    {
      key: "c2",
      question: "`char *names[] = {\"kim\", \"lee\"};`로 선언했다. `names[0][0]`은 `names[0]`이 가리키는 문자열의 첫 번째 문자다. `names[0][0] = 'K';`를 실행하면 어떻게 되는가?",
      choices: [
        "문자열이 언제나 `Kim`으로 바뀐다.",
        "`names[0]`이 다른 문자열을 가리킨다.",
        "컴파일되지 않는다.",
        "문자열 리터럴을 바꾸려는 코드이므로 결과가 정해져 있지 않다.",
      ],
      answer: 3,
      explanation: "`names[0]`은 문자열 리터럴 `\"kim\"`을 가리킨다. 문자열 리터럴의 문자를 바꾸는 동작은 결과가 정해져 있지 않으므로 `Kim`이 된다고 기대할 수 없으며, 대개 프로그램이 비정상 종료된다. 이 코드는 문자를 바꾸려는 것이므로 `names[0]`에 저장된 주소는 바뀌지 않는다.\n\n`const`가 없으면 컴파일은 된다. `const char *names[]`로 선언하면 컴파일할 때 오류로 찾을 수 있다. 문자를 바꿔야 하는 문자열은 `char names[2][8]`처럼 2차원 배열에 저장한다.",
    },
    {
      key: "c3",
      question: "호출한 쪽에 포인터 변수 `char *line`이 있다. 함수가 이 변수를 바꾸어 다음 줄의 시작을 가리키게 하려면 함수의 매개변수를 어떻게 선언해야 하는가?",
      choices: ["`char **line`", "`char *line`", "`char line[]`", "`char &line`"],
      answer: 0,
      explanation: "바꿀 변수의 자료형이 `char *`이므로 그 변수의 주소를 저장하는 `char **line`으로 선언하고, 함수 안에서 `*line`에 새 주소를 저장한다. `char *line`과 `char line[]`은 매개변수에서 같은 뜻이며, 주소의 복사본만 전달받으므로 호출한 쪽의 변수를 바꿀 수 없다. C에서는 매개변수를 선언할 때 `&`를 쓸 수 없다.",
    },
    {
      key: "c4",
      question: "`int a = 3; int *p = &a; int **pp = &p;`를 실행했다. 다음 가운데 값이 3인 식은?",
      choices: ["`pp`", "`*pp`", "`**pp`", "`&pp`"],
      answer: 2,
      explanation: "`*pp`는 `pp`가 가리키는 변수 `p`이고, `p`에는 `a`의 주소가 저장되어 있다. `*`를 한 번 더 적용한 `**pp`는 `p`가 가리키는 변수 `a`이므로 값이 3이다. `pp`는 `p`의 주소, `*pp`는 `a`의 주소, `&pp`는 `pp`의 주소이므로 모두 3이 아니다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · main의 인자",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/argument-description",
      note: "argc와 argv의 뜻",
    },
    {
      title: "Beej's Guide to C Programming · The Outside Environment (영문)",
      url: "https://beej.us/guide/bgc/html/split/the-outside-environment.html",
      note: "명령줄 인자와 종료 코드 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Pointers III (영문)",
      url: "https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html",
      note: "이중 포인터의 뜻과 예 (영문)",
    },
  ],
});
