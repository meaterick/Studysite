import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "DMA 버퍼를 절반씩 나누어 처리하기",
    prompt: md`
원형 DMA가 채우는 배열을 절반씩 나누어 평균을 구하는 두 함수를 완성합니다. DMA는 배열 \`buffer\`의 원소 8개를 0번부터 7번까지 채운 뒤, 다시 0번부터 채우는 동작을 반복합니다. 절반이 채워질 때마다 플래그 하나가 1이 되고 \`DMA_IRQHandler\`가 실행됩니다.

| 채워진 절반 | 1이 되는 플래그 | 절반의 번호 |
| --- | --- | ---: |
| 앞쪽: \`buffer[0]\`~\`buffer[3]\` | \`DMA_HT\` | 0 |
| 뒤쪽: \`buffer[4]\`~\`buffer[7]\` | \`DMA_TC\` | 1 |

ISR은 짧아야 하므로 채워진 절반의 번호만 변수 \`ready_half\`에 저장합니다. 평균은 메인 루프가 \`process_half\`를 호출해 구합니다. 처리할 절반이 없을 때 \`ready_half\`의 값은 \`NONE\`입니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`DMA_IRQHandler()\` | 없음 | 없음 |
| \`process_half(average)\` | 평균을 저장할 변수의 주소 | 평균을 저장했으면 \`true\`, 처리할 절반이 없으면 \`false\` |

**규칙**

1. \`DMA_IRQHandler()\`: 레지스터 \`DMA_ISR\`에서 \`DMA_HT\`와 \`DMA_TC\`를 각각 확인합니다. 플래그가 1이면 다음 순서로 처리합니다.
   - 확인한 플래그만 1인 값을 \`DMA_IFCR\`에 써서 그 플래그를 지웁니다. \`DMA_IFCR\`은 1을 쓴 플래그만 지우는 레지스터입니다.
   - \`ready_half\`가 \`NONE\`이 아니면 \`overruns\`를 1 늘립니다. 메인 루프가 이전 절반을 처리하기 전에 다음 절반이 채워졌다는 뜻입니다.
   - \`ready_half\`에 채워진 절반의 번호를 저장합니다.
2. \`process_half(average)\`: \`ready_half\`가 \`NONE\`이면 아무것도 바꾸지 않고 \`false\`를 반환합니다. 아니면 다음 순서로 처리합니다.
   - 그 절반에 있는 원소 4개의 평균을 구해 \`*average\`에 저장합니다. 소수점 아래는 버립니다.
   - \`ready_half\`를 \`NONE\`으로 바꾸고 \`true\`를 반환합니다.

예를 들어 \`buffer\`의 값이 10, 20, 30, 40, 100, 200, 300, 400이면 앞쪽 평균은 25, 뒤쪽 평균은 250입니다.

\`DMA_ISR\`의 ISR은 인터럽트 서비스 루틴이 아니라 인터럽트 상태 레지스터(Interrupt Status Register)의 약자입니다. 두 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`#define N 8\` | 코드의 \`N\`을 8로 바꾸어 컴파일합니다. 배열의 크기처럼 바뀌지 않는 값에 이름을 붙일 때 씁니다. |
| \`if (DMA_ISR & DMA_HT)\` | \`DMA_ISR\`의 \`DMA_HT\` 비트가 1이면 이어지는 문장을 실행합니다. |
| \`x != y\`, \`x == y\` | 두 값이 다르면 참, 두 값이 같으면 참입니다. |
| \`*average = 25;\` | 주소 \`average\`에 있는 변수에 25를 저장합니다. |

\`main\`이 출력하는 괄호 안의 수는 올바른 결과입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define N 8
#define NONE (-1)
#define DMA_TC (1u << 1)               // 뒤쪽 절반까지 채웠다는 플래그
#define DMA_HT (1u << 2)               // 앞쪽 절반을 채웠다는 플래그

uint16_t buffer[N];                    // DMA가 반복해서 채우는 배열
volatile uint32_t DMA_ISR;             // 플래그의 상태(읽기 전용)
volatile uint32_t DMA_IFCR;            // 1을 쓴 플래그가 지워집니다.

static volatile int ready_half = NONE; // 처리할 절반의 번호(0 앞쪽, 1 뒤쪽)
static volatile uint32_t overruns;     // 이전 절반을 처리하기 전에 다음 절반이 채워진 횟수

void DMA_IRQHandler(void) {
    // TODO: DMA_HT와 DMA_TC를 각각 확인합니다.
    //       1이면 플래그를 지우고 overruns와 ready_half를 갱신합니다.
}

bool process_half(uint32_t *average) {
    // TODO: 처리할 절반이 있으면 평균을 *average에 저장하고 true를 반환합니다.
    return false;
}

int main(void) {
    uint16_t samples[N] = {10, 20, 30, 40, 100, 200, 300, 400};
    for (int i = 0; i < N; i++) buffer[i] = samples[i];

    uint32_t average = 0;
    DMA_ISR = DMA_HT;                  // 앞쪽 절반이 채워진 상황을 만듭니다.
    DMA_IRQHandler();
    process_half(&average);
    printf("앞쪽 평균 %u (25)\n", average);

    DMA_ISR = DMA_TC;                  // 뒤쪽 절반까지 채워진 상황을 만듭니다.
    DMA_IRQHandler();
    process_half(&average);
    printf("뒤쪽 평균 %u (250)\n", average);
    return 0;
}
`,
    tests: c`
static void fill(uint16_t front, uint16_t back) {
    for (int i = 0; i < N; i++) buffer[i] = i < N / 2 ? front : back;
    buffer[N / 2 - 1] += 3;
    buffer[N - 1] += 3;
}

static void interrupt(uint32_t flags) {
    DMA_ISR = flags;
    DMA_IFCR = 0;
    DMA_IRQHandler();
}

TEST("HT: 앞쪽 원소 4개의 평균을 구한다") {
    fill(100, 900);
    interrupt(DMA_HT);
    uint32_t average = 0;
    CHECK(process_half(&average), "앞쪽 절반이 채워졌으므로 process_half는 true를 반환해야 합니다.");
    CHECK_EQ(average, 100, "앞쪽 {100, 100, 100, 103}의 평균(100.75에서 소수점 아래를 버린 값)");
}

TEST("TC: 뒤쪽 원소 4개의 평균을 구한다") {
    fill(100, 900);
    interrupt(DMA_TC);
    uint32_t average = 0;
    CHECK(process_half(&average), "뒤쪽 절반이 채워졌으므로 process_half는 true를 반환해야 합니다.");
    CHECK_EQ(average, 900, "뒤쪽 {900, 900, 900, 903}의 평균(900.75에서 소수점 아래를 버린 값)");
}

TEST("DMA_IRQHandler: 확인한 플래그만 DMA_IFCR에 쓴다") {
    interrupt(DMA_HT);
    CHECK_HEX(DMA_IFCR, DMA_HT, "HT 인터럽트에서 DMA_IFCR에 쓴 값");
    interrupt(DMA_TC);
    CHECK_HEX(DMA_IFCR, DMA_TC, "TC 인터럽트에서 DMA_IFCR에 쓴 값");
}

TEST("process_half: 처리할 절반이 없으면 false를 반환하고 *average를 바꾸지 않는다") {
    uint32_t average = 77;
    CHECK(!process_half(&average), "인터럽트가 발생하지 않아 처리할 절반이 없으므로 false를 반환해야 합니다.");
    CHECK_EQ(average, 77, "false를 반환한 뒤의 *average(호출하기 전의 값 77)");
}

TEST("process_half: 같은 절반을 두 번 처리하지 않는다") {
    fill(100, 900);
    interrupt(DMA_HT);
    uint32_t average = 0;
    CHECK(process_half(&average), "첫 번째 호출은 true를 반환해야 합니다.");
    CHECK(!process_half(&average), "이미 처리한 절반이므로 두 번째 호출은 false를 반환해야 합니다.");
}

TEST("overruns: 이전 절반을 처리하기 전에 다음 절반이 채워지면 1 늘어난다") {
    fill(100, 900);
    interrupt(DMA_HT);
    CHECK_EQ(overruns, 0, "첫 HT 인터럽트가 발생한 뒤의 overruns");
    interrupt(DMA_TC);
    CHECK_EQ(overruns, 1, "앞쪽 절반을 처리하지 않은 상태에서 TC 인터럽트가 발생한 뒤의 overruns");
    uint32_t average = 0;
    process_half(&average);
    CHECK_EQ(average, 900, "가장 최근에 채워진 뒤쪽 절반의 평균");
}

TEST("overruns: 다음 절반이 채워지기 전에 처리하면 늘어나지 않는다") {
    uint32_t average = 0;
    interrupt(DMA_HT);
    CHECK(process_half(&average), "HT 인터럽트 뒤에 호출한 process_half는 true를 반환해야 합니다.");
    interrupt(DMA_TC);
    CHECK(process_half(&average), "TC 인터럽트 뒤에 호출한 process_half는 true를 반환해야 합니다.");
    CHECK_EQ(overruns, 0, "절반이 채워질 때마다 처리했을 때의 overruns");
}
`,
    hints: [
      "`DMA_IRQHandler`부터 완성합니다. 플래그마다 `if` 문을 하나씩 작성하고, 그 안에서 플래그 지우기, `overruns` 갱신, `ready_half` 저장을 차례로 실행합니다. HT와 TC에서 할 일은 같고 플래그와 절반의 번호만 다릅니다. `overruns`와 `ready_half`를 갱신하는 문장을 함수 하나로 만들어 두 번 호출하면 코드가 짧아집니다.",
      "`ready_half`가 `NONE`인지는 새 번호를 저장하기 **전에** 확인합니다. 저장한 뒤에 확인하면 언제나 `NONE`이 아니므로 `overruns`가 매번 늘어납니다. `process_half`에서 절반의 시작 번호는 `ready_half * (N / 2)`이므로 앞쪽은 0, 뒤쪽은 4입니다. 이 번호부터 원소 `N / 2`개를 더해 평균을 구한 뒤에 `ready_half`를 `NONE`으로 바꿉니다.",
      "`if (DMA_ISR & DMA_HT)` 안에서 `DMA_IFCR = DMA_HT;`로 플래그를 지웁니다. 이어서 `if (ready_half != NONE) overruns++;`와 `ready_half = 0;`을 실행합니다. TC는 `DMA_TC`와 1을 사용합니다. `process_half`에서는 먼저 `int start = ready_half * (N / 2);`와 `uint32_t total = 0;`을 작성합니다. 그다음 `for (int i = start; i < start + N / 2; i++)`에서 `total += buffer[i];`로 합을 구합니다. 평균은 `*average = total / (N / 2);`로 저장합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define N 8
#define NONE (-1)
#define DMA_TC (1u << 1)               // 뒤쪽 절반까지 채웠다는 플래그
#define DMA_HT (1u << 2)               // 앞쪽 절반을 채웠다는 플래그

uint16_t buffer[N];                    // DMA가 반복해서 채우는 배열
volatile uint32_t DMA_ISR;             // 플래그의 상태(읽기 전용)
volatile uint32_t DMA_IFCR;            // 1을 쓴 플래그가 지워집니다.

static volatile int ready_half = NONE; // 처리할 절반의 번호(0 앞쪽, 1 뒤쪽)
static volatile uint32_t overruns;     // 이전 절반을 처리하기 전에 다음 절반이 채워진 횟수

static void half_filled(int half) {
    if (ready_half != NONE) {
        overruns++;
    }
    ready_half = half;
}

void DMA_IRQHandler(void) {
    if (DMA_ISR & DMA_HT) {
        DMA_IFCR = DMA_HT;
        half_filled(0);
    }
    if (DMA_ISR & DMA_TC) {
        DMA_IFCR = DMA_TC;
        half_filled(1);
    }
}

bool process_half(uint32_t *average) {
    if (ready_half == NONE) {
        return false;
    }
    int start = ready_half * (N / 2);
    uint32_t total = 0;
    for (int i = start; i < start + N / 2; i++) {
        total += buffer[i];
    }
    *average = total / (N / 2);
    ready_half = NONE;
    return true;
}

int main(void) {
    uint16_t samples[N] = {10, 20, 30, 40, 100, 200, 300, 400};
    for (int i = 0; i < N; i++) buffer[i] = samples[i];

    uint32_t average = 0;
    DMA_ISR = DMA_HT;                  // 앞쪽 절반이 채워진 상황을 만듭니다.
    DMA_IRQHandler();
    process_half(&average);
    printf("앞쪽 평균 %u (25)\n", average);

    DMA_ISR = DMA_TC;                  // 뒤쪽 절반까지 채워진 상황을 만듭니다.
    DMA_IRQHandler();
    process_half(&average);
    printf("뒤쪽 평균 %u (250)\n", average);
    return 0;
}
`,
  },
]);
