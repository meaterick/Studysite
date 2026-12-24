import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/uart-async-serial";

export default defineLesson({
  id: "uart-async-serial",
  title: "UART 비동기 직렬 통신",
  tier: "core",
  requires: ["adc-sampling-sensors"],
  goal: "UART 8N1 프레임의 비트 순서와 실효 전송률, 클록 오차 허용 범위를 계산하고 ISR 기반 원형 링 버퍼를 구현한다.",
  why: "UART는 단 두 가닥의 데이터 선만으로 디버그 콘솔, GPS·블루투스 모듈, 산업용 RS-485 장비와 통신하는 기본 인터페이스다.",
  body: md`
### 직렬 통신과 클록 선이 없는 UART 8N1 프레임

MCU가 PC나 외부 센서 모듈에 1바이트(8비트)를 보낼 때 전선 8가닥을 나란히 연결하는 대신, **직렬(Serial) 통신**은 데이터 선 한 가닥으로 비트를 시간 순서대로 한 개씩 내보낸다.

**UART(Universal Asynchronous Receiver-Transmitter)**는 공유 클록 선 없이 \`TX\`(송신), \`RX\`(수신), \`GND\`(공통 $0\,\mathrm{V}$ 기준 접지)만으로 일대일 전이중 통신을 수행한다. 송신측 \`TX\`는 수신측 \`RX\`에 교차 연결하고, 두 장치의 \`GND\`를 반드시 함께 묶어야 HIGH와 LOW 전압 기준이 일치한다.

클록 선이 없으므로 두 장치는 초당 심볼 수인 **보드레이트(baud rate)**(예: 9600, 115200 bps)와 프레임 형식을 미리 합의해야 한다. 가장 흔한 **8N1** 형식(데이터 8비트, 패리티 없음, 정지 1비트)은 총 **10비트**로 1바이트를 보낸다.

| 구간 | 비트 수 | 논리 수준 | 역할 |
| --- | ---: | --- | --- |
| 유휴(Idle) | — | HIGH (1) | 통신이 없을 때 선 유지 |
| 시작(Start) | 1 | LOW (0) | 하강 에지로 프레임 시작 동기화 |
| 데이터(D0~D7) | 8 | **LSB 우선** | 0번 비트부터 7번 비트 순으로 전송 |
| 패리티(선택) | 0 또는 1 | 짝수/홀수 | 단일 비트 오류 검출 |
| 정지(Stop) | 1 또는 2 | HIGH (1) | 프레임 종료와 다음 시작 에지 보장 |

115200 bps 8N1에서 1비트 폭은 $1 / 115200 \approx 8.68\,\mu\mathrm{s}$이고 1바이트(10비트) 전송 시간은 약 $86.8\,\mu\mathrm{s}$다. 따라서 실효 데이터 전송률은 $115200 / 8$이 아니라 $115200 / 10 = 11{,}520\,\mathrm{B/s}$다.

### 16배 오버샘플링과 보드레이트 오차 한계

수신측 UART는 Start 비트의 하강 에지를 감지한 뒤, 보통 보드레이트의 16배 속도로 클록을 세어 각 비트의 정중앙($0.5T, 1.5T, \dots, 9.5T$)에서 전압을 샘플링한다.

만약 수신 클록이 송신 클록보다 상대 오차 $\varepsilon$만큼 어긋나면, 10번째 비트인 Stop 비트 중앙($9.5T$)에서의 누적 위상 이탈은 $9.5\,\varepsilon$이 된다. 이 이탈이 $\pm 0.5T$(비트 폭의 절반)를 넘으면 인접 비트를 잘못 읽어 **프레이밍 오류(Framing Error)**가 발생한다.

\`\`\`math
9.5\,\lvert \varepsilon \rvert < 0.5 \implies \lvert \varepsilon \rvert < \frac{0.5}{9.5} \approx 5.26\%
\`\`\`

실제 회로에서는 상승·하강 지연과 16배 오버샘플링 양자화 오차를 고려해 송수신 합산 오차를 $\pm 3\%\sim 4\%$ 이내, **각 장치당 $\pm 2\%$ 이하**로 제한한다.

:::warn 흔한 실수: 1바이트 수신 후 메인 루프에서 늦게 읽어 오버런을 일으킨다
UART 하드웨어 수신 레지스터(\`RDR\`)는 보통 1바이트만 담는다. 115200 bps에서는 $86.8\,\mu\mathrm{s}$마다 새 바이트가 도착하므로, 메인 루프가 그 안에 읽지 못하면 이전 바이트가 덮어씌워지는 **오버런 오류(Overrun Error)**가 생긴다. 수신 ISR이 도착 즉시 **원형 링 버퍼(Ring Buffer)**에 넣고 메인 루프가 꺼내 써야 한다.
:::

아래 코드는 문자 \`'A'\`(\`0x41\`)의 8N1 LSB-first 비트열, 클록 오차별 위상 이탈, 그리고 4바이트 원형 링 버퍼(SPSC \`head\`/\`tail\`)의 동작을 보여 준다.

\`\`\`python
byte_val = 0x41  # 'A' = 0b0100_0001
data_lsb_first = [(byte_val >> i) & 1 for i in range(8)]
frame_8n1 = [0] + data_lsb_first + [1]  # Start(0) + D0..D7 + Stop(1)
print("0x41 8N1 프레임:", "".join(map(str, frame_8n1)))

baud = 115200
print(f"실효 전송률: {baud // 10} B/s, 1프레임: {10 / baud * 1e6:.2f} us")
for drift in (0.02, 0.06):
    shift_pct = 9.5 * drift * 100
    print(f"클록 오차 {drift:.0%} -> Stop 비트 이탈 {shift_pct:.1f}% ({'오류' if shift_pct >= 50 else '정상'})")

# 단일 생산자(ISR)-단일 소비자(메인) 링 버퍼(1칸 비워 full/empty 구분)
buf, head, tail = [0] * 4, 0, 0
for b in (0x41, 0x42, 0x43):
    nxt = (head + 1) % 4
    if nxt != tail:
        buf[head], head = b, nxt
popped = []
while tail != head:
    popped.append(hex(buf[tail]))
    tail = (tail + 1) % 4
print("링 버퍼 출력:", popped)
\`\`\`

\`\`\`output
0x41 8N1 프레임: 0100000101
실효 전송률: 11520 B/s, 1프레임: 86.81 us
클록 오차 2% -> Stop 비트 이탈 19.0% (정상)
클록 오차 6% -> Stop 비트 이탈 57.0% (오류)
링 버퍼 출력: ['0x41', '0x42', '0x43']
\`\`\`

실제 MCU에서 \`count\` 변수를 ISR(\`count++\`)과 메인 루프(\`count--\`)가 함께 수정하면 RMW 경쟁 상태가 생긴다. 따라서 실제 펌웨어에서는 \`count\` 갱신을 짧은 임계 구역으로 감싸거나, 위 코드처럼 ISR은 \`head\`만, 메인 루프는 \`tail\`만 수정하는 **무잠금 SPSC(단일 생산자-단일 소비자) 링 버퍼**를 사용한다.

다음 레슨인 [[lesson:spi-sync-bus]]에서는 공유 클록 선을 이용해 훨씬 빠른 전이중 통신을 수행하는 SPI 버스를 다룬다.
`,
  experiment: {
    title: "UART 프레임 파형과 클록 오차에 따른 프레이밍 오류",
    diagram: "emb-uart-frame",
    instructions: md`
1. 전송 바이트 \`0x41\`, 보드레이트 115200 bps, 패리티 None(8N1), 클록 오차 0%에서 D0~D7 비트 순서를 읽고 프레임 길이와 실효 데이터율을 기록하십시오.
2. 패리티를 None에서 Even으로 바꾸십시오. 프레임 비트 수와 실효 데이터율의 변화를 확인하고, \`0x41\`(1이 2개)에서 패리티 비트가 0인 이유를 확인하십시오.
3. 패리티를 None으로 되돌린 뒤 수신 클록 오차를 0%에서 +2%, +6%로 차례로 올리십시오. Stop 비트의 샘플링 세로선이 비트 경계를 넘어가는 시점을 관찰하십시오.
`,
    expected: md`
- \`0x41\`(\`0b01000001\`)은 LSB 우선이므로 D0=1, D1~D5=0, D6=1, D7=0 순으로 전송된다. 115200 bps 8N1은 10비트($86.806\,\mu\mathrm{s}$), 실효 전송률은 11,520 B/s다.
- Even 패리티를 켜면 11비트 프레임이 되어 실효 전송률은 10,473 B/s로 줄어든다. \`0x41\`은 데이터 비트 중 1의 개수가 이미 짝수(2개)이므로 짝수 패리티 비트는 0이다.
- 클록 오차 +2%에서는 Stop 비트 위상 이탈이 +19%(50% 미만)로 정상이지만, +6%에서는 +57%(50% 이상)가 되어 비트 경계를 벗어나 프레이밍 오류가 발생한다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "칸이 8개인 링 버퍼에서 `head`가 1번으로 돌아왔다. 두 값을 예측해 적으십시오.",
      code: c`
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint8_t head = 1, tail = 6;
    printf("%d %d\n", head - tail, (head + 8 - tail) % 8);
    return 0;
}
`,
      expected: "-5 3",
      explanation: "`uint8_t`끼리의 뺄셈은 `int`로 넓어져 계산되므로 -5가 된다. 칸 수 8을 더한 뒤 나머지를 구하면 6, 7, 0번 칸에 들어 있는 3바이트가 나온다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "보드레이트 `9600 bps`, 프레임 형식 `8N1`(시작 1 + 데이터 8 + 정지 1)로 연속 전송할 때 초당 보낼 수 있는 최대 데이터 바이트 수는?",
      choices: [
        "`960 B/s`",
        "`1200 B/s`",
        "`800 B/s`",
        "`9600 B/s`",
      ],
      answer: 0,
      explanation: "8N1은 1바이트를 보내는 데 Start 1비트와 Stop 1비트를 포함해 총 10비트가 필요하므로 $9600 / 10 = 960\\,\\mathrm{B/s}$다. `1200 B/s`는 오버헤드 2비트를 빼고 8로 나눈 흔한 오답이다.",
    },
    {
      key: "c2",
      question: "UART 8N1으로 바이트 `0x05`(`0b0000_0101`)를 전송할 때 Start 비트 직후 가장 먼저 선에 나타나는 데이터 비트 3개(D0, D1, D2)의 순서는?",
      choices: [
        "`0, 0, 0`",
        "`1, 0, 1`",
        "`1, 1, 0`",
        "`0, 1, 0`",
      ],
      answer: 1,
      explanation: "UART는 최하위 비트(LSB, D0)부터 전송한다. `0x05`의 하위 3비트는 D0=1, D1=0, D2=1이므로 `1, 0, 1` 순으로 나간다. `0, 0, 0`은 MSB(D7)부터 보낸다고 착각했을 때의 값이다.",
    },
    {
      key: "c3",
      question: "UART 수신기가 Start 비트의 하강 에지로 동기화한 뒤 10비트(8N1) 프레임을 읽는다. 송신과 수신의 클록 오차 합이 `6%`일 때 프레이밍 오류가 발생하는 이유는?",
      choices: [
        "Start 비트가 HIGH로 뒤집혀 프레임 시작을 감지하지 못하기 때문이다.",
        "패리티 비트가 자동으로 추가되어 프레임 길이가 12비트로 늘어나기 때문이다.",
        "비트마다 오차가 누적되어 10번째 Stop 비트의 샘플링 시점이 비트 중앙에서 50% 이상 벗어나기 때문이다.",
        "TX 선의 전압이 3.3 V에서 1.8 V로 떨어져 논리 문턱을 못 넘기 때문이다.",
      ],
      answer: 2,
      explanation: "6% 오차가 9.5비트 동안 누적되면 $9.5 \\times 6\\% = 57\\%$만큼 샘플링 시점이 밀려 Stop 비트 구간을 벗어난다. UART의 전압 레벨이나 Start 비트 극성과는 무관하다.",
    },
    {
      key: "c4",
      question: "고속 UART 수신에서 ISR이 하드웨어 레지스터에서 바이트를 읽어 링 버퍼에 저장하고 메인 루프가 꺼내 처리하는 패턴이 해결하는 문제는?",
      choices: [
        "TX와 RX 핀을 교차하지 않고 직결했을 때의 단락 문제",
        "공유 클록 선 없이 보드레이트를 자동 탐지하는 문제",
        "외부 풀업 저항 없이 다중 슬레이브를 연결하는 문제",
        "메인 루프가 다른 작업을 하는 동안 하드웨어 수신 레지스터가 덮어씌워지는 오버런 오류",
      ],
      answer: 3,
      explanation: "ISR이 도착 즉시 1바이트 하드웨어 레지스터를 비워 링 버퍼에 쌓아 두면 메인 루프가 수 밀리초 늦게 처리해도 바이트 유실(오버런)을 막을 수 있다. 링 버퍼는 배선 교차나 다중 슬레이브 문제를 해결하지 않는다.",
    },
  ],
  references: [
    {
      title: "Analog Devices · UART: A Hardware Communication Protocol",
      url: "https://www.analog.com/en/resources/analog-dialogue/articles/uart-a-hardware-communication-protocol.html",
      note: "UART 프레임 구조, 보드레이트 동기화, 패리티와 프레이밍 오류 설명 (영문)",
    },
  ],
});
