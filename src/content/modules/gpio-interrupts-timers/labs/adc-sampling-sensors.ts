import { defineExercises, md, py } from "../../../kit";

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
]);
