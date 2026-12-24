import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "실패해도 새지 않는 파일 읽기",
    prompt: md`
첫 수로 개수를, 이어서 그만큼의 정수를 적은 파일을 읽는 \`load_numbers\`를 완성합니다.

| 상황 | 돌려주는 값 |
| --- | --- |
| 모두 읽었다 | \`LOAD_OK\` |
| 파일을 열 수 없다 | \`LOAD_NO_FILE\` |
| 개수가 없거나 1에서 1000 사이가 아니다. 정수가 모자란다 | \`LOAD_BAD_FORMAT\` |
| 메모리를 받지 못했다 | \`LOAD_NO_MEMORY\` |

- 성공하면 새로 받은 배열과 개수를 \`*out\`에 씁니다. 해제는 부른 쪽이 합니다.
- 실패하면 \`*out\`을 바꾸지 않고, 그때까지 연 파일과 받은 메모리를 모두 정리합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

typedef enum { LOAD_OK, LOAD_NO_FILE, LOAD_BAD_FORMAT, LOAD_NO_MEMORY } LoadResult;

typedef struct {
    int *data;
    int count;
} Numbers;

LoadResult load_numbers(const char *file_name, Numbers *out) {
    // TODO: 열기 → 개수 읽기 → 메모리 받기 → 수 읽기. 실패하면 정리하고 까닭을 돌려줍니다.
    return LOAD_NO_FILE;
}

int main(void) {
    Numbers numbers = {NULL, 0};
    LoadResult result = load_numbers("data.txt", &numbers);
    printf("결과 %d, %d개:", result, numbers.count);    // 결과 0, 3개: 10 20 30
    for (int i = 0; i < numbers.count; i++) {
        printf(" %d", numbers.data[i]);
    }
    printf("\n");
    free(numbers.data);
    return 0;
}
// ===== data.txt =====
3
10 20 30
`,
    tests: c`
static void check_failure(const char *text, LoadResult expected, const char *what) {
    Numbers numbers = {NULL, -7};
    WRITE_FILE("t.txt", text);
    CHECK_EQ(load_numbers("t.txt", &numbers), expected, "%s", what);
    CHECK(numbers.data == NULL && numbers.count == -7, "%s: 실패했는데 *out이 바뀌었습니다", what);
}

TEST("파일의 수를 모두 읽는다") {
    Numbers numbers = {NULL, 0};
    WRITE_FILE("a.txt", "4\n5 -6 7\n8\n");
    CHECK_EQ(load_numbers("a.txt", &numbers), LOAD_OK, "돌려준 값");
    CHECK_EQ(numbers.count, 4, "개수");
    int expected[] = {5, -6, 7, 8};
    for (int i = 0; i < 4; i++) {
        CHECK_EQ(numbers.data[i], expected[i], "data[%d]", i);
    }
    free(numbers.data);
}

TEST("1000개까지 읽는다") {
    static char text[4096];
    int used = snprintf(text, sizeof(text), "1000\n");
    for (int i = 0; i < 1000; i++) {
        used += snprintf(text + used, sizeof(text) - used, "%d ", i % 10);
    }
    WRITE_FILE("big.txt", text);
    Numbers numbers = {NULL, 0};
    CHECK_EQ(load_numbers("big.txt", &numbers), LOAD_OK, "수가 1000개인 파일");
    CHECK_EQ(numbers.count, 1000, "개수");
    CHECK_EQ(numbers.data[999], 9, "data[999]");
    free(numbers.data);
}

TEST("없는 파일은 LOAD_NO_FILE") {
    Numbers numbers = {NULL, -7};
    CHECK_EQ(load_numbers("missing.txt", &numbers), LOAD_NO_FILE, "없는 파일");
    CHECK(numbers.data == NULL && numbers.count == -7, "실패했는데 *out이 바뀌었습니다");
}

TEST("개수가 틀리면 LOAD_BAD_FORMAT") {
    check_failure("", LOAD_BAD_FORMAT, "빈 파일");
    check_failure("many 1 2", LOAD_BAD_FORMAT, "개수가 글인 파일");
    check_failure("0", LOAD_BAD_FORMAT, "개수가 0인 파일");
    check_failure("-2 1 2", LOAD_BAD_FORMAT, "개수가 음수인 파일");
    check_failure("1001 1 2", LOAD_BAD_FORMAT, "개수가 1000을 넘는 파일");
}

TEST("수가 모자라면 LOAD_BAD_FORMAT") {
    check_failure("3\n1 2\n", LOAD_BAD_FORMAT, "3개라고 적고 2개만 있는 파일");
    check_failure("2\n1 x\n", LOAD_BAD_FORMAT, "두 번째 수가 글인 파일");
}

TEST("메모리를 받지 못하면 LOAD_NO_MEMORY") {
    FAIL_MALLOC(1);
    check_failure("2\n1 2\n", LOAD_NO_MEMORY, "malloc이 실패할 때");
}

TEST("어느 길로 끝나도 파일을 닫고 메모리를 돌려준다") {
    Numbers numbers = {NULL, 0};
    WRITE_FILE("t.txt", "2\n1 2\n");
    if (load_numbers("t.txt", &numbers) == LOAD_OK) {
        free(numbers.data);
    }
    CHECK_NO_LEAK("성공한 뒤");
    check_failure("many", LOAD_BAD_FORMAT, "개수가 글인 파일");
    CHECK_NO_LEAK("개수를 읽지 못한 뒤");
    check_failure("3\n1 2\n", LOAD_BAD_FORMAT, "수가 모자란 파일");
    CHECK_NO_LEAK("수가 모자란 파일을 읽은 뒤");
    FAIL_MALLOC(1);
    check_failure("2\n1 2\n", LOAD_NO_MEMORY, "malloc이 실패할 때");
    CHECK_NO_LEAK("malloc이 실패한 뒤");
}
`,
    hints: [
      "결과를 담는 변수를 `LOAD_BAD_FORMAT`으로 시작해 두고, 실패하면 정리하는 곳으로 건너뜁니다. 까닭이 다른 곳에서만 결과를 바꿉니다.",
      "성공했을 때는 파일만 닫고 배열은 남겨야 합니다. 배열을 `*out`에 넘겨준 뒤 지역 변수를 `NULL`로 바꾸면 정리 코드의 `free`가 아무 일도 하지 않습니다.",
      "`if (fscanf(in, \"%d\", &count) != 1 || count < 1 || count > 1000) goto done;` 다음에 `data = malloc(count * sizeof(*data));`를 확인하고 수를 읽습니다. 모두 읽으면 `out->data = data; out->count = count; data = NULL; result = LOAD_OK;`이고, `done:`에서 `free(data); fclose(in);`을 합니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

typedef enum { LOAD_OK, LOAD_NO_FILE, LOAD_BAD_FORMAT, LOAD_NO_MEMORY } LoadResult;

typedef struct {
    int *data;
    int count;
} Numbers;

LoadResult load_numbers(const char *file_name, Numbers *out) {
    LoadResult result = LOAD_BAD_FORMAT;
    int *data = NULL, count;
    FILE *in = fopen(file_name, "r");
    if (in == NULL) {
        return LOAD_NO_FILE;
    }
    if (fscanf(in, "%d", &count) != 1 || count < 1 || count > 1000) goto done;
    data = malloc(count * sizeof(*data));
    if (data == NULL) {
        result = LOAD_NO_MEMORY;
        goto done;
    }
    for (int i = 0; i < count; i++) {
        if (fscanf(in, "%d", &data[i]) != 1) goto done;
    }
    out->data = data;
    out->count = count;
    data = NULL;            // 넘겨주었으므로 아래에서 해제하지 않는다
    result = LOAD_OK;

done:
    free(data);
    fclose(in);
    return result;
}

int main(void) {
    Numbers numbers = {NULL, 0};
    LoadResult result = load_numbers("data.txt", &numbers);
    printf("결과 %d, %d개:", result, numbers.count);    // 결과 0, 3개: 10 20 30
    for (int i = 0; i < numbers.count; i++) {
        printf(" %d", numbers.data[i]);
    }
    printf("\n");
    free(numbers.data);
    return 0;
}
// ===== data.txt =====
3
10 20 30
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "낱말이 든 줄 찾기",
    prompt: md`
파일에서 낱말이 든 줄을 찾아 출력하는 프로그램을 완성합니다. 리눅스의 \`grep\`처럼 종료 코드로 결과를 구분합니다. \`main\`의 \`argv[1]\`이 낱말, \`argv[2]\`가 파일 이름입니다.

| 상황 | 표준 출력 | 표준 오류 | 종료 코드 |
| --- | --- | --- | --- |
| 찾은 줄이 있다 | \`2: jun 95\`처럼 줄 번호와 내용 | 없음 | 0 |
| 찾은 줄이 없다 | 없음 | 없음 | 1 |
| 인자가 두 개가 아니다 | 없음 | \`사용법: find 낱말 파일\` | 2 |
| 파일을 열 수 없다 | 없음 | 파일 이름이 든 메시지 | 2 |

낱말이 줄에 있는지는 \`strstr(line, word) != NULL\`로 확인합니다. 한 줄은 200바이트보다 짧습니다. 편집기 아래의 **실행 인자** 칸을 바꾸어 가며 확인합니다.
`,
    args: "jun scores.txt",
    starter: c`
#include <stdio.h>
#include <string.h>

int main(int argc, char *argv[]) {
    printf("인자 %d개를 받았습니다\n", argc - 1);    // 확인한 뒤 지웁니다
    // TODO: 인자가 두 개가 아니면 사용법을 표준 오류에 쓰고 2로 끝냅니다.
    // TODO: 파일을 열고, argv[1]이 든 줄을 번호와 함께 출력합니다.
    return 0;
}
// ===== scores.txt =====
mina 80
jun 95
sora 70
junho 88
`,
    tests: c`
static const char *DATA = "mina 80\njun 95\nsora 70\njunho 88\n";

TEST("낱말이 든 줄을 번호와 함께 출력한다") {
    WRITE_FILE("s.txt", DATA);
    CHECK_OUTPUT(RUN_ARGS("", "jun", "s.txt"), "2: jun 95\n4: junho 88", "jun을 찾았을 때");
    CHECK_EQ(EXIT_CODE(), 0, "종료 코드");
    CHECK_OUTPUT(RUN_ARGS("", "80", "s.txt"), "1: mina 80", "80을 찾았을 때");
}

TEST("찾은 줄이 없으면 아무것도 출력하지 않고 1로 끝난다") {
    WRITE_FILE("s.txt", DATA);
    CHECK_OUTPUT(RUN_ARGS("", "hana", "s.txt"), "", "없는 낱말을 찾았을 때의 표준 출력");
    CHECK_OUTPUT(ERROR_OUTPUT(), "", "없는 낱말을 찾았을 때의 표준 오류");
    CHECK_EQ(EXIT_CODE(), 1, "종료 코드");
}

TEST("인자가 두 개가 아니면 사용법을 표준 오류에 쓴다") {
    CHECK_OUTPUT(RUN_ARGS("", "jun"), "", "인자가 하나일 때의 표준 출력");
    CHECK_OUTPUT(ERROR_OUTPUT(), "사용법: find 낱말 파일", "인자가 하나일 때의 표준 오류");
    CHECK_EQ(EXIT_CODE(), 2, "인자가 하나일 때의 종료 코드");
    RUN_ARGS("", "a", "b", "c");
    CHECK_EQ(EXIT_CODE(), 2, "인자가 세 개일 때의 종료 코드");
}

TEST("파일을 열 수 없으면 그 이름을 표준 오류에 쓴다") {
    CHECK_OUTPUT(RUN_ARGS("", "jun", "nothing.txt"), "", "없는 파일일 때의 표준 출력");
    CHECK(strstr(ERROR_OUTPUT(), "nothing.txt") != NULL, "표준 오류에 파일 이름 nothing.txt가 없습니다");
    CHECK_EQ(EXIT_CODE(), 2, "종료 코드");
}

TEST("파일을 닫고 끝낸다") {
    WRITE_FILE("s.txt", DATA);
    RUN_ARGS("", "jun", "s.txt");
    CHECK_NO_LEAK("찾은 줄이 있을 때");
    RUN_ARGS("", "hana", "s.txt");
    CHECK_NO_LEAK("찾은 줄이 없을 때");
}
`,
    hints: [
      "먼저 인자의 수를, 다음에 파일을 확인합니다. 둘 다 `fprintf(stderr, …)`로 알리고 2를 돌려줍니다. 반복하면서 찾았는지를 변수에 기억해 두고 마지막에 종료 코드를 정합니다.",
      "`argc`는 프로그램 이름까지 센 수이므로 인자가 두 개면 3입니다. `fgets`가 읽은 줄에는 `\\n`이 들어 있어 `%s` 뒤에 줄바꿈을 더 적지 않습니다.",
      "`for (int number = 1; fgets(line, sizeof(line), in) != NULL; number++) if (strstr(line, argv[1]) != NULL) { printf(\"%d: %s\", number, line); found = 1; }`로 찾고, 파일을 닫은 뒤 `return found ? 0 : 1;`로 끝냅니다.",
    ],
    solution: c`
#include <stdio.h>
#include <string.h>

int main(int argc, char *argv[]) {
    if (argc != 3) {
        fprintf(stderr, "사용법: find 낱말 파일\n");
        return 2;
    }
    FILE *in = fopen(argv[2], "r");
    if (in == NULL) {
        fprintf(stderr, "파일을 열 수 없습니다: %s\n", argv[2]);
        return 2;
    }
    char line[200];
    int found = 0;
    for (int number = 1; fgets(line, sizeof(line), in) != NULL; number++) {
        if (strstr(line, argv[1]) != NULL) {
            printf("%d: %s", number, line);
            found = 1;
        }
    }
    fclose(in);
    return found ? 0 : 1;
}
// ===== scores.txt =====
mina 80
jun 95
sora 70
junho 88
`,
  },
]);
