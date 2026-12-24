import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "괄호의 짝 검사하기",
    prompt: md`
글에 든 \`( )\`, \`[ ]\`, \`{ }\`의 짝이 맞는지 검사하는 \`balanced\`를 완성합니다. 괄호가 아닌 글자는 무시합니다.

- 여는 괄호는 스택에 넣습니다.
- 닫는 괄호를 만나면 하나 꺼내 짝이 맞는지 봅니다. 꺼낼 것이 없거나 종류가 다르면 \`false\`입니다.
- 끝까지 읽은 뒤 스택에 남은 것이 있어도 \`false\`입니다.

\`push\`와 \`pop\`은 완성되어 있습니다. 여는 괄호는 최대 100개까지만 들어온다고 가정합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

#define MAX 100

typedef struct {
    char data[MAX];
    int count;
} Stack;

bool push(Stack *s, char value) {
    if (s->count == MAX) {
        return false;
    }
    s->data[s->count++] = value;
    return true;
}

bool pop(Stack *s, char *value) {
    if (s->count == 0) {
        return false;
    }
    *value = s->data[--s->count];
    return true;
}

bool balanced(const char *text) {
    Stack open = {0};
    // TODO: 여는 괄호는 넣고, 닫는 괄호는 꺼내어 비교합니다.
    return open.count == 0;
}

int main(void) {
    const char *texts[] = {"a[i] = (x + 1) * 2;", "f(a[0)]", "{ x }}", "((1 + 2)"};
    for (int i = 0; i < 4; i++) {
        printf("%s → %s\n", texts[i], balanced(texts[i]) ? "맞음" : "틀림");
    }
    // 맞음, 틀림, 틀림, 틀림
    return 0;
}
`,
    tests: c`
TEST("짝이 맞는 글") {
    CHECK(balanced("()"), "\"()\"");
    CHECK(balanced("{[()]}[]"), "\"{[()]}[]\"");
    CHECK(balanced("if (a[i] > 0) { b(); }"), "괄호가 아닌 글자는 무시합니다");
    CHECK(balanced(""), "빈 글");
}

TEST("종류가 다른 괄호") {
    CHECK(!balanced("(]"), "\"(]\"는 짝이 아닙니다");
    CHECK(!balanced("([)]"), "\"([)]\"는 순서가 어긋납니다");
    CHECK(!balanced("{)"), "\"{)\"는 짝이 아닙니다");
    CHECK(!balanced("[}"), "\"[}\"는 짝이 아닙니다");
}

TEST("닫는 괄호가 더 많다") {
    CHECK(!balanced(")"), "\")\"는 여는 괄호가 없습니다");
    CHECK(!balanced("())"), "\"())\"는 닫는 괄호가 하나 많습니다");
    CHECK(!balanced(")("), "\")(\"는 순서가 거꾸로입니다");
}

TEST("여는 괄호가 더 많다") {
    CHECK(!balanced("("), "\"(\"는 닫지 않았습니다");
    CHECK(!balanced("{[]"), "\"{[]\"는 {를 닫지 않았습니다");
}
`,
    hints: [
      "글자를 하나씩 보며 세 경우로 나눕니다. 여는 괄호, 닫는 괄호, 나머지입니다. 짝이 틀린 것을 찾으면 바로 `false`를 돌려줍니다.",
      "`pop`이 `false`를 돌려주면 꺼낸 값은 쓸 수 없습니다. 꺼내는 데 성공했는지 먼저 확인합니다. 그러지 않으면 `)`만 있는 글에서 정해지지 않은 값을 비교합니다.",
      "`if (ch == ')' || ch == ']' || ch == '}') { char top; if (!pop(&open, &top)) return false; if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{')) return false; }`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

#define MAX 100

typedef struct {
    char data[MAX];
    int count;
} Stack;

bool push(Stack *s, char value) {
    if (s->count == MAX) {
        return false;
    }
    s->data[s->count++] = value;
    return true;
}

bool pop(Stack *s, char *value) {
    if (s->count == 0) {
        return false;
    }
    *value = s->data[--s->count];
    return true;
}

bool balanced(const char *text) {
    Stack open = {0};
    for (int i = 0; text[i] != '\0'; i++) {
        char ch = text[i];
        if (ch == '(' || ch == '[' || ch == '{') {
            push(&open, ch);
        } else if (ch == ')' || ch == ']' || ch == '}') {
            char top;
            if (!pop(&open, &top)) {
                return false;
            }
            if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{')) {
                return false;
            }
        }
    }
    return open.count == 0;
}

int main(void) {
    const char *texts[] = {"a[i] = (x + 1) * 2;", "f(a[0)]", "{ x }}", "((1 + 2)"};
    for (int i = 0; i < 4; i++) {
        printf("%s → %s\n", texts[i], balanced(texts[i]) ? "맞음" : "틀림");
    }
    // 맞음, 틀림, 틀림, 틀림
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "번호표 대기열",
    prompt: md`
의자가 5개인 가게의 대기열을 원형 큐로 만듭니다. 번호표는 1번부터 차례로 나갑니다.

- \`take_ticket(w)\`는 새 번호표를 큐에 넣고 그 번호를 돌려줍니다. 의자가 모두 찼으면 번호표를 주지 않고 0을 돌려줍니다.
- \`call_next(w)\`는 가장 먼저 온 사람의 번호를 꺼내 돌려줍니다. 없으면 0입니다.
- \`people_ahead(w, ticket)\`은 그 번호 앞에 남은 사람의 수를 돌려줍니다. 대기열에 없는 번호면 -1입니다.
`,
    starter: c`
#include <stdio.h>

#define CHAIRS 5

typedef struct {
    int tickets[CHAIRS];
    int head;           // 가장 먼저 온 사람의 칸
    int count;          // 기다리는 사람의 수
    int last_ticket;    // 마지막으로 나간 번호
} Waiting;

int take_ticket(Waiting *w) {
    // TODO: 자리가 있으면 다음 번호를 큐에 넣습니다.
    return 0;
}

int call_next(Waiting *w) {
    // TODO: 가장 먼저 온 번호를 꺼냅니다.
    return 0;
}

int people_ahead(const Waiting *w, int ticket) {
    // TODO: 앞에서부터 세어 그 번호를 찾습니다.
    return -1;
}

int main(void) {
    Waiting w = {0};
    for (int i = 0; i < 6; i++) {
        printf("%d ", take_ticket(&w));    // 1 2 3 4 5 0
    }
    printf("\n");
    int first = call_next(&w), second = call_next(&w), third = call_next(&w);
    printf("부른 번호: %d %d %d\n", first, second, third);    // 부른 번호: 1 2 3
    printf("새 번호: %d\n", take_ticket(&w));                  // 새 번호: 6
    printf("6번 앞에 %d명\n", people_ahead(&w, 6));            // 6번 앞에 2명
    return 0;
}
`,
    tests: c`
TEST("온 순서대로 부른다") {
    Waiting w = {0};
    CHECK_EQ(take_ticket(&w), 1, "첫 번호");
    CHECK_EQ(take_ticket(&w), 2, "둘째 번호");
    CHECK_EQ(call_next(&w), 1, "처음 부른 번호");
    CHECK_EQ(call_next(&w), 2, "다음에 부른 번호");
    CHECK_EQ(call_next(&w), 0, "아무도 없을 때");
}

TEST("자리가 차면 번호표를 주지 않는다") {
    Waiting w = {0};
    for (int i = 1; i <= CHAIRS; i++) {
        CHECK_EQ(take_ticket(&w), i, "%d번째 사람의 번호", i);
    }
    CHECK_EQ(take_ticket(&w), 0, "여섯 번째 사람");
    call_next(&w);
    CHECK_EQ(take_ticket(&w), 6, "한 명이 나간 뒤의 번호(거절한 사람은 번호를 쓰지 않는다)");
}

TEST("배열의 끝을 지나도 순서를 지킨다") {
    Waiting w = {0};
    int expected = 1;
    for (int i = 0; i < 3; i++) {
        take_ticket(&w);
    }
    for (int round = 0; round < 20; round++) {
        CHECK_EQ(call_next(&w), expected, "%d번째로 부른 번호", expected);
        expected++;
        CHECK_EQ(take_ticket(&w), expected + 2, "그다음에 준 번호");
    }
    CHECK_EQ(w.count, 3, "남은 사람의 수");
}

TEST("people_ahead: 앞에 남은 사람을 센다") {
    Waiting w = {0};
    for (int i = 0; i < 5; i++) {
        take_ticket(&w);
    }
    for (int i = 0; i < 3; i++) {
        call_next(&w);
    }
    take_ticket(&w);
    take_ticket(&w);
    CHECK_EQ(people_ahead(&w, 4), 0, "4번 앞에 남은 사람(4, 5, 6, 7번이 기다린다)");
    CHECK_EQ(people_ahead(&w, 7), 3, "7번 앞에 남은 사람");
    CHECK_EQ(people_ahead(&w, 1), -1, "이미 부른 1번");
    CHECK_EQ(people_ahead(&w, 9), -1, "나간 적 없는 9번");
}
`,
    hints: [
      "넣을 칸은 `(head + count) % CHAIRS`이고, 꺼낸 뒤에는 `head`를 한 칸 옮깁니다. 앞에서 `i`번째 사람은 `(head + i) % CHAIRS`번 칸에 있습니다.",
      "번호는 자리가 있는 것을 확인한 뒤에 늘립니다. 먼저 늘리면 거절한 사람의 번호가 하나씩 비게 됩니다.",
      "넣기는 `w->last_ticket++; w->tickets[(w->head + w->count) % CHAIRS] = w->last_ticket; w->count++; return w->last_ticket;`, 세기는 `for (int i = 0; i < w->count; i++) if (w->tickets[(w->head + i) % CHAIRS] == ticket) return i;`입니다.",
    ],
    solution: c`
#include <stdio.h>

#define CHAIRS 5

typedef struct {
    int tickets[CHAIRS];
    int head;           // 가장 먼저 온 사람의 칸
    int count;          // 기다리는 사람의 수
    int last_ticket;    // 마지막으로 나간 번호
} Waiting;

int take_ticket(Waiting *w) {
    if (w->count == CHAIRS) {
        return 0;
    }
    w->last_ticket++;
    w->tickets[(w->head + w->count) % CHAIRS] = w->last_ticket;
    w->count++;
    return w->last_ticket;
}

int call_next(Waiting *w) {
    if (w->count == 0) {
        return 0;
    }
    int ticket = w->tickets[w->head];
    w->head = (w->head + 1) % CHAIRS;
    w->count--;
    return ticket;
}

int people_ahead(const Waiting *w, int ticket) {
    for (int i = 0; i < w->count; i++) {
        if (w->tickets[(w->head + i) % CHAIRS] == ticket) {
            return i;
        }
    }
    return -1;
}

int main(void) {
    Waiting w = {0};
    for (int i = 0; i < 6; i++) {
        printf("%d ", take_ticket(&w));    // 1 2 3 4 5 0
    }
    printf("\n");
    int first = call_next(&w), second = call_next(&w), third = call_next(&w);
    printf("부른 번호: %d %d %d\n", first, second, third);    // 부른 번호: 1 2 3
    printf("새 번호: %d\n", take_ticket(&w));                  // 새 번호: 6
    printf("6번 앞에 %d명\n", people_ahead(&w, 6));            // 6번 앞에 2명
    return 0;
}
`,
  },
]);
