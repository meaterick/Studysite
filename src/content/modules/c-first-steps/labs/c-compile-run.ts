import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "주문서 출력하기",
    prompt: md`
\`printf\`로 아래 네 줄을 글자 하나까지 똑같이 출력합니다. 첫 줄은 이미 적혀 있습니다.

\`\`\`text
=== 주문서 ===
상품: "머그컵" 2개
할인: 10% 적용
메모: 문 앞\경비실
\`\`\`

- 큰따옴표는 \`\"\`, 퍼센트 기호는 \`%%\`, 역슬래시는 \`\\\`로 적습니다.
- 줄마다 끝에 \`\n\`을 넣습니다.
`,
    starter: c`
#include <stdio.h>

int main(void) {
    printf("=== 주문서 ===\n");
    // TODO: 나머지 세 줄을 출력합니다.
    return 0;
}
`,
    tests: c`
TEST("둘째 줄: 상품 이름을 큰따옴표로 감싼다") {
    CHECK_STR(LINE_OF(RUN_MAIN(""), 2), "상품: \"머그컵\" 2개", "둘째 줄");
}

TEST("셋째 줄: 퍼센트 기호를 하나 출력한다") {
    CHECK_STR(LINE_OF(RUN_MAIN(""), 3), "할인: 10% 적용", "셋째 줄");
}

TEST("넷째 줄: 역슬래시를 하나 출력한다") {
    CHECK_STR(LINE_OF(RUN_MAIN(""), 4), "메모: 문 앞\\경비실", "넷째 줄");
}

TEST("모두 네 줄이고 그 밖의 글은 없다") {
    CHECK_OUTPUT(RUN_MAIN(""), "=== 주문서 ===\n상품: \"머그컵\" 2개\n할인: 10% 적용\n메모: 문 앞\\경비실\n", "출력");
}
`,
    hints: [
      "`printf`를 세 번 더 적습니다. 첫 줄처럼 따옴표 안에 글을 넣고 끝에 `\\n`을 붙입니다.",
      "따옴표 안에서 `\"`를 그대로 적으면 글이 거기서 끝난 것으로 읽힙니다. `\\\"`로 적어야 글자로 읽힙니다. `%`는 두 번, `\\`도 두 번 적습니다.",
      "둘째 줄은 `printf(\"상품: \\\"머그컵\\\" 2개\\n\");`입니다. 셋째 줄은 `%%`, 넷째 줄은 `\\\\`를 써서 같은 모양으로 적습니다.",
    ],
    solution: c`
#include <stdio.h>

int main(void) {
    printf("=== 주문서 ===\n");
    printf("상품: \"머그컵\" 2개\n");
    printf("할인: 10%% 적용\n");
    printf("메모: 문 앞\\경비실\n");
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "오류 세 개를 찾아 고치기",
    faulty: true,
    prompt: md`
팬케이크 요리법을 출력하는 프로그램에 실수가 세 개 있습니다. **실행**을 눌러 첫 오류를 읽고, 하나씩 고치며 다시 실행합니다.

\`\`\`text
재료: 밀가루, 달걀, 우유
양: 2인분
시간: 15분
난이도: 쉬움
\`\`\`

- 앞의 둘은 컴파일러가 줄 번호로 알려 줍니다.
- 마지막 하나는 오류 없이 실행되지만 출력이 위와 다릅니다. 두 글을 비교해 찾습니다.
`,
    starter: c`
#include <stdio.h>

int main(void) {
    // TODO: 실수 세 개를 고칩니다.
    printf("재료: 밀가루, 달걀, 우유\n")
    prinft("양: 2인분\n");
    printf("시간: 15분n");
    printf("난이도: 쉬움\n");
    return 0;
}
`,
    tests: c`
TEST("컴파일되고 재료와 양을 출력한다") {
    const char *out = RUN_MAIN("");
    CHECK_STR(LINE_OF(out, 1), "재료: 밀가루, 달걀, 우유", "첫째 줄");
    CHECK_STR(LINE_OF(out, 2), "양: 2인분", "둘째 줄");
}

TEST("시간과 난이도가 서로 다른 줄에 나온다") {
    const char *out = RUN_MAIN("");
    CHECK_STR(LINE_OF(out, 3), "시간: 15분", "셋째 줄");
    CHECK_STR(LINE_OF(out, 4), "난이도: 쉬움", "넷째 줄");
}

TEST("모두 네 줄이고 그 밖의 글은 없다") {
    CHECK_OUTPUT(RUN_MAIN(""), "재료: 밀가루, 달걀, 우유\n양: 2인분\n시간: 15분\n난이도: 쉬움\n", "출력");
}
`,
    hints: [
      "첫 오류의 줄 번호와 `^`가 가리키는 자리를 봅니다. 그 줄의 끝에 무엇이 빠졌는지 위아래 줄과 비교합니다.",
      "하나를 고치고 다시 실행하면 함수의 이름을 모른다는 오류가 나옵니다. `printf`와 한 글자씩 비교합니다.",
      "마지막 실수는 `n` 앞에 있어야 할 글자가 빠진 것입니다. `\\n`이 되어야 줄이 바뀝니다.",
    ],
    solution: c`
#include <stdio.h>

int main(void) {
    printf("재료: 밀가루, 달걀, 우유\n");
    printf("양: 2인분\n");
    printf("시간: 15분\n");
    printf("난이도: 쉬움\n");
    return 0;
}
`,
  },
]);
