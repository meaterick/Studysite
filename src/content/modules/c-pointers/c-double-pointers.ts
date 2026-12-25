import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-double-pointers";

export default defineLesson({
  id: "c-double-pointers",
  title: "이중 포인터와 문자열 배열",
  tier: "supplement",
  requires: ["c-out-parameters"],
  goal: "문자열을 가리키는 포인터 배열과 실행 인자 argv를 다루고, 함수가 호출한 쪽의 포인터를 옮기게 한다.",
  why: "터미널에서 실행하는 프로그램은 파일 이름과 옵션을 argv로 받는다. 글을 조금씩 읽어 나가는 함수나 목록의 맨 앞을 바꾸는 함수도 포인터의 주소를 받는다.",
  body: md`
### 문자열을 가리키는 포인터 배열

\`char *names[]\`는 글자가 아니라 **주소를 담은 배열**이다. 글의 길이가 제각각이어도 한 칸은 언제나 주소 하나다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    char *names[] = {"kim", "lee", "park minsoo"};
    char table[3][12] = {"kim", "lee", "park minsoo"};
    printf("%zu바이트, %zu바이트\n", sizeof(names), sizeof(table));

    char *kept = names[0];        // 글이 아니라 주소만 맞바꾼다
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

| | \`char *names[3]\` | \`char table[3][12]\` |
| --- | --- | --- |
| 담긴 것 | 주소 세 개. 글은 다른 곳에 있다. | 글자 36바이트 |
| 순서를 바꿀 때 | 주소만 바꾼다. | 글을 모두 옮긴다. |
| 글을 고칠 때 | 따옴표 문자열을 가리키면 고칠 수 없다. | 고칠 수 있다. |

### 실행 인자 argv

\`main\`은 실행할 때 적은 글을 받을 수 있다. \`argc\`는 개수, \`argv\`는 글을 가리키는 포인터 배열이다. **0번은 프로그램의 이름**이고 사용자가 적은 것은 1번부터다.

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

셀 아래의 **실행 인자** 칸에 \`add milk 2500\`처럼 적고 다시 실행하면 1번부터 채워진다. 숫자를 적어도 글로 들어오므로 \`strtol\`로 바꾸어 쓴다. 인자가 모자라면 사용법을 알리고 0이 아닌 값으로 끝낸다.

### 포인터를 가리키는 포인터

함수가 \`int\`를 바꾸려면 \`int *\`를 받듯이, 함수가 **포인터를 바꾸려면 포인터의 주소**를 받는다. \`int\`의 주소가 \`int *\`이고, \`int *\`의 주소는 \`int **\`다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int a = 1, b = 2;
    int *p = &a;
    int **pp = &p;        // p의 주소
    *pp = &b;             // p가 b를 가리키게 한다
    **pp = 9;             // p가 가리키는 자리, 곧 b에 쓴다
    printf("%d %d %d\n", a, b, *p);
    return 0;
}
\`\`\`

\`\`\`output
1 9 9
\`\`\`

글을 앞에서부터 조금씩 읽는 함수에서 이 모양이 자주 나온다. 아래 함수는 빈칸을 건너뛰고, 호출한 쪽의 \`text\`를 그만큼 옮겨 놓는다.

\`\`\`c-run
#include <stdio.h>

void skip_spaces(const char **cursor) {
    while (**cursor == ' ') {     // 지금 자리의 글자
        (*cursor)++;              // 호출한 쪽의 포인터를 한 칸 옮긴다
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

매개변수를 \`const char *cursor\`로 바꾸면 주소의 복사본만 옮겨지므로 \`text\`는 움직이지 않는다. [[lesson:c-address-pointer]]에서 값으로 넘긴 \`int\`가 바뀌지 않은 것과 같은 까닭이다.

:::warn 흔한 오해: *cursor++로 포인터를 옮긴다
\`*cursor++\`은 \`cursor\` 자신을 옮긴다. 호출한 쪽의 포인터를 옮기려면 \`(*cursor)++\`처럼 괄호로 먼저 따라간다.
:::

:::warn 흔한 오해: \`char *names[3]\`과 \`char **names\`는 언제나 같다
함수의 매개변수에서는 같은 뜻이지만, 변수로 선언할 때는 다르다. \`char *names[3]\`은 주소 세 개를 담을 자리를 만들고, \`char **names\`는 주소 하나를 담을 자리만 만든다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 글을 줄바꿈까지 그대로 적으십시오.",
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
      explanation: "`move_a`는 주소의 복사본만 옮기므로 `text`는 그대로다. `move_b`는 `text`의 주소를 받아 `text` 자신을 한 칸씩 옮긴다. 두 번 부르면 앞의 두 글자를 지난 자리가 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`void first_word(const char *start) { start = \"hello\"; }`를 부른 뒤에도 호출한 쪽의 포인터가 바뀌지 않는다. 까닭을 설명하고, 바뀌도록 선언·본문·부르는 코드를 고쳐 쓰라.",
      answer: md`
매개변수 \`start\`에는 주소의 복사본이 들어 있다. 함수가 복사본에 다른 주소를 넣어도 호출한 쪽의 포인터 변수는 그대로다.

포인터 변수의 주소를 넘긴다.

\`\`\`c
void first_word(const char **start) { *start = "hello"; }

const char *text = NULL;
first_word(&text);
\`\`\`
`,
      keyPoints: [
        "주소도 값이므로 복사되어 넘어간다고 썼다.",
        "매개변수를 이중 포인터로 바꾸고 *start에 썼다.",
        "부를 때 포인터 변수의 주소를 넘겼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`./copy a.txt b.txt`로 실행했을 때 `argc`와 `argv[1]`은?",
      choices: ["2와 `a.txt`", "3과 `a.txt`", "3과 `./copy`", "2와 `b.txt`"],
      answer: 1,
      explanation: "프로그램 이름까지 세어 3이다. `argv[0]`이 프로그램 이름이고 사용자가 적은 첫 번째 글은 `argv[1]`이다.",
    },
    {
      key: "c2",
      question: "`char *names[] = {\"kim\", \"lee\"};`에서 `names[0][0] = 'K';`를 실행하면?",
      choices: [
        "`Kim`으로 바뀐다.",
        "`names[0]`이 다른 글을 가리킨다.",
        "컴파일되지 않는다.",
        "따옴표 문자열을 고치려는 것이라 무슨 일이 생길지 알 수 없다.",
      ],
      answer: 3,
      explanation: "배열에는 주소만 들어 있고, 글은 고칠 수 없는 문자열 상수다. 컴파일은 되지만 실행하면 대개 멈춘다. `const char *names[]`로 선언하면 컴파일할 때 알려 준다. 고칠 글은 `char names[2][8]`에 담는다.",
    },
    {
      key: "c3",
      question: "함수가 호출한 쪽의 `char *line`을 다음 줄로 옮기려면 매개변수의 자료형은?",
      choices: ["`char **line`", "`char *line`", "`char line[]`", "`char &line`"],
      answer: 0,
      explanation: "바꾸려는 것이 `char *`이므로 그 주소인 `char **`를 받고 `*line`에 쓴다. `char *line`과 `char line[]`은 같은 선언이고 주소의 복사본만 받는다. `&`는 C의 매개변수 선언에 쓰지 않는다.",
    },
    {
      key: "c4",
      question: "`int a = 3; int *p = &a; int **pp = &p;`에서 값이 3인 식은?",
      choices: ["`pp`", "`*pp`", "`**pp`", "`&pp`"],
      answer: 2,
      explanation: "`*pp`는 `p`이고 그 값은 `a`의 주소다. 한 번 더 따라간 `**pp`가 `a`의 값 3이다. `pp`와 `&pp`는 모두 주소다.",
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
      note: "실행 인자와 종료 코드 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Pointers III (영문)",
      url: "https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html",
      note: "포인터를 가리키는 포인터 (영문)",
    },
  ],
});
