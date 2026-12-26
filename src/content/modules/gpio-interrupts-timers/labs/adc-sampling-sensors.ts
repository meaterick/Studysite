import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "ADC 전압·분압 센서 복원과 누산기 정수 EMA 필터",
    prompt: md`

12비트 ADC 계측과 데드존 없는 정수 EMA 필터를 구현하는 두 함수를 작성합니다.

1. \`adc_to_source_voltage(code, v_ref=3.3, bits=12, r1=10000.0, r2=10000.0)\`:
   - 디지털 코드 \`code\`에서 ADC 핀 전압 $V_{\mathrm{pin}} = \text{code} \cdot \frac{V_{\mathrm{ref}}}{2^{\text{bits}}}$를 구한 뒤,
   - 위쪽 \`r1\`·아래쪽 \`r2\` 전압 분배기($V_{\mathrm{pin}} = V_{\mathrm{src}} \frac{R_2}{R_1 + R_2}$)를 역산해 원래 배터리·센서 전압 $V_{\mathrm{src}}$를 돌려줍니다.
2. \`ema_upscaled_filter(samples, shift=2)\`:
   - \`samples\`(비어 있지 않은 정수 리스트)에 $\alpha = 2^{-\text{shift}}$ 정수 EMA를 **업스케일 누산기 방식**으로 적용해 정수 출력 리스트를 돌려줍니다.
   - 초기 상태는 \`acc = samples[0] << shift\`, 첫 출력은 \`samples[0]\`입니다.
   - 각 새 샘플 \`x\`마다 \`acc = acc - (acc >> shift) + x\`로 갱신하고 반올림 출력 \`(acc + (1 << (shift - 1))) >> shift\`를 기록합니다.
`,
    starter: py`
def adc_to_source_voltage(code, v_ref=3.3, bits=12, r1=10000.0, r2=10000.0):
    """ADC 코드와 전압 분배기 비율로 원래 입력 전압(V)을 복원한다."""
    # TODO: v_pin을 구한 뒤 (r1 + r2) / r2를 곱해 원래 전압을 돌려줍니다.
    return 0.0

def ema_upscaled_filter(samples, shift=2):
    """데드존이 없는 업스케일 누산기 기반 정수 EMA 필터를 적용한다."""
    # TODO: acc = samples[0] << shift로 초기화하고 각 샘플에 대해 누산·반올림 출력을 구합니다.
    return []

print(round(adc_to_source_voltage(2048, 3.3, 12, 10000.0, 10000.0), 3))
print(ema_upscaled_filter([2048, 2050, 2050, 2050, 2050, 2050], shift=2))
`,
    tests: py`
@test("adc_to_source_voltage: 1:1 전압 분배기 12비트 복원")
def _():
    v = adc_to_source_voltage(2048, 3.3, 12, 10000.0, 10000.0)
    assert abs(v - 3.3) < 1e-9
    v2 = adc_to_source_voltage(1024, 3.3, 12, 20000.0, 10000.0)
    assert abs(v2 - (3.3 / 4.0 * 3.0)) < 1e-9

@test("ema_upscaled_filter: +2 LSB 작은 계단 입력에도 데드존 없이 수렴한다")
def _():
    seq = [2048] + [2050] * 12
    out = ema_upscaled_filter(seq, shift=2)
    assert out[0] == 2048
    assert out[-1] == 2050, f"데드존으로 수렴 실패: {out}"
    assert len(out) == len(seq)
`,
    hints: [
      "`v_pin = code * (v_ref / (1 << bits))`이고, 분배기 역산은 `v_pin * (r1 + r2) / r2`입니다.",
      "`ema_upscaled_filter`에서 `half = 1 << (shift - 1)`로 두면 매 스텝 `acc = acc - (acc >> shift) + x` 후 `out.append((acc + half) >> shift)`로 반올림 출력합니다.",
    ],
    solution: py`
def adc_to_source_voltage(code, v_ref=3.3, bits=12, r1=10000.0, r2=10000.0):
    """ADC 코드와 전압 분배기 비율로 원래 입력 전압(V)을 복원한다."""
    v_pin = code * (v_ref / (1 << bits))
    return v_pin * (r1 + r2) / r2

def ema_upscaled_filter(samples, shift=2):
    """데드존이 없는 업스케일 누산기 기반 정수 EMA 필터를 적용한다."""
    acc = samples[0] << shift
    half = 1 << (shift - 1)
    out = [samples[0]]
    for x in samples[1:]:
        acc = acc - (acc >> shift) + x
        out.append((acc + half) >> shift)
    return out

print(round(adc_to_source_voltage(2048, 3.3, 12, 10000.0, 10000.0), 3))
print(ema_upscaled_filter([2048, 2050, 2050, 2050, 2050, 2050], shift=2))
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "C로 ADC 값의 평균과 필터 출력 계산하기",
    prompt: md`
12비트 ADC가 출력한 값을 처리하는 세 함수를 완성합니다. ADC가 전압을 변환해 출력한 0~4095의 정수를 코드(code)라 하고, 측정할 때마다 얻는 코드 하나를 표본(sample)이라 합니다. 기준 전압은 3300 mV입니다. 소수를 저장하는 자료형은 쓰지 않고 정수로만 계산합니다. C에서 정수끼리 나누면 소수점 아래를 버리므로 \`7 / 4\`는 1입니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`average_code(samples, count)\` | 표본이 저장된 배열, 표본의 개수 | 표본의 평균 |
| \`adc_to_mv(code)\` | 코드 하나 | 전압(mV) |
| \`ema_update(f, sample)\` | 필터의 상태가 저장된 주소, 새 표본 | 필터의 새 출력 |

**배열(array)**은 같은 자료형의 값을 차례로 저장한 것이고, 저장된 값 하나를 **원소(element)**라 합니다. \`f\`가 가리키는 필터의 상태는 구조체 \`ema_t\`이며, 멤버는 두 개입니다. \`acc\`에는 필터 출력의 **4배**를 저장하고, \`started\`에는 첫 표본을 받았는지를 저장합니다.

**규칙**

1. \`average_code\`: 표본을 모두 더해 \`count\`로 나눕니다. 12비트 값도 여러 개를 더하면 16비트로 저장할 수 있는 최댓값 65535를 넘습니다. 합을 저장할 변수의 자료형을 이에 맞게 정합니다.
2. \`adc_to_mv\`: $\text{code} \times 3300 / 4096$을 계산합니다. 코드가 2048이면 $2048 \times 3300 / 4096 = 1650$ mV입니다.
3. \`ema_update\`: $\alpha = 1/4$인 지수 이동 평균을 계산합니다.
   - 첫 표본이면 \`acc\`에 표본의 4배를 저장하고 \`started\`를 \`true\`로 바꿉니다.
   - 그다음 표본부터는 \`acc\`에서 \`acc / 4\`를 빼고 표본을 더합니다.
   - 두 경우 모두 \`(acc + 2) / 4\`를 반환합니다. 2를 더한 뒤 나누면 소수점 아래를 반올림한 값이 됩니다.

\`acc\`에 4배를 저장하는 이유는 출력의 소수점 아래를 버리지 않고 다음 계산에 쓰기 위해서입니다. 표본 2048, 2054, 2042를 차례로 전달하면 다음과 같이 계산합니다.

| 표본 | 새 \`acc\` | 반환값 |
| ---: | --- | --- |
| 2048 | $2048 \times 4 = 8192$ | $8194 / 4$에서 2048 |
| 2054 | $8192 - 2048 + 2054 = 8198$ | $8200 / 4$에서 2050 |
| 2042 | $8198 - 2049 + 2042 = 8191$ | $8193 / 4$에서 2048 |

세 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`samples[i]\` | 배열 \`samples\`의 \`i\`번 원소입니다. 번호는 0부터 시작합니다. |
| \`for (size_t i = 0; i < count; i++) { … }\` | \`i\`를 0부터 \`count - 1\`까지 1씩 늘리며 중괄호 안의 문장을 반복합니다. \`size_t\`는 개수를 저장하는 부호 없는 정수 자료형입니다. |
| \`f->acc\` | 주소 \`f\`에 저장된 구조체의 멤버 \`acc\`입니다. |
| \`if (!f->started) { … } else { … }\` | \`started\`가 \`false\`이면 앞의 중괄호, \`true\`이면 \`else\` 뒤의 중괄호를 실행합니다. |

\`main\`이 출력하는 괄호 안의 수는 올바른 결과입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t acc;      // 필터 출력의 4배
    bool started;      // 첫 표본을 받았으면 true
} ema_t;

uint16_t average_code(const uint16_t *samples, size_t count) {
    // TODO: 표본을 모두 더한 뒤 count로 나누어 반환합니다.
    return 0;
}

uint32_t adc_to_mv(uint16_t code) {
    // TODO: 곱셈을 한 다음 나눗셈을 해 mV 단위의 전압을 반환합니다.
    return 0;
}

uint16_t ema_update(ema_t *f, uint16_t sample) {
    // TODO: 첫 표본인지 확인해 acc를 갱신하고 새 출력을 반환합니다.
    return 0;
}

int main(void) {
    uint16_t samples[] = {2048, 2054, 2042, 2051, 2046, 2049};
    printf("평균 %u (2048)\n", average_code(samples, 6));
    printf("전압 %u mV (1650)\n", adc_to_mv(2048));

    ema_t filter = {0};
    for (int i = 0; i < 6; i++) {
        // 차례로 2048 2050 2048 2049 2048 2049
        printf("%u ", ema_update(&filter, samples[i]));
    }
    printf("\n");
    return 0;
}
`,
    tests: c`
TEST("average_code: {2048, 2050, 2046, 2052}의 평균은 2049") {
    uint16_t v[] = {2048, 2050, 2046, 2052};
    CHECK_EQ(average_code(v, 4), 2049, "average_code({2048, 2050, 2046, 2052}, 4)");
    uint16_t odd[] = {2048, 2049};
    CHECK_EQ(average_code(odd, 2), 2048, "average_code({2048, 2049}, 2) — 2048.5에서 소수점 아래를 버린 값");
}

TEST("average_code: 표본 64개가 모두 4000이면 평균도 4000") {
    uint16_t v[64];
    for (int i = 0; i < 64; i++) v[i] = 4000;
    CHECK_EQ(average_code(v, 64), 4000, "모두 4000인 표본 64개의 평균(합 256000은 16비트 변수에 저장할 수 없습니다)");
}

TEST("adc_to_mv: 2048은 1650 mV, 4095는 3299 mV") {
    CHECK_EQ(adc_to_mv(2048), 1650, "adc_to_mv(2048)");
    CHECK_EQ(adc_to_mv(4095), 3299, "adc_to_mv(4095)");
    CHECK_EQ(adc_to_mv(0), 0, "adc_to_mv(0)");
}

TEST("ema_update: 첫 출력은 첫 표본과 같다") {
    ema_t f = {0};
    CHECK_EQ(ema_update(&f, 2048), 2048, "첫 표본 2048을 전달한 ema_update의 반환값");
    CHECK_EQ(f.acc, 8192, "첫 표본 2048을 전달한 뒤의 acc");
}

TEST("ema_update: 본문의 표본 6개를 전달하면 본문의 출력과 같다") {
    uint16_t in[] = {2048, 2054, 2042, 2051, 2046, 2049}, out[] = {2048, 2050, 2048, 2049, 2048, 2049};
    ema_t f = {0};
    for (int i = 0; i < 6; i++) CHECK_EQ(ema_update(&f, in[i]), out[i], "%d번째 표본 %u의 출력", i + 1, in[i]);
}

TEST("ema_update: 출력과 표본의 차이가 3이어도 출력이 표본 값에 도달한다") {
    ema_t f = {0};
    uint16_t out = ema_update(&f, 100);
    for (int i = 0; i < 40; i++) out = ema_update(&f, 103);
    CHECK_EQ(out, 103, "첫 표본 100 다음에 103을 40번 전달한 뒤의 출력");
}
`,
    hints: [
      "`average_code`부터 완성합니다. 합을 저장할 변수를 0으로 만들고, `for` 문에서 표본을 하나씩 더한 뒤 `count`로 나눕니다. 합의 자료형은 `uint32_t`로 정합니다. `uint16_t`의 최댓값은 65535인데, 4095를 17개만 더해도 69615가 되어 이 값을 넘습니다.",
      "코드는 4095 이하이므로 `code / 4096`을 먼저 계산하면 언제나 0입니다. `code`에 3300을 곱한 뒤 4096으로 나눕니다. `ema_update`에서는 `started`가 `false`일 때만 표본의 4배를 저장하고, 바로 `started`를 `true`로 바꿉니다. 바꾸지 않으면 모든 표본을 첫 표본으로 처리합니다.",
      "합은 `uint32_t total = 0;`으로 시작해 `total += samples[i];`로 구합니다. 전압은 `return code * 3300u / 4096u;`입니다. `ema_update`의 첫 표본은 `f->acc = sample * 4u;`, 그다음 표본은 `f->acc = f->acc - f->acc / 4 + sample;`로 처리합니다. 마지막에 `return (f->acc + 2) / 4;`를 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t acc;      // 필터 출력의 4배
    bool started;      // 첫 표본을 받았으면 true
} ema_t;

uint16_t average_code(const uint16_t *samples, size_t count) {
    uint32_t total = 0;
    for (size_t i = 0; i < count; i++) {
        total += samples[i];
    }
    return (uint16_t)(total / count);
}

uint32_t adc_to_mv(uint16_t code) {
    return code * 3300u / 4096u;
}

uint16_t ema_update(ema_t *f, uint16_t sample) {
    if (!f->started) {
        f->started = true;
        f->acc = sample * 4u;
    } else {
        f->acc = f->acc - f->acc / 4 + sample;
    }
    return (uint16_t)((f->acc + 2) / 4);
}

int main(void) {
    uint16_t samples[] = {2048, 2054, 2042, 2051, 2046, 2049};
    printf("평균 %u (2048)\n", average_code(samples, 6));
    printf("전압 %u mV (1650)\n", adc_to_mv(2048));

    ema_t filter = {0};
    for (int i = 0; i < 6; i++) {
        // 차례로 2048 2050 2048 2049 2048 2049
        printf("%u ", ema_update(&filter, samples[i]));
    }
    printf("\n");
    return 0;
}
`,
  },
]);
