import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "단어 목록을 복사하는 코드의 메모리 오류 고치기",
    faulty: true,
    prompt: md`
단어 목록을 새 메모리에 복사하고, 사용이 끝나면 해제하는 프로그램을 고칩니다. \`copy_words\`와 \`free_words\`에 메모리 오류가 모두 **세 개** 있습니다. 실행하면 첫 번째 오류에서 멈추고 메시지가 나옵니다. 메시지를 읽고 원인이 되는 줄을 고친 다음 다시 실행하면 다음 오류가 나타납니다.

**전달받는 값**

- \`copy_words(words, n)\`: \`words\`는 단어(문자열)의 주소를 저장한 배열이고, \`n\`은 단어의 개수입니다.
- \`free_words(words, n)\`: \`words\`는 \`copy_words\`가 반환한 배열이고, \`n\`은 단어의 개수입니다.

**반환하는 값**

- \`copy_words\`: 복사한 단어의 주소를 차례로 저장한 새 배열을 반환합니다. 배열을 할당하지 못하면 \`NULL\`을 반환합니다.
- \`free_words\`: 반환하는 값이 없습니다.

**규칙**

1. \`copy_words\`는 주소 \`n\`개를 저장할 배열을 할당합니다.
2. 그다음 단어마다 메모리를 따로 할당하고 널 문자까지 복사합니다. 필요한 크기보다 많이 할당하지 않습니다.
3. \`free_words\`는 단어를 저장한 메모리와 배열을 빠짐없이 한 번씩 해제합니다.
4. 함수의 이름과 매개변수는 바꾸지 않습니다.

**예**: 단어가 \`"apple"\`, \`"pear"\`, \`"fig"\`이면 배열에 한 번, 단어에 세 번, 모두 네 번 할당합니다. \`main\`은 복사한 첫 단어의 첫 문자를 \`'A'\`로 바꾸므로 \`Apple pear fig\`가 출력됩니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// TODO: 실행해서 나온 메시지를 읽고,
// 두 함수에서 메모리 오류 세 개를 고칩니다.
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
    // 출력: Apple pear fig
    printf("%s %s %s\n", copies[0], copies[1], copies[2]);
    free_words(copies, 3);
    return 0;
}
`,
    tests: c`
TEST("단어를 널 문자까지 복사한다") {
    const char *words[] = {"apple", "pear", "", "strawberry"};
    char **copies = copy_words(words, 4);
    CHECK(copies != NULL, "새 배열을 반환합니다");
    for (int i = 0; i < 4; i++) {
        CHECK_STR(copies[i], words[i], "인덱스 %d의 단어", i);
        CHECK(copies[i] != words[i], "원래 문자열의 주소가 아니라 새로 할당한 메모리의 주소를 저장합니다");
    }
    free_words(copies, 4);
}

TEST("배열과 단어를 모두 해제한다") {
    const char *words[] = {"apple", "pear", "fig"};
    char **copies = copy_words(words, 3);
    CHECK_EQ(LIVE_BLOCKS(), 4, "해제하지 않은 메모리의 수(배열 한 개와 단어 세 개)");
    free_words(copies, 3);
    CHECK_NO_LEAK("free_words를 호출한 뒤");
}

TEST("필요한 크기만 할당한다") {
    const char *words[] = {"ab", "c"};
    char **copies = copy_words(words, 2);
    CHECK_EQ(LIVE_BYTES(), 2 * sizeof(char *) + 3 + 2, "할당한 바이트 수");
    free_words(copies, 2);
}

TEST("main: 오류 없이 끝난다") {
    CHECK_OUTPUT(RUN_MAIN(""), "Apple pear fig", "프로그램이 출력한 내용");
    CHECK_NO_LEAK("프로그램이 끝났을 때");
}
`,
    hints: [
      "메시지에서 사용한 줄과 할당한 줄을 먼저 찾습니다. 첫 번째 메시지에서 실행이 멈춘 곳은 `copies[i]`에 주소를 저장하는 줄이지만, 원인은 그 위의 `malloc(n)`입니다. `malloc`에는 바이트 수를 전달해야 하는데 `n`은 단어의 개수입니다. 주소 `n`개를 저장하는 데 필요한 바이트 수를 계산합니다.",
      "두 번째 오류는 단어를 저장할 메모리의 크기에 있습니다. `strlen`은 널 문자를 세지 않으므로 1바이트가 부족합니다. 세 번째 오류는 해제하는 순서에 있습니다. 단어의 주소는 배열에 저장되어 있으므로, 배열을 먼저 해제하면 단어의 주소를 읽을 수 없습니다.",
      "배열은 `malloc(n * sizeof(*copies))`로, 단어는 `malloc(strlen(words[i]) + 1)`로 할당합니다. `free_words`에서는 `free(words);`를 반복문 뒤로 옮깁니다.",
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
    // 출력: Apple pear fig
    printf("%s %s %s\n", copies[0], copies[1], copies[2]);
    free_words(copies, 3);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "이름을 바꾸는 함수의 메모리 오류 고치기",
    faulty: true,
    prompt: md`
사람마다 이름을 별도의 메모리에 저장하는 프로그램에서, 이름을 바꾸는 함수 \`rename_person\`을 고칩니다. 지금 코드는 전달받은 주소를 \`person->name\`에 그대로 저장합니다. 그래서 이전 이름을 저장한 메모리가 누수되고, 두 사람의 \`name\`이 같은 메모리를 가리키기도 합니다. \`rename_person\`만 고치고 다른 함수는 바꾸지 않습니다.

**전달받는 값**

- \`person\`: 이름을 바꿀 \`Person\` 구조체의 주소입니다.
- \`name\`: 새 이름을 저장한 문자열입니다.

**반환하는 값**: 이름을 바꾸었으면 \`true\`(참), 새 메모리를 할당하지 못했으면 \`false\`(거짓)입니다.

**규칙**

1. 새 이름을 새로 할당한 메모리에 복사하고, 그 주소를 \`person->name\`에 저장합니다. 전달받은 주소를 그대로 저장하지 않습니다.
2. 이전 이름을 저장한 메모리는 해제합니다.
3. 새 메모리를 할당하지 못하면 이전 이름을 그대로 두고 \`false\`를 반환합니다.
4. \`rename_person(&a, a.name)\`처럼 자신의 이름을 다시 전달해도 이름이 그대로 유지되고 \`true\`를 반환합니다.

**예**: \`a\`의 이름이 \`"mina"\`일 때 \`rename_person(&a, "sora")\`를 호출하면 \`true\`를 반환합니다. \`a.name\`은 \`"sora"\`가 되고, \`"mina"\`를 저장한 메모리는 해제됩니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char *name;    // malloc으로 할당한 문자열. person_free가 해제한다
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
    // TODO: 새 이름을 새 메모리에 복사하고, 이전 이름을 해제하고,
    // 할당에 실패하면 false를 반환합니다.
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
TEST("새 이름을 새 메모리에 저장한다") {
    Person a = {copy_text("mina")};
    char text[] = "sora";
    CHECK_EQ(rename_person(&a, text), true, "반환한 값");
    CHECK_STR(a.name, "sora", "바뀐 이름");
    text[0] = 'X';
    CHECK_STR(a.name, "sora", "전달한 문자열을 바꾼 뒤의 이름");
    person_free(&a);
}

TEST("이전 이름을 해제한다") {
    Person a = {copy_text("mina")};
    rename_person(&a, "sora");
    rename_person(&a, "hana");
    CHECK_EQ(LIVE_BLOCKS(), 1, "이름을 두 번 바꾼 뒤 해제하지 않은 메모리의 수");
    person_free(&a);
    CHECK_NO_LEAK("person_free 뒤");
}

TEST("두 사람의 이름을 서로 다른 메모리에 저장한다") {
    Person a = {copy_text("mina")}, b = {copy_text("jun")};
    rename_person(&b, a.name);
    CHECK(a.name != b.name, "두 이름의 주소가 서로 다릅니다");
    person_free(&a);
    CHECK_STR(b.name, "mina", "a를 해제한 뒤 b의 이름");
    person_free(&b);
}

TEST("메모리를 할당하지 못하면 이름을 그대로 둔다") {
    Person a = {copy_text("mina")};
    FAIL_MALLOC(1);
    CHECK_EQ(rename_person(&a, "sora"), false, "반환한 값");
    CHECK_STR(a.name, "mina", "남아 있는 이름");
    person_free(&a);
}

TEST("자신의 이름을 다시 전달해도 이름이 유지된다") {
    Person a = {copy_text("mina")};
    CHECK_EQ(rename_person(&a, a.name), true, "반환한 값");
    CHECK_STR(a.name, "mina", "바꾼 뒤의 이름");
    person_free(&a);
    CHECK_NO_LEAK("person_free 뒤");
}
`,
    hints: [
      "할 일의 순서를 먼저 정합니다. ① `copy_text`로 새 이름을 새 메모리에 복사합니다. ② 복사에 성공했는지 확인합니다. ③ 이전 이름을 해제합니다. ④ `person->name`에 새 메모리의 주소를 저장합니다.",
      "이전 이름을 먼저 해제하면 두 경우에 문제가 생깁니다. 새 메모리를 할당하지 못했을 때 이전 이름을 그대로 둘 수 없습니다. 자신의 이름을 전달받았을 때는 이미 해제한 문자열을 복사하게 됩니다.",
      "먼저 `char *copy = copy_text(name);`을 실행합니다. `copy`가 `NULL`이면 `return false;`로 끝냅니다. 그다음 `free(person->name);`, `person->name = copy;`, `return true;`를 차례로 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char *name;    // malloc으로 할당한 문자열. person_free가 해제한다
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
