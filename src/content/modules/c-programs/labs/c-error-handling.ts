import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "실패해도 파일과 메모리를 정리하는 함수",
    prompt: md`
정수가 저장된 파일을 읽어 새 배열에 저장하는 함수 \`load_numbers(file_name, out)\`를 완성합니다. 파일의 첫 번째 수는 뒤에 나오는 정수의 개수이고, 그다음에 그 개수만큼 정수가 있습니다.

**전달받는 값**

- \`file_name\`: 읽을 파일의 이름입니다.
- \`out\`: 결과를 저장할 구조체 \`Numbers\`의 주소입니다. 멤버 \`data\`는 배열의 주소, \`count\`는 정수의 개수입니다.

**반환하는 값**: 상황에 따라 다음 가운데 하나입니다.

| 상황 | 반환하는 값 |
| --- | --- |
| 정수를 모두 읽었다. | \`LOAD_OK\` |
| 파일을 열 수 없다. | \`LOAD_NO_FILE\` |
| 개수를 읽을 수 없거나, 개수가 1보다 작거나 1000보다 크거나, 정수가 개수보다 적다. | \`LOAD_BAD_FORMAT\` |
| 메모리를 할당받지 못했다. | \`LOAD_NO_MEMORY\` |

**규칙**

1. 성공하면 \`malloc\`으로 할당받은 배열의 주소와 정수의 개수를 \`*out\`에 저장합니다. 이 배열은 함수를 호출한 코드가 해제합니다.
2. 실패하면 \`*out\`을 바꾸지 않습니다.
3. 실패하면 그때까지 할당받은 메모리를 해제합니다.
4. 파일을 열었다면 성공하든 실패하든 반환하기 전에 닫습니다.

**예**

| 파일의 내용 | 반환하는 값 | \`*out\` |
| --- | --- | --- |
| \`3\` 다음 줄에 \`10 20 30\` | \`LOAD_OK\` | \`count\`는 3, \`data\`의 원소는 10, 20, 30 |
| \`3\` 다음 줄에 \`1 2\` | \`LOAD_BAD_FORMAT\` | 바뀌지 않음 |
| \`many 1 2\` | \`LOAD_BAD_FORMAT\` | 바뀌지 않음 |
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
    // TODO: 파일 열기 → 개수 읽기 → 메모리 할당 → 정수
    // 읽기 순서로 작성합니다.
    // 실패하면 파일과 메모리를 정리하고 실패의 종류를 반환합니다.
    return LOAD_NO_FILE;
}

int main(void) {
    Numbers numbers = {NULL, 0};
    LoadResult result = load_numbers("data.txt", &numbers);
    // 출력: 결과 0, 3개: 10 20 30
    printf("결과 %d, %d개:", result, numbers.count);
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

TEST("파일의 정수를 모두 읽는다") {
    Numbers numbers = {NULL, 0};
    WRITE_FILE("a.txt", "4\n5 -6 7\n8\n");
    CHECK_EQ(load_numbers("a.txt", &numbers), LOAD_OK, "반환값");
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
    CHECK_EQ(load_numbers("big.txt", &numbers), LOAD_OK, "정수가 1000개인 파일");
    CHECK_EQ(numbers.count, 1000, "개수");
    CHECK_EQ(numbers.data[999], 9, "data[999]");
    free(numbers.data);
}

TEST("파일이 없으면 LOAD_NO_FILE을 반환한다") {
    Numbers numbers = {NULL, -7};
    CHECK_EQ(load_numbers("missing.txt", &numbers), LOAD_NO_FILE, "없는 파일");
    CHECK(numbers.data == NULL && numbers.count == -7, "실패했는데 *out이 바뀌었습니다");
}

TEST("개수가 잘못되었으면 LOAD_BAD_FORMAT을 반환한다") {
    check_failure("", LOAD_BAD_FORMAT, "빈 파일");
    check_failure("many 1 2", LOAD_BAD_FORMAT, "개수 자리에 영문 단어가 있는 파일");
    check_failure("0", LOAD_BAD_FORMAT, "개수가 0인 파일");
    check_failure("-2 1 2", LOAD_BAD_FORMAT, "개수가 음수인 파일");
    check_failure("1001 1 2", LOAD_BAD_FORMAT, "개수가 1000을 넘는 파일");
}

TEST("정수가 모자라면 LOAD_BAD_FORMAT을 반환한다") {
    check_failure("3\n1 2\n", LOAD_BAD_FORMAT, "개수는 3인데 정수가 2개인 파일");
    check_failure("2\n1 x\n", LOAD_BAD_FORMAT, "두 번째 정수 자리에 x가 있는 파일");
}

TEST("메모리를 할당받지 못하면 LOAD_NO_MEMORY를 반환한다") {
    FAIL_MALLOC(1);
    check_failure("2\n1 2\n", LOAD_NO_MEMORY, "malloc이 실패할 때");
}

TEST("성공하든 실패하든 파일을 닫고, 실패하면 메모리를 해제한다") {
    Numbers numbers = {NULL, 0};
    WRITE_FILE("t.txt", "2\n1 2\n");
    if (load_numbers("t.txt", &numbers) == LOAD_OK) {
        free(numbers.data);
    }
    CHECK_NO_LEAK("성공한 뒤");
    check_failure("many", LOAD_BAD_FORMAT, "영문 단어만 있는 파일");
    CHECK_NO_LEAK("개수를 읽지 못한 뒤");
    check_failure("3\n1 2\n", LOAD_BAD_FORMAT, "정수가 모자란 파일");
    CHECK_NO_LEAK("정수가 모자란 파일을 읽은 뒤");
    FAIL_MALLOC(1);
    check_failure("2\n1 2\n", LOAD_NO_MEMORY, "malloc이 실패할 때");
    CHECK_NO_LEAK("malloc이 실패한 뒤");
}
`,
    hints: [
      "다음 순서로 작성합니다. ① `fopen`으로 파일을 엽니다. ② `fscanf`로 개수를 읽고 범위를 확인합니다. ③ `malloc`으로 배열을 할당받습니다. ④ 반복문으로 정수를 읽습니다. ⑤ `*out`에 저장합니다. ①에서 실패하면 정리할 대상이 없으므로 바로 `LOAD_NO_FILE`을 반환합니다. ②~④에서 실패하면 함수 끝의 정리 코드로 이동합니다.\n\n반환할 값을 저장하는 변수 `result`를 `LOAD_BAD_FORMAT`으로 초기화해 두면, 메모리 할당에 실패했을 때와 성공했을 때만 `result`를 바꾸면 됩니다.",
      "성공했을 때는 파일만 닫고 배열은 해제하지 않아야 합니다. 배열의 주소를 `out->data`에 저장한 뒤 지역 변수 `data`에 `NULL`을 대입합니다. 그러면 정리 코드의 `free(data)`는 아무 동작도 하지 않습니다. `data`는 처음부터 `NULL`로 초기화해 두어야 합니다.",
      "개수는 `if (fscanf(in, \"%d\", &count) != 1 || count < 1 || count > 1000) goto done;`으로 확인합니다. 배열은 `data = malloc(count * sizeof(*data));`로 할당받습니다. `data`가 `NULL`이면 `result = LOAD_NO_MEMORY;`와 `goto done;`을 실행합니다. 정수는 `if (fscanf(in, \"%d\", &data[i]) != 1) goto done;`을 반복해 읽습니다.\n\n모두 읽으면 `out->data = data;`와 `out->count = count;`를 실행합니다. 이어서 `data = NULL;`과 `result = LOAD_OK;`를 실행합니다. `done:` 다음에는 `free(data);`, `fclose(in);`, `return result;`를 작성합니다.",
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
    data = NULL;  // 호출한 코드가 해제할 배열이므로 아래의 free에서 제외한다
    result = LOAD_OK;

done:
    free(data);
    fclose(in);
    return result;
}

int main(void) {
    Numbers numbers = {NULL, 0};
    LoadResult result = load_numbers("data.txt", &numbers);
    // 출력: 결과 0, 3개: 10 20 30
    printf("결과 %d, %d개:", result, numbers.count);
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
    title: "문자열이 들어 있는 줄 찾기",
    prompt: md`
파일에서 지정한 문자열이 들어 있는 줄을 모두 찾아 줄 번호와 함께 출력하는 프로그램을 완성합니다. 결과에 따라 종료 코드를 다르게 하여, 이 프로그램을 실행한 다른 프로그램이 결과를 구분할 수 있게 합니다.

**전달받는 값**: 명령줄 인자(command-line argument) 두 개입니다. 명령줄 인자는 프로그램을 실행할 때 프로그램 이름 뒤에 입력하는 값입니다.

- \`argv[1]\`: 찾을 문자열
- \`argv[2]\`: 파일 이름

**출력과 종료 코드**: 상황에 따라 다음과 같습니다.

| 상황 | 표준 출력 | 표준 오류 | 종료 코드 |
| --- | --- | --- | --- |
| 찾은 줄이 있다. | \`2: jun 95\`처럼 줄 번호와 내용 | 없음 | 0 |
| 찾은 줄이 없다. | 없음 | 없음 | 1 |
| 명령줄 인자가 두 개가 아니다. | 없음 | \`사용법: find 낱말 파일\` | 2 |
| 파일을 열 수 없다. | 없음 | 파일 이름이 들어 있는 메시지 | 2 |

**규칙**

1. 명령줄 인자의 개수를 먼저 확인하고, 그다음에 파일을 엽니다.
2. 줄 번호는 1부터 시작합니다. 한 줄은 200바이트보다 짧습니다.
3. 읽은 줄 \`line\`에 문자열이 들어 있는지는 \`strstr(line, argv[1]) != NULL\`로 확인합니다.
4. 파일을 열었다면 끝내기 전에 닫습니다.

**예**: 명령줄 인자가 \`jun scores.txt\`이면 다음 두 줄을 출력하고 종료 코드 0으로 끝냅니다. \`junho\`에도 \`jun\`이 들어 있으므로 4번째 줄도 출력합니다.

\`\`\`text
2: jun 95
4: junho 88
\`\`\`

편집기 아래의 **명령줄 인자** 입력 칸에서 값을 바꾸어 실행하면 다른 상황도 확인할 수 있습니다.
`,
    args: "jun scores.txt",
    starter: c`
#include <stdio.h>
#include <string.h>

int main(int argc, char *argv[]) {
    // 실행해 확인한 뒤 이 줄을 지웁니다
    printf("인자 %d개를 받았습니다\n", argc - 1);
    // TODO: 명령줄 인자가 두 개가 아니면 사용법을 표준 오류에
    // 출력하고 2를 반환합니다.
    // TODO: 파일을 열고, argv[1]이 들어 있는 줄을 줄
    // 번호와 함께 출력합니다.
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

TEST("문자열이 들어 있는 줄을 줄 번호와 함께 출력한다") {
    WRITE_FILE("s.txt", DATA);
    CHECK_OUTPUT(RUN_ARGS("", "jun", "s.txt"), "2: jun 95\n4: junho 88", "jun을 찾았을 때");
    CHECK_EQ(EXIT_CODE(), 0, "종료 코드");
    CHECK_OUTPUT(RUN_ARGS("", "80", "s.txt"), "1: mina 80", "80을 찾았을 때");
}

TEST("찾은 줄이 없으면 아무것도 출력하지 않고 종료 코드 1로 끝난다") {
    WRITE_FILE("s.txt", DATA);
    CHECK_OUTPUT(RUN_ARGS("", "hana", "s.txt"), "", "파일에 없는 문자열을 찾았을 때의 표준 출력");
    CHECK_OUTPUT(ERROR_OUTPUT(), "", "파일에 없는 문자열을 찾았을 때의 표준 오류");
    CHECK_EQ(EXIT_CODE(), 1, "종료 코드");
}

TEST("명령줄 인자가 두 개가 아니면 사용법을 표준 오류에 출력한다") {
    CHECK_OUTPUT(RUN_ARGS("", "jun"), "", "인자가 하나일 때의 표준 출력");
    CHECK_OUTPUT(ERROR_OUTPUT(), "사용법: find 낱말 파일", "인자가 하나일 때의 표준 오류");
    CHECK_EQ(EXIT_CODE(), 2, "인자가 하나일 때의 종료 코드");
    RUN_ARGS("", "a", "b", "c");
    CHECK_EQ(EXIT_CODE(), 2, "인자가 세 개일 때의 종료 코드");
}

TEST("파일을 열 수 없으면 파일 이름을 표준 오류에 출력한다") {
    CHECK_OUTPUT(RUN_ARGS("", "jun", "nothing.txt"), "", "없는 파일일 때의 표준 출력");
    CHECK(strstr(ERROR_OUTPUT(), "nothing.txt") != NULL, "표준 오류에 파일 이름 nothing.txt가 없습니다");
    CHECK_EQ(EXIT_CODE(), 2, "종료 코드");
}

TEST("끝내기 전에 파일을 닫는다") {
    WRITE_FILE("s.txt", DATA);
    RUN_ARGS("", "jun", "s.txt");
    CHECK_NO_LEAK("찾은 줄이 있을 때");
    RUN_ARGS("", "hana", "s.txt");
    CHECK_NO_LEAK("찾은 줄이 없을 때");
}
`,
    hints: [
      "다음 순서로 작성합니다. ① 명령줄 인자의 개수를 확인합니다. ② 파일을 열고 `NULL`인지 확인합니다. ③ 한 줄씩 읽으며 문자열이 들어 있는 줄을 출력합니다. ④ 파일을 닫고 종료 코드를 반환합니다. ①과 ②에서 실패하면 `fprintf(stderr, …)`로 메시지를 출력하고 2를 반환합니다.\n\n찾은 줄이 있었는지는 변수 `found`에 저장해 두고 마지막에 종료 코드를 정할 때 사용합니다.",
      "`argc`는 프로그램 이름까지 포함한 개수입니다. 명령줄 인자가 두 개이면 `argc`는 3입니다. `fgets`로 읽은 줄에는 줄바꿈 문자 `\\n`이 들어 있으므로, 출력할 때 `%s` 뒤에 `\\n`을 추가하면 빈 줄이 생깁니다. 줄 번호는 찾은 줄에서만이 아니라 한 줄을 읽을 때마다 1씩 늘립니다.",
      "반복문은 `for (int number = 1; fgets(line, sizeof(line), in) != NULL; number++)`로 작성합니다. 반복할 때마다 `if (strstr(line, argv[1]) != NULL)`로 확인합니다. 들어 있으면 `printf(\"%d: %s\", number, line);`과 `found = 1;`을 실행합니다. 반복이 끝나면 `fclose(in);`으로 파일을 닫고 `return found ? 0 : 1;`로 끝냅니다.",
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
