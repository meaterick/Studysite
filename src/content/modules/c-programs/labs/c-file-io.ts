import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "점수 파일의 평균",
    prompt: md`
한 줄에 \`이름 점수\`가 적힌 파일을 읽어 평균을 구하는 \`average_score\`를 완성합니다.

- 평균을 \`*average\`에 쓰고 \`true\`를 돌려줍니다.
- 이름과 정수로 나눌 수 없는 줄은 건너뜁니다. 빈 줄도 마찬가지입니다.
- 파일을 열 수 없거나 쓸 수 있는 줄이 하나도 없으면 \`false\`를 돌려주고 \`*average\`를 바꾸지 않습니다.
- 연 파일은 어느 경우에나 닫습니다. 이름은 최대 15바이트, 한 줄은 최대 60바이트라고 가정합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool average_score(const char *file_name, double *average) {
    // TODO: 파일을 열어 한 줄씩 읽고, 점수를 더합니다.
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
    CHECK_EQ(average_score("a.txt", &average), true, "돌려준 값");
    CHECK_NEAR(average, 85, 1e-9, "80, 95, 80의 평균");
}

TEST("읽을 수 없는 줄은 건너뛴다") {
    WRITE_FILE("b.txt", "mina 80\n\nsora absent\njun\n  hana 70\n100\n");
    double average = -1;
    CHECK_EQ(average_score("b.txt", &average), true, "돌려준 값");
    CHECK_NEAR(average, 75, 1e-9, "쓸 수 있는 두 줄(80, 70)의 평균");
}

TEST("평균은 소수까지 구한다") {
    WRITE_FILE("c.txt", "a 1\nb 2");
    double average = -1;
    CHECK_EQ(average_score("c.txt", &average), true, "마지막 줄에 줄바꿈이 없을 때 돌려준 값");
    CHECK_NEAR(average, 1.5, 1e-9, "1과 2의 평균");
}

TEST("파일이 없거나 쓸 줄이 없으면 false") {
    double average = -1;
    CHECK_EQ(average_score("missing.txt", &average), false, "없는 파일");
    WRITE_FILE("empty.txt", "");
    CHECK_EQ(average_score("empty.txt", &average), false, "빈 파일");
    WRITE_FILE("bad.txt", "hello\nworld\n");
    CHECK_EQ(average_score("bad.txt", &average), false, "점수가 하나도 없는 파일");
    CHECK_NEAR(average, -1, 1e-9, "실패했을 때의 *average");
}

TEST("성공할 때나 실패할 때나 파일을 닫는다") {
    double average;
    WRITE_FILE("a.txt", "mina 80\n");
    average_score("a.txt", &average);
    CHECK_NO_LEAK("평균을 구한 뒤");
    WRITE_FILE("bad.txt", "hello\n");
    average_score("bad.txt", &average);
    CHECK_NO_LEAK("쓸 줄이 없는 파일을 읽은 뒤");
}
`,
    hints: [
      "파일을 열어 확인하고, `fgets`로 한 줄씩 읽고, `sscanf`가 2를 돌려준 줄만 더하고 셉니다. 반복이 끝나면 닫고 개수를 봅니다.",
      "쓸 줄이 없을 때 바로 `return false`로 나가면 파일이 열린 채 남습니다. 먼저 닫고 나서 개수를 확인합니다. 정수끼리 나누면 소수점 아래가 사라집니다.",
      "`while (fgets(line, sizeof(line), in) != NULL) if (sscanf(line, \"%15s %d\", name, &score) == 2) { sum += score; count++; }` 다음에 `fclose(in); if (count == 0) return false; *average = (double)sum / count;`입니다.",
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
    title: "실행한 횟수 기억하기",
    prompt: md`
프로그램을 실행한 횟수를 파일에 저장합니다. 두 함수를 완성합니다.

- \`count_visit(file_name)\`은 파일에 적힌 횟수를 읽어 1 늘린 뒤 다시 저장하고, **늘린 횟수**를 돌려줍니다. 파일이 없거나 숫자가 아니면 0에서 시작합니다. 저장할 수 없으면 -1을 돌려줍니다.
- \`append_log(file_name, text)\`는 파일 끝에 한 줄을 덧붙이고 성공했는지 돌려줍니다.

실행할 때마다 횟수가 늘고 기록이 한 줄씩 쌓입니다. 이 사이트의 실습에서는 실행할 때마다 파일이 처음 상태로 돌아가므로 언제나 1번째로 나옵니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

int count_visit(const char *file_name) {
    int count = 0;
    // TODO: 읽을 수 있으면 읽고, 1 늘려 다시 저장합니다.
    return count;
}

bool append_log(const char *file_name, const char *text) {
    // TODO: 끝에 한 줄을 덧붙입니다.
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
    CHECK_EQ(count_visit("v.txt"), 1, "처음 부른 결과");
    CHECK_EQ(count_visit("v.txt"), 2, "두 번째로 부른 결과");
    CHECK_EQ(count_visit("v.txt"), 3, "세 번째로 부른 결과");
}

TEST("count_visit: 적힌 횟수에서 이어 간다") {
    WRITE_FILE("v.txt", "41\n");
    CHECK_EQ(count_visit("v.txt"), 42, "41이 적혀 있을 때");
    CHECK_OUTPUT(READ_FILE("v.txt"), "42", "저장된 내용");
}

TEST("count_visit: 자릿수가 줄어도 옛 글자가 남지 않는다") {
    WRITE_FILE("v.txt", "7 (예전에 쓴 설명)\n");
    CHECK_EQ(count_visit("v.txt"), 8, "7이 적혀 있을 때");
    CHECK_OUTPUT(READ_FILE("v.txt"), "8", "저장된 내용");
}

TEST("count_visit: 숫자가 아니면 0에서 시작한다") {
    WRITE_FILE("v.txt", "hello\n");
    CHECK_EQ(count_visit("v.txt"), 1, "hello가 적혀 있을 때");
}

TEST("저장할 수 없으면 알린다") {
    CHECK_EQ(count_visit("no-folder/v.txt"), -1, "없는 폴더에 횟수를 저장할 때");
    CHECK_EQ(append_log("no-folder/log.txt", "first"), false, "없는 폴더에 기록할 때");
}

TEST("두 함수 모두 파일을 닫는다") {
    WRITE_FILE("v.txt", "hello\n");
    count_visit("v.txt");
    CHECK_NO_LEAK("count_visit을 부른 뒤");
    append_log("log.txt", "first");
    CHECK_NO_LEAK("append_log를 부른 뒤");
}

TEST("append_log: 앞의 기록을 지우지 않는다") {
    CHECK_EQ(append_log("log.txt", "first"), true, "첫 줄을 쓴 결과");
    CHECK_EQ(append_log("log.txt", "second"), true, "둘째 줄을 쓴 결과");
    CHECK_OUTPUT(READ_FILE("log.txt"), "first\nsecond", "파일의 내용");
}
`,
    hints: [
      "`count_visit`은 파일을 두 번 엽니다. 읽기 모드로 열어 읽고 닫은 뒤, 쓰기 모드로 다시 열어 씁니다. 기록은 이어 쓰는 모드로 엽니다.",
      "파일이 없어도 오류가 아닙니다. 읽기로 열지 못하면 0에서 시작하면 됩니다. `fscanf`가 1을 돌려주지 않으면 `count`를 0으로 되돌려 둡니다.",
      "`FILE *in = fopen(file_name, \"r\"); if (in != NULL) { if (fscanf(in, \"%d\", &count) != 1) count = 0; fclose(in); }` 다음에 `count++`를 하고 `\"w\"`로 열어 `fprintf(out, \"%d\\n\", count);`로 씁니다.",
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
