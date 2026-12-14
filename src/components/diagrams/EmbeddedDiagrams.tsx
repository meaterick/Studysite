import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";

export function EmbeddedSystemLoopDiagram() {
  return (
    <DiagramFrame
      title="임베디드 시스템의 기본 동작 흐름: 입력(센서) → 처리(MCU) → 출력(구동기)"
      viewBox="0 0 680 250"
      caption="임베디드 기기는 센서와 버튼으로 물리 세계의 신호를 읽고, MCU 내부 펌웨어가 조건을 판단한 뒤 LED·모터 같은 구동기로 결과를 출력한다. 전원과 클록이 전체 동작의 기반이 된다."
    >
      <defs>
        <marker id="emb-loop-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.blue} />
        </marker>
        <marker id="emb-loop-arr-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
      </defs>

      <rect x="206" y="14" width="124" height="32" rx="7" fill={card2Bg} stroke={colors.orange} strokeWidth="1.5" />
      <text x="268" y="34" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>전원 (3.3 V / GND)</text>
      <line x1="268" y1="46" x2="268" y2="68" stroke={colors.orange} strokeWidth="1.6" markerEnd="url(#emb-loop-arr-orange)" />

      <rect x="350" y="14" width="124" height="32" rx="7" fill={card2Bg} stroke={colors.violet} strokeWidth="1.5" />
      <text x="412" y="34" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.violet}>클록 (시간 박자)</text>
      <line x1="412" y1="46" x2="412" y2="68" stroke={colors.orange} strokeWidth="1.6" markerEnd="url(#emb-loop-arr-orange)" />

      <rect x="18" y="72" width="160" height="122" rx="10" fill={cardBg} stroke={colors.blue} strokeWidth="1.8" />
      <text x="98" y="96" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.blue}>1. 입력 (센서·버튼)</text>
      <rect x="32" y="108" width="132" height="24" rx="5" fill={card2Bg} stroke={gridline} strokeWidth="1.1" />
      <text x="98" y="124" textAnchor="middle" fontSize="10.5" fill={ink}>버튼 · 스위치 (0 / 1)</text>
      <rect x="32" y="138" width="132" height="24" rx="5" fill={card2Bg} stroke={gridline} strokeWidth="1.1" />
      <text x="98" y="154" textAnchor="middle" fontSize="10.5" fill={ink}>온도 · 조도 · 거리 센서</text>
      <text x="98" y="182" textAnchor="middle" fontSize="9.5" fill={inkMuted}>물리 변화 → 전기 신호</text>

      <rect x="218" y="72" width="244" height="122" rx="10" fill={cardBg} stroke={colors.aqua} strokeWidth="2.2" />
      <text x="340" y="96" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.aqua}>2. 처리 (MCU 칩)</text>
      <rect x="234" y="108" width="102" height="44" rx="6" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.3" />
      <text x="285" y="127" textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>CPU (연산)</text>
      <text x="285" y="143" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>조건 판단·계산</text>

      <rect x="344" y="108" width="102" height="44" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.3" />
      <text x="395" y="127" textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>Flash · SRAM</text>
      <text x="395" y="143" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>펌웨어·임시 변수</text>

      <rect x="234" y="158" width="212" height="24" rx="5" fill={card2Bg} stroke={colors.orange} strokeWidth="1.2" />
      <text x="340" y="174" textAnchor="middle" fontSize="10" fontWeight="600" fill={ink}>입출력 핀 (GPIO · 타이머 · ADC · 통신)</text>

      <rect x="502" y="72" width="160" height="122" rx="10" fill={cardBg} stroke={colors.orange} strokeWidth="1.8" />
      <text x="582" y="96" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.orange}>3. 출력 (구동기)</text>
      <rect x="516" y="108" width="132" height="24" rx="5" fill={card2Bg} stroke={gridline} strokeWidth="1.1" />
      <text x="582" y="124" textAnchor="middle" fontSize="10.5" fill={ink}>LED · 부저 · 화면</text>
      <rect x="516" y="138" width="132" height="24" rx="5" fill={card2Bg} stroke={gridline} strokeWidth="1.1" />
      <text x="582" y="154" textAnchor="middle" fontSize="10.5" fill={ink}>모터 · 히터 · 밸브</text>
      <text x="582" y="182" textAnchor="middle" fontSize="9.5" fill={inkMuted}>전기 신호 → 빛·소리·움직임</text>

      <line x1="178" y1="133" x2="212" y2="133" stroke={colors.blue} strokeWidth="2.2" markerEnd="url(#emb-loop-arr)" />
      <line x1="462" y1="133" x2="496" y2="133" stroke={colors.blue} strokeWidth="2.2" markerEnd="url(#emb-loop-arr)" />

      <path d="M 582 194 L 582 224 L 98 224 L 98 198" fill="none" stroke={inkSecondary} strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#emb-loop-arr)" />
      <text x="340" y="240" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>물리 환경 변화(예: 실내 온도 하락) → 센서가 다시 감지해 반복 제어</text>
    </DiagramFrame>
  );
}

export function BinaryBitsDiagram() {
  const bits = [
    { idx: 7, val: 0, weight: 128, group: "high" },
    { idx: 6, val: 0, weight: 64, group: "high" },
    { idx: 5, val: 1, weight: 32, group: "high" },
    { idx: 4, val: 0, weight: 16, group: "high" },
    { idx: 3, val: 1, weight: 8, group: "low" },
    { idx: 2, val: 1, weight: 4, group: "low" },
    { idx: 1, val: 0, weight: 2, group: "low" },
    { idx: 0, val: 1, weight: 1, group: "low" },
  ];

  return (
    <DiagramFrame
      title="8비트(1바이트)의 자리값, 16진수 4비트 묶음과 8개 LED 대응 (예: 0b0010_1101 = 0x2D = 45)"
      viewBox="0 0 680 245"
      caption="8개 비트는 왼쪽부터 128, 64, 32, 16, 8, 4, 2, 1의 자리값을 가진다. 4비트씩 둘로 나누어 읽으면 0010(2)과 1101(13=D)이 되어 16진수 0x2D로 짧게 표기할 수 있다."
    >
      <rect x="26" y="16" width="302" height="24" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.4" />
      <text x="177" y="32" textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.blue}>상위 4비트 (니블): 0010 → 16진수 2</text>

      <rect x="352" y="16" width="302" height="24" rx="6" fill={card2Bg} stroke={colors.orange} strokeWidth="1.4" />
      <text x="503" y="32" textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.orange}>하위 4비트 (니블): 1101 → 16진수 D (13)</text>

      {bits.map((b, i) => {
        const x = (i < 4 ? 26 : 48) + i * 76;
        const accent = b.group === "high" ? colors.blue : colors.orange;
        const on = b.val === 1;
        return (
          <g key={b.idx}>
            <text x={x + 34} y="58" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono-code)" fill={inkMuted}>
              bit {b.idx}
            </text>
            <rect
              x={x}
              y="66"
              width="68"
              height="68"
              rx="8"
              fill={on ? card2Bg : cardBg}
              stroke={on ? accent : gridline}
              strokeWidth={on ? 2 : 1.3}
            />
            <text
              x={x + 34}
              y="102"
              textAnchor="middle"
              fontSize="22"
              fontFamily="var(--font-mono-code)"
              fontWeight="700"
              fill={on ? accent : inkMuted}
            >
              {b.val}
            </text>
            <text x={x + 34} y="124" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono-code)" fill={inkSecondary}>
              {on ? `+${b.weight}` : `(${b.weight})`}
            </text>
            <circle cx={x + 34} cy="158" r="10" fill={on ? accent : cardBg} stroke={on ? accent : gridline} strokeWidth="1.6" />
            <text x={x + 34} y="182" textAnchor="middle" fontSize="9.5" fill={on ? ink : inkMuted}>
              {on ? "3.3 V" : "0 V"}
            </text>
          </g>
        );
      })}

      <rect x="26" y="198" width="628" height="34" rx="8" fill={card2Bg} stroke={gridline} strokeWidth="1.3" />
      <text x="340" y="219" textAnchor="middle" fontSize="11.5" fontFamily="var(--font-mono-code)" fontWeight="700" fill={ink}>
        10진수: 32 + 8 + 4 + 1 = 45   |   2진수: 0b0010_1101   |   16진수: 0x2D
      </text>
    </DiagramFrame>
  );
}

export function McuMemoryMapDiagram() {
  return (
    <DiagramFrame
      title="32비트 MCU 메모리 맵과 부팅 시 섹션 배치"
      viewBox="0 0 680 310"
      caption="ARM Cortex-M 계열의 전형적인 4 GB 선형 주소 공간이다. 전원이 켜지면 Reset Handler가 Flash에 저장된 .data 초기값을 SRAM으로 복사하고 .bss를 0으로 채운 뒤 main()을 호출한다."
    >
      <defs>
        <marker id="emb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
        <marker id="emb-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={inkSecondary} />
        </marker>
      </defs>

      {/* Left column: Address Map */}
      <text x="148" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>32비트 주소 공간</text>
      {[
        { y: 36, h: 52, addr: "0xE000_0000", name: "시스템 제어 · NVIC", sub: "SysTick · 인터럽트 제어", fill: colors.violet },
        { y: 98, h: 58, addr: "0x4000_0000", name: "주변장치 MMIO", sub: "GPIO · Timer · UART · SPI · I2C", fill: colors.orange },
        { y: 166, h: 62, addr: "0x2000_0000", name: "SRAM (휘발성)", sub: ".data · .bss · Heap · Stack", fill: colors.aqua },
        { y: 238, h: 58, addr: "0x0000_0000", name: "Flash (비휘발성)", sub: "벡터 테이블 · .text · .rodata · .data 초기값", fill: colors.blue },
      ].map((r) => (
        <g key={r.addr}>
          <text x="16" y={r.y + 18} fontSize="10.5" fontFamily="var(--font-mono-code)" fill={inkMuted}>{r.addr}</text>
          <rect x="108" y={r.y} width="228" height={r.h} rx="8" fill={card2Bg} stroke={r.fill} strokeWidth="1.8" />
          <rect x="108" y={r.y} width="6" height={r.h} rx="3" fill={r.fill} />
          <text x="124" y={r.y + 23} fontSize="12" fontWeight="700" fill={ink}>{r.name}</text>
          <text x="124" y={r.y + 42} fontSize="10.5" fill={inkSecondary}>{r.sub}</text>
        </g>
      ))}

      {/* Right column: SRAM detail */}
      <text x="530" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>SRAM 내부 배치 (실행 시)</text>
      <rect x="418" y="36" width="224" height="260" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.5" />

      <rect x="432" y="50" width="196" height="44" rx="6" fill={card2Bg} stroke={colors.red} strokeWidth="1.4" />
      <text x="530" y="70" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={ink}>Stack (높은 주소 → 아래로 성장)</text>
      <text x="530" y="86" textAnchor="middle" fontSize="10" fill={inkSecondary}>지역 변수 · 복귀 주소 · ISR 컨텍스트</text>

      <line x1="530" y1="98" x2="530" y2="122" stroke={colors.red} strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#emb-arrow)" />
      <text x="530" y="138" textAnchor="middle" fontSize="10" fill={inkMuted}>여유 공간 (충돌 시 스택 오버플로)</text>
      <line x1="530" y1="168" x2="530" y2="146" stroke={inkSecondary} strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#emb-arrow-muted)" />

      <rect x="432" y="172" width="196" height="32" rx="6" fill={card2Bg} stroke={inkMuted} strokeWidth="1.2" />
      <text x="530" y="192" textAnchor="middle" fontSize="11" fill={inkSecondary}>Heap (동적 할당, 임베디드에서는 최소화)</text>

      <rect x="432" y="212" width="196" height="34" rx="6" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.4" />
      <text x="530" y="233" textAnchor="middle" fontSize="11" fontWeight="600" fill={ink}>.bss (0으로 초기화되는 전역·정적)</text>

      <rect x="432" y="252" width="196" height="34" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.4" />
      <text x="530" y="273" textAnchor="middle" fontSize="11" fontWeight="600" fill={ink}>.data (초기값이 있는 전역·정적)</text>

      {/* Boot copy arrow from Flash to .data */}
      <path d="M 336 270 C 374 270, 384 270, 426 270" fill="none" stroke={colors.orange} strokeWidth="2" markerEnd="url(#emb-arrow)" />
      <text x="380" y="258" textAnchor="middle" fontSize="9.5" fontWeight="600" fill={colors.orange}>부팅 시 복사</text>
    </DiagramFrame>
  );
}

export function GpioCircuitDiagram() {
  return (
    <DiagramFrame
      title="GPIO 입력(풀업)과 출력(Push-Pull · Open-Drain) 회로 구조"
      viewBox="0 0 680 270"
      caption="풀업 입력은 스위치를 누르지 않을 때 3.3 V(HIGH)를 유지해 플로팅을 막고, 누르면 GND(LOW)로 떨어진다. Open-Drain 출력은 LOW만 직접 구동하고 HIGH는 외부 풀업 저항에 맡긴다."
    >
      {/* Panel 1: Pull-up input */}
      <rect x="14" y="14" width="206" height="242" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="117" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>풀업 입력 (Active-Low)</text>
      <text x="86" y="60" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>3.3 V (VDD)</text>
      <line x1="86" y1="66" x2="86" y2="86" stroke={ink} strokeWidth="2" />
      <rect x="74" y="86" width="24" height="44" rx="4" fill={card2Bg} stroke={colors.orange} strokeWidth="1.8" />
      <text x="56" y="112" textAnchor="end" fontSize="10" fill={inkSecondary}>10 kΩ</text>
      <line x1="86" y1="130" x2="86" y2="168" stroke={ink} strokeWidth="2" />
      <circle cx="86" cy="148" r="3.5" fill={colors.blue} />
      <line x1="86" y1="148" x2="144" y2="148" stroke={colors.blue} strokeWidth="2" />
      <rect x="144" y="134" width="62" height="28" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.6" />
      <text x="175" y="152" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={ink}>MCU 핀</text>
      {/* Switch */}
      <circle cx="86" cy="168" r="3" fill={ink} />
      <line x1="86" y1="168" x2="102" y2="196" stroke={ink} strokeWidth="2.2" />
      <circle cx="86" cy="200" r="3" fill={ink} />
      <text x="108" y="188" fontSize="10" fill={inkSecondary}>스위치</text>
      <line x1="86" y1="200" x2="86" y2="215" stroke={ink} strokeWidth="2" />
      <line x1="72" y1="215" x2="100" y2="215" stroke={ink} strokeWidth="2" />
      <line x1="77" y1="220" x2="95" y2="220" stroke={ink} strokeWidth="1.6" />
      <line x1="82" y1="225" x2="90" y2="225" stroke={ink} strokeWidth="1.4" />
      <text x="117" y="244" textAnchor="middle" fontSize="10" fill={inkMuted}>열림 = 1(HIGH) · 누름 = 0(LOW)</text>

      {/* Panel 2: Push-Pull */}
      <rect x="237" y="14" width="206" height="242" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="340" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>Push-Pull 출력</text>
      <text x="314" y="60" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>VDD</text>
      <line x1="314" y1="66" x2="314" y2="84" stroke={ink} strokeWidth="2" />
      <rect x="284" y="84" width="60" height="32" rx="6" fill={card2Bg} stroke={colors.orange} strokeWidth="1.6" />
      <text x="314" y="104" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>P-MOS</text>
      <line x1="314" y1="116" x2="314" y2="168" stroke={ink} strokeWidth="2" />
      <circle cx="314" cy="142" r="3.5" fill={colors.aqua} />
      <line x1="314" y1="142" x2="372" y2="142" stroke={colors.aqua} strokeWidth="2" />
      <rect x="372" y="128" width="58" height="28" rx="6" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.6" />
      <text x="401" y="146" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={ink}>출력 핀</text>
      <rect x="284" y="168" width="60" height="32" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.6" />
      <text x="314" y="188" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.blue}>N-MOS</text>
      <line x1="314" y1="200" x2="314" y2="215" stroke={ink} strokeWidth="2" />
      <line x1="300" y1="215" x2="328" y2="215" stroke={ink} strokeWidth="2" />
      <line x1="305" y1="220" x2="323" y2="220" stroke={ink} strokeWidth="1.6" />
      <line x1="310" y1="225" x2="318" y2="225" stroke={ink} strokeWidth="1.4" />
      <text x="340" y="244" textAnchor="middle" fontSize="10" fill={inkMuted}>HIGH·LOW 모두 직접 구동 (고속)</text>

      {/* Panel 3: Open-Drain */}
      <rect x="460" y="14" width="206" height="242" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="563" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>Open-Drain 출력</text>
      <text x="614" y="60" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>외부 VDD</text>
      <line x1="614" y1="66" x2="614" y2="82" stroke={ink} strokeWidth="2" />
      <rect x="602" y="82" width="24" height="40" rx="4" fill={card2Bg} stroke={colors.orange} strokeWidth="1.8" />
      <text x="594" y="106" textAnchor="end" fontSize="9.5" fill={inkSecondary}>외부 풀업</text>
      <line x1="614" y1="122" x2="614" y2="142" stroke={ink} strokeWidth="2" />
      <line x1="534" y1="142" x2="640" y2="142" stroke={colors.aqua} strokeWidth="2" />
      <circle cx="614" cy="142" r="3.5" fill={colors.aqua} />
      <text x="646" y="146" fontSize="10" fontWeight="700" fill={ink}>버스</text>
      <line x1="534" y1="142" x2="534" y2="168" stroke={ink} strokeWidth="2" />
      <rect x="504" y="168" width="60" height="32" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.6" />
      <text x="534" y="188" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.blue}>N-MOS</text>
      <line x1="534" y1="200" x2="534" y2="215" stroke={ink} strokeWidth="2" />
      <line x1="520" y1="215" x2="548" y2="215" stroke={ink} strokeWidth="2" />
      <line x1="525" y1="220" x2="543" y2="220" stroke={ink} strokeWidth="1.6" />
      <line x1="530" y1="225" x2="538" y2="225" stroke={ink} strokeWidth="1.4" />
      <text x="563" y="244" textAnchor="middle" fontSize="10" fill={inkMuted}>LOW만 구동 · I2C 버스 공유 가능</text>
    </DiagramFrame>
  );
}

export function InterruptFlowDiagram() {
  return (
    <DiagramFrame
      title="인터럽트 발생 시 하드웨어 스태킹과 ISR 복귀 흐름"
      viewBox="0 0 680 230"
      caption="외부 장치나 타이머가 IRQ를 발생시키면 NVIC가 우선순위를 판정한다. CPU가 핵심 레지스터를 스택에 자동 저장한 뒤 짧은 ISR을 실행하고 메인 루프로 복귀한다."
    >
      <defs>
        <marker id="irq-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
        <marker id="irq-ret" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.aqua} />
        </marker>
      </defs>

      {/* Main loop lane */}
      <text x="16" y="42" fontSize="11.5" fontWeight="700" fill={ink}>메인 루프</text>
      <rect x="92" y="22" width="136" height="34" rx="7" fill={card2Bg} stroke={colors.blue} strokeWidth="1.6" />
      <text x="160" y="43" textAnchor="middle" fontSize="11" fill={ink}>일반 작업 실행</text>

      <line x1="228" y1="39" x2="486" y2="39" stroke={gridline} strokeWidth="2" strokeDasharray="5 4" />
      <text x="357" y="32" textAnchor="middle" fontSize="10" fill={inkMuted}>일시 중단 (레지스터 스택 보존)</text>

      <rect x="486" y="22" width="176" height="34" rx="7" fill={card2Bg} stroke={colors.blue} strokeWidth="1.6" />
      <text x="574" y="43" textAnchor="middle" fontSize="11" fill={ink}>플래그·링 버퍼 데이터 처리</text>

      {/* Hardware / NVIC lane */}
      <text x="16" y="118" fontSize="11.5" fontWeight="700" fill={ink}>NVIC · CPU</text>
      <rect x="190" y="96" width="144" height="42" rx="7" fill={card2Bg} stroke={colors.orange} strokeWidth="1.6" />
      <text x="262" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>자동 스태킹 + 벡터 조회</text>
      <text x="262" y="130" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>R0~R3, R12, LR, PC, xPSR</text>

      <rect x="424" y="96" width="114" height="42" rx="7" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.6" />
      <text x="481" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.aqua}>자동 언스태킹</text>
      <text x="481" y="130" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>중단 지점 PC 복원</text>

      {/* ISR lane */}
      <text x="16" y="192" fontSize="11.5" fontWeight="700" fill={ink}>ISR 실행</text>
      <rect x="278" y="168" width="206" height="44" rx="7" fill={card2Bg} stroke={colors.red} strokeWidth="1.8" />
      <text x="381" y="187" textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.red}>짧은 ISR (블로킹 금지)</text>
      <text x="381" y="203" textAnchor="middle" fontSize="10" fill={inkSecondary}>IRQ 플래그 해제 · 버퍼에 바이트 기록</text>

      {/* Arrows */}
      <path d="M 228 56 L 228 92" fill="none" stroke={colors.orange} strokeWidth="2" markerEnd="url(#irq-arr)" />
      <text x="236" y="79" fontSize="10" fontWeight="700" fill={colors.orange}>IRQ 도착</text>

      <path d="M 308 138 L 308 164" fill="none" stroke={colors.orange} strokeWidth="2" markerEnd="url(#irq-arr)" />
      <path d="M 454 168 L 454 142" fill="none" stroke={colors.aqua} strokeWidth="2" markerEnd="url(#irq-ret)" />
      <path d="M 498 96 L 498 60" fill="none" stroke={colors.aqua} strokeWidth="2" markerEnd="url(#irq-ret)" />
      <text x="506" y="80" fontSize="10" fontWeight="600" fill={colors.aqua}>복귀</text>
    </DiagramFrame>
  );
}

export function SpiModesDiagram() {
  // 4 clock cycles from x=150 to x=630 (period=120, half=60)
  // Rising edges: 150, 270, 390, 510 | Falling edges: 210, 330, 450, 570
  const edges = [0, 1, 2, 3].map((i) => 150 + i * 120);
  const sclkPath =
    "M 110 82 L 150 82 " +
    edges.map((x) => `L ${x} 52 L ${x + 60} 52 L ${x + 60} 82 L ${x + 120} 82`).join(" ");
  const mode0Bits = [
    { bit: "B7", x0: 134, w: 74 },
    { bit: "B6", x0: 212, w: 116 },
    { bit: "B5", x0: 332, w: 116 },
    { bit: "B4", x0: 452, w: 116 },
  ];

  return (
    <DiagramFrame
      title="SPI 클록 모드 비교: Mode 0 (CPOL=0, CPHA=0) vs Mode 1 (CPOL=0, CPHA=1)"
      viewBox="0 0 680 250"
      caption="두 모드 모두 유휴 상태에서 SCLK가 LOW(CPOL=0)이다. Mode 0은 CS 하강 직후 B7을 준비하고 SCLK 하강 에지마다 데이터를 전환하며 상승 에지에서 샘플링한다. Mode 1은 상승 에지에서 전환하고 하강 에지에서 샘플링한다."
    >
      {/* CS_n */}
      <text x="18" y="34" fontSize="11" fontFamily="var(--font-mono-code)" fontWeight="700" fill={ink}>CS (Active-L)</text>
      <path d="M 110 18 L 132 18 L 132 38 L 642 38 L 642 18 L 660 18" fill="none" stroke={inkSecondary} strokeWidth="1.8" />

      {/* SCLK */}
      <text x="18" y="72" fontSize="11" fontFamily="var(--font-mono-code)" fontWeight="700" fill={colors.blue}>SCLK (CPOL=0)</text>
      <path d={sclkPath} fill="none" stroke={colors.blue} strokeWidth="2.2" />

      {/* Mode 0 sampling guides (rising edges: 150, 270, 390, 510) */}
      {edges.map((x, idx) => (
        <g key={`m0-${idx}`}>
          <line x1={x} y1="48" x2={x} y2="156" stroke={colors.aqua} strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx={x} cy="67" r="4" fill={colors.aqua} />
        </g>
      ))}
      <text x="18" y="138" fontSize="11" fontWeight="700" fill={colors.aqua}>Mode 0 (CPHA=0)</text>
      <text x="18" y="153" fontSize="9.5" fill={inkMuted}>상승 에지 샘플링</text>
      {mode0Bits.map(({ bit, x0, w }) => (
        <g key={`b0-${bit}`}>
          <rect x={x0} y="122" width={w} height="28" rx="5" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.5" />
          <text x={x0 + w / 2} y="140" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono-code)" fontWeight="700" fill={ink}>{bit}</text>
        </g>
      ))}

      {/* Mode 1 sampling guides (falling edges: 210, 330, 450, 570) */}
      {edges.map((x, idx) => (
        <g key={`m1-${idx}`}>
          <line x1={x + 60} y1="48" x2={x + 60} y2="226" stroke={colors.orange} strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx={x + 60} cy="67" r="4" fill={colors.orange} />
        </g>
      ))}
      <text x="18" y="206" fontSize="11" fontWeight="700" fill={colors.orange}>Mode 1 (CPHA=1)</text>
      <text x="18" y="221" fontSize="9.5" fill={inkMuted}>하강 에지 샘플링</text>
      {["B7", "B6", "B5", "B4"].map((bit, idx) => {
        const x0 = 152 + idx * 120;
        const w = 116;
        return (
          <g key={`b1-${bit}`}>
            <rect x={x0} y="190" width={w} height="28" rx="5" fill={card2Bg} stroke={colors.orange} strokeWidth="1.5" />
            <text x={x0 + w / 2} y="208" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono-code)" fontWeight="700" fill={ink}>{bit}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

export function I2cFrameDiagram() {
  const fields = [
    { x: 18, w: 48, label: "S", sub: "START", color: colors.orange },
    { x: 70, w: 158, label: "7비트 주소 (A6..A0)", sub: "대상 장치 선택", color: colors.blue },
    { x: 232, w: 54, label: "R/W", sub: "0=쓰기", color: colors.violet },
    { x: 290, w: 52, label: "ACK", sub: "LOW", color: colors.aqua },
    { x: 346, w: 162, label: "데이터 8비트 (D7..D0)", sub: "MSB 먼저 전송", color: colors.blue },
    { x: 512, w: 52, label: "ACK", sub: "LOW", color: colors.aqua },
    { x: 568, w: 48, label: "P", sub: "STOP", color: colors.orange },
  ];

  return (
    <DiagramFrame
      title="I2C 공유 버스 배선과 1바이트 쓰기 프레임 구조"
      viewBox="0 0 640 230"
      caption="SDA와 SCL은 외부 풀업 저항을 공유하는 오픈드레인 선이다. 컨트롤러가 START와 7비트 주소 + R/W 비트를 보내면 해당 타깃 장치가 9번째 클록에서 SDA를 LOW로 내려 ACK를 응답한다."
    >
      {/* Top: Bus wiring */}
      <text x="20" y="28" fontSize="10.5" fontWeight="700" fill={colors.orange}>VDD (3.3 V)</text>
      <line x1="94" y1="24" x2="178" y2="24" stroke={colors.orange} strokeWidth="1.6" />
      <rect x="112" y="30" width="16" height="22" rx="3" fill={card2Bg} stroke={colors.orange} strokeWidth="1.4" />
      <rect x="152" y="30" width="16" height="22" rx="3" fill={card2Bg} stroke={colors.orange} strokeWidth="1.4" />
      <text x="196" y="45" fontSize="9.5" fill={inkSecondary}>풀업 저항 Rp (예: 4.7 kΩ)</text>

      <line x1="20" y1="60" x2="616" y2="60" stroke={colors.blue} strokeWidth="2" />
      <text x="22" y="54" fontSize="10" fontFamily="var(--font-mono-code)" fontWeight="700" fill={colors.blue}>SCL</text>
      <line x1="20" y1="78" x2="616" y2="78" stroke={colors.aqua} strokeWidth="2" />
      <text x="22" y="73" fontSize="10" fontFamily="var(--font-mono-code)" fontWeight="700" fill={colors.aqua}>SDA</text>
      <line x1="120" y1="52" x2="120" y2="60" stroke={colors.orange} strokeWidth="1.5" />
      <line x1="160" y1="52" x2="160" y2="78" stroke={colors.orange} strokeWidth="1.5" />

      {[
        { x: 248, name: "컨트롤러 (MCU)" },
        { x: 392, name: "센서 A (0x48)" },
        { x: 518, name: "센서 B (0x76)" },
      ].map((dev) => (
        <g key={dev.name}>
          <line x1={dev.x + 28} y1="60" x2={dev.x + 28} y2="94" stroke={colors.blue} strokeWidth="1.5" />
          <line x1={dev.x + 68} y1="78" x2={dev.x + 68} y2="94" stroke={colors.aqua} strokeWidth="1.5" />
          <rect x={dev.x} y="94" width="104" height="28" rx="6" fill={card2Bg} stroke={gridline} strokeWidth="1.4" />
          <text x={dev.x + 52} y="112" textAnchor="middle" fontSize="10" fontWeight="600" fill={ink}>{dev.name}</text>
        </g>
      ))}

      {/* Bottom: Frame */}
      <text x="20" y="148" fontSize="11" fontWeight="700" fill={ink}>I2C 쓰기 트랜잭션 (9클록 = 8비트 + ACK)</text>
      {fields.map((f) => (
        <g key={f.x}>
          <rect x={f.x} y="158" width={f.w} height="44" rx="6" fill={card2Bg} stroke={f.color} strokeWidth="1.6" />
          <text x={f.x + f.w / 2} y="177" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={ink}>{f.label}</text>
          <text x={f.x + f.w / 2} y="194" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>{f.sub}</text>
        </g>
      ))}
      <text x="318" y="220" textAnchor="middle" fontSize="10" fill={inkMuted}>SCL이 HIGH일 때 SDA 하강 = START · SDA 상승 = STOP</text>
    </DiagramFrame>
  );
}

export function RtosStatesDiagram() {
  return (
    <DiagramFrame
      title="RTOS 태스크의 4가지 상태와 전이 조건"
      viewBox="0 0 640 245"
      caption="단일 코어 MCU에서 Running 상태인 태스크는 한 번에 하나뿐이다. 대기 중인 태스크가 Blocked 상태로 전환되면 CPU를 점유하지 않으므로 다른 Ready 태스크가 즉시 실행된다."
    >
      <defs>
        <marker id="rtos-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill={inkSecondary} />
        </marker>
      </defs>

      {/* Ready */}
      <rect x="34" y="88" width="136" height="62" rx="10" fill={card2Bg} stroke={colors.blue} strokeWidth="2" />
      <text x="102" y="114" textAnchor="middle" fontSize="13" fontWeight="700" fill={colors.blue}>Ready</text>
      <text x="102" y="134" textAnchor="middle" fontSize="10" fill={inkSecondary}>실행 준비 완료</text>

      {/* Running */}
      <rect x="260" y="22" width="144" height="62" rx="10" fill={card2Bg} stroke={colors.aqua} strokeWidth="2.2" />
      <text x="332" y="48" textAnchor="middle" fontSize="13" fontWeight="700" fill={colors.aqua}>Running</text>
      <text x="332" y="68" textAnchor="middle" fontSize="10" fill={inkSecondary}>현재 CPU 점유 중</text>

      {/* Blocked */}
      <rect x="260" y="160" width="144" height="62" rx="10" fill={card2Bg} stroke={colors.orange} strokeWidth="2" />
      <text x="332" y="186" textAnchor="middle" fontSize="13" fontWeight="700" fill={colors.orange}>Blocked</text>
      <text x="332" y="206" textAnchor="middle" fontSize="10" fill={inkSecondary}>시간·큐·뮤텍스 대기</text>

      {/* Suspended */}
      <rect x="478" y="88" width="136" height="62" rx="10" fill={card2Bg} stroke={colors.violet} strokeWidth="2" />
      <text x="546" y="114" textAnchor="middle" fontSize="13" fontWeight="700" fill={colors.violet}>Suspended</text>
      <text x="546" y="134" textAnchor="middle" fontSize="10" fill={inkSecondary}>명시적 정지 상태</text>

      {/* Ready <-> Running */}
      <path d="M 156 88 Q 194 42 254 44" fill="none" stroke={inkSecondary} strokeWidth="1.7" markerEnd="url(#rtos-arr)" />
      <text x="190" y="46" textAnchor="middle" fontSize="9.5" fill={ink}>스케줄러 선택</text>

      <path d="M 260 66 Q 214 82 176 106" fill="none" stroke={inkSecondary} strokeWidth="1.7" markerEnd="url(#rtos-arr)" />
      <text x="234" y="102" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>선점 · 양보</text>

      {/* Running -> Blocked */}
      <path d="M 332 84 L 332 154" fill="none" stroke={inkSecondary} strokeWidth="1.7" markerEnd="url(#rtos-arr)" />
      <text x="342" y="116" fontSize="9.5" fill={ink}>Delay · Queue</text>
      <text x="342" y="130" fontSize="9.5" fill={ink}>Mutex 대기</text>

      {/* Blocked -> Ready */}
      <path d="M 260 192 Q 168 192 126 156" fill="none" stroke={inkSecondary} strokeWidth="1.7" markerEnd="url(#rtos-arr)" />
      <text x="164" y="204" textAnchor="middle" fontSize="9.5" fill={ink}>이벤트 도착 · 타임아웃</text>

      {/* Running -> Suspended */}
      <path d="M 404 54 Q 478 54 516 84" fill="none" stroke={inkSecondary} strokeWidth="1.6" markerEnd="url(#rtos-arr)" />
      <text x="486" y="54" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>Suspend()</text>

      {/* Suspended -> Ready (via bottom right arc) */}
      <path d="M 526 150 Q 484 228 332 234 Q 152 238 96 156" fill="none" stroke={inkSecondary} strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#rtos-arr)" />
      <text x="498" y="218" textAnchor="middle" fontSize="9.5" fill={inkMuted}>Resume() → Ready 복귀</text>
    </DiagramFrame>
  );
}
