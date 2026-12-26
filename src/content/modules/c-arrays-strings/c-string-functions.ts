import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-string-functions";

export default defineLesson({
  id: "c-string-functions",
  title: "문자열 비교하고 이어 붙이기",
  tier: "core",
  requires: ["c-strings"],
  goal: "strcmp로 두 문자열의 내용을 비교하고, strstr로 문자열 안에 원하는 내용이 있는지 확인한다. snprintf로 배열의 크기를 넘지 않게 문자열을 만들고, 반환값으로 문자열이 잘렸는지 판단한다.",
  why: "사용자가 입력한 명령이 quit인지 확인하려면 두 문자열을 비교해야 하고, 이름과 번호로 파일 이름을 만들려면 문자열을 이어 붙여야 한다. C에서는 ==로 문자열의 내용을 비교할 수 없고, =로 문자열을 복사할 수도 없다. 또 문자열이 저장할 배열보다 길면 배열 밖의 메모리를 덮어쓸 수 있다. 이 오류는 수십 년 동안 보안 사고의 원인이었다.",
  body: md`
### 비교는 strcmp로 한다

사용자가 입력한 명령이 \`quit\`인지 확인하려면 두 문자열의 내용을 비교해야 한다. 문자열은 배열에 저장되어 있으므로 \`==\`로는 내용을 비교할 수 없다. 배열에 \`==\`를 쓰면 원소의 값이 아니라 두 배열이 저장된 메모리 위치를 비교한다. 그래서 서로 다른 배열이면 내용이 같아도 결과가 거짓이다.

다른 프로그램에서 호출해 사용하도록 미리 작성한 함수의 모음을 **라이브러리(library)**라 한다. C 언어의 공식 규격인 C 표준에서 정한 라이브러리는 **표준 라이브러리(standard library)**라 하며, \`printf\`와 \`scanf\`가 여기에 속한다. 문자열을 비교하는 \`strcmp\`도 표준 라이브러리의 함수이고, 헤더 파일 \`<string.h>\`를 포함하면 호출할 수 있다.

\`strcmp(a, b)\`는 문자열 \`a\`와 \`b\`를 첫 문자부터 하나씩 비교한다. 처음으로 다른 문자가 나오면 문자 코드가 작은 쪽을 앞으로 판정한다. 모두 같다가 한쪽이 먼저 끝나면 짧은 쪽이 앞이다. 이렇게 정한 순서를 **사전 순서(lexicographic order)**라 하고, 비교한 결과는 다음 표의 반환값으로 알 수 있다.

| \`strcmp(a, b)\`의 반환값 | 뜻 |
| --- | --- |
| 0 | 두 문자열의 내용이 같다. |
| 0보다 작은 수 | 사전 순서로 \`a\`가 앞이다. |
| 0보다 큰 수 | 사전 순서로 \`a\`가 뒤다. |

다음 코드는 \`answer\`의 내용이 \`yes\`인지 확인하고, 두 단어의 순서를 비교한다. \`strcmp("apple", "banana") < 0\`은 비교식이므로 참이면 1, 거짓이면 0이 출력된다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char answer[] = "yes";
    if (strcmp(answer, "yes") == 0) {
        printf("내용이 같다\n");
    }
    printf("%d\n", strcmp("apple", "banana") < 0);    // apple이 앞이므로 참
    printf("%d\n", strcmp("Zoo", "apple") < 0);       // Z의 문자 코드가 a보다 작으므로 참
    return 0;
}
\`\`\`

\`\`\`output
내용이 같다
1
1
\`\`\`

첫 문자 \`a\`의 문자 코드는 97이고 \`b\`는 98이므로 \`apple\`이 \`banana\`보다 앞이다. \`Z\`의 문자 코드는 90으로 \`a\`의 97보다 작다. 그래서 영어 사전과 달리 \`Zoo\`가 \`apple\`보다 앞으로 판정된다.

두 문자열이 같으면 반환값이 0이고, 조건에서 0은 **거짓**이다. 따라서 \`if (strcmp(answer, "yes"))\`는 "다르면 실행한다"는 뜻이 된다. 같은지 확인할 때는 항상 \`strcmp(answer, "yes") == 0\`으로 작성한다.

### strcpy는 배열의 크기를 확인하지 않는다

배열 \`id\`에 문자열 \`minsoo\`를 저장하려 한다. 배열에는 선언할 때만 \`=\`로 문자열을 저장할 수 있다. 선언한 뒤에 \`id = "minsoo";\`로 대입하면 컴파일되지 않으므로, 문자열을 복사하는 함수를 호출해야 한다.

\`strcpy(dst, src)\`는 문자열 \`src\`를 널 문자까지 배열 \`dst\`에 복사한다. \`dst\`는 destination(저장할 곳), \`src\`는 source(원본)를 줄인 이름이다. 이 함수는 \`dst\`의 크기를 확인하지 않으므로, \`src\`가 더 길면 배열 밖의 메모리까지 쓴다.

다음 코드는 6바이트 배열에 \`minsoo\`를 복사한다. 문자 6개와 널 문자를 합하면 7바이트가 필요하다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char id[6];
    strcpy(id, "minsoo");    // 널 문자까지 7바이트가 필요하다
    printf("%s\n", id);
    return 0;
}
\`\`\`

\`\`\`output
경고 · 6번째 줄: strcpy로 복사할 문자열은 끝의 '\0'까지 7바이트인데 저장할 배열은 6바이트입니다.
    strcpy(id, "minsoo");    // 널 문자까지 7바이트가 필요하다
    ^
    'strcpy' will always overflow; destination buffer has size 6, but the source string has length 7 (including NUL byte)
6번째 줄: strcpy에 필요한 공간은 7바이트인데 변수 id의 크기는 6바이트입니다.
\`\`\`

앞의 네 줄은 컴파일러의 경고이고, 마지막 줄은 실행 중에 발견된 오류다. 실행이 6번째 줄에서 멈췄으므로 \`printf\`의 출력이 없다. 이 사이트의 실행 환경은 배열의 범위를 검사하지만, 일반적인 환경에서는 멈추지 않고 배열 밖의 메모리를 덮어쓸 수 있다. \`dst\`에 저장된 문자열 뒤에 \`src\`를 이어 붙이는 \`strcat(dst, src)\`도 \`dst\`의 크기를 확인하지 않는다.

### 복사와 연결은 snprintf로 한다

\`<stdio.h>\`의 \`snprintf\`는 \`printf\`가 화면에 출력할 내용을 화면 대신 배열에 저장한다. 배열의 크기를 함께 전달하므로 배열 밖에 쓰지 않는다. 다음 표는 \`snprintf(id, sizeof(id), "%s", "minsoo")\`의 인자를 차례로 나타낸다.

| 인자 | 뜻 |
| --- | --- |
| \`id\` | 결과를 저장할 배열 |
| \`sizeof(id)\` | 저장할 배열의 크기(바이트) |
| \`"%s"\` | \`printf\`에 쓰는 것과 같은 서식 |
| \`"minsoo"\` | 서식에 넣을 값. 서식 지정자가 여러 개이면 값도 그 수만큼 전달한다. |

- \`snprintf\`는 널 문자를 포함해 배열의 크기를 넘지 않게 저장한다. 문자열이 더 길면 뒷부분을 자른다.
- 반환값은 자르지 않았을 때의 문자열 길이다. 널 문자는 길이에 포함하지 않는다.

한 문자열 뒤에 다른 문자열을 이어 붙이는 작업을 **연결(concatenation)**이라 한다. \`snprintf\`의 서식에 서식 지정자를 여러 개 쓰면 여러 값을 연결한 문자열을 만들 수 있다.

다음 코드는 6바이트 배열에 \`minsoo\`를 저장해 잘렸는지 확인하고, 세 값을 연결해 파일 이름을 만든다. 새로 나오는 표기는 두 가지다.

- \`(int)sizeof(id)\`: \`sizeof\`의 결과는 부호 없는 정수이므로, \`int\` 변수 \`need\`와 비교하기 전에 \`int\`로 변환한다.
- \`%03d\`: 정수를 세 자리로 출력하고, 남는 앞자리를 0으로 채운다. 7은 \`007\`이 된다.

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

\`minsoo\`의 길이는 6이므로 \`need\`는 6이다. 배열은 6바이트여서 문자 5개 \`minso\`와 널 문자만 저장되었다. 널 문자까지 필요한 크기는 \`need + 1\`바이트이므로, \`need\`가 **배열의 크기 이상**이면 문자열이 잘린 것이다. 배열이 6바이트일 때 \`need\`가 5이면 모두 저장되고, 6이면 1바이트가 부족하다.

두 번째 \`snprintf\`는 서식 \`"%s-%03d.%s"\`에 \`report\`, 7, \`txt\`를 차례로 넣어 \`report-007.txt\`를 만든다. 잘린 파일 이름을 그대로 쓰면 다른 파일을 열 수 있다. 그래서 문자열이 잘렸을 때 오류를 알리거나 작업을 멈추는 코드도 함께 작성한다.

### 반복문에서 이어서 저장한다

배열에 저장된 수 세 개를 한 문자열로 연결하려면 \`snprintf\`를 세 번 호출한다. 지금까지 저장한 길이를 변수 \`used\`에 기록하면, 다음 문자열을 그 뒤에 이어서 저장할 수 있다.

- 저장을 시작할 위치는 \`&line[used]\`이다. \`line\`의 \`used\`번 원소의 주소라는 뜻이다.
- 남은 크기는 \`sizeof(line) - used\`이다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int numbers[] = {3, 14, 159};
    char line[32] = "";
    int used = 0;
    for (int i = 0; i < 3; i++) {
        used += snprintf(&line[used], sizeof(line) - used, "%d ", numbers[i]);
    }
    printf("[%s] 길이 %d\n", line, used);
    return 0;
}
\`\`\`

\`\`\`output
[3 14 159 ] 길이 9
\`\`\`

서식 \`"%d "\`의 끝에 공백이 있으므로 수마다 공백이 하나씩 저장된다. 반복할 때마다 값은 다음과 같이 바뀐다.

| \`i\` | 저장을 시작한 위치 | 남은 크기 | 저장한 문자열 | 반환값 | 더한 뒤의 \`used\` |
| --- | --- | --- | --- | --- | --- |
| 0 | \`line[0]\` | 32 | \`"3 "\` | 2 | 2 |
| 1 | \`line[2]\` | 30 | \`"14 "\` | 3 | 5 |
| 2 | \`line[5]\` | 27 | \`"159 "\` | 4 | 9 |

이 코드는 배열의 크기가 충분할 때만 올바르게 동작한다. \`snprintf\`는 문자열을 잘라도 자르지 않았을 때의 길이를 반환하므로, \`used\`가 32보다 커질 수 있다. 이때 \`sizeof(line) - used\`는 부호 없는 정수의 계산이므로 음수가 아니라 매우 큰 수가 된다. 그러면 다음 \`snprintf\`가 배열 밖에 쓴다. 크기가 부족할 수 있을 때는 다음처럼 반환값을 \`used\`에 더하기 **전에** 확인한다.

\`\`\`c
int need = snprintf(&line[used], sizeof(line) - used, "%d ", numbers[i]);
if (need >= (int)sizeof(line) - used) {
    break;    // 잘렸으므로 반복을 끝낸다
}
used += need;
\`\`\`

### 문자열 안에서 찾는다

메일 주소에 \`@\`가 있는지 확인하는 것처럼, 문자열 안에서 원하는 문자나 문자열을 찾을 때는 \`<string.h>\`의 두 함수를 쓴다.

| 함수 | 찾는 대상 | 있을 때의 반환값 | 없을 때의 반환값 |
| --- | --- | --- | --- |
| \`strchr(s, '@')\` | 문자 하나 | 그 문자의 위치 | \`NULL\` |
| \`strstr(s, ".kr")\` | 문자열 | 그 문자열이 시작하는 위치 | \`NULL\` |

\`NULL\`은 해당하는 위치가 없음을 나타내는 값이다. 반환받은 위치를 사용하는 방법은 [[lesson:c-address-pointer]]에서 다룬다. 이 레슨에서는 반환값을 \`NULL\`과 비교해 **있는지 없는지**만 확인한다.

\`\`\`c-run
#include <stdio.h>
#include <string.h>

int main(void) {
    char mail[] = "kim@example.com";
    if (strchr(mail, '@') != NULL) {
        printf("@ 있음\n");
    }
    if (strstr(mail, ".kr") == NULL) {
        printf(".kr 없음\n");
    }
    return 0;
}
\`\`\`

\`\`\`output
@ 있음
.kr 없음
\`\`\`

\`mail\`에 \`@\`가 있으므로 \`strchr\`의 반환값은 \`NULL\`이 아니다. \`.kr\`은 없으므로 \`strstr\`은 \`NULL\`을 반환한다. 찾을 문자는 작은따옴표로, 찾을 문자열은 큰따옴표로 묶는다.

:::warn 흔한 오해: strncpy는 안전한 strcpy다
\`strncpy\`는 복사할 최대 바이트 수를 세 번째 인자로 전달받는 함수다. \`strncpy(id, "minsoo", 5)\`는 앞의 5바이트 \`minso\`만 복사하고 **널 문자를 저장하지 않는다**. 널 문자가 없는 배열을 \`%s\`로 출력하면 배열 밖까지 읽을 수 있다. \`strncpy\`는 문자열을 복사하려고 만든 함수가 아니라, 길이가 고정된 영역을 채우려고 만든 함수다. 잘릴 수 있는 복사에는 항상 널 문자를 저장하는 \`snprintf\`를 쓴다.
:::
`,
  exercises,
  experiment: {
    title: "저장할 배열의 크기와 복사 결과",
    diagram: "c-string-buffer",
    instructions: md`
1. 복사할 문자열을 \`hello\`로, 배열의 크기를 5로 설정하고 \`strcpy\`와 \`snprintf\`의 결과를 비교하십시오.
2. 배열의 크기를 1씩 늘려 \`strcpy\`가 배열 밖에 쓰지 않는 가장 작은 크기를 찾고, 문자의 수와 비교하십시오.
3. 문자열을 \`안녕\`으로 바꾸고 필요한 크기를 확인하십시오. 배열의 크기를 줄이면서 \`snprintf\`가 문자열을 어디에서 자르는지 확인하십시오.
`,
    expected: md`
- \`hello\`는 문자 5개와 널 문자를 합해 6바이트가 필요하다. 크기가 5이면 \`strcpy\`는 널 문자를 배열 밖에 쓴다. \`snprintf\`는 \`hell\`까지 저장한 뒤 널 문자를 저장한다.
- 한글 한 글자는 3바이트로 저장되므로 \`안녕\`은 널 문자까지 7바이트가 필요하다. 크기를 줄이면 한 글자를 이루는 3바이트의 중간에서 잘려, 글자가 올바르게 표시되지 않을 수 있다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "이 프로그램이 출력하는 내용을 줄바꿈까지 정확히 입력하십시오.",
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
      explanation: "서식 `%s%d`에 `\"AB\"`와 1234를 넣으면 `AB1234`가 되고 길이는 6이다. 배열 `code`는 5바이트이므로 문자 4개 `AB12`와 널 문자만 저장된다. 반환값은 실제로 저장한 길이 4가 아니라 자르지 않았을 때의 길이 6이다. 6은 배열의 크기 5 이상이므로 문자열이 잘렸음을 알 수 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "사용자가 `quit`을 입력하면 프로그램을 끝내려고 `if (strcmp(input, \"quit\")) { return 0; }`을 작성했다. 그런데 `quit`이 아닌 명령을 입력했을 때 프로그램이 끝난다. 이유를 설명하고, 조건을 올바르게 고쳐 쓰라.",
      answer: md`
\`strcmp\`는 두 문자열의 내용이 같으면 0을 반환하고, C의 조건에서 0은 거짓이다. 그래서 \`if (strcmp(input, "quit"))\`는 두 문자열이 **다를 때** 참이 된다. \`quit\`이 아닌 명령을 입력하면 조건이 참이 되어 \`return 0;\`이 실행된다.

조건을 \`if (strcmp(input, "quit") == 0)\`으로 고친다. 반환값이 0인지 비교하므로 두 문자열이 같을 때만 참이 된다.
`,
      keyPoints: [
        "두 문자열이 같으면 strcmp가 0을 반환한다고 썼다.",
        "0은 조건에서 거짓이므로 두 문자열이 다를 때 참이 된다고 썼다.",
        "반환값을 == 0으로 비교하는 조건으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`strcmp(\"kim\", \"kim\")`이 반환하는 값은?",
      choices: ["1", "0", "3", "true"],
      answer: 1,
      explanation: "`strcmp`는 두 문자열의 내용이 같으면 0을 반환한다. 1이나 `true`는 \"같으면 참을 반환한다\"고 잘못 이해했을 때의 값이며, 그렇게 이해하면 조건을 반대로 작성하게 된다. 3은 문자열 `kim`의 길이다. 두 문자열이 같은지 확인하는 식은 `strcmp(a, b) == 0`이다.",
    },
    {
      key: "c2",
      question: "`char s[8] = \"cat\";`으로 배열을 선언했다. 그다음 줄에 `s = \"dog\";`를 작성하면 어떻게 되는가?",
      choices: [
        "`s`의 내용이 `dog`로 바뀐다.",
        "실행하는 도중에 멈춘다.",
        "`s`가 저장된 위치가 바뀐다.",
        "컴파일되지 않는다.",
      ],
      answer: 3,
      explanation: "배열에는 선언할 때만 `=`로 문자열을 저장할 수 있다. 선언한 뒤에는 배열에 대입할 수 없으므로 컴파일 오류가 발생한다. 컴파일되지 않으면 실행 파일이 없으므로 내용이 바뀌거나 실행 중에 멈추는 일은 일어나지 않는다. 배열이 저장된 위치도 대입으로 바꿀 수 없다. 내용을 바꾸려면 `snprintf(s, sizeof(s), \"%s\", \"dog\");`를 호출한다.",
    },
    {
      key: "c3",
      question: "`char id[10];`을 선언하고 `int need = snprintf(id, sizeof(id), \"%s\", name);`을 실행했다. 문자열 `name`이 잘려서 저장되었는지 확인하는 조건은?",
      choices: ["`need >= 10`", "`need == 0`", "`need > 10`", "`strlen(id) == need`"],
      answer: 0,
      explanation: "`snprintf`의 반환값은 널 문자를 뺀 길이다. `need`가 10이면 널 문자까지 11바이트가 필요하므로 10바이트 배열에서는 이미 잘렸다. `need > 10`은 `need`가 정확히 10인 경우를 빠뜨린다. `need == 0`은 `name`이 빈 문자열이라는 뜻이다. `strlen(id) == need`는 저장된 길이와 필요한 길이가 같다는 뜻이므로 잘리지 않았을 때 참이 된다.",
    },
    {
      key: "c4",
      question: "`strcpy(dst, src)`를 호출하면 배열 `dst`의 밖까지 쓸 위험이 있다. 그 이유는?",
      choices: [
        "널 문자를 복사하지 않기 때문이다.",
        "`src`의 내용을 바꾸기 때문이다.",
        "`dst`의 크기를 확인하지 않고 `src`를 널 문자까지 모두 복사하기 때문이다.",
        "한글을 복사할 수 없기 때문이다.",
      ],
      answer: 2,
      explanation: "`strcpy`는 `dst`의 크기를 전달받지 않는다. `src`를 널 문자까지 모두 복사하므로 `dst`가 작으면 배열 밖의 메모리를 덮어쓴다. 널 문자는 함께 복사하고, `src`의 내용은 바꾸지 않으며, 한글도 바이트를 그대로 복사한다. 배열의 크기를 전달하는 `snprintf`를 쓰거나, 복사하기 전에 문자열의 길이를 확인한다.",
    },
    {
      key: "c5",
      question: "문자열 `a`가 사전 순서로 문자열 `b`보다 앞인지 확인하는 조건은?",
      choices: ["`a < b`", "`strcmp(a, b) == 0`", "`strlen(a) < strlen(b)`", "`strcmp(a, b) < 0`"],
      answer: 3,
      explanation: "`strcmp(a, b)`는 사전 순서로 `a`가 앞이면 0보다 작은 수를 반환한다. `a < b`는 내용이 아니라 두 배열이 저장된 위치를 비교한다. `strcmp(a, b) == 0`은 두 문자열이 같은지 확인하는 조건이다. 길이는 사전 순서를 정하는 기준이 아니다. `\"b\"`는 `\"apple\"`보다 짧지만 사전 순서로는 뒤다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · snprintf",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/snprintf-snprintf-snprintf-l-snwprintf-snwprintf-l",
      note: "배열의 크기를 전달받는 출력 함수와 반환값",
    },
    {
      title: "Microsoft Learn · strcpy",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strcpy-wcscpy-mbscpy",
      note: "크기를 확인하지 않는 복사의 주의 사항",
    },
    {
      title: "Beej's Guide to C Programming · Characters and Strings II (영문)",
      url: "https://beej.us/guide/bgc/html/split/characters-and-strings-ii.html",
      note: "문자열을 처리하는 여러 함수 (영문)",
    },
  ],
});
