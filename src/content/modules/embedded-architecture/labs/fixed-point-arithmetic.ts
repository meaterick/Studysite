import { c, defineExercises, md, py } from "../../../kit";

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

@test("mul_q8_8: 버림이 아니라 반올림한다")
def _():
    assert mul_q8_8(128, 1) == 1, "128 · 1 = 128은 256의 절반이므로 1로 올립니다."
    assert mul_q8_8(127, 1) == 0, "127 · 1 = 127은 절반보다 작으므로 0입니다."
    assert mul_q8_8(384, 385) == 578, "384 · 385 / 256 = 577.5이므로 578로 올립니다."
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
  {
    key: "ex2",
    lang: "c",
    title: "C로 Q8.8 연산과 비례 제어기 만들기",
    prompt: md`
파이썬의 정수는 커지면 저절로 자리를 늘리지만 C의 \`int16_t\`는 언제나 16비트입니다. 계산하는 동안은 \`int32_t\`로 넓히고, 저장하기 직전에 16비트 범위로 **포화**시켜야 합니다. 네 함수를 완성합니다. Q8.8에서 1.0은 256입니다.

1. \`sat16(x)\`: 32비트 값을 -32768~32767로 제한합니다.
2. \`q8_add(a, b)\`: 두 Q8.8 값의 합을 포화시켜 돌려줍니다.
3. \`q8_mul(a, b)\`: 곱에 반올림 값 128을 더하고 8칸 시프트한 뒤 포화시킵니다.
4. \`p_control(target, measured, kp)\`: 오차 \`target - measured\`에 이득 \`kp\`를 곱한 조작량을 돌려줍니다. 위의 함수를 이용합니다.

32비트 MCU에서는 \`int16_t\`끼리 곱해도 \`int\`(32비트)로 계산됩니다. \`int\`가 16비트인 MCU에서는 곱셈 도중에 넘치므로, 어디서나 맞게 계산되도록 \`(int32_t)a * b\`로 씁니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

int16_t sat16(int32_t x) {
    // TODO: 범위를 넘으면 INT16_MIN이나 INT16_MAX로 바꿉니다.
    return (int16_t)x;
}

int16_t q8_add(int16_t a, int16_t b) {
    // TODO: 32비트로 더한 뒤 포화시킵니다.
    return 0;
}

int16_t q8_mul(int16_t a, int16_t b) {
    // TODO: 32비트로 곱하고, 반올림해 256으로 나눈 뒤 포화시킵니다.
    return 0;
}

int16_t p_control(int16_t target, int16_t measured, int16_t kp) {
    // TODO: 오차에 kp를 곱합니다. 오차도 16비트를 넘을 수 있습니다.
    return 0;
}

int main(void) {
    int16_t a = 832, b = -640;                           // 3.25, -2.5
    printf("합 %d (192)\n", q8_add(a, b));               // 0.75
    printf("곱 %d (-2080)\n", q8_mul(a, b));             // -8.125
    printf("포화 %d (32767)\n", q8_add(25600, 12800));   // 100 + 50
    printf("조작량 %d (640)\n", p_control(5120, 4864, 640));  // (20 - 19) * 2.5
    return 0;
}
`,
    tests: c`
TEST("sat16: 범위 안의 값은 그대로, 벗어난 값은 경계값으로") {
    CHECK_EQ(sat16(1000), 1000, "sat16(1000)");
    CHECK_EQ(sat16(-32768), -32768, "sat16(-32768)");
    CHECK_EQ(sat16(32768), 32767, "sat16(32768)");
    CHECK_EQ(sat16(-40000), -32768, "sat16(-40000)");
}

TEST("q8_add: 3.25 + (-2.5) = 0.75(192)") {
    CHECK_EQ(q8_add(832, -640), 192, "q8_add(832, -640)");
}

TEST("q8_add: 100 + 50은 음수로 뒤집히지 않고 32767") {
    CHECK_EQ(q8_add(25600, 12800), 32767, "q8_add(25600, 12800)");
    CHECK_EQ(q8_add(-25600, -12800), -32768, "q8_add(-25600, -12800)");
}

TEST("q8_mul: 3.25 * (-2.5) = -8.125(-2080)") {
    CHECK_EQ(q8_mul(832, -640), -2080, "q8_mul(832, -640)");
    CHECK_EQ(q8_mul(256, 777), 777, "q8_mul(256, 777) — 256은 1.0");
}

TEST("q8_mul: 버리지 않고 반올림한다") {
    CHECK_EQ(q8_mul(1, 128), 1, "q8_mul(1, 128) — 128/256 = 0.5는 1로 반올림");
    CHECK_EQ(q8_mul(1, 127), 0, "q8_mul(1, 127) — 127/256 = 0.496은 0으로 내림");
}

TEST("q8_mul: 100 * 2는 32767로, 100 * (-2)는 -32768로 포화") {
    CHECK_EQ(q8_mul(25600, 512), 32767, "q8_mul(25600, 512)");
    CHECK_EQ(q8_mul(25600, -512), -32768, "q8_mul(25600, -512)");
}

TEST("p_control: 오차 1.0에 이득 2.5를 곱하면 640") {
    CHECK_EQ(p_control(5120, 4864, 640), 640, "p_control(5120, 4864, 640)");
}

TEST("p_control: 오차가 16비트를 넘어도 부호가 뒤집히지 않는다") {
    CHECK_EQ(p_control(30000, -30000, 256), 32767, "p_control(30000, -30000, 256)");
    CHECK_EQ(p_control(-30000, 30000, 256), -32768, "p_control(-30000, 30000, 256)");
}
`,
    hints: [
      "넘칠 수 있는 계산은 모두 `int32_t`로 하고, `sat16`을 거친 값만 `int16_t`로 돌려줍니다. 16비트 변수에 먼저 넣으면 이미 넘친 뒤라 포화시킬 수 없습니다.",
      "`INT16_MAX`와 `INT16_MIN`은 `<stdint.h>`에 있습니다. `q8_mul`은 곱을 `int32_t`에 담고 128을 더한 다음 `>> 8`을 합니다.",
      "`q8_mul`은 `return sat16(((int32_t)a * b + 128) >> 8);`이고, `p_control`은 `return q8_mul(sat16((int32_t)target - measured), kp);`입니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

int16_t sat16(int32_t x) {
    if (x > INT16_MAX) {
        return INT16_MAX;
    }
    if (x < INT16_MIN) {
        return INT16_MIN;
    }
    return (int16_t)x;
}

int16_t q8_add(int16_t a, int16_t b) {
    return sat16((int32_t)a + b);
}

int16_t q8_mul(int16_t a, int16_t b) {
    int32_t product = (int32_t)a * b;
    return sat16((product + 128) >> 8);
}

int16_t p_control(int16_t target, int16_t measured, int16_t kp) {
    int16_t error = sat16((int32_t)target - measured);
    return q8_mul(error, kp);
}

int main(void) {
    int16_t a = 832, b = -640;                           // 3.25, -2.5
    printf("합 %d (192)\n", q8_add(a, b));               // 0.75
    printf("곱 %d (-2080)\n", q8_mul(a, b));             // -8.125
    printf("포화 %d (32767)\n", q8_add(25600, 12800));   // 100 + 50
    printf("조작량 %d (640)\n", p_control(5120, 4864, 640));  // (20 - 19) * 2.5
    return 0;
}
`,
  },
]);
