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
UART로 받은 바이트를 메인 루프가 읽을 때까지 저장하는 링 버퍼를 완성합니다. 링 버퍼는 배열의 마지막 위치 다음에 다시 0번 위치를 사용하는 버퍼입니다. 수신 ISR은 \`ring_put\`으로 바이트를 저장하고, 메인 루프는 \`ring_get\`으로 먼저 저장된 바이트부터 읽습니다.

링 버퍼는 구조체 \`ring_t\`에 저장합니다. \`head\`는 ISR만, \`tail\`은 메인 루프만 바꿉니다. 두 코드가 같은 변수에 값을 쓰지 않으므로 인터럽트를 차단하지 않아도 됩니다.

| 멤버 | 내용 |
| --- | --- |
| \`data\` | 바이트를 저장하는 배열. 위치는 0번부터 7번까지 8개 |
| \`head\` | 다음 바이트를 저장할 위치의 번호 |
| \`tail\` | 다음에 읽을 위치의 번호 |

8개 위치를 모두 채우면 \`head\`와 \`tail\`이 같아져서 빈 상태와 구별할 수 없습니다. 그래서 한 위치를 비워 두고 7바이트까지만 저장합니다.

| 상태 | 조건 |
| --- | --- |
| 비었음 | \`head\`와 \`tail\`이 같음 |
| 가득 참 | \`head\`의 다음 위치가 \`tail\`과 같음 |

**전달받는 값**: \`rb\`는 링 버퍼의 주소입니다. \`ring_put\`의 \`byte\`는 저장할 값이고, \`ring_get\`의 \`byte\`는 읽은 값을 저장할 변수의 주소입니다.

**규칙**

1. \`ring_put(rb, byte)\`: 가득 찼으면 아무것도 바꾸지 않고 \`false\`를 반환합니다. 아니면 \`data\`의 \`head\`번 위치에 바이트를 저장하고 \`head\`를 다음 위치로 바꾼 뒤 \`true\`를 반환합니다.
2. \`ring_get(rb, byte)\`: 비었으면 아무것도 바꾸지 않고 \`false\`를 반환합니다. 아니면 \`data\`의 \`tail\`번 값을 \`*byte\`에 저장하고 \`tail\`을 다음 위치로 바꾼 뒤 \`true\`를 반환합니다.
3. \`ring_count(rb)\`: 저장된 바이트 수를 반환합니다.

다음은 \`ring_count\`의 결과입니다. 둘째 줄에서는 바이트가 6번, 7번, 0번 위치에 있습니다.

| \`head\` | \`tail\` | 저장된 바이트 수 |
| ---: | ---: | ---: |
| 5 | 2 | 3 |
| 1 | 6 | 3 |

세 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`rb->head\` | 주소 \`rb\`에 저장된 구조체의 멤버 \`head\`입니다. |
| \`rb->data[2]\` | 그 구조체의 배열 \`data\`에서 2번 위치의 값입니다. |
| \`*byte = 5;\` | 주소 \`byte\`에 있는 변수에 5를 저장합니다. |
| \`a % 8\` | \`a\`를 8로 나눈 나머지입니다. \`7 % 8\`은 7, \`8 % 8\`은 0입니다. |

\`main\`은 문자열 \`GPS OK\`의 문자 6개를 저장했다가 모두 읽어 출력합니다. 괄호 안의 수는 올바른 결과입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define RING_SIZE 8                // 배열의 크기입니다. 바이트는 7개까지 저장합니다.

typedef struct {
    uint8_t data[RING_SIZE];
    volatile uint8_t head;         // 다음에 저장할 위치의 번호(ISR만 바꿉니다)
    volatile uint8_t tail;         // 다음에 읽을 위치의 번호(메인 루프만 바꿉니다)
} ring_t;

bool ring_put(ring_t *rb, uint8_t byte) {
    // TODO: 가득 찼는지 확인하고, 바이트를 저장한 다음 head를 다음 위치로 바꿉니다.
    return false;
}

bool ring_get(ring_t *rb, uint8_t *byte) {
    // TODO: 비었는지 확인하고, 값을 읽은 다음 tail을 다음 위치로 바꿉니다.
    return false;
}

uint8_t ring_count(const ring_t *rb) {
    // TODO: 저장된 바이트 수를 반환합니다. head가 tail보다 작을 때도 맞아야 합니다.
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
TEST("저장한 순서대로 읽는다") {
    ring_t rb = {0};
    uint8_t in[] = {0x41, 0x42, 0x43}, byte = 0;
    for (int i = 0; i < 3; i++) CHECK(ring_put(&rb, in[i]), "저장할 위치가 남아 있으므로 ring_put은 true를 반환해야 합니다.");
    for (int i = 0; i < 3; i++) {
        CHECK(ring_get(&rb, &byte), "읽을 값이 남아 있으므로 ring_get은 true를 반환해야 합니다.");
        CHECK_HEX(byte, in[i], "%d번째로 읽은 값", i + 1);
    }
}

TEST("비었으면 ring_get은 false를 반환하고 *byte를 바꾸지 않는다") {
    ring_t rb = {0};
    uint8_t byte = 0x5A;
    CHECK(!ring_get(&rb, &byte), "버퍼가 비었으므로 ring_get은 false를 반환해야 합니다.");
    CHECK_HEX(byte, 0x5A, "false를 반환한 뒤의 *byte(호출하기 전의 값 0x5A)");
}

TEST("7바이트까지 저장하고, 8번째 ring_put은 false를 반환한다") {
    ring_t rb = {0};
    for (int i = 0; i < 7; i++) CHECK(ring_put(&rb, (uint8_t)i), "%d번째 바이트를 저장할 위치가 남아 있으므로 ring_put은 true를 반환해야 합니다.", i + 1);
    CHECK(!ring_put(&rb, 99), "이미 7바이트가 저장되어 있으므로 8번째 ring_put은 false를 반환해야 합니다.");
    uint8_t byte = 0xFF;
    CHECK(ring_get(&rb, &byte), "읽을 값이 남아 있으므로 ring_get은 true를 반환해야 합니다.");
    CHECK_EQ(byte, 0, "가득 찬 뒤에 처음 읽은 값");
}

TEST("7번 위치 다음에는 0번 위치를 사용한다") {
    ring_t rb = {0};
    uint8_t byte = 0;
    for (int i = 0; i < 30; i++) {
        CHECK(ring_put(&rb, (uint8_t)(i * 3)), "버퍼가 비어 있는데 %d번째 ring_put이 false를 반환했습니다.", i + 1);
        CHECK(ring_get(&rb, &byte), "저장한 바이트가 있는데 %d번째 ring_get이 false를 반환했습니다.", i + 1);
        CHECK_EQ(byte, i * 3, "%d번째로 읽은 값", i + 1);
    }
}

TEST("ring_put은 head만, ring_get은 tail만 바꾼다") {
    ring_t rb = {0};
    uint8_t byte;
    ring_put(&rb, 1);
    CHECK(rb.head == 1 && rb.tail == 0, "ring_put을 호출한 뒤에는 head 1, tail 0이어야 하는데 head %u, tail %u입니다.", rb.head, rb.tail);
    ring_get(&rb, &byte);
    CHECK(rb.head == 1 && rb.tail == 1, "ring_get을 호출한 뒤에는 head 1, tail 1이어야 하는데 head %u, tail %u입니다.", rb.head, rb.tail);
}

TEST("ring_count: head가 tail보다 작을 때도 개수가 맞다") {
    ring_t empty = {.head = 5, .tail = 5}, some = {.head = 5, .tail = 2}, wrapped = {.head = 1, .tail = 6};
    CHECK_EQ(ring_count(&empty), 0, "head 5, tail 5일 때 ring_count의 반환값");
    CHECK_EQ(ring_count(&some), 3, "head 5, tail 2일 때 ring_count의 반환값");
    CHECK_EQ(ring_count(&wrapped), 3, "head 1, tail 6일 때 ring_count의 반환값");
}
`,
    hints: [
      "먼저 다음 위치의 번호를 구하는 식을 정합니다. 번호에 1을 더해 `RING_SIZE`로 나눈 나머지가 다음 위치이므로 7번 다음은 0번이 됩니다. `ring_put`은 `head`의 다음 위치를 변수에 저장해 `tail`과 비교합니다. 가득 차지 않았으면 바이트를 저장하고, 그 변수의 값을 `head`에 저장합니다.",
      "`ring_put`에서 `head`는 바이트를 저장한 **다음에** 바꿉니다. 먼저 바꾸면 메인 루프가 아직 값이 저장되지 않은 위치를 읽을 수 있습니다. `ring_count`는 `head - tail`로 구하지만, `head`가 `tail`보다 작으면 결과가 음수입니다. 그래서 `RING_SIZE`를 더한 뒤 `RING_SIZE`로 나눈 나머지를 구합니다.",
      "`ring_put`은 `uint8_t next = (rb->head + 1) % RING_SIZE;`로 시작합니다. 가득 찼는지는 `if (next == rb->tail) return false;`로 확인합니다. 그다음 `rb->data[rb->head] = byte;`와 `rb->head = next;`를 실행합니다. `ring_get`은 `*byte = rb->data[rb->tail];`로 값을 읽습니다. 개수는 `return (rb->head + RING_SIZE - rb->tail) % RING_SIZE;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define RING_SIZE 8                // 배열의 크기입니다. 바이트는 7개까지 저장합니다.

typedef struct {
    uint8_t data[RING_SIZE];
    volatile uint8_t head;         // 다음에 저장할 위치의 번호(ISR만 바꿉니다)
    volatile uint8_t tail;         // 다음에 읽을 위치의 번호(메인 루프만 바꿉니다)
} ring_t;

bool ring_put(ring_t *rb, uint8_t byte) {
    uint8_t next = (rb->head + 1) % RING_SIZE;
    if (next == rb->tail) {
        return false;
    }
    rb->data[rb->head] = byte;
    rb->head = next;               // 값을 저장한 다음에 바꿉니다.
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
