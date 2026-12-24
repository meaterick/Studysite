import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/protocol-selection-checksum";

export default defineLesson({
  id: "protocol-selection-checksum",
  title: "통신 버스 선정과 CRC 오류 검출",
  tier: "supplement",
  requires: ["i2c-open-drain-bus"],
  goal: "요구 사항에 맞게 UART·SPI·I2C·CAN 버스를 선정하고, 단순 체크섬의 한계와 CRC-8 오류 검출 알고리즘을 구현한다.",
  why: "하드웨어 설계 초기에 잘못된 버스를 고르거나 오류 검출을 빼면 배선 부족, 속도 미달, 현장 노이즈 오동작을 겪게 된다.",
  body: md`
### 요구 사항에 따른 임베디드 버스 비교

| 버스 | 최소 배선 | 대표 속도 | 다중 장치 | 전이중 | 적합 용도 |
| --- | --- | --- | --- | --- | --- |
| **UART** | 2선 (\`TX\`, \`RX\`) | ~3 Mbps | 1:1 | 예 | 디버그 콘솔, GPS·통신 모듈 |
| **SPI** | 4선 (+장치당 \`CS\`) | 10~50+ MHz | 다중 (CS 추가) | 예 | 고속 IMU, Flash, 디스플레이 |
| **I2C** | 2선 (\`SDA\`, \`SCL\`) | 100k~1 MHz | 다중 (주소) | 아니오 | 온습도·기압·전력 관리 센서 |
| **CAN / RS-485** | 2선 (차동쌍) | 1~10 Mbps | 다중 (버스) | 반이중 | 자동차·공장 장거리·고잡음 환경 |

UART·SPI·I2C는 단일 종단(single-ended) 신호라 보드 내부의 짧은 거리(수 cm~수십 cm)에 적합하다. 모터나 엔진 옆처럼 전자기 잡음이 크고 거리가 수 미터 이상인 환경에서는 두 선의 전압 차이로 데이터를 전달하는 **차동 신호(CAN, RS-485)**를 쓴다.

### 단순 체크섬의 한계와 CRC(순환 중복 검사)

전송 중 전자기 잡음으로 비트가 뒤집혔는지 확인하려면 프레임 끝에 검사 바이트를 붙인다. 가장 단순한 **가산 체크섬(Sum modulo 256)**은 구현이 쉽지만, 한 바이트가 $+1$ 되고 다른 바이트가 $-1$ 되는 2바이트 동시 오류나 바이트 순서 뒤바뀜을 전혀 잡아내지 못한다.

**CRC(Cyclic Redundancy Check)**는 데이터 비트열을 이진 다항식으로 취급한다. 이를 약속된 **생성 다항식(Generator Polynomial)**으로 나눈 나머지(자리올림 없는 XOR 나눗셈)를 검사 값으로 붙인다. 규격마다 사용하는 다항식과 초기값이 다르다. 예를 들어 **CRC-8/SMBus(ITU)**는 다항식 \`0x07\`($x^8 + x^2 + x + 1$, 초기값 \`0x00\`)을, 온습도 센서 **SHT3x**는 다항식 \`0x31\`($x^8 + x^5 + x^4 + 1$, 초기값 \`0xFF\`)을, 자동차 통신은 SAE J1850(\`0x1D\`)이나 AUTOSAR(\`0x2F\`)을 사용한다.

1. 규격에 맞는 초기값(\`0x00\` 또는 \`0xFF\`)에서 시작한다.
2. 입력 바이트를 \`crc ^= byte\`로 결합한다.
3. 8번 반복해 최상위 비트(\`0x80\`)가 1이면 왼쪽으로 1비트 시프트한 뒤 다항식(\`poly\`)과 XOR하고, 0이면 왼쪽으로 1비트 시프트만 한다.

:::warn 흔한 오해: CRC가 통과하면 악의적 위변조도 막을 수 있다
CRC는 선형 XOR 연산이므로 전자기 잡음 같은 **우발적 전송 오류**를 높은 확률로 검출하지만, 공격자가 데이터를 고친 뒤 새 CRC를 다시 계산해 붙이면 통과한다. 보안 무결성이 필요할 때는 CRC가 아니라 HMAC 같은 암호학적 메시지 인증 코드를 써야 한다.
:::

아래 코드에서 가산 체크섬은 놓치는 2바이트 보완 오류를 CRC-8이 검출하는 반례를 확인한다.

\`\`\`python
def checksum8(data):
    return sum(data) & 0xFF

def crc8(data, poly=0x07):
    crc = 0x00
    for b in data:
        crc ^= b
        for _ in range(8):
            crc = ((crc << 1) ^ poly) & 0xFF if (crc & 0x80) else (crc << 1) & 0xFF
    return crc

orig = [0x12, 0x34, 0x56]
corrupted = [0x14, 0x32, 0x56]  # 첫 바이트 +2, 둘째 바이트 -2 동시 오류

print(f"체크섬 비교: 원본=0x{checksum8(orig):02X}, 손상=0x{checksum8(corrupted):02X} (미검출)")
print(f"CRC-8 비교:  원본=0x{crc8(orig):02X}, 손상=0x{crc8(corrupted):02X} (검출)")
\`\`\`

\`\`\`output
체크섬 비교: 원본=0x9C, 손상=0x9C (미검출)
CRC-8 비교:  원본=0x7C, 손상=0x7F (검출)
\`\`\`
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "8비트 값을 왼쪽으로 한 칸 민 결과를 어디에 담느냐에 따라 달라진다. 두 값을 예측해 십진수로 적으십시오.",
      code: c`
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint8_t crc = 0x80;
    int wide = crc << 1;
    uint8_t narrow = (uint8_t)(crc << 1);
    printf("%d %d\n", wide, narrow);
    return 0;
}
`,
      expected: "256 0",
      explanation: "C는 `uint8_t`를 `int`로 넓힌 뒤에 시프트하므로 `int`에 담으면 256이 남는다. `uint8_t`에 담으면 아래쪽 8비트만 남아 0이 된다. CRC 계산에서 최상위 비트를 시프트하기 전에 확인하는 까닭이 여기에 있다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "보드 내부에서 저속 센서 5개(온도·습도·기압·조도·전류 모니터)를 MCU의 남은 핀 2개만으로 연결해야 한다. 가장 알맞은 통신 버스는?",
      choices: [
        "I2C",
        "SPI",
        "UART",
        "병렬 8비트 버스",
      ],
      answer: 0,
      explanation: "I2C는 `SDA`와 `SCL` 2선만으로 고유 7비트 주소를 가진 센서 여러 개를 공유 연결할 수 있다. SPI는 기본 3선에 센서 5개용 `CS` 5개가 더해져 8핀이 필요하고, UART는 1:1 통신이다.",
    },
    {
      key: "c2",
      question: "공장 내부에서 MCU와 모터 드라이버 사이 15 m 거리를 전자기 잡음이 심한 환경에서 안정적으로 연결하려 한다. 가장 타당한 선택은?",
      choices: [
        "3.3 V 논리 SPI 20 MHz 직결",
        "차동 신호 기반 RS-485 또는 CAN 버스",
        "내부 풀업을 켠 I2C 400 kHz 직결",
        "풀업 저항 없는 UART TTL 115200 bps 직결",
      ],
      answer: 1,
      explanation: "RS-485와 CAN은 두 선의 전압 차이를 읽는 차동 신호를 써서 공통 모드 잡음에 강하고 수십~수백 미터 전송을 지원한다. SPI·I2C·TTL UART는 단일 종단 신호라 장거리 고잡음 환경에 부적합하다.",
    },
    {
      key: "c3",
      question: "단순 가산 체크섬(`sum(data) & 0xFF`) 대신 CRC-8을 센서 통신 프레임에 채택하는 핵심 이유는?",
      choices: [
        "CRC-8이 전송 데이터를 무손실 압축해 프레임 전체 바이트 수를 절반으로 줄이기 때문이다.",
        "CRC-8이 암호학적 서명 역할을 해 악의적인 패킷 위변조 공격을 완전히 차단하기 때문이다.",
        "CRC-8은 바이트 순서 바뀜과 상쇄 오류·버스트 오류 검출 능력이 뛰어나기 때문이다.",
        "CRC-8을 쓰면 송수신 보드레이트가 크게 달라도 UART 프레이밍 오류가 나지 않기 때문이다.",
      ],
      answer: 2,
      explanation: "가산 체크섬은 한쪽이 $+2$, 다른 쪽이 $-2$가 되거나 바이트 순서가 뒤바뀌어도 합이 같아 오류를 놓친다. CRC는 다항식 나눗셈 기반이라 순서 바뀜과 버스트 오류 검출 능력이 뛰어나다. 암호학적 보안이나 압축 기능은 아니다.",
    },
  ],
  references: [
    {
      title: "Barr Group · CRC Implementation Code in C",
      url: "https://barrgroup.com/embedded-systems/how-to/crc-calculation-c-code",
      note: "임베디드 펌웨어용 비트 단위 및 조회표(LUT) CRC 계산 원리 (영문)",
    },
  ],
});
