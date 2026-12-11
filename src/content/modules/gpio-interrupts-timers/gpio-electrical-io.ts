import { defineLesson, md } from "../../kit";
import exercises from "./labs/gpio-electrical-io";

export default defineLesson({
  id: "gpio-electrical-io",
  title: "GPIO와 디지털 입출력 회로",
  tier: "core",
  requires: ["mmio-registers-volatile"],
  goal: "풀업 입력과 Push-Pull·Open-Drain 출력의 전기적 동작을 구별하고, LED 전류 제한 저항 계산과 스위치 디바운싱을 구현한다.",
  why: "레지스터 비트가 0과 1로 바뀌더라도 핀에 연결된 저항과 스위치 회로가 맞지 않으면 오동작하거나 부품이 손상된다.",
  body: md`
### 디지털 논리 문턱 전압과 플로팅 입력

MCU의 **GPIO(General-Purpose Input/Output)** 핀은 전압을 논리 0(LOW) 또는 1(HIGH)로 읽거나 출력한다. 3.3 V CMOS 핀에서는 대략 $V_{IL} \le 0.3\,V_{DD}$(약 $1.0\,\mathrm{V}$ 이하)를 LOW로, $V_{IH} \ge 0.7\,V_{DD}$(약 $2.3\,\mathrm{V}$ 이상)를 HIGH로 판별한다.

입력 핀에 스위치를 연결할 때 스위치가 열려 있으면 핀이 전원에도 접지에도 연결되지 않는 **플로팅(floating)** 상태가 된다. 플로팅 핀은 주변 전자기 잡음에 따라 0과 1을 무작위로 오간다.

이를 막기 위해 핀을 저항으로 $V_{DD}$에 연결하는 **풀업(Pull-up)** 또는 GND에 연결하는 **풀다운(Pull-down)** 저항을 둔다.

[[diagram:emb-gpio-circuit]]

풀업 입력에 스위치를 GND 쪽으로 연결하면 스위치가 열렸을 때 핀이 HIGH(1), 눌렸을 때 GND와 이어져 LOW(0)가 된다. 이처럼 동작 상태가 LOW인 신호를 **Active-Low**라 한다.

### Push-Pull 출력과 Open-Drain 출력

| 출력 모드 | 내부 트랜지스터 구동 | HIGH 생성 방법 | 주요 용도 |
| --- | --- | --- | --- |
| **Push-Pull** | P-MOS(HIGH) + N-MOS(LOW) | 내부 P-MOS가 $V_{DD}$에 직접 연결 | LED, SPI, UART TX 등 고속 단방향 출력 |
| **Open-Drain** | N-MOS(LOW)만 존재 | 외부 풀업 저항이 선을 $V_{DD}$로 끌어올림 | I2C 버스 공유, 서로 다른 전압 레벨 연결 |

두 Push-Pull 출력 핀을 한 선에 직접 연결하고 한쪽은 HIGH, 다른 쪽은 LOW를 출력하면 $V_{DD}$에서 GND로 큰 단락 전류가 흘러 핀이 손상된다. 반면 Open-Drain은 LOW만 구동하므로 여러 장치가 한 선을 안전하게 공유할 수 있다.

### LED 전류 제한 저항과 스위치 디바운싱

GPIO 핀에 LED를 직렬 저항 없이 직접 연결하면 과전류가 흐른다. 전원 전압 $V_{DD}$, LED 순방향 전압 강하 $V_f$, 목표 전류 $I_f$가 주어지면 [[lesson:ohms-law|옴의 법칙]]으로 직렬 저항을 구한다.

\`\`\`math
R = \frac{V_{DD} - V_f}{I_f}
\`\`\`

예를 들어 $V_{DD} = 3.3\,\mathrm{V}$, 적색 LED $V_f = 2.0\,\mathrm{V}$, $I_f = 10\,\mathrm{mA} = 0.01\,\mathrm{A}$이면 $R = (3.3 - 2.0) / 0.01 = 130\,\Omega$이다.

기계식 택트 스위치를 누르거나 뗄 때는 금속 접점이 $1\sim 10\,\mathrm{ms}$ 동안 여러 번 튕겨 0과 1이 반복되는 **바운싱(bouncing)**이 발생한다.

:::warn 흔한 실수: 스위치 핀을 한 번만 읽고 눌림 횟수를 센다
바운싱이 일어나는 몇 밀리초 동안 MCU는 수만 번 이상 명령어를 실행한다. 디바운싱 없이 핀 변화만 세면 버튼을 한 번 눌러도 5~10회 눌린 것으로 오인하므로, 일정 횟수(또는 일정 시간) 연속으로 같은 값이 유지될 때만 상태를 확정해야 한다.
:::

아래 코드는 LED 직렬 저항 계산과 3연속 일치 기준의 소프트웨어 디바운서 동작을 보여 준다.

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

인덱스 2의 짧은 0과 인덱스 8의 짧은 1은 3연속 조건을 채우지 못해 무시되고, 안정된 눌림(인덱스 6)과 뗌(인덱스 12)만 한 번씩 기록된다. 다음 레슨인 [[lesson:interrupts-nvic-concurrency]]에서는 주기적으로 핀을 검사하는 폴링 대신 하드웨어 인터럽트로 이벤트를 즉시 처리하는 방법을 배운다.
`,
  exercises,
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
      question: "기계식 버튼을 한 번 눌렀는데 인터럽트 카운터가 4만큼 증가했다. 가장 먼저 점검할 원인과 대응은?",
      choices: [
        "풀업 저항값이 너무 작아 전류가 역류하므로 저항을 제거한다.",
        "MCU 클록이 너무 느려 인터럽트가 누락되므로 클록을 높인다.",
        "LED 직렬 저항이 커서 입력 전압이 낮아지므로 저항을 줄인다.",
        "금속 접점 바운싱으로 짧은 펄스가 여러 번 발생하므로 디바운싱을 추가한다.",
      ],
      answer: 3,
      explanation: "기계식 접점이 닫힐 때 수 밀리초 동안 튀면서 여러 번의 에지를 발생시켜 인터럽트가 중복 실행된다. 시간 창이나 연속 샘플 확인으로 디바운싱해야 한다. 클록 속도를 높이면 오히려 바운싱 에지를 더 잘 잡아 문제가 악화된다.",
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
