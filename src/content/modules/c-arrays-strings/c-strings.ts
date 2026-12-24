import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-strings";

export default defineLesson({
  id: "c-strings",
  title: "문자열과 널 문자",
  tier: "core",
  requires: ["c-arrays"],
  goal: "문자열이 '\\0'으로 끝나는 char 배열임을 이용해 글자를 세고 바꾸며, 담을 배열의 크기를 정한다.",
  why: "C에는 문자열 자료형이 따로 없다. 글이 끝나는 자리를 배열 안에 표시해 둘 뿐이라, 표시가 빠지거나 자리가 모자라면 프로그램이 배열 밖의 메모리까지 글자로 읽는다.",
  body: md`
### 끝을 표시한 char 배열

\`"apple"\`은 글자 다섯 개와 **널 문자** \`'\0'\`으로 이루어진다. 널 문자는 번호가 0인 글자이고, 글이 여기서 끝난다는 표시다. \`printf\`의 \`%s\`와 모든 문자열 함수는 이 표시를 만날 때까지 읽는다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char word[8] = "apple";
    printf("%s\n", word);
    printf("길이 %zu, 배열 %zu바이트\n", strlen(word), sizeof(word));
    for (int i = 0; i < 8; i++) {
        printf("%d ", word[i]);
    }
    printf("\n");
    return 0;
}
\`\`\`

\`\`\`output
apple
길이 5, 배열 8바이트
97 112 112 108 101 0 0 0
\`\`\`

| 인덱스 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 글자 | a | p | p | l | e | \`\0\` | \`\0\` | \`\0\` |

- \`strlen\`은 널 문자 **앞까지** 센 글자 수(5)다. \`<string.h>\`가 필요하다.
- \`sizeof\`는 배열이 차지하는 바이트 수(8)로, 내용과 관계가 없다.
- 담는 데 필요한 크기는 **길이 + 1**이다. 끝 표시 자리를 빼먹지 않는다.

한글은 한 글자가 3바이트라 \`strlen("안녕")\`은 6이다. C의 문자열 함수는 글자가 아니라 바이트를 센다. 이 레슨의 실습은 영문과 숫자를 다룬다.

### 끝까지 도는 반복

문자열은 길이를 따로 넘기지 않아도 된다. 끝 표시를 만날 때까지 돌면 된다.

\`\`\`c-run
#include <stdio.h>

int count_char(const char text[], char target) {
    int count = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        if (text[i] == target) {
            count++;
        }
    }
    return count;
}

int main(void) {
    printf("%d\n", count_char("banana", 'a'));
    printf("%d\n", count_char("", 'a'));        // 빈 문자열: 첫 글자가 '\0'이다
    return 0;
}
\`\`\`

\`\`\`output
3
0
\`\`\`

\`'\0'\`을 앞쪽에 넣으면 거기서 글이 끝난다. 뒤의 글자는 배열에 남아 있지만 문자열로는 보이지 않는다. 글을 줄이거나 옮겨 담은 뒤에는 **끝 표시를 직접 넣었는지** 확인한다.

### 글자의 종류를 알아본다

\`<ctype.h>\`에는 글자 하나를 판단하고 바꾸는 함수가 있다.

| 함수 | 하는 일 |
| --- | --- |
| \`isdigit(c)\`, \`isalpha(c)\`, \`isspace(c)\` | 숫자, 영문자, 빈칸(줄바꿈 포함)인지 확인한다. |
| \`toupper(c)\`, \`tolower(c)\` | 대문자, 소문자로 바꾼 글자를 **돌려준다**. 해당하지 않는 글자는 그대로 돌려준다. |

\`\`\`c-run
#include <ctype.h>
#include <stdio.h>

void to_upper(char text[]) {
    for (int i = 0; text[i] != '\0'; i++) {
        text[i] = toupper((unsigned char)text[i]);
    }
}

int main(void) {
    char title[] = "c is fun, 2026";    // 크기를 비우면 끝 표시까지 담을 만큼 잡는다
    to_upper(title);
    printf("%s\n", title);
    return 0;
}
\`\`\`

\`\`\`output
C IS FUN, 2026
\`\`\`

이 함수들은 0~255의 값을 받는다. 한글의 바이트는 \`char\`에서 음수가 될 수 있으므로 \`(unsigned char)\`로 바꾸어 넘긴다.

### 낱말 하나를 읽는다

\`scanf\`의 \`%s\`는 빈칸이나 줄바꿈 앞까지 읽어 배열에 담고 끝 표시를 넣는다. 배열 이름에는 \`&\`를 붙이지 않는다. 배열의 크기를 알 수 없으므로 **읽을 글자 수를 반드시 적는다**. 크기가 8이면 끝 표시를 뺀 7이다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    char word[8];
    if (scanf("%7s", word) == 1) {
        printf("[%s]\n", word);
    }
    return 0;
}
\`\`\`

\`\`\`stdin
strawberry jam
\`\`\`

\`\`\`output
strawberry jam
[strawbe]
\`\`\`

:::warn 흔한 오해: 글자 세 개면 char 세 칸이면 된다
\`char word[3]\`에 \`'c'\`, \`'a'\`, \`'t'\`를 넣으면 끝 표시가 들어갈 자리가 없다. \`%s\`로 출력하면 배열 밖까지 읽는다. 네 칸이 필요하다.
:::

:::warn 흔한 오해: '\0', '0', 0은 같은 것이다
\`'\0'\`은 번호가 0인 널 문자이고 정수 0과 값이 같다. \`'0'\`은 화면에 보이는 숫자 글자이고 번호가 48이다. 끝 표시로 \`'0'\`을 넣으면 글이 끝나지 않는다.
:::

:::info 따옴표로 적은 문자열은 고칠 수 없다
\`char name[] = "kim";\`은 글자를 배열에 **복사**하므로 고쳐 쓸 수 있다. \`char *name = "kim";\`은 프로그램 안에 있는 문자열 상수를 가리킬 뿐이라 \`name[0] = 'K';\`를 실행하면 안 된다. 고쳐 쓸 글은 배열에 담는다.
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
#include <string.h>

int main(void) {
    char word[] = "strawberry";
    word[5] = '\0';
    printf("%s %zu\n", word, strlen(word));
    printf("%zu %c\n", sizeof(word), word[6]);
    return 0;
}
`,
      expected: "straw 5\n11 e",
      explanation: "5번 칸에 끝 표시를 넣어 문자열은 straw에서 끝나고 길이는 5다. 배열은 글자 열 개와 끝 표시를 담은 11바이트 그대로이고, 6번 칸의 e도 남아 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`char copy[5];`에 `\"hello\"`를 한 글자씩 복사했더니 출력할 때 오류가 났다. 무엇이 모자란지 설명하고, 배열의 크기와 복사한 뒤에 할 일을 쓰라.",
      answer: md`
\`"hello"\`는 글자 다섯 개와 끝을 나타내는 \`'\0'\`으로 이루어져 여섯 바이트가 필요하다. 다섯 칸에는 끝 표시가 들어가지 않으므로 \`%s\`로 출력하면 배열 밖까지 읽는다.

배열을 \`char copy[6];\`으로 만들고, 다섯 글자를 복사한 뒤 \`copy[5] = '\0';\`을 넣는다. 반복할 때 \`'\0'\`까지 함께 복사해도 된다.
`,
      keyPoints: [
        "끝 표시 '\\0'이 들어갈 자리가 없다고 썼다.",
        "필요한 크기가 길이 + 1인 6이라고 썼다.",
        "복사한 뒤 끝 표시를 넣는다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`\"banana\"`를 담으려면 `char` 배열이 적어도 몇 칸이어야 하는가?",
      choices: ["5", "6", "7", "8"],
      answer: 2,
      explanation: "글자 여섯 개와 끝을 나타내는 `'\\0'` 하나를 담아야 하므로 7칸이다. 6칸이면 끝 표시가 들어갈 자리가 없다.",
    },
    {
      key: "c2",
      question: "`char s[20] = \"cat\";`일 때 `strlen(s)`와 `sizeof(s)`는?",
      choices: ["3과 20", "3과 4", "4와 20", "20과 20"],
      answer: 0,
      explanation: "`strlen`은 끝 표시 앞까지의 글자 수라 3이고, `sizeof`는 배열 전체의 크기라 20이다. 배열을 `char s[]`로 선언했다면 `sizeof`는 4가 된다.",
    },
    {
      key: "c3",
      question: "문자열 `s`의 모든 글자를 한 번씩 보는 반복은?",
      choices: [
        "`for (int i = 0; s[i] != '0'; i++)`",
        "`for (int i = 0; i < sizeof(s); i++)`",
        "`for (int i = 1; s[i] != '\\0'; i++)`",
        "`for (int i = 0; s[i] != '\\0'; i++)`",
      ],
      answer: 3,
      explanation: "끝 표시 `'\\0'`을 만날 때까지 0번부터 본다. `'0'`은 숫자 글자라서 끝을 알아보지 못한다. `sizeof`는 배열의 크기이므로 글이 끝난 뒤의 칸까지 보고, 함수가 넘겨받은 문자열에서는 주소의 크기가 된다.",
    },
    {
      key: "c4",
      question: "`toupper(text[i]);`를 실행했지만 글이 바뀌지 않았다. 까닭은?",
      choices: [
        "`toupper`는 소문자에만 쓸 수 있기 때문이다.",
        "바꾼 글자를 돌려줄 뿐이라, 돌려받은 값을 `text[i]`에 넣어야 하기 때문이다.",
        "끝 표시를 넣지 않았기 때문이다.",
        "`<string.h>`를 붙이지 않았기 때문이다.",
      ],
      answer: 1,
      explanation: "글자 하나를 넘기면 값이 복사되므로 함수가 원래 배열을 바꿀 수 없다. `text[i] = toupper((unsigned char)text[i]);`처럼 돌려받은 값을 넣는다. 소문자가 아닌 글자는 그대로 돌려준다.",
    },
    {
      key: "c5",
      question: "`char id[10];`에 낱말을 안전하게 읽는 코드는?",
      choices: ["`scanf(\"%s\", id);`", "`scanf(\"%9s\", id);`", "`scanf(\"%10s\", id);`", "`scanf(\"%9s\", &id[1]);`"],
      answer: 1,
      explanation: "끝 표시가 들어갈 한 칸을 빼고 9글자까지만 읽는다. 숫자를 적지 않으면 긴 입력이 배열을 넘고, 10으로 적으면 끝 표시가 열한 번째 칸에 들어간다. `&id[1]`은 한 칸 뒤에서 시작하므로 다시 한 칸이 모자란다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · C 문자열 리터럴",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/c-string-literals",
      note: "따옴표로 적은 문자열의 저장 방식",
    },
    {
      title: "Beej's Guide to C Programming · Strings (영문)",
      url: "https://beej.us/guide/bgc/html/split/strings.html",
      note: "끝 표시와 문자열 배열 (영문)",
    },
    {
      title: "SEI CERT · STR31-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/STR31-C.+Guarantee+that+storage+for+strings+has+sufficient+space+for+character+data+and+the+null+terminator",
      note: "문자열과 끝 표시를 담을 자리를 보장하는 규칙 (영문)",
    },
  ],
});
