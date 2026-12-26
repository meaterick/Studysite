import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex3",
    lang: "c",
    title: "포인터를 전달받아 호출한 쪽의 변수를 바꾸는 함수",
    prompt: md`
두 변수의 값을 맞바꾸는 함수와, 배열에서 최솟값과 최댓값을 함께 찾는 함수를 완성합니다.

C에서 함수를 호출하면 함수는 전달된 값의 **복사본**을 받습니다. 복사본을 바꾸어도 호출한 쪽의 변수는 그대로입니다. 호출한 쪽의 변수를 바꾸려면 그 변수의 주소를 전달해야 합니다. 예를 들어 \`swap_u16(&low, &high)\`로 호출하면 함수 안의 \`a\`에는 \`low\`의 주소가 저장되고, \`*a\`로 \`low\`의 값을 읽고 쓸 수 있습니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`swap_u16(a, b)\` | 값을 맞바꿀 두 변수의 주소 \`a\`, \`b\` | 없음 |
| \`find_range(values, count, min, max)\` | 배열 \`values\`, 원소의 개수 \`count\`, 결과를 저장할 두 변수의 주소 \`min\`, \`max\` | 결과를 저장했으면 \`true\`, 저장하지 않았으면 \`false\` |

**규칙**

1. \`swap_u16\`은 \`a\`가 가리키는 변수의 값과 \`b\`가 가리키는 변수의 값을 맞바꿉니다.
2. \`find_range\`는 \`count\`가 0이면 \`*min\`과 \`*max\`에 아무것도 저장하지 않고 \`false\`를 반환합니다.
3. \`count\`가 1 이상이면 배열의 최솟값을 \`*min\`에, 최댓값을 \`*max\`에 저장하고 \`true\`를 반환합니다.

C 함수가 \`return\`으로 반환할 수 있는 값은 하나입니다. 그래서 \`find_range\`는 성공했는지를 반환값으로 알리고, 두 결과는 전달받은 주소에 저장합니다. 펌웨어에서 자주 쓰는 방식입니다.

**입력과 결과의 예**

| 호출하기 전 | 호출 | 호출한 뒤 |
| --- | --- | --- |
| \`low\`는 900, \`high\`는 100 | \`swap_u16(&low, &high)\` | \`low\`는 100, \`high\`는 900 |
| \`samples\`는 \`{512, 498, 530, 505}\` | \`find_range(samples, 4, &min, &max)\` | \`true\`를 반환, \`min\`은 498, \`max\`는 530 |

**코드에 나오는 표기**

| 표기 | 뜻 |
| --- | --- |
| \`uint16_t low = 900, high = 100;\` | 자료형이 같은 변수 두 개를 한 번에 만듭니다. |
| \`bool\` | \`true\`(참)나 \`false\`(거짓)를 저장하는 자료형입니다. \`printf\`의 \`%d\`로 출력하면 1이나 0이 나옵니다. |
| \`size_t\` | 개수나 크기를 저장하는 부호 없는 정수 자료형입니다. |
| \`uint16_t samples[] = {512, 498};\` | 자료형이 같은 값을 메모리에 이어서 저장하는 배열을 만듭니다. 함수에 \`samples\`를 전달하면 첫 원소의 주소가 전달되므로 \`&\`를 붙이지 않습니다. |
| \`values[i]\` | 배열 \`values\`의 \`i\`번 원소입니다. 번호는 0부터 시작하므로 \`values[0]\`이 첫 원소입니다. |
| \`const uint16_t *values\` | 배열의 첫 원소를 가리키는 포인터입니다. \`const\`가 있으면 이 포인터로 값을 읽을 수만 있고 바꿀 수는 없습니다. |
| \`if (count == 0) { … }\` | \`count\`가 0과 같을 때만 중괄호 안의 코드를 실행합니다. |
| \`for (size_t i = 0; i < 3; i++) { … }\` | \`i\`가 0, 1, 2일 때 중괄호 안의 코드를 한 번씩 실행합니다. \`i++\`는 \`i\`를 1 늘립니다. |
| \`printf("low=%u\n", low);\` | 큰따옴표 안의 문자열을 출력합니다. \`%u\` 자리에는 부호 없는 정수 \`low\`의 값이 나오고, \`\n\`에서 줄이 바뀝니다. |

\`main\`은 프로그램을 시작할 때 실행되는 함수입니다. 시작 코드의 \`main\`은 두 함수를 호출하고 결과를 출력합니다. 출력에서 괄호 안의 수는 함수를 올바르게 완성했을 때 나오는 값입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

void swap_u16(uint16_t *a, uint16_t *b) {
    // TODO: a가 가리키는 변수의 값과 b가 가리키는 변수의 값을 맞바꿉니다.
}

bool find_range(const uint16_t *values, size_t count, uint16_t *min, uint16_t *max) {
    // TODO: count가 0이면 false를 반환합니다.
    // TODO: 0이 아니면 최솟값을 *min에, 최댓값을 *max에
    // 저장하고 true를 반환합니다.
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
TEST("swap_u16: 900과 100을 맞바꿉니다") {
    uint16_t a = 900, b = 100;
    swap_u16(&a, &b);
    CHECK_EQ(a, 100, "swap_u16(&a, &b)를 호출한 뒤 a의 값(호출하기 전 900)");
    CHECK_EQ(b, 900, "swap_u16(&a, &b)를 호출한 뒤 b의 값(호출하기 전 100)");
}

TEST("find_range: {512, 498, 530, 505}의 최솟값은 498, 최댓값은 530입니다") {
    uint16_t v[] = {512, 498, 530, 505}, min = 1, max = 1;
    CHECK(find_range(v, 4, &min, &max), "원소가 4개이므로 true를 반환해야 합니다.");
    CHECK_EQ(min, 498, "*min에 저장한 최솟값");
    CHECK_EQ(max, 530, "*max에 저장한 최댓값");
}

TEST("find_range: 원소가 1개이면 최솟값과 최댓값이 같습니다") {
    uint16_t v[] = {77}, min = 1, max = 1;
    CHECK(find_range(v, 1, &min, &max), "원소가 1개이므로 true를 반환해야 합니다.");
    CHECK_EQ(min, 77, "원소가 77 하나일 때 *min에 저장한 값");
    CHECK_EQ(max, 77, "원소가 77 하나일 때 *max에 저장한 값");
}

TEST("find_range: count가 0이면 false를 반환하고 *min과 *max를 바꾸지 않습니다") {
    uint16_t v[] = {5}, min = 11, max = 22;
    CHECK(!find_range(v, 0, &min, &max), "count가 0이면 false를 반환해야 합니다.");
    CHECK_EQ(min, 11, "count가 0일 때 *min의 값(호출하기 전 11)");
    CHECK_EQ(max, 22, "count가 0일 때 *max의 값(호출하기 전 22)");
}
`,
    hints: [
      "`swap_u16`부터 작성합니다. `a`는 주소이고, `*a`는 그 주소에 저장된 값입니다. `*a = *b;`를 먼저 실행하면 `*a`에 있던 값이 없어집니다. 그래서 덮어쓰기 전에 `*a`의 값을 새 변수에 저장해 둡니다.",
      "`find_range`는 `count`가 0인지 먼저 확인합니다. 원소가 없으면 `values[0]`을 읽을 수 없기 때문입니다. 0이 아니면 `*min`과 `*max`에 첫 원소 `values[0]`을 저장합니다. 그다음 나머지 원소를 하나씩 비교해, `*min`보다 작으면 `*min`을, `*max`보다 크면 `*max`를 바꿉니다.",
      "`swap_u16`은 `uint16_t old = *a;`, `*a = *b;`, `*b = old;` 세 줄입니다. `find_range`의 반복문은 `for (size_t i = 1; i < count; i++)`로 시작합니다. 반복문 안에서는 `if (values[i] < *min) { *min = values[i]; }`처럼 비교합니다. 최댓값도 같은 방법으로 비교하고, 반복이 끝나면 `return true;`를 실행합니다.",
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
버튼이 눌린 순간을 놓치지 않으려면, 핀의 전압이 바뀔 때 하드웨어가 CPU에 알려야 합니다. 이 실습에서는 그 하드웨어의 레지스터를 설정하고 확인하는 함수 세 개를 완성합니다.

먼저 필요한 용어입니다.

- **인터럽트(interrupt)**: CPU가 실행하던 코드를 잠시 멈추고, 미리 정한 함수를 먼저 실행하게 하는 요청입니다.
- **EXTI(External Interrupt)**: STM32에서 핀의 전압이 바뀌는 순간을 감지해 인터럽트를 요청하는 주변장치입니다.
- **선(line)**: EXTI가 감지하는 입력 신호 하나입니다. 0번 선, 1번 선처럼 번호로 구분합니다. 각 레지스터의 \`n\`번 비트가 \`n\`번 선에 대응합니다.
- **상승 에지(rising edge)**: 전압이 LOW에서 HIGH로 바뀌는 순간입니다. 반대로 HIGH에서 LOW로 바뀌는 순간은 **하강 에지(falling edge)**입니다.
- **보류(pending)**: 인터럽트 요청이 발생했고, 아직 그 표시를 지우지 않은 상태입니다.

다음 표는 레지스터마다 비트 1의 뜻과 쓰는 방법이 어떻게 다른지 비교합니다. 구조체에 있는 \`EMR\`과 \`SWIER\`는 이 실습에서 쓰지 않습니다.

| 레지스터 | 비트가 1일 때의 뜻 | 쓰는 방법 |
| --- | --- | --- |
| \`IMR\` | 이 선의 인터럽트 요청을 허용함 | 다른 비트를 유지하고 해당 비트만 바꿈 |
| \`RTSR\` | 상승 에지에서 요청함 | 다른 비트를 유지하고 해당 비트만 바꿈 |
| \`FTSR\` | 하강 에지에서 요청함 | 다른 비트를 유지하고 해당 비트만 바꿈 |
| \`PR\` | 이 선의 요청이 보류 중임 | 1을 쓴 비트만 0으로 지워짐(W1C). 0을 쓴 비트는 바뀌지 않음 |

**전달받는 값**: \`exti\`는 레지스터 구조체의 주소이고, \`line\`은 선 번호(0~31)입니다.

**규칙**

1. \`exti_enable_rising(exti, line)\`은 \`IMR\`과 \`RTSR\`의 \`line\`번 비트를 1로, \`FTSR\`의 \`line\`번 비트를 0으로 바꿉니다. 다른 비트는 유지합니다. 반환하는 값은 없습니다.
2. \`exti_is_pending(exti, line)\`은 \`PR\`의 \`line\`번 비트가 1이면 \`true\`, 0이면 \`false\`를 반환합니다.
3. \`exti_clear_pending(exti, line)\`은 \`line\`번 선의 보류만 지웁니다. 다른 선의 보류는 지우지 않습니다. 반환하는 값은 없습니다.

**입력과 결과의 예**

| 호출하기 전 | 호출 | 결과 |
| --- | --- | --- |
| \`IMR\`·\`RTSR\`은 \`0x00\`, \`FTSR\`은 \`0x0F\` | \`exti_enable_rising(exti, 0)\` | \`IMR\`·\`RTSR\`은 \`0x01\`, \`FTSR\`은 \`0x0E\` |
| \`PR\`은 \`0x0A\`(1번, 3번 비트가 1) | \`exti_is_pending(exti, 1)\` | \`true\`를 반환 |
| \`PR\`은 \`0x0A\` | \`exti_clear_pending(exti, 1)\` | \`PR\`에 \`0x02\`를 씀 |

브라우저에는 MCU가 없으므로, 레지스터 대신 메모리에 만든 구조체 변수의 주소를 전달합니다. 이 변수는 W1C로 동작하지 않고 쓴 값을 그대로 저장합니다. 그래서 채점은 \`PR\`에 **쓴 값**이 맞는지 확인합니다. 실제 하드웨어에서는 \`0x0A\`인 \`PR\`에 \`0x02\`를 쓰면 1번 비트만 지워져 \`0x08\`이 됩니다. 실제 펌웨어에서는 같은 함수에 \`(EXTI_TypeDef *)0x40013C00U\`를 전달합니다.

**코드에 나오는 표기**

| 표기 | 뜻 |
| --- | --- |
| \`1u << line\` | 부호 없는 정수 1을 왼쪽으로 \`line\`비트 옮긴 값입니다. \`line\`이 3이면 \`0x08\`입니다. |
| \`~bit\` | \`bit\`의 모든 비트를 뒤집은 값입니다. |
| \`x &= y\` | \`x = x & y\`를 줄여 쓴 것입니다. |
| \`x != 0\` | \`x\`가 0이 아니면 \`true\`, 0이면 \`false\`입니다. |
| \`volatile\` | 컴파일러가 이 변수를 읽고 쓰는 동작을 생략하지 못하게 합니다. [[lesson:mmio-registers-volatile]]에서 자세히 배웁니다. |
| \`const EXTI_TypeDef *exti\` | \`const\`가 있으면 이 포인터로 구조체를 읽을 수만 있고 바꿀 수는 없습니다. |
| \`{.FTSR = 0x0F, .PR = 0x0A}\` | 구조체 변수를 만들 때 이름을 지정한 멤버에 그 값을 저장합니다. 지정하지 않은 멤버는 0이 됩니다. |
| \`0x%02X\` | \`printf\`에서 값을 16진수 두 자리로 출력합니다. 한 자리이면 앞에 0을 붙입니다. |

시작 코드의 \`main\`은 세 함수를 호출하고 결과를 출력합니다. 출력에서 괄호 안의 수는 함수를 올바르게 완성했을 때 나오는 값입니다.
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
    // TODO: IMR과 RTSR의 line번 비트를 1로, FTSR의 line번 비트를 0으로
    // 바꿉니다. 다른 비트는 유지합니다.
}

bool exti_is_pending(const EXTI_TypeDef *exti, uint32_t line) {
    // TODO: PR의 line번 비트가 1이면 true, 0이면 false를 반환합니다.
    return false;
}

void exti_clear_pending(EXTI_TypeDef *exti, uint32_t line) {
    // TODO: PR은 1을 쓴 비트가 0으로 지워집니다. line번 비트만
    // 1인 값을 PR에 씁니다.
}

int main(void) {
    // 1번과 3번 선이 보류 중
    EXTI_TypeDef fake = {.FTSR = 0x0F, .PR = 0x0A};
    exti_enable_rising(&fake, 0);
    printf("IMR=0x%02X RTSR=0x%02X FTSR=0x%02X (01, 01, 0E)\n", fake.IMR, fake.RTSR, fake.FTSR);
    printf("1번 선 보류: %d (1)\n", exti_is_pending(&fake, 1));
    exti_clear_pending(&fake, 1);
    printf("PR에 쓴 값: 0x%02X (02)\n", fake.PR);
    return 0;
}
`,
    tests: c`
TEST("exti_enable_rising: IMR과 RTSR의 비트를 1로, FTSR의 비트를 0으로 바꿉니다") {
    EXTI_TypeDef r = {.FTSR = 0xFF};
    exti_enable_rising(&r, 3);
    CHECK_HEX(r.IMR, 0x08, "exti_enable_rising(exti, 3)을 호출한 뒤 IMR의 값(호출하기 전 0x00)");
    CHECK_HEX(r.RTSR, 0x08, "exti_enable_rising(exti, 3)을 호출한 뒤 RTSR의 값(호출하기 전 0x00)");
    CHECK_HEX(r.FTSR, 0xF7, "exti_enable_rising(exti, 3)을 호출한 뒤 FTSR의 값(호출하기 전 0xFF)");
}

TEST("exti_enable_rising: 다른 선의 설정은 바꾸지 않습니다") {
    EXTI_TypeDef r = {.IMR = 0x30, .RTSR = 0x10, .FTSR = 0x20};
    exti_enable_rising(&r, 0);
    CHECK_HEX(r.IMR, 0x31, "exti_enable_rising(exti, 0)을 호출한 뒤 IMR의 값(호출하기 전 0x30)");
    CHECK_HEX(r.RTSR, 0x11, "exti_enable_rising(exti, 0)을 호출한 뒤 RTSR의 값(호출하기 전 0x10)");
    CHECK_HEX(r.FTSR, 0x20, "exti_enable_rising(exti, 0)을 호출한 뒤 FTSR의 값(호출하기 전 0x20)");
}

TEST("exti_enable_rising: 가장 높은 31번 비트도 설정합니다") {
    EXTI_TypeDef r = {0};
    exti_enable_rising(&r, 31);
    CHECK_HEX(r.IMR, 0x80000000u, "exti_enable_rising(exti, 31)을 호출한 뒤 IMR의 값(호출하기 전 0x00)");
}

TEST("exti_is_pending: PR의 line번 비트가 1일 때만 true를 반환합니다") {
    EXTI_TypeDef r = {.PR = 0x0A};
    CHECK(exti_is_pending(&r, 1), "PR이 0x0A이면 1번 비트가 1이므로 true를 반환해야 합니다.");
    CHECK(exti_is_pending(&r, 3), "PR이 0x0A이면 3번 비트가 1이므로 true를 반환해야 합니다.");
    CHECK(!exti_is_pending(&r, 0), "PR이 0x0A이면 0번 비트가 0이므로 false를 반환해야 합니다.");
}

TEST("exti_clear_pending: PR에 line번 비트만 1인 값을 씁니다") {
    EXTI_TypeDef r = {.PR = 0x0A};
    exti_clear_pending(&r, 1);
    CHECK_HEX(r.PR, 0x02, "PR이 0x0A일 때 exti_clear_pending(exti, 1)이 PR에 쓴 값");
}
`,
    hints: [
      "`line`번 비트만 1인 값 `1u << line`을 먼저 만듭니다. 비트를 1로 바꿀 때는 이 값과 OR(`|`)합니다. 비트를 0으로 바꿀 때는 이 값을 `~`로 뒤집은 값과 AND(`&`)합니다. 두 방법 모두 다른 비트를 유지합니다.",
      "`PR`에는 `|=`를 쓰지 않습니다. `|=`는 `PR`을 읽어 이미 1이던 다른 비트까지 1로 다시 쓰므로, 다른 선의 보류도 함께 지워집니다. `PR`을 읽지 말고 `=`로 `line`번 비트만 1인 값을 씁니다.",
      "`IMR`은 `exti->IMR |= 1u << line;`으로, `FTSR`은 `exti->FTSR &= ~(1u << line);`으로 바꿉니다. `RTSR`은 `IMR`과 같은 방법입니다. 보류는 `(exti->PR & (1u << line)) != 0`으로 확인하고, `exti->PR = 1u << line;`으로 지웁니다.",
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
    // 1번과 3번 선이 보류 중
    EXTI_TypeDef fake = {.FTSR = 0x0F, .PR = 0x0A};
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
