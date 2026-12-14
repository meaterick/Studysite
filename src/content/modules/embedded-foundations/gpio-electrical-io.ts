import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/gpio-electrical-io";

export default defineLesson({
  id: "gpio-electrical-io",
  title: "GPIO 입출력: LED 켜기와 버튼 읽기",
  tier: "core",
  requires: ["digital-voltage-binary-basics"],
  goal: "GPIO 핀의 입력(풀업·Active-Low)과 출력(Push-Pull·Open-Drain) 회로를 구별하고, LED 전류 제한 저항 계산과 스위치 디바운싱을 구현한다.",
  why: "MCU에서 가장 먼저 다루는 장치가 LED와 버튼이며, 저항과 입출력 회로가 맞지 않으면 코드가 정확해도 오동작하거나 부품이 손상된다.",
  body: md`
### GPIO 핀과 LED 전류 제한 저항

**GPIO(General-Purpose Input/Output)**는 펌웨어 설정에 따라 **입력**(외부 전압 읽기) 또는 **출력**($0\,\mathrm{V}$ 또는 $3.3\,\mathrm{V}$ 내보내기)으로 쓸 수 있는 MCU의 기본 핀이다.

출력 핀으로 LED를 켤 때는 반드시 **직렬 저항**을 함께 연결해야 한다. LED는 일정 전압(순방향 전압 $V_f$, 적색 기준 약 $2.0\,\mathrm{V}$)을 넘으면 전류를 거의 막지 않아, 저항 없이 $3.3\,\mathrm{V}$ 핀에 바로 연결하면 과전류가 흘러 LED나 MCU 핀이 망가진다.

전원 전압 $V_{DD}$ 중 LED가 $V_f$를 쓰고 남은 전압 $(V_{DD} - V_f)$가 저항에 걸린다. 목표 전류 $I_f$를 흘리기 위한 저항값은 [[lesson:ohms-law|옴의 법칙]]으로 구한다.

\`\`\`math
R = \frac{V_{DD} - V_f}{I_f}
\`\`\`

예를 들어 $V_{DD} = 3.3\,\mathrm{V}$, 적색 LED $V_f = 2.0\,\mathrm{V}$, 목표 전류 $I_f = 10\,\mathrm{mA} = 0.01\,\mathrm{A}$이면 저항에 걸리는 전압은 $3.3 - 2.0 = 1.3\,\mathrm{V}$이고, 필요한 저항은 $R = 1.3 / 0.01 = 130\,\Omega$다.

### 버튼 입력의 플로팅 문제와 풀업(Active-Low) 회로

이번에는 GPIO를 입력으로 설정해 버튼을 읽는 상황을 살펴본다. 스위치를 누르지 않았을 때 핀이 $3.3\,\mathrm{V}$에도 GND에도 연결되지 않은 채 공중에 떠 있으면 **플로팅(floating)** 상태가 된다. 플로팅 핀은 전선이 안테나 역할을 해 주변 전기 잡음을 받아 0과 1을 무작위로 오간다.

이를 막기 위해 핀을 큰 저항(예: $10\,\mathrm{k}\Omega$)으로 $V_{DD}$에 연결하는 **풀업(Pull-up)** 또는 GND에 연결하는 **풀다운(Pull-down)** 저항을 둔다.

[[diagram:emb-gpio-circuit]]

풀업 저항과 GND 쪽 스위치를 함께 쓰면 버튼 상태는 다음과 같이 읽힌다.

- **버튼을 떼었을 때(열림)**: 풀업 저항을 통해 핀이 $3.3\,\mathrm{V}$로 유지 → 논리 **1 (HIGH)**
- **버튼을 눌렀을 때(닫힘)**: 핀이 GND와 직접 이어져 $0\,\mathrm{V}$가 됨 → 논리 **0 (LOW)**

이처럼 동작(눌림) 상태가 0(LOW)인 신호를 **Active-Low**라 하며, 대부분 MCU가 내부 풀업 저항을 기본 제공하므로 실무에서 가장 널리 쓰인다.

### Push-Pull 출력과 Open-Drain 출력

| 출력 모드 | 내부 스위치(트랜지스터) 구성 | HIGH 생성 방법 | 주요 용도 |
| --- | --- | --- | --- |
| **Push-Pull** | 위쪽(P-MOS) + 아래쪽(N-MOS) | 내부 P-MOS가 핀을 $V_{DD}$에 직접 연결 | LED, SPI, UART TX 등 고속 출력 |
| **Open-Drain** | 아래쪽(N-MOS)만 존재 | 외부 풀업 저항이 선을 $V_{DD}$로 끌어올림 | I2C 버스 공유, 서로 다른 전압 연결 |

두 Push-Pull 출력 핀을 한 선에 직접 묶고 한쪽은 HIGH, 다른 쪽은 LOW를 출력하면 $V_{DD}$에서 GND로 큰 단락 전류가 흘러 핀이 손상된다. 반면 Open-Drain은 LOW만 직접 당기고 HIGH는 외부 풀업에 맡기므로 여러 장치가 한 선을 안전하게 공유할 수 있다.

### 스위치 바운싱과 디바운싱

기계식 버튼을 누르거나 뗄 때는 내부 금속 접점이 $1\sim 10\,\mathrm{ms}$ 동안 미세하게 여러 번 튕겨 0과 1이 반복되는 **바운싱(bouncing)**이 발생한다.

:::warn 흔한 실수: 스위치 핀을 한 번만 읽고 눌림 횟수를 센다
바운싱이 일어나는 몇 밀리초 동안 MCU는 수만 번 이상 명령어를 실행한다. 디바운싱 없이 핀 변화만 세면 버튼을 한 번 눌러도 5~10회 눌린 것으로 오인하므로, 일정 횟수(또는 일정 시간) 연속으로 같은 값이 유지될 때만 상태를 확정해야 한다.
:::

아래 코드는 LED 직렬 저항 계산과 3연속 일치 기준의 소프트웨어 디바운서 동작을 확인한다.

\`\`\`python
v_dd, v_f, i_f = 3.3, 2.0, 0.010
r_ohm = (v_dd - v_f) / i_f
print(f"LED 직렬 저항: {r_ohm:.1f} ohm")

# Active-Low 버튼 원시 샘플 (1=열림, 0=눌림; 0과 1이 튀는 바운싱 포함)
samples = [1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1]
stable = 1
count = 0
events = []
for idx, s in enumerate(samples):
    if s != stable:
        count += 1
        if count >= 3:
            stable = s
            count = 0
            events.append((idx, "PRESSED" if stable == 0 else "RELEASED"))
    else:
        count = 0
print("확정된 이벤트:", events)
\`\`\`

\`\`\`output
LED 직렬 저항: 130.0 ohm
확정된 이벤트: [(6, 'PRESSED'), (12, 'RELEASED')]
\`\`\`

인덱스 2의 짧은 0과 인덱스 8의 짧은 1은 3연속 조건을 채우지 못해 무시되고, 안정된 눌림(인덱스 6)과 뗌(인덱스 12)만 한 번씩 기록된다. 이제 LED와 버튼이 전기적으로 어떻게 동작하는지 익혔으므로, 다음 모듈의 [[lesson:binary-fixed-width-bits]]에서는 펌웨어 코드가 여러 핀 중 원하는 핀의 비트만 골라 조작하는 비트 마스크 연산을 배운다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "풀업(Active-Low) 버튼 핀의 원시값 리스트를 읽고 눌렸을 때만 LED를 켜는 아래 코드의 출력을 예측해 적으십시오.",
      code: py`
button_pins = [1, 0, 0, 1]  # 1=열림, 0=눌림
led_states = ["ON" if pin == 0 else "OFF" for pin in button_pins]
print(" ".join(led_states))
`,
      expected: "OFF ON ON OFF",
      explanation: "풀업 입력(Active-Low)에서는 버튼이 눌렸을 때 핀이 GND와 연결되어 `0`이 읽힌다. 따라서 `0`인 두 번째·세 번째 시점에만 LED가 `ON`이 된다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "내부 풀업 저항이 켜진 입력 핀과 GND 사이에 택트 스위치를 연결했다. 스위치를 누르고 있을 때 핀의 논리 상태는?",
      choices: [
        "0 (LOW)",
        "1 (HIGH)",
        "플로팅(불확정)",
        "0과 1이 주기적으로 교대한다.",
      ],
      answer: 0,
      explanation: "스위치가 닫히면 핀이 GND에 직접 연결되어 전압이 0 V(LOW)가 된다. 스위치가 열려 있을 때 풀업 저항이 핀을 HIGH(1)로 유지하므로 플로팅이 생기지 않는다.",
    },
    {
      key: "c2",
      question: "여러 MCU 출력 핀이 하나의 공유 신호선을 함께 제어해야 한다. 단락을 피하기 위한 출력 모드와 외부 부품 조합은?",
      choices: [
        "Push-Pull 출력과 직렬 다이오드 없음",
        "Open-Drain 출력과 외부 풀업 저항",
        "Push-Pull 출력과 외부 풀다운 저항",
        "입력 플로팅 모드와 외부 커패시터",
      ],
      answer: 1,
      explanation: "Open-Drain은 각 핀이 LOW만 직접 당기고 HIGH는 공통 외부 풀업 저항이 만들므로, 두 핀이 동시에 다른 논리를 내보내도 전원-접지 단락이 생기지 않는다. Push-Pull 출력끼리 직접 묶으면 HIGH와 LOW 충돌 시 과전류가 흐른다.",
    },
    {
      key: "c3",
      question: "$3.3\\,\\mathrm{V}$ GPIO 출력으로 순방향 전압이 $1.8\\,\\mathrm{V}$인 LED에 $5\\,\\mathrm{mA}$를 흘리려 한다. 필요한 직렬 저항값은?",
      choices: [
        "$150\\,\\Omega$",
        "$220\\,\\Omega$",
        "$300\\,\\Omega$",
        "$660\\,\\Omega$",
      ],
      answer: 2,
      explanation: "저항에 걸리는 전압은 $3.3 - 1.8 = 1.5\\,\\mathrm{V}$이고 전류는 $0.005\\,\\mathrm{A}$이므로 $R = 1.5 / 0.005 = 300\\,\\Omega$다. $660\\,\\Omega$은 LED 순방향 전압 $V_f$를 빼지 않고 $3.3 / 0.005$로 계산했을 때의 오류다.",
    },
    {
      key: "c4",
      question: "기계식 버튼을 한 번 눌렀는데 카운터가 4만큼 증가했다. 가장 먼저 점검할 원인과 대응은?",
      choices: [
        "풀업 저항값이 너무 작아 전류가 역류하므로 저항을 제거한다.",
        "MCU 클록이 너무 느려 입력이 누락되므로 클록을 높인다.",
        "LED 직렬 저항이 커서 입력 전압이 낮아지므로 저항을 줄인다.",
        "금속 접점 바운싱으로 짧은 펄스가 여러 번 발생하므로 디바운싱을 추가한다.",
      ],
      answer: 3,
      explanation: "기계식 접점이 닫힐 때 수 밀리초 동안 튀면서 0과 1이 여러 번 반복된다. 시간 창이나 연속 샘플 확인으로 디바운싱해야 한다. 클록 속도를 높이면 오히려 바운싱 펄스를 더 민감하게 잡아 문제가 커진다.",
    },
  ],
  references: [
    {
      title: "Jack Ganssle · A Guide to Debouncing",
      url: "https://www.ganssle.com/debouncing.htm",
      note: "실제 스위치 바운싱 오실로스코프 측정 데이터와 하드웨어·소프트웨어 디바운싱 기법 (영문)",
    },
    {
      title: "UT Austin EE 319K · Jonathan Valvano Embedded Systems",
      url: "https://users.ece.utexas.edu/~valvano/",
      note: "MCU GPIO 포트 회로, 스위치와 LED 인터페이싱 기초 (영문)",
    },
  ],
});
