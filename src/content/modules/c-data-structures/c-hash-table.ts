import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-hash-table";

export default defineLesson({
  id: "c-hash-table",
  title: "해시 테이블",
  tier: "core",
  requires: ["c-linked-list", "c-string-functions"],
  goal: "글을 버킷 번호로 바꾸는 해시 함수와 연결 리스트로 해시 테이블을 만들고, 한 버킷에 몰릴 때 느려지는 까닭을 설명한다.",
  why: "이름으로 전화번호를 찾고, 낱말이 몇 번 나왔는지 세고, 이미 본 주소인지 확인하는 일은 모두 글로 값을 찾는 일이다. Python의 딕셔너리와 JavaScript의 Map이 안에서 쓰는 구조를 직접 만들어 본다.",
  body: md`
### 글을 번호로 바꾼다

배열은 번호를 알면 바로 읽는다. 글에서 번호를 **계산**할 수 있다면 글로도 바로 찾을 수 있다. 글을 정수로 바꾸는 함수가 **해시 함수**이고, 그 값을 칸의 수로 나눈 나머지가 들어갈 칸(**버킷**)의 번호다.

\`\`\`c-run
#include <stdio.h>

unsigned hash_sum(const char *text) {              // 글자 코드의 합
    unsigned h = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        h += (unsigned char)text[i];
    }
    return h;
}

unsigned hash_text(const char *text) {             // 31을 곱하며 더하기
    unsigned h = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        h = h * 31 + (unsigned char)text[i];
    }
    return h;
}

int main(void) {
    const char *words[] = {"stop", "pots", "apple"};
    for (int i = 0; i < 3; i++) {
        unsigned a = hash_sum(words[i]), b = hash_text(words[i]);
        printf("%s: %u, %u → 버킷 %u, %u\n", words[i], a, b, a % 8, b % 8);
    }
    return 0;
}
\`\`\`

\`\`\`output
stop: 454, 3540994 → 버킷 6, 2
pots: 454, 3446974 → 버킷 6, 6
apple: 530, 93029210 → 버킷 2, 2
\`\`\`

합은 글자의 순서를 구별하지 못해 stop과 pots가 같은 값이 된다. 31을 곱하면 자리마다 다른 무게가 붙어 순서까지 구별한다. 계산이 넘쳐도 \`unsigned\`는 2^32로 나눈 나머지로 정해져 있어 언제나 같은 결과가 나온다.

### 같은 버킷에 들어온 것은 이어 둔다

버킷이 8개이면 낱말이 9개만 되어도 적어도 둘은 같은 버킷에 들어간다. 이런 **충돌**은 피할 수 없으므로 버킷마다 연결 리스트를 둔다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 8

typedef struct Entry {
    char key[16];
    int value;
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

/* key가 있으면 그 항목, 없으면 NULL */
Entry *find(const Table *table, const char *key) {
    unsigned index = hash_text(key) % BUCKETS;
    for (Entry *entry = table->buckets[index]; entry != NULL; entry = entry->next) {
        if (strcmp(entry->key, key) == 0) {     // 버킷이 같아도 글은 다를 수 있다
            return entry;
        }
    }
    return NULL;
}

int main(void) {
    Entry pear = {"pear", 3000, NULL};
    Entry apple = {"apple", 1200, NULL};
    Table table = {0};
    table.buckets[hash_text("pear") % BUCKETS] = &pear;
    table.buckets[hash_text("apple") % BUCKETS] = &apple;

    const char *names[] = {"apple", "stop", "melon"};
    for (int i = 0; i < 3; i++) {
        Entry *found = find(&table, names[i]);
        if (found != NULL) {
            printf("%s %d원\n", found->key, found->value);
        } else {
            printf("%s 없음\n", names[i]);
        }
    }
    return 0;
}
\`\`\`

\`\`\`output
apple 1200원
stop 없음
melon 없음
\`\`\`

stop은 apple과 같은 2번 버킷에 해당하지만 글이 다르므로 찾은 것이 아니다. **버킷 번호는 찾을 곳을 좁힐 뿐**이고, 마지막에는 언제나 글을 비교한다.

넣을 때는 먼저 \`find\`로 찾는다. 있으면 값만 바꾸고, 없으면 새 항목을 그 버킷의 맨 앞에 잇는다. 찾지 않고 바로 넣으면 같은 글이 두 번 들어간다.

### 얼마나 빠른가

값이 고르게 나뉘면 한 버킷에 평균 \`값의 수 / 버킷의 수\`개가 들어간다. 이 비율이 1 안팎이면 값이 100만 개여도 한두 번 비교해 찾는다. 비율이 커지면 버킷을 두 배로 늘리고 모두 다시 넣는다.

| | 정렬된 배열 | 해시 테이블 |
| --- | --- | --- |
| 100만 개에서 찾기 | 비교 약 20번 | 비교 약 1~2번 |
| 새로 넣기 | 뒤의 값을 모두 민다. | 맨 앞에 잇는다. |
| 순서대로 훑기, 범위 찾기 | 된다. | 되지 않는다. |
| 가장 나쁜 경우 | 약 20번 | 모두 한 버킷에 몰리면 100만 번 |

:::warn 흔한 오해: 해시 값이 같으면 같은 글이다
서로 다른 글의 해시 값이 같을 수 있고, 값이 달라도 나머지가 같아 같은 버킷에 들어간다. \`strcmp\`를 빠뜨리면 다른 글의 값을 돌려준다. 거꾸로 글이 같으면 해시 값은 반드시 같다.
:::

:::warn 흔한 오해: char를 그대로 더해도 된다
한글처럼 128이 넘는 바이트는 \`char\`에서 음수가 되는 환경이 있다. \`unsigned char\`로 바꾸어 더해야 어디서나 같은 해시 값이 나온다.
:::
`,
  exercises,
  experiment: {
    title: "버킷에 고르게 나누기",
    diagram: "c-hash-buckets",
    instructions: md`
1. 버킷 8개에서 두 해시 함수를 바꾸어 가며 가장 긴 버킷과 평균 비교 횟수를 적으십시오.
2. **글자 코드의 합**에서 버킷을 16개로 늘려도 흩어지지 않는 낱말들을 찾고, 공통점을 적으십시오.
3. **31을 곱하며 더하기**에서 버킷을 4개와 16개로 바꾸어 평균 비교 횟수를 비교하십시오.
`,
    expected: md`
- 버킷 8개에서 합은 가장 긴 버킷이 5개, 평균 2.08번이고, 31을 곱하면 3개, 1.58번이다.
- stop, pots, spot, tops는 글자의 순서만 다르다. 합이 똑같아 버킷을 아무리 늘려도 함께 다닌다. listen과 silent도 같다.
- 31을 곱하는 함수는 버킷을 4개에서 16개로 늘리면 평균이 2.58번에서 1.17번으로 준다. 버킷을 늘린 효과는 해시 함수가 고르게 나눌 때 나타난다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오. 글자 코드는 `'a'`가 97, `'b'`가 98입니다.",
      code: c`
#include <stdio.h>

int main(void) {
    const char *words[] = {"ab", "ba", "aa"};
    int buckets[4] = {0};
    for (int i = 0; i < 3; i++) {
        unsigned sum = words[i][0] + words[i][1];
        buckets[sum % 4]++;
    }
    printf("%d %d %d %d\n", buckets[0], buckets[1], buckets[2], buckets[3]);
    return 0;
}
`,
      expected: "0 0 1 2",
      explanation: "ab와 ba의 합은 195로 같고 4로 나눈 나머지는 3이다. aa의 합은 194이고 나머지는 2다. 순서만 다른 두 글이 언제나 같은 버킷에 들어간다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "해시 테이블에서 글로 값을 찾는 과정을 단계별로 쓰고, 마지막에 글을 비교해야 하는 까닭을 설명하라.",
      answer: md`
1. 해시 함수로 글을 정수로 바꾼다.
2. 버킷의 수로 나눈 나머지로 버킷 번호를 구한다.
3. 그 버킷의 연결 리스트를 처음부터 훑으며 글을 \`strcmp\`로 비교한다.
4. 같은 글을 만나면 그 항목을 돌려주고, 끝까지 없으면 없는 것이다.

글의 종류는 버킷보다 훨씬 많으므로 서로 다른 글이 같은 버킷에 들어간다. 번호만 보고 돌려주면 다른 글의 값을 읽게 된다.
`,
      keyPoints: [
        "해시 값을 버킷의 수로 나눈 나머지로 버킷을 정한다고 썼다.",
        "그 버킷의 리스트를 훑는다고 썼다.",
        "다른 글이 같은 버킷에 들어올 수 있어 글을 비교한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "버킷이 100개인 해시 테이블에 글 101개를 넣었다. 반드시 참인 것은?",
      choices: [
        "빈 버킷이 하나도 없다.",
        "마지막에 넣은 글을 찾을 수 없다.",
        "모든 버킷에 글이 하나 이상 있다.",
        "적어도 한 버킷에 글이 둘 이상 있다.",
      ],
      answer: 3,
      explanation: "글이 버킷보다 많으므로 적어도 둘은 같은 버킷에 들어간다. 나머지는 해시 함수에 따라 다르다. 충돌한 글은 리스트로 이어 두므로 모두 찾을 수 있다.",
    },
    {
      key: "c2",
      question: "해시 함수가 언제나 0을 돌려주면 해시 테이블은 어떻게 되는가?",
      choices: [
        "찾은 결과가 틀린다.",
        "결과는 옳지만 연결 리스트 하나처럼 느려진다.",
        "글을 하나만 담을 수 있다.",
        "컴파일되지 않는다.",
      ],
      answer: 1,
      explanation: "모두 0번 버킷에 이어지고, 찾을 때 리스트를 처음부터 훑는다. 글을 비교하므로 답은 맞다. 해시 함수의 질은 속도를 정하고, 옳은지는 글의 비교가 정한다.",
    },
    {
      key: "c3",
      question: "새 항목을 넣기 전에 먼저 찾는 까닭은?",
      choices: [
        "버킷 번호를 알 수 없어서",
        "버킷이 비어 있는지 보려고",
        "같은 글이 이미 있으면 새로 넣지 않고 값만 바꾸려고",
        "리스트를 정렬하려고",
      ],
      answer: 2,
      explanation: "찾지 않고 앞에 이으면 같은 글이 둘 생기고, 나중에 하나를 지워도 옛 값이 남는다. 버킷 번호는 해시 함수로 바로 구한다.",
    },
    {
      key: "c4",
      question: "점수가 70 이상 80 미만인 사람을 자주 찾는다. 점수를 담을 자료구조로 알맞은 것은?",
      choices: [
        "점수로 정렬한 배열",
        "점수를 해시한 해시 테이블",
        "큐",
        "스택",
      ],
      answer: 0,
      explanation: "정렬된 배열은 `lower_bound`를 두 번 불러 범위를 바로 찾는다. 해시 테이블은 가까운 값을 흩어 놓으므로 범위를 찾으려면 모두 훑어야 한다.",
    },
    {
      key: "c5",
      question: "버킷의 수를 8개에서 16개로 바꿀 때 해야 할 일은?",
      choices: [
        "앞의 8개는 그대로 두고 빈 버킷을 붙인다.",
        "해시 함수를 바꾼다.",
        "가장 긴 버킷만 반으로 나눈다.",
        "모든 항목의 버킷 번호를 다시 계산해 옮긴다.",
      ],
      answer: 3,
      explanation: "번호는 `해시 값 % 버킷의 수`이므로 버킷의 수가 바뀌면 번호도 바뀔 수 있다. 그대로 두면 찾을 때 다른 버킷을 보게 되어 있는 글을 없다고 한다.",
    },
  ],
  references: [
    {
      title: "Algorithms, 4th Edition · Hash Tables (영문)",
      url: "https://algs4.cs.princeton.edu/34hash/",
      note: "해시 함수와 충돌을 다루는 방법 (영문)",
    },
    {
      title: "Open Data Structures (영문)",
      url: "https://opendatastructures.org/",
      note: "연결 리스트를 쓰는 해시 테이블의 비용 (영문)",
    },
    {
      title: "CS50's Introduction to Computer Science (영문)",
      url: "https://cs50.harvard.edu/x/",
      note: "C로 해시 테이블을 만드는 과제가 있는 공개 강의 (영문)",
    },
  ],
});
