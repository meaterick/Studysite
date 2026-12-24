import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "낱말의 수를 세는 표",
    prompt: md`
낱말마다 나온 횟수를 담는 해시 테이블을 완성합니다. \`hash_text\`는 완성되어 있습니다.

- \`get_count(table, word)\`는 낱말의 횟수를 돌려줍니다. 없으면 0입니다.
- \`add_word(table, word)\`는 있는 낱말이면 횟수를 1 늘리고, 없으면 횟수가 1인 새 항목을 넣습니다. **늘린 뒤의 횟수**를 돌려주고, 메모리를 받지 못하면 0을 돌려줍니다.
- \`table_free(table)\`은 모든 항목을 해제하고 버킷을 \`NULL\`로 되돌립니다.

낱말은 최대 15바이트이고, 넘는 낱말은 들어오지 않는다고 가정합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 8

typedef struct Entry {
    char word[16];
    int count;
    struct Entry *next;
} Entry;

typedef struct {
    Entry *buckets[BUCKETS];
} Table;

unsigned hash_text(const char *text) {
    unsigned h = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        h = h * 31 + (unsigned char)text[i];
    }
    return h;
}

int get_count(const Table *table, const char *word) {
    // TODO: 버킷의 리스트를 훑어 같은 낱말을 찾습니다.
    return 0;
}

int add_word(Table *table, const char *word) {
    // TODO: 있으면 횟수를 늘리고, 없으면 새 항목을 맨 앞에 잇습니다.
    return 0;
}

void table_free(Table *table) {
    // TODO: 버킷마다 모든 항목을 해제합니다.
}

int main(void) {
    const char *words[] = {"apple", "stop", "apple", "pear", "stop", "apple"};
    Table table = {0};
    for (int i = 0; i < 6; i++) {
        add_word(&table, words[i]);
    }
    printf("apple %d\n", get_count(&table, "apple"));    // apple 3
    printf("stop %d\n", get_count(&table, "stop"));      // stop 2
    printf("melon %d\n", get_count(&table, "melon"));    // melon 0
    table_free(&table);
    return 0;
}
`,
    tests: c`
TEST("없는 낱말은 0") {
    Table t = {0};
    CHECK_EQ(get_count(&t, "apple"), 0, "빈 표에서 apple");
}

TEST("넣을 때마다 횟수가 늘어난다") {
    Table t = {0};
    CHECK_EQ(add_word(&t, "apple"), 1, "처음 넣은 결과");
    CHECK_EQ(add_word(&t, "apple"), 2, "두 번째로 넣은 결과");
    CHECK_EQ(get_count(&t, "apple"), 2, "apple의 횟수");
    CHECK_EQ(LIVE_BLOCKS(), 1, "같은 낱말을 두 번 넣었을 때 받아 둔 메모리의 수");
    table_free(&t);
}

TEST("같은 버킷에 든 낱말을 구별한다") {
    Table t = {0};
    char stop[] = "stop", apple[] = "apple", spot[] = "spot";
    CHECK_EQ(hash_text(stop) % BUCKETS, hash_text(apple) % BUCKETS, "stop과 apple의 버킷 번호");
    add_word(&t, stop);
    add_word(&t, stop);
    add_word(&t, apple);
    CHECK_EQ(get_count(&t, "stop"), 2, "stop의 횟수");
    CHECK_EQ(get_count(&t, "apple"), 1, "apple의 횟수");
    CHECK_EQ(get_count(&t, spot), 0, "넣은 적 없는 spot의 횟수");
    stop[0] = 'X';
    CHECK_EQ(get_count(&t, "stop"), 2, "넘겨준 글을 고친 뒤 stop의 횟수");
    table_free(&t);
}

TEST("낱말이 많아도 모두 찾는다") {
    Table t = {0};
    char word[16];
    for (int i = 0; i < 300; i++) {
        snprintf(word, sizeof(word), "w%d", i % 100);
        add_word(&t, word);
    }
    for (int i = 0; i < 100; i++) {
        snprintf(word, sizeof(word), "w%d", i);
        CHECK_EQ(get_count(&t, word), 3, "%s의 횟수", word);
    }
    CHECK_EQ(LIVE_BLOCKS(), 100, "받아 둔 메모리의 수(서로 다른 낱말 100개)");
    table_free(&t);
}

TEST("table_free: 모두 해제하고 다시 쓸 수 있다") {
    Table t = {0};
    add_word(&t, "stop");
    add_word(&t, "apple");
    add_word(&t, "pear");
    table_free(&t);
    CHECK_NO_LEAK("table_free 뒤");
    CHECK_EQ(get_count(&t, "stop"), 0, "해제한 표에서 stop");
    CHECK_EQ(add_word(&t, "stop"), 1, "다시 넣은 결과");
    table_free(&t);
}

TEST("메모리를 받지 못하면 0") {
    Table t = {0};
    FAIL_MALLOC(1);
    CHECK_EQ(add_word(&t, "apple"), 0, "malloc이 실패했을 때");
    CHECK_EQ(get_count(&t, "apple"), 0, "그 뒤 apple의 횟수");
}
`,
    hints: [
      "세 함수 모두 `hash_text(word) % BUCKETS`번 버킷이나 모든 버킷의 연결 리스트를 다룹니다. 찾는 반복은 `get_count`와 `add_word`가 똑같으므로 함수 하나로 빼면 짧아집니다.",
      "같은 버킷에 다른 낱말이 있을 수 있으니 `strcmp`로 비교합니다. 해제할 때는 다음 항목의 주소를 먼저 적어 두고, 다 비운 버킷에 `NULL`을 넣어야 다시 쓸 수 있습니다.",
      "새 항목은 `Entry *entry = malloc(sizeof(*entry)); if (entry == NULL) return 0; snprintf(entry->word, sizeof(entry->word), \"%s\", word); entry->count = 1; entry->next = table->buckets[index]; table->buckets[index] = entry;`로 잇습니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 8

typedef struct Entry {
    char word[16];
    int count;
    struct Entry *next;
} Entry;

typedef struct {
    Entry *buckets[BUCKETS];
} Table;

unsigned hash_text(const char *text) {
    unsigned h = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        h = h * 31 + (unsigned char)text[i];
    }
    return h;
}

static Entry *find(const Table *table, const char *word) {
    Entry *entry = table->buckets[hash_text(word) % BUCKETS];
    while (entry != NULL && strcmp(entry->word, word) != 0) {
        entry = entry->next;
    }
    return entry;
}

int get_count(const Table *table, const char *word) {
    const Entry *entry = find(table, word);
    return entry == NULL ? 0 : entry->count;
}

int add_word(Table *table, const char *word) {
    Entry *entry = find(table, word);
    if (entry != NULL) {
        entry->count++;
        return entry->count;
    }
    entry = malloc(sizeof(*entry));
    if (entry == NULL) {
        return 0;
    }
    unsigned index = hash_text(word) % BUCKETS;
    snprintf(entry->word, sizeof(entry->word), "%s", word);
    entry->count = 1;
    entry->next = table->buckets[index];
    table->buckets[index] = entry;
    return 1;
}

void table_free(Table *table) {
    for (int i = 0; i < BUCKETS; i++) {
        Entry *entry = table->buckets[i];
        while (entry != NULL) {
            Entry *next = entry->next;
            free(entry);
            entry = next;
        }
        table->buckets[i] = NULL;
    }
}

int main(void) {
    const char *words[] = {"apple", "stop", "apple", "pear", "stop", "apple"};
    Table table = {0};
    for (int i = 0; i < 6; i++) {
        add_word(&table, words[i]);
    }
    printf("apple %d\n", get_count(&table, "apple"));    // apple 3
    printf("stop %d\n", get_count(&table, "stop"));      // stop 2
    printf("melon %d\n", get_count(&table, "melon"));    // melon 0
    table_free(&table);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "가장 많이 나온 낱말 찾기",
    prompt: md`
입력한 글에서 가장 많이 나온 낱말을 찾는 프로그램입니다. 해시 테이블은 완성되어 있습니다. 두 곳을 채웁니다.

- \`clean(word)\`는 낱말의 대문자를 소문자로 바꾸고 **끝에 붙은** 쉼표와 마침표를 뗍니다. 그래서 \`The,\`와 \`the\`를 같은 낱말로 셉니다.
- \`most_common(table)\`은 횟수가 가장 많은 항목의 주소를 돌려줍니다. 횟수가 같으면 사전에서 앞인 낱말이고, 표가 비었으면 \`NULL\`입니다.

아래 **입력** 칸의 글을 바꾸어 실행해 볼 수 있습니다.
`,
    stdin: `The cat saw the dog.
The dog saw a cat, a bird, and the sky.
`,
    starter: c`
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 64

typedef struct Entry {
    char word[32];
    int count;
    struct Entry *next;
} Entry;

typedef struct {
    Entry *buckets[BUCKETS];
} Table;

void add_word(Table *table, const char *word) {
    unsigned h = 0;
    for (int i = 0; word[i] != '\0'; i++) {
        h = h * 31 + (unsigned char)word[i];
    }
    Entry **bucket = &table->buckets[h % BUCKETS];
    for (Entry *entry = *bucket; entry != NULL; entry = entry->next) {
        if (strcmp(entry->word, word) == 0) {
            entry->count++;
            return;
        }
    }
    Entry *entry = calloc(1, sizeof(*entry));
    if (entry != NULL) {
        snprintf(entry->word, sizeof(entry->word), "%s", word);
        entry->count = 1;
        entry->next = *bucket;
        *bucket = entry;
    }
}

void table_free(Table *table) {
    for (int i = 0; i < BUCKETS; i++) {
        while (table->buckets[i] != NULL) {
            Entry *next = table->buckets[i]->next;
            free(table->buckets[i]);
            table->buckets[i] = next;
        }
    }
}

void clean(char *word) {
    // TODO: 소문자로 바꾸고, 끝에 붙은 쉼표와 마침표를 뗍니다.
}

const Entry *most_common(const Table *table) {
    const Entry *best = NULL;
    // TODO: 모든 버킷의 모든 항목을 비교합니다.
    return best;
}

int main(void) {
    Table table = {0};
    char word[32];
    while (scanf("%31s", word) == 1) {
        clean(word);
        if (word[0] != '\0') {
            add_word(&table, word);
        }
    }
    const Entry *best = most_common(&table);
    if (best == NULL) {
        printf("낱말이 없습니다\n");
    } else {
        printf("%s %d번\n", best->word, best->count);    // the 4번
    }
    table_free(&table);
    return 0;
}
`,
    tests: c`
TEST("clean: 소문자로 바꾸고 문장 부호를 뗀다") {
    char a[] = "The,", b[] = "Sky.", c[] = "dog", d[] = "Wow...,";
    clean(a);
    clean(b);
    clean(c);
    clean(d);
    CHECK_STR(a, "the", "\"The,\"를 정리한 결과");
    CHECK_STR(b, "sky", "\"Sky.\"를 정리한 결과");
    CHECK_STR(c, "dog", "\"dog\"를 정리한 결과");
    CHECK_STR(d, "wow", "\"Wow...,\"를 정리한 결과");
}

TEST("clean: 가운데의 부호는 남기고, 부호만 있으면 빈 글") {
    char a[] = "3.14", b[] = "...", c[] = "";
    clean(a);
    clean(b);
    clean(c);
    CHECK_STR(a, "3.14", "\"3.14\"를 정리한 결과");
    CHECK_STR(b, "", "\"...\"를 정리한 결과");
    CHECK_STR(c, "", "빈 글을 정리한 결과");
}

TEST("most_common: 횟수가 가장 많은 낱말") {
    Table t = {0};
    const char *words[] = {"b", "c", "a", "c", "b", "c"};
    for (int i = 0; i < 6; i++) {
        add_word(&t, words[i]);
    }
    const Entry *best = most_common(&t);
    CHECK(best != NULL, "낱말이 있으면 항목을 돌려줍니다");
    CHECK_STR(best->word, "c", "세 번 나온 낱말");
    CHECK_EQ(best->count, 3, "횟수");
    table_free(&t);
}

TEST("most_common: 횟수가 같으면 사전에서 앞인 낱말") {
    Table t = {0};
    const char *words[] = {"pear", "apple", "melon", "pear", "melon", "apple"};
    for (int i = 0; i < 6; i++) {
        add_word(&t, words[i]);
    }
    const Entry *best = most_common(&t);
    CHECK(best != NULL, "낱말이 있으면 항목을 돌려줍니다");
    CHECK_STR(best->word, "apple", "모두 두 번 나왔을 때");
    table_free(&t);
    CHECK(most_common(&t) == NULL, "빈 표에서는 NULL입니다");
}

TEST("입력한 글에서 찾는다") {
    CHECK_OUTPUT(RUN_MAIN("The cat saw the dog.\nThe dog saw a cat, a bird, and the sky.\n"), "the 4번", "예로 든 글");
    CHECK_NO_LEAK("프로그램이 끝났을 때");
}

TEST("낱말이 없는 입력") {
    CHECK_OUTPUT(RUN_MAIN(" . , \n"), "낱말이 없습니다", "부호만 있을 때");
}
`,
    hints: [
      "`clean`은 글자를 하나씩 `tolower`로 바꾼 뒤, 마지막 글자가 쉼표나 마침표인 동안 끝 표시를 한 칸씩 앞으로 옮깁니다.",
      "`word[length - 1]`을 읽기 전에 `length > 0`을 확인합니다. 횟수가 같을 때는 `strcmp(entry->word, best->word) < 0`이면 바꿉니다. 이 비교가 없으면 버킷의 순서에 따라 결과가 달라집니다.",
      "`if (best == NULL || entry->count > best->count || (entry->count == best->count && strcmp(entry->word, best->word) < 0)) best = entry;`를 모든 버킷의 모든 항목에 적용합니다.",
    ],
    solution: c`
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 64

typedef struct Entry {
    char word[32];
    int count;
    struct Entry *next;
} Entry;

typedef struct {
    Entry *buckets[BUCKETS];
} Table;

void add_word(Table *table, const char *word) {
    unsigned h = 0;
    for (int i = 0; word[i] != '\0'; i++) {
        h = h * 31 + (unsigned char)word[i];
    }
    Entry **bucket = &table->buckets[h % BUCKETS];
    for (Entry *entry = *bucket; entry != NULL; entry = entry->next) {
        if (strcmp(entry->word, word) == 0) {
            entry->count++;
            return;
        }
    }
    Entry *entry = calloc(1, sizeof(*entry));
    if (entry != NULL) {
        snprintf(entry->word, sizeof(entry->word), "%s", word);
        entry->count = 1;
        entry->next = *bucket;
        *bucket = entry;
    }
}

void table_free(Table *table) {
    for (int i = 0; i < BUCKETS; i++) {
        while (table->buckets[i] != NULL) {
            Entry *next = table->buckets[i]->next;
            free(table->buckets[i]);
            table->buckets[i] = next;
        }
    }
}

void clean(char *word) {
    int length = 0;
    for (; word[length] != '\0'; length++) {
        word[length] = (char)tolower((unsigned char)word[length]);
    }
    while (length > 0 && (word[length - 1] == ',' || word[length - 1] == '.')) {
        length--;
        word[length] = '\0';
    }
}

const Entry *most_common(const Table *table) {
    const Entry *best = NULL;
    for (int i = 0; i < BUCKETS; i++) {
        for (const Entry *entry = table->buckets[i]; entry != NULL; entry = entry->next) {
            if (best == NULL || entry->count > best->count ||
                (entry->count == best->count && strcmp(entry->word, best->word) < 0)) {
                best = entry;
            }
        }
    }
    return best;
}

int main(void) {
    Table table = {0};
    char word[32];
    while (scanf("%31s", word) == 1) {
        clean(word);
        if (word[0] != '\0') {
            add_word(&table, word);
        }
    }
    const Entry *best = most_common(&table);
    if (best == NULL) {
        printf("낱말이 없습니다\n");
    } else {
        printf("%s %d번\n", best->word, best->count);    // the 4번
    }
    table_free(&table);
    return 0;
}
`,
  },
]);
