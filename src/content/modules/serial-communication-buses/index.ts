import { defineModule, md } from "../../kit";
import uartAsyncSerial from "./uart-async-serial";
import spiSyncBus from "./spi-sync-bus";
import i2cOpenDrainBus from "./i2c-open-drain-bus";
import protocolSelectionChecksum from "./protocol-selection-checksum";

export default defineModule({
  slug: "serial-communication-buses",
  track: "embedded",
  order: 4,
  title: "센서·PC와 통신하기: UART·SPI·I2C 버스",
  summary: "비동기 UART, 고속 동기 SPI, 공유 버스 I2C의 전기적 구조와 프레임 타이밍을 비교하고 오류 검출과 버퍼링을 구현한다.",
  anchor: md`
MCU 하나에 PC 디버그 콘솔(UART), 고속 관성 센서와 외부 플래시(SPI), 온습도·기압 센서 여러 개(I2C)를 동시에 연결한다. 각 버스의 배선 수, 클록 동기화 방식, 풀업 저항 제약과 수신 링 버퍼를 계산해 데이터 손실 없이 통신하도록 설계한다.
`,
  objectives: [
    "UART 8N1 프레임의 비트 순서·실효 전송률·클록 오차 한계를 계산하고 수신 링 버퍼를 구현한다.",
    "SPI 4선 전이중 시프트 레지스터 동작과 CPOL·CPHA 4가지 클록 모드를 판별한다.",
    "I2C 오픈드레인 풀업 회로의 상승 시간 제약, 7비트 주소+R/W 패킹, ACK/NACK 흐름을 설명한다.",
    "배선 수·속도·확장성·잡음 내성을 기준으로 통신 버스를 선정하고 CRC 오류 검출을 적용한다.",
  ],
  checkpoint: "115200 bps 8N1 UART의 실효 바이트 전송률과 보드레이트 허용 오차를 계산하고, SPI 모드 불일치 원인과 I2C 7비트 주소 바이트 변환을 설명한다.",
  lessons: [uartAsyncSerial, spiSyncBus, i2cOpenDrainBus, protocolSelectionChecksum],
  recall: [
    { prompt: "UART 8N1 프레임의 구성 비트 순서(유휴 상태 포함)를 쓰고, 115200 bps에서 초당 전송 가능한 최대 데이터 바이트 수를 계산하라." },
    { prompt: "UART 수신에서 송신측과 수신측 클록 오차 합이 대략 5%를 넘으면 왜 프레이밍 오류가 발생하는지 설명하라." },
    { prompt: "SPI에서 마스터가 슬레이브의 1바이트를 읽기만 할 때도 더미 바이트를 송신해야 하는 이유와, CPOL·CPHA의 의미를 쓰라." },
    { prompt: "I2C 센서의 7비트 주소가 0x48일 때 쓰기 주소 바이트와 읽기 주소 바이트를 16진수로 구하고, SDA·SCL에 외부 풀업 저항이 필요한 이유를 설명하라." },
  ],
});
