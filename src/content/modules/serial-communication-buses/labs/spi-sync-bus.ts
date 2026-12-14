import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "SPI 전이중 1바이트 교환과 클록 모드 판별",
    prompt: md`
SPI 4선 통신의 핵심인 8클록 시프트 교환과 클록 모드 번호 판별 함수를 완성합니다.

1. \`spi_exchange_byte(master_tx, slave_tx)\`: 컨트롤러가 보낼 8비트 정수 \`master_tx\`와 타깃이 응답할 8비트 정수 \`slave_tx\`를 받아 8클록(MSB 우선) 교환 후 각자 갖게 된 바이트 튜플 \`(master_rx, slave_rx)\`와 \`MOSI\`로 나간 8비트 리스트 \`mosi_bits\`를 묶어 \`(master_rx, slave_rx, mosi_bits)\`로 돌려줍니다.
2. \`spi_mode_number(idle_high, sample_on_second_edge)\`: 유휴 시 \`SCLK\`가 HIGH이면 \`idle_high=True\`(\`CPOL=1\`), 두 번째 클록 에지에서 샘플링하면 \`sample_on_second_edge=True\`(\`CPHA=1\`)입니다. 해당하는 SPI 모드 번호(\`0, 1, 2, 3\`)를 정수로 돌려줍니다.
`,
    starter: py`
def spi_exchange_byte(master_tx, slave_tx):
    # TODO: 8클록 동안 MSB(bit 7)를 꺼내 MOSI/MISO로 맞바꾸고 mosi_bits를 기록합니다.
    return 0, 0, []

def spi_mode_number(idle_high, sample_on_second_edge):
    # TODO: CPOL * 2 + CPHA 값을 정수로 반환합니다.
    return 0

print(spi_exchange_byte(0xA5, 0x3C))
print(spi_mode_number(True, True))
`,
    tests: py`
@test("spi_exchange_byte: 8클록 후 두 바이트가 정확히 맞바뀜")
def _():
    m_rx, s_rx, mosi = spi_exchange_byte(0xA5, 0x3C)
    assert m_rx == 0x3C and s_rx == 0xA5
    assert mosi == [1, 0, 1, 0, 0, 1, 0, 1]

@test("spi_exchange_byte: 더미 바이트 0x00 송신으로 타깃 값 읽기")
def _():
    m_rx, s_rx, mosi = spi_exchange_byte(0x00, 0x7E)
    assert m_rx == 0x7E and s_rx == 0x00
    assert mosi == [0, 0, 0, 0, 0, 0, 0, 0]

@test("spi_mode_number: 4가지 SPI 모드 매핑")
def _():
    assert spi_mode_number(False, False) == 0
    assert spi_mode_number(False, True) == 1
    assert spi_mode_number(True, False) == 2
    assert spi_mode_number(True, True) == 3
`,
    hints: [
      "매 클록마다 `mosi = (m >> 7) & 1`, `miso = (s >> 7) & 1`을 꺼낸 뒤 `m = ((m << 1) | miso) & 0xFF`, `s = ((s << 1) | mosi) & 0xFF`로 갱신합니다.",
      "`cpol = 1 if idle_high else 0`, `cpha = 1 if sample_on_second_edge else 0`일 때 모드 번호는 `cpol * 2 + cpha`입니다.",
    ],
    solution: py`
def spi_exchange_byte(master_tx, slave_tx):
    m = master_tx & 0xFF
    s = slave_tx & 0xFF
    mosi_bits = []
    for _ in range(8):
        mosi = (m >> 7) & 1
        miso = (s >> 7) & 1
        mosi_bits.append(mosi)
        m = ((m << 1) | miso) & 0xFF
        s = ((s << 1) | mosi) & 0xFF
    return m, s, mosi_bits

def spi_mode_number(idle_high, sample_on_second_edge):
    cpol = 1 if idle_high else 0
    cpha = 1 if sample_on_second_edge else 0
    return cpol * 2 + cpha

print(spi_exchange_byte(0xA5, 0x3C))
print(spi_mode_number(True, True))
`,
  },
]);
