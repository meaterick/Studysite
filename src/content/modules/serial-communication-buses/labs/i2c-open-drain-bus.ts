import { defineExercises, md, py } from "../../../kit";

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
]);
