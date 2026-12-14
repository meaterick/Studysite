import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/spi-sync-bus";

export default defineLesson({
  id: "spi-sync-bus",
  title: "SPI 고속 동기 직렬 통신",
  tier: "core",
  requires: ["uart-async-serial"],
  goal: "SPI 4선 전이중 시프트 레지스터 교환을 추적하고, CPOL·CPHA 조합에 따른 4가지 클록 모드를 판별한다.",
  why: "고속 IMU 센서, OLED 디스플레이, 외부 NOR Flash, SD 카드처럼 수 MHz~수십 MHz 대역폭이 필요한 장치에는 SPI를 사용한다.",
  body: md`
### SPI 4선 구조와 전이중 교환 원리

앞선 [[lesson:uart-async-serial|UART]]는 클록 선이 없어 양쪽이 보드레이트를 미리 맞춰야 하고 속도도 제한된다. **SPI(Serial Peripheral Interface)**는 컨트롤러(마스터)가 전용 클록 선 \`SCLK\`로 박자를 직접 공급하는 **동기식 전이중(Full-Duplex)** 직렬 버스여서, 클록 오차 걱정 없이 수십 MHz까지 빠르게 데이터를 주고받는다. 기본 신호선은 네 가닥이다.

| 신호선 | 방향 | 역할 |
| --- | --- | --- |
| \`SCLK\` | 컨트롤러 → 타깃 | 동기 클록 공급 |
| \`MOSI\` (COPI) | 컨트롤러 → 타깃 | 컨트롤러 송신 데이터 |
| \`MISO\` (CIPO) | 타깃 → 컨트롤러 | 타깃 응답 데이터 |
| \`CS\` (\`SS\`, Active-Low) | 컨트롤러 → 개별 타깃 | 통신할 대상 타깃 선택 (LOW일 때 활성) |

SPI의 본질은 컨트롤러와 타깃의 8비트 **시프트 레지스터(Shift Register)**가 원형으로 연결된 구조다. \`SCLK\`가 8번 뛸 때마다 컨트롤러의 1바이트가 \`MOSI\`로 밀려 나가고, 동시에 타깃의 1바이트가 \`MISO\`로 밀려 들어온다.

따라서 컨트롤러가 타깃에서 데이터를 **읽기만** 하려 해도 \`SCLK\`를 발생시키기 위해 **더미 바이트(\`0x00\` 또는 \`0xFF\`)를 송신**해야 한다.

:::warn 흔한 실수: 타깃 장치를 여러 개 연결할 때 CS 핀을 하나로 묶는다
여러 SPI 타깃은 \`SCLK\`, \`MOSI\`, \`MISO\` 세 선을 공유하지만 \`CS\`(Chip Select) 핀은 각 장치마다 별도의 GPIO로 연결해야 한다. 두 타깃의 \`CS\`를 동시에 LOW로 내리면 둘 다 \`MISO\` 선을 Push-Pull로 구동해 신호 충돌과 단락이 발생한다.
:::

### CPOL과 CPHA: 4가지 SPI 클록 모드

SPI는 단일 규격 문서가 없어 장치마다 클록 극성과 샘플링 시점이 다르다. 데이터시트에서 반드시 두 비트를 확인해야 한다.

- **CPOL(Clock Polarity)**: 통신하지 않을 때(유휴 상태) \`SCLK\`의 전압(0 = LOW, 1 = HIGH)
- **CPHA(Clock Phase)**: 데이터를 읽는(샘플링하는) 클록 에지(0 = 첫 번째 에지, 1 = 두 번째 에지)

| SPI 모드 | CPOL | CPHA | 유휴 \`SCLK\` | 데이터 샘플링 에지 |
| --- | ---: | ---: | --- | --- |
| Mode 0 | 0 | 0 | LOW | 상승 에지 (첫 번째) |
| Mode 1 | 0 | 1 | LOW | 하강 에지 (두 번째) |
| Mode 2 | 1 | 0 | HIGH | 하강 에지 (첫 번째) |
| Mode 3 | 1 | 1 | HIGH | 상승 에지 (두 번째) |

[[diagram:emb-spi-modes]]

컨트롤러와 센서의 Mode 설정이 어긋나면 데이터가 반 클록 어긋난 시점에 읽혀 비트 전체가 1비트 왼쪽 또는 오른쪽으로 밀리거나 깨진다.

### 8클록 시프트 레지스터 교환 추적하기

아래 코드는 컨트롤러가 \`0xA5\`를 보내면서 타깃의 상태 바이트 \`0x3C\`를 동시에 수신하는 8클록(MSB 우선) 교환을 시뮬레이션한다.

\`\`\`python
master_reg = 0xA5  # 1010_0101
slave_reg = 0x3C   # 0011_1100

for clk in range(1, 9):
    mosi = (master_reg >> 7) & 1
    miso = (slave_reg >> 7) & 1
    master_reg = ((master_reg << 1) | miso) & 0xFF
    slave_reg = ((slave_reg << 1) | mosi) & 0xFF
    if clk in (1, 4, 8):
        print(f"clk {clk}: MOSI={mosi}, MISO={miso} | master=0x{master_reg:02X}, slave=0x{slave_reg:02X}")
\`\`\`

\`\`\`output
clk 1: MOSI=1, MISO=0 | master=0x4A, slave=0x79
clk 4: MOSI=0, MISO=1 | master=0x53, slave=0xCA
clk 8: MOSI=1, MISO=0 | master=0x3C, slave=0xA5
\`\`\`

8클록이 끝나면 두 레지스터의 값이 정확히 맞바뀐다. SPI는 Push-Pull 출력으로 구동하고 ACK 오버헤드가 없어 UART나 I2C보다 훨씬 빠르다(보통 10~50 MHz). 다만 타깃이 늘어날수록 \`CS\` 핀이 하나씩 더 필요하고 하드웨어 수준의 수신 확인(ACK)이 없다. 다음 레슨인 [[lesson:i2c-open-drain-bus]]에서는 단 2선으로 여러 센서를 주소로 구분하는 I2C 버스를 배운다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "SPI 컨트롤러가 10 MHz 클록으로 256바이트 센서 데이터를 연속 전송할 때 걸리는 시간(µs)을 계산하는 다음 코드의 출력을 예측해 적으십시오.",
      code: py`
sclk_hz = 10_000_000
total_bytes = 256
bits = total_bytes * 8
time_us = bits / sclk_hz * 1_000_000
print(f"{bits} bits, {time_us:.1f} us")
`,
      expected: "2048 bits, 204.8 us",
      explanation: "SPI는 Start/Stop 비트나 ACK 비트가 없으므로 256바이트는 정확히 $256 \\times 8 = 2048$클록이다. $2048 / 10^7 = 204.8\\,\\mu\\mathrm{s}$가 걸린다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "SPI 컨트롤러가 센서로부터 1바이트 측정값만 읽어 오려 할 때, 송신 버퍼에 더미 바이트(`0x00` 또는 `0xFF`)를 써서 전송을 시작하는 이유는?",
      choices: [
        "컨트롤러가 `SCLK` 8클록을 공급해야 데이터가 밀려 나오기 때문이다.",
        "센서가 더미 바이트를 받지 않으면 `CS` 핀이 자동으로 HIGH로 복귀하기 때문이다.",
        "비동기 UART처럼 Start 비트와 Stop 비트를 하드웨어가 강제로 생성하기 위함이다.",
        "더미 바이트가 짝수 패리티 검사 비트와 프레임 종료 마커로 쓰이기 때문이다.",
      ],
      answer: 0,
      explanation: "SPI에서는 오직 컨트롤러가 송신을 시작할 때만 `SCLK`가 생성되며 송신과 수신이 같은 시프트 레지스터로 동시에 일어난다. SPI에는 Start/Stop 비트나 자동 패리티 구조가 아니다.",
    },
    {
      key: "c2",
      question: "센서 데이터시트에 '유휴 시 `SCLK`는 HIGH이며, `SCLK`의 상승 에지에서 데이터를 샘플링한다'고 적혀 있다. 이 센서의 SPI 모드는?",
      choices: [
        "Mode 0 (`CPOL=0, CPHA=0`)",
        "Mode 3 (`CPOL=1, CPHA=1`)",
        "Mode 2 (`CPOL=1, CPHA=0`)",
        "Mode 1 (`CPOL=0, CPHA=1`)",
      ],
      answer: 1,
      explanation: "유휴 시 HIGH이므로 `CPOL=1`이다. HIGH에서 시작하면 첫 번째 에지는 하강, 두 번째 에지가 상승이므로 상승 에지 샘플링은 `CPHA=1`, 즉 Mode 3이다. Mode 2는 하강 에지에서 샘플링한다.",
    },
    {
      key: "c3",
      question: "하나의 SPI 버스에 독립 `CS` 방식으로 센서 4개를 연결하려면 MCU에 필요한 총 GPIO/SPI 핀 수는?",
      choices: [
        "4개",
        "5개",
        "7개",
        "16개",
      ],
      answer: 2,
      explanation: "`SCLK`, `MOSI`, `MISO` 3개 선을 모든 센서가 공유하고, 각 센서마다 독립 `CS` 핀이 1개씩(4개) 필요하므로 총 $3 + 4 = 7$개다. `16개`는 공유선을 센서마다 따로 뽑았을 때의 오답이다.",
    },
    {
      key: "c4",
      question: "SPI 센서에서 읽은 바이트들이 모두 왼쪽으로 1비트씩 밀려 깨지는 문제가 발생했다. 가장 먼저 의심해야 할 원인은?",
      choices: [
        "외부 풀업 저항값이 규격보다 커서 상승 시간이 느려졌다.",
        "센서가 9번째 클록에서 NACK를 보내 전송을 중단했다.",
        "UART 보드레이트 오차가 5%를 넘어 프레이밍 오류가 났다.",
        "컨트롤러와 센서의 `CPOL`·`CPHA` 모드 설정이 서로 어긋났다.",
      ],
      answer: 3,
      explanation: "SPI 컨트롤러와 타깃의 클록 극성(`CPOL`)이나 샘플링 에지(`CPHA`)가 불일치하면 반 클록 어긋난 시점에 비트를 읽어 전체 값이 1비트 시프트되거나 깨진다. 풀업 저항과 NACK는 I2C, 보드레이트 오차는 UART의 문제다.",
    },
  ],
  references: [
    {
      title: "Analog Devices · Introduction to SPI Interface",
      url: "https://www.analog.com/en/resources/analog-dialogue/articles/introduction-to-spi-interface.html",
      note: "SPI 4선 구조, CPOL/CPHA 4가지 모드 타이밍과 데이지 체인 연결 (영문)",
    },
  ],
});
