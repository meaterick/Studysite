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
    title: "C로 ADC 값을 평균 내고 거르기",
    prompt: md`
12비트 ADC의 값을 실수 없이 정수만으로 처리하는 세 함수를 완성합니다. 기준 전압은 3300 mV입니다. 나눗셈은 모두 소수점 아래를 버립니다.

1. \`average_code(samples, count)\`: 표본 \`count\`개의 평균을 돌려줍니다. 12비트 값도 여러 개를 더하면 16비트를 넘으므로 합을 담을 변수의 크기를 정해야 합니다.
2. \`adc_to_mv(code)\`: 코드 0~4095를 전압(mV)으로 바꿉니다. $\text{code} \times 3300 / 4096$입니다.
3. \`ema_update(f, sample)\`: $\alpha = 1/4$인 지수 이동 평균의 새 출력을 돌려줍니다. \`f->acc\`에는 출력의 **4배**를 저장합니다.
   - 첫 표본: \`acc\`를 표본의 4배로 정하고 \`started\`를 \`true\`로 바꿉니다.
   - 그다음부터: \`acc\`에서 \`acc / 4\`를 빼고 표본을 더합니다.
   - 돌려줄 값: \`(acc + 2) / 4\`
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t acc;      // 필터 출력의 4배
    bool started;      // 첫 표본을 받았는가
} ema_t;

uint16_t average_code(const uint16_t *samples, size_t count) {
    // TODO: 표본을 모두 더해 평균을 구합니다.
    return 0;
}

uint32_t adc_to_mv(uint16_t code) {
    // TODO: 정수 나눗셈의 순서에 주의해 mV로 바꿉니다.
    return 0;
}

uint16_t ema_update(ema_t *f, uint16_t sample) {
    // TODO: 첫 표본인지에 따라 acc를 갱신하고 새 출력을 돌려줍니다.
    return 0;
}

int main(void) {
    uint16_t samples[] = {2048, 2054, 2042, 2051, 2046, 2049};
    printf("평균 %u (2048)\n", average_code(samples, 6));
    printf("전압 %u mV (1650)\n", adc_to_mv(2048));

    ema_t filter = {0};
    for (int i = 0; i < 6; i++) {
        printf("%u ", ema_update(&filter, samples[i]));   // 2048 2050 2048 2049 2048 2049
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

TEST("average_code: 4000이 64개면 평균도 4000") {
    uint16_t v[64];
    for (int i = 0; i < 64; i++) v[i] = 4000;
    CHECK_EQ(average_code(v, 64), 4000, "4000이 64개인 표본의 평균(합은 256000이라 16비트를 넘습니다)");
}

TEST("adc_to_mv: 2048은 1650 mV, 4095는 3299 mV") {
    CHECK_EQ(adc_to_mv(2048), 1650, "adc_to_mv(2048)");
    CHECK_EQ(adc_to_mv(4095), 3299, "adc_to_mv(4095)");
    CHECK_EQ(adc_to_mv(0), 0, "adc_to_mv(0)");
}

TEST("ema_update: 첫 출력은 첫 표본과 같다") {
    ema_t f = {0};
    CHECK_EQ(ema_update(&f, 2048), 2048, "첫 ema_update(f, 2048)");
    CHECK_EQ(f.acc, 8192, "첫 표본 2048을 받은 뒤의 acc");
}

TEST("ema_update: 본문의 표본 6개를 거른 값과 같다") {
    uint16_t in[] = {2048, 2054, 2042, 2051, 2046, 2049}, out[] = {2048, 2050, 2048, 2049, 2048, 2049};
    ema_t f = {0};
    for (int i = 0; i < 6; i++) CHECK_EQ(ema_update(&f, in[i]), out[i], "%d번째 표본 %u의 출력", i + 1, in[i]);
}

TEST("ema_update: 3만큼 차이 나는 값에도 끝까지 다가간다") {
    ema_t f = {0};
    uint16_t out = ema_update(&f, 100);
    for (int i = 0; i < 40; i++) out = ema_update(&f, 103);
    CHECK_EQ(out, 103, "100에서 시작해 103을 40번 넣은 뒤의 출력");
}
`,
    hints: [
      "합은 `uint32_t`에 모읍니다. `uint16_t`는 65535까지라 4095가 17개만 되어도 넘칩니다.",
      "`code / 4096`을 먼저 계산하면 언제나 0입니다. 곱셈을 먼저 하되, `code`는 `int`로 넓어져 계산되므로 4095에 3300을 곱해도 넘치지 않습니다.",
      "`ema_update`의 갱신은 `f->acc = f->acc - f->acc / 4 + sample;`이고, 마지막에 `return (f->acc + 2) / 4;`를 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t acc;      // 필터 출력의 4배
    bool started;      // 첫 표본을 받았는가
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
        printf("%u ", ema_update(&filter, samples[i]));   // 2048 2050 2048 2049 2048 2049
    }
    printf("\n");
    return 0;
}
`,
  },
]);
