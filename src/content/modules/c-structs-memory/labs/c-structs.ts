import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "장바구니의 할인과 합계 계산하기",
    prompt: md`
상품 하나를 저장하는 구조체 \`Item\`을 사용해 장바구니를 계산하는 세 함수를 완성합니다. \`Item\`의 멤버는 이름 \`name\`, 가격 \`price\`(원), 개수 \`count\`입니다. 시작 코드의 \`Item item = {0};\`은 모든 멤버를 0으로 초기화하는 문장입니다.

| 함수 | 전달받는 값 | 하는 일과 반환하는 값 |
| --- | --- | --- |
| \`make_item(name, price, count)\` | 이름, 가격, 개수 | 세 값을 멤버에 저장한 \`Item\`을 반환합니다. |
| \`apply_discount(item, percent)\` | 상품의 주소, 할인율(%) | 그 상품의 가격을 \`percent\`%만큼 내립니다. 반환하는 값은 없습니다. |
| \`cart_total(cart, n)\` | 상품 배열, 상품의 수 | 상품마다 가격과 개수를 곱해 모두 더한 값을 반환합니다. |

**규칙**

1. 배열 \`name\`의 크기는 16바이트입니다. 문자열의 끝을 나타내는 널 문자가 1바이트를 차지하므로 이름은 15바이트까지만 저장하고, 더 긴 이름은 뒤를 잘라 냅니다.
2. \`apply_discount\`는 전달받은 주소에 있는 원래 구조체의 가격을 바꿉니다.
3. 할인한 가격에서 1원 미만은 버립니다. 999원에서 15%를 내리면 849.15원이므로 849원입니다.
4. 상품의 수 \`n\`이 0이면 \`cart_total\`은 0을 반환합니다.

**예**: 2500원인 milk 3개와 3200원인 bread 1개가 있습니다. bread의 가격을 10% 내리면 2880원이고, 합계는 $2500 \times 3 + 2880 \times 1 = 10380$원입니다.
`,
    starter: c`
#include <stdio.h>

typedef struct {
    char name[16];
    int price;
    int count;
} Item;

Item make_item(const char *name, int price, int count) {
    Item item = {0};
    // TODO: 전달받은 세 값을 item의 멤버에 저장합니다.
    return item;
}

void apply_discount(Item *item, int percent) {
    // TODO: item이 가리키는 상품의 가격을 percent%만큼 내립니다.
}

int cart_total(const Item cart[], int n) {
    // TODO: 상품마다 가격 × 개수를 구해 모두 더한 값을 반환합니다.
    return 0;
}

int main(void) {
    Item cart[2];
    cart[0] = make_item("milk", 2500, 3);
    cart[1] = make_item("bread", 3200, 1);
    apply_discount(&cart[1], 10);
    printf("%s %d원\n", cart[1].name, cart[1].price);    // bread 2880원
    printf("합계 %d원\n", cart_total(cart, 2));           // 합계 10380원
    return 0;
}
`,
    tests: c`
TEST("make_item: 전달받은 값을 멤버에 저장한다") {
    Item a = make_item("milk", 2500, 3);
    CHECK_STR(a.name, "milk", "이름");
    CHECK_EQ(a.price, 2500, "가격");
    CHECK_EQ(a.count, 3, "개수");
}

TEST("make_item: 긴 이름은 배열의 크기에 맞게 잘라 저장한다") {
    Item a = make_item("strawberry ice cream", 1, 1);
    CHECK_STR(a.name, "strawberry ice ", "15바이트까지 저장한 이름");
}

TEST("apply_discount: 원래 구조체의 가격을 내린다") {
    Item a = {"x", 3200, 5};
    apply_discount(&a, 10);
    CHECK_EQ(a.price, 2880, "3200원에서 10%를 내린 가격");
    CHECK_EQ(a.count, 5, "개수");
    Item b = {"y", 999, 1};
    apply_discount(&b, 15);
    CHECK_EQ(b.price, 849, "999원에서 15%를 내린 가격(849.15원)");
    apply_discount(&b, 0);
    CHECK_EQ(b.price, 849, "0%를 내린 가격");
}

TEST("cart_total: 가격 × 개수를 더한다") {
    Item cart[] = {{"a", 100, 3}, {"b", 50, 2}, {"c", 7, 0}};
    CHECK_EQ(cart_total(cart, 3), 400, "세 상품의 합계");
    CHECK_EQ(cart_total(cart, 1), 300, "첫 번째 상품만 더할 때");
    CHECK_EQ(cart_total(cart, 0), 0, "상품이 없을 때");
}
`,
    hints: [
      "`make_item`, `apply_discount`, `cart_total`의 순서로 완성합니다. `make_item`의 `item`은 구조체 변수이므로 `item.price = price;`처럼 `.`을 사용합니다. `apply_discount`의 `item`은 구조체의 주소이므로 `item->price`처럼 `->`를 사용합니다. `cart_total`에서는 0에서 시작하는 변수에 상품마다 가격에 개수를 곱한 값을 더합니다.",
      "이름을 저장할 멤버는 배열이라 `=`로 대입할 수 없으므로 `snprintf`를 사용합니다. 할인한 가격은 `가격 * (100 - percent) / 100`처럼 곱셈을 먼저 계산합니다. `percent / 100`을 먼저 계산하면 정수 나눗셈이라 0이 됩니다. 할인 금액을 먼저 구해 빼면 할인한 가격이 아니라 할인 금액에서 1원 미만을 버리게 됩니다. 999원의 15%인 149.85원이 149원으로 계산되므로, 999 − 149 = 850원이 되어 규칙과 다릅니다.",
      "`make_item`에서는 `snprintf(item.name, sizeof(item.name), \"%s\", name);`으로 이름을 저장합니다. 가격과 개수는 `item.price = price;`와 `item.count = count;`로 대입합니다. `apply_discount`는 `item->price = item->price * (100 - percent) / 100;`입니다. `cart_total`의 반복문에서는 `sum += cart[i].price * cart[i].count;`를 실행하고, 반복이 끝나면 `sum`을 반환합니다.",
    ],
    solution: c`
#include <stdio.h>

typedef struct {
    char name[16];
    int price;
    int count;
} Item;

Item make_item(const char *name, int price, int count) {
    Item item = {0};
    snprintf(item.name, sizeof(item.name), "%s", name);
    item.price = price;
    item.count = count;
    return item;
}

void apply_discount(Item *item, int percent) {
    item->price = item->price * (100 - percent) / 100;
}

int cart_total(const Item cart[], int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) {
        sum += cart[i].price * cart[i].count;
    }
    return sum;
}

int main(void) {
    Item cart[2];
    cart[0] = make_item("milk", 2500, 3);
    cart[1] = make_item("bread", 3200, 1);
    apply_discount(&cart[1], 10);
    printf("%s %d원\n", cart[1].name, cart[1].price);    // bread 2880원
    printf("합계 %d원\n", cart_total(cart, 2));           // 합계 10380원
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "기록에서 가장 빠른 사람 찾기",
    prompt: md`
달리기 기록을 저장한 구조체 배열에서 조건에 맞는 사람을 찾는 두 함수를 완성합니다. 구조체 \`Runner\`의 멤버는 이름 \`name\`, 기록 \`seconds\`(초), 완주 여부 \`finished\`입니다. \`finished\`의 자료형 \`bool\`은 참(\`true\`)이나 거짓(\`false\`)을 저장합니다.

**전달받는 값**: \`list\`는 \`Runner\` 배열, \`n\`은 배열의 원소 수, \`name\`은 찾을 이름입니다.

**반환하는 값**: 두 함수 모두 배열에서 찾은 원소의 **주소**를 반환합니다. 조건에 맞는 사람이 없으면 \`NULL\`을 반환합니다.

**규칙**

1. \`find_runner(list, n, name)\`은 이름이 \`name\`과 같은 사람을 찾습니다.
2. \`fastest(list, n)\`는 \`finished\`가 \`true\`인 사람 가운데 \`seconds\`가 가장 작은 사람을 찾습니다.
3. 가장 작은 기록을 낸 사람이 여러 명이면 배열에서 앞에 있는 사람을 선택합니다.

**예**: \`main\`의 배열에는 다음 세 사람이 있습니다.

| 인덱스 | 이름 | 기록 | 완주 여부 |
| --- | --- | --- | --- |
| 0 | mina | 312초 | \`true\` |
| 1 | jun | 250초 | \`false\` |
| 2 | sora | 298초 | \`true\` |

\`fastest(list, 3)\`은 완주하지 않은 jun을 제외하고 sora의 주소 \`&list[2]\`를 반환합니다. \`find_runner(list, 3, "jun")\`은 \`&list[1]\`을 반환합니다. \`main\`은 이 주소로 jun의 \`finished\`를 \`true\`로 바꾼 뒤 \`fastest\`를 다시 호출하므로, 두 번째 결과는 jun입니다.

\`main\`에 나오는 \`조건 ? 값1 : 값2\`는 조건이 참이면 값1, 거짓이면 값2가 되는 식입니다. 여기서는 \`best\`가 \`NULL\`이면 \`"없음"\`을, 아니면 찾은 사람의 이름을 출력합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

typedef struct {
    char name[16];
    int seconds;
    bool finished;
} Runner;

Runner *find_runner(Runner list[], int n, const char *name) {
    // TODO: 이름이 name과 같은 원소의 주소를 반환합니다.
    return NULL;
}

Runner *fastest(Runner list[], int n) {
    Runner *best = NULL;
    // TODO: 완주한 사람 가운데 가장 빠른 사람의 주소를 best에 저장합니다.
    return best;
}

int main(void) {
    Runner list[] = {{"mina", 312, true}, {"jun", 250, false}, {"sora", 298, true}};
    Runner *best = fastest(list, 3);
    printf("%s\n", best == NULL ? "없음" : best->name);      // sora
    Runner *jun = find_runner(list, 3, "jun");
    if (jun != NULL) {
        jun->finished = true;                                 // 배열에 저장된 jun의 완주 여부를 바꾼다
    }
    best = fastest(list, 3);
    printf("%s\n", best == NULL ? "없음" : best->name);      // jun
    return 0;
}
`,
    tests: c`
TEST("find_runner: 배열 안의 구조체를 가리킨다") {
    Runner list[] = {{"mina", 312, true}, {"jun", 250, false}, {"sora", 298, true}};
    char name[] = "jun";
    CHECK(find_runner(list, 3, name) == &list[1], "jun은 배열의 1번 원소입니다");
    CHECK(find_runner(list, 3, "mina") == &list[0], "mina는 배열의 0번 원소입니다");
    CHECK(find_runner(list, 3, "hana") == NULL, "없는 이름이면 NULL입니다");
}

TEST("fastest: 완주한 사람만 비교한다") {
    Runner list[] = {{"jun", 250, false}, {"mina", 312, true}, {"sora", 298, true}};
    CHECK(fastest(list, 3) == &list[2], "완주하지 않은 jun을 빼면 sora가 가장 빠릅니다");
}

TEST("fastest: 기록이 같으면 배열에서 앞에 있는 사람") {
    Runner list[] = {{"a", 400, true}, {"b", 300, true}, {"c", 300, true}};
    CHECK(fastest(list, 3) == &list[1], "300초인 사람이 두 명이면 앞에 있는 b입니다");
    CHECK(fastest(&list[1], 2) == &list[1], "b부터 두 명만 전달하면 첫 번째 원소인 b입니다");
}

TEST("fastest: 완주한 사람이 없으면 NULL") {
    Runner list[] = {{"a", 100, false}, {"b", 200, false}};
    CHECK(fastest(list, 2) == NULL, "아무도 완주하지 않았을 때");
    CHECK(fastest(list, 0) == NULL, "사람이 없을 때");
}
`,
    hints: [
      "두 함수 모두 `for` 문으로 `list[0]`부터 차례로 확인합니다. `find_runner`는 `strcmp(list[i].name, name) == 0`인 첫 원소를 찾으면 그 주소 `&list[i]`를 바로 반환합니다. 반복이 끝날 때까지 없으면 `NULL`을 반환합니다. `fastest`는 지금까지 확인한 사람 가운데 완주했고 기록이 가장 빠른 사람의 주소를 `best`에 저장하며 끝까지 확인합니다.",
      "완주한 사람을 아직 찾지 못했으면 `best`는 `NULL`입니다. 이때 `best->seconds`를 읽으면 오류가 나므로 `best == NULL`인지 먼저 확인합니다. 기록이 같을 때 앞에 있는 사람을 유지하려면 `<=`가 아니라 `<`로 비교합니다.",
      "`fastest`의 반복문에서는 먼저 `if (!list[i].finished) continue;`로 완주하지 않은 사람을 건너뜁니다. 그다음 `if (best == NULL || list[i].seconds < best->seconds) best = &list[i];`를 실행합니다. `||`는 왼쪽이 참이면 오른쪽을 계산하지 않으므로 `NULL`인 `best`로 멤버를 읽지 않습니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

typedef struct {
    char name[16];
    int seconds;
    bool finished;
} Runner;

Runner *find_runner(Runner list[], int n, const char *name) {
    for (int i = 0; i < n; i++) {
        if (strcmp(list[i].name, name) == 0) {
            return &list[i];
        }
    }
    return NULL;
}

Runner *fastest(Runner list[], int n) {
    Runner *best = NULL;
    for (int i = 0; i < n; i++) {
        if (!list[i].finished) {
            continue;
        }
        if (best == NULL || list[i].seconds < best->seconds) {
            best = &list[i];
        }
    }
    return best;
}

int main(void) {
    Runner list[] = {{"mina", 312, true}, {"jun", 250, false}, {"sora", 298, true}};
    Runner *best = fastest(list, 3);
    printf("%s\n", best == NULL ? "없음" : best->name);      // sora
    Runner *jun = find_runner(list, 3, "jun");
    if (jun != NULL) {
        jun->finished = true;                                 // 배열에 저장된 jun의 완주 여부를 바꾼다
    }
    best = fastest(list, 3);
    printf("%s\n", best == NULL ? "없음" : best->name);      // jun
    return 0;
}
`,
  },
]);
