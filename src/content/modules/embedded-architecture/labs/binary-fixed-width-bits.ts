import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex0",
    title: "준비: 단일 비트 설정과 해제",
    prompt: md`
8비트 레지스터 값 \`reg\`에서 지정한 비트 위치만 바꾸는 두 함수를 완성합니다.

1. \`set_bit(reg, bit)\`: \`bit\` 위치의 비트만 1로 설정한 8비트 정수(\`& 0xFF\`)를 돌려줍니다.
2. \`clear_bit(reg, bit)\`: \`bit\` 위치의 비트만 0으로 해제한 8비트 정수를 돌려줍니다.
`,
    starter: py`
def set_bit(reg, bit):
    return 0  # TODO: reg의 bit 위치를 1로 설정합니다.

def clear_bit(reg, bit):
    return 0  # TODO: reg의 bit 위치를 0으로 해제합니다.

print(hex(set_bit(0x25, 3)), hex(clear_bit(0x25, 2)))
`,
    tests: py`
@test("set_bit: 0x25의 3번 비트 설정 → 0x2D")
def _():
    assert set_bit(0x25, 3) == 0x2D, f"결과: {hex(set_bit(0x25, 3))}"
    assert set_bit(0x00, 7) == 0x80, f"7번 비트: {hex(set_bit(0x00, 7))}"

@test("clear_bit: 0x25의 2번 비트 해제 → 0x21")
def _():
    assert clear_bit(0x25, 2) == 0x21, f"결과: {hex(clear_bit(0x25, 2))}"
    assert clear_bit(0xFF, 0) == 0xFE, f"0번 비트: {hex(clear_bit(0xFF, 0))}"
`,
    hints: [
      "비트 위치 `bit`의 마스크는 `1 << bit`로 만듭니다.",
      "설정은 `|`, 해제는 `& ~`를 쓰고 마지막에 `& 0xFF`로 8비트 범위를 유지합니다.",
    ],
    solution: py`
def set_bit(reg, bit):
    return (reg | (1 << bit)) & 0xFF

def clear_bit(reg, bit):
    return (reg & ~(1 << bit)) & 0xFF

print(hex(set_bit(0x25, 3)), hex(clear_bit(0x25, 2)))
`,
  },
  {
    key: "ex1",
    title: "비트 필드 갱신과 16비트 센서 값 복원",
    prompt: md`
하드웨어 제어 레지스터의 멀티비트 필드를 안전하게 수정하고, 센서에서 받은 두 바이트를 부호 있는 16비트 정수로 복원하는 함수를 완성합니다.

1. \`write_field(reg, lsb, width, value)\`: \`reg\`에서 \`lsb\`부터 \`width\`비트 구간을 먼저 0으로 지운 뒤 \`value\`를 기록한 32비트 정수를 돌려줍니다. 다른 비트는 바뀌지 않아야 합니다.
2. \`decode_int16_le(low_byte, high_byte)\`: 리틀 엔디언으로 들어온 두 바이트(\`0..255\`)를 16비트 2의 보수 정수(\`-32768..32767\`)로 변환해 돌려줍니다.
`,
    starter: py`
def write_field(reg, lsb, width, value):
    # TODO: width비트 마스크 ((1 << width) - 1)를 만들어 해당 구간을 지운 뒤 value를 기록합니다.
    return reg

def decode_int16_le(low_byte, high_byte):
    # TODO: 리틀 엔디언으로 16비트 조합 후 최상위 비트(0x8000)가 1이면 0x10000을 뺍니다.
    return 0

print(hex(write_field(0x0000_00F5, 4, 3, 2)))
print(decode_int16_le(0xF6, 0xFF))
`,
    tests: py`
@test("write_field: 기존 1 비트를 지우고 새 값 기록")
def _():
    got = write_field(0xF5, 4, 3, 2)
    assert got == 0xA5, f"기대 0xA5, 결과 {hex(got)}"

@test("write_field: 다른 비트 보존과 value 마스킹")
def _():
    got = write_field(0x1234_5678, 8, 4, 0xA)
    assert got == 0x1234_5A78, f"결과 {hex(got)}"
    got2 = write_field(0x0000_00FF, 0, 4, 0x15)
    assert got2 == 0x0000_00F5, f"상위 초과 비트 마스킹 결과 {hex(got2)}"

@test("decode_int16_le: 양수와 음수 2의 보수 복원")
def _():
    assert decode_int16_le(0x34, 0x12) == 0x1234
    assert decode_int16_le(0xF6, 0xFF) == -10
    assert decode_int16_le(0x00, 0x80) == -32768
    assert decode_int16_le(0xFF, 0x7F) == 32767
`,
    hints: [
      "`mask = (1 << width) - 1`은 하위 `width`비트가 모두 1인 마스크입니다. `(mask << lsb)`로 대상 구간을 지정합니다.",
      "대상 구간을 지우는 식은 `reg & ~(mask << lsb)`이고, 새 값은 `((value & mask) << lsb)`로 OR합니다.",
      "리틀 엔디언 16비트 부호 없는 값은 `raw = (low_byte & 0xFF) | ((high_byte & 0xFF) << 8)`이며, `raw >= 0x8000`이면 `raw - 0x10000`이 음수 값입니다.",
    ],
    solution: py`
def write_field(reg, lsb, width, value):
    mask = (1 << width) - 1
    return (reg & ~(mask << lsb)) | ((value & mask) << lsb)

def decode_int16_le(low_byte, high_byte):
    raw = (low_byte & 0xFF) | ((high_byte & 0xFF) << 8)
    return raw - 0x10000 if raw & 0x8000 else raw

print(hex(write_field(0x0000_00F5, 4, 3, 2)))
print(decode_int16_le(0xF6, 0xFF))
`,
  },
]);
