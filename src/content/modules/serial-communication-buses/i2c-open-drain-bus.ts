import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/i2c-open-drain-bus";

export default defineLesson({
  id: "i2c-open-drain-bus",
  title: "I2C 공유 버스와 오픈드레인",
  tier: "core",
  requires: ["spi-sync-bus"],
  goal: "I2C 오픈드레인 풀업 회로의 상승 시간 제약을 계산하고, 7비트 주소 패킹과 START·ACK·STOP 프레임 흐름을 해석한다.",
  why: "배선 공간과 핀 수가 부족한 보드에서 온습도·기압·OLED·EEPROM 등 여러 칩을 단 두 선으로 제어할 때 I2C를 사용한다.",
  body: md`
### 단 2선으로 여러 장치를 묶는 오픈드레인 버스

SPI는 빠르지만 센서가 5개만 되어도 \`SCLK\`·\`MOSI\`·\`MISO\` 3선에 장치별 \`CS\` 5선이 더해져 총 8개의 핀이 필요하다. **I2C(Inter-Integrated Circuit)**는 직렬 데이터 선 \`SDA\`와 직렬 클록 선 \`SCL\` 단 두 가닥에 여러 장치를 병렬로 연결하고, 각 장치의 **고유 7비트 주소**를 불러 대화하는 반이중(Half-Duplex) 동기 버스다.

[[diagram:emb-i2c-frame]]

모든 장치의 \`SDA\`와 \`SCL\` 핀은 [[lesson:gpio-electrical-io|Open-Drain]]으로 동작하며, 두 선은 외부 **풀업 저항** $R_p$로 $V_{DD}$에 연결된다. 어느 한 장치라도 선을 LOW로 당기면 버스 전체가 LOW가 되고, 모든 장치가 손을 놓아야 풀업 저항을 통해 HIGH로 올라간다(Wired-AND). 이 구조 덕분에 여러 컨트롤러가 동시에 전송해도 단락 없이 **버스 중재(Arbitration)**가 가능하다. 또한 느린 타깃이 \`SCL\`을 LOW로 붙잡아 속도를 늦추는 **클록 스트레칭(Clock Stretching)**도 지원된다.

### START·STOP, 7비트 주소와 ACK/NACK

일반 데이터 전송 중에는 \`SCL\`이 LOW일 때만 \`SDA\`가 바뀐다. 반면 \`SCL\`이 **HIGH**인 상태에서 \`SDA\`가 변하면 특수 제어 신호로 해석한다.

- **START(S)**: \`SCL\`이 HIGH일 때 \`SDA\`가 HIGH → LOW로 하강
- **STOP(P)**: \`SCL\`이 HIGH일 때 \`SDA\`가 LOW → HIGH로 상승

START 직후 컨트롤러는 **7비트 주소와 1비트 R/W 플래그(0 = 쓰기, 1 = 읽기)**를 합친 8비트를 MSB 우선으로 보낸다.

\`\`\`math
\text{addr\_byte} = (\text{addr}_7 \ll 1) \mid \text{rw}
\`\`\`

:::warn 흔한 실수: 데이터시트의 7비트 주소를 시프트하지 않고 그대로 전송한다
예를 들어 온도 센서 TMP102의 7비트 주소는 \`0x48\`(\`0b1001000\`)이다. 실제 버스 첫 바이트는 왼쪽으로 1비트 민 \`0x90\`(쓰기) 또는 \`0x91\`(읽기)이 된다. 사용하는 HAL 라이브러리가 7비트 주소를 받는지, 이미 시프트된 8비트 주소를 받는지 반드시 확인해야 한다.
:::

매 8비트 전송이 끝난 뒤 9번째 클록에서 수신측이 \`SDA\`를 LOW로 당기면 **ACK(수신 확인)**, 당기지 않아 풀업으로 HIGH가 유지되면 **NACK(미응답 또는 읽기 종료)**다.

### 풀업 저항과 상승 시간 제약 (NXP UM10204)

오픈드레인 선이 LOW에서 HIGH로 올라갈 때는 풀업 저항 $R_p$와 버스 기생 정전용량 $C_b$의 [[lesson:rc-charging|RC 충전]] 곡선을 따른다. NXP 공식 규격(UM10204)에 따르면 논리 30%($0.3\,V_{DD}$)에서 70%($0.7\,V_{DD}$)까지 걸리는 상승 시간 $t_r$은 다음과 같이 근사한다.

\`\`\`math
t_r \approx 0.8473\, R_p\, C_b
\`\`\`

| I2C 속도 모드 | 최대 클록 | 허용 최대 상승 시간 $t_{r,\max}$ | 최대 버스 용량 $C_{b,\max}$ |
| --- | ---: | ---: | ---: |
| Standard-mode (Sm) | $100\,\mathrm{kHz}$ | $1000\,\mathrm{ns}$ | $400\,\mathrm{pF}$ |
| Fast-mode (Fm) | $400\,\mathrm{kHz}$ | $300\,\mathrm{ns}$ | $400\,\mathrm{pF}$ |

풀업 저항 $R_p$가 너무 크면 상승 시간이 길어져 400 kHz에서 파형이 HIGH에 도달하기 전에 클록이 끝나 통신이 실패한다. 반대로 $R_p$가 너무 작으면 LOW를 당길 때 싱크 전류 $I_{OL} = (V_{DD} - V_{OL}) / R_p$가 규격(보통 $3\,\mathrm{mA}$)을 넘어 LOW 전압이 충분히 내려가지 않는다.

아래 코드에서 7비트 주소 패킹과 Fast-mode($400\,\mathrm{kHz}$) 기준 풀업 저항 적합성을 계산한다.

\`\`\`python
addr7 = 0x48
write_byte = (addr7 << 1) | 0
read_byte = (addr7 << 1) | 1
print(f"7-bit 0x{addr7:02X} -> write=0x{write_byte:02X}, read=0x{read_byte:02X}")

# Fast-mode (t_r_max = 300 ns), C_b = 100 pF, V_dd = 3.3 V, V_ol = 0.4 V, I_ol_max = 3 mA
c_b = 100e-12
t_r_max = 300e-9
rp_min = (3.3 - 0.4) / 0.003
rp_max = t_r_max / (0.8473 * c_b)
print(f"허용 Rp 범위: {rp_min:.0f} ohm ~ {rp_max:.0f} ohm")
for rp in (2200, 4700, 10000):
    tr_ns = 0.8473 * rp * c_b * 1e9
    print(f"Rp={rp:5d} ohm -> tr={tr_ns:5.1f} ns ({'적합' if rp_min <= rp <= rp_max else '규격 초과'})")
\`\`\`

\`\`\`output
7-bit 0x48 -> write=0x90, read=0x91
허용 Rp 범위: 967 ohm ~ 3541 ohm
Rp= 2200 ohm -> tr=186.4 ns (적합)
Rp= 4700 ohm -> tr=398.2 ns (규격 초과)
Rp=10000 ohm -> tr=847.3 ns (규격 초과)
\`\`\`

$C_b = 100\,\mathrm{pF}$ 조건에서 100 kHz Standard-mode에서는 흔히 쓰는 $4.7\,\mathrm{k}\Omega$이 충분하지만($398.2 < 1000\,\mathrm{ns}$), 400 kHz Fast-mode에서는 $2.2\,\mathrm{k}\Omega$처럼 더 작은 풀업 저항이 필요하다. 다음 모듈의 [[lesson:superloop-fsm-rtos]]에서는 이런 여러 센서·통신 드라이버를 하나의 MCU 안에서 충돌 없이 실행하는 펌웨어 아키텍처로 넘어간다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "같은 16비트 `0xE700`을 부호 없이 읽을 때와 부호 있게 읽을 때, 오른쪽으로 4칸 시프트한 값을 예측해 적으십시오.",
      code: c`
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint16_t bytes = 0xE700;
    int16_t temperature = (int16_t)bytes;
    printf("%d %d\n", bytes >> 4, temperature >> 4);
    return 0;
}
`,
      expected: "3696 -400",
      explanation: "`0xE700`은 부호 없이 읽으면 59136이고 16으로 나누면 3696이다. `int16_t`로 읽으면 최상위 비트가 1이라 -6400이고, 부호를 유지한 채 16으로 나누면 -400이다. 센서 값이 음수가 될 수 있으면 시프트하기 전에 부호 있는 자료형으로 바꾸어야 한다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "I2C 센서의 7비트 주소가 `0x76`이다. 이 센서에서 데이터를 읽기 위해 START 직후 보내야 하는 8비트 주소 바이트는?",
      choices: [
        "`0x77`",
        "`0xEC`",
        "`0xED`",
        "`0x76`",
      ],
      answer: 2,
      explanation: "7비트 주소 `0x76`을 왼쪽으로 1비트 시프트하면 `0xEC`이고, 읽기(R/W=1) 비트를 OR하면 `0xED`다. `0xEC`는 쓰기 주소 바이트이며, `0x77`은 1비트 시프트를 빠뜨린 오답이다.",
    },
    {
      key: "c2",
      question: "I2C 버스에서 컨트롤러가 주소를 전송한 뒤 9번째 클록에서 `SDA`가 HIGH로 읽혔다(NACK). 이 신호의 의미는?",
      choices: [
        "해당 주소의 타깃이 정상 응답해 데이터 전송을 준비했다.",
        "버스에 연결된 모든 타깃이 동시에 데이터를 전송하기 시작했다.",
        "클록 스트레칭이 완료되어 속도가 400 kHz로 자동 상승했다.",
        "해당 주소의 장치가 응답하지 않았거나(부재·주소 불일치) 수신을 거부했다.",
      ],
      answer: 3,
      explanation: "I2C에서 ACK는 수신측이 9번째 클록에 `SDA`를 LOW로 당기는 신호다. HIGH(NACK)가 유지되었다는 것은 주소가 틀렸거나 장치 전원이 꺼져 응답한 타깃이 없음을 뜻한다.",
    },
    {
      key: "c3",
      question: "I2C 버스에 너무 큰 풀업 저항(예: $47\\,\\mathrm{k}\\Omega$)을 연결했을 때 400 kHz Fast-mode에서 발생하는 문제의 원인은?",
      choices: [
        "RC 시정수가 커져 신호의 LOW→HIGH 상승 시간이 규격($300\\,\\mathrm{ns}$)을 초과하기 때문이다.",
        "LOW를 당길 때 싱크 전류가 지나치게 커져 MCU 핀이 과열되기 때문이다.",
        "오픈드레인 핀이 자동으로 Push-Pull 모드로 바뀌어 단락이 나기 때문이다.",
        "7비트 주소가 10비트 주소로 바뀌어 프레임 길이가 늘어나기 때문이다.",
      ],
      answer: 0,
      explanation: "상승 시간 $t_r \\approx 0.8473 R_p C_b$는 풀업 저항 $R_p$에 비례한다. $R_p$가 너무 크면 상승 에지가 둥글게 눕고 HIGH 문턱에 도달하지 못한다. 싱크 전류 과다는 반대로 $R_p$가 너무 작을 때 발생한다.",
    },
    {
      key: "c4",
      question: "I2C에서 일반 데이터 비트 전송과 달리 START 조건을 구분하는 전기적 규칙은?",
      choices: [
        "`SDA`가 HIGH인 동안 `SCL`이 LOW에서 HIGH로 올라간다.",
        "`SCL`이 HIGH인 동안 `SDA`가 HIGH에서 LOW로 떨어진다.",
        "`SCL`과 `SDA`가 동시에 10 ms 동안 LOW를 유지한다.",
        "`SCL`이 LOW인 동안 `SDA`가 1에서 0으로 떨어진다.",
      ],
      answer: 1,
      explanation: "데이터 비트는 `SCL`이 LOW일 때만 바뀌고 `SCL`이 HIGH일 때는 안정되어야 한다. 따라서 `SCL`이 HIGH인 동안 `SDA`가 하강하면 START, 상승하면 STOP으로 고유하게 구분된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "I2C 버스에서 외부 풀업 저항 $R_p$를 선정할 때 왜 하한($R_{p,\min}$)과 상한($R_{p,\max}$)이 동시에 존재하는지 전기적 원리로 설명하라.",
      answer: md`
I2C 핀은 오픈드레인이므로 LOW 출력 시 내부 N-MOS가 전류를 접지로 흘려보내고, HIGH 전환 시에는 외부 풀업 저항 $R_p$가 버스 기생 정전용량 $C_b$를 충전한다. $R_p$가 너무 작으면($R_p < R_{p,\min}$) LOW를 당길 때 싱크 전류 $(V_{DD} - V_{OL})/R_p$가 핀 허용 전류(보통 $3\,\mathrm{mA}$)를 초과해 LOW 전압이 기준치 이하로 내려가지 않는다. 반대로 $R_p$가 너무 크면($R_p > R_{p,\max}$) 상승 시간 $t_r \approx 0.8473\,R_p\,C_b$가 통신 모드의 최대 허용 상승 시간을 넘어 고속에서 파형이 무너진다.
`,
      keyPoints: [
        "Rp가 너무 작으면 싱크 전류 한계 때문에 LOW 출력이 제대로 떨어지지 않음을 설명했다.",
        "Rp가 너무 크면 RC 상승 시간이 길어져 허용 상승 시간 규격을 초과함을 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "NXP Semiconductors · UM10204 I2C-bus Specification and User Manual",
      url: "https://www.nxp.com/docs/en/user-guide/UM10204.pdf",
      note: "I2C 프로토콜, 속도 모드, 7비트 주소와 풀업 저항 계산 공식 표준 문서 (영문)",
    },
    {
      title: "Analog Devices · I2C Communication Protocol Primer",
      url: "https://www.analog.com/en/resources/analog-dialogue/articles/i2c-communication-protocol-understanding-i2c-primer-pmbus-and-smbus.html",
      note: "I2C 오픈드레인 배선, START/STOP, ACK/NACK와 클록 스트레칭 해설 (영문)",
    },
  ],
});
