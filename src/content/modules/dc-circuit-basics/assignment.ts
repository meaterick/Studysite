import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "dc-circuit-design",
  kind: "module",
  title: "직류 회로 설계 계산기: LED·전압 분배기·RC 필터",
  summary: md`

전류·저항·옴의 법칙·전력 정격·직렬/병렬 전압 분배기·RC 필터를 실제 전자 회로 설계 문제에 적용합니다. LED 보호 저항과 와트 정격 선정, 부하가 연결된 전압 분배기의 전압 강하 분석, 센서 노이즈 제거용 RC 저역통과 필터 설계를 Python으로 구현하고 스스로 점검합니다.

**핵심** 단계 세 개(LED 전류 제한 저항 설계, 부하 전압 분배기 해석, RC 충·방전 및 필터 설계)를 먼저 완료하고, **보충** 단계에서 부품 선정 근거를 정리합니다.
`,
  requirements: [
    "`design_led_resistor`가 LED 순방향 전압과 목표 전류에 맞는 직렬 저항값, 소비 전력, 2배 안전 여유를 충족하는 표준 정격 전력을 정확히 계산한다.",
    "`loaded_voltage_divider`가 아래 저항 $R_2$와 부하 저항 $R_{\\mathrm{load}}$의 병렬 합성을 반영해 무부하 대비 실제 출력 전압과 강하 오차를 계산한다.",
    "`analyze_rc_filter`가 시정수 $\\tau$, 차단 주파수 $f_c$, $1\\tau$ 충전·방전 전압을 계산한다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "led",
      title: "LED 전류 제한 저항과 정격 전력 선정",
      tier: "core",
      instructions: md`

전원 전압 \`v_supply\`(V), LED 순방향 전압 \`v_forward\`(V), 목표 전류 \`i_target_ma\`(mA)를 받아 직렬 보호 저항을 설계하는 \`design_led_resistor(v_supply, v_forward, i_target_ma)\`를 작성합니다([[lesson:ohms-law]]).

- 저항 양단 전압 $V_R = V_{\mathrm{supply}} - V_f$, 목표 전류 $I = i_{\mathrm{target\_ma}} / 1000$ (A)
- 필요한 저항 $R = V_R / I$ ($\Omega$), 저항 소비 전력 $P_R = V_R \cdot I$ (W)
- 표준 정격 목록 \`STANDARD_WATTS = (0.125, 0.25, 0.5, 1.0, 2.0)\`에서 **2배 안전 여유**($P_{\mathrm{rated}} \ge 2 P_R$)를 만족하는 가장 작은 값을 \`recommended_watt\`로 고릅니다(초과하면 \`None\`).
- \`{"r_ohm": R, "power_w": P_R, "recommended_watt": recommended_watt}\`를 돌려줍니다.
`,
      cells: [
        {
          kind: "code",
          id: "led-code",
          label: "LED 저항 설계",
          starter: py`
STANDARD_WATTS = (0.125, 0.25, 0.5, 1.0, 2.0)

def design_led_resistor(v_supply, v_forward, i_target_ma):
    """LED 보호 저항(Ω), 소비 전력(W), 2배 여유 기준 표준 정격(W)을 계산한다."""
    # TODO: r_ohm, power_w, recommended_watt를 계산합니다.
    return {"r_ohm": 0.0, "power_w": 0.0, "recommended_watt": None}

print(design_led_resistor(5.0, 2.0, 20.0))
print(design_led_resistor(12.0, 2.0, 30.0))
`,
        },
      ],
    },
    {
      id: "divider",
      title: "부하가 연결된 전압 분배기 해석",
      tier: "core",
      instructions: md`

무부하 전압 분배기에 실제로 부하 저항 \`r_load\`가 출력 단자와 GND 사이에 연결되면 \`r2\`와 \`r_load\`가 **병렬**이 되어 출력 전압이 내려갑니다([[lesson:dc-circuits]]). 이를 계산하는 \`loaded_voltage_divider(v_in, r1, r2, r_load)\`를 작성합니다.

- \`v_unloaded\`: 부하가 없을 때의 출력 전압 $V_{\mathrm{in}} \frac{R_2}{R_1 + R_2}$
- \`r2_eff\`: $R_2$와 $R_{\mathrm{load}}$의 병렬 등가 저항 $\frac{R_2 R_{\mathrm{load}}}{R_2 + R_{\mathrm{load}}}$
- \`v_loaded\`: 부하 연결 시 실제 출력 전압 $V_{\mathrm{in}} \frac{R_{2,\mathrm{eff}}}{R_1 + R_{2,\mathrm{eff}}}$
- \`drop_pct\`: 무부하 대비 전압 강하율(\`100 * (v_unloaded - v_loaded) / v_unloaded\`)
- 네 키를 담은 딕셔너리를 돌려줍니다.
`,
      cells: [
        {
          kind: "code",
          id: "divider-code",
          label: "부하 전압 분배기",
          starter: py`
def loaded_voltage_divider(v_in, r1, r2, r_load):
    """무부하·부하 출력 전압(V), 병렬 합성 R2(Ω), 강하율(%)을 계산한다."""
    # TODO: v_unloaded, r2_eff, v_loaded, drop_pct를 계산합니다.
    return {"v_unloaded": 0.0, "r2_eff": 0.0, "v_loaded": 0.0, "drop_pct": 0.0}

print(loaded_voltage_divider(5.0, 1000.0, 2000.0, 20000.0))
print(loaded_voltage_divider(5.0, 1000.0, 2000.0, 2000.0))
`,
        },
      ],
    },
    {
      id: "rc",
      title: "RC 시정수와 저역통과 필터 분석",
      tier: "core",
      instructions: md`

저항 \`r_ohm\`, 축전기 \`c_farad\`, 공급 전압 \`v_supply\`를 받아 RC 회로의 핵심 지표를 계산하는 \`analyze_rc_filter(r_ohm, c_farad, v_supply)\`를 작성합니다([[lesson:rc-charging]]).

- \`tau_s\`: 시정수 $RC$ (초)
- \`cutoff_hz\`: 차단 주파수 $f_c = \frac{1}{2\pi RC}$ (Hz)
- \`v_at_1tau\`: $t = \tau$에서의 충전 전압 $V_{\mathrm{supply}}(1 - e^{-1})$
- \`v_at_5tau\`: $t = 5\tau$에서의 충전 전압 $V_{\mathrm{supply}}(1 - e^{-5})$
`,
      cells: [
        {
          kind: "code",
          id: "rc-code",
          label: "RC 필터 분석",
          starter: py`
import math

def analyze_rc_filter(r_ohm, c_farad, v_supply):
    """시정수(s), 차단 주파수(Hz), 1τ·5τ 충전 전압(V)을 계산한다."""
    # TODO: tau_s, cutoff_hz, v_at_1tau, v_at_5tau를 계산합니다.
    return {"tau_s": 0.0, "cutoff_hz": 0.0, "v_at_1tau": 0.0, "v_at_5tau": 0.0}

print(analyze_rc_filter(10e3, 100e-9, 3.3))
`,
        },
      ],
    },
    {
      id: "review",
      title: "부품 정격과 부하 효과 설계 검토",
      tier: "supplement",
      instructions: md`

위 세 단계의 수치 결과를 바탕으로 실제 회로 제작 시 주의해야 할 설계 원칙을 정리합니다.
`,
      cells: [
        {
          kind: "text",
          id: "review-answer",
          prompt: "(1) LED 저항에서 2배 정격 여유를 두는 이유, (2) 전압 분배기 출력에 낮은 부하 저항을 직접 연결하면 안 되는 이유, (3) RC 필터에서 시정수 $\\tau$를 키우면 응답 속도와 고주파 노이즈 제거 사이에 어떤 절충이 생기는지 작성해 주십시오.",
          minChars: 180,
          template: "1. 저항 정격 여유:\n\n2. 전압 분배기 부하 효과:\n\n3. RC 시정수와 필터 절충:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "LED 보호 저항 및 정격 선정", points: 35, guide: "저항값, 소비 전력, 2배 여유 기준 표준 정격을 정확히 계산한다." },
    { id: "r2", label: "부하 전압 분배기 해석", points: 30, guide: "병렬 등가 저항과 무부하 대비 실제 전압 강하율을 정확히 구한다." },
    { id: "r3", label: "RC 시정수·차단 주파수 분석", points: 25, guide: "시정수, 저역통과 차단 주파수, $1\\tau$/$5\\tau$ 전압을 정확히 계산한다." },
    { id: "r4", label: "설계 검토 보고", points: 10, guide: "정격 여유, 부하 효과, 응답 속도-노이즈 절충을 물리 법칙과 연결해 설명한다." },
  ],
  autoTests: [
    {
      id: "t-led",
      taskId: "led",
      title: "LED 저항값·소비 전력·표준 정격 선정",
      code: py`
r1 = design_led_resistor(5.0, 2.0, 20.0)
assert abs(r1["r_ohm"] - 150.0) < 1e-9
assert abs(r1["power_w"] - 0.06) < 1e-9
assert r1["recommended_watt"] == 0.125

r2 = design_led_resistor(12.0, 2.0, 30.0)
assert abs(r2["r_ohm"] - (10.0 / 0.03)) < 1e-9
assert abs(r2["power_w"] - 0.3) < 1e-9
assert r2["recommended_watt"] == 1.0
`,
      hint: "$P_R = (V_{\\mathrm{supply}} - V_f) \\cdot I$이고, `recommended_watt`는 `STANDARD_WATTS` 중 `w >= 2 * power_w - 1e-12`인 첫 값입니다.",
    },
    {
      id: "t-divider",
      taskId: "divider",
      title: "부하 연결 시 병렬 합성과 전압 강하율",
      code: py`
d = loaded_voltage_divider(5.0, 1000.0, 2000.0, 2000.0)
assert abs(d["v_unloaded"] - (10.0 / 3.0)) < 1e-9
assert abs(d["r2_eff"] - 1000.0) < 1e-9
assert abs(d["v_loaded"] - 2.5) < 1e-9
assert abs(d["drop_pct"] - 25.0) < 1e-9
`,
      hint: "$R_{2,\\mathrm{eff}} = (R_2 \\cdot R_{\\mathrm{load}}) / (R_2 + R_{\\mathrm{load}})$입니다.",
    },
    {
      id: "t-rc",
      taskId: "rc",
      title: "RC 시정수·차단 주파수·충전 전압 검증",
      code: py`
res = analyze_rc_filter(10e3, 100e-9, 3.3)
assert abs(res["tau_s"] - 1e-3) < 1e-12
assert abs(res["cutoff_hz"] - 1.0 / (2.0 * math.pi * 1e-3)) < 1e-9
assert abs(res["v_at_1tau"] - 3.3 * (1 - math.exp(-1))) < 1e-9
assert abs(res["v_at_5tau"] - 3.3 * (1 - math.exp(-5))) < 1e-9
`,
      hint: "`tau_s = r_ohm * c_farad`, `cutoff_hz = 1.0 / (2.0 * math.pi * tau_s)`입니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "목표 차단 주파수에 맞는 저항 계산",
      prompt: md`

고정된 축전기 \`c_farad\`(F)와 목표 차단 주파수 \`target_fc_hz\`(Hz)가 주어졌을 때 필요한 저항값 $R = \frac{1}{2\pi f_c C}$ ($\Omega$)을 구하고, E6 표준 저항 계열 \`[1.0, 1.5, 2.2, 3.3, 4.7, 6.8]\`의 $10^k$ 배수 중 가장 가까운 값을 고르는 \`pick_rc_resistor(c_farad, target_fc_hz)\`를 작성합니다. \`(이론값_R, 가장_가까운_표준값)\` 튜플을 돌려줍니다.
`,
      starter: py`
import math

E6 = [1.0, 1.5, 2.2, 3.3, 4.7, 6.8]

def pick_rc_resistor(c_farad, target_fc_hz):
    """목표 f_c에 필요한 이론 저항값과 가장 가까운 E6 표준 저항값을 돌려준다."""
    # TODO: ideal_r를 구하고 10^(k-1) ~ 10^(k+1) 범위의 E6 후보 중 |cand - ideal_r|가 최소인 값을 고릅니다.
    return 0.0, 0.0

print(pick_rc_resistor(100e-9, 1000.0))
`,
      tests: py`
@test("100 nF, 1 kHz 목표 -> 이론값 약 1591.5 Ω, 표준 E6 1500 Ω")
def _():
    ideal, std = pick_rc_resistor(100e-9, 1000.0)
    assert abs(ideal - (1.0 / (2.0 * math.pi * 1000.0 * 100e-9))) < 1e-6
    assert abs(std - 1500.0) < 1e-6

@test("10 nF, 500 Hz 목표 -> 이론값 약 31831 Ω, 표준 E6 33000 Ω")
def _():
    ideal, std = pick_rc_resistor(10e-9, 500.0)
    assert abs(ideal - 31830.989) < 0.01
    assert abs(std - 33000.0) < 1e-6

@test("이론값이 9 kΩ이면 다음 자리의 10 kΩ이 6.8 kΩ보다 가깝다")
def _():
    ideal, std = pick_rc_resistor(10e-9, 1768.388)
    assert abs(ideal - 9000.0) < 0.1
    assert abs(std - 10000.0) < 1e-6
`,
      hints: [
        "`ideal = 1.0 / (2.0 * math.pi * target_fc_hz * c_farad)`로 이론값을 구합니다.",
        "`exp = math.floor(math.log10(ideal))`로 자릿수를 구한 뒤 `k in (exp - 1, exp, exp + 1)`에 대해 `m * (10 ** k)` 후보를 만들고 `min(candidates, key=lambda c: abs(c - ideal))`을 고릅니다.",
      ],
      solution: py`
import math

E6 = [1.0, 1.5, 2.2, 3.3, 4.7, 6.8]

def pick_rc_resistor(c_farad, target_fc_hz):
    """목표 f_c에 필요한 이론 저항값과 가장 가까운 E6 표준 저항값을 돌려준다."""
    ideal = 1.0 / (2.0 * math.pi * target_fc_hz * c_farad)
    exp = math.floor(math.log10(ideal))
    candidates = [m * (10 ** k) for k in (exp - 1, exp, exp + 1) for m in E6]
    nearest = min(candidates, key=lambda c: abs(c - ideal))
    return ideal, nearest

print(pick_rc_resistor(100e-9, 1000.0))
`,
    },
  ],
});
