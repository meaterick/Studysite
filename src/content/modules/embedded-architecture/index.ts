import { defineModule, md } from "../../kit";
import binaryFixedWidthBits from "./binary-fixed-width-bits";
import embeddedSystemsMcu from "./embedded-systems-mcu";
import cLanguageBasics from "./c-language-basics";
import embeddedCPointersStructs from "./embedded-c-pointers-structs";
import mmioRegistersVolatile from "./mmio-registers-volatile";
import fixedPointArithmetic from "./fixed-point-arithmetic";

export default defineModule({
  slug: "embedded-architecture",
  track: "embedded",
  order: 2,
  title: "MCU 내부 구조, 비트·임베디드 C와 MMIO",
  summary: "이진수·GPIO 기초 위에서 고정 폭 정수·비트 마스크, MCU 메모리 맵·부팅, C 언어 기초와 포인터·구조체, volatile과 MMIO 레지스터 제어를 익힌다.",
  anchor: md`
전원이 켜진 직후 수십 KB의 SRAM만 가진 소형 MCU가 Flash에 저장된 펌웨어를 실행해 SRAM 변수를 초기화하고, C 포인터와 구조체 매크로·비트 마스크로 특정 LED 핀 하나만 안전하게 제어하는 원리를 확인한다.
`,
  objectives: [
    "2진·16진 변환, 고정 폭 정수, 2의 보수, 비트 마스크 연산과 엔디언 변환을 적용한다.",
    "MCU 메모리 맵에서 Flash·SRAM·MMIO 영역과 링커 섹션(.text·.rodata·.data·.bss)의 부팅 배치를 구분한다.",
    "C 프로그램을 컴파일해 실행하고, 자료형·함수·배열로 짧은 함수를 작성한다.",
    "임베디드 C의 주소(&)·포인터(*)·구조체(->)와 MMIO 매크로, W1C 레지스터 쓰기 규칙을 해석한다.",
    "MMIO 레지스터 접근에서 volatile 키워드가 막는 최적화와 막지 못하는 Read-Modify-Write 동시성 문제를 판별한다.",
  ],
  checkpoint: "구조체 포인터와 비트 마스크로 32비트 MMIO 레지스터의 특정 필드만 안전하게 바꾸고, Flash·SRAM 섹션 배치와 volatile·W1C·BSRR 규칙을 설명한다.",
  lessons: [binaryFixedWidthBits, embeddedSystemsMcu, cLanguageBasics, embeddedCPointersStructs, mmioRegistersVolatile, fixedPointArithmetic],
  recall: [
    { key: "r1", prompt: "부호 없는 8비트 레지스터 0x25의 3번 비트를 1로 설정하고 0번 비트를 0으로 해제하는 비트 식과 결과를 16진수로 계산하라." },
    { key: "r2", prompt: "전원이 켜졌을 때 링커 섹션 `.text`, `.rodata`, `.data`, `.bss`가 Flash와 SRAM에 각각 어떻게 배치되고 초기화되는지 설명하라.", hint: "`.data`의 초기값 저장 위치와 실행 시 위치를 구분한다." },
    { key: "r3", prompt: "매크로 `(*(volatile uint32_t *)0x40020014U)`의 각 토큰과 `GPIOA->ODR`의 오프셋 계산 원리를 설명하라." },
    { key: "r4", prompt: "MMIO 레지스터 포인터에 `volatile`을 생략했을 때 생기는 문제와, `volatile`이 RMW 원자성을 보장하지 못하는 이유를 쓰라." },
  ],
});
