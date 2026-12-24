import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/dma-zero-copy";

export default defineLesson({
  id: "dma-zero-copy",
  title: "DMA와 CPU 부하 절감",
  tier: "supplement",
  requires: ["interrupts-nvic-concurrency", "adc-sampling-sensors"],
  goal: "바이트 단위 ISR 전송과 DMA 블록 전송의 CPU 점유율을 계산해 비교하고, 더블 버퍼링의 역할을 설명한다.",
  why: "오디오·진동 ADC 샘플링이나 고속 SPI·UART 통신을 CPU 인터럽트로만 처리하면 연산할 시간이 남지 않는다.",
  body: md`
### 바이트 단위 ISR의 병목

ADC가 초당 $100{,}000$회($100\,\mathrm{kSPS}$) 샘플을 만든다고 하자. 샘플이 하나 생길 때마다 인터럽트를 걸어 CPU가 메모리에 복사하면 초당 $100{,}000$번의 ISR 진입·복귀가 발생한다. ISR 한 번에 120 클록 사이클이 걸린다면 $48\,\mathrm{MHz}$ MCU에서 CPU 시간의 $25\%$가 단순 복사에만 쓰인다.

### DMA(Direct Memory Access) 컨트롤러

**DMA**는 CPU를 거치지 않고 주변장치 레지스터와 SRAM 사이(또는 메모리와 메모리 사이)로 데이터를 직접 옮기는 전용 하드웨어 엔진이다. CPU는 전송 시작 전에 세 가지만 설정해 둔다.

- **소스 주소(Source)**와 주소 증가 여부(예: 고정된 \`ADC->DR\` 주소)
- **목적지 주소(Destination)**와 주소 증가 여부(예: SRAM 배열 \`buf[0..N-1]\`)
- **전송 횟수(Count)**와 데이터 폭(8/16/32비트)

전송이 진행되는 동안 CPU는 자유롭게 다른 제어 계산을 하거나 저전력 슬립 모드로 들어갈 수 있다.

### 원형 DMA와 Half-Transfer 더블 버퍼링

연속 스트림을 끊김 없이 처리하려면 **원형(Circular) DMA**와 두 개의 인터럽트 시점을 조합한다.

1. 버퍼 전반부 \`buf[0 .. N/2 - 1]\`이 채워지면 **Half-Transfer(HT) 인터럽트**가 발생한다.
2. DMA가 후반부 \`buf[N/2 .. N - 1]\`을 채우는 동안 CPU는 안전하게 전반부를 처리한다.
3. 후반부가 끝나면 **Transfer-Complete(TC) 인터럽트**가 발생하고 DMA는 다시 \`buf[0]\`부터 채우며, CPU는 후반부를 처리한다.

:::warn 흔한 실수: DMA가 쓰는 중인 버퍼를 CPU가 동시에 읽는다
단일 버퍼에 원형 DMA를 걸고 TC 인터럽트 뒤에 천천히 계산하면, 계산이 끝나기 전에 DMA가 새 샘플로 버퍼 앞부분을 덮어쓰는 데이터 오염이 생긴다. 반드시 Half-Transfer/Transfer-Complete로 읽기 영역과 쓰기 영역을 분리해야 한다.
:::

아래 코드에서 $100\,\mathrm{kSPS}$ 샘플링 시 바이트 ISR 방식과 256샘플 DMA 블록 방식의 CPU 점유율 차이를 비교한다.

\`\`\`python
cpu_hz = 48_000_000
sample_rate = 100_000
isr_cycles = 120        # 진입/복귀 + 1샘플 저장
dma_block = 256         # Half-Transfer 기준 128샘플마다 1회 인터럽트
dma_isr_cycles = 150    # 블록 완료 플래그 설정

cpu_pct_isr = (sample_rate * isr_cycles) / cpu_hz * 100
cpu_pct_dma = ((sample_rate / (dma_block / 2)) * dma_isr_cycles) / cpu_hz * 100
print(f"샘플당 ISR 점유율: {cpu_pct_isr:.2f}%")
print(f"DMA HT/TC 점유율:  {cpu_pct_dma:.4f}%")
print(f"인터럽트 빈도 감소: {dma_block // 2}배")
\`\`\`

\`\`\`output
샘플당 ISR 점유율: 25.00%
DMA HT/TC 점유율:  0.2441%
인터럽트 빈도 감소: 128배
\`\`\`

DMA를 적용하면 인터럽트 빈도가 128분의 1로 줄어 CPU 점유율이 $25\%$에서 약 $0.24\%$로 내려간다. 한편 캐시가 있는 고성능 MCU(Cortex-M7 등)에서는 DMA가 SRAM을 직접 갱신할 때 CPU 데이터 캐시와 불일치가 생길 수 있다. 이런 칩에서는 비캐시 영역(MPU 설정)이나 캐시 무효화(invalidate) 관리가 추가로 필요하다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "DMA에는 바이트 수가 아니라 옮길 **항목의 개수**를 넣는다. `buffer`의 바이트 수와 항목 수를 예측해 적으십시오.",
      code: c`
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint16_t buffer[8];
    printf("%zu %zu\n", sizeof buffer, sizeof buffer / sizeof buffer[0]);
    return 0;
}
`,
      expected: "16 8",
      explanation: "`uint16_t` 한 칸은 2바이트이므로 8칸은 16바이트다. 데이터 폭을 16비트로 정한 DMA에 전송 횟수로 16을 넣으면 배열 뒤의 8칸, 곧 16바이트를 더 덮어쓴다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "초당 $50{,}000$샘플을 수집하는 ADC에서 샘플당 ISR(160사이클) 대신 100샘플 단위 DMA 인터럽트(200사이클)로 바꾸었다. 인터럽트 처리에 드는 초당 총 CPU 사이클 수는 몇 배로 줄어드는가?",
      choices: [
        "10배 감소",
        "80배 감소",
        "100배 감소",
        "변화 없음",
      ],
      answer: 1,
      explanation: "기존은 $50000 \\times 160 = 8{,}000{,}000$ 사이클/초이고, DMA 방식은 $(50000 / 100) \\times 200 = 100{,}000$ 사이클/초이므로 $80$배 줄어든다. 100배는 ISR당 사이클 차이(160 vs 200)를 반영하지 않은 값이다.",
    },
    {
      key: "c2",
      question: "ADC 데이터 레지스터(`ADC->DR`)에서 SRAM 배열 `uint16_t buf[256]`으로 DMA 전송을 설정할 때 주소 증가(Increment) 설정의 알맞은 조합은?",
      choices: [
        "소스 증가 켜기, 목적지 증가 켜기",
        "소스 증가 켜기, 목적지 증가 끄기",
        "소스 증가 끄기, 목적지 증가 켜기",
        "소스 증가 끄기, 목적지 증가 끄기",
      ],
      answer: 2,
      explanation: "`ADC->DR`은 고정된 단일 MMIO 레지스터 주소이므로 소스 주소 증가는 끄고, SRAM 배열은 원소마다 다음 주소에 저장해야 하므로 목적지 주소 증가는 켠다. 소스 주소를 증가시키면 인접한 다른 주변장치 레지스터를 잘못 읽게 된다.",
    },
    {
      key: "c3",
      question: "연속 ADC 스트림에서 원형 DMA와 Half-Transfer(HT)·Transfer-Complete(TC) 인터럽트를 함께 쓰는 주된 이유는?",
      choices: [
        "ADC의 분해능을 12비트에서 16비트로 자동 확장하기 위함이다.",
        "DMA 전송 중 SRAM 전원을 차단해 전력을 아끼기 위함이다.",
        "아날로그 안티에일리어싱 필터를 소프트웨어로 대체하기 위함이다.",
        "DMA가 버퍼의 한쪽 절반을 채우는 동안 CPU가 다른 절반을 덮어쓰기 충돌 없이 처리하기 위함이다.",
      ],
      answer: 3,
      explanation: "HT와 TC로 버퍼를 전반부·후반부로 나누어 쓰면(더블 버퍼링) DMA 쓰기 영역과 CPU 읽기 영역이 겹치지 않아 데이터 오염 없이 연속 스트림을 처리할 수 있다. ADC 분해능이나 아날로그 필터와는 무관하다.",
    },
  ],
  references: [
    {
      title: "Arm Developer · Cortex-M Architecture & Memory System",
      url: "https://developer.arm.com/documentation/ddi0403/latest/",
      note: "시스템 버스 매트릭스, 메모리 접근과 주변장치 전송 구조 (영문)",
    },
  ],
});
