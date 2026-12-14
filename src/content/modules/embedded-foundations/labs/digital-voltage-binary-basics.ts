import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "8개 LED 패턴을 바이트 정수와 16진수로 변환하기",
    prompt: md`
8개의 LED(\`bit 7\`부터 \`bit 0\` 순서) 상태를 1바이트 정수(\`0 ~ 255\`) 및 16진수 문자열과 서로 바꾸는 두 함수를 완성합니다.

1. \`leds_to_byte(bits)\`: 길이가 8인 리스트 \`bits\`(각 원소는 \`0\` 또는 \`1\`, 인덱스 0이 최상위 \`bit 7\`, 인덱스 7이 최하위 \`bit 0\`)를 받아 해당하는 정수(\`0 ~ 255\`)를 돌려줍니다.
   - 예: \`[0, 0, 1, 0, 1, 1, 0, 1]\` → \`45\` (\`0x2D\`)
2. \`byte_to_hex(n)\`: \`0 ~ 255\` 범위의 정수 \`n\`을 항상 2자리 대문자 16진수 표기 \`"0xXX"\` 문자열로 돌려줍니다.
   - 예: \`5\` → \`"0x05"\`, \`45\` → \`"0x2D"\`, \`255\` → \`"0xFF"\`
`,
    starter: py`
def leds_to_byte(bits):
    # TODO: 8개 비트 리스트([b7, b6, ..., b0])를 0~255 정수로 변환합니다.
    return 0

def byte_to_hex(n):
    # TODO: 0~255 정수를 "0x05", "0x2D" 형식의 문자열로 반환합니다.
    return ""

print(leds_to_byte([0, 0, 1, 0, 1, 1, 0, 1]))
print(byte_to_hex(5), byte_to_hex(45))
`,
    tests: py`
@test("leds_to_byte: 0b0010_1101 -> 45")
def _():
    assert leds_to_byte([0, 0, 1, 0, 1, 1, 0, 1]) == 45

@test("leds_to_byte: 경계값 0, 1, 128, 255")
def _():
    assert leds_to_byte([0, 0, 0, 0, 0, 0, 0, 0]) == 0
    assert leds_to_byte([0, 0, 0, 0, 0, 0, 0, 1]) == 1
    assert leds_to_byte([1, 0, 0, 0, 0, 0, 0, 0]) == 128
    assert leds_to_byte([1, 1, 1, 1, 1, 1, 1, 1]) == 255

@test("byte_to_hex: 2자리 대문자 0x 표기")
def _():
    assert byte_to_hex(0) == "0x00"
    assert byte_to_hex(5) == "0x05"
    assert byte_to_hex(45) == "0x2D"
    assert byte_to_hex(165) == "0xA5"
    assert byte_to_hex(255) == "0xFF"
`,
    hints: [
      "왼쪽부터 자리값을 누적할 때 `total = 0`에서 시작해 각 비트 `b`마다 `total = total * 2 + b`를 반복하면 됩니다.",
      "파이썬 f-string 포맷 `f\"0x{n:02X}\"`은 정수를 0으로 채운 2자리 대문자 16진수로 변환합니다.",
    ],
    solution: py`
def leds_to_byte(bits):
    total = 0
    for b in bits:
        total = total * 2 + b
    return total

def byte_to_hex(n):
    return f"0x{n:02X}"

print(leds_to_byte([0, 0, 1, 0, 1, 1, 0, 1]))
print(byte_to_hex(5), byte_to_hex(45))
`,
  },
]);
