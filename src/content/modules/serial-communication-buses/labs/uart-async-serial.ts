import { defineExercises, md, py } from "../../../kit";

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
]);
