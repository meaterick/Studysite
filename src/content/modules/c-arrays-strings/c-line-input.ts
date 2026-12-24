import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-line-input";

export default defineLesson({
  id: "c-line-input",
  title: "한 줄 입력과 검사",
  tier: "core",
  requires: ["c-string-functions", "c-scanf-input"],
  goal: "fgets로 한 줄을 읽고 strtol로 끝까지 확인해, 틀린 입력을 틀렸다고 알려 주는 프로그램을 만든다.",
  why: "사람이 적은 입력은 언제든 틀린다. \"12개\"를 12로 받아들이거나 \"abc\"를 0으로 받아들이면, 잘못된 값이 조용히 계산에 섞인다.",
  body: md`
### 한 줄을 통째로 읽는다

[[lesson:c-scanf-input]]의 \`scanf\`는 빈칸에서 낱말을 끊고, 서식에 맞지 않는 글을 입력에 남겨 둔다. 사람이 줄 단위로 적는 입력은 **한 줄을 먼저 읽고, 그 글을 검사**하는 편이 다루기 쉽다.

\`fgets(배열, 배열의 크기, stdin)\`은 한 줄을 읽어 배열에 담고 끝 표시를 넣는다. 크기를 넘지 않으며, 더 읽을 것이 없으면 \`NULL\`을 돌려준다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char line[32];
    if (fgets(line, sizeof(line), stdin) == NULL) {
        printf("입력이 없습니다\n");
        return 1;
    }
    printf("[%s]\n", line);              // 줄바꿈까지 들어 있다
    line[strcspn(line, "\n")] = '\0';    // 줄바꿈을 끝 표시로 바꾼다
    printf("[%s]\n", line);
    return 0;
}
\`\`\`

\`\`\`stdin
apple box
\`\`\`

\`\`\`output
apple box
[apple box
]
[apple box]
\`\`\`

\`fgets\`는 **줄바꿈 글자도 함께 담는다**. 그대로 두면 \`strcmp(line, "yes")\`가 0이 되지 않는다. \`strcspn(line, "\n")\`은 줄바꿈이 나오기 전까지의 글자 수를 돌려주므로, 그 자리에 끝 표시를 넣으면 지워진다. 줄바꿈이 없으면 이미 끝 표시가 있는 자리에 다시 넣을 뿐이라 언제나 안전하다.

| 입력한 줄 | \`char line[6]\`에 담긴 것 | 알 수 있는 것 |
| --- | --- | --- |
| \`cat\` | \`cat\n\` | 한 줄이 모두 들어갔다. |
| \`abcdefgh\` | \`abcde\` | 줄바꿈이 없다. 줄이 배열보다 길어 나머지가 입력에 남았다. |
| 빈 줄 | \`\n\` | \`NULL\`이 아니다. 글자가 없는 줄이다. |

### 글을 숫자로 바꾸고 끝까지 확인한다

\`atoi("abc")\`는 0을 돌려준다. 진짜 0과 구별할 수 없으므로 사람이 적은 글에는 쓰지 않는다. \`<stdlib.h>\`의 \`strtol(글, &end, 10)\`은 십진수를 읽고, **읽기를 멈춘 자리**를 \`end\`에 알려 준다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    char *samples[] = {"42", "42개", "abc", "-7"};
    for (int i = 0; i < 4; i++) {
        char *end;                                  // 멈춘 자리를 받을 변수
        long value = strtol(samples[i], &end, 10);
        printf("\"%s\" → 값 %ld, 남은 글 \"%s\"\n", samples[i], value, end);
    }
    return 0;
}
\`\`\`

\`\`\`output
"42" → 값 42, 남은 글 ""
"42개" → 값 42, 남은 글 "개"
"abc" → 값 0, 남은 글 "abc"
"-7" → 값 -7, 남은 글 ""
\`\`\`

\`char *end\`는 글 안의 한 자리를 가리키는 변수다. 원리는 [[lesson:c-address-pointer]]에서 다루고, 여기서는 \`end\`부터 시작하는 글을 확인하는 데 쓴다. 숫자로만 된 글인지 알려면 세 가지를 본다.

| 확인할 것 | 조건 |
| --- | --- |
| 숫자를 하나라도 읽었는가 | \`end != text\` |
| 숫자 뒤에 남은 글이 없는가 | \`end[0] == '\0'\` |
| 쓰려는 범위 안의 값인가 | \`value >= 0 && value <= 100\` |

너무 큰 수는 \`long\`의 가장 큰 값으로 바뀐다. 그래서 쓰려는 범위를 확인하면 이 경우도 걸러진다.

### 여러 줄을 끝까지 읽는다

\`fgets\`가 \`NULL\`을 돌려줄 때까지 반복한다. 읽은 줄에서 여러 값을 나눌 때는 \`sscanf\`를 쓴다. 입력 대신 **배열에 든 글**을 읽는 \`scanf\`다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char line[64];
    int number = 0;
    while (fgets(line, sizeof(line), stdin) != NULL) {
        number++;
        char name[32], extra;
        int price;
        if (sscanf(line, "%31s %d %c", name, &price, &extra) == 2) {
            printf("%d번째 줄: %s %d원\n", number, name, price);
        } else {
            printf("%d번째 줄을 읽을 수 없습니다\n", number);
        }
    }
    return 0;
}
\`\`\`

\`\`\`stdin
milk 2500
bread
egg 300 won
\`\`\`

\`\`\`output
milk 2500
1번째 줄: milk 2500원
bread
2번째 줄을 읽을 수 없습니다
egg 300 won
3번째 줄을 읽을 수 없습니다
\`\`\`

서식 끝의 \`%c\`는 남은 글자를 잡아낸다. 값을 정확히 두 개 읽었을 때만 옳은 줄이다. 틀린 줄이 있어도 그 줄만 건너뛰므로 다음 줄은 정상으로 읽힌다. \`scanf\`로 바로 읽었다면 \`bread\` 다음부터 모두 어긋난다.

:::warn 흔한 오해: fflush(stdin)으로 남은 입력을 비운다
\`fflush\`는 출력에 쓰는 함수이고, 입력에 쓰면 무슨 일이 생길지 C 표준이 정하지 않는다. 한 줄씩 \`fgets\`로 읽으면 비울 입력이 남지 않는다.
:::

:::warn 흔한 오해: 틀린 입력은 0으로 받으면 된다
0도 뜻이 있는 값이다. 재고 0개와 "읽지 못함"이 같은 값이 되면 나중에 구별할 수 없다. 읽지 못했다는 사실을 따로 알리고, 무엇이 틀렸는지 말해 준다.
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
#include <stdlib.h>

int main(void) {
    char text[] = "12ab34";
    char *end;
    long value = strtol(text, &end, 10);
    printf("%ld [%s]\n", value, end);
    value = strtol(end, &end, 10);
    printf("%ld [%s]\n", value, end);
    return 0;
}
`,
      expected: "12 [ab34]\n0 [ab34]",
      explanation: "첫 번째는 12까지 읽고 ab34 앞에서 멈춘다. 두 번째는 a에서 시작하므로 숫자를 하나도 읽지 못해 0을 돌려주고, 멈춘 자리도 움직이지 않는다. 0만 보고는 읽었는지 알 수 없으므로 멈춘 자리를 확인한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`fgets(line, sizeof(line), stdin);` 다음에 `if (strcmp(line, \"yes\") == 0)`을 썼더니 yes를 입력해도 참이 되지 않는다. 까닭을 설명하고 고치는 코드를 쓰라.",
      answer: md`
\`fgets\`는 줄 끝의 줄바꿈 글자도 배열에 담는다. yes를 입력하면 \`line\`의 내용은 \`"yes\n"\`이라 \`"yes"\`와 다르다.

비교하기 전에 \`line[strcspn(line, "\n")] = '\0';\`으로 줄바꿈을 끝 표시로 바꾼다. \`fgets\`가 \`NULL\`을 돌려주면 \`line\`에 읽은 글이 없으므로, 그 경우도 먼저 확인한다.
`,
      keyPoints: [
        "fgets가 줄바꿈까지 담는다고 썼다.",
        "두 글의 내용이 달라 0이 되지 않는다고 썼다.",
        "줄바꿈 자리에 끝 표시를 넣는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`char line[10];`에서 `fgets(line, sizeof(line), stdin)`이 한 번에 담는 글자는 끝 표시를 빼고 최대 몇 개인가?",
      choices: ["8", "9", "10", "한 줄 전체"],
      answer: 1,
      explanation: "끝 표시가 한 칸을 쓰므로 9글자까지 담는다. 줄바꿈도 글자 하나로 센다. 줄이 더 길면 나머지는 입력에 남아 다음 `fgets`가 읽는다.",
    },
    {
      key: "c2",
      question: "글자 없이 엔터만 누른 줄을 `fgets`로 읽으면?",
      choices: [
        "`NULL`을 돌려준다.",
        "빈 문자열이 담긴다.",
        "다음 줄까지 이어 읽는다.",
        "줄바꿈 글자 하나가 담긴다.",
      ],
      answer: 3,
      explanation: "빈 줄에도 줄바꿈 글자가 있으므로 그 글자가 담긴다. `NULL`은 더 읽을 입력이 없을 때 나온다. 둘을 같게 다루면 빈 줄에서 프로그램이 끝나 버린다.",
    },
    {
      key: "c3",
      question: "`long v = strtol(text, &end, 10);` 뒤에 `text`가 숫자로만 되어 있는지 확인하는 조건은?",
      choices: [
        "`end != text && end[0] == '\\0'`",
        "`v != 0`",
        "`end == text`",
        "`strlen(text) > 0`",
      ],
      answer: 0,
      explanation: "하나라도 읽었고(`end != text`), 남은 글이 없어야(`end[0] == '\\0'`) 한다. `v != 0`은 글 \"0\"을 틀렸다고 하고 \"12개\"를 옳다고 한다. `end == text`는 하나도 읽지 못했다는 뜻이다.",
    },
    {
      key: "c4",
      question: "`atoi`를 사용자 입력에 쓰지 않는 까닭은?",
      choices: [
        "음수를 읽을 수 없기 때문이다.",
        "문자열의 내용을 바꾸기 때문이다.",
        "읽지 못했을 때도 0을 돌려주어 진짜 0과 구별할 수 없기 때문이다.",
        "결과가 `double`이기 때문이다.",
      ],
      answer: 2,
      explanation: "`atoi(\"abc\")`와 `atoi(\"0\")`은 모두 0이고, \"42개\"는 말없이 42가 된다. 범위를 넘는 수에서는 동작이 정해져 있지도 않다. 음수는 읽을 수 있다.",
    },
    {
      key: "c5",
      question: "`sscanf(line, \"%31s %d %c\", name, &n, &extra) == 2`에서 `%c`를 넣은 까닭은?",
      choices: [
        "줄바꿈을 지우려고",
        "숫자 뒤에 남은 글이 있으면 값이 세 개가 되어 틀린 줄임을 알려고",
        "이름을 한 글자 더 읽으려고",
        "숫자가 음수인지 확인하려고",
      ],
      answer: 1,
      explanation: "`egg 300 won`처럼 뒤에 글이 있으면 `%c`까지 채워져 3이 나온다. 빈칸이 앞에 있는 `%c`는 빈칸과 줄바꿈을 건너뛰고 다음 글자를 찾으므로, 줄바꿈만 남았을 때는 채워지지 않는다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · fgets",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fgets-fgetws",
      note: "줄바꿈을 함께 담는 규칙과 돌려주는 값",
    },
    {
      title: "Microsoft Learn · strtol",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strtol-wcstol-strtol-l-wcstol-l",
      note: "멈춘 자리와 범위를 벗어난 값의 처리",
    },
    {
      title: "Linux manual page · strtol(3) (영문)",
      url: "https://man7.org/linux/man-pages/man3/strtol.3.html",
      note: "오류를 빠짐없이 확인하는 예제 (영문)",
    },
  ],
});
