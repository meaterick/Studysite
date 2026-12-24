import { c, defineExercises, md, py } from "../../../kit";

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
  {
    key: "ex2",
    lang: "c",
    title: "GPIO로 SPI 신호를 만들어 센서 레지스터 읽기",
    prompt: md`
SPI 주변장치 없이 GPIO 핀을 직접 움직여 Mode 0 통신을 합니다. 가상 센서는 \`SCK\`의 **상승 에지**에서 \`MOSI\`를 읽고, **하강 에지**에서 다음 \`MISO\` 비트를 내보냅니다.

1. \`spi_transfer(out)\`: 1바이트를 최상위 비트(MSB)부터 보내면서 동시에 1바이트를 받아 돌려줍니다. 비트마다 다음 순서를 지킵니다.
   - \`MOSI\`에 보낼 비트를 올립니다.
   - \`SCK\`를 HIGH로 올립니다.
   - \`MISO\`를 읽어 받은 값에 붙입니다.
   - \`SCK\`를 LOW로 내립니다.
2. \`sensor_read(reg)\`: \`CS\`를 LOW로 내리고, 읽기 표시 \`0x80\`을 더한 레지스터 번호를 보낸 다음, 더미 바이트 \`0x00\`을 보내면서 값을 받습니다. 끝나면 \`CS\`를 HIGH로 올립니다.

핀은 \`mosi_write(level)\`, \`sck_write(level)\`, \`cs_write(level)\`, \`miso_read()\`로 다룹니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

// ── 가상 센서: 고치지 않습니다 ──────────────────────────────
static uint8_t sensor_regs[128] = {[0x0F] = 0x33, [0x28] = 0x9A};
static int cs = 1, sck, mosi, bits, received, sending;

void mosi_write(int level) { mosi = level != 0; }
int miso_read(void) { return sending >> 7 & 1; }
void cs_write(int level) {
    if (cs && !level) bits = received = sending = 0;
    cs = level != 0;
}
void sck_write(int level) {
    int rising = !sck && level, falling = sck && !level;
    sck = level != 0;
    if (cs) return;                                            // 선택되지 않은 센서는 반응하지 않습니다.
    if (rising) {
        received = (received << 1 | mosi) & 0xFF;
        bits++;
    } else if (falling) {
        sending = sending << 1 & 0xFF;
        if (bits == 8 && received & 0x80) sending = sensor_regs[received & 0x7F];
    }
}
// ────────────────────────────────────────────────────────────

uint8_t spi_transfer(uint8_t out) {
    // TODO: 최상위 비트부터 8번 반복해 보내고 받습니다.
    return 0;
}

uint8_t sensor_read(uint8_t reg) {
    // TODO: CS를 내리고 레지스터 번호와 더미 바이트를 차례로 보냅니다.
    return 0;
}

int main(void) {
    printf("WHO_AM_I = 0x%02X (33)\n", sensor_read(0x0F));
    printf("OUT_X    = 0x%02X (9A)\n", sensor_read(0x28));
    return 0;
}
`,
    tests: c`
TEST("spi_transfer: 클록을 8번 보내고 SCK를 LOW로 끝낸다") {
    cs_write(0);
    spi_transfer(0x00);
    CHECK_EQ(bits, 8, "spi_transfer 한 번에 생긴 SCK 상승 에지 수");
    CHECK_EQ(sck, 0, "spi_transfer가 끝난 뒤의 SCK");
}

TEST("spi_transfer: 최상위 비트부터 보낸다") {
    cs_write(0);
    spi_transfer(0x2D);
    CHECK_HEX(received, 0x2D, "0x2D를 보냈을 때 센서가 받은 값(거꾸로 보내면 0xB4)");
}

TEST("spi_transfer: 보내는 동안 받은 바이트를 돌려준다") {
    cs_write(0);
    spi_transfer(0x80 | 0x28);
    CHECK_HEX(spi_transfer(0x00), 0x9A, "0x28번 레지스터를 고른 뒤 더미 바이트를 보내며 받은 값");
}

TEST("sensor_read: 0x0F번은 0x33, 0x28번은 0x9A") {
    CHECK_HEX(sensor_read(0x0F), 0x33, "sensor_read(0x0F)");
    CHECK_HEX(sensor_read(0x28), 0x9A, "sensor_read(0x28)");
}

TEST("sensor_read: 끝나면 CS를 HIGH로 돌려놓는다") {
    sensor_read(0x0F);
    CHECK_EQ(bits, 16, "한 번 읽는 동안 생긴 SCK 상승 에지 수(2바이트)");
    CHECK_EQ(cs, 1, "sensor_read가 끝난 뒤의 CS");
}
`,
    hints: [
      "반복문을 `for (int i = 7; i >= 0; i--)`로 쓰면 `(out >> i) & 1`이 7번 비트부터 0번 비트까지 차례로 나옵니다.",
      "받은 값은 왼쪽으로 한 칸 밀고 빈자리에 새 비트를 넣어 만듭니다. `MISO`는 `SCK`를 내리기 전에 읽어야 합니다. 내리는 순간 센서가 다음 비트로 바꿉니다.",
      "비트를 붙이는 식은 `in = (uint8_t)(in << 1 | miso_read());`입니다. `sensor_read`는 `spi_transfer(0x80 | reg);`의 반환값을 버리고 `uint8_t value = spi_transfer(0x00);`을 씁니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

// ── 가상 센서: 고치지 않습니다 ──────────────────────────────
static uint8_t sensor_regs[128] = {[0x0F] = 0x33, [0x28] = 0x9A};
static int cs = 1, sck, mosi, bits, received, sending;

void mosi_write(int level) { mosi = level != 0; }
int miso_read(void) { return sending >> 7 & 1; }
void cs_write(int level) {
    if (cs && !level) bits = received = sending = 0;
    cs = level != 0;
}
void sck_write(int level) {
    int rising = !sck && level, falling = sck && !level;
    sck = level != 0;
    if (cs) return;                                            // 선택되지 않은 센서는 반응하지 않습니다.
    if (rising) {
        received = (received << 1 | mosi) & 0xFF;
        bits++;
    } else if (falling) {
        sending = sending << 1 & 0xFF;
        if (bits == 8 && received & 0x80) sending = sensor_regs[received & 0x7F];
    }
}
// ────────────────────────────────────────────────────────────

uint8_t spi_transfer(uint8_t out) {
    uint8_t in = 0;
    for (int i = 7; i >= 0; i--) {
        mosi_write((out >> i) & 1);
        sck_write(1);
        in = (uint8_t)(in << 1 | miso_read());
        sck_write(0);
    }
    return in;
}

uint8_t sensor_read(uint8_t reg) {
    cs_write(0);
    spi_transfer(0x80 | reg);
    uint8_t value = spi_transfer(0x00);
    cs_write(1);
    return value;
}

int main(void) {
    printf("WHO_AM_I = 0x%02X (33)\n", sensor_read(0x0F));
    printf("OUT_X    = 0x%02X (9A)\n", sensor_read(0x28));
    return 0;
}
`,
  },
]);
