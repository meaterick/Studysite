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
온도 센서 TMP102(주소 \`0x48\`)는 온도를 2바이트로 보냅니다. 12비트 2의 보수 값이 **위쪽 12비트**에 들어 있고, 1은 0.0625도입니다.

| 받은 바이트 | 12비트 값 | 온도 | \`tmp102_centi\`의 결과 |
| --- | ---: | ---: | ---: |
| \`0x19 0x00\` | 400 | 25.00도 | 2500 |
| \`0xE7 0x00\` | -400 | -25.00도 | -2500 |

1. \`i2c_address_byte(addr7, read)\`: 7비트 주소를 왼쪽으로 한 칸 밀고, 읽기이면 0번 비트를 1로 만듭니다.
2. \`tmp102_centi(msb, lsb)\`: 두 바이트를 0.01도 단위의 정수로 바꿉니다. 12비트 값에 25를 곱하고 4로 나눕니다.
3. \`read_temperature(addr7, centi)\`: \`i2c_read(주소 바이트, 배열, 바이트 수)\`로 2바이트를 읽어 \`*centi\`에 온도를 쓰고 \`true\`를 돌려줍니다. 센서가 응답하지 않으면(NACK) \`*centi\`를 바꾸지 않고 \`false\`를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 I2C 버스: 고치지 않습니다 ──────────────────────────
static uint8_t tmp102_reg[2] = {0x19, 0x00};                   // 온도 레지스터
bool i2c_read(uint8_t address_byte, uint8_t *data, size_t count) {
    if (address_byte != 0x91) return false;                    // 0x48번 장치의 읽기 주소가 아니면 NACK
    for (size_t i = 0; i < count; i++) data[i] = tmp102_reg[i % 2];
    return true;
}
// ────────────────────────────────────────────────────────────

uint8_t i2c_address_byte(uint8_t addr7, bool read) {
    // TODO: 7비트 주소와 읽기/쓰기 비트를 합칩니다.
    return 0;
}

int32_t tmp102_centi(uint8_t msb, uint8_t lsb) {
    // TODO: 두 바이트를 부호 있는 12비트 값으로 만들고 0.01도 단위로 바꿉니다.
    return 0;
}

bool read_temperature(uint8_t addr7, int32_t *centi) {
    // TODO: 2바이트를 읽고, 응답이 있을 때만 *centi에 씁니다.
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
TEST("i2c_address_byte: 0x48은 쓰기 0x90, 읽기 0x91") {
    CHECK_HEX(i2c_address_byte(0x48, false), 0x90, "i2c_address_byte(0x48, false)");
    CHECK_HEX(i2c_address_byte(0x48, true), 0x91, "i2c_address_byte(0x48, true)");
}

TEST("tmp102_centi: 0x19 0x00은 25.00도") {
    CHECK_EQ(tmp102_centi(0x19, 0x00), 2500, "tmp102_centi(0x19, 0x00)");
    CHECK_EQ(tmp102_centi(0x7F, 0xF0), 12793, "tmp102_centi(0x7F, 0xF0) — 가장 높은 127.9375도");
}

TEST("tmp102_centi: 아래 바이트의 위쪽 4비트까지 쓴다") {
    CHECK_EQ(tmp102_centi(0x19, 0x80), 2550, "tmp102_centi(0x19, 0x80) — 12비트 값 408");
}

TEST("tmp102_centi: 0xE7 0x00은 음수인 -25.00도") {
    CHECK_EQ(tmp102_centi(0xE7, 0x00), -2500, "tmp102_centi(0xE7, 0x00) — 부호를 살리지 않으면 23100");
    CHECK_EQ(tmp102_centi(0xFF, 0xC0), -25, "tmp102_centi(0xFF, 0xC0) — 12비트 값 -4");
}

TEST("read_temperature: 센서가 응답하면 온도를 쓰고 true") {
    int32_t centi = 1;
    tmp102_reg[0] = 0xF6;
    CHECK(read_temperature(0x48, &centi), "0x48번 센서는 응답하므로 true를 돌려주어야 합니다. 주소 바이트가 0x91인지 확인하십시오.");
    CHECK_EQ(centi, -1000, "센서 값이 0xF6 0x00일 때의 *centi");
}

TEST("read_temperature: 응답이 없으면 false이고 *centi는 그대로") {
    int32_t centi = 1234;
    CHECK(!read_temperature(0x49, &centi), "0x49번에는 장치가 없으므로 false를 돌려주어야 합니다.");
    CHECK_EQ(centi, 1234, "*centi(처음 1234)");
}
`,
    hints: [
      "먼저 `msb`를 8칸 밀고 `lsb`를 OR해 16비트로 합칩니다. 이 값을 `int16_t`로 바꾸면 최상위 비트가 부호가 되고, 거기서 오른쪽으로 4칸 시프트하면 부호가 유지된 12비트 값이 됩니다.",
      "`int16_t`로 바꾸기 전에 시프트하면 음수가 큰 양수로 읽힙니다. `i2c_read`가 `false`를 돌려주면 배열에 아무 값도 들어 있지 않으므로 바로 `false`를 돌려줍니다.",
      "`int16_t raw = (int16_t)(msb << 8 | lsb) >> 4;`로 값을 만들고 `return raw * 25 / 4;`로 바꿉니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 I2C 버스: 고치지 않습니다 ──────────────────────────
static uint8_t tmp102_reg[2] = {0x19, 0x00};                   // 온도 레지스터
bool i2c_read(uint8_t address_byte, uint8_t *data, size_t count) {
    if (address_byte != 0x91) return false;                    // 0x48번 장치의 읽기 주소가 아니면 NACK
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
