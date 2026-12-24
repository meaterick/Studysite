import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "UART 수신용 고정 크기 원형 링 버퍼(RingBuffer)",
    prompt: md`
수신 ISR이 바이트를 넣고(\`push\`), 메인 루프가 바이트를 꺼내는(\`pop\`) 고정 크기 원형 링 버퍼 클래스를 완성합니다. 동적 할당 없이 고정 길이 리스트 \`buf\`와 \`head\`, \`tail\`, \`count\`만으로 구현합니다.

- \`push(byte_val)\`: 버퍼가 가득 찼으면(\`count == capacity\`) 덮어쓰지 않고 \`False\`를 돌려줍니다. 공간이 있으면 \`buf[head] = byte_val & 0xFF\`, \`head = (head + 1) % capacity\`, \`count += 1\` 후 \`True\`를 돌려줍니다.
- \`pop()\`: 버퍼가 비었으면(\`count == 0\`) \`None\`을 돌려줍니다. 데이터가 있으면 \`buf[tail]\`을 꺼내고 \`tail = (tail + 1) % capacity\`, \`count -= 1\` 후 해당 바이트를 돌려줍니다.
- 참고: 실제 C 펌웨어에서는 \`count\`의 읽기-수정-쓰기 경쟁을 막기 위해 \`count\` 갱신을 짧은 임계 구역으로 보호하거나, 1칸 여유를 두고 ISR은 \`head\`만·메인은 \`tail\`만 갱신하는 SPSC 구조를 씁니다.
`,
    starter: py`
class RingBuffer:
    def __init__(self, capacity):
        self.capacity = capacity
        self.buf = [0] * capacity
        self.head = 0
        self.tail = 0
        self.count = 0

    def push(self, byte_val):
        # TODO: 가득 찬 경우 False, 아니면 head에 쓰고 랩어라운드 후 True 반환
        return False

    def pop(self):
        # TODO: 비어 있으면 None, 아니면 tail에서 읽고 랩어라운드 후 값 반환
        return None

rb = RingBuffer(3)
print(rb.push(0x41), rb.push(0x42), rb.push(0x43), rb.push(0x44))
print(rb.pop(), rb.push(0x44), rb.pop(), rb.pop(), rb.pop(), rb.pop())
`,
    tests: py`
@test("FIFO 순서와 가득 참 거부(False)")
def _():
    rb = RingBuffer(3)
    assert rb.push(0x10) is True
    assert rb.push(0x20) is True
    assert rb.push(0x30) is True
    assert rb.push(0x40) is False
    assert rb.count == 3

@test("랩어라운드 동작과 빈 버퍼 None 반환")
def _():
    rb = RingBuffer(3)
    for b in (1, 2, 3):
        rb.push(b)
    assert rb.pop() == 1
    assert rb.pop() == 2
    assert rb.push(4) is True
    assert rb.push(5) is True
    assert [rb.pop(), rb.pop(), rb.pop(), rb.pop()] == [3, 4, 5, None]
    assert rb.count == 0

@test("8비트 바이트 마스킹 확인")
def _():
    rb = RingBuffer(2)
    rb.push(0x1AB)
    assert rb.pop() == 0xAB
`,
    hints: [
      "`push`에서는 먼저 `if self.count == self.capacity: return False`로 오버플로를 막습니다.",
      "인덱스 랩어라운드는 `self.head = (self.head + 1) % self.capacity`처럼 나머지 연산(`%`)을 씁니다.",
      "`pop`에서는 `val = self.buf[self.tail]`을 저장한 뒤 `tail`을 증가시키고 `count`를 1 줄인 다음 `val`을 돌려줍니다.",
    ],
    solution: py`
class RingBuffer:
    def __init__(self, capacity):
        self.capacity = capacity
        self.buf = [0] * capacity
        self.head = 0
        self.tail = 0
        self.count = 0

    def push(self, byte_val):
        if self.count == self.capacity:
            return False
        self.buf[self.head] = byte_val & 0xFF
        self.head = (self.head + 1) % self.capacity
        self.count += 1
        return True

    def pop(self):
        if self.count == 0:
            return None
        val = self.buf[self.tail]
        self.tail = (self.tail + 1) % self.capacity
        self.count -= 1
        return val

rb = RingBuffer(3)
print(rb.push(0x41), rb.push(0x42), rb.push(0x43), rb.push(0x44))
print(rb.pop(), rb.push(0x44), rb.pop(), rb.pop(), rb.pop(), rb.pop())
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "C로 UART 수신 링 버퍼 만들기",
    prompt: md`
수신 ISR이 바이트를 넣고 메인 루프가 꺼내는 링 버퍼를 완성합니다. ISR은 \`head\`만, 메인 루프는 \`tail\`만 바꾸면 두 쪽이 같은 변수에 쓰는 일이 없어 인터럽트를 막지 않아도 됩니다. 8칸 중 한 칸은 비워 두어 비었을 때와 가득 찼을 때를 구별합니다.

| 상태 | 조건 |
| --- | --- |
| 비었음 | \`head == tail\` |
| 가득 참 | \`head\`의 다음 칸이 \`tail\` |

1. \`ring_put(rb, byte)\`: 가득 찼으면 아무것도 바꾸지 않고 \`false\`를 돌려줍니다. 아니면 \`head\` 칸에 바이트를 넣고 \`head\`를 다음 칸으로 옮긴 뒤 \`true\`를 돌려줍니다.
2. \`ring_get(rb, byte)\`: 비었으면 \`false\`를 돌려줍니다. 아니면 \`tail\` 칸의 값을 \`*byte\`에 쓰고 \`tail\`을 옮긴 뒤 \`true\`를 돌려줍니다.
3. \`ring_count(rb)\`: 들어 있는 바이트 수를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define RING_SIZE 8                // 실제로는 7바이트까지 담습니다.

typedef struct {
    uint8_t data[RING_SIZE];
    volatile uint8_t head;         // 다음에 쓸 칸(ISR만 바꿉니다)
    volatile uint8_t tail;         // 다음에 읽을 칸(메인 루프만 바꿉니다)
} ring_t;

bool ring_put(ring_t *rb, uint8_t byte) {
    // TODO: 가득 찼는지 확인하고, 바이트를 넣은 다음 head를 옮깁니다.
    return false;
}

bool ring_get(ring_t *rb, uint8_t *byte) {
    // TODO: 비었는지 확인하고, 값을 꺼낸 다음 tail을 옮깁니다.
    return false;
}

uint8_t ring_count(const ring_t *rb) {
    // TODO: head가 tail보다 앞 번호로 돌아왔을 때도 맞아야 합니다.
    return 0;
}

int main(void) {
    ring_t rx = {0};
    const char *text = "GPS OK";
    for (int i = 0; text[i] != '\0'; i++) {
        ring_put(&rx, (uint8_t)text[i]);
    }
    printf("들어 있는 바이트: %u (6)\n", ring_count(&rx));

    uint8_t byte;
    while (ring_get(&rx, &byte)) {
        printf("%c", byte);        // GPS OK
    }
    printf("\n남은 바이트: %u (0)\n", ring_count(&rx));
    return 0;
}
`,
    tests: c`
TEST("넣은 순서대로 꺼낸다") {
    ring_t rb = {0};
    uint8_t in[] = {0x41, 0x42, 0x43}, byte = 0;
    for (int i = 0; i < 3; i++) CHECK(ring_put(&rb, in[i]), "빈칸이 있으므로 ring_put은 true를 돌려주어야 합니다.");
    for (int i = 0; i < 3; i++) {
        CHECK(ring_get(&rb, &byte), "값이 남아 있으므로 ring_get은 true를 돌려주어야 합니다.");
        CHECK_HEX(byte, in[i], "%d번째로 꺼낸 값", i + 1);
    }
}

TEST("비었으면 false를 돌려주고 *byte를 바꾸지 않는다") {
    ring_t rb = {0};
    uint8_t byte = 0x5A;
    CHECK(!ring_get(&rb, &byte), "버퍼가 비었으므로 ring_get은 false를 돌려주어야 합니다.");
    CHECK_HEX(byte, 0x5A, "*byte(처음 0x5A)");
}

TEST("7바이트까지 담고, 8번째는 false를 돌려준다") {
    ring_t rb = {0};
    for (int i = 0; i < 7; i++) CHECK(ring_put(&rb, (uint8_t)i), "%d번째 바이트는 들어갈 자리가 있습니다.", i + 1);
    CHECK(!ring_put(&rb, 99), "7바이트가 차 있으므로 8번째 ring_put은 false를 돌려주어야 합니다.");
    uint8_t byte = 0xFF;
    CHECK(ring_get(&rb, &byte), "값이 남아 있으므로 ring_get은 true를 돌려주어야 합니다.");
    CHECK_EQ(byte, 0, "가득 찬 뒤에 처음 꺼낸 값");
}

TEST("끝 칸에서 0번 칸으로 이어진다") {
    ring_t rb = {0};
    uint8_t byte = 0;
    for (int i = 0; i < 30; i++) {
        CHECK(ring_put(&rb, (uint8_t)(i * 3)), "%d번째 ring_put이 false를 돌려주었습니다.", i + 1);
        CHECK(ring_get(&rb, &byte), "%d번째 ring_get이 false를 돌려주었습니다.", i + 1);
        CHECK_EQ(byte, i * 3, "%d번째로 꺼낸 값", i + 1);
    }
}

TEST("ring_put은 head만, ring_get은 tail만 바꾼다") {
    ring_t rb = {0};
    uint8_t byte;
    ring_put(&rb, 1);
    CHECK(rb.head == 1 && rb.tail == 0, "ring_put 뒤에는 head 1, tail 0이어야 하는데 head %u, tail %u입니다.", rb.head, rb.tail);
    ring_get(&rb, &byte);
    CHECK(rb.head == 1 && rb.tail == 1, "ring_get 뒤에는 head 1, tail 1이어야 하는데 head %u, tail %u입니다.", rb.head, rb.tail);
}

TEST("ring_count: head가 0번으로 돌아온 뒤에도 맞다") {
    ring_t empty = {.head = 5, .tail = 5}, some = {.head = 5, .tail = 2}, wrapped = {.head = 1, .tail = 6};
    CHECK_EQ(ring_count(&empty), 0, "head 5, tail 5일 때 ring_count");
    CHECK_EQ(ring_count(&some), 3, "head 5, tail 2일 때 ring_count");
    CHECK_EQ(ring_count(&wrapped), 3, "head 1, tail 6일 때 ring_count");
}
`,
    hints: [
      "다음 칸 번호는 `(번호 + 1) % RING_SIZE`입니다. `ring_put`은 이 값을 지역 변수에 구해 `tail`과 비교하고, 바이트를 넣은 다음에 `head`에 저장합니다. `head`를 먼저 옮기면 메인 루프가 아직 쓰지 않은 칸을 읽을 수 있습니다.",
      "`ring_count`는 `head - tail`에서 시작합니다. `head`가 앞 번호로 돌아왔으면 결과가 음수이므로 `RING_SIZE`를 더한 뒤 나머지를 구합니다.",
      "`uint8_t next = (rb->head + 1) % RING_SIZE;`를 구해 `if (next == rb->tail) return false;`로 확인합니다. 개수는 `return (rb->head + RING_SIZE - rb->tail) % RING_SIZE;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define RING_SIZE 8                // 실제로는 7바이트까지 담습니다.

typedef struct {
    uint8_t data[RING_SIZE];
    volatile uint8_t head;         // 다음에 쓸 칸(ISR만 바꿉니다)
    volatile uint8_t tail;         // 다음에 읽을 칸(메인 루프만 바꿉니다)
} ring_t;

bool ring_put(ring_t *rb, uint8_t byte) {
    uint8_t next = (rb->head + 1) % RING_SIZE;
    if (next == rb->tail) {
        return false;
    }
    rb->data[rb->head] = byte;
    rb->head = next;               // 값을 넣은 뒤에 옮긴다
    return true;
}

bool ring_get(ring_t *rb, uint8_t *byte) {
    if (rb->head == rb->tail) {
        return false;
    }
    *byte = rb->data[rb->tail];
    rb->tail = (rb->tail + 1) % RING_SIZE;
    return true;
}

uint8_t ring_count(const ring_t *rb) {
    return (rb->head + RING_SIZE - rb->tail) % RING_SIZE;
}

int main(void) {
    ring_t rx = {0};
    const char *text = "GPS OK";
    for (int i = 0; text[i] != '\0'; i++) {
        ring_put(&rx, (uint8_t)text[i]);
    }
    printf("들어 있는 바이트: %u (6)\n", ring_count(&rx));

    uint8_t byte;
    while (ring_get(&rx, &byte)) {
        printf("%c", byte);        // GPS OK
    }
    printf("\n남은 바이트: %u (0)\n", ring_count(&rx));
    return 0;
}
`,
  },
]);
