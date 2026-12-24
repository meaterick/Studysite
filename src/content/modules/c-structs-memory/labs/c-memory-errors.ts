import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "목록 복사하기의 오류 세 개",
    faulty: true,
    prompt: md`
낱말 목록을 통째로 복사하는 프로그램에 메모리 오류가 **세 개** 있습니다. 실행해 메시지를 읽고, 원인이 되는 줄을 고칩니다. 하나를 고치면 다음 오류가 나타납니다.

- \`copy_words(words, n)\`은 새 배열에 낱말마다 새 메모리를 받아 복사합니다.
- \`free_words(words, n)\`은 \`copy_words\`가 받은 메모리를 모두 해제합니다.

함수의 이름과 매개변수는 바꾸지 않습니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// TODO: 메시지를 읽고 두 함수에서 오류 세 개를 고칩니다.
char **copy_words(const char *words[], int n) {
    char **copies = malloc(n);
    if (copies == NULL) {
        return NULL;
    }
    for (int i = 0; i < n; i++) {
        copies[i] = malloc(strlen(words[i]));
        if (copies[i] != NULL) {
            strcpy(copies[i], words[i]);
        }
    }
    return copies;
}

void free_words(char **words, int n) {
    free(words);
    for (int i = 0; i < n; i++) {
        free(words[i]);
    }
}

int main(void) {
    const char *fruits[] = {"apple", "pear", "fig"};
    char **copies = copy_words(fruits, 3);
    if (copies == NULL) {
        return 1;
    }
    copies[0][0] = 'A';
    printf("%s %s %s\n", copies[0], copies[1], copies[2]);    // Apple pear fig
    free_words(copies, 3);
    return 0;
}
`,
    tests: c`
TEST("낱말을 끝 표시까지 복사한다") {
    const char *words[] = {"apple", "pear", "", "strawberry"};
    char **copies = copy_words(words, 4);
    CHECK(copies != NULL, "새 배열을 돌려줍니다");
    for (int i = 0; i < 4; i++) {
        CHECK_STR(copies[i], words[i], "%d번 낱말", i);
        CHECK(copies[i] != words[i], "원래 글이 아니라 새 메모리에 담습니다");
    }
    free_words(copies, 4);
}

TEST("배열과 낱말을 모두 해제한다") {
    const char *words[] = {"apple", "pear", "fig"};
    char **copies = copy_words(words, 3);
    CHECK_EQ(LIVE_BLOCKS(), 4, "받아 둔 메모리의 수(배열 하나와 낱말 셋)");
    free_words(copies, 3);
    CHECK_NO_LEAK("free_words를 부른 뒤");
}

TEST("필요한 만큼만 받는다") {
    const char *words[] = {"ab", "c"};
    char **copies = copy_words(words, 2);
    CHECK_EQ(LIVE_BYTES(), 2 * sizeof(char *) + 3 + 2, "받은 바이트 수");
    free_words(copies, 2);
}

TEST("main: 오류 없이 끝난다") {
    CHECK_OUTPUT(RUN_MAIN(""), "Apple pear fig", "프로그램이 출력한 글");
    CHECK_NO_LEAK("프로그램이 끝났을 때");
}
`,
    hints: [
      "첫 메시지는 `copies[i]`에 쓰는 줄을 가리키지만 원인은 위의 `malloc(n)`입니다. `n`은 개수이지 바이트 수가 아닙니다.",
      "낱말을 담을 메모리에는 끝 표시 자리가 필요합니다. 해제할 때는 낱말의 주소가 배열 안에 있으므로, 배열을 먼저 해제하면 낱말을 찾을 수 없습니다.",
      "`malloc(n * sizeof(*copies))`, `malloc(strlen(words[i]) + 1)`로 고치고, `free(words);`를 반복문 뒤로 옮깁니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char **copy_words(const char *words[], int n) {
    char **copies = malloc(n * sizeof(*copies));
    if (copies == NULL) {
        return NULL;
    }
    for (int i = 0; i < n; i++) {
        copies[i] = malloc(strlen(words[i]) + 1);
        if (copies[i] != NULL) {
            strcpy(copies[i], words[i]);
        }
    }
    return copies;
}

void free_words(char **words, int n) {
    for (int i = 0; i < n; i++) {
        free(words[i]);
    }
    free(words);
}

int main(void) {
    const char *fruits[] = {"apple", "pear", "fig"};
    char **copies = copy_words(fruits, 3);
    if (copies == NULL) {
        return 1;
    }
    copies[0][0] = 'A';
    printf("%s %s %s\n", copies[0], copies[1], copies[2]);    // Apple pear fig
    free_words(copies, 3);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "바뀌는 이름표 고치기",
    faulty: true,
    prompt: md`
사람마다 새 메모리에 이름을 담는 프로그램입니다. \`rename_person\`에 오류가 있어 이름을 바꿀 때 메모리가 새고, 두 사람이 같은 이름을 함께 가리키기도 합니다. \`rename_person\`만 고칩니다.

- 새 이름을 새 메모리에 복사해 담습니다. 넘겨받은 글을 그대로 가리키지 않습니다.
- 바꾸기 전의 이름은 해제합니다.
- 메모리를 받지 못하면 이름을 그대로 두고 \`false\`를 돌려줍니다.
- 자기 자신의 이름을 다시 넘겨도(\`rename_person(&a, a.name)\`) 옳게 동작합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char *name;    // malloc으로 받은 메모리. person_free가 해제한다
} Person;

char *copy_text(const char *text) {
    char *copy = malloc(strlen(text) + 1);
    if (copy != NULL) {
        strcpy(copy, text);
    }
    return copy;
}

void person_free(Person *person) {
    free(person->name);
    person->name = NULL;
}

bool rename_person(Person *person, const char *name) {
    // TODO: 새 메모리에 복사하고, 옛 이름을 해제하고, 실패를 알립니다.
    person->name = (char *)name;
    return true;
}

int main(void) {
    Person a = {copy_text("mina")}, b = {copy_text("jun")};
    rename_person(&a, "sora");
    rename_person(&b, a.name);
    printf("%s %s\n", a.name, b.name);    // sora sora
    person_free(&a);
    person_free(&b);
    return 0;
}
`,
    tests: c`
TEST("새 이름을 새 메모리에 담는다") {
    Person a = {copy_text("mina")};
    char text[] = "sora";
    CHECK_EQ(rename_person(&a, text), true, "돌려준 값");
    CHECK_STR(a.name, "sora", "바뀐 이름");
    text[0] = 'X';
    CHECK_STR(a.name, "sora", "넘겨준 글을 고친 뒤의 이름");
    person_free(&a);
}

TEST("옛 이름을 해제한다") {
    Person a = {copy_text("mina")};
    rename_person(&a, "sora");
    rename_person(&a, "hana");
    CHECK_EQ(LIVE_BLOCKS(), 1, "두 번 바꾼 뒤 받아 둔 메모리의 수");
    person_free(&a);
    CHECK_NO_LEAK("person_free 뒤");
}

TEST("두 사람이 메모리를 함께 쓰지 않는다") {
    Person a = {copy_text("mina")}, b = {copy_text("jun")};
    rename_person(&b, a.name);
    CHECK(a.name != b.name, "이름마다 자기 메모리가 있습니다");
    person_free(&a);
    CHECK_STR(b.name, "mina", "a를 해제한 뒤 b의 이름");
    person_free(&b);
}

TEST("메모리를 받지 못하면 이름을 그대로 둔다") {
    Person a = {copy_text("mina")};
    FAIL_MALLOC(1);
    CHECK_EQ(rename_person(&a, "sora"), false, "돌려준 값");
    CHECK_STR(a.name, "mina", "남아 있는 이름");
    person_free(&a);
}

TEST("자기 이름을 다시 넘겨도 된다") {
    Person a = {copy_text("mina")};
    CHECK_EQ(rename_person(&a, a.name), true, "돌려준 값");
    CHECK_STR(a.name, "mina", "바꾼 뒤의 이름");
    person_free(&a);
    CHECK_NO_LEAK("person_free 뒤");
}
`,
    hints: [
      "세 일의 순서를 정합니다. 새 이름을 복사하고, 복사한 것을 확인하고, 옛 이름을 해제한 뒤 바꿉니다.",
      "옛 이름을 먼저 해제하면 두 가지가 틀립니다. 새 메모리를 받지 못했을 때 되돌릴 이름이 없고, 자기 이름을 넘겼을 때 이미 해제한 글을 복사합니다.",
      "`char *copy = copy_text(name); if (copy == NULL) return false; free(person->name); person->name = copy; return true;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char *name;    // malloc으로 받은 메모리. person_free가 해제한다
} Person;

char *copy_text(const char *text) {
    char *copy = malloc(strlen(text) + 1);
    if (copy != NULL) {
        strcpy(copy, text);
    }
    return copy;
}

void person_free(Person *person) {
    free(person->name);
    person->name = NULL;
}

bool rename_person(Person *person, const char *name) {
    char *copy = copy_text(name);
    if (copy == NULL) {
        return false;
    }
    free(person->name);
    person->name = copy;
    return true;
}

int main(void) {
    Person a = {copy_text("mina")}, b = {copy_text("jun")};
    rename_person(&a, "sora");
    rename_person(&b, a.name);
    printf("%s %s\n", a.name, b.name);    // sora sora
    person_free(&a);
    person_free(&b);
    return 0;
}
`,
  },
]);
