import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/embedded-intro-first-steps";

export default defineLesson({
  id: "embedded-intro-first-steps",
  title: "임베디드 시스템 첫걸음: 센서·두뇌·구동기",
  tier: "core",
  goal: "임베디드 시스템의 3단계 제어 흐름(입력·처리·출력)을 설명하고, MCU·펌웨어·전원·클록의 역할을 구분한다.",
  why: "하드웨어 레지스터나 통신 버스를 배우기 전에, 임베디드 기기가 어떤 부품으로 이루어져 어떻게 반복 동작하는지 큰 그림을 먼저 잡아야 한다.",
  body: md`
### 일상 속 임베디드 시스템

**임베디드 시스템(Embedded System)**은 특정한 일을 수행하도록 기계나 전자 제품 안에 내장된 소형 컴퓨터다. 스마트폰이나 노트북은 문서 작성·웹 검색·영상 편집처럼 사용자가 원하는 여러 프로그램을 바꾸어 실행한다. 반면 임베디드 기기는 정해진 목적 한 가지를 안정적으로 오래 수행한다.

- **전기밥솥**: 온도 센서로 솥 바닥의 온도를 읽고, 목표 온도에 맞게 열선을 껐다 켠다.
- **자동문**: 적외선 센서로 사람이 다가왔는지 감지하고, 모터를 돌려 문을 연 뒤 일정 시간 후 닫는다.
- **로봇청소기**: 거리 센서와 바퀴 회전 센서를 읽으며 장애물을 피해 이동한다.

이 기기들은 모두 같은 3단계 흐름을 1초에 수십~수만 번 반복한다.

[[diagram:emb-system-loop]]

1. **입력(센서·버튼)**: 온도·빛·거리·누름 같은 물리 변화를 전기 신호로 바꾼다.
2. **처리(MCU)**: 칩 안에 저장된 프로그램이 입력 신호를 읽고 규칙에 따라 판단한다.
3. **출력(구동기, 액추에이터)**: 판단 결과를 전기 신호로 내보내 LED를 켜거나 모터·히터를 움직인다.

### 처음 만나는 임베디드 핵심 용어 5가지

전자회로나 C 언어를 처음 접하더라도 아래 다섯 가지 개념만 구분하면 이후 모든 레슨의 구조가 분명해진다.

| 용어 | 역할 | 쉽게 기억하는 핵심 |
| --- | --- | --- |
| **MCU** (Microcontroller Unit) | CPU, 저장 공간(Flash), 작업 공간(SRAM), 입출력 회로를 한 칩에 모은 소형 컴퓨터 | 임베디드 기기의 두뇌 역할을 하는 단일 칩 |
| **펌웨어** (Firmware) | MCU 내부 Flash에 구워(기록해) 두고 전원이 켜지면 자동으로 실행되는 프로그램 | 전원을 껐다 켜도 사라지지 않는 기기 전용 소프트웨어 |
| **핀** (Pin) | MCU 칩 바깥으로 나와 있는 금속 다리(접점) | 센서·버튼·LED·모터와 전기 신호를 주고받는 통로 |
| **전원 ($V_{DD}$)과 접지 (GND)** | 회로를 동작시키는 전기 에너지 공급선($3.3\,\mathrm{V}$ 또는 $5\,\mathrm{V}$)과 기준점($0\,\mathrm{V}$) | 모든 전압 측정의 기준은 GND($0\,\mathrm{V}$) |
| **클록** (Clock) | 일정한 간격으로 $0$과 $1$을 반복하며 MCU에 시간 박자를 공급하는 신호 | 예: $16\,\mathrm{MHz}$ 클록은 1초에 1,600만 번 박자를 보냄 |

:::tip PC 프로그램 실행과 임베디드 펌웨어 실행의 차이
PC에서는 운영체제가 파일을 열어 프로그램을 실행하고 끝나면 종료한다. 반면 임베디드 펌웨어는 전원이 들어온 순간부터 꺼질 때까지 끝없는 반복문(\`while (1)\`) 안에서 센서 입력을 읽고 출력을 갱신한다.
:::

### 작은 제어 루프로 동작 확인하기

아래 Python 코드는 온도 센서와 버튼 입력을 받아 선풍기와 경고 LED를 제어하는 가장 단순한 임베디드 제어 루프를 흉내 낸다.

\`\`\`python
# 1초 간격으로 들어온 (온도, 강제버튼) 센서 기록
readings = [(25, False), (29, False), (24, True), (36, False)]

for sec, (temp_c, btn) in enumerate(readings, start=1):
    fan_on = btn or (temp_c >= 28)
    warn_led = temp_c >= 35
    print(f"{sec}s | 온도={temp_c}C, 버튼={btn} -> 선풍기={'ON' if fan_on else 'OFF'}, 경고LED={'ON' if warn_led else 'OFF'}")
\`\`\`

\`\`\`output
1s | 온도=25C, 버튼=False -> 선풍기=OFF, 경고LED=OFF
2s | 온도=29C, 버튼=False -> 선풍기=ON, 경고LED=OFF
3s | 온도=24C, 버튼=True -> 선풍기=ON, 경고LED=OFF
4s | 온도=36C, 버튼=False -> 선풍기=ON, 경고LED=ON
\`\`\`

실제 MCU에서는 \`temp_c\`, \`btn\`, \`fan_on\` 같은 변수가 모두 핀의 **전압**($0\,\mathrm{V}$ 또는 $3.3\,\mathrm{V}$)과 숫자 **0과 1**로 바뀐다. 다음 레슨인 [[lesson:digital-voltage-binary-basics]]에서는 전기 전압이 어떻게 0과 1의 디지털 데이터, 2진수, 16진수로 표현되는지 처음부터 익힌다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "아래 스마트 자동문 제어 루프가 출력하는 두 줄을 예측해 적으십시오.",
      code: py`
for detected, locked in [(True, False), (True, True)]:
    door_open = detected and (not locked)
    print("OPEN" if door_open else "CLOSED")
`,
      expected: "OPEN\nCLOSED",
      explanation: "첫 번째 입력은 사람이 감지(`True`)되고 잠금 해제(`False`) 상태이므로 문이 열린다(`OPEN`). 두 번째 입력은 사람이 감지되었더라도 잠금(`True`)이 켜져 있어 닫힘(`CLOSED`)을 유지한다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "전기밥솥에서 '솥 바닥 온도 측정 → 목표 온도 비교 → 열선 전원 켜기'의 세 단계를 임베디드 구성 요소로 알맞게 짝지은 것은?",
      choices: [
        "입력(센서) → 처리(MCU) → 출력(구동기)",
        "출력(구동기) → 입력(센서) → 처리(MCU)",
        "처리(MCU) → 출력(구동기) → 입력(센서)",
        "전원(GND) → 클록(Clock) → 입력(센서)",
      ],
      answer: 0,
      explanation: "온도 측정은 센서(입력), 목표 온도 비교 판단은 MCU(처리), 열선 제어는 구동기(출력)에 해당한다.",
    },
    {
      key: "c2",
      question: "MCU 칩에 전원이 꺼졌다가 다시 켜져도 기기가 즉시 원래 기능을 수행할 수 있게 프로그램을 보관하는 대상과 용어는?",
      choices: [
        "전원이 꺼지면 지워지는 임시 변수(SRAM)",
        "MCU 내부 Flash에 기록해 두는 펌웨어(Firmware)",
        "외부 선풍기 모터를 돌리는 구동기(Actuator)",
        "시간 박자를 공급하는 발진 신호(Clock)",
      ],
      answer: 1,
      explanation: "펌웨어는 비휘발성 메모리인 Flash에 저장되어 전원이 꺼져도 유지되며, 전원이 다시 켜지면 자동으로 실행된다. SRAM은 전원이 꺼지면 내용이 사라진다.",
    },
    {
      key: "c3",
      question: "임베디드 회로에서 모든 핀 전압(예: $3.3\\,\\mathrm{V}$)을 재는 기준점($0\\,\\mathrm{V}$)이 되는 단자는?",
      choices: [
        "클록(Clock)",
        "펌웨어(Firmware)",
        "접지(GND)",
        "구동기(Actuator)",
      ],
      answer: 2,
      explanation: "접지(GND)는 회로의 0 V 기준점이다. 두 회로나 센서가 신호를 주고받으려면 기준점이 같아야 하므로 GND를 함께 연결한다.",
    },
    {
      key: "c4",
      question: "클록 주파수가 $10\\,\\mathrm{MHz}$(초당 1,000만 번)인 MCU에서 클록 1회 진동(1주기)에 걸리는 시간은?",
      choices: [
        "$1\\,\\mathrm{ms}$",
        "$10\\,\\mu\\mathrm{s}$",
        "$10\\,\\mathrm{ns}$",
        "$100\\,\\mathrm{ns}$",
      ],
      answer: 3,
      explanation: "주기 $T = 1 / f = 1 / (10 \\times 10^6\\,\\mathrm{Hz}) = 10^{-7}\\,\\mathrm{s} = 100\\,\\mathrm{ns}$다. $10\\,\\mathrm{ns}$는 $100\\,\\mathrm{MHz}$의 주기이며 $10\\,\\mu\\mathrm{s}$는 $100\\,\\mathrm{kHz}$의 주기다.",
    },
  ],
  references: [
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (Ch. 1)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "임베디드 시스템의 정의와 센서·처리기·구동기 제어 루프 개요 (영문)",
    },
  ],
});
