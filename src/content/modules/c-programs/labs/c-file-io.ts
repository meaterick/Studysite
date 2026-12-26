import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "점수 파일의 평균 구하기",
    prompt: md`
한 줄에 이름과 점수가 하나씩 저장된 파일을 읽어 점수의 평균을 구하는 함수 \`average_score\`를 완성합니다.

**전달받는 값**

- \`file_name\`: 읽을 파일의 이름입니다.
- \`average\`: 평균을 저장할 변수의 주소입니다.

**반환하는 값**: 평균을 구했으면 \`true\`, 구하지 못했으면 \`false\`입니다.

**규칙**

1. 한 줄의 형식은 \`이름 점수\`입니다. 점수는 정수입니다.
2. 빈 줄이나 점수가 없는 줄처럼, 이름과 정수 가운데 하나라도 읽을 수 없는 줄은 계산에서 제외합니다.
3. 점수를 하나 이상 읽었으면 평균을 \`*average\`에 저장하고 \`true\`를 반환합니다. 평균은 소수점 아래까지 구합니다.
4. 파일을 열 수 없거나 읽은 점수가 하나도 없으면 \`false\`를 반환합니다. 이때 \`*average\`는 바꾸지 않습니다.
5. 여는 데 성공한 파일은 어떤 결과를 반환하더라도 그 전에 닫습니다.

이름은 최대 15바이트, 한 줄은 최대 60바이트라고 가정합니다.

**예**: 시작 코드 아래의 \`scores.txt\`에는 빈 줄과 점수가 없는 \`sora absent\` 줄이 있습니다. 두 줄을 제외하면 점수는 80, 95, 80이고, 평균은 $255 \div 3 = 85$입니다. 완성한 뒤 실행하면 \`평균 85.0점\`이 출력됩니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool average_score(const char *file_name, double *average) {
    // TODO: 파일을 열어 한 줄씩 읽고, 읽은 점수의 합계와
    // 개수로 평균을 구합니다.
    return false;
}

int main(void) {
    double average;
    if (average_score("scores.txt", &average)) {
        printf("평균 %.1f점\n", average);    // 평균 85.0점
    } else {
        printf("읽을 점수가 없습니다\n");
    }
    return 0;
}
// ===== scores.txt =====
mina 80
jun 95

sora absent
hana 80
`,
    tests: c`
TEST("점수의 평균을 구한다") {
    WRITE_FILE("a.txt", "mina 80\njun 95\nhana 80\n");
    double average = -1;
    CHECK_EQ(average_score("a.txt", &average), true, "세 줄이 모두 올바른 파일에서 반환값");
    CHECK_NEAR(average, 85, 1e-9, "80, 95, 80의 평균");
}

TEST("이름과 정수를 읽을 수 없는 줄은 제외한다") {
    WRITE_FILE("b.txt", "mina 80\n\nsora absent\njun\n  hana 70\n100\n");
    double average = -1;
    CHECK_EQ(average_score("b.txt", &average), true, "올바른 줄이 두 개 있는 파일에서 반환값");
    CHECK_NEAR(average, 75, 1e-9, "올바른 두 줄(80, 70)의 평균");
}

TEST("평균은 소수점 아래까지 구한다") {
    WRITE_FILE("c.txt", "a 1\nb 2");
    double average = -1;
    CHECK_EQ(average_score("c.txt", &average), true, "마지막 줄에 줄바꿈이 없는 파일에서 반환값");
    CHECK_NEAR(average, 1.5, 1e-9, "1과 2의 평균");
}

TEST("파일이 없거나 읽은 점수가 없으면 false를 반환한다") {
    double average = -1;
    CHECK_EQ(average_score("missing.txt", &average), false, "없는 파일에서 반환값");
    WRITE_FILE("empty.txt", "");
    CHECK_EQ(average_score("empty.txt", &average), false, "빈 파일에서 반환값");
    WRITE_FILE("bad.txt", "hello\nworld\n");
    CHECK_EQ(average_score("bad.txt", &average), false, "점수가 하나도 없는 파일에서 반환값");
    CHECK_NEAR(average, -1, 1e-9, "false를 반환했을 때 *average의 값(바꾸지 않아야 합니다)");
}

TEST("성공할 때나 실패할 때나 파일을 닫는다") {
    double average;
    WRITE_FILE("a.txt", "mina 80\n");
    average_score("a.txt", &average);
    CHECK_NO_LEAK("평균을 구한 뒤");
    WRITE_FILE("bad.txt", "hello\n");
    average_score("bad.txt", &average);
    CHECK_NO_LEAK("점수가 하나도 없는 파일을 읽은 뒤");
}
`,
    hints: [
      "먼저 파일을 `\"r\"`로 열고 `NULL`이면 `false`를 반환합니다. 그다음 `fgets`로 한 줄씩 끝까지 읽습니다. 줄마다 `sscanf`로 이름과 점수를 추출하고, 두 값을 모두 읽은 줄에서만 합계에 더하고 개수를 1 늘립니다.",
      "반복이 끝나면 먼저 `fclose`를 호출한 뒤 개수가 0인지 확인합니다. 순서를 바꾸면 개수가 0일 때 파일을 닫지 않고 반환하게 됩니다. 합계와 개수가 모두 정수이면 나눗셈에서 소수점 아래가 사라지므로, 한쪽을 `double`로 변환합니다.",
      "변수는 `char line[64], name[16];`과 `int score, sum = 0, count = 0;`으로 선언합니다.\n\n`while (fgets(line, sizeof(line), in) != NULL)`로 반복하며 다음 조건을 확인합니다.\n\n`if (sscanf(line, \"%15s %d\", name, &score) == 2) { sum += score; count++; }`\n\n반복이 끝난 뒤에는 다음 순서로 처리합니다.\n\n`fclose(in);`\n\n`if (count == 0) return false;`\n\n`*average = (double)sum / count;`\n\n`return true;`",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool average_score(const char *file_name, double *average) {
    FILE *in = fopen(file_name, "r");
    if (in == NULL) {
        return false;
    }
    char line[64], name[16];
    int score, sum = 0, count = 0;
    while (fgets(line, sizeof(line), in) != NULL) {
        if (sscanf(line, "%15s %d", name, &score) == 2) {
            sum += score;
            count++;
        }
    }
    fclose(in);
    if (count == 0) {
        return false;
    }
    *average = (double)sum / count;
    return true;
}

int main(void) {
    double average;
    if (average_score("scores.txt", &average)) {
        printf("평균 %.1f점\n", average);    // 평균 85.0점
    } else {
        printf("읽을 점수가 없습니다\n");
    }
    return 0;
}
// ===== scores.txt =====
mina 80
jun 95

sora absent
hana 80
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "실행한 횟수를 파일에 저장하기",
    prompt: md`
프로그램을 실행한 횟수를 파일에 저장하고, 실행할 때마다 기록을 한 줄씩 추가합니다. 두 함수를 완성합니다.

**\`count_visit(file_name)\`**: 저장된 횟수를 1 늘리고, 늘린 횟수를 반환합니다.

1. 파일에서 정수 하나를 읽습니다. 파일이 없거나 정수로 시작하지 않으면 횟수를 0으로 정합니다.
2. 횟수를 1 늘립니다.
3. 파일의 기존 내용을 모두 지우고 늘린 횟수만 한 줄로 저장합니다.
4. 저장에 성공하면 늘린 횟수를, 저장할 수 없으면 -1을 반환합니다.

**\`append_log(file_name, text)\`**: 파일의 끝에 \`text\`를 한 줄로 추가합니다. 기존 내용은 그대로 둡니다. 성공하면 \`true\`, 실패하면 \`false\`를 반환합니다.

두 함수 모두 연 파일을 닫은 뒤 반환합니다. \`fclose\`는 성공하면 0을 반환하므로, 버퍼에 남은 내용까지 저장되었는지 이 값으로 확인합니다.

**예**: 파일에 \`41\`이 저장되어 있으면 \`count_visit\`은 파일의 내용을 \`42\`로 바꾸고 42를 반환합니다. 파일이 없으면 새 파일에 \`1\`을 저장하고 1을 반환합니다.

이 사이트의 실습에서는 실행할 때마다 파일이 처음 상태로 돌아가므로 \`main\`의 결과는 항상 \`1번째 방문입니다\`입니다. 자신의 컴퓨터에서 실행하면 횟수가 계속 늘어납니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

int count_visit(const char *file_name) {
    int count = 0;
    // TODO: 파일이 있으면 횟수를 읽고, 1 늘린 횟수를 다시 저장합니다.
    return count;
}

bool append_log(const char *file_name, const char *text) {
    // TODO: 파일의 끝에 text를 한 줄로 추가합니다.
    return false;
}

int main(void) {
    int count = count_visit("visits.txt");
    printf("%d번째 방문입니다\n", count);    // 1번째 방문입니다
    if (!append_log("log.txt", "실행했습니다")) {
        printf("기록하지 못했습니다\n");
    }
    return 0;
}
`,
    tests: c`
TEST("count_visit: 파일이 없으면 1부터 시작한다") {
    CHECK_EQ(count_visit("v.txt"), 1, "첫 번째 호출의 반환값");
    CHECK_EQ(count_visit("v.txt"), 2, "두 번째 호출의 반환값");
    CHECK_EQ(count_visit("v.txt"), 3, "세 번째 호출의 반환값");
}

TEST("count_visit: 저장된 횟수를 1 늘린다") {
    WRITE_FILE("v.txt", "41\n");
    CHECK_EQ(count_visit("v.txt"), 42, "41이 저장되어 있을 때의 반환값");
    CHECK_OUTPUT(READ_FILE("v.txt"), "42", "저장된 내용");
}

TEST("count_visit: 기존 내용을 모두 지우고 횟수만 저장한다") {
    WRITE_FILE("v.txt", "7 (예전에 쓴 설명)\n");
    CHECK_EQ(count_visit("v.txt"), 8, "7과 설명이 저장되어 있을 때의 반환값");
    CHECK_OUTPUT(READ_FILE("v.txt"), "8", "저장된 내용");
}

TEST("count_visit: 정수로 시작하지 않으면 횟수를 0으로 정한다") {
    WRITE_FILE("v.txt", "hello\n");
    CHECK_EQ(count_visit("v.txt"), 1, "hello가 저장되어 있을 때의 반환값");
}

TEST("저장할 수 없으면 -1이나 false를 반환한다") {
    CHECK_EQ(count_visit("no-folder/v.txt"), -1, "없는 폴더를 지정했을 때 count_visit의 반환값");
    CHECK_EQ(append_log("no-folder/log.txt", "first"), false, "없는 폴더를 지정했을 때 append_log의 반환값");
}

TEST("두 함수 모두 파일을 닫는다") {
    WRITE_FILE("v.txt", "hello\n");
    count_visit("v.txt");
    CHECK_NO_LEAK("count_visit을 호출한 뒤");
    append_log("log.txt", "first");
    CHECK_NO_LEAK("append_log를 호출한 뒤");
}

TEST("append_log: 기존 내용을 지우지 않고 끝에 추가한다") {
    CHECK_EQ(append_log("log.txt", "first"), true, "첫째 줄을 추가했을 때의 반환값");
    CHECK_EQ(append_log("log.txt", "second"), true, "둘째 줄을 추가했을 때의 반환값");
    CHECK_OUTPUT(READ_FILE("log.txt"), "first\nsecond", "두 줄을 추가한 뒤 파일의 내용");
}
`,
    hints: [
      "`count_visit`에서는 파일을 두 번 엽니다. 먼저 `\"r\"`로 열어 횟수를 읽고 닫습니다. 횟수를 1 늘린 뒤 `\"w\"`로 다시 열어 쓰고 닫습니다. `append_log`는 기존 내용을 유지해야 하므로 `\"a\"`로 한 번만 엽니다.",
      "`\"r\"`로 열지 못한 경우는 실패가 아니라 처음 실행한 경우입니다. 이때는 -1을 반환하지 않고 횟수를 0으로 정해 계속 진행합니다. `fscanf`의 반환값이 1이 아니면 정수를 읽지 못한 것이므로 이때도 횟수를 0으로 정합니다. -1은 `\"w\"`로 열지 못했거나 `fclose`가 0을 반환하지 않았을 때 반환합니다.",
      "`count_visit`에서 읽는 부분입니다.\n\n`FILE *in = fopen(file_name, \"r\");`\n\n`if (in != NULL) { if (fscanf(in, \"%d\", &count) != 1) count = 0; fclose(in); }`\n\n이어서 `count++;`를 실행하고 저장합니다.\n\n`FILE *out = fopen(file_name, \"w\");`\n\n`if (out == NULL) return -1;`\n\n`fprintf(out, \"%d\\n\", count);`\n\n`return fclose(out) == 0 ? count : -1;`\n\n`append_log`는 `\"a\"`로 열어 `fprintf(out, \"%s\\n\", text);`로 쓴 뒤 `return fclose(out) == 0;`으로 끝냅니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

int count_visit(const char *file_name) {
    int count = 0;
    FILE *in = fopen(file_name, "r");
    if (in != NULL) {
        if (fscanf(in, "%d", &count) != 1) {
            count = 0;
        }
        fclose(in);
    }
    count++;
    FILE *out = fopen(file_name, "w");
    if (out == NULL) {
        return -1;
    }
    fprintf(out, "%d\n", count);
    return fclose(out) == 0 ? count : -1;
}

bool append_log(const char *file_name, const char *text) {
    FILE *out = fopen(file_name, "a");
    if (out == NULL) {
        return false;
    }
    fprintf(out, "%s\n", text);
    return fclose(out) == 0;
}

int main(void) {
    int count = count_visit("visits.txt");
    printf("%d번째 방문입니다\n", count);    // 1번째 방문입니다
    if (!append_log("log.txt", "실행했습니다")) {
        printf("기록하지 못했습니다\n");
    }
    return 0;
}
`,
  },
]);
