import { defineLesson, md } from "../../kit";
import exercises from "./labs/embedded-systems-mcu";

export default defineLesson({
  id: "embedded-systems-mcu",
  title: "MCU 메모리 구조(Flash·SRAM)와 부팅 원리",
  tier: "core",
  requires: ["binary-fixed-width-bits"],
  goal: "MCU의 Flash·SRAM·MMIO 주소 공간과 컴파일·링커 섹션 배치를 구분하고, 전원 인가 후 main() 진입까지의 부팅 절차를 설명한다.",
  why: "펌웨어의 변수 크기, 상수 배열 위치, 스택 한도와 주변장치 제어 주소는 모두 MCU 메모리 구조와 부팅 절차에서 결정된다.",
  body: md`
### MCU 내부의 두 메모리(Flash·SRAM)와 실시간 제약

앞선 [[lesson:embedded-intro-first-steps]]에서 임베디드 기기가 센서·MCU·구동기 3단계로 반복 동작함을 확인했다. 일반 PC 프로그램은 평균 처리량을 높이는 데 초점을 맞추지만, 임베디드 시스템은 **결정성(determinism)**, 제한된 **메모리·전력**, 그리고 정해진 **마감 시한(deadline)** 안에 응답하는 실시간성이 핵심 제약이다.

MCU 칩 안에는 성격이 서로 다른 두 가지 메모리가 함께 들어 있다.

- **Flash(비휘발성)**: 전원을 꺼도 내용이 유지되며, 펌웨어 기계어 코드와 바뀌지 않는 상수를 보관한다.
- **SRAM(휘발성)**: 전원이 켜져 있는 동안 빠르게 읽고 쓰는 작업 공간으로, 실행 중 바뀌는 변수와 함수 스택이 놓인다.

### MCU와 MPU의 차이

소형 제어기에는 **MCU(Microcontroller Unit)**를, 리눅스 같은 범용 OS가 필요한 장치에는 **MPU(Microprocessor Unit)**를 주로 쓴다.

| 항목 | MCU (예: ARM Cortex-M) | MPU / SoC (예: ARM Cortex-A) |
| --- | --- | --- |
| 메모리 구성 | 칩 내부에 Flash와 SRAM 내장 | 외부 DRAM과 플래시 스토리지 연결 |
| 대표 용량 | Flash 수십 KB~수 MB, SRAM 수 KB~수백 KB | RAM 수백 MB~수 GB |
| 실행 환경 | 베어메탈 또는 RTOS | Linux 등 범용 OS (MMU 기반 가상 메모리) |
| 강점 | 저전력, 빠른 부팅, 예측 가능한 인터럽트 지연 | 고성능 연산, 파일시스템·네트워크 스택 |

대부분의 프로세서 메모리 구조는 **폰 노이만(Von Neumann)**과 **하버드(Harvard)** 두 가지로 나뉜다. 폰 노이만 구조는 명령어와 데이터가 하나의 버스를 공유하므로 두 읽기가 동시에 일어나지 못한다. 하버드 구조는 명령어 버스와 데이터 버스를 물리적으로 분리해 두 작업을 동시에 처리한다.

대부분의 Cortex-M MCU는 명령어 버스와 데이터 버스를 분리하면서도 하나의 32비트 주소 공간으로 통합해 접근하는 **수정된 하버드(Modified Harvard)** 구조를 사용한다. 덕분에 명령어를 읽으면서 동시에 데이터를 접근할 수 있어 실행 지연이 줄어든다.

### 메모리 주소와 32비트 주소 공간(4 GiB)

컴퓨터의 메모리는 **1바이트(8비트)짜리 칸들이 일렬로 늘어선 바이트 주소 지정(byte-addressable) 배열**이다. 각 바이트 칸에 붙은 고유한 순번이 **메모리 주소(memory address)**다.

CPU가 주소를 32비트 정수로 표현하면 \`0x0000_0000\`부터 \`0xFFFF_FFFF\`까지 총 $2^{32} = 4{,}294{,}967{,}296$개의 바이트 주소를 구분할 수 있다. 바이트 단위로 환산하면 정확히 $2^{32}\,\mathrm{B} = 4\,\mathrm{GiB}$다. ARM Cortex-M 계열은 이 $4\,\mathrm{GiB}$ 선형 32비트 주소 공간 안에 Flash, SRAM, 주변장치 제어 레지스터(MMIO), 시스템 제어 영역을 고정 구역으로 나누어 배치한다.

[[diagram:emb-memory-map]]

### 컴파일러·링커와 링커 섹션 배치

Python은 인터프리터가 소스를 읽어 실행하지만, MCU용 C 코드는 보드에 올리기 전에 두 단계의 빌드 과정을 거친다.

- **컴파일러(Compiler)**: C 소스 파일(\`.c\`)을 CPU가 직접 실행하는 기계어 목적 파일(\`.o\`)로 번역한다.
- **링커(Linker)**: 여러 \`.o\` 파일의 코드와 변수를 **링커 스크립트(linker script)**에 적힌 Flash·SRAM 실제 주소에 배치해 실행 이미지(\`.elf\`, \`.bin\`)를 만든다.

링킹이 끝나면 코드와 변수는 성격에 따라 다음 섹션으로 나뉘어 구체적인 메모리 주소에 자리 잡는다.

| 섹션 | 저장 내용 | 전원 차단 후 보존 | 실행 시 위치 |
| --- | --- | --- | --- |
| \`.text\` | 기계어 명령어와 인터럽트 벡터 테이블 | 예 (Flash) | Flash (\`0x0800_0000\` 등) |
| \`.rodata\` | \`const\` 상수 문자열·조회표 | 예 (Flash) | Flash |
| \`.data\` | 0이 아닌 초기값을 가진 전역·정적 변수 | 초기값만 Flash | SRAM (\`0x2000_0000\` 시작) |
| \`.bss\` | 초기값이 없거나 0인 전역·정적 변수 | 아니오 | SRAM (\`.data\` 바로 뒤, 0 초기화) |
| Heap / Stack | 동적 할당(낮은→높은 주소) / 지역 변수·복귀 주소(높은→낮은 주소) | 아니오 | SRAM 양끝에서 마주 보고 성장 |

전원이 켜지면 CPU는 \`main()\`을 바로 실행하지 않는다. 벡터 테이블에서 초기 스택 포인터(MSP)와 **Reset Handler** 주소를 읽은 뒤, Flash에 보관된 \`.data\` 초기값을 SRAM으로 복사하고 \`.bss\` 영역을 0으로 채운 다음에 \`main()\`으로 분기한다.

:::warn 흔한 오해: const 변수는 실행 중에 SRAM을 차지한다
\`const\`로 선언한 조회표는 RAM이 아니라 Flash의 \`.rodata\` 섹션에 배치된다. 큰 상수 배열에서 \`const\`를 빼면 귀중한 SRAM을 불필요하게 소모하고 부팅 복사 시간도 늘어난다.
:::

### 작은 SRAM에서 메모리 예산 계산하기

SRAM이 32 KB인 MCU에서 전역 배열과 스택이 차지하는 크기를 확인한다. 아래 코드를 실행해 각 섹션의 Flash·SRAM 점유량과 남은 스택 여유를 계산한다.

\`\`\`python
flash_kb = 128
sram_kb = 32
sections = {".text": 18400, ".rodata": 4096, ".data": 1024, ".bss": 6144}
stack_reserve = 4096

flash_used = sections[".text"] + sections[".rodata"] + sections[".data"]
sram_used = sections[".data"] + sections[".bss"] + stack_reserve
sram_free = sram_kb * 1024 - sram_used

print(f"Flash 사용: {flash_used} B / {flash_kb * 1024} B ({flash_used / (flash_kb * 1024):.1%})")
print(f"SRAM 사용:  {sram_used} B / {sram_kb * 1024} B ({sram_used / (sram_kb * 1024):.1%})")
print(f"SRAM 여유:  {sram_free} B")
\`\`\`

\`\`\`output
Flash 사용: 23520 B / 131072 B (17.9%)
SRAM 사용:  11264 B / 32768 B (34.4%)
SRAM 여유:  21504 B
\`\`\`

\`.data\` 섹션의 1,024바이트는 초기값을 보관하는 Flash와 실행 중 값을 바꾸는 SRAM에 모두 포함된다. 반면 \`.bss\`는 초기값이 0이라는 사실만 기록하므로 Flash를 차지하지 않는다. 다음 레슨인 [[lesson:c-language-basics]]에서 C의 기본 문법을 익힌 뒤, [[lesson:embedded-c-pointers-structs]]에서 메모리 주소와 주변장치 레지스터를 다루는 포인터·구조체 문법을 한 토큰씩 익힌다.
`,
  exercises,
  checks: [
    {
      key: "c1",
      question: "초기값이 `int threshold = 42;`로 선언된 전역 변수의 초기값과 실행 중 저장 위치의 조합은?",
      choices: [
        "초기값은 Flash, 실행 중 변수는 SRAM의 `.data`",
        "초기값은 SRAM, 실행 중 변수는 Flash의 `.rodata`",
        "초기값은 저장하지 않고, 실행 중 SRAM의 `.bss`",
        "초기값과 실행 중 변수 모두 Flash의 `.text`",
      ],
      answer: 0,
      explanation: "0이 아닌 초기값을 가진 전역 변수는 `.data` 섹션에 속한다. 전원이 꺼져도 초기값 42를 보존해야 하므로 Flash에 초기값을 두고 부팅 시 SRAM으로 복사한다. `.bss`는 0으로 초기화되는 변수용이고 `.rodata`와 `.text`는 실행 중 쓰기 대상이 아니다.",
    },
    {
      key: "c2",
      question: "전원이 켜진 직후 ARM Cortex-M MCU가 `main()`을 호출하기 전에 Reset Handler에서 수행하는 작업은?",
      choices: [
        "Flash에 있는 `.text` 기계어 명령어 전체를 SRAM으로 복사해 실행한다.",
        "`.data` 초기값을 SRAM으로 복사하고 `.bss` 영역을 0으로 채운다.",
        "읽기 전용 `const` 상수 배열을 모두 SRAM의 Heap 영역으로 옮긴다.",
        "주변장치 MMIO 제어 레지스터 주소 공간을 전부 `0xFF`로 초기화한다.",
      ],
      answer: 1,
      explanation: "부팅 시 Reset Handler는 C 런타임 환경을 준비하기 위해 Flash의 `.data` 초기값을 SRAM으로 복사하고 `.bss`를 0으로 초기화한다. `.text`와 `const`(`.rodata`)는 Flash에서 직접 읽고, MMIO 레지스터를 임의로 덮어쓰지 않는다.",
    },
    {
      key: "c3",
      question: "16 KB 크기의 센서 보정 조회표가 SRAM을 거의 다 차지해 스택 오버플로가 의심된다. 실행 중 값이 바뀌지 않는 이 배열의 가장 알맞은 조치는?",
      choices: [
        "전역 배열을 제거하고 함수 안의 지역 배열로 옮겨 스택에 둔다.",
        "배열을 `malloc`으로 SRAM의 Heap 영역에 동적 할당해 관리한다.",
        "선언에 `const`를 붙여 Flash의 `.rodata`로 옮긴다.",
        "배열의 초기값을 모두 0으로 바꿔 SRAM의 `.bss` 영역으로 옮긴다.",
      ],
      answer: 2,
      explanation: "읽기 전용 조회표에 `const`를 붙이면 SRAM 대신 Flash의 `.rodata`에 배치되어 SRAM 16 KB를 절약할 수 있다. 지역 배열이나 Heap 할당은 여전히 SRAM을 소비하며, 보정 표의 값을 0으로 바꾸면 데이터 자체가 사라진다.",
    },
    {
      key: "c4",
      question: "SRAM 16 KB인 MCU에서 `.text` 12 KB, `.rodata` 2 KB, `.data` 1 KB, `.bss` 4 KB, 스택 예약 3 KB를 사용한다. SRAM의 남은 여유 크기는?",
      choices: [
        "2 KB",
        "4 KB",
        "6 KB",
        "8 KB",
      ],
      answer: 3,
      explanation: "SRAM에 올라가는 영역은 `.data`(1 KB) + `.bss`(4 KB) + 스택(3 KB) = 8 KB이므로 남은 여유는 16 − 8 = 8 KB다. `.text`와 `.rodata`는 Flash에 있으므로 SRAM 사용량에서 빼지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`.data` 섹션이 Flash와 SRAM을 모두 차지하는 이유와, `.bss` 섹션이 Flash 용량을 쓰지 않는 이유를 부팅 절차와 연결해 설명하라.",
      answer: md`
SRAM은 전원이 꺼지면 내용이 사라지는 휘발성 메모리다. 따라서 0이 아닌 초기값을 가진 전역 변수(\`.data\`)는 초기값을 비휘발성 Flash에 저장해 두었다가 부팅 시 Reset Handler가 SRAM으로 복사해야 하므로 두 메모리를 모두 사용한다. 반면 \`.bss\` 변수는 모두 0으로 초기화되므로 시작 주소와 길이 정보만 있으면 부팅 시 SRAM을 0으로 채울 수 있어 Flash에 초기값을 저장할 필요가 없다.
`,
      keyPoints: [
        "SRAM의 휘발성 때문에 .data 초기값을 Flash에 보관하고 부팅 시 복사함을 설명했다.",
        ".bss는 0으로 초기화되므로 초기값 바이트를 Flash에 저장하지 않음을 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (2nd ed.)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "임베디드·사이버물리 시스템의 정의, 실시간성과 플랫폼 구조 개론 (영문)",
    },
    {
      title: "Arm Developer · ARMv7-M Architecture Reference Manual",
      url: "https://developer.arm.com/documentation/ddi0403/latest/",
      note: "Cortex-M 시스템 주소 공간(Flash, SRAM, Peripheral, SCS) 공식 규격 (영문)",
    },
  ],
});
