import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "RC 필터가 남기는 진폭 계산하기",
    prompt: md`
저항값(Ω), 전기용량(F), 입력 주파수(Hz)를 받는 \`filter_gain\` 함수를 완성하십시오. $R,C$는 양수, $f$는 0 이상입니다. 출력 진폭을 입력 진폭으로 나눈 값을 반환하십시오. 채점은 낮은 주파수·차단 주파수·높은 주파수와 서로 다른 부품값을 사용합니다.
`,
    starter: py`
from math import pi, sqrt

def filter_gain(resistance_ohm, capacitance_f, frequency_hz):
    # TODO: 2πfRC를 계산해 전압 진폭비를 반환합니다.
    return 0.0
`,
    tests: py`
@test("0 Hz에서 입력과 출력 진폭의 비")
def _test_dc():
    assert approx(filter_gain(1000, 1e-7, 0), 1.0, 1e-6)

@test("차단 주파수와 그 두 배")
def _test_cutoff():
    cutoff = 1 / (2 * pi * 2000 * 2e-7)
    assert approx(filter_gain(2000, 2e-7, cutoff), 1 / sqrt(2), 1e-6)
    assert approx(filter_gain(2000, 2e-7, 2 * cutoff), 1 / sqrt(5), 1e-6)

@test("전기용량이 커지면 같은 주파수의 진폭비가 감소합니다")
def _test_capacitance():
    assert filter_gain(3300, 1e-6, 1000) < filter_gain(3300, 1e-7, 1000)
`,
    hints: [
      "이미 Ω, F, Hz로 입력받으므로 단위 변환 없이 $2\\pi fRC$를 계산하십시오.",
      "그 값을 제곱해 1을 더한 뒤 제곱근을 구하고, 1을 그 제곱근으로 나누십시오.",
    ],
    solution: py`
from math import pi, sqrt

def filter_gain(resistance_ohm, capacitance_f, frequency_hz):
    ratio = 2 * pi * frequency_hz * resistance_ohm * capacitance_f
    return 1 / sqrt(1 + ratio ** 2)
`,
  },
]);
