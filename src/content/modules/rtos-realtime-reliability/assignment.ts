import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "embedded-sensor-rtos",
  kind: "module",
  title: "임베디드 센서 노드 펌웨어 시뮬레이터",
  summary: md`

임베디드 시스템의 네 영역(MMIO 비트·W1C 레지스터, SHT3x CRC-8 센서 프레임 검증 및 업스케일 정수 EMA 필터, 고정 우선순위 RTA 마감 시한 분석, 워치독 체크인 정책)을 하나의 파이썬 펌웨어 시뮬레이터로 통합 구현하고 스스로 점검합니다.

**핵심** 단계 세 개(MMIO/W1C 레지스터 제어, 센서 CRC-8·정수 EMA 처리, RTA 스케줄링·워치독 판정)를 먼저 완료하고, **보충** 단계에서 시스템 신뢰성 검토 문서를 작성합니다.
`,
  requirements: [
    "`apply_reg_ops`가 일반 비트 필드 교체와 W1C 보류 플래그 해제를 정확히 처리한다.",
    "`crc8_sht3x`와 `process_sensor_frames`가 SHT3x 규격(다항식 `0x31`, 초기값 `0xFF`)으로 손상 프레임을 걸러 내고 정상 샘플에만 업스케일 정수 EMA를 적용한다.",
    "`check_rta_schedulability`가 블록 시간 $B_i$를 포함한 고정점 응답 시간을 계산할 때 마감 시한 초과($R > D$)를 수렴보다 먼저 판정한다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "mmio",
      title: "MMIO 비트 필드 설정과 W1C 인터럽트 해제",
      tier: "core",
      instructions: md`

하드웨어 레지스터 제어의 두 기본 함수를 완성합니다([[lesson:embedded-c-pointers-structs]], [[lesson:mmio-registers-volatile]]).

- \`update_bitfield(reg, shift, width, val)\`: 32비트 레지스터 \`reg\`에서 \`shift\`부터 \`width\`비트 구간을 지운 뒤 \`val\`을 기록한 32비트 정수(\`& 0xFFFFFFFF\`)를 돌려줍니다.
- \`clear_w1c_bits(pending, clear_mask)\`: W1C 보류 레지스터 \`pending\`에서 \`clear_mask\`의 1인 비트만 해제한 결과를 돌려줍니다.
`,
      cells: [
        {
          kind: "code",
          id: "mmio-code",
          label: "MMIO·W1C 제어",
          starter: py`
def update_bitfield(reg, shift, width, val):
    """[shift+width-1:shift] 구간만 val로 교체한 32비트 레지스터 값을 반환한다."""
    # TODO: 마스크로 구간을 지운 뒤 새 값을 OR해 32비트로 마스킹합니다.
    return 0

def clear_w1c_bits(pending, clear_mask):
    """W1C 레지스터에서 clear_mask의 1비트만 0으로 해제한다."""
    # TODO: pending & ~clear_mask를 반환합니다.
    return 0

print(hex(update_bitfield(0x0000_00F3, 4, 2, 0b01)))
print(bin(clear_w1c_bits(0b1011, 1 << 0)))
`,
        },
      ],
    },
    {
      id: "sensor",
      title: "SHT3x CRC-8 프레임 검증과 정수 EMA 필터",
      tier: "core",
      instructions: md`

I2C 온습도 센서 SHT3x의 3바이트 프레임 \`(msb, lsb, rx_crc)\` 목록을 받아 무결성을 검증하고 정상 원시값에만 업스케일 정수 EMA를 적용하는 두 함수를 작성합니다([[lesson:protocol-selection-checksum]], [[lesson:adc-sampling-sensors]]).

- \`crc8_sht3x(data)\`: 다항식 \`0x31\`, 초기값 \`0xFF\`로 CRC-8(MSB 우선)을 계산합니다.
- \`process_sensor_frames(frames, shift=2)\`: 각 프레임 \`(msb, lsb, rx_crc)\`에 대해 \`crc8_sht3x([msb, lsb]) == rx_crc\`이면 16비트 빅 엔디언 원시값 \`(msb << 8) | lsb\`를 정상 샘플로 채택하고, 불일치하면 폐기(\`dropped += 1\`)합니다. 채택된 정상 샘플들에 업스케일 누산기 정수 EMA(\`acc = first << shift\`, 매 샘플 \`acc = acc - (acc >> shift) + x\`, 출력 \`(acc + (1 << (shift - 1))) >> shift\`)를 적용해 \`{"filtered": 리스트, "dropped": 폐기_수}\`를 돌려줍니다.
`,
      cells: [
        {
          kind: "code",
          id: "sensor-code",
          label: "CRC-8 검증 및 EMA 필터",
          starter: py`
def crc8_sht3x(data):
    """SHT3x 규격 CRC-8(poly=0x31, init=0xFF) 계산."""
    # TODO: 초기값 0xFF에서 바이트별 8비트 시프트·XOR 계산을 작성합니다.
    return 0

def process_sensor_frames(frames, shift=2):
    """정상 CRC 프레임만 빅 엔디언으로 복원하고 업스케일 정수 EMA를 적용한다."""
    # TODO: CRC 통과 샘플을 모으고 dropped 개수와 filtered 리스트를 반환합니다.
    return {"filtered": [], "dropped": 0}

print(hex(crc8_sht3x([0xBE, 0xEF])))
`,
        },
      ],
    },
    {
      id: "rta",
      title: "RTA 응답 시간 검증과 워치독 체크인 정책",
      tier: "core",
      instructions: md`

실시간 태스크 집합의 마감 시한 충족 여부와 워치독 갱신 여부를 판정하는 두 함수를 작성합니다([[lesson:response-time-analysis-edf]], [[lesson:watchdog-power-reliability]]).

- \`check_rta_schedulability(tasks)\`: \`tasks\`는 우선순위가 높은 순서대로 \`[(name, T, C, D, B), ...]\`입니다. 각 태스크에 대해 $R^{(0)} = C_i + B_i$에서 시작해 고정점 반복을 수행하되, **반드시 \`nxt > D\` 검사를 \`nxt == r\`보다 먼저** 수행해 초기 $C_i + B_i > D_i$인 경우에도 정확히 \`False\`를 판정합니다. 반환값은 \`[(name, response_time, ok), ...]\`입니다.
- \`watchdog_decision(checkin_mask, required_mask)\`: 필수 태스크 비트가 모두 체크인되었으면 \`"KICK"\`, 하나라도 빠졌으면 \`"WAIT_RESET"\`을 돌려줍니다.
`,
      cells: [
        {
          kind: "code",
          id: "rta-code",
          label: "RTA 및 워치독 판정",
          starter: py`
import math

def check_rta_schedulability(tasks):
    """고정 우선순위 태스크 리스트의 RTA 응답 시간과 마감 충족 여부를 반환한다."""
    results = []
    # TODO: 각 태스크의 R을 고정점 반복으로 구하고 nxt > d를 먼저 검사합니다.
    return results

def watchdog_decision(checkin_mask, required_mask):
    """필수 태스크가 모두 체크인했으면 'KICK', 아니면 'WAIT_RESET'을 반환한다."""
    # TODO: 비트 마스크 조건을 작성합니다.
    return "WAIT_RESET"

sample_tasks = [("ctrl", 5, 2, 5, 0), ("comm", 10, 3, 10, 1)]
print(check_rta_schedulability(sample_tasks))
print(watchdog_decision(0b111, 0b101), watchdog_decision(0b011, 0b101))
`,
        },
      ],
    },
    {
      id: "safety",
      title: "시스템 신뢰성·디버깅 설계 검토",
      tier: "supplement",
      instructions: md`

위에서 구현한 센서 노드를 실제 필드(배터리 구동, 24시간 무인 운영)에 투입하기 전 점검할 안전·디버깅 전략을 정리합니다.
`,
      cells: [
        {
          kind: "text",
          id: "safety-answer",
          prompt: "(1) SHT3x 센서 I2C 프레임에서 CRC 오류를 무시하고 EMA 필터에 넣을 때 생기는 문제, (2) 워치독을 타이머 ISR 안에서 무조건 갱신하면 안 되는 이유, (3) 필드에서 원인을 알 수 없는 정지(HardFault)가 발생했을 때 SWD 디버거로 확인할 핵심 레지스터 두 가지를 설명해 주십시오.",
          minChars: 180,
          template: "1. CRC 미검증 샘플의 영향:\n\n2. 워치독 갱신 위치 원칙:\n\n3. HardFault SWD 추적 항목:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "MMIO·W1C 레지스터 제어", points: 30, guide: "비트 필드 교체와 W1C 단일 비트 해제를 정확히 구현한다." },
    { id: "r2", label: "SHT3x CRC-8과 업스케일 EMA", points: 35, guide: "CRC-8(`0x31`, `0xFF`)으로 손상 프레임을 폐기하고 데드존 없는 업스케일 EMA를 적용한다." },
    { id: "r3", label: "RTA 마감 판정과 워치독 정책", points: 25, guide: "$B_i$ 포함 RTA에서 `nxt > d` 선검사로 경계 버그 없이 판정하고 워치독 마스크를 확인한다." },
    { id: "r4", label: "신뢰성·디버깅 검토", points: 10, guide: "CRC 방어, 워치독 감시 구조, HardFault(`CFSR`/`PC`) 추적 절차를 구체적으로 정리한다." },
  ],
  autoTests: [
    {
      id: "t-mmio",
      taskId: "mmio",
      title: "MMIO 비트 필드 교체 및 W1C 해제 검증",
      code: py`
assert update_bitfield(0x0000_00F3, 4, 2, 0b01) == 0x0000_00D3
assert update_bitfield(0xFFFF_FFFF, 28, 4, 0x5) == 0x5FFF_FFFF
assert clear_w1c_bits(0b1011, 1 << 0) == 0b1010
assert clear_w1c_bits(0b1011, 0b0011) == 0b1000
`,
      hint: "`mask = ((1 << width) - 1) << shift`를 이용해 `(reg & ~mask) | ((val << shift) & mask)`를 32비트(`& 0xFFFFFFFF`)로 정리합니다.",
    },
    {
      id: "t-sensor",
      taskId: "sensor",
      title: "SHT3x CRC-8 테스트 벡터(0xBEEF -> 0x92) 및 EMA 필터링",
      code: py`
assert crc8_sht3x([0xBE, 0xEF]) == 0x92
c1 = crc8_sht3x([0x08, 0x00])  # 2048
c2 = crc8_sht3x([0x08, 0x02])  # 2050
frames = [
    (0x08, 0x00, c1),
    (0xFF, 0xFF, 0x00),  # 손상 프레임 -> 폐기
    (0x08, 0x02, c2),
    (0x08, 0x02, c2),
    (0x08, 0x02, c2),
    (0x08, 0x02, c2),
    (0x08, 0x02, c2),
    (0x08, 0x02, c2),
]
res = process_sensor_frames(frames, shift=2)
assert res["dropped"] == 1
assert res["filtered"][0] == 2048 and res["filtered"][-1] == 2050
`,
      hint: "SHT3x 데이터시트 공식 테스트 벡터 `[0xBE, 0xEF]`의 CRC-8은 `0x92`입니다. `dropped`는 CRC 불일치 프레임 수입니다.",
    },
    {
      id: "t-rta",
      taskId: "rta",
      title: "RTA 초기 마감 초과 경계 사례 및 워치독 마스크 판정",
      code: py`
# 태스크 0 자체가 C + B > D인 경계 사례에서도 False를 반환해야 함
bad_first = [("t0", 4, 3, 4, 2)]
assert check_rta_schedulability(bad_first) == [("t0", 5, False)]
ok_set = [("t1", 4, 1, 4, 0), ("t2", 5, 2, 5, 0), ("t3", 20, 4, 20, 0)]
assert check_rta_schedulability(ok_set) == [("t1", 1, True), ("t2", 3, True), ("t3", 14, True)]
assert watchdog_decision(0b111, 0b101) == "KICK"
assert watchdog_decision(0b011, 0b101) == "WAIT_RESET"
`,
      hint: "`nxt > d`를 `nxt == r`보다 먼저 확인해야 태스크 0의 `c + b > d`가 `True`로 오판되지 않습니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "배터리 수명과 활성 듀티 사이클 역산",
      prompt: md`

배터리 용량 \`battery_mah\`(mAh), 활성 전류 \`i_active_ma\`(mA), 슬립 전류 \`i_sleep_ma\`(mA), 목표 수명 \`target_days\`(일)이 주어졌을 때, 목표 수명을 달성하기 위한 **최대 허용 활성 비율(duty, 0.0~1.0)**을 구하는 \`max_active_duty(battery_mah, i_active_ma, i_sleep_ma, target_days)\`를 작성합니다. 슬립만 유지해도 목표 수명에 못 미치면 \`0.0\`, 상시 활성으로도 충분하면 \`1.0\`을 돌려줍니다.
`,
      starter: py`
def max_active_duty(battery_mah, i_active_ma, i_sleep_ma, target_days):
    """목표 배터리 수명(일)을 만족하는 최대 활성 비율(0.0~1.0)을 반환한다."""
    # TODO: 허용 평균 전류 i_max = battery_mah / (target_days * 24)에서 duty를 역산하고 [0.0, 1.0]로 클램핑합니다.
    return 0.0

print(round(max_active_duty(1000.0, 20.0, 0.01, 365.0), 5))
`,
      tests: py`
@test("1000 mAh, 20 mA 활성, 0.01 mA 슬립, 365일 목표")
def _():
    d = max_active_duty(1000.0, 20.0, 0.01, 365.0)
    i_avg = d * 20.0 + (1.0 - d) * 0.01
    assert abs((1000.0 / i_avg / 24.0) - 365.0) < 1e-6

@test("경계 클램핑: 불가능하면 0.0, 상시 가능하면 1.0")
def _():
    assert max_active_duty(100.0, 20.0, 1.0, 365.0) == 0.0
    assert max_active_duty(5000.0, 10.0, 0.01, 10.0) == 1.0
`,
      hints: [
        "$I_{\\text{avg}} = d \\cdot I_{\\text{active}} + (1 - d) \\cdot I_{\\text{sleep}} = I_{\\text{sleep}} + d(I_{\\text{active}} - I_{\\text{sleep}})$에서 $d$를 풉니다.",
        "`i_max = battery_mah / (target_days * 24.0)`에 대해 `duty = (i_max - i_sleep_ma) / (i_active_ma - i_sleep_ma)`를 구해 `max(0.0, min(1.0, duty))`로 클램핑합니다.",
      ],
      solution: py`
def max_active_duty(battery_mah, i_active_ma, i_sleep_ma, target_days):
    """목표 배터리 수명(일)을 만족하는 최대 활성 비율(0.0~1.0)을 반환한다."""
    i_max = battery_mah / (target_days * 24.0)
    duty = (i_max - i_sleep_ma) / (i_active_ma - i_sleep_ma)
    return max(0.0, min(1.0, duty))

print(round(max_active_duty(1000.0, 20.0, 0.01, 365.0), 5))
`,
    },
  ],
});
