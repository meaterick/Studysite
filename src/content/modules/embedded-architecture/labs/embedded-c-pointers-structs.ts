import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex3",
    lang: "c",
    title: "포인터로 호출한 쪽의 변수 바꾸기",
    prompt: md`
C 함수는 값의 복사본을 받습니다. 호출한 쪽의 변수를 바꾸려면 그 변수의 **주소**를 포인터로 받아야 합니다. 두 함수를 완성합니다.

1. \`swap_u16(a, b)\`: \`a\`와 \`b\`가 가리키는 두 값을 맞바꿉니다.
2. \`find_range(values, count, min, max)\`: 배열의 최솟값을 \`*min\`에, 최댓값을 \`*max\`에 쓰고 \`true\`를 돌려줍니다. \`count\`가 0이면 아무것도 쓰지 않고 \`false\`를 돌려줍니다.

\`find_range\`처럼 **성공했는지는 반환값으로, 결과는 포인터로** 돌려주는 함수를 펌웨어에서 자주 씁니다. 함수가 돌려줄 수 있는 값이 하나뿐이기 때문입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

void swap_u16(uint16_t *a, uint16_t *b) {
    // TODO: a와 b가 가리키는 두 값을 맞바꿉니다.
}

bool find_range(const uint16_t *values, size_t count, uint16_t *min, uint16_t *max) {
    // TODO: count가 0이면 false를 돌려주고, 아니면 최솟값과 최댓값을 *min과 *max에 씁니다.
    return false;
}

int main(void) {
    uint16_t low = 900, high = 100;
    swap_u16(&low, &high);
    printf("low=%u high=%u (100, 900)\n", low, high);

    uint16_t samples[] = {512, 498, 530, 505};
    uint16_t min = 0, max = 0;
    bool ok = find_range(samples, 4, &min, &max);
    printf("ok=%d min=%u max=%u (1, 498, 530)\n", ok, min, max);
    return 0;
}
`,
    tests: c`
TEST("swap_u16: 900과 100이 서로 바뀐다") {
    uint16_t a = 900, b = 100;
    swap_u16(&a, &b);
    CHECK_EQ(a, 100, "swap_u16(&a, &b) 뒤의 a(처음 900)");
    CHECK_EQ(b, 900, "swap_u16(&a, &b) 뒤의 b(처음 100)");
}

TEST("find_range: {512, 498, 530, 505}의 최솟값은 498, 최댓값은 530") {
    uint16_t v[] = {512, 498, 530, 505}, min = 1, max = 1;
    CHECK(find_range(v, 4, &min, &max), "값이 4개이므로 true를 돌려주어야 합니다.");
    CHECK_EQ(min, 498, "*min");
    CHECK_EQ(max, 530, "*max");
}

TEST("find_range: 값이 하나면 최솟값과 최댓값이 같다") {
    uint16_t v[] = {77}, min = 1, max = 1;
    CHECK(find_range(v, 1, &min, &max), "값이 1개이므로 true를 돌려주어야 합니다.");
    CHECK_EQ(min, 77, "*min");
    CHECK_EQ(max, 77, "*max");
}

TEST("find_range: count가 0이면 false를 돌려주고 *min과 *max를 바꾸지 않는다") {
    uint16_t v[] = {5}, min = 11, max = 22;
    CHECK(!find_range(v, 0, &min, &max), "count가 0이면 false를 돌려주어야 합니다.");
    CHECK_EQ(min, 11, "*min(처음 값 11)");
    CHECK_EQ(max, 22, "*max(처음 값 22)");
}
`,
    hints: [
      "`a`는 주소이고 `*a`가 그 주소에 있는 값입니다. 맞바꾸려면 한쪽 값을 덮어쓰기 전에 다른 변수에 잠시 담아 두어야 합니다.",
      "`find_range`에서는 `*min`과 `*max`에 첫 값 `values[0]`을 먼저 넣고, 나머지 값을 하나씩 비교해 바꿉니다. `count`가 0인지는 `values[0]`을 읽기 전에 확인합니다.",
      "`swap_u16`은 `uint16_t old = *a;`, `*a = *b;`, `*b = old;` 세 줄입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

void swap_u16(uint16_t *a, uint16_t *b) {
    uint16_t old = *a;
    *a = *b;
    *b = old;
}

bool find_range(const uint16_t *values, size_t count, uint16_t *min, uint16_t *max) {
    if (count == 0) {
        return false;
    }
    *min = values[0];
    *max = values[0];
    for (size_t i = 1; i < count; i++) {
        if (values[i] < *min) {
            *min = values[i];
        }
        if (values[i] > *max) {
            *max = values[i];
        }
    }
    return true;
}

int main(void) {
    uint16_t low = 900, high = 100;
    swap_u16(&low, &high);
    printf("low=%u high=%u (100, 900)\n", low, high);

    uint16_t samples[] = {512, 498, 530, 505};
    uint16_t min = 0, max = 0;
    bool ok = find_range(samples, 4, &min, &max);
    printf("ok=%d min=%u max=%u (1, 498, 530)\n", ok, min, max);
    return 0;
}
`,
  },
  {
    key: "ex4",
    lang: "c",
    title: "구조체 포인터로 외부 인터럽트 레지스터 설정하기",
    prompt: md`
STM32의 **EXTI**는 핀의 전압이 바뀌는 순간을 알아차려 인터럽트를 요청하는 주변장치입니다. 선(line) 번호 \`n\`은 각 레지스터의 \`n\`번 비트에 대응합니다.

| 레지스터 | 비트가 1일 때의 뜻 | 쓰는 방법 |
| --- | --- | --- |
| \`IMR\` | 이 선의 인터럽트를 켬 | 다른 비트를 그대로 두고 바꿈 |
| \`RTSR\` · \`FTSR\` | 상승 에지 · 하강 에지에서 요청함 | 다른 비트를 그대로 두고 바꿈 |
| \`PR\` | 요청이 보류 중임 | 1을 쓴 비트만 0으로 지워짐(W1C) |

1. \`exti_enable_rising(exti, line)\`: \`IMR\`과 \`RTSR\`의 \`line\`번 비트를 1로, \`FTSR\`의 \`line\`번 비트를 0으로 만듭니다.
2. \`exti_is_pending(exti, line)\`: \`PR\`의 \`line\`번 비트가 1이면 \`true\`를 돌려줍니다.
3. \`exti_clear_pending(exti, line)\`: \`line\`번 보류만 지웁니다.

브라우저에는 MCU가 없으므로 메모리에 만든 구조체 변수의 주소를 넘깁니다. 실제 펌웨어에서는 같은 함수에 \`(EXTI_TypeDef *)0x40013C00U\`를 넘깁니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    volatile uint32_t IMR;      // 0x00
    volatile uint32_t EMR;      // 0x04
    volatile uint32_t RTSR;     // 0x08
    volatile uint32_t FTSR;     // 0x0C
    volatile uint32_t SWIER;    // 0x10
    volatile uint32_t PR;       // 0x14
} EXTI_TypeDef;

void exti_enable_rising(EXTI_TypeDef *exti, uint32_t line) {
    // TODO: IMR과 RTSR의 비트는 1로, FTSR의 비트는 0으로 바꿉니다.
}

bool exti_is_pending(const EXTI_TypeDef *exti, uint32_t line) {
    // TODO: PR의 line번 비트를 확인합니다.
    return false;
}

void exti_clear_pending(EXTI_TypeDef *exti, uint32_t line) {
    // TODO: PR은 1을 쓴 비트가 지워집니다. line번 보류만 지웁니다.
}

int main(void) {
    EXTI_TypeDef fake = {.FTSR = 0x0F, .PR = 0x0A};      // 1번과 3번 선이 보류 중
    exti_enable_rising(&fake, 0);
    printf("IMR=0x%02X RTSR=0x%02X FTSR=0x%02X (01, 01, 0E)\n", fake.IMR, fake.RTSR, fake.FTSR);
    printf("1번 선 보류: %d (1)\n", exti_is_pending(&fake, 1));
    exti_clear_pending(&fake, 1);
    printf("PR에 쓴 값: 0x%02X (02)\n", fake.PR);
    return 0;
}
`,
    tests: c`
TEST("exti_enable_rising: IMR과 RTSR의 비트를 켜고 FTSR의 비트를 끈다") {
    EXTI_TypeDef r = {.FTSR = 0xFF};
    exti_enable_rising(&r, 3);
    CHECK_HEX(r.IMR, 0x08, "exti_enable_rising(exti, 3) 뒤의 IMR");
    CHECK_HEX(r.RTSR, 0x08, "exti_enable_rising(exti, 3) 뒤의 RTSR");
    CHECK_HEX(r.FTSR, 0xF7, "exti_enable_rising(exti, 3) 뒤의 FTSR(처음 0xFF)");
}

TEST("exti_enable_rising: 다른 선의 설정은 그대로 둔다") {
    EXTI_TypeDef r = {.IMR = 0x30, .RTSR = 0x10, .FTSR = 0x20};
    exti_enable_rising(&r, 0);
    CHECK_HEX(r.IMR, 0x31, "exti_enable_rising(exti, 0) 뒤의 IMR(처음 0x30)");
    CHECK_HEX(r.RTSR, 0x11, "exti_enable_rising(exti, 0) 뒤의 RTSR(처음 0x10)");
    CHECK_HEX(r.FTSR, 0x20, "exti_enable_rising(exti, 0) 뒤의 FTSR(처음 0x20)");
}

TEST("exti_enable_rising: 31번 선도 설정한다") {
    EXTI_TypeDef r = {0};
    exti_enable_rising(&r, 31);
    CHECK_HEX(r.IMR, 0x80000000u, "exti_enable_rising(exti, 31) 뒤의 IMR");
}

TEST("exti_is_pending: PR의 해당 비트가 1일 때만 true") {
    EXTI_TypeDef r = {.PR = 0x0A};
    CHECK(exti_is_pending(&r, 1), "PR이 0x0A이면 1번 선은 보류 중(true)입니다.");
    CHECK(exti_is_pending(&r, 3), "PR이 0x0A이면 3번 선은 보류 중(true)입니다.");
    CHECK(!exti_is_pending(&r, 0), "PR이 0x0A이면 0번 선은 보류 중이 아닙니다(false).");
}

TEST("exti_clear_pending: PR에 해당 비트만 1인 값을 쓴다") {
    EXTI_TypeDef r = {.PR = 0x0A};
    exti_clear_pending(&r, 1);
    CHECK_HEX(r.PR, 0x02, "PR이 0x0A일 때 exti_clear_pending(exti, 1)이 PR에 쓴 값");
}
`,
    hints: [
      "`1u << line`은 `line`번 비트만 1인 값입니다. 비트를 1로 만들 때는 OR, 0으로 만들 때는 이 값을 뒤집은 것과 AND를 합니다.",
      "`PR`에 `|=`를 쓰면 이미 1이던 다른 비트도 1로 다시 써져 함께 지워집니다. 읽지 말고 `=`로 필요한 비트만 씁니다.",
      "`exti->IMR |= 1u << line;`, `exti->FTSR &= ~(1u << line);`, `exti->PR = 1u << line;`처럼 씁니다. 보류 확인은 `(exti->PR & (1u << line)) != 0`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    volatile uint32_t IMR;      // 0x00
    volatile uint32_t EMR;      // 0x04
    volatile uint32_t RTSR;     // 0x08
    volatile uint32_t FTSR;     // 0x0C
    volatile uint32_t SWIER;    // 0x10
    volatile uint32_t PR;       // 0x14
} EXTI_TypeDef;

void exti_enable_rising(EXTI_TypeDef *exti, uint32_t line) {
    uint32_t bit = 1u << line;
    exti->IMR |= bit;
    exti->RTSR |= bit;
    exti->FTSR &= ~bit;
}

bool exti_is_pending(const EXTI_TypeDef *exti, uint32_t line) {
    return (exti->PR & (1u << line)) != 0;
}

void exti_clear_pending(EXTI_TypeDef *exti, uint32_t line) {
    exti->PR = 1u << line;      // |=를 쓰면 다른 보류까지 지워진다
}

int main(void) {
    EXTI_TypeDef fake = {.FTSR = 0x0F, .PR = 0x0A};      // 1번과 3번 선이 보류 중
    exti_enable_rising(&fake, 0);
    printf("IMR=0x%02X RTSR=0x%02X FTSR=0x%02X (01, 01, 0E)\n", fake.IMR, fake.RTSR, fake.FTSR);
    printf("1번 선 보류: %d (1)\n", exti_is_pending(&fake, 1));
    exti_clear_pending(&fake, 1);
    printf("PR에 쓴 값: 0x%02X (02)\n", fake.PR);
    return 0;
}
`,
  },
  {
    key: "ex1",
    optional: true,
    title: "구조체 레지스터 오프셋과 리틀 엔디언 포인터 접근",
    prompt: md`

32비트 주변장치 레지스터 구조체(\`uint32_t\` 필드들이 순서대로 4바이트 간격 배치)와 바이트 주소 지정 RAM(\`bytearray\`)을 시뮬레이션하는 세 함수를 작성합니다.

1. \`reg_address(base_addr, fields, target_field)\`: \`fields\`(레지스터 이름 리스트, 각 4바이트 \`uint32_t\`)에서 \`target_field\`의 실제 메모리 주소(\`base_addr + index * 4\`)를 돌려줍니다.
2. \`write_u32_le(ram, offset, value)\`: \`ram\`(\`bytearray\`)의 \`offset\`부터 4바이트에 부호 없는 32비트 정수 \`value\`를 **리틀 엔디언**으로 씁니다.
3. \`read_u32_le(ram, offset)\`: \`ram\`의 \`offset\`부터 4바이트를 리틀 엔디언 부호 없는 32비트 정수로 읽어 돌려줍니다.
`,
    starter: py`
def reg_address(base_addr, fields, target_field):
    """32비트 레지스터 구조체에서 target_field의 메모리 주소를 계산한다."""
    # TODO: fields.index(target_field)에 4를 곱해 base_addr에 더합니다.
    return 0

def write_u32_le(ram, offset, value):
    """ram[offset:offset+4]에 32비트 정수를 리틀 엔디언으로 기록한다."""
    # TODO: 최하위 바이트부터 4바이트를 ram에 기록합니다.
    pass

def read_u32_le(ram, offset):
    """ram[offset:offset+4]에서 32비트 정수를 리틀 엔디언으로 읽는다."""
    # TODO: 4바이트를 리틀 엔디언 정수로 합쳐 돌려줍니다.
    return 0

gpio_fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
print(hex(reg_address(0x40020000, gpio_fields, "ODR")))

ram = bytearray(16)
write_u32_le(ram, 4, 0x12345678)
print([hex(b) for b in ram[4:8]], hex(read_u32_le(ram, 4)))
`,
    tests: py`
@test("reg_address: GPIOA->ODR 오프셋 0x14, BSRR 오프셋 0x18 계산")
def _():
    fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
    assert reg_address(0x40020000, fields, "MODER") == 0x40020000
    assert reg_address(0x40020000, fields, "ODR") == 0x40020014
    assert reg_address(0x40020000, fields, "BSRR") == 0x40020018

@test("write_u32_le / read_u32_le: 리틀 엔디언 바이트 배치 및 왕복 복원")
def _():
    ram = bytearray(12)
    write_u32_le(ram, 4, 0x12345678)
    assert list(ram[4:8]) == [0x78, 0x56, 0x34, 0x12]
    assert read_u32_le(ram, 4) == 0x12345678
    write_u32_le(ram, 0, 0xA0B0C0D0)
    assert read_u32_le(ram, 0) == 0xA0B0C0D0
`,
    hints: [
      "`reg_address`는 `base_addr + fields.index(target_field) * 4`입니다.",
      "`write_u32_le`는 `for i in range(4): ram[offset + i] = (value >> (8 * i)) & 0xFF`로 최하위 바이트부터 채웁니다.",
      "`read_u32_le`는 `sum(ram[offset + i] << (8 * i) for i in range(4))`로 4바이트를 합칩니다.",
    ],
    solution: py`
def reg_address(base_addr, fields, target_field):
    """32비트 레지스터 구조체에서 target_field의 메모리 주소를 계산한다."""
    return base_addr + fields.index(target_field) * 4

def write_u32_le(ram, offset, value):
    """ram[offset:offset+4]에 32비트 정수를 리틀 엔디언으로 기록한다."""
    for i in range(4):
        ram[offset + i] = (value >> (8 * i)) & 0xFF

def read_u32_le(ram, offset):
    """ram[offset:offset+4]에서 32비트 정수를 리틀 엔디언으로 읽는다."""
    return sum(ram[offset + i] << (8 * i) for i in range(4))

gpio_fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
print(hex(reg_address(0x40020000, gpio_fields, "ODR")))

ram = bytearray(16)
write_u32_le(ram, 4, 0x12345678)
print([hex(b) for b in ram[4:8]], hex(read_u32_le(ram, 4)))
`,
  },
  {
    key: "ex2",
    optional: true,
    title: "일반 제어 레지스터 RMW와 W1C(Write-1-to-Clear) 플래그 해제 비교",
    prompt: md`

하드웨어 레지스터에는 쓰기 규칙이 다른 두 종류가 있습니다.

1. \`set_bitfield(reg, shift, width, value)\`: 일반 제어 레지스터에서 \`shift\` 위치부터 \`width\`비트 구간만 0으로 지운 뒤 \`value\`를 기록한 32비트 결과를 돌려줍니다.
2. \`w1c_write(pending_flags, write_mask)\`: **Write-1-to-Clear(W1C)** 인터럽트 보류 레지스터에 \`write_mask\`를 썼을 때 남는 보류 플래그(\`pending_flags & ~write_mask\`)를 돌려줍니다.
   - 예: \`pending_flags = 0b1010\`(1번·3번 보류)일 때 \`1 << 1\`만 쓰면 1번만 해제되어 \`0b1000\`이 남습니다. 반면 실수로 \`pending_flags | (1 << 1)\`을 쓰면 3번까지 함께 지워지는 버그가 납니다.
`,
    starter: py`
def set_bitfield(reg, shift, width, value):
    """일반 레지스터의 [shift + width - 1 : shift] 비트 필드만 value로 교체한다."""
    # TODO: width비트 마스크를 만들어 지우고 새 값을 시프트해 OR합니다.
    return 0

def w1c_write(pending_flags, write_mask):
    """W1C 레지스터에 write_mask를 기록한 뒤 남아 있는 보류 플래그를 반환한다."""
    # TODO: 1이 쓰인 비트만 0으로 해제합니다.
    return 0

print(hex(set_bitfield(0x0000_00F0, 4, 2, 0b10)))
print(bin(w1c_write(0b1010, 1 << 1)))
print(bin(w1c_write(0b1010, 0b1010 | (1 << 1))))
`,
    tests: py`
@test("set_bitfield: 대상 비트 필드만 교체하고 주변 비트 보존")
def _():
    assert set_bitfield(0xFF, 4, 2, 0b10) == 0xEF
    assert set_bitfield(0x00, 8, 4, 0xA) == 0x0A00

@test("w1c_write: 단일 비트 쓰기는 다른 보류 비트를 보존, |= 패턴은 함께 지움")
def _():
    assert w1c_write(0b1010, 1 << 1) == 0b1000
    assert w1c_write(0b1010, 0b1010 | (1 << 1)) == 0b0000
`,
    hints: [
      "`mask = ((1 << width) - 1) << shift`로 `width`비트 마스크를 만듭니다.",
      "`set_bitfield`는 `(reg & ~mask) | ((value << shift) & mask)`, `w1c_write`는 `pending_flags & ~write_mask`입니다.",
    ],
    solution: py`
def set_bitfield(reg, shift, width, value):
    """일반 레지스터의 [shift + width - 1 : shift] 비트 필드만 value로 교체한다."""
    mask = ((1 << width) - 1) << shift
    return (reg & ~mask) | ((value << shift) & mask)

def w1c_write(pending_flags, write_mask):
    """W1C 레지스터에 write_mask를 기록한 뒤 남아 있는 보류 플래그를 반환한다."""
    return pending_flags & ~write_mask

print(hex(set_bitfield(0x0000_00F0, 4, 2, 0b10)))
print(bin(w1c_write(0b1010, 1 << 1)))
print(bin(w1c_write(0b1010, 0b1010 | (1 << 1))))
`,
  },
]);
