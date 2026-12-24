import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "전자기파 파장·1/4 파장 안테나 길이와 대역 분류",
    prompt: md`

진공 광속 $c = 3.0 \times 10^8\,\mathrm{m/s}$를 써서 두 함수를 작성합니다.

1. \`wavelength_and_quarter_antenna(freq_hz)\`: 주파수 \`freq_hz\`(Hz)를 받아 파장 $\lambda = c / f$ (m)와 모노폴 안테나의 기준 길이 $\lambda / 4$ (m)를 튜플 \`(wavelength_m, quarter_m)\`으로 돌려줍니다.
2. \`classify_band(freq_hz)\`: 주파수 대역을 아래 기준으로 분류해 문자열을 돌려줍니다.
   - $f < 3 \times 10^{11}\,\mathrm{Hz}$: \`"radio/microwave"\`
   - $3 \times 10^{11} \le f < 4.3 \times 10^{14}\,\mathrm{Hz}$: \`"infrared"\`
   - $4.3 \times 10^{14} \le f \le 7.5 \times 10^{14}\,\mathrm{Hz}$: \`"visible"\`
   - 그보다 높으면: \`"uv/x/gamma"\`
`,
    starter: py`
C = 3.0e8

def wavelength_and_quarter_antenna(freq_hz):
    """파장(m)과 1/4 파장 안테나 길이(m)를 돌려준다."""
    # TODO: lam = C / freq_hz와 lam / 4를 계산합니다.
    return 0.0, 0.0

def classify_band(freq_hz):
    """주파수(Hz)에 해당하는 전자기파 대역 이름을 돌려준다."""
    # TODO: 조건문으로 4개 대역을 분류합니다.
    return ""

print(wavelength_and_quarter_antenna(2.4e9))
print(classify_band(2.4e9), classify_band(5.5e14))
`,
    tests: py`
@test("2.4 GHz Wi-Fi 파장은 0.125 m, 1/4 파장 안테나는 3.125 cm")
def _():
    lam, q = wavelength_and_quarter_antenna(2.4e9)
    assert abs(lam - 0.125) < 1e-9
    assert abs(q - 0.03125) < 1e-9

@test("FM 라디오·적외선·가시광선·고에너지 대역 분류")
def _():
    assert classify_band(100e6) == "radio/microwave"
    assert classify_band(1e13) == "infrared"
    assert classify_band(5.5e14) == "visible"
    assert classify_band(1e16) == "uv/x/gamma"

@test("대역의 경계: 3e11과 4.3e14는 위쪽 대역, 7.5e14는 가시광선")
def _():
    assert classify_band(2.99e11) == "radio/microwave"
    assert classify_band(3e11) == "infrared"
    assert classify_band(4.3e14) == "visible"
    assert classify_band(7.5e14) == "visible"
    assert classify_band(7.6e14) == "uv/x/gamma"
`,
    hints: [
      "`lam = C / freq_hz`이고 튜플 `(lam, lam / 4.0)`을 돌려줍니다.",
      "`if freq_hz < 3e11:`부터 오름차순 `elif` 분기로 네 구간을 나누면 경계가 깔끔합니다.",
    ],
    solution: py`
C = 3.0e8

def wavelength_and_quarter_antenna(freq_hz):
    """파장(m)과 1/4 파장 안테나 길이(m)를 돌려준다."""
    lam = C / freq_hz
    return lam, lam / 4.0

def classify_band(freq_hz):
    """주파수(Hz)에 해당하는 전자기파 대역 이름을 돌려준다."""
    if freq_hz < 3e11:
        return "radio/microwave"
    if freq_hz < 4.3e14:
        return "infrared"
    if freq_hz <= 7.5e14:
        return "visible"
    return "uv/x/gamma"

print(wavelength_and_quarter_antenna(2.4e9))
print(classify_band(2.4e9), classify_band(5.5e14))
`,
  },
]);
