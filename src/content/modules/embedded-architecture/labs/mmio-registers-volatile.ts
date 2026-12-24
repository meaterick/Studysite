import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "GPIO 드라이버: 모드 설정, 출력, 입력",
    prompt: md`
핀 하나를 다루는 함수 세 개로 작은 GPIO 드라이버를 만듭니다. 핀 번호 \`pin\`은 0~15입니다.

1. \`gpio_set_mode(port, pin, mode)\`: \`MODER\`는 핀마다 **2비트**를 씁니다. \`pin\`번 핀의 자리는 \`pin * 2\`번 비트부터입니다. 그 2비트만 \`mode\`(0 입력, 1 출력, 2 대체 기능, 3 아날로그)로 바꿉니다.
2. \`gpio_write(port, pin, high)\`: \`BSRR\`에 **한 번만** 써서 핀 하나를 바꿉니다. 아래쪽 16비트에 1을 쓰면 그 핀이 HIGH, 위쪽 16비트에 1을 쓰면 LOW가 됩니다. \`ODR\`는 건드리지 않습니다.
3. \`gpio_read(port, pin)\`: \`IDR\`의 \`pin\`번 비트가 1이면 \`true\`를 돌려줍니다.

| 호출 | 바뀌는 레지스터 |
| --- | --- |
| \`gpio_set_mode(port, 5, 1)\` | \`MODER\`의 11~10번 비트가 \`01\` |
| \`gpio_write(port, 5, true)\` | \`BSRR = 0x00000020\` |
| \`gpio_write(port, 5, false)\` | \`BSRR = 0x00200000\` |
`,
    starter: c`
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
    // TODO: 이 핀의 2비트를 지운 뒤 mode를 넣습니다. 다른 핀의 비트는 그대로 둡니다.
}

void gpio_write(GPIO_TypeDef *port, uint32_t pin, bool high) {
    // TODO: high에 따라 BSRR의 아래쪽 또는 위쪽 16비트에 1을 하나만 씁니다.
}

bool gpio_read(const GPIO_TypeDef *port, uint32_t pin) {
    // TODO: IDR에서 이 핀의 비트를 확인합니다.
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
TEST("gpio_set_mode: 5번 핀을 출력(1)으로 바꾸면 MODER는 0x00000400") {
    GPIO_TypeDef r = {0};
    gpio_set_mode(&r, 5, 1);
    CHECK_HEX(r.MODER, 0x00000400, "gpio_set_mode(port, 5, 1) 뒤의 MODER(처음 0)");
}

TEST("gpio_set_mode: 이전 모드를 지우고, 다른 핀은 그대로 둔다") {
    GPIO_TypeDef r = {.MODER = 0xFFFFFFFFu};
    gpio_set_mode(&r, 3, 1);
    CHECK_HEX(r.MODER, 0xFFFFFF7Fu, "gpio_set_mode(port, 3, 1) 뒤의 MODER(처음 0xFFFFFFFF)");
    gpio_set_mode(&r, 0, 0);
    CHECK_HEX(r.MODER, 0xFFFFFF7Cu, "이어서 gpio_set_mode(port, 0, 0) 뒤의 MODER");
}

TEST("gpio_set_mode: 15번 핀도 아날로그(3)로 바꾼다") {
    GPIO_TypeDef r = {.MODER = 0x00000001};
    gpio_set_mode(&r, 15, 3);
    CHECK_HEX(r.MODER, 0xC0000001u, "gpio_set_mode(port, 15, 3) 뒤의 MODER(처음 0x00000001)");
}

TEST("gpio_write: HIGH는 아래쪽, LOW는 위쪽 16비트에 1을 쓴다") {
    GPIO_TypeDef r = {0};
    gpio_write(&r, 5, true);
    CHECK_HEX(r.BSRR, 0x00000020, "gpio_write(port, 5, true)가 BSRR에 쓴 값");
    gpio_write(&r, 5, false);
    CHECK_HEX(r.BSRR, 0x00200000, "gpio_write(port, 5, false)가 BSRR에 쓴 값");
    gpio_write(&r, 15, false);
    CHECK_HEX(r.BSRR, 0x80000000u, "gpio_write(port, 15, false)가 BSRR에 쓴 값");
}

TEST("gpio_write: ODR를 읽거나 바꾸지 않는다") {
    GPIO_TypeDef r = {.ODR = 0x1234};
    gpio_write(&r, 0, true);
    CHECK_HEX(r.ODR, 0x1234, "gpio_write(port, 0, true) 뒤의 ODR(처음 0x1234)");
    CHECK_HEX(r.BSRR, 0x00000001, "gpio_write(port, 0, true)가 BSRR에 쓴 값");
}

TEST("gpio_read: IDR의 해당 비트가 1일 때만 true") {
    GPIO_TypeDef r = {.IDR = 0x2000, .ODR = 0x1000};
    CHECK(gpio_read(&r, 13), "IDR이 0x2000이면 13번 핀은 HIGH(true)입니다.");
    CHECK(!gpio_read(&r, 12), "IDR이 0x2000이면 12번 핀은 LOW(false)입니다. 입력은 ODR가 아니라 IDR에서 읽습니다.");
}
`,
    hints: [
      "2비트를 모두 고르는 마스크는 `3u`를 `pin * 2`칸 시프트해 만듭니다. 먼저 그 자리를 0으로 지우고, 같은 칸만큼 시프트한 `mode`를 OR합니다. 지우지 않고 OR만 하면 이전 모드의 비트가 남습니다.",
      "`BSRR`은 0을 쓴 비트를 무시하므로 이전 값을 읽을 필요가 없습니다. LOW로 만들 때는 비트 번호가 `pin + 16`입니다.",
      "`port->MODER = (port->MODER & ~(3u << (pin * 2))) | (mode << (pin * 2));`, `port->BSRR = 1u << (high ? pin : pin + 16);`입니다.",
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
