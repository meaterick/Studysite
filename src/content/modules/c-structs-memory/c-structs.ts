import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-structs";

export default defineLesson({
  id: "c-structs",
  title: "구조체",
  tier: "core",
  requires: ["c-out-parameters"],
  goal: "관련된 값을 구조체로 묶어 배열과 함수에서 다루고, 멤버의 순서가 크기에 주는 영향을 설명한다.",
  why: "상품의 이름, 가격, 개수를 배열 세 개에 따로 담으면 하나만 옮겨도 짝이 어긋난다. 구조체는 함께 다닐 값을 하나로 묶는다. 연결 리스트나 해시 테이블도 구조체로 만든다.",
  body: md`
### 함께 다닐 값을 묶는다

구조체는 여러 자료형의 값을 묶은 새 자료형이다. 안에 든 값을 **멤버**라고 하고, \`변수.멤버\`로 읽고 쓴다.

\`\`\`c-run
#include <stdio.h>

typedef struct {
    char name[16];
    int price;
    int count;
} Item;

int main(void) {
    Item a = {"milk", 2500, 3};
    Item b = {.name = "bread", .count = 1};   // 적지 않은 price는 0이다
    b.price = 3200;

    Item copy = a;                            // 모든 멤버가 복사된다
    copy.count = 100;
    printf("%s %d원\n", a.name, a.price * a.count);
    printf("a는 %d개, copy는 %d개\n", a.count, copy.count);
    return 0;
}
\`\`\`

\`\`\`output
milk 7500원
a는 3개, copy는 100개
\`\`\`

\`typedef struct { … } Item;\`은 구조체에 \`Item\`이라는 이름을 붙인다. \`struct item { … };\`으로 정의하면 쓸 때마다 \`struct item a;\`처럼 \`struct\`를 붙인다. 두 방식 모두 정의 끝에 **세미콜론**이 필요하다.

배열과 달리 구조체는 \`=\`로 복사된다. 구조체 안에 든 배열도 함께 복사된다. 비교 연산자 \`==\`는 쓸 수 없으므로 멤버마다 비교한다.

### 포인터로 넘기면 원래 구조체를 다룬다

함수에 구조체를 넘기면 전체가 복사된다. 원래 것을 바꾸거나, 큰 구조체를 복사하지 않으려면 주소를 넘긴다. 포인터에서 멤버를 읽을 때는 \`(*item).count\`를 줄여 \`item->count\`라고 쓴다.

\`\`\`c-run
#include <stdio.h>

typedef struct {
    char name[16];
    int price;
    int count;
} Item;

int total(const Item *item) {              // 읽기만 하므로 const
    return item->price * item->count;
}

void restock(Item *item, int more) {
    item->count += more;
}

int main(void) {
    Item cart[] = {{"milk", 2500, 3}, {"bread", 3200, 1}};
    restock(&cart[1], 4);
    int sum = 0;
    for (int i = 0; i < 2; i++) {
        sum += total(&cart[i]);
    }
    printf("빵 %d개, 합계 %d원\n", cart[1].count, sum);
    return 0;
}
\`\`\`

\`\`\`output
빵 5개, 합계 23500원
\`\`\`

| 가진 것 | 멤버를 읽는 식 |
| --- | --- |
| 구조체 변수 \`item\` | \`item.count\` |
| 구조체의 주소 \`item\` | \`item->count\` |
| 구조체 배열 \`cart\` | \`cart[i].count\` |

### 멤버 사이의 빈자리

\`int\`는 대개 4의 배수인 주소에, \`double\`은 8의 배수인 주소에 놓인다. 컴파일러는 이 규칙(**정렬**)을 지키려고 멤버 사이에 빈 바이트를 넣는다. 그래서 구조체의 크기는 멤버의 크기를 더한 것보다 클 수 있다.

\`\`\`c-run
#include <stdio.h>

struct loose { char kind; double price; char used; int count; };
struct tight { double price; int count; char kind; char used; };

int main(void) {
    printf("%zu %zu\n", sizeof(struct loose), sizeof(struct tight));
    return 0;
}
\`\`\`

\`\`\`output
24 16
\`\`\`

두 구조체의 멤버는 모두 더해 14바이트로 같다. 큰 멤버부터 적으면 빈자리가 줄어 100만 개를 담을 때 8MB를 아낀다. 크기를 손으로 더하지 말고 언제나 \`sizeof\`로 구한다.

:::warn 흔한 오해: 구조체를 복사하면 가리키는 글도 복사된다
멤버가 \`char *name\`이면 **주소만** 복사된다. 두 구조체가 같은 글을 가리키므로 한쪽에서 글을 고치면 다른 쪽에서도 바뀌어 보인다. \`char name[16]\`처럼 배열을 멤버로 두면 글까지 복사된다.
:::

:::warn 흔한 오해: a.name = "milk";로 이름을 바꾼다
\`name\`은 배열이라 대입할 수 없다. \`snprintf(a.name, sizeof(a.name), "%s", "milk");\`으로 쓴다.
:::
`,
  exercises,
  experiment: {
    title: "멤버의 순서와 빈자리",
    diagram: "c-struct-padding",
    instructions: md`
1. 멤버를 **뒤섞인 순서**로 두고, 빈 바이트가 어디에 몇 개 생기는지 적으십시오.
2. **큰 것부터** 놓는 순서로 바꾸어 전체 크기를 비교하십시오.
3. 두 순서에서 \`count\`가 놓인 자리가 4의 배수인지 확인하십시오.
`,
    expected: md`
- 뒤섞인 순서는 24바이트이고 그 가운데 10바이트가 빈자리다. 큰 것부터 놓으면 16바이트이고 빈자리는 2바이트다.
- 어느 순서에서도 \`double\`은 8의 배수, \`int\`는 4의 배수인 자리에 놓인다. 끝의 빈자리는 배열로 이었을 때 다음 구조체의 \`double\`도 규칙을 지키게 한다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

typedef struct {
    int x, y;
} Point;

void move(Point p) { p.x += 10; }
void shift(Point *p) { p->y += 5; }

int main(void) {
    Point a = {1, 2};
    move(a);
    shift(&a);
    printf("%d %d\n", a.x, a.y);
    return 0;
}
`,
      expected: "1 7",
      explanation: "`move`는 구조체의 복사본을 받으므로 `a.x`는 1 그대로다. `shift`는 주소를 받아 원래 구조체의 `y`를 2에서 7로 바꾼다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "상품 100개의 이름·가격·개수를 배열 세 개에 나누어 담는 방법과 구조체 배열 하나에 담는 방법을, 가격순으로 정렬하는 상황에서 비교해 설명하라.",
      answer: md`
배열 세 개에 담으면 가격을 맞바꿀 때 이름과 개수도 같은 번호끼리 맞바꾸어야 한다. 하나라도 빠뜨리면 다른 상품의 이름과 가격이 짝지어진다.

구조체 배열에서는 원소 하나가 상품 하나다. \`Item kept = items[i]; items[i] = items[j]; items[j] = kept;\`로 맞바꾸면 모든 멤버가 함께 옮겨지고, 멤버를 늘려도 이 코드는 바뀌지 않는다.
`,
      keyPoints: [
        "배열을 나누면 같은 번호의 짝이 어긋날 수 있다고 썼다.",
        "구조체는 대입 한 번으로 모든 멤버가 함께 옮겨진다고 썼다.",
        "멤버가 늘어도 정렬 코드가 바뀌지 않는다는 점을 적었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`Item *p`로 구조체를 가리킬 때 `count`를 1 늘리는 문장은?",
      choices: ["`p.count++;`", "`p->count++;`", "`*p.count++;`", "`p->(count)++;`"],
      answer: 1,
      explanation: "포인터에서는 `->`로 멤버를 고른다. `p.count`는 포인터에 멤버가 없어 컴파일되지 않는다. `*p.count`는 `.`을 먼저 계산하므로 역시 틀리고, `(*p).count++`는 맞다.",
    },
    {
      key: "c2",
      question: "`Item b = a;` 다음에 `b.price = 0;`을 실행하면 `a.price`는?",
      choices: ["0이 된다.", "정해지지 않은 값이 된다.", "컴파일되지 않는다.", "바뀌지 않는다."],
      answer: 3,
      explanation: "구조체를 대입하면 멤버가 모두 복사되어 서로 다른 두 변수가 된다. 원래 것을 바꾸려면 `Item *b = &a;`처럼 주소를 담는다.",
    },
    {
      key: "c3",
      question: "함수가 큰 구조체를 읽기만 할 때 알맞은 매개변수는?",
      choices: ["`const Item *item`", "`Item item`", "`Item *item`", "`Item item[]`"],
      answer: 0,
      explanation: "주소를 넘겨 복사를 피하고, `const`로 바꾸지 않는다는 것을 알린다. `Item item`은 전체를 복사한다. `Item *item`은 함수가 값을 바꿀 수 있어 부르는 쪽이 안심할 수 없다.",
    },
    {
      key: "c4",
      question: "`struct s { char a; int b; char c; };`의 크기가 6이 아니라 12인 까닭은?",
      choices: [
        "`char`가 실제로는 4바이트이기 때문이다.",
        "구조체마다 이름을 저장하기 때문이다.",
        "`int`를 4의 배수인 자리에 놓으려고 빈 바이트를 넣기 때문이다.",
        "`sizeof`가 언제나 두 배로 올리기 때문이다.",
      ],
      answer: 2,
      explanation: "`a` 뒤에 3바이트를 비워 `b`를 4번 자리에 놓고, 배열로 이었을 때 다음 `b`도 맞도록 `c` 뒤에 3바이트를 더 둔다. `int`를 먼저 적으면 8바이트가 된다.",
    },
    {
      key: "c5",
      question: "두 구조체 `a`와 `b`의 내용이 같은지 확인하는 방법은?",
      choices: ["`a == b`로 비교한다.", "`&a == &b`로 비교한다.", "`sizeof(a) == sizeof(b)`로 비교한다.", "멤버마다 비교한다."],
      answer: 3,
      explanation: "구조체에는 `==`를 쓸 수 없다. 숫자는 `==`로, 글은 `strcmp`로 멤버마다 비교한다. `&a == &b`는 같은 변수인지 묻는 식이다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 구조체 선언",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/structure-declarations",
      note: "구조체의 정의와 이름",
    },
    {
      title: "Microsoft Learn · 구조체의 저장과 정렬",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/storage-and-alignment-of-structures",
      note: "멤버 사이에 빈자리를 넣는 규칙",
    },
    {
      title: "Beej's Guide to C Programming · Structs (영문)",
      url: "https://beej.us/guide/bgc/html/split/structs.html",
      note: "구조체를 함수에 넘기기 (영문)",
    },
  ],
});
