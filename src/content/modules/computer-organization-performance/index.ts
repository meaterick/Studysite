import { defineModule, md } from "../../kit";
import amdahlsLaw from "./amdahls-law";
import computerComponentsStoredProgram from "./computer-components-stored-program";
import cpuPerformanceEquation from "./cpu-performance-equation";
import instructionCycle from "./instruction-cycle";
import powerWallClockLimits from "./power-wall-clock-limits";

export default defineModule({
  slug: "computer-organization-performance",
  track: "architecture",
  order: 1,
  title: "컴퓨터의 구성과 성능",
  summary: "프로세서와 메모리가 명령어를 실행하는 과정을 작은 예제 컴퓨터로 확인하고, 명령어 수와 CPI, 클록 주파수로 실행 시간을 계산한다.",
  anchor: md`
같은 계산을 하는 두 프로그램의 실행 시간이 몇 배씩 다를 때가 있다. 어느 쪽이 왜 빠른지 설명하려면 프로세서가 명령어를 어떻게 실행하는지, 실행 시간이 어떤 요소로 정해지는지 알아야 한다.

이 모듈에서는 명령어 일곱 개를 가진 예제 컴퓨터로 프로그램이 저장되고 실행되는 과정을 확인한다. 이어서 실행 시간을 세 가지 요소로 나누는 성능 식과, 일부를 개선한 효과를 계산하는 암달의 법칙을 배운다. 두 식은 이후의 모든 모듈에서 설계를 비교하는 기준이 된다.
`,
  objectives: [
    "프로세서, 주기억장치, 입출력 장치의 역할과 프로그램 내장 방식을 설명한다.",
    "인출, 해독, 실행 단계에서 레지스터가 바뀌는 과정을 추적한다.",
    "명령어 수, CPI, 클록 주파수로 CPU 시간을 계산하고 두 컴퓨터를 비교한다.",
    "암달의 법칙으로 개선 효과와 상한을 계산하고 먼저 개선할 부분을 정한다.",
  ],
  checkpoint: "예제 컴퓨터의 프로그램을 한 명령어씩 손으로 실행할 수 있고, 성능 식과 암달의 법칙으로 두 설계의 속도 차이를 계산할 수 있다.",
  lessons: [computerComponentsStoredProgram, instructionCycle, cpuPerformanceEquation, amdahlsLaw, powerWallClockLimits],
  recall: [
    { prompt: "컴퓨터의 구성 요소를 그림으로 그리고, 데이터패스와 제어 장치의 역할을 각각 설명하라." },
    { prompt: "인출, 해독, 실행 단계에서 PC와 IR이 어떻게 바뀌는지 쓰고, 조건부 분기 명령어가 반복문을 만드는 과정을 설명하라." },
    { prompt: "CPU 시간을 명령어 수, CPI, 클록 주파수로 나타내는 식을 쓰고, 클록 주파수가 낮은 컴퓨터가 더 빠른 예를 만들라." },
    { prompt: "암달의 법칙의 식을 유도하고, 전체 시간의 80%인 부분을 개선할 때의 상한을 구하라." },
  ],
});
