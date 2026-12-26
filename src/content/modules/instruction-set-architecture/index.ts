import { defineModule, md } from "../../kit";
import isaRegistersArithmetic from "./isa-registers-arithmetic";
import memoryLoadStore from "./memory-load-store";
import branchesLoopsAssembly from "./branches-loops-assembly";
import procedureCallsStack from "./procedure-calls-stack";
import instructionFormatsEncoding from "./instruction-formats-encoding";
import addressingModesRiscCisc from "./addressing-modes-risc-cisc";

export default defineModule({
  slug: "instruction-set-architecture",
  track: "architecture",
  order: 2,
  title: "명령어 집합 구조와 RISC-V",
  summary: "RISC-V의 산술, 메모리, 분기 명령어로 어셈블리 코드를 작성하고, 함수 호출과 32비트 기계어의 구조를 배운다.",
  anchor: md`
앞 모듈의 예제 컴퓨터는 누산기 하나와 간단한 명령어만 사용했다. 이 모듈에서는 실제 제품에 쓰이는 명령어 집합인 RISC-V로 배열, 반복문, 함수를 작성한다.

고급 언어의 문장이 어떤 명령어로 바뀌는지, 명령어가 어떤 비트로 저장되는지를 배운다. 여기서 정한 명령어와 비트의 배치는 뒤에서 프로세서 회로를 설계할 때 그대로 사용한다.
`,
  objectives: [
    "산술·논리·이동 명령어로 식을 계산하고, 즉시값의 범위와 32비트 결과의 한계를 설명한다.",
    "배열 원소의 주소를 계산해 적재와 저장 명령어로 접근한다.",
    "조건문과 반복문을 분기 명령어로 옮기고 실행하는 명령어 수를 계산한다.",
    "호출 규약에 따라 레지스터를 스택에 저장하고 복원하는 함수를 작성한다.",
    "명령어와 32비트 기계어를 서로 바꾼다.",
  ],
  checkpoint: "배열의 최댓값을 구하는 함수를 RISC-V 어셈블리 코드로 작성하고, 실행하는 명령어의 수와 스택에 저장해야 하는 레지스터를 설명한다.",
  lessons: [
    isaRegistersArithmetic,
    memoryLoadStore,
    branchesLoopsAssembly,
    procedureCallsStack,
    instructionFormatsEncoding,
    addressingModesRiscCisc,
  ],
  recall: [
    { prompt: "RISC-V에서 배열 원소 $A[i]$에 1을 더하는 명령어를 차례로 쓰고, 각 명령어가 필요한 이유를 설명하라.", hint: "주소 계산, 읽기, 덧셈, 쓰기로 나눈다." },
    { prompt: "if와 else를 분기 명령어로 옮기는 방법을 쓰고, 원래 조건의 반대 조건으로 분기하는 이유를 설명하라." },
    { prompt: "호출된 함수가 유지해야 하는 레지스터와 바꾸어도 되는 레지스터를 구분하고, 다른 함수를 호출하는 함수가 복귀 주소를 스택에 저장하는 이유를 설명하라." },
    { prompt: "RISC-V의 분기 명령어가 이동할 주소 대신 거리를 저장하는 이유와, 즉시값의 범위가 제한되는 이유를 설명하라." },
  ],
});
