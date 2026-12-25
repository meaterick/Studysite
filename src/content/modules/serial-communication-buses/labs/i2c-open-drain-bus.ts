import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "I2C 주소 바이트 패킹과 UM10204 풀업 저항 검증기",
    prompt: md`
I2C 드라이버 설정과 하드웨어 회로 검토에 쓰이는 두 함수를 완성합니다.

1. \`make_i2c_addr_byte(addr7, read=False)\`: 7비트 주소 \`addr7\`(\`0x08 ~ 0x77\`)과 읽기 여부 \`read\`(\`False\`=쓰기 0, \`True\`=읽기 1)를 받아 8비트 주소 바이트를 돌려줍니다.
2. \`check_i2c_pullup(rp_ohm, cb_pf, fast_mode=False, v_dd=3.3, v_ol=0.4, i_ol_ma=3.0)\`:
   - 최소 저항 \`rp_min = (v_dd - v_ol) / (i_ol_ma / 1000.0)\`
   - 최대 상승 시간 \`t_r_max_ns = 300.0 if fast_mode else 1000.0\`
   - 계산 상승 시간 \`t_r_ns = 0.8473 * rp_ohm * (cb_pf * 1e-12) * 1e9\`
   - \`rp_ohm >= rp_min\`이고 \`t_r_ns <= t_r_max_ns\`이면 \`True\`, 아니면 \`False\`와 계산된 \`t_r_ns\`를 튜플 \`(ok, round(t_r_ns, 1))\`로 돌려줍니다.
`,
    starter: py`
def make_i2c_addr_byte(addr7, read=False):
    # TODO: 7비트 주소를 왼쪽으로 1비트 시프트하고 read가 True면 최하위 비트를 1로 설정합니다.
    return 0

def check_i2c_pullup(rp_ohm, cb_pf, fast_mode=False, v_dd=3.3, v_ol=0.4, i_ol_ma=3.0):
    # TODO: rp_min, t_r_ns를 계산해 (적합 여부 bool, round(t_r_ns, 1))을 돌려줍니다.
    return False, 0.0

print(hex(make_i2c_addr_byte(0x48, False)), hex(make_i2c_addr_byte(0x48, True)))
print(check_i2c_pullup(4700, 100, fast_mode=False))
print(check_i2c_pullup(4700, 100, fast_mode=True))
`,
    tests: py`
@test("make_i2c_addr_byte: 쓰기(0)와 읽기(1) 주소 바이트")
def _():
    assert make_i2c_addr_byte(0x48, False) == 0x90
    assert make_i2c_addr_byte(0x48, True) == 0x91
    assert make_i2c_addr_byte(0x76, True) == 0xED

@test("check_i2c_pullup: Standard-mode vs Fast-mode 4.7k / 2.2k")
def _():
    assert check_i2c_pullup(4700, 100, fast_mode=False) == (True, 398.2)
    assert check_i2c_pullup(4700, 100, fast_mode=True) == (False, 398.2)
    assert check_i2c_pullup(2200, 100, fast_mode=True) == (True, 186.4)

@test("check_i2c_pullup: Rp가 너무 작아 싱크 전류 초과 시 False")
def _():
    ok, tr = check_i2c_pullup(500, 100, fast_mode=True)
    assert ok is False
    assert approx(tr, 42.4, 0.1)

@test("check_i2c_pullup: 최소 저항 약 967 Ω과 최대 상승 시간의 경계")
def _():
    assert check_i2c_pullup(1000, 100, fast_mode=True) == (True, 84.7)
    assert check_i2c_pullup(950, 100, fast_mode=True) == (False, 80.5)
    assert check_i2c_pullup(4700, 250) == (True, 995.6)
    assert check_i2c_pullup(4700, 252) == (False, 1003.5)
`,
    hints: [
      "`((addr7 & 0x7F) << 1) | (1 if read else 0)`으로 8비트 주소 바이트를 만듭니다.",
      "`cb_pf * 1e-12 * 1e9`는 간단히 `cb_pf * 1e-3`과 같습니다. 즉 `t_r_ns = 0.8473 * rp_ohm * cb_pf * 1e-3`입니다.",
      "`ok = (rp_ohm >= rp_min) and (t_r_ns <= t_r_max_ns)`로 두 조건을 모두 확인합니다.",
    ],
    solution: py`
def make_i2c_addr_byte(addr7, read=False):
    return ((addr7 & 0x7F) << 1) | (1 if read else 0)

def check_i2c_pullup(rp_ohm, cb_pf, fast_mode=False, v_dd=3.3, v_ol=0.4, i_ol_ma=3.0):
    rp_min = (v_dd - v_ol) / (i_ol_ma / 1000.0)
    t_r_max_ns = 300.0 if fast_mode else 1000.0
    t_r_ns = 0.8473 * rp_ohm * (cb_pf * 1e-12) * 1e9
    ok = (rp_ohm >= rp_min) and (t_r_ns <= t_r_max_ns)
    return ok, round(t_r_ns, 1)

print(hex(make_i2c_addr_byte(0x48, False)), hex(make_i2c_addr_byte(0x48, True)))
print(check_i2c_pullup(4700, 100, fast_mode=False))
print(check_i2c_pullup(4700, 100, fast_mode=True))
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "I2C 온도 센서에서 음수 온도까지 읽기",
    prompt: md`
온도 센서 TMP102에서 2바이트를 읽어 온도로 바꾸는 세 함수를 완성합니다. 이 센서의 7비트 주소는 \`0x48\`입니다. 소수를 쓰지 않고 정수로만 계산하기 위해 온도를 0.01도 단위로 나타냅니다. 따라서 25.00도는 2500입니다.

센서는 온도를 12비트 정수로 보내며, 이 정수의 1은 0.0625도입니다. 첫 바이트에는 위쪽 8비트가 들어 있습니다. 나머지 4비트는 둘째 바이트의 위쪽 4비트에 들어 있고, 아래쪽 4비트는 사용하지 않습니다.

12비트 정수는 음수도 나타낼 수 있는 **2의 보수(two's complement)** 방식으로 저장됩니다. 최상위 비트가 1이면 음수입니다. 이때 실제 값은 부호 없이 읽은 값에서 $2^{12} = 4096$을 뺀 값입니다.

| 받은 바이트 | 12비트 | 실제 값 | 온도 | \`tmp102_centi\`의 결과 |
| --- | --- | --- | ---: | ---: |
| \`0x19 0x00\` | \`0x190\` | $400$ | 25.00도 | 2500 |
| \`0xE7 0x00\` | \`0xE70\` | $3696 - 4096 = -400$ | -25.00도 | -2500 |

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`i2c_address_byte(addr7, read)\` | 7비트 주소, 읽기이면 \`true\`이고 쓰기이면 \`false\`인 값 | 버스로 보낼 주소 바이트 |
| \`tmp102_centi(msb, lsb)\` | 첫 바이트, 둘째 바이트 | 0.01도 단위의 온도 |
| \`read_temperature(addr7, centi)\` | 7비트 주소, 온도를 저장할 변수의 메모리 주소 | 센서가 응답하면 \`true\`, 아니면 \`false\` |

**규칙**

1. \`i2c_address_byte\`: 7비트 주소를 왼쪽으로 한 비트 옮기고, 0번 비트에 읽기이면 1, 쓰기이면 0을 저장합니다. \`0x48\`의 읽기 주소 바이트는 \`0x91\`입니다.
2. \`tmp102_centi\`: 두 바이트로 부호 있는 12비트 값을 만들고, 25를 곱한 뒤 4로 나눕니다. 0.0625도는 0.01도의 6.25배이고, 6.25는 $25 / 4$이기 때문입니다.
3. \`read_temperature\`: \`i2c_read\`로 2바이트를 읽습니다. 센서가 응답하면 온도를 \`*centi\`에 저장하고 \`true\`를 반환합니다. 응답하지 않으면 \`*centi\`를 바꾸지 않고 \`false\`를 반환합니다.

\`i2c_read(address_byte, data, count)\`는 시작 코드에 있는 함수입니다. 주소 바이트, 값을 저장할 배열, 읽을 바이트 수를 차례로 전달합니다. 센서가 ACK로 응답하면 배열에 값을 저장하고 \`true\`를 반환합니다. 응답이 없으면(NACK) \`false\`를 반환합니다.

세 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`msb << 8 \| lsb\` | \`msb\`를 왼쪽으로 8비트 옮기고 아래쪽 8비트에 \`lsb\`를 저장한 16비트 값입니다. |
| \`(int16_t)value\` | \`value\`를 부호 있는 16비트 정수로 바꿉니다. 최상위 비트가 1이면 음수가 됩니다. |
| \`uint8_t data[2];\` | 바이트 2개를 저장하는 배열 \`data\`를 만듭니다. |
| \`*centi = 2500;\` | 메모리 주소 \`centi\`에 있는 변수에 2500을 저장합니다. |

시작 코드의 "가상 I2C 버스"는 센서의 응답을 재현하는 부분이므로 고치지 않습니다. \`main\`이 출력하는 괄호 안의 값은 올바른 결과입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 I2C 버스: 고치지 않습니다 ──────────────────────────
static uint8_t tmp102_reg[2] = {0x19, 0x00};                   // 센서의 온도 레지스터
bool i2c_read(uint8_t address_byte, uint8_t *data, size_t count) {
    if (address_byte != 0x91) return false;                    // 0x48번 장치의 읽기 주소 바이트가 아니면 NACK
    for (size_t i = 0; i < count; i++) data[i] = tmp102_reg[i % 2];
    return true;
}
// ────────────────────────────────────────────────────────────

uint8_t i2c_address_byte(uint8_t addr7, bool read) {
    // TODO: 주소를 왼쪽으로 한 비트 옮기고, 0번 비트에 읽기 1 또는 쓰기 0을 저장합니다.
    return 0;
}

int32_t tmp102_centi(uint8_t msb, uint8_t lsb) {
    // TODO: 두 바이트로 부호 있는 12비트 값을 만들고 0.01도 단위로 바꿉니다.
    return 0;
}

bool read_temperature(uint8_t addr7, int32_t *centi) {
    // TODO: 2바이트를 읽고, 센서가 응답했을 때만 *centi에 온도를 저장합니다.
    return false;
}

int main(void) {
    int32_t centi = 0;
    printf("주소 바이트: 0x%02X (91)\n", i2c_address_byte(0x48, true));
    printf("-25도: %d (-2500)\n", tmp102_centi(0xE7, 0x00));
    if (read_temperature(0x48, &centi)) {
        printf("현재 온도: %d (2500)\n", centi);
    } else {
        printf("센서가 응답하지 않습니다.\n");
    }
    return 0;
}
`,
    tests: c`
TEST("i2c_address_byte: 0x48의 주소 바이트는 쓰기 0x90, 읽기 0x91") {
    CHECK_HEX(i2c_address_byte(0x48, false), 0x90, "i2c_address_byte(0x48, false)");
    CHECK_HEX(i2c_address_byte(0x48, true), 0x91, "i2c_address_byte(0x48, true)");
}

TEST("tmp102_centi: 0x19 0x00은 25.00도") {
    CHECK_EQ(tmp102_centi(0x19, 0x00), 2500, "tmp102_centi(0x19, 0x00)");
    CHECK_EQ(tmp102_centi(0x7F, 0xF0), 12793, "tmp102_centi(0x7F, 0xF0) — 가장 높은 127.9375도");
}

TEST("tmp102_centi: 둘째 바이트의 위쪽 4비트도 계산에 포함한다") {
    CHECK_EQ(tmp102_centi(0x19, 0x80), 2550, "tmp102_centi(0x19, 0x80) — 12비트 값 408");
}

TEST("tmp102_centi: 0xE7 0x00은 음수인 -25.00도") {
    CHECK_EQ(tmp102_centi(0xE7, 0x00), -2500, "tmp102_centi(0xE7, 0x00) — 부호 없는 값으로 계산하면 23100");
    CHECK_EQ(tmp102_centi(0xFF, 0xC0), -25, "tmp102_centi(0xFF, 0xC0) — 12비트 값 -4");
}

TEST("read_temperature: 센서가 응답하면 온도를 저장하고 true를 반환한다") {
    int32_t centi = 1;
    tmp102_reg[0] = 0xF6;
    CHECK(read_temperature(0x48, &centi), "0x48번 센서는 응답하므로 true를 반환해야 합니다. 주소 바이트가 0x91인지 확인하십시오.");
    CHECK_EQ(centi, -1000, "센서가 0xF6 0x00을 보냈을 때의 *centi");
}

TEST("read_temperature: 응답이 없으면 false를 반환하고 *centi를 바꾸지 않는다") {
    int32_t centi = 1234;
    CHECK(!read_temperature(0x49, &centi), "주소가 0x49인 장치는 없으므로 false를 반환해야 합니다.");
    CHECK_EQ(centi, 1234, "false를 반환한 뒤의 *centi(호출하기 전의 값 1234)");
}
`,
    hints: [
      "`i2c_address_byte`, `tmp102_centi`, `read_temperature` 순서로 완성합니다. `tmp102_centi`에서는 먼저 `msb`를 왼쪽으로 8비트 옮기고 `lsb`와 OR해 16비트 값을 만듭니다. 이 값을 `int16_t`로 바꾼 다음 오른쪽으로 4비트 옮기면 부호가 유지된 12비트 값이 됩니다.",
      "`int16_t`로 바꾸기 전에 오른쪽으로 옮기면 음수가 큰 양수로 계산됩니다. `0xE7 0x00`의 결과가 23100이면 이 순서를 확인합니다. `i2c_read`가 `false`를 반환하면 배열에 값이 저장되지 않으므로, 온도를 계산하지 않고 바로 `false`를 반환합니다.",
      "주소 바이트는 `return (uint8_t)(addr7 << 1 | (read ? 1 : 0));`입니다. `read ? 1 : 0`은 `read`가 `true`이면 1, 아니면 0입니다. 12비트 값은 `int16_t raw = (int16_t)(msb << 8 | lsb) >> 4;`로 만들고 `return raw * 25 / 4;`로 바꿉니다. 마지막 함수의 조건은 `if (!i2c_read(i2c_address_byte(addr7, true), data, 2))`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 I2C 버스: 고치지 않습니다 ──────────────────────────
static uint8_t tmp102_reg[2] = {0x19, 0x00};                   // 센서의 온도 레지스터
bool i2c_read(uint8_t address_byte, uint8_t *data, size_t count) {
    if (address_byte != 0x91) return false;                    // 0x48번 장치의 읽기 주소 바이트가 아니면 NACK
    for (size_t i = 0; i < count; i++) data[i] = tmp102_reg[i % 2];
    return true;
}
// ────────────────────────────────────────────────────────────

uint8_t i2c_address_byte(uint8_t addr7, bool read) {
    return (uint8_t)(addr7 << 1 | (read ? 1 : 0));
}

int32_t tmp102_centi(uint8_t msb, uint8_t lsb) {
    int16_t raw = (int16_t)(msb << 8 | lsb) >> 4;
    return raw * 25 / 4;
}

bool read_temperature(uint8_t addr7, int32_t *centi) {
    uint8_t data[2];
    if (!i2c_read(i2c_address_byte(addr7, true), data, 2)) {
        return false;
    }
    *centi = tmp102_centi(data[0], data[1]);
    return true;
}

int main(void) {
    int32_t centi = 0;
    printf("주소 바이트: 0x%02X (91)\n", i2c_address_byte(0x48, true));
    printf("-25도: %d (-2500)\n", tmp102_centi(0xE7, 0x00));
    if (read_temperature(0x48, &centi)) {
        printf("현재 온도: %d (2500)\n", centi);
    } else {
        printf("센서가 응답하지 않습니다.\n");
    }
    return 0;
}
`,
  },
]);
