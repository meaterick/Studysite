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
SPI 전용 회로를 쓰지 않고, GPIO 핀의 출력을 코드로 직접 바꾸어 센서의 레지스터를 읽는 두 함수를 완성합니다. 통신 방식은 SPI Mode 0입니다. 센서는 \`SCK\`가 LOW에서 HIGH로 바뀌는 **상승 에지**에서 \`MOSI\`를 읽습니다. \`SCK\`가 HIGH에서 LOW로 바뀌는 **하강 에지**에서는 다음 비트를 \`MISO\`로 출력합니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`spi_transfer(out)\` | 센서에 보낼 바이트 | 보내는 동안 받은 바이트 |
| \`sensor_read(reg)\` | 읽을 레지스터의 번호 | 그 레지스터의 값 |

핀은 시작 코드에 있는 다음 함수로 다룹니다. \`level\`에는 HIGH이면 1, LOW이면 0을 전달합니다.

| 함수 | 동작 |
| --- | --- |
| \`cs_write(level)\` | \`CS\` 핀의 출력을 정합니다. LOW인 동안 센서가 선택됩니다. |
| \`sck_write(level)\` | \`SCK\` 핀의 출력을 정합니다. |
| \`mosi_write(level)\` | \`MOSI\` 핀의 출력을 정합니다. |
| \`miso_read()\` | \`MISO\` 핀의 값 0 또는 1을 반환합니다. |

**규칙**

1. \`spi_transfer(out)\`: 최상위 비트(MSB)인 7번 비트부터 0번 비트까지, 비트마다 다음 순서를 반복합니다.
   - \`MOSI\`에 보낼 비트를 출력합니다.
   - \`SCK\`를 HIGH로 바꿉니다.
   - \`MISO\`를 읽습니다. 지금까지 받은 값을 왼쪽으로 한 비트 옮기고, 읽은 비트를 0번 비트에 저장합니다.
   - \`SCK\`를 LOW로 바꿉니다.
2. \`sensor_read(reg)\`: 다음 순서로 레지스터 하나를 읽습니다.
   - \`CS\`를 LOW로 바꿉니다.
   - 레지스터 번호를 \`0x80\`과 OR해 보냅니다. 이 센서는 첫 바이트의 7번 비트가 1이면 읽기 요청으로 처리합니다.
   - 더미 바이트 \`0x00\`을 보내면서 레지스터의 값을 받습니다. 더미 바이트는 센서가 사용하지 않는 값입니다. MCU가 바이트를 보낼 때만 \`SCK\`가 바뀌므로, 값을 받을 때도 바이트를 보내야 합니다.
   - \`CS\`를 HIGH로 바꾸고 받은 값을 반환합니다.

예를 들어 \`sensor_read(0x0F)\`는 \`0x8F\`와 \`0x00\`을 차례로 보내고 \`0x33\`을 반환합니다.

두 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`for (int i = 7; i >= 0; i--) { … }\` | \`i\`를 7부터 0까지 1씩 줄이며 중괄호 안의 문장을 8번 반복합니다. |
| \`(out >> i) & 1\` | \`out\`의 \`i\`번 비트입니다. 오른쪽으로 \`i\`비트 옮긴 뒤 0번 비트만 남깁니다. |
| \`in << 1 \| bit\` | \`in\`을 왼쪽으로 한 비트 옮기고, 비어 있는 0번 비트에 \`bit\`를 저장한 값입니다. |

시작 코드의 "가상 센서"는 센서의 동작을 재현하는 부분이므로 읽거나 고치지 않아도 됩니다. \`0x0F\`번 레지스터 \`WHO_AM_I\`에는 센서의 종류를 나타내는 값이, \`0x28\`번 레지스터 \`OUT_X\`에는 측정값이 저장되어 있습니다. \`main\`이 출력하는 괄호 안의 값은 올바른 결과입니다.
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
    if (cs) return;                                            // CS가 HIGH이면 센서는 SCK의 변화를 무시합니다.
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
    // TODO: 7번 비트부터 0번 비트까지 8번 반복하며 한 비트씩 보내고 받습니다.
    return 0;
}

uint8_t sensor_read(uint8_t reg) {
    // TODO: CS를 LOW로 바꾸고 레지스터 번호와 더미 바이트를 차례로 보냅니다.
    //       CS를 HIGH로 바꾸고 받은 값을 반환합니다.
    return 0;
}

int main(void) {
    printf("WHO_AM_I = 0x%02X (33)\n", sensor_read(0x0F));
    printf("OUT_X    = 0x%02X (9A)\n", sensor_read(0x28));
    return 0;
}
`,
    tests: c`
TEST("spi_transfer: 클록을 8번 출력하고 SCK를 LOW로 끝낸다") {
    cs_write(0);
    spi_transfer(0x00);
    CHECK_EQ(bits, 8, "spi_transfer를 한 번 호출했을 때의 SCK 상승 에지 수");
    CHECK_EQ(sck, 0, "spi_transfer가 끝난 뒤의 SCK(LOW는 0)");
}

TEST("spi_transfer: 최상위 비트부터 보낸다") {
    cs_write(0);
    spi_transfer(0x2D);
    CHECK_HEX(received, 0x2D, "0x2D를 보냈을 때 센서가 받은 값(0번 비트부터 보내면 0xB4)");
}

TEST("spi_transfer: 보내는 동안 받은 바이트를 반환한다") {
    cs_write(0);
    spi_transfer(0x80 | 0x28);
    CHECK_HEX(spi_transfer(0x00), 0x9A, "0x28번 레지스터의 읽기를 요청한 뒤 더미 바이트를 보내면서 받은 값");
}

TEST("sensor_read: 0x0F번 레지스터는 0x33, 0x28번 레지스터는 0x9A") {
    CHECK_HEX(sensor_read(0x0F), 0x33, "sensor_read(0x0F)");
    CHECK_HEX(sensor_read(0x28), 0x9A, "sensor_read(0x28)");
}

TEST("sensor_read: 2바이트를 보낸 뒤 CS를 HIGH로 바꾼다") {
    sensor_read(0x0F);
    CHECK_EQ(bits, 16, "sensor_read를 한 번 호출했을 때의 SCK 상승 에지 수(2바이트)");
    CHECK_EQ(cs, 1, "sensor_read가 끝난 뒤의 CS(HIGH는 1)");
}
`,
    hints: [
      "`spi_transfer`부터 완성합니다. 받은 값을 저장할 변수 `in`을 0으로 만들고, `for (int i = 7; i >= 0; i--)`로 8번 반복합니다. 반복할 때마다 `MOSI` 출력, `SCK` HIGH, `MISO` 읽기, `SCK` LOW를 이 순서로 실행합니다. 보낼 비트는 `(out >> i) & 1`입니다.",
      "`MISO`는 `SCK`를 LOW로 바꾸기 **전에** 읽습니다. LOW로 바꾸는 순간 센서가 다음 비트를 출력하기 때문입니다. 받은 값은 먼저 왼쪽으로 한 비트 옮긴 다음 새 비트를 0번 비트에 저장합니다. `sensor_read`에서 첫 번째 `spi_transfer`의 반환값은 레지스터의 값이 아니므로 사용하지 않습니다.",
      "반복문 안에서 `mosi_write((out >> i) & 1);`, `sck_write(1);`을 실행합니다. 이어서 `in = (uint8_t)(in << 1 | miso_read());`와 `sck_write(0);`을 실행합니다. `sensor_read`는 `cs_write(0);`과 `spi_transfer(0x80 | reg);`로 시작합니다. 값은 `uint8_t value = spi_transfer(0x00);`으로 받고, `cs_write(1);` 다음에 `value`를 반환합니다.",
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
    if (cs) return;                                            // CS가 HIGH이면 센서는 SCK의 변화를 무시합니다.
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
