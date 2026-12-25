import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "괄호의 짝 검사하기",
    prompt: md`
문자열에 들어 있는 괄호 \`( )\`, \`[ ]\`, \`{ }\`의 짝이 맞는지 검사하는 함수 \`balanced(text)\`를 완성합니다. 짝이 맞으려면 마지막에 연 괄호를 가장 먼저 닫아야 합니다. 그래서 여는 괄호를 스택에 저장하면서 검사합니다.

**전달받는 값**

- \`text\`: 검사할 문자열

**반환하는 값**

- 모든 괄호의 짝이 맞으면 \`true\`, 하나라도 맞지 않으면 \`false\`

**규칙**

1. 문자열의 문자를 처음부터 하나씩 확인합니다. 괄호가 아닌 문자는 무시합니다.
2. 여는 괄호를 만나면 스택에 추가합니다.
3. 닫는 괄호를 만나면 스택에서 여는 괄호 하나를 제거해 종류가 같은지 비교합니다. 제거할 괄호가 없거나 종류가 다르면 \`false\`를 반환합니다.
4. 끝까지 확인한 뒤 스택에 여는 괄호가 남아 있으면 \`false\`를 반환합니다.
5. 괄호가 없는 문자열과 빈 문자열은 짝이 맞는 것으로 처리합니다.

**입력과 결과의 예**

| \`text\` | 결과 | 이유 |
| --- | --- | --- |
| \`{[()]}\` | \`true\` | 마지막에 연 괄호부터 차례로 닫습니다. |
| \`(]\` | \`false\` | 제거한 \`(\`와 \`]\`의 종류가 다릅니다. |
| \`([)]\` | \`false\` | \`)\`를 만났을 때 제거한 괄호가 \`[\`입니다. |
| \`)\` | \`false\` | 제거할 여는 괄호가 없습니다. |
| \`((1 + 2)\` | \`false\` | 스택에 \`(\`가 하나 남습니다. |

\`push\`와 \`pop\`은 완성되어 있습니다. 여는 괄호는 최대 100개라고 가정합니다. \`main\`에 있는 \`조건 ? a : b\`는 조건이 참이면 \`a\`, 거짓이면 \`b\`가 결과인 식입니다.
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
    // TODO: 문자를 하나씩 확인합니다. 여는 괄호는 push로 추가하고,
    // 닫는 괄호를 만나면 pop으로 제거한 괄호와 짝이 맞는지 비교합니다.
    return open.count == 0;
}

int main(void) {
    const char *texts[] = {"a[i] = (x + 1) * 2;", "f(a[0)]", "{ x }}", "((1 + 2)"};
    for (int i = 0; i < 4; i++) {
        printf("%s → %s\n", texts[i], balanced(texts[i]) ? "맞음" : "틀림");
    }
    // 완성하면 차례로 맞음, 틀림, 틀림, 틀림이 출력됩니다.
    return 0;
}
`,
    tests: c`
TEST("짝이 맞는 문자열") {
    CHECK(balanced("()"), "\"()\"");
    CHECK(balanced("{[()]}[]"), "\"{[()]}[]\"");
    CHECK(balanced("if (a[i] > 0) { b(); }"), "괄호가 아닌 문자는 무시합니다");
    CHECK(balanced(""), "빈 문자열은 짝이 맞는 것으로 처리합니다");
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
      "먼저 `text`의 문자를 처음부터 널 문자 앞까지 하나씩 확인하는 반복문을 작성합니다. 반복문 안에서는 여는 괄호, 닫는 괄호, 나머지 문자의 세 경우로 나눕니다. 여는 괄호는 `push`로 추가합니다. 닫는 괄호이면 `pop`으로 마지막 여는 괄호를 제거해 비교하고, 짝이 맞지 않으면 바로 `false`를 반환합니다.",
      "닫는 괄호를 만나면 `pop`의 반환값부터 확인합니다. 스택이 비어 있으면 `pop`은 `false`를 반환하고 값을 저장하지 않습니다. 이 경우를 확인하지 않으면 `)`만 있는 문자열에서 초기화하지 않은 변수를 비교하게 됩니다.",
      "현재 문자가 `ch`일 때, 여는 괄호이면 `push(&open, ch);`를 실행합니다.\n\n닫는 괄호이면 먼저 `char top;`을 선언하고 `if (!pop(&open, &top)) { return false; }`를 실행합니다.\n\n그다음 종류를 비교합니다. 소괄호는 `if (ch == ')' && top != '(') { return false; }`입니다. 대괄호와 중괄호도 같은 방법으로 비교합니다.",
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
의자가 5개인 가게의 대기열을 원형 큐로 만듭니다. 사람이 오면 번호표를 발급하고, 먼저 온 사람부터 차례로 안내합니다. 번호는 1번부터 1씩 늘어납니다. 함수 세 개를 완성합니다.

**구조체 \`Waiting\`의 멤버**

- \`tickets\`: 기다리는 사람의 번호를 저장하는 배열입니다. 크기는 \`CHAIRS\`, 곧 5입니다.
- \`head\`: 가장 먼저 온 사람의 번호가 저장된 위치입니다.
- \`count\`: 기다리는 사람의 수입니다.
- \`last_ticket\`: 마지막으로 발급한 번호입니다. 아직 발급하지 않았으면 0입니다.

**전달받는 값**

- \`w\`: 대기열을 저장한 \`Waiting\` 구조체의 주소입니다. 세 함수가 모두 전달받습니다.
- \`ticket\`: 찾을 번호입니다. \`people_ahead\`만 전달받습니다.

**함수별 규칙과 반환하는 값**

1. \`take_ticket(w)\`: 새 번호를 큐의 뒤쪽 끝에 추가하고 그 번호를 반환합니다. 의자가 모두 찼으면 번호를 발급하지 않고 0을 반환합니다. 이때 \`last_ticket\`도 바꾸지 않습니다.
2. \`call_next(w)\`: 가장 먼저 온 사람의 번호를 큐에서 제거하고 그 번호를 반환합니다. 기다리는 사람이 없으면 0을 반환합니다.
3. \`people_ahead(w, ticket)\`: 번호가 \`ticket\`인 사람보다 앞에서 기다리는 사람의 수를 반환합니다. 대기열에 없는 번호이면 -1을 반환합니다.

**호출과 결과의 예**

빈 대기열에서 다음 순서로 호출한 결과입니다.

| 호출 | 반환값 | 호출 뒤 기다리는 번호 |
| --- | --- | --- |
| \`take_ticket(&w)\`를 다섯 번 | 1, 2, 3, 4, 5 | 1, 2, 3, 4, 5 |
| \`take_ticket(&w)\` | 0 | 1, 2, 3, 4, 5 |
| \`call_next(&w)\`를 세 번 | 1, 2, 3 | 4, 5 |
| \`take_ticket(&w)\` | 6 | 4, 5, 6 |
| \`people_ahead(&w, 6)\` | 2 | 4, 5, 6 |
`,
    starter: c`
#include <stdio.h>

#define CHAIRS 5

typedef struct {
    int tickets[CHAIRS];
    int head;           // 가장 먼저 온 사람의 번호가 저장된 위치
    int count;          // 기다리는 사람의 수
    int last_ticket;    // 마지막으로 발급한 번호
} Waiting;

int take_ticket(Waiting *w) {
    // TODO: 빈 의자가 있으면 다음 번호를 큐에 추가하고 그 번호를 반환합니다.
    return 0;
}

int call_next(Waiting *w) {
    // TODO: 가장 먼저 온 사람의 번호를 제거하고 그 번호를 반환합니다.
    return 0;
}

int people_ahead(const Waiting *w, int ticket) {
    // TODO: 가장 먼저 온 사람부터 차례로 확인해 ticket을 찾습니다.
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
TEST("온 순서대로 번호를 제거한다") {
    Waiting w = {0};
    CHECK_EQ(take_ticket(&w), 1, "첫 번째로 발급한 번호");
    CHECK_EQ(take_ticket(&w), 2, "두 번째로 발급한 번호");
    CHECK_EQ(call_next(&w), 1, "첫 번째 call_next의 반환값");
    CHECK_EQ(call_next(&w), 2, "두 번째 call_next의 반환값");
    CHECK_EQ(call_next(&w), 0, "기다리는 사람이 없을 때의 반환값");
}

TEST("의자가 모두 차면 번호를 발급하지 않는다") {
    Waiting w = {0};
    for (int i = 1; i <= CHAIRS; i++) {
        CHECK_EQ(take_ticket(&w), i, "%d번째 사람의 번호", i);
    }
    CHECK_EQ(take_ticket(&w), 0, "의자가 모두 찼을 때의 반환값");
    call_next(&w);
    CHECK_EQ(take_ticket(&w), 6, "한 명을 제거한 뒤 발급한 번호(발급에 실패하면 번호를 늘리지 않는다)");
}

TEST("배열의 끝을 지나도 순서를 유지한다") {
    Waiting w = {0};
    int expected = 1;
    for (int i = 0; i < 3; i++) {
        take_ticket(&w);
    }
    for (int round = 0; round < 20; round++) {
        CHECK_EQ(call_next(&w), expected, "%d번째 call_next의 반환값", expected);
        expected++;
        CHECK_EQ(take_ticket(&w), expected + 2, "이어서 발급한 번호");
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
    CHECK_EQ(people_ahead(&w, 1), -1, "이미 제거한 1번");
    CHECK_EQ(people_ahead(&w, 9), -1, "발급한 적 없는 9번");
}
`,
    hints: [
      "`take_ticket`부터 완성합니다. 빈 의자가 있는지 확인하고, 번호를 1 늘려 저장한 뒤, `count`를 1 늘립니다. 저장할 위치는 `(head + count) % CHAIRS`입니다.\n\n`call_next`는 `head` 위치의 번호를 읽은 뒤 `head`를 다음 위치로 바꾸고 `count`를 1 줄입니다. `people_ahead`는 `i`를 0부터 늘리며 `(head + i) % CHAIRS` 위치의 번호를 `ticket`과 비교합니다.",
      "`last_ticket`은 빈 의자가 있는지 확인한 뒤에 늘립니다. 먼저 늘리면 번호표를 발급하지 않았을 때도 번호가 늘어납니다. 그러면 문제의 예에서 6을 반환해야 할 호출이 7을 반환합니다.\n\n`people_ahead`에서 `i`는 배열의 위치가 아니라 앞에서 기다리는 사람의 수입니다. 번호를 찾으면 위치가 아니라 `i`를 반환합니다.",
      "`take_ticket`은 빈 의자를 확인한 뒤 `w->last_ticket++;`를 실행합니다. 이어서 `w->tickets[(w->head + w->count) % CHAIRS] = w->last_ticket;`으로 저장합니다. 마지막으로 `w->count++;`를 실행하고 `w->last_ticket`을 반환합니다.\n\n`call_next`는 먼저 `int ticket = w->tickets[w->head];`로 번호를 저장합니다. 이어서 `w->head = (w->head + 1) % CHAIRS;`와 `w->count--;`를 실행하고 `ticket`을 반환합니다.\n\n`people_ahead`는 `i`가 `w->count`보다 작은 동안 반복합니다. 반복문 안의 코드는 `if (w->tickets[(w->head + i) % CHAIRS] == ticket) { return i; }`입니다.",
    ],
    solution: c`
#include <stdio.h>

#define CHAIRS 5

typedef struct {
    int tickets[CHAIRS];
    int head;           // 가장 먼저 온 사람의 번호가 저장된 위치
    int count;          // 기다리는 사람의 수
    int last_ticket;    // 마지막으로 발급한 번호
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
