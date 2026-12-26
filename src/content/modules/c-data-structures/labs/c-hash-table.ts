import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "단어의 횟수를 세는 해시 테이블",
    prompt: md`
단어마다 나온 횟수를 저장하는 해시 테이블을 완성합니다. 키는 단어이고 값은 횟수입니다. 문자열을 해시 값으로 변환하는 \`hash_text\`는 완성되어 있으며, 나머지 세 함수를 작성합니다.

**전달받는 값**

- \`table\`은 해시 테이블의 주소입니다. \`table->buckets[i]\`는 \`i\`번 버킷의 첫 항목을 가리키고, 항목이 없으면 \`NULL\`입니다.
- \`word\`는 찾거나 추가할 단어입니다. 길이는 최대 15바이트이고, 더 긴 단어는 전달되지 않는다고 가정합니다.

**각 함수의 동작과 반환하는 값**

1. \`get_count(table, word)\`는 \`word\`의 횟수를 반환합니다. 저장되지 않은 단어이면 0을 반환합니다.
2. \`add_word(table, word)\`는 단어가 이미 있으면 횟수를 1 늘립니다. 없으면 \`malloc\`으로 새 항목을 할당해 횟수를 1로 저장하고 추가합니다. 두 경우 모두 **늘린 뒤의 횟수**를 반환합니다. 메모리를 할당하지 못하면 0을 반환합니다.
3. \`table_free(table)\`은 모든 항목을 해제하고 모든 버킷을 \`NULL\`로 바꿉니다. 반환하는 값은 없습니다.

**예**

빈 해시 테이블에 \`"apple"\`, \`"stop"\`, \`"apple"\`을 차례로 추가하면 \`add_word\`는 1, 1, 2를 반환합니다. 그 뒤 \`get_count\`는 \`"apple"\`에 2, 추가하지 않은 \`"melon"\`에 0을 반환합니다.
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
    // TODO: 버킷 번호를 구하고,
    // 그 버킷의 연결 리스트에서 같은 단어를 찾습니다.
    return 0;
}

int add_word(Table *table, const char *word) {
    // TODO: 단어가 있으면 횟수를 1 늘리고, 없으면 새 항목을
    // 버킷의 맨 앞에 추가합니다.
    return 0;
}

void table_free(Table *table) {
    // TODO: 버킷마다 모든 항목을 해제하고 버킷에 NULL을 저장합니다.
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
TEST("저장되지 않은 단어는 0을 반환한다") {
    Table t = {0};
    CHECK_EQ(get_count(&t, "apple"), 0, "빈 해시 테이블에서 apple의 횟수");
}

TEST("같은 단어를 추가할 때마다 횟수가 1씩 늘어난다") {
    Table t = {0};
    CHECK_EQ(add_word(&t, "apple"), 1, "처음 추가했을 때의 반환값");
    CHECK_EQ(add_word(&t, "apple"), 2, "두 번째로 추가했을 때의 반환값");
    CHECK_EQ(get_count(&t, "apple"), 2, "apple의 횟수");
    CHECK_EQ(LIVE_BLOCKS(), 1, "같은 단어를 두 번 추가한 뒤 할당되어 있는 항목의 수");
    table_free(&t);
}

TEST("같은 버킷에 저장된 단어를 구별한다") {
    Table t = {0};
    char stop[] = "stop", apple[] = "apple", spot[] = "spot";
    CHECK_EQ(hash_text(stop) % BUCKETS, hash_text(apple) % BUCKETS, "stop과 apple의 버킷 번호");
    add_word(&t, stop);
    add_word(&t, stop);
    add_word(&t, apple);
    CHECK_EQ(get_count(&t, "stop"), 2, "stop의 횟수");
    CHECK_EQ(get_count(&t, "apple"), 1, "apple의 횟수");
    CHECK_EQ(get_count(&t, spot), 0, "추가하지 않은 spot의 횟수");
    stop[0] = 'X';
    CHECK_EQ(get_count(&t, "stop"), 2, "전달한 문자열을 바꾼 뒤 stop의 횟수");
    table_free(&t);
}

TEST("단어가 많아도 모두 찾는다") {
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
    CHECK_EQ(LIVE_BLOCKS(), 100, "할당되어 있는 항목의 수(서로 다른 단어 100개)");
    table_free(&t);
}

TEST("table_free: 모든 항목을 해제하고, 그 뒤에 다시 사용할 수 있다") {
    Table t = {0};
    add_word(&t, "stop");
    add_word(&t, "apple");
    add_word(&t, "pear");
    table_free(&t);
    CHECK_NO_LEAK("table_free를 호출한 뒤");
    CHECK_EQ(get_count(&t, "stop"), 0, "해제한 뒤 stop의 횟수");
    CHECK_EQ(add_word(&t, "stop"), 1, "해제한 뒤 다시 추가했을 때의 반환값");
    table_free(&t);
}

TEST("메모리를 할당하지 못하면 0을 반환한다") {
    Table t = {0};
    FAIL_MALLOC(1);
    CHECK_EQ(add_word(&t, "apple"), 0, "malloc이 실패했을 때의 반환값");
    CHECK_EQ(get_count(&t, "apple"), 0, "malloc이 실패한 뒤 apple의 횟수");
}
`,
    hints: [
      "`get_count`와 `add_word`는 모두 같은 단어의 항목을 먼저 찾아야 합니다. `hash_text(word) % BUCKETS`로 버킷 번호를 구하고, 그 버킷의 첫 항목부터 `next`를 따라가며 단어를 비교합니다. 이 과정을 본문의 `find`처럼 별도의 함수로 만들면 두 함수에서 호출할 수 있습니다. `table_free`는 0번부터 `BUCKETS - 1`번까지 모든 버킷의 연결 리스트를 해제합니다.",
      "같은 버킷에 다른 단어가 있을 수 있으므로 `strcmp`의 결과가 0인지 확인합니다. `==`는 문자열의 내용이 아니라 주소를 비교합니다. `table_free`에서는 `free`를 호출하기 전에 `entry->next`를 다른 변수에 저장합니다. 해제한 항목은 읽을 수 없기 때문입니다. 버킷의 항목을 모두 해제하면 그 버킷에 `NULL`을 저장해야 해시 테이블을 다시 사용할 수 있습니다.",
      "`add_word`에서 새 항목은 `Entry *entry = malloc(sizeof(*entry));`로 할당합니다. 결과가 `NULL`이면 0을 반환합니다. 단어는 `snprintf(entry->word, sizeof(entry->word), \"%s\", word);`로 복사하고, `entry->count`에 1을 저장합니다. 그다음 `entry->next = table->buckets[index];`와 `table->buckets[index] = entry;`를 이 순서로 실행하고 1을 반환합니다.",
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
    title: "가장 많이 나온 단어 찾기",
    prompt: md`
입력한 문장에서 가장 많이 나온 단어와 그 횟수를 출력하는 프로그램을 완성합니다. 단어를 저장하는 해시 테이블과 \`main\`은 완성되어 있으며, \`clean\`과 \`most_common\`을 작성합니다.

\`main\`은 공백과 줄바꿈으로 구분된 단어를 하나씩 읽고, \`clean\`으로 정리한 뒤 해시 테이블에 추가합니다. 모두 읽으면 \`most_common\`이 반환한 항목을 출력합니다. 저장된 단어가 없으면 \`낱말이 없습니다\`를 출력합니다.

**\`clean(word)\`**

전달받는 값은 정리할 문자열의 주소입니다. 반환하는 값은 없고, 전달받은 문자열을 직접 바꿉니다.

1. 영문 대문자를 모두 소문자로 바꿉니다.
2. **문자열의 끝에 있는** 쉼표와 마침표를 모두 제거합니다. 가운데에 있는 부호는 그대로 둡니다.

\`The,\`는 \`the\`, \`Wow...,\`는 \`wow\`가 되므로 \`The,\`와 \`the\`를 같은 단어로 셉니다. \`3.14\`는 바뀌지 않고, \`...\`는 빈 문자열이 됩니다.

**\`most_common(table)\`**

전달받는 값은 해시 테이블의 주소이고, 반환하는 값은 횟수가 가장 많은 항목의 주소입니다.

1. 횟수가 가장 많은 단어가 여러 개이면 사전 순서로 가장 앞선 단어의 항목을 반환합니다.
2. 저장된 단어가 없으면 \`NULL\`을 반환합니다.

\`pear\`와 \`apple\`이 똑같이 두 번씩 나왔으면 \`apple\`의 항목을 반환합니다.

**실행 예**

처음에 제공된 문장으로 실행하면 \`the 4번\`이 출력됩니다. 아래 **입력** 칸의 문장을 바꾸어 실행할 수 있습니다.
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
    // TODO: 대문자를 소문자로 바꾸고, 문자열의 끝에 있는
    // 쉼표와 마침표를 제거합니다.
}

const Entry *most_common(const Table *table) {
    const Entry *best = NULL;
    // TODO: 모든 버킷의 모든 항목을 비교해 횟수가 가장 많은 항목의
    // 주소를 best에 저장합니다.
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
TEST("clean: 소문자로 바꾸고 끝에 있는 쉼표와 마침표를 제거한다") {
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

TEST("clean: 가운데의 부호는 남기고, 부호만 있으면 빈 문자열로 만든다") {
    char a[] = "3.14", b[] = "...", c[] = "";
    clean(a);
    clean(b);
    clean(c);
    CHECK_STR(a, "3.14", "\"3.14\"를 정리한 결과");
    CHECK_STR(b, "", "\"...\"를 정리한 결과");
    CHECK_STR(c, "", "빈 문자열을 정리한 결과");
}

TEST("most_common: 횟수가 가장 많은 단어를 찾는다") {
    Table t = {0};
    const char *words[] = {"b", "c", "a", "c", "b", "c"};
    for (int i = 0; i < 6; i++) {
        add_word(&t, words[i]);
    }
    const Entry *best = most_common(&t);
    CHECK(best != NULL, "저장된 단어가 있으면 항목의 주소를 반환합니다");
    CHECK_STR(best->word, "c", "세 번 나온 단어");
    CHECK_EQ(best->count, 3, "횟수");
    table_free(&t);
}

TEST("most_common: 횟수가 같으면 사전 순서로 앞선 단어를 찾는다") {
    Table t = {0};
    const char *words[] = {"pear", "apple", "melon", "pear", "melon", "apple"};
    for (int i = 0; i < 6; i++) {
        add_word(&t, words[i]);
    }
    const Entry *best = most_common(&t);
    CHECK(best != NULL, "저장된 단어가 있으면 항목의 주소를 반환합니다");
    CHECK_STR(best->word, "apple", "세 단어가 모두 두 번 나왔을 때의 단어");
    table_free(&t);
    CHECK(most_common(&t) == NULL, "빈 해시 테이블에서는 NULL을 반환합니다");
}

TEST("입력한 문장에서 가장 많이 나온 단어를 출력한다") {
    CHECK_OUTPUT(RUN_MAIN("The cat saw the dog.\nThe dog saw a cat, a bird, and the sky.\n"), "the 4번", "처음에 제공된 문장의 출력");
    CHECK_NO_LEAK("프로그램이 끝났을 때");
}

TEST("단어가 없는 입력을 처리한다") {
    CHECK_OUTPUT(RUN_MAIN(" . , \n"), "낱말이 없습니다", "쉼표와 마침표만 있을 때의 출력");
}
`,
    hints: [
      "`clean`부터 작성합니다. 널 문자가 나올 때까지 문자를 하나씩 `tolower`로 변환하고, 변환한 문자의 수를 `length`에 저장합니다. `tolower`는 영문 대문자를 소문자로 바꾼 값을 반환하는 함수입니다. 그다음 마지막 문자가 쉼표나 마침표인 동안 `length`를 1 줄이고, `word[length]`에 널 문자를 저장합니다. `most_common`에서는 모든 버킷의 연결 리스트를 차례로 확인하며, 지금까지 횟수가 가장 많은 항목의 주소를 `best`에 저장합니다.",
      "마지막 문자인 `word[length - 1]`을 읽기 전에 `length > 0`인지 확인합니다. 부호만 있는 문자열에서는 `length`가 0까지 줄어들기 때문입니다. `best`가 `NULL`이면 `best->count`를 읽을 수 없으므로 `best == NULL`인지 먼저 확인합니다. 횟수가 같을 때는 `strcmp(entry->word, best->word) < 0`이면 `best`를 바꿉니다. 이 비교가 없으면 단어가 저장된 버킷의 순서에 따라 결과가 달라집니다.",
      "`clean`에서 부호를 제거하는 조건은 `length > 0 && (word[length - 1] == ',' || word[length - 1] == '.')`입니다. `most_common`은 다음 세 조건 가운데 하나라도 참이면 `best = entry;`를 실행합니다. 첫째는 `best == NULL`입니다. 둘째는 `entry->count > best->count`입니다. 셋째는 `entry->count == best->count && strcmp(entry->word, best->word) < 0`입니다. 세 조건을 이 순서로 `||`로 연결하고, 셋째 조건은 괄호로 묶습니다.",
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
