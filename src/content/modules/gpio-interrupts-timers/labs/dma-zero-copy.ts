import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "DMA 버퍼를 절반씩 나누어 처리하기",
    prompt: md`
원형 DMA가 \`buffer\`의 8칸을 끝없이 채웁니다. 앞쪽 절반이 차면 HT 플래그, 뒤쪽 절반이 차면 TC 플래그가 서고 \`DMA_IRQHandler\`가 불립니다. ISR은 어느 절반이 준비됐는지만 알리고, 평균은 메인 루프가 구합니다.

1. \`DMA_IRQHandler()\`: \`DMA_ISR\`에서 플래그를 확인합니다.
   - \`DMA_HT\`이면 앞쪽 절반이므로 \`ready_half\`를 0으로, \`DMA_TC\`이면 뒤쪽 절반이므로 1로 바꿉니다.
   - 확인한 플래그는 \`DMA_IFCR\`에 써서 지웁니다. 1을 쓴 플래그만 지워집니다.
   - 새 절반이 찼는데 \`ready_half\`가 아직 \`NONE\`이 아니면, 메인 루프가 앞 절반을 처리하지 못한 것이므로 \`overruns\`를 1 늘립니다.
2. \`process_half(average)\`: 준비된 절반의 평균(소수점 아래 버림)을 \`*average\`에 쓰고, \`ready_half\`를 \`NONE\`으로 되돌린 뒤 \`true\`를 돌려줍니다. 준비된 절반이 없으면 \`false\`를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define N 8
#define NONE (-1)
#define DMA_TC (1u << 1)               // 버퍼 끝까지 채움
#define DMA_HT (1u << 2)               // 버퍼 절반까지 채움

uint16_t buffer[N];                    // DMA가 계속 채우는 버퍼
volatile uint32_t DMA_ISR;             // 플래그 상태(읽기 전용)
volatile uint32_t DMA_IFCR;            // 1을 쓴 플래그가 지워집니다.

static volatile int ready_half = NONE; // 처리할 절반: 0 앞쪽, 1 뒤쪽
static volatile uint32_t overruns;     // 처리하기 전에 다음 절반이 찬 횟수

void DMA_IRQHandler(void) {
    // TODO: HT와 TC를 각각 확인해 플래그를 지우고 ready_half를 정합니다.
}

bool process_half(uint32_t *average) {
    // TODO: 준비된 절반의 평균을 구합니다.
    return false;
}

int main(void) {
    uint16_t samples[N] = {10, 20, 30, 40, 100, 200, 300, 400};
    for (int i = 0; i < N; i++) buffer[i] = samples[i];

    uint32_t average = 0;
    DMA_ISR = DMA_HT;                  // DMA가 앞쪽 절반을 채운 상황
    DMA_IRQHandler();
    process_half(&average);
    printf("앞쪽 평균 %u (25)\n", average);

    DMA_ISR = DMA_TC;                  // 뒤쪽 절반까지 채운 상황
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

TEST("HT: 앞쪽 4칸의 평균을 구한다") {
    fill(100, 900);
    interrupt(DMA_HT);
    uint32_t average = 0;
    CHECK(process_half(&average), "앞쪽 절반이 준비됐으므로 true를 돌려주어야 합니다.");
    CHECK_EQ(average, 100, "앞쪽 {100, 100, 100, 103}의 평균(100.75에서 소수점 아래를 버린 값)");
}

TEST("TC: 뒤쪽 4칸의 평균을 구한다") {
    fill(100, 900);
    interrupt(DMA_TC);
    uint32_t average = 0;
    CHECK(process_half(&average), "뒤쪽 절반이 준비됐으므로 true를 돌려주어야 합니다.");
    CHECK_EQ(average, 900, "뒤쪽 {900, 900, 900, 903}의 평균(900.75에서 소수점 아래를 버린 값)");
}

TEST("DMA_IRQHandler: 확인한 플래그만 DMA_IFCR에 쓴다") {
    interrupt(DMA_HT);
    CHECK_HEX(DMA_IFCR, DMA_HT, "HT 인터럽트에서 DMA_IFCR에 쓴 값");
    interrupt(DMA_TC);
    CHECK_HEX(DMA_IFCR, DMA_TC, "TC 인터럽트에서 DMA_IFCR에 쓴 값");
}

TEST("process_half: 준비된 절반이 없으면 false이고 *average는 그대로") {
    uint32_t average = 77;
    CHECK(!process_half(&average), "인터럽트가 없었으므로 false를 돌려주어야 합니다.");
    CHECK_EQ(average, 77, "*average(처음 77)");
}

TEST("process_half: 같은 절반을 두 번 처리하지 않는다") {
    fill(100, 900);
    interrupt(DMA_HT);
    uint32_t average = 0;
    CHECK(process_half(&average), "첫 번째 호출은 true를 돌려주어야 합니다.");
    CHECK(!process_half(&average), "이미 처리한 절반이므로 두 번째 호출은 false를 돌려주어야 합니다.");
}

TEST("overruns: 처리하기 전에 다음 절반이 차면 1 늘어난다") {
    fill(100, 900);
    interrupt(DMA_HT);
    CHECK_EQ(overruns, 0, "처음 HT 인터럽트 뒤의 overruns");
    interrupt(DMA_TC);
    CHECK_EQ(overruns, 1, "앞쪽을 처리하지 않은 채 TC가 온 뒤의 overruns");
    uint32_t average = 0;
    process_half(&average);
    CHECK_EQ(average, 900, "가장 최근에 찬 뒤쪽 절반의 평균");
}

TEST("overruns: 제때 처리하면 늘지 않는다") {
    uint32_t average = 0;
    interrupt(DMA_HT);
    CHECK(process_half(&average), "HT 뒤의 process_half()는 true를 돌려주어야 합니다.");
    interrupt(DMA_TC);
    CHECK(process_half(&average), "TC 뒤의 process_half()는 true를 돌려주어야 합니다.");
    CHECK_EQ(overruns, 0, "매번 처리했을 때의 overruns");
}
`,
    hints: [
      "HT와 TC에서 할 일은 같고 플래그와 절반의 번호만 다릅니다. 같은 일을 하는 작은 함수를 하나 만들어 두 번 부르면 짧아집니다.",
      "절반의 시작 위치는 `ready_half * (N / 2)`입니다. 거기서부터 `N / 2`칸을 더합니다. `ready_half`는 평균을 다 구한 뒤에 `NONE`으로 되돌립니다.",
      "플래그 확인은 `if (DMA_ISR & DMA_HT)`, 지우기는 `DMA_IFCR = DMA_HT;`이고, `if (ready_half != NONE) overruns++;` 다음에 `ready_half`를 바꿉니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define N 8
#define NONE (-1)
#define DMA_TC (1u << 1)               // 버퍼 끝까지 채움
#define DMA_HT (1u << 2)               // 버퍼 절반까지 채움

uint16_t buffer[N];                    // DMA가 계속 채우는 버퍼
volatile uint32_t DMA_ISR;             // 플래그 상태(읽기 전용)
volatile uint32_t DMA_IFCR;            // 1을 쓴 플래그가 지워집니다.

static volatile int ready_half = NONE; // 처리할 절반: 0 앞쪽, 1 뒤쪽
static volatile uint32_t overruns;     // 처리하기 전에 다음 절반이 찬 횟수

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
    DMA_ISR = DMA_HT;                  // DMA가 앞쪽 절반을 채운 상황
    DMA_IRQHandler();
    process_half(&average);
    printf("앞쪽 평균 %u (25)\n", average);

    DMA_ISR = DMA_TC;                  // 뒤쪽 절반까지 채운 상황
    DMA_IRQHandler();
    process_half(&average);
    printf("뒤쪽 평균 %u (250)\n", average);
    return 0;
}
`,
  },
]);
