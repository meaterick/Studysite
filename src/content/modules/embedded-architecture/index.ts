import { defineModule, md } from "../../kit";
import embeddedSystemsMcu from "./embedded-systems-mcu";
import binaryFixedWidthBits from "./binary-fixed-width-bits";
import embeddedCPointersStructs from "./embedded-c-pointers-structs";
import mmioRegistersVolatile from "./mmio-registers-volatile";
import fixedPointArithmetic from "./fixed-point-arithmetic";

export default defineModule({
  slug: "embedded-architecture",
  track: "embedded",
  order: 1,
  title: "MCU 구조와 메모리·비트 제어",
  summary: "마이크로컨트롤러의 메모리 맵과 부팅 과정을 익히고, 2진·16진 비트 연산, 임베디드 C 포인터·구조체, volatile로 하드웨어 레지스터를 제어한다.",
  anchor: md`
전원이 켜진 직후 수십 KB의 SRAM만 가진 소형 제어 보드가 온도 센서를 읽고 상태 LED를 켜는 과정을 추적한다. 운영체제 없이 펌웨어가 Flash에서 실행되어 SRAM을 초기화하고, C 포인터와 구조체 매크로로 특정 메모리 주소의 한 비트만 안전하게 바꾸는 원리를 확인한다.
`,
  objectives: [
    "임베디드 시스템의 실시간성·메모리 제약을 설명하고 MCU 메모리 맵과 링커 섹션의 배치를 구분한다.",
    "2진·16진 변환, 고정 폭 정수, 2의 보수, 비트 마스크 연산과 엔디언 변환을 적용한다.",
    "임베디드 C의 주소(&)·포인터(*)·구조체(->)와 MMIO 매크로, W1C 레지스터 쓰기 규칙을 해석한다.",
    "MMIO 레지스터 접근에서 volatile 키워드가 막는 최적화와 막지 못하는 동시성 문제를 판별한다.",
  ],
  checkpoint: "구조체 포인터와 비트 마스크로 32비트 MMIO 레지스터의 특정 필드만 안전하게 바꾸고, Flash·SRAM 섹션 배치와 volatile·W1C 규칙을 설명한다.",
  lessons: [embeddedSystemsMcu, binaryFixedWidthBits, embeddedCPointersStructs, mmioRegistersVolatile, fixedPointArithmetic],
  recall: [
    { key: "r1", prompt: "MCU와 일반 PC용 MPU의 구조적 차이를 메모리·주변장치 통합과 실시간성 관점에서 쓰라." },
    { key: "r2", prompt: "전원이 켜졌을 때 링커 섹션 `.text`, `.rodata`, `.data`, `.bss`가 Flash와 SRAM에 각각 어떻게 배치되고 초기화되는지 설명하라.", hint: "`.data`의 초기값 저장 위치와 실행 시 위치를 구분한다." },
    { key: "r3", prompt: "매크로 `(*(volatile uint32_t *)0x40020014U)`의 각 토큰과 `GPIOA->ODR`의 오프셋 계산 원리를 설명하라." },
    { key: "r4", prompt: "MMIO 레지스터 포인터에 `volatile`을 생략했을 때 생기는 문제와, `volatile`이 RMW 원자성을 보장하지 못하는 이유를 쓰라." },
  ],
});
