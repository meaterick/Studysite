import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "GPIO 드라이버: 핀의 모드 설정, 출력, 입력",
    prompt: md`
핀의 모드를 정하는 함수, 핀에 HIGH나 LOW를 출력하는 함수, 핀의 입력을 읽는 함수를 완성합니다. 이처럼 하드웨어의 레지스터를 읽고 쓰는 코드를 함수로 정리한 것을 **드라이버(driver)**라 합니다.

다음 표는 이 실습에서 쓰는 레지스터입니다. 구조체에 있는 나머지 레지스터는 쓰지 않습니다.

| 레지스터 | 하는 일 |
| --- | --- |
| \`MODER\` | 핀의 모드를 정합니다. 핀 하나에 2비트를 씁니다. |
| \`IDR\` | 핀의 입력을 읽습니다. \`n\`번 비트가 1이면 \`n\`번 핀이 HIGH입니다. |
| \`ODR\` | 핀의 출력 값을 저장합니다. |
| \`BSRR\` | 1을 쓴 비트에 해당하는 핀의 출력만 바꿉니다. 0을 쓴 비트는 아무 동작도 하지 않습니다. |

**전달받는 값**

- \`port\`: 레지스터 구조체의 주소입니다.
- \`pin\`: 핀 번호이며 0~15입니다.
- \`mode\`: 0은 입력, 1은 출력, 2는 대체 기능, 3은 아날로그입니다. 대체 기능은 핀을 통신 같은 주변장치에 연결하는 모드입니다. 아날로그는 0과 1로 구분하지 않고 연속된 전압을 다루는 모드입니다.
- \`high\`: \`true\`이면 HIGH, \`false\`이면 LOW를 출력합니다.

**규칙**

1. \`gpio_set_mode(port, pin, mode)\`는 \`MODER\`에서 \`pin\`번 핀의 2비트만 \`mode\`로 바꿉니다. 이 2비트는 \`pin * 2\`번 비트에서 시작합니다. 5번 핀이면 10번과 11번 비트입니다. 다른 핀의 비트는 유지합니다.
2. \`gpio_write(port, pin, high)\`는 \`BSRR\`에 **한 번만** 써서 핀 하나의 출력을 바꿉니다. HIGH로 만들 때는 \`pin\`번 비트에, LOW로 만들 때는 \`pin + 16\`번 비트에 1을 씁니다. \`ODR\`은 읽거나 쓰지 않습니다.
3. \`gpio_read(port, pin)\`은 \`IDR\`의 \`pin\`번 비트가 1이면 \`true\`, 0이면 \`false\`를 반환합니다.

앞의 두 함수는 반환하는 값이 없습니다.

**입력과 결과의 예**

| 호출 | 결과 |
| --- | --- |
| \`gpio_set_mode(port, 5, 1)\` | \`MODER\`의 11번 비트는 0, 10번 비트는 1 |
| \`gpio_write(port, 5, true)\` | \`BSRR\`에 \`0x00000020\`을 씀(5번 비트가 1) |
| \`gpio_write(port, 5, false)\` | \`BSRR\`에 \`0x00200000\`을 씀(21번 비트가 1) |
| \`IDR\`이 \`0x2000\`일 때 \`gpio_read(port, 13)\` | \`true\`를 반환(13번 비트가 1) |

다음 표는 \`MODER\`가 \`0x000000FF\`일 때 \`gpio_set_mode(port, 3, 1)\`을 계산하는 순서입니다. 3번 핀의 자리는 7번과 6번 비트이고, 표에는 아래쪽 8비트만 표시했습니다.

| 순서 | 아래쪽 8비트 |
| --- | --- |
| 초깃값 | \`1111 1111\` |
| 7번과 6번 비트를 0으로 지움 | \`0011 1111\` |
| 6번 비트부터 \`mode\`의 2비트 \`01\`을 저장 | \`0111 1111\`(\`0x7F\`) |

브라우저에는 MCU가 없으므로, 레지스터 대신 메모리에 만든 구조체 변수의 주소를 전달합니다. 이 변수의 \`BSRR\`에 값을 써도 \`ODR\`은 바뀌지 않습니다. 그래서 채점은 \`BSRR\`에 쓴 값이 맞는지 확인합니다.

**코드에 나오는 표기**

| 표기 | 뜻 |
| --- | --- |
| \`port->MODER\` | \`port\`가 가리키는 구조체의 멤버 \`MODER\`입니다. |
| \`3u << 6\` | 부호 없는 정수 3(이진수 \`11\`)을 왼쪽으로 6비트 옮긴 값입니다. 7번과 6번 비트만 1입니다. |
| \`~x\` | \`x\`의 모든 비트를 뒤집은 값입니다. |
| \`high ? 1 : 2\` | \`high\`가 \`true\`이면 1, \`false\`이면 2가 되는 식입니다. |
| \`bool\` | \`true\`나 \`false\`를 저장하는 자료형입니다. \`printf\`의 \`%d\`로 출력하면 1이나 0이 나옵니다. |
| \`const GPIO_TypeDef *port\` | \`const\`가 있으면 이 포인터로 구조체를 읽을 수만 있고 바꿀 수는 없습니다. |
| \`{.IDR = 0x2000}\` | 구조체 변수를 만들 때 이름을 지정한 멤버에 그 값을 저장합니다. 지정하지 않은 멤버는 0이 됩니다. |
| \`0x%08X\` | \`printf\`에서 값을 16진수 여덟 자리로 출력합니다. 자릿수가 모자라면 앞을 0으로 채웁니다. |

시작 코드의 \`main\`은 세 함수를 호출하고 결과를 출력합니다. 출력에서 괄호 안의 수는 함수를 올바르게 완성했을 때 나오는 값입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    volatile uint32_t MODER;    // 0x00 핀의 모드(핀마다 2비트)
    volatile uint32_t OTYPER;   // 0x04
    volatile uint32_t OSPEEDR;  // 0x08
    volatile uint32_t PUPDR;    // 0x0C
    volatile uint32_t IDR;      // 0x10 핀의 입력 값
    volatile uint32_t ODR;      // 0x14 핀의 출력 값
    // 0x18 0~15번 비트에 1을 쓰면 HIGH, 16~31번 비트에 1을 쓰면 LOW
    volatile uint32_t BSRR;
} GPIO_TypeDef;

void gpio_set_mode(GPIO_TypeDef *port, uint32_t pin, uint32_t mode) {
    // TODO: MODER에서 이 핀의 2비트를 0으로 지운 뒤 그 자리에 mode를
    // 저장합니다. 다른 핀의 비트는 유지합니다.
}

void gpio_write(GPIO_TypeDef *port, uint32_t pin, bool high) {
    // TODO: high가 true이면 pin번 비트만, false이면 pin + 16번 비트만
    // 1인 값을 BSRR에 씁니다.
}

bool gpio_read(const GPIO_TypeDef *port, uint32_t pin) {
    // TODO: IDR의 pin번 비트가 1이면 true, 0이면 false를 반환합니다.
    return false;
}

int main(void) {
    GPIO_TypeDef fake = {.MODER = 0x000000FF, .IDR = 0x2000};
    gpio_set_mode(&fake, 3, 1);
    printf("MODER=0x%08X (0000007F)\n", fake.MODER);
    gpio_write(&fake, 5, true);
    printf("BSRR=0x%08X (00000020)\n", fake.BSRR);
    gpio_write(&fake, 5, false);
    printf("BSRR=0x%08X (00200000)\n", fake.BSRR);
    printf("13번 핀 입력: %d (1)\n", gpio_read(&fake, 13));
    return 0;
}
`,
    tests: c`
TEST("gpio_set_mode: 5번 핀을 출력(1)으로 바꾸면 MODER는 0x00000400입니다") {
    GPIO_TypeDef r = {0};
    gpio_set_mode(&r, 5, 1);
    CHECK_HEX(r.MODER, 0x00000400, "gpio_set_mode(port, 5, 1)을 호출한 뒤 MODER의 값(호출하기 전 0)");
}

TEST("gpio_set_mode: 이전 모드를 지우고, 다른 핀의 모드는 바꾸지 않습니다") {
    GPIO_TypeDef r = {.MODER = 0xFFFFFFFFu};
    gpio_set_mode(&r, 3, 1);
    CHECK_HEX(r.MODER, 0xFFFFFF7Fu, "gpio_set_mode(port, 3, 1)을 호출한 뒤 MODER의 값(호출하기 전 0xFFFFFFFF)");
    gpio_set_mode(&r, 0, 0);
    CHECK_HEX(r.MODER, 0xFFFFFF7Cu, "이어서 gpio_set_mode(port, 0, 0)을 호출한 뒤 MODER의 값(호출하기 전 0xFFFFFF7F)");
}

TEST("gpio_set_mode: 마지막 핀인 15번 핀을 아날로그(3)로 바꿉니다") {
    GPIO_TypeDef r = {.MODER = 0x00000001};
    gpio_set_mode(&r, 15, 3);
    CHECK_HEX(r.MODER, 0xC0000001u, "gpio_set_mode(port, 15, 3)을 호출한 뒤 MODER의 값(호출하기 전 0x00000001)");
}

TEST("gpio_write: HIGH는 pin번 비트에, LOW는 pin + 16번 비트에 1을 씁니다") {
    GPIO_TypeDef r = {0};
    gpio_write(&r, 5, true);
    CHECK_HEX(r.BSRR, 0x00000020, "gpio_write(port, 5, true)가 BSRR에 쓴 값");
    gpio_write(&r, 5, false);
    CHECK_HEX(r.BSRR, 0x00200000, "gpio_write(port, 5, false)가 BSRR에 쓴 값");
    gpio_write(&r, 15, false);
    CHECK_HEX(r.BSRR, 0x80000000u, "gpio_write(port, 15, false)가 BSRR에 쓴 값");
}

TEST("gpio_write: BSRR에만 쓰고 ODR은 바꾸지 않습니다") {
    GPIO_TypeDef r = {.ODR = 0x1234};
    gpio_write(&r, 0, true);
    CHECK_HEX(r.ODR, 0x1234, "gpio_write(port, 0, true)를 호출한 뒤 ODR의 값(호출하기 전 0x1234)");
    CHECK_HEX(r.BSRR, 0x00000001, "gpio_write(port, 0, true)가 BSRR에 쓴 값");
}

TEST("gpio_read: IDR의 pin번 비트가 1일 때만 true를 반환합니다") {
    GPIO_TypeDef r = {.IDR = 0x2000, .ODR = 0x1000};
    CHECK(gpio_read(&r, 13), "IDR이 0x2000이면 13번 비트가 1이므로 true를 반환해야 합니다.");
    CHECK(!gpio_read(&r, 12), "IDR이 0x2000이면 12번 비트가 0이므로 false를 반환해야 합니다. 입력은 ODR이 아니라 IDR에서 읽습니다.");
}
`,
    hints: [
      "`gpio_set_mode`부터 작성합니다. `3u`를 왼쪽으로 `pin * 2`비트 시프트하면 이 핀의 2비트만 1인 마스크가 됩니다. 마스크를 뒤집은 값과 AND해 이 핀의 2비트를 0으로 지웁니다. 그다음 `mode`를 같은 비트 수만큼 시프트해 OR합니다. 지우지 않고 OR만 하면 이전 모드의 1이 남습니다.",
      "`BSRR`은 0을 쓴 비트를 무시합니다. 그래서 이전 값을 읽지 않고 `=`로 비트 하나만 1인 값을 씁니다. 1을 쓸 비트 번호는 HIGH이면 `pin`, LOW이면 `pin + 16`입니다. `gpio_read`는 `IDR`을 오른쪽으로 `pin`비트 시프트한 뒤 `1u`와 AND합니다.",
      "`gpio_set_mode`는 두 줄로 작성합니다. 첫 줄은 `uint32_t shift = pin * 2;`입니다. 둘째 줄은 `port->MODER = (port->MODER & ~(3u << shift)) | (mode << shift);`입니다.\n\n`gpio_write`는 `port->BSRR = 1u << (high ? pin : pin + 16);`입니다. `gpio_read`는 `return (port->IDR >> pin) & 1u;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    volatile uint32_t MODER;    // 0x00 핀마다 2비트
    volatile uint32_t OTYPER;   // 0x04
    volatile uint32_t OSPEEDR;  // 0x08
    volatile uint32_t PUPDR;    // 0x0C
    volatile uint32_t IDR;      // 0x10 입력 값
    volatile uint32_t ODR;      // 0x14 출력 값
    volatile uint32_t BSRR;     // 0x18 아래 16비트 HIGH, 위 16비트 LOW
} GPIO_TypeDef;

void gpio_set_mode(GPIO_TypeDef *port, uint32_t pin, uint32_t mode) {
    uint32_t shift = pin * 2;
    port->MODER = (port->MODER & ~(3u << shift)) | (mode << shift);
}

void gpio_write(GPIO_TypeDef *port, uint32_t pin, bool high) {
    port->BSRR = 1u << (high ? pin : pin + 16);
}

bool gpio_read(const GPIO_TypeDef *port, uint32_t pin) {
    return (port->IDR >> pin) & 1u;
}

int main(void) {
    GPIO_TypeDef fake = {.MODER = 0x000000FF, .IDR = 0x2000};
    gpio_set_mode(&fake, 3, 1);
    printf("MODER=0x%08X (0000007F)\n", fake.MODER);
    gpio_write(&fake, 5, true);
    printf("BSRR=0x%08X (00000020)\n", fake.BSRR);
    gpio_write(&fake, 5, false);
    printf("BSRR=0x%08X (00200000)\n", fake.BSRR);
    printf("13번 핀 입력: %d (1)\n", gpio_read(&fake, 13));
    return 0;
}
`,
  },
]);
