import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-string-functions";

export default defineLesson({
  id: "c-string-functions",
  title: "문자열 비교하고 이어 붙이기",
  tier: "core",
  requires: ["c-strings"],
  goal: "strcmp로 비교하고 strstr로 찾으며, snprintf로 배열을 넘지 않게 글을 만들고 잘렸는지 확인한다.",
  why: "문자열을 =로 복사하거나 ==로 비교하는 습관은 C에서 통하지 않는다. 복사할 때 받을 배열의 크기를 확인하지 않는 strcpy는 수십 년 동안 보안 사고의 원인이었다.",
  body: md`
### 비교는 strcmp로 한다

문자열은 배열이라 \`==\`로 비교하면 내용이 아니라 놓인 자리를 비교한다. 내용은 \`<string.h>\`의 \`strcmp\`로 비교한다.

| \`strcmp(a, b)\`의 결과 | 뜻 |
| --- | --- |
| 0 | 내용이 같다. |
| 0보다 작다 | 사전 순서로 \`a\`가 앞이다. |
| 0보다 크다 | 사전 순서로 \`a\`가 뒤다. |

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char answer[] = "yes";
    if (strcmp(answer, "yes") == 0) {
        printf("같은 글이다\n");
    }
    printf("%d\n", strcmp("apple", "banana") < 0);    // apple이 앞이므로 참
    printf("%d\n", strcmp("Zoo", "apple") < 0);       // 대문자의 번호가 소문자보다 작다
    return 0;
}
\`\`\`

\`\`\`output
같은 글이다
1
1
\`\`\`

같을 때 0, 즉 **거짓**에 해당하는 값이 나온다. \`if (strcmp(answer, "yes"))\`는 "다르면"이라는 뜻이 된다. 헷갈리지 않게 언제나 \`== 0\`을 적는다.

### 복사와 이어 붙이기는 snprintf로 한다

\`strcpy(받을 곳, 글)\`은 받을 배열의 크기를 묻지 않는다. 글이 더 길면 배열 밖까지 쓴다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char id[6];
    strcpy(id, "minsoo");    // 끝 표시까지 7바이트가 필요하다
    printf("%s\n", id);
    return 0;
}
\`\`\`

\`\`\`output
경고 · 6번째 줄: strcpy로 옮길 문자열은 끝의 '\0'까지 7바이트인데 받을 배열은 6바이트입니다.
    strcpy(id, "minsoo");    // 끝 표시까지 7바이트가 필요하다
    ^
    'strcpy' will always overflow; destination buffer has size 6, but the source string has length 7 (including NUL byte)
6번째 줄: strcpy에 필요한 공간은 7바이트인데 변수 id의 크기는 6바이트입니다.
\`\`\`

\`snprintf(받을 배열, 배열의 크기, 서식, …)\`는 \`printf\`가 화면에 쓸 글을 배열에 쓴다. 끝 표시까지 **크기를 넘지 않게** 쓰고, 남는 글은 자른다. 돌려주는 값은 자르지 않았다면 필요했을 길이다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    char id[6];
    int need = snprintf(id, sizeof(id), "%s", "minsoo");
    printf("[%s] 필요한 길이 %d\n", id, need);
    if (need >= (int)sizeof(id)) {
        printf("잘렸다\n");
    }

    char file[32];
    snprintf(file, sizeof(file), "%s-%03d.%s", "report", 7, "txt");
    printf("%s\n", file);
    return 0;
}
\`\`\`

\`\`\`output
[minso] 필요한 길이 6
잘렸다
report-007.txt
\`\`\`

돌려받은 값이 **배열의 크기 이상**이면 글이 잘렸다. 잘린 파일 이름이나 아이디를 그대로 쓰면 엉뚱한 대상을 다루게 되므로, 잘렸을 때 할 일을 정해 둔다.

### 여러 번 이어 붙인다

지금까지 쓴 길이를 기억해 두면, 다음 글을 그 자리부터 쓸 수 있다. \`&line[used]\`는 \`used\`번 칸부터라는 뜻이고, 남은 크기는 \`sizeof(line) - used\`다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int numbers[] = {3, 14, 159};
    char line[32] = "";
    int used = 0;
    for (int i = 0; i < 3; i++) {
        used += snprintf(&line[used], sizeof(line) - used, "%d ", numbers[i]);
    }
    printf("[%s] %d글자\n", line, used);
    return 0;
}
\`\`\`

\`\`\`output
[3 14 159 ] 9글자
\`\`\`

이 코드는 32바이트로 충분할 때만 옳다. 자리가 모자라면 \`used\`가 배열의 크기를 넘어 다음 계산이 틀어지므로, 매번 돌려받은 값을 확인하고 멈춘다.

### 찾기

| 함수 | 찾았을 때 | 없을 때 |
| --- | --- | --- |
| \`strchr(글, 글자)\` | 글자가 있는 자리 | \`NULL\` |
| \`strstr(글, 찾을 글)\` | 글이 시작하는 자리 | \`NULL\` |

자리(포인터)를 어떻게 쓰는지는 [[lesson:c-address-pointer]]에서 다룬다. 여기서는 \`strstr(mail, "@") != NULL\`처럼 **있는지 확인**하는 데만 쓴다.

:::warn 흔한 오해: strncpy는 안전한 strcpy다
\`strncpy(id, "minsoo", 5)\`는 다섯 글자를 채우고 **끝 표시를 넣지 않는다**. 원래 문자열이 아니라 고정된 길이의 칸을 채우려고 만든 함수다. 잘릴 수 있는 복사에는 언제나 끝 표시를 넣는 \`snprintf\`를 쓴다.
:::
`,
  exercises,
  experiment: {
    title: "받을 배열의 크기와 복사 결과",
    diagram: "c-string-buffer",
    instructions: md`
1. 글을 \`hello\`로, 배열의 크기를 5로 두고 \`strcpy\`와 \`snprintf\`의 결과를 비교하십시오.
2. 크기를 하나씩 늘려 \`strcpy\`가 배열을 넘지 않는 가장 작은 크기를 찾고, 글자 수와 비교하십시오.
3. 글을 \`안녕\`으로 바꾸고 필요한 크기를 확인하십시오. \`snprintf\`의 크기를 줄여 글자가 어디에서 잘리는지 보십시오.
`,
    expected: md`
- \`hello\`는 6바이트가 있어야 한다. 5바이트에서 \`strcpy\`는 끝 표시를 배열 밖에 쓰고, \`snprintf\`는 \`hell\`까지 쓴 뒤 끝 표시를 넣는다.
- \`안녕\`은 한 글자가 3바이트라 7바이트가 필요하다. 크기를 줄이면 글자의 가운데 바이트에서 잘려 깨진 글자가 남을 수 있다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 글을 줄바꿈까지 그대로 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    char code[5];
    int need = snprintf(code, sizeof(code), "%s%d", "AB", 1234);
    printf("%s\n", code);
    printf("%d\n", need);
    return 0;
}
`,
      expected: "AB12\n6",
      explanation: "만들려는 글은 AB1234로 여섯 글자다. 배열이 5바이트라 끝 표시를 뺀 네 글자 AB12만 들어가고, 돌려주는 값은 잘리지 않았을 때의 길이 6이다. 6이 크기 5 이상이므로 잘렸음을 알 수 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`if (strcmp(input, \"quit\")) { return 0; }`가 `quit`이 아닌 명령에서 프로그램을 끝낸다. 까닭을 설명하고 고친 조건을 쓰라.",
      answer: md`
\`strcmp\`는 두 글이 같으면 0을 돌려주고, C의 조건에서 0은 거짓이다. 그래서 \`if (strcmp(input, "quit"))\`는 두 글이 **다를 때** 참이 되어 다른 명령에서 끝난다.

\`if (strcmp(input, "quit") == 0)\`으로 고친다. 0과 비교하는 식을 적으면 같은지 묻는 조건임이 드러난다.
`,
      keyPoints: [
        "같을 때 0을 돌려준다고 썼다.",
        "0은 조건에서 거짓이라 뜻이 반대가 된다고 썼다.",
        "== 0을 붙인 조건으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`strcmp(\"kim\", \"kim\")`의 값은?",
      choices: ["1", "0", "3", "true"],
      answer: 1,
      explanation: "내용이 같으면 0이다. 같음을 참(1)으로 돌려준다고 여기면 조건이 거꾸로 된다. `strcmp(a, b) == 0`이 같은지 묻는 식이다.",
    },
    {
      key: "c2",
      question: "`char s[8] = \"cat\";` 다음에 `s = \"dog\";`를 쓰면?",
      choices: [
        "내용이 dog로 바뀐다.",
        "실행하는 도중 멈춘다.",
        "`s`가 가리키는 자리가 바뀐다.",
        "컴파일되지 않는다.",
      ],
      answer: 3,
      explanation: "배열에는 선언할 때만 글을 =로 넣을 수 있고, 그 뒤에는 대입할 수 없다. `snprintf(s, sizeof(s), \"%s\", \"dog\");`로 내용을 바꾼다. 가리키는 자리를 바꾸는 것은 배열이 아니라 포인터 변수일 때다.",
    },
    {
      key: "c3",
      question: "`char id[10];`에서 `int need = snprintf(id, sizeof(id), \"%s\", name);`을 실행했다. 글이 잘렸는지 확인하는 조건은?",
      choices: ["`need >= 10`", "`need == 0`", "`need > 10`", "`strlen(id) == need`"],
      answer: 0,
      explanation: "돌려받는 값은 끝 표시를 뺀 필요한 길이다. 10이면 끝 표시까지 11바이트가 필요하므로 이미 잘렸다. `need > 10`은 딱 10글자일 때를 놓친다. `strlen(id) == need`는 잘리지 않았을 때 참이 된다.",
    },
    {
      key: "c4",
      question: "`strcpy(dst, src)`가 위험한 까닭은?",
      choices: [
        "끝 표시를 복사하지 않기 때문이다.",
        "`src`의 내용을 바꾸기 때문이다.",
        "`dst`의 크기를 모른 채 끝 표시까지 모두 쓰기 때문이다.",
        "한글을 복사할 수 없기 때문이다.",
      ],
      answer: 2,
      explanation: "`strcpy`는 끝 표시를 포함해 모두 복사하므로 `dst`가 작으면 배열 밖을 덮어쓴다. 크기를 넘기는 `snprintf`를 쓰거나, 복사하기 전에 길이를 확인한다.",
    },
    {
      key: "c5",
      question: "사전 순서로 `a`가 `b`보다 앞인지 확인하는 조건은?",
      choices: ["`a < b`", "`strcmp(a, b) == 0`", "`strlen(a) < strlen(b)`", "`strcmp(a, b) < 0`"],
      answer: 3,
      explanation: "`strcmp`가 0보다 작으면 `a`가 앞이다. `a < b`는 배열이 놓인 자리를 비교하고, 길이는 사전 순서와 관계가 없다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · snprintf",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/snprintf-snprintf-snprintf-l-snwprintf-snwprintf-l",
      note: "크기를 넘기는 출력 함수와 돌려주는 값",
    },
    {
      title: "Microsoft Learn · strcpy",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strcpy-wcscpy-mbscpy",
      note: "크기를 확인하지 않는 복사의 주의 사항",
    },
    {
      title: "Beej's Guide to C Programming · Characters and Strings II (영문)",
      url: "https://beej.us/guide/bgc/html/split/characters-and-strings-ii.html",
      note: "문자열을 다루는 여러 방법 (영문)",
    },
  ],
});
