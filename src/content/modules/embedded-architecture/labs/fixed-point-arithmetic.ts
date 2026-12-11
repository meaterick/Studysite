import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "Q8.8 고정소수점 변환·곱셈·포화 연산",
    prompt: md`
16비트 부호 있는 Q8.8 형식(\`[-32768, 32767]\`, 스케일 \`256\`)을 처리하는 세 함수를 완성합니다.

1. \`saturate_int16(val)\`: 정수 \`val\`을 \`-32768\` 이상 \`32767\` 이하로 고정합니다.
2. \`float_to_q8_8(x)\`: 실수 \`x\`에 \`256\`을 곱해 반올림한 뒤 16비트 포화 연산을 적용해 돌려줍니다.
3. \`mul_q8_8(a, b)\`: 두 Q8.8 정수 \`a\`, \`b\`를 곱하고 \`+ 128\` 반올림 후 \`>> 8\`로 스케일을 보정한 뒤 16비트 포화 연산을 적용해 돌려줍니다.
`,
    starter: py`
def saturate_int16(val):
    # TODO: val을 -32768 ~ 32767 범위로 고정합니다.
    return val

def float_to_q8_8(x):
    # TODO: x * 256을 반올림한 뒤 saturate_int16을 적용합니다.
    return 0

def mul_q8_8(a, b):
    # TODO: (a * b + 128) >> 8 계산 후 saturate_int16을 적용합니다.
    return 0

print(float_to_q8_8(1.5), mul_q8_8(float_to_q8_8(3.25), float_to_q8_8(-2.5)))
`,
    tests: py`
@test("saturate_int16 경계값 처리")
def _():
    assert saturate_int16(40000) == 32767
    assert saturate_int16(-50000) == -32768
    assert saturate_int16(1024) == 1024

@test("float_to_q8_8 변환 및 포화")
def _():
    assert float_to_q8_8(1.5) == 384
    assert float_to_q8_8(-2.25) == -576
    assert float_to_q8_8(200.0) == 32767
    assert float_to_q8_8(-200.0) == -32768

@test("mul_q8_8 곱셈·반올림·포화")
def _():
    assert mul_q8_8(float_to_q8_8(3.25), float_to_q8_8(-2.5)) == -2080
    assert mul_q8_8(float_to_q8_8(20.0), float_to_q8_8(10.0)) == 32767
    assert mul_q8_8(float_to_q8_8(-20.0), float_to_q8_8(10.0)) == -32768
`,
    hints: [
      "`max(-32768, min(32767, val))`으로 16비트 부호 있는 정수 범위를 고정할 수 있습니다.",
      "`int(round(x * 256))`에 `saturate_int16`을 감싸면 변환과 포화를 함께 처리합니다.",
      "곱셈은 `((a * b) + 128) >> 8`을 먼저 계산한 뒤 `saturate_int16`에 넘깁니다.",
    ],
    solution: py`
def saturate_int16(val):
    return max(-32768, min(32767, val))

def float_to_q8_8(x):
    return saturate_int16(int(round(x * 256)))

def mul_q8_8(a, b):
    return saturate_int16(((a * b) + 128) >> 8)

print(float_to_q8_8(1.5), mul_q8_8(float_to_q8_8(3.25), float_to_q8_8(-2.5)))
`,
  },
]);
