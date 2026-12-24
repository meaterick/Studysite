import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "장바구니 다루기",
    prompt: md`
상품을 담는 \`Item\` 구조체로 세 함수를 완성합니다. 이름은 최대 15바이트입니다.

- \`make_item(name, price, count)\`는 멤버를 채운 구조체를 돌려줍니다. 긴 이름은 잘라 담습니다.
- \`apply_discount(item, percent)\`는 가격을 \`percent\`%만큼 내립니다. 1원보다 작은 돈은 버립니다. 원래 구조체를 바꿉니다.
- \`cart_total(cart, n)\`은 모든 상품의 가격에 개수를 곱해 더한 값을 돌려줍니다.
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
    // TODO: 세 멤버를 채웁니다.
    return item;
}

void apply_discount(Item *item, int percent) {
    // TODO: 가격을 percent%만큼 내립니다.
}

int cart_total(const Item cart[], int n) {
    // TODO: 가격 × 개수를 모두 더합니다.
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
TEST("make_item: 멤버를 채운다") {
    Item a = make_item("milk", 2500, 3);
    CHECK_STR(a.name, "milk", "이름");
    CHECK_EQ(a.price, 2500, "가격");
    CHECK_EQ(a.count, 3, "개수");
}

TEST("make_item: 긴 이름은 배열을 넘지 않게 자른다") {
    Item a = make_item("strawberry ice cream", 1, 1);
    CHECK_STR(a.name, "strawberry ice ", "15바이트까지 담은 이름");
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
    CHECK_EQ(cart_total(cart, 1), 300, "앞의 하나만 더할 때");
    CHECK_EQ(cart_total(cart, 0), 0, "상품이 없을 때");
}
`,
    hints: [
      "구조체 변수는 `item.price`, 포인터는 `item->price`로 멤버를 고릅니다. 이름은 배열이라 `=`로 넣을 수 없습니다.",
      "할인은 `가격 * (100 - percent) / 100`처럼 곱셈을 먼저 합니다. `percent / 100`을 먼저 계산하면 정수 나눗셈이라 0이 됩니다.",
      "`snprintf(item.name, sizeof(item.name), \"%s\", name);`으로 이름을 담고, `item->price = item->price * (100 - percent) / 100;`, `sum += cart[i].price * cart[i].count;`입니다.",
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
달리기 기록 배열에서 이름으로 사람을 찾고, 가장 빠른 사람을 고릅니다. 두 함수 모두 배열 안 구조체의 **주소**를 돌려주고, 없으면 \`NULL\`입니다.

- \`find_runner(list, n, name)\`은 이름이 같은 사람을 찾습니다.
- \`fastest(list, n)\`는 \`finished\`가 \`true\`인 사람 가운데 \`seconds\`가 가장 작은 사람을 찾습니다. 같으면 앞의 사람입니다.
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
    // TODO: 이름이 같은 사람의 주소를 돌려줍니다.
    return NULL;
}

Runner *fastest(Runner list[], int n) {
    Runner *best = NULL;
    // TODO: 완주한 사람 가운데 가장 빠른 사람을 찾습니다.
    return best;
}

int main(void) {
    Runner list[] = {{"mina", 312, true}, {"jun", 250, false}, {"sora", 298, true}};
    Runner *best = fastest(list, 3);
    printf("%s\n", best == NULL ? "없음" : best->name);      // sora
    Runner *jun = find_runner(list, 3, "jun");
    if (jun != NULL) {
        jun->finished = true;                                 // 찾은 사람의 기록을 고친다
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
    CHECK(find_runner(list, 3, name) == &list[1], "jun은 1번 칸에 있습니다");
    CHECK(find_runner(list, 3, "mina") == &list[0], "mina는 0번 칸에 있습니다");
    CHECK(find_runner(list, 3, "hana") == NULL, "없는 이름이면 NULL입니다");
}

TEST("fastest: 완주한 사람만 비교한다") {
    Runner list[] = {{"jun", 250, false}, {"mina", 312, true}, {"sora", 298, true}};
    CHECK(fastest(list, 3) == &list[2], "완주하지 않은 jun을 빼면 sora가 가장 빠릅니다");
}

TEST("fastest: 기록이 같으면 앞의 사람") {
    Runner list[] = {{"a", 400, true}, {"b", 300, true}, {"c", 300, true}};
    CHECK(fastest(list, 3) == &list[1], "300초가 두 명이면 앞의 b입니다");
    CHECK(fastest(&list[1], 2) == &list[1], "b부터 두 명만 넘기면 맨 앞의 b입니다");
}

TEST("fastest: 완주한 사람이 없으면 NULL") {
    Runner list[] = {{"a", 100, false}, {"b", 200, false}};
    CHECK(fastest(list, 2) == NULL, "아무도 완주하지 않았을 때");
    CHECK(fastest(list, 0) == NULL, "사람이 없을 때");
}
`,
    hints: [
      "`find_runner`는 `strcmp(list[i].name, name) == 0`인 첫 칸의 주소 `&list[i]`를 돌려줍니다.",
      "`best`는 아직 아무도 고르지 않았으면 `NULL`입니다. `best->seconds`를 읽기 전에 `best == NULL`인지 먼저 확인합니다.",
      "`if (!list[i].finished) continue; if (best == NULL || list[i].seconds < best->seconds) best = &list[i];`입니다. `||`의 왼쪽이 참이면 오른쪽을 계산하지 않습니다.",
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
        jun->finished = true;                                 // 찾은 사람의 기록을 고친다
    }
    best = fastest(list, 3);
    printf("%s\n", best == NULL ? "없음" : best->name);      // jun
    return 0;
}
`,
  },
]);
