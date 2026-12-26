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
    title: "C로 Q8.8 덧셈·곱셈과 비례 제어기 만들기",
    prompt: md`
온도나 모터의 속도를 목표값에 맞추려면, 목표값과 측정값의 차이에 따라 히터나 모터의 출력을 정해야 합니다. 이 실습에서는 Q8.8 고정소수점 연산 함수 세 개를 만들고, 이 함수들로 출력을 계산합니다.

**필요한 용어**

- **오차(error)**: 목표값에서 측정값을 뺀 값입니다.
- **조작량**: 히터나 모터에 내보낼 출력의 크기입니다.
- **비례 제어(proportional control)**: 오차에 일정한 수를 곱해 조작량을 정하는 방법입니다. 곱하는 수를 **이득(gain)**이라 하며, 코드에서는 \`kp\`로 씁니다.

Q8.8은 실제 값에 256을 곱한 정수를 저장합니다. 1.0은 256이고, 2.5는 640입니다. 네 함수가 전달받는 값과 반환하는 값은 모두 이렇게 저장한 정수입니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`sat16(x)\` | 32비트 정수 \`x\` | 16비트 범위로 제한한 \`x\` |
| \`q8_add(a, b)\` | Q8.8 값 \`a\`, \`b\` | 두 값의 합 |
| \`q8_mul(a, b)\` | Q8.8 값 \`a\`, \`b\` | 두 값의 곱 |
| \`p_control(target, measured, kp)\` | 목표값, 측정값, 이득(모두 Q8.8) | 조작량(Q8.8) |

**규칙**

1. \`sat16\`은 \`x\`가 32767보다 크면 32767을, -32768보다 작으면 -32768을 반환합니다. 범위 안의 값은 바꾸지 않습니다. 이것이 본문에서 배운 **포화 연산**입니다.
2. \`q8_add\`는 두 값을 32비트로 더한 뒤 \`sat16\`으로 포화시킵니다.
3. \`q8_mul\`은 두 값을 32비트로 곱하고 128을 더합니다. 그 결과를 오른쪽으로 8비트 시프트한 뒤 \`sat16\`으로 포화시킵니다.
4. \`p_control\`은 오차 \`target - measured\`를 구해 \`sat16\`으로 포화시킨 뒤, \`q8_mul\`로 \`kp\`를 곱합니다.

3번에서 오른쪽으로 8비트 시프트하면 256으로 나눈 뒤 소수점 아래를 내림한 값이 됩니다. 256의 절반인 128을 먼저 더하면 반올림한 값이 됩니다. 음수에서는 \`/ 256\`과 결과가 다를 수 있으므로 시프트를 사용합니다. 예를 들어 -300을 시프트하면 -2이지만 \`-300 / 256\`은 -1입니다.

**입력과 결과의 예**

| 호출 | 실제 값의 계산 | 반환하는 값 |
| --- | --- | --- |
| \`sat16(40000)\` | 40000은 32767보다 큼 | 32767 |
| \`q8_add(832, -640)\` | 3.25 + (-2.5) = 0.75 | 192 |
| \`q8_add(25600, 12800)\` | 100 + 50 = 150, 범위를 벗어남 | 32767 |
| \`q8_mul(832, -640)\` | $3.25 \times (-2.5) = -8.125$ | -2080 |
| \`p_control(5120, 4864, 640)\` | $(20 - 19) \times 2.5 = 2.5$ | 640 |

**32비트로 계산하는 이유**

파이썬의 정수는 값이 커지면 저장 공간이 늘어나지만, C의 \`int16_t\`는 언제나 16비트입니다. 16비트에 저장할 수 없는 결과를 \`int16_t\` 변수에 먼저 저장하면 원래 값을 알 수 없습니다. 그래서 32비트인 \`int32_t\`로 계산하고, 포화시킨 다음에 \`int16_t\`로 바꿉니다.

\`(int32_t)a * b\`는 \`a\`를 32비트로 바꾼 뒤 \`b\`를 곱하라는 뜻입니다. C의 기본 정수 자료형 \`int\`가 32비트인 MCU에서는 \`a * b\`도 32비트로 계산됩니다. \`int\`가 16비트인 MCU에서는 곱이 범위를 벗어날 수 있습니다. \`(int32_t)a * b\`로 작성하면 두 경우 모두 올바르게 계산됩니다.

**코드에 나오는 표기**

| 표기 | 뜻 |
| --- | --- |
| \`(int16_t)x\` | \`x\`를 \`int16_t\` 자료형으로 바꾼 값입니다. 이처럼 자료형을 바꾸는 것을 **형 변환(cast)**이라 합니다. |
| \`INT16_MAX\`, \`INT16_MIN\` | \`int16_t\`의 최댓값 32767과 최솟값 -32768입니다. \`<stdint.h>\`에 정의되어 있습니다. |
| \`if (x > 10) { … }\` | \`x\`가 10보다 클 때만 중괄호 안의 코드를 실행합니다. |
| \`return x;\` | 함수를 끝내고 \`x\`의 값을 반환합니다. |

시작 코드의 \`main\`은 함수를 호출하고 결과를 출력합니다. 출력에서 괄호 안의 수는 함수를 올바르게 완성했을 때 나오는 값입니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

int16_t sat16(int32_t x) {
    // TODO: x가 INT16_MAX보다 크면 INT16_MAX를, INT16_MIN보다 작으면 INT16_MIN을 반환합니다.
    return (int16_t)x;
}

int16_t q8_add(int16_t a, int16_t b) {
    // TODO: 두 값을 32비트로 더한 뒤 sat16으로 포화시켜 반환합니다.
    return 0;
}

int16_t q8_mul(int16_t a, int16_t b) {
    // TODO: 두 값을 32비트로 곱하고 128을 더합니다. 오른쪽으로 8비트 시프트한 뒤 sat16으로 포화시켜 반환합니다.
    return 0;
}

int16_t p_control(int16_t target, int16_t measured, int16_t kp) {
    // TODO: 오차 target - measured를 32비트로 계산해 sat16으로 포화시킨 뒤, q8_mul로 kp를 곱해 반환합니다.
    return 0;
}

int main(void) {
    int16_t a = 832, b = -640;                           // 실제 값 3.25, -2.5
    printf("합 %d (192)\n", q8_add(a, b));               // 3.25 + (-2.5) = 0.75
    printf("곱 %d (-2080)\n", q8_mul(a, b));             // 3.25 * (-2.5) = -8.125
    printf("포화 %d (32767)\n", q8_add(25600, 12800));   // 100 + 50 = 150, 범위를 벗어남
    printf("조작량 %d (640)\n", p_control(5120, 4864, 640));  // (20 - 19) * 2.5 = 2.5
    return 0;
}
`,
    tests: c`
TEST("sat16: 범위 안의 값은 바꾸지 않고, 벗어난 값은 32767이나 -32768로 바꿉니다") {
    CHECK_EQ(sat16(1000), 1000, "sat16(1000)");
    CHECK_EQ(sat16(-32768), -32768, "sat16(-32768)");
    CHECK_EQ(sat16(32768), 32767, "sat16(32768)");
    CHECK_EQ(sat16(-40000), -32768, "sat16(-40000)");
}

TEST("q8_add: 3.25 + (-2.5) = 0.75이므로 192를 반환합니다") {
    CHECK_EQ(q8_add(832, -640), 192, "q8_add(832, -640)");
}

TEST("q8_add: 합이 범위를 벗어나면 32767이나 -32768로 포화시킵니다") {
    CHECK_EQ(q8_add(25600, 12800), 32767, "q8_add(25600, 12800) — 100 + 50은 최댓값보다 큼");
    CHECK_EQ(q8_add(-25600, -12800), -32768, "q8_add(-25600, -12800) — -100 + (-50)은 최솟값보다 작음");
}

TEST("q8_mul: 3.25 * (-2.5) = -8.125이므로 -2080을 반환합니다") {
    CHECK_EQ(q8_mul(832, -640), -2080, "q8_mul(832, -640)");
    CHECK_EQ(q8_mul(256, 777), 777, "q8_mul(256, 777) — 256은 1.0이므로 777이 그대로 나옴");
}

TEST("q8_mul: 128을 더한 뒤 시프트해 반올림합니다") {
    CHECK_EQ(q8_mul(1, 128), 1, "q8_mul(1, 128) — 128/256 = 0.5를 반올림하면 1");
    CHECK_EQ(q8_mul(1, 127), 0, "q8_mul(1, 127) — 127/256 = 약 0.496을 반올림하면 0");
}

TEST("q8_mul: 100 * 2는 32767로, 100 * (-2)는 -32768로 포화시킵니다") {
    CHECK_EQ(q8_mul(25600, 512), 32767, "q8_mul(25600, 512)");
    CHECK_EQ(q8_mul(25600, -512), -32768, "q8_mul(25600, -512)");
}

TEST("p_control: 오차 1.0에 이득 2.5를 곱하면 2.5이므로 640을 반환합니다") {
    CHECK_EQ(p_control(5120, 4864, 640), 640, "p_control(5120, 4864, 640)");
}

TEST("p_control: 오차가 16비트 범위를 벗어나도 부호가 바뀌지 않습니다") {
    CHECK_EQ(p_control(30000, -30000, 256), 32767, "p_control(30000, -30000, 256) — 오차 60000을 먼저 32767로 포화");
    CHECK_EQ(p_control(-30000, 30000, 256), -32768, "p_control(-30000, 30000, 256) — 오차 -60000을 먼저 -32768로 포화");
}
`,
    hints: [
      "다른 세 함수가 모두 사용하는 `sat16`부터 작성합니다. `x`를 `INT16_MAX`, `INT16_MIN`과 차례로 비교하고, 범위 안이면 `(int16_t)x`를 반환합니다. 나머지 함수는 `int32_t`로 계산한 결과를 `sat16`에 전달합니다.",
      "계산 결과를 `int16_t` 변수에 먼저 저장하면 범위를 벗어난 값이 이미 바뀌어 포화시킬 수 없습니다. `q8_mul`은 곱을 `int32_t` 변수에 저장하고, 128을 더한 다음 `>> 8`을 합니다. `p_control`의 오차도 16비트 범위를 벗어날 수 있으므로 같은 방법으로 계산합니다.",
      "`q8_add`는 `return sat16((int32_t)a + b);`입니다. `q8_mul`은 `return sat16(((int32_t)a * b + 128) >> 8);`입니다.\n\n`p_control`은 두 줄로 작성합니다. 첫 줄은 `int16_t error = sat16((int32_t)target - measured);`이고, 둘째 줄은 `return q8_mul(error, kp);`입니다.",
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
