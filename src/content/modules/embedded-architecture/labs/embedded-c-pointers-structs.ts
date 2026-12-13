import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "구조체 레지스터 오프셋과 리틀 엔디언 포인터 접근",
    prompt: md`

32비트 주변장치 레지스터 구조체(\`uint32_t\` 필드들이 순서대로 4바이트 간격 배치)와 바이트 주소 지정 RAM(\`bytearray\`)을 시뮬레이션하는 세 함수를 작성합니다.

1. \`reg_address(base_addr, fields, target_field)\`: \`fields\`(레지스터 이름 리스트, 각 4바이트 \`uint32_t\`)에서 \`target_field\`의 실제 메모리 주소(\`base_addr + index * 4\`)를 돌려줍니다.
2. \`write_u32_le(ram, offset, value)\`: \`ram\`(\`bytearray\`)의 \`offset\`부터 4바이트에 부호 없는 32비트 정수 \`value\`를 **리틀 엔디언**으로 씁니다.
3. \`read_u32_le(ram, offset)\`: \`ram\`의 \`offset\`부터 4바이트를 리틀 엔디언 부호 없는 32비트 정수로 읽어 돌려줍니다.
`,
    starter: py`
def reg_address(base_addr, fields, target_field):
    """32비트 레지스터 구조체에서 target_field의 메모리 주소를 계산한다."""
    # TODO: fields.index(target_field)에 4를 곱해 base_addr에 더합니다.
    return 0

def write_u32_le(ram, offset, value):
    """ram[offset:offset+4]에 32비트 정수를 리틀 엔디언으로 기록한다."""
    # TODO: 최하위 바이트부터 4바이트를 ram에 기록합니다.
    pass

def read_u32_le(ram, offset):
    """ram[offset:offset+4]에서 32비트 정수를 리틀 엔디언으로 읽는다."""
    # TODO: 4바이트를 리틀 엔디언 정수로 합쳐 돌려줍니다.
    return 0

gpio_fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
print(hex(reg_address(0x40020000, gpio_fields, "ODR")))

ram = bytearray(16)
write_u32_le(ram, 4, 0x12345678)
print([hex(b) for b in ram[4:8]], hex(read_u32_le(ram, 4)))
`,
    tests: py`
@test("reg_address: GPIOA->ODR 오프셋 0x14, BSRR 오프셋 0x18 계산")
def _():
    fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
    assert reg_address(0x40020000, fields, "MODER") == 0x40020000
    assert reg_address(0x40020000, fields, "ODR") == 0x40020014
    assert reg_address(0x40020000, fields, "BSRR") == 0x40020018

@test("write_u32_le / read_u32_le: 리틀 엔디언 바이트 배치 및 왕복 복원")
def _():
    ram = bytearray(12)
    write_u32_le(ram, 4, 0x12345678)
    assert list(ram[4:8]) == [0x78, 0x56, 0x34, 0x12]
    assert read_u32_le(ram, 4) == 0x12345678
    write_u32_le(ram, 0, 0xA0B0C0D0)
    assert read_u32_le(ram, 0) == 0xA0B0C0D0
`,
    hints: [
      "`reg_address`는 `base_addr + fields.index(target_field) * 4`입니다.",
      "`write_u32_le`는 `for i in range(4): ram[offset + i] = (value >> (8 * i)) & 0xFF`로 최하위 바이트부터 채웁니다.",
      "`read_u32_le`는 `sum(ram[offset + i] << (8 * i) for i in range(4))`로 4바이트를 합칩니다.",
    ],
    solution: py`
def reg_address(base_addr, fields, target_field):
    """32비트 레지스터 구조체에서 target_field의 메모리 주소를 계산한다."""
    return base_addr + fields.index(target_field) * 4

def write_u32_le(ram, offset, value):
    """ram[offset:offset+4]에 32비트 정수를 리틀 엔디언으로 기록한다."""
    for i in range(4):
        ram[offset + i] = (value >> (8 * i)) & 0xFF

def read_u32_le(ram, offset):
    """ram[offset:offset+4]에서 32비트 정수를 리틀 엔디언으로 읽는다."""
    return sum(ram[offset + i] << (8 * i) for i in range(4))

gpio_fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
print(hex(reg_address(0x40020000, gpio_fields, "ODR")))

ram = bytearray(16)
write_u32_le(ram, 4, 0x12345678)
print([hex(b) for b in ram[4:8]], hex(read_u32_le(ram, 4)))
`,
  },
  {
    key: "ex2",
    title: "일반 제어 레지스터 RMW와 W1C(Write-1-to-Clear) 플래그 해제 비교",
    prompt: md`

하드웨어 레지스터에는 쓰기 규칙이 다른 두 종류가 있습니다.

1. \`set_bitfield(reg, shift, width, value)\`: 일반 제어 레지스터에서 \`shift\` 위치부터 \`width\`비트 구간만 0으로 지운 뒤 \`value\`를 기록한 32비트 결과를 돌려줍니다.
2. \`w1c_write(pending_flags, write_mask)\`: **Write-1-to-Clear(W1C)** 인터럽트 보류 레지스터에 \`write_mask\`를 썼을 때 남는 보류 플래그(\`pending_flags & ~write_mask\`)를 돌려줍니다.
   - 예: \`pending_flags = 0b1010\`(1번·3번 보류)일 때 \`1 << 1\`만 쓰면 1번만 해제되어 \`0b1000\`이 남습니다. 반면 실수로 \`pending_flags | (1 << 1)\`을 쓰면 3번까지 함께 지워지는 버그가 납니다.
`,
    starter: py`
def set_bitfield(reg, shift, width, value):
    """일반 레지스터의 [shift + width - 1 : shift] 비트 필드만 value로 교체한다."""
    # TODO: width비트 마스크를 만들어 지우고 새 값을 시프트해 OR합니다.
    return 0

def w1c_write(pending_flags, write_mask):
    """W1C 레지스터에 write_mask를 기록한 뒤 남아 있는 보류 플래그를 반환한다."""
    # TODO: 1이 쓰인 비트만 0으로 해제합니다.
    return 0

print(hex(set_bitfield(0x0000_00F0, 4, 2, 0b10)))
print(bin(w1c_write(0b1010, 1 << 1)))
print(bin(w1c_write(0b1010, 0b1010 | (1 << 1))))
`,
    tests: py`
@test("set_bitfield: 대상 비트 필드만 교체하고 주변 비트 보존")
def _():
    assert set_bitfield(0xFF, 4, 2, 0b10) == 0xEF
    assert set_bitfield(0x00, 8, 4, 0xA) == 0x0A00

@test("w1c_write: 단일 비트 쓰기는 다른 보류 비트를 보존, |= 패턴은 함께 지움")
def _():
    assert w1c_write(0b1010, 1 << 1) == 0b1000
    assert w1c_write(0b1010, 0b1010 | (1 << 1)) == 0b0000
`,
    hints: [
      "`mask = ((1 << width) - 1) << shift`로 `width`비트 마스크를 만듭니다.",
      "`set_bitfield`는 `(reg & ~mask) | ((value << shift) & mask)`, `w1c_write`는 `pending_flags & ~write_mask`입니다.",
    ],
    solution: py`
def set_bitfield(reg, shift, width, value):
    """일반 레지스터의 [shift + width - 1 : shift] 비트 필드만 value로 교체한다."""
    mask = ((1 << width) - 1) << shift
    return (reg & ~mask) | ((value << shift) & mask)

def w1c_write(pending_flags, write_mask):
    """W1C 레지스터에 write_mask를 기록한 뒤 남아 있는 보류 플래그를 반환한다."""
    return pending_flags & ~write_mask

print(hex(set_bitfield(0x0000_00F0, 4, 2, 0b10)))
print(bin(w1c_write(0b1010, 1 << 1)))
print(bin(w1c_write(0b1010, 0b1010 | (1 << 1))))
`,
  },
]);
