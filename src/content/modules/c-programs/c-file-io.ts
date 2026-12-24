import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-file-io";

export default defineLesson({
  id: "c-file-io",
  title: "파일 입출력",
  tier: "core",
  requires: ["c-line-input", "c-out-parameters"],
  goal: "파일을 열고 확인하고 닫으며, 한 줄씩 읽어 검사하고, 목적에 맞는 모드로 쓴다.",
  why: "변수의 값은 프로그램이 끝나면 사라진다. 다음에 실행할 때도 남으려면 파일에 적어야 한다. 설정, 기록, 저장된 게임은 모두 파일이고, 다른 프로그램과 자료를 주고받을 때도 파일을 쓴다.",
  body: md`
### 열고, 확인하고, 쓰고, 닫는다

\`fopen\`은 파일을 열어 \`FILE *\`를 돌려준다. 열지 못하면 \`NULL\`이다. 화면에 쓰는 \`printf\`에 파일을 더 적은 것이 \`fprintf\`다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    FILE *out = fopen("scores.txt", "w");       // 쓰려고 연다
    if (out == NULL) {
        printf("파일을 열 수 없습니다\n");
        return 1;
    }
    fprintf(out, "mina 80\n");
    fprintf(out, "jun 95\n");
    fclose(out);                                // 닫아야 모두 기록된다

    FILE *in = fopen("scores.txt", "r");        // 읽으려고 연다
    if (in == NULL) {
        printf("파일을 열 수 없습니다\n");
        return 1;
    }
    char line[64];
    int number = 0;
    while (fgets(line, sizeof(line), in) != NULL) {   // 줄이 없으면 NULL
        number++;
        printf("%d: %s", number, line);         // line에 \n이 들어 있다
    }
    fclose(in);
    return 0;
}
\`\`\`

\`\`\`output
1: mina 80
2: jun 95
\`\`\`

쓴 글은 잠시 메모리에 모아 두었다가 한꺼번에 파일로 옮긴다. \`fclose\`가 남은 것을 모두 옮기므로, 닫지 않으면 마지막 부분이 빠질 수 있다. 이 사이트에서는 실행한 뒤 만들어진 파일의 내용이 결과 아래에 나타난다.

### 모드를 고른다

| 모드 | 파일이 있으면 | 파일이 없으면 | 쓰는 곳 |
| --- | --- | --- | --- |
| \`"r"\` | 처음부터 읽는다. | \`NULL\`을 돌려준다. | 읽기 |
| \`"w"\` | **내용을 모두 지우고** 쓴다. | 새로 만든다. | 새로 저장하기 |
| \`"a"\` | 끝에 이어 쓴다. | 새로 만든다. | 기록 남기기 |

\`b\`를 붙인 \`"rb"\`, \`"wb"\`는 사진처럼 글이 아닌 파일에 쓴다. Windows에서는 \`b\`가 없으면 줄바꿈이 두 글자로 바뀌어 내용이 달라진다.

### 줄마다 검사한다

파일의 내용은 사람이 고쳤을 수도 있다. 한 줄씩 읽어 모양을 확인하고, 틀린 줄은 **줄 번호와 함께** 알린다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    FILE *in = fopen("prices.txt", "r");
    if (in == NULL) {
        printf("prices.txt를 열 수 없습니다\n");
        return 1;
    }
    char line[64], name[16];
    int price, sum = 0;
    for (int number = 1; fgets(line, sizeof(line), in) != NULL; number++) {
        if (sscanf(line, "%15s %d", name, &price) != 2) {
            printf("%d번째 줄을 읽을 수 없습니다: %s", number, line);
            continue;
        }
        sum += price;
    }
    fclose(in);
    printf("합계 %d원\n", sum);
    return 0;
}
// ===== prices.txt =====
milk 2500
bread ???
salt 900
\`\`\`

\`\`\`output
2번째 줄을 읽을 수 없습니다: bread ???
합계 3400원
\`\`\`

\`fscanf\`로 바로 읽으면 틀린 줄에서 멈춰 나머지를 읽지 못한다. \`fgets\`로 한 줄을 가져온 뒤 \`sscanf\`로 나누면 한 줄이 틀려도 다음 줄부터 이어 갈 수 있다.

:::warn 흔한 오해: while (!feof(in))으로 끝까지 읽는다
\`feof\`는 끝을 **지나서 읽으려고 한 뒤에야** 참이 된다. 이렇게 쓰면 마지막 줄을 한 번 더 처리한다. 읽는 함수의 반환값으로 반복을 멈춘다.
:::

:::warn 흔한 오해: "w"로 열어 한 줄만 고친다
\`"w"\`로 여는 순간 원래 내용이 모두 사라진다. 고치려면 모두 읽어 메모리에서 고친 뒤 다시 쓴다. 쓰다가 멈추면 원래 내용도 잃으므로, 중요한 파일은 다른 이름으로 다 쓴 뒤 \`rename\`으로 바꾼다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "마지막에 파일의 내용을 화면에 출력합니다. 출력되는 글을 줄바꿈까지 그대로 적으십시오.",
      code: c`
#include <stdio.h>

void save(const char *mode, const char *text) {
    FILE *f = fopen("log.txt", mode);
    if (f != NULL) {
        fprintf(f, "%s\n", text);
        fclose(f);
    }
}

int main(void) {
    save("w", "one");
    save("a", "two");
    save("w", "three");
    save("a", "four");

    char line[32];
    FILE *f = fopen("log.txt", "r");
    while (f != NULL && fgets(line, sizeof(line), f) != NULL) {
        printf("%s", line);
    }
    if (f != NULL) {
        fclose(f);
    }
    return 0;
}
`,
      expected: "three\nfour",
      explanation: "세 번째 호출의 `\"w\"`가 앞의 두 줄을 모두 지우고 three를 쓴다. 네 번째 호출의 `\"a\"`는 그 뒤에 four를 잇는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "설정 파일의 한 줄을 바꾸는 안전한 순서를 쓰고, 처음부터 \"w\"로 열면 안 되는 까닭을 설명하라.",
      answer: md`
\`"r"\`로 열어 모든 줄을 읽어 메모리에 담고 닫는다. 메모리에서 바꿀 줄을 고친다. 새 이름의 파일을 \`"w"\`로 열어 모두 쓰고, 닫는 데까지 성공했는지 확인한 뒤 원래 이름으로 바꾼다.

\`"w"\`로 여는 순간 원래 내용이 지워진다. 읽기도 전에 지워질 뿐 아니라, 쓰는 도중에 멈추면 원래 내용과 새 내용을 모두 잃는다.
`,
      keyPoints: [
        "먼저 모두 읽은 뒤 메모리에서 고친다고 썼다.",
        "\"w\"로 열면 원래 내용이 지워진다고 썼다.",
        "다 쓴 것을 확인한 뒤 원래 파일을 바꾼다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "실행할 때마다 기록을 한 줄씩 **덧붙이는** 파일은 어떤 모드로 여는가?",
      choices: ["`\"r\"`", "`\"w\"`", "`\"rb\"`", "`\"a\"`"],
      answer: 3,
      explanation: "`\"a\"`는 있는 내용을 두고 끝에 이어 쓴다. `\"w\"`는 열 때마다 앞의 기록을 모두 지운다. `\"r\"`과 `\"rb\"`는 읽기만 한다.",
    },
    {
      key: "c2",
      question: "`fopen(\"data.txt\", \"r\")`이 `NULL`을 돌려주었다. 가장 먼저 확인할 것은?",
      choices: [
        "파일이 프로그램을 실행한 폴더에 있는지",
        "파일의 내용이 비었는지",
        "`fclose`를 불렀는지",
        "파일에 한글이 있는지",
      ],
      answer: 0,
      explanation: "이름이 다르거나 다른 폴더에 있으면 열리지 않는다. 상대 경로는 실행한 폴더를 기준으로 한다. 빈 파일은 정상으로 열리고 첫 `fgets`가 `NULL`을 돌려준다.",
    },
    {
      key: "c3",
      question: "파일을 끝까지 한 줄씩 읽는 반복으로 옳은 것은?",
      choices: [
        "`while (!feof(f)) { fgets(line, 64, f); … }`",
        "`while (f != NULL) { fgets(line, 64, f); … }`",
        "`while (fgets(line, 64, f) != NULL) { … }`",
        "`while (line[0] != '\\0') { fgets(line, 64, f); … }`",
      ],
      answer: 2,
      explanation: "읽는 데 성공했을 때만 본문을 실행한다. `feof`를 쓴 반복은 마지막 줄을 읽은 뒤에도 한 번 더 돌아 같은 줄을 두 번 처리한다. `f`는 끝에 닿아도 `NULL`이 되지 않는다.",
    },
    {
      key: "c4",
      question: "파일에 쓴 뒤 `fclose`를 부르지 않았을 때 생길 수 있는 일은?",
      choices: [
        "파일의 앞부분이 지워진다.",
        "마지막에 쓴 내용이 파일에 남지 않을 수 있다.",
        "다음 `printf`가 파일에 쓰인다.",
        "파일이 읽기 전용이 된다.",
      ],
      answer: 1,
      explanation: "쓴 글은 메모리에 모였다가 옮겨진다. 정상으로 끝나면 남은 것을 옮겨 주지만, 도중에 멈추면 사라진다. 열어 둘 수 있는 파일의 수에도 한계가 있다.",
    },
    {
      key: "c5",
      question: "`fgets`로 한 줄을 읽은 뒤 `sscanf`로 나누는 방법이 `fscanf`로 바로 읽는 것보다 나은 까닭은?",
      choices: [
        "한 줄이 틀려도 다음 줄부터 이어서 읽을 수 있어서",
        "더 큰 파일을 열 수 있어서",
        "파일을 닫지 않아도 되어서",
        "정수와 글을 함께 읽을 수 있어서",
      ],
      answer: 0,
      explanation: "틀린 줄도 이미 가져왔으므로 건너뛰고 다음 줄로 간다. `fscanf`는 읽지 못한 글자를 그 자리에 남겨 같은 곳에서 계속 실패한다. 정수와 글은 두 방법 모두 읽을 수 있다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · fopen",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fopen-wfopen",
      note: "모드의 뜻과 돌려주는 값",
    },
    {
      title: "Microsoft Learn · fgets",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fgets-fgetws",
      note: "한 줄을 읽을 때의 끝 처리",
    },
    {
      title: "Beej's Guide to C Programming · File Input/Output (영문)",
      url: "https://beej.us/guide/bgc/html/split/file-inputoutput.html",
      note: "글 파일과 이진 파일 다루기 (영문)",
    },
  ],
});
