import { defineModule, md } from "../../kit";
import electricCurrent from "./electric-current";
import electricalResistance from "./electrical-resistance";
import ohmsLaw from "./ohms-law";
import dcCircuits from "./dc-circuits";
import rcCharging from "./rc-charging";
import assignment from "./assignment";

export default defineModule({
  slug: "dc-circuit-basics",
  track: "electromagnetism",
  order: 2,
  title: "전류·저항·직류 회로",
  summary: "전자의 표류와 산란, 옴의 법칙과 전력 정격, KVL·KCL과 전압 분배기, RC 충·방전과 저역통과 필터를 다룬다.",
  anchor: md`
전압이 같은 전원에 저항을 하나씩 연결하고 전류와 소비 전력(과열 여부)을 계산한다. 이어서 저항 두 개의 직렬·병렬 회로에서 키르히호프 법칙(KVL·KCL)으로 전압 분배기와 LED 보호 저항을 설계하고, 저항과 축전기가 결합된 RC 회로의 시정수와 저역통과 필터 차단 주파수까지 확인한다.
`,
  objectives: [
    "전압, 전류, 저항의 단위와 표류 속도·전기장 전파 속도의 차이를 구별하고 비저항과 산란으로 저항을 설명한다.",
    "옴의 법칙과 전력 식($P = VI = I^2R = V^2/R$)으로 전류·발열량·저항 정격 안전을 판단한다.",
    "KVL·KCL로 직렬·병렬 등가 저항과 전압 분배기를 계산하고 RC 시정수·저역통과 필터를 해석한다.",
  ],
  checkpoint: "LED 보호 저항과 정격 전력, 부하가 연결된 전압 분배기, RC 저역통과 필터 계산기를 구현하고 모든 검증을 통과했다.",
  lessons: [electricCurrent, electricalResistance, ohmsLaw, dcCircuits, rcCharging],
  assignment,
  recall: [
    { key: "r1", prompt: "전하량 $6\\,\\mathrm{C}$가 $3$초 동안 도선 단면을 지나갔다. 전류를 구하고 금속에서 전자 표류 속도와 전기장 전파 속도의 차이를 설명하라." },
    { key: "r2", prompt: "같은 재료와 온도에서 원형 도선의 지름을 두 배로 키우면 저항이 어떻게 변하는지 설명하라.", hint: "단면적 $A = \\pi r^2$의 변화를 먼저 계산한다." },
    { key: "r3", prompt: "$9\\,\\mathrm{V}$ 전원에 $18\\,\\Omega$ 저항을 연결했다. 전류와 소비 전력을 구하고, $0.25\\,\\mathrm{W}$ 정격 저항을 써도 되는지 판단하라." },
    { key: "r4", prompt: "직렬과 병렬에서 두 저항이 공유하는 물리량과, $5\\,\\mathrm{V}$ 입력에서 $R_1 = 1\\,\\mathrm{k\\Omega}$, $R_2 = 2\\,\\mathrm{k\\Omega}$ 전압 분배기의 무부하 출력 전압을 쓰라." },
    { key: "r5", prompt: "$10\\,\\mathrm{k\\Omega}$과 $100\\,\\mathrm{nF}$로 만든 RC 회로의 시정수 $\\tau$와 저역통과 차단 주파수 $f_c$의 식을 쓰라." },
  ],
});
