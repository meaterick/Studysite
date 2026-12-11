import { defineModule, md } from "../../kit";
import embeddedSystemsMcu from "./embedded-systems-mcu";
import binaryFixedWidthBits from "./binary-fixed-width-bits";
import mmioRegistersVolatile from "./mmio-registers-volatile";
import fixedPointArithmetic from "./fixed-point-arithmetic";

export default defineModule({
  slug: "embedded-architecture",
  track: "embedded",
  order: 1,
  title: "MCU 구조와 메모리·비트 제어",
  summary: "마이크로컨트롤러의 메모리 맵과 부팅 과정을 익히고, 고정 폭 정수·비트 연산·volatile로 하드웨어 레지스터를 제어한다.",
  anchor: md`
전원이 켜진 직후 수십 KB의 SRAM만 가진 소형 제어 보드가 온도 센서를 읽고 상태 LED를 켜는 과정을 추적한다. 운영체제 없이 펌웨어가 Flash에서 실행되어 SRAM을 초기화하고, 특정 메모리 주소의 한 비트만 안전하게 바꾸는 원리를 확인한다.
`,
  objectives: [
    "임베디드 시스템의 실시간성·메모리 제약을 설명하고 MCU 메모리 맵과 링커 섹션의 배치를 구분한다.",
    "고정 폭 정수, 2의 보수, 비트 마스크 연산을 적용해 레지스터 비트를 설정·해제·반전하고 엔디언을 변환한다.",
    "MMIO 레지스터 접근에서 volatile 키워드가 막는 최적화와 막지 못하는 동시성 문제를 판별한다.",
  ],
  checkpoint: "32비트 레지스터의 특정 비트 필드만 바꾸는 C 비트 마스크 식을 작성하고, Flash·SRAM 섹션 배치와 volatile의 역할을 설명한다.",
  lessons: [embeddedSystemsMcu, binaryFixedWidthBits, mmioRegistersVolatile, fixedPointArithmetic],
  recall: [
    { prompt: "MCU와 일반 PC용 MPU의 구조적 차이를 메모리·주변장치 통합과 실시간성 관점에서 쓰라." },
    { prompt: "전원이 켜졌을 때 링커 섹션 .text, .rodata, .data, .bss가 Flash와 SRAM에 각각 어떻게 배치되고 초기화되는지 설명하라.", hint: ".data의 초기값 저장 위치와 실행 시 위치를 구분한다." },
    { prompt: "부호 없는 8비트 레지스터 0x25의 3번 비트를 1로 설정하고 0번 비트를 0으로 해제하는 비트 식과 결과를 16진수로 계산하라." },
    { prompt: "MMIO 레지스터 포인터에 volatile을 생략했을 때 컴파일러 최적화로 발생하는 문제를 쓰고, volatile이 원자성을 보장하지 않는 이유를 설명하라." },
  ],
});
