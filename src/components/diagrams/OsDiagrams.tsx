import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { Box } from "./primitives";

/** 화살촉. 한 페이지에 그림이 여러 개 놓이므로 id는 그림마다 달라야 한다. */
function Arrowhead({ id, color = inkSecondary }: { id: string; color?: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill={color} />
      </marker>
    </defs>
  );
}

function Band({ x, y, w, h, label, color }: { x: number; y: number; w: number; h: number; label: string; color: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={cardBg} stroke={color} strokeWidth="1.6" />
      <text x={x + 12} y={y + 18} fontSize="11.5" fontWeight="700" fill={color}>{label}</text>
    </g>
  );
}

// ─── 운영체제의 자리 ──────────────────────────────────────────────────────

export function OsLayersDiagram() {
  const kernel = ["프로세스·스케줄링", "메모리 관리", "파일 시스템", "네트워크"];
  const hardware = ["CPU", "메모리(RAM)", "SSD·HDD", "네트워크 카드"];
  return (
    <DiagramFrame
      title="응용 프로그램 · 커널 · 하드웨어의 계층 구조"
      viewBox="0 0 640 318"
      caption="응용 프로그램은 하드웨어를 직접 조작하지 않는다. 응용 프로그램이 시스템 콜로 커널에 작업을 요청하면, 커널이 장치 드라이버로 하드웨어를 조작하고 결과를 반환한다."
    >
      <Arrowhead id="os-layers-arr" />
      <Band x={14} y={8} w={612} h={96} label="사용자 모드" color={colors.blue} />
      {["웹 브라우저", "편집기", "Python 프로그램"].map((t, i) => (
        <Box key={t} x={30 + i * 196} y={34} w={188} h={28} label={t} fontSize={11.5} rx={6} />
      ))}
      <Box x={30} y={68} w={580} h={26} label="라이브러리(libc 등): 시스템 콜을 함수로 제공" fontSize={11} rx={6} />

      <line x1="320" y1="104" x2="320" y2="138" stroke={inkSecondary} strokeWidth="1.6" markerStart="url(#os-layers-arr)" markerEnd="url(#os-layers-arr)" />
      <text x="334" y="125" fontSize="11" fontFamily={mono} fill={ink}>open · read · write · fork · mmap</text>
      <text x="306" y="125" textAnchor="end" fontSize="11" fontWeight="700" fill={colors.orange}>시스템 콜 인터페이스</text>

      <Band x={14} y={142} w={612} h={96} label="커널 모드(운영체제 커널)" color={colors.orange} />
      {kernel.map((t, i) => (
        <Box key={t} x={30 + i * 147} y={168} w={139} h={28} label={t} fontSize={11.5} rx={6} />
      ))}
      <Box x={30} y={202} w={580} h={26} label="장치 드라이버" fontSize={11} rx={6} />

      <line x1="320" y1="238" x2="320" y2="264" stroke={inkSecondary} strokeWidth="1.6" markerStart="url(#os-layers-arr)" markerEnd="url(#os-layers-arr)" />
      {hardware.map((t, i) => (
        <Box key={t} x={14 + i * 154.7} y={270} w={148} h={36} label={t} fontSize={12} rx={8} fill={cardBg} stroke={inkMuted} />
      ))}
    </DiagramFrame>
  );
}

// ─── 시스템 콜 한 번의 경로 ─────────────────────────────────────────────────

export function OsSyscallPathDiagram() {
  return (
    <DiagramFrame
      title="read() 시스템 콜의 진행 순서"
      viewBox="0 0 640 232"
      caption="read()는 파일의 데이터를 읽는 시스템 콜이며 ①~⑤ 순서로 진행된다. CPU의 모드는 ② 다음의 트랩과 ④ 다음의 복귀에서만 바뀐다."
    >
      <Arrowhead id="os-sys-arr" color={colors.orange} />
      <Band x={14} y={10} w={612} h={88} label="사용자 모드" color={colors.blue} />
      <Box x={30} y={38} w={170} h={46} label="① read(fd, buf, n)" sub="프로그램이 함수를 호출" fontSize={12} />
      <Box x={222} y={38} w={176} h={46} label="② syscall 명령" sub="번호·인자를 레지스터에 저장" fontSize={12} />
      <Box x={440} y={38} w={170} h={46} label="⑤ 반환값 사용" sub="읽은 바이트 수 또는 오류" fontSize={12} />
      <Band x={14} y={134} w={612} h={88} label="커널 모드" color={colors.orange} />
      <Box x={222} y={162} w={176} h={46} label="③ 번호로 함수 찾기" sub="시스템 콜 표에서 sys_read" fontSize={12} />
      <Box x={440} y={162} w={170} h={46} label="④ 검사하고 실행" sub="fd·주소 확인, 데이터 복사" fontSize={12} />
      <line x1="200" y1="61" x2="218" y2="61" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-sys-arr)" />
      <line x1="310" y1="84" x2="310" y2="158" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#os-sys-arr)" />
      <text x="300" y="121" textAnchor="end" fontSize="11" fontWeight="700" fill={colors.orange}>트랩(커널 모드로)</text>
      <line x1="398" y1="185" x2="436" y2="185" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-sys-arr)" />
      <line x1="525" y1="162" x2="525" y2="88" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#os-sys-arr)" />
      <text x="515" y="121" textAnchor="end" fontSize="11" fontWeight="700" fill={colors.orange}>복귀(사용자 모드로)</text>
    </DiagramFrame>
  );
}

// ─── 문맥 교환 ────────────────────────────────────────────────────────────

export function OsContextSwitchDiagram() {
  const run = (x: number, y1: number, y2: number, color: string) => <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth="7" strokeLinecap="round" />;
  const idle = (x: number, y1: number, y2: number) => <line x1={x} y1={y1} x2={x} y2={y2} stroke={gridline} strokeWidth="2" strokeDasharray="4 4" />;
  const step = (y: number, text: string) => (
    <g key={y}>
      <rect x="216" y={y} width="208" height="24" rx="6" fill={card2Bg} stroke={colors.orange} strokeWidth="1.1" />
      <text x="320" y={y + 16} textAnchor="middle" fontSize="11" fill={ink}>{text}</text>
    </g>
  );
  return (
    <DiagramFrame
      title="프로세스 A에서 B로 바뀌는 문맥 교환"
      viewBox="0 0 640 322"
      caption="아래로 갈수록 나중 시각이다. 굵은 세로줄은 CPU를 사용하는 구간이다. 가운데의 커널 구간에서는 프로세스 A와 B의 명령이 실행되지 않으므로, 이 시간이 문맥 교환 비용이다. 커널은 프로세스의 정보를 PCB(프로세스 제어 블록)에 저장한다."
    >
      <Arrowhead id="os-ctx-arr" color={colors.orange} />
      <text x="96" y="20" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.blue}>프로세스 A</text>
      <text x="320" y="20" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.orange}>커널</text>
      <text x="544" y="20" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.aqua}>프로세스 B</text>

      {run(96, 34, 66, colors.blue)}
      {idle(96, 76, 282)}
      {run(96, 292, 312, colors.blue)}
      {idle(544, 34, 154)}
      {run(544, 164, 188, colors.aqua)}
      {idle(544, 198, 312)}

      <line x1="104" y1="68" x2="210" y2="68" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-ctx-arr)" />
      <text x="156" y="61" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>타이머 인터럽트</text>
      {step(56, "A의 레지스터 값을 PCB A에 저장")}
      {step(86, "스케줄러가 B를 선택")}
      {step(116, "PCB B에서 레지스터 값을 복원")}
      <path d="M 424 128 L 480 128 L 480 160 L 536 160" fill="none" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-ctx-arr)" />
      <text x="474" y="152" textAnchor="end" fontSize="10.5" fill={inkSecondary}>B로 복귀</text>

      <line x1="536" y1="192" x2="430" y2="192" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-ctx-arr)" />
      <text x="484" y="208" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>I/O 요청(시스템 콜)</text>
      {step(180, "B의 레지스터 값을 PCB B에 저장")}
      {step(210, "스케줄러가 A를 선택")}
      {step(240, "PCB A에서 레지스터 값을 복원")}
      <path d="M 216 252 L 160 252 L 160 288 L 104 288" fill="none" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-ctx-arr)" />
      <text x="168" y="280" fontSize="10.5" fill={inkSecondary}>A는 중단된 위치부터 실행 재개</text>
    </DiagramFrame>
  );
}

// ─── 프로세스의 메모리 배치 ─────────────────────────────────────────────────

export function OsProcessMemoryDiagram() {
  const parts = [
    { y: 22, h: 46, name: "스택(stack)", color: colors.orange, what: "함수의 지역 변수와 복귀할 주소", code: "int total = 0;  // 함수 안" },
    { y: 128, h: 46, name: "힙(heap)", color: colors.aqua, what: "실행 중에 요청해 할당받은 메모리", code: "malloc(100)" },
    { y: 180, h: 38, name: "데이터(data)", color: colors.violet, what: "전역 변수와 정적 변수", code: "int count = 3;  // 함수 밖" },
    { y: 224, h: 38, name: "코드(text)", color: colors.blue, what: "기계어 명령어. 읽기와 실행만 허용", code: "main의 명령어" },
  ];
  return (
    <DiagramFrame
      title="프로세스 하나의 주소 공간"
      viewBox="0 0 640 288"
      caption="주소 공간은 프로세스가 사용하는 메모리 주소의 범위다. 아래쪽이 낮은 주소, 위쪽이 높은 주소다. 힙은 높은 주소 방향으로, 스택은 낮은 주소 방향으로 커진다. 실제 주소 공간에는 공유 라이브러리와 커널 영역도 있다."
    >
      <Arrowhead id="os-mem-arr" />
      <text x="22" y="34" fontSize="10.5" fill={inkMuted}>높은 주소</text>
      <text x="22" y="258" fontSize="10.5" fill={inkMuted}>낮은 주소</text>
      <rect x="86" y="18" width="170" height="248" rx="8" fill={cardBg} stroke={inkMuted} strokeWidth="1.3" />
      {parts.map((p) => (
        <g key={p.name}>
          <rect x="90" y={p.y} width="162" height={p.h} rx="5" fill={card2Bg} stroke={p.color} strokeWidth="1.6" />
          <text x="171" y={p.y + p.h / 2 + 4} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={p.color}>{p.name}</text>
          <line x1="256" y1={p.y + p.h / 2} x2="284" y2={p.y + p.h / 2} stroke={gridline} strokeWidth="1.4" />
          <text x="292" y={p.y + p.h / 2 - 3} fontSize="11.5" fill={ink}>{p.what}</text>
          <text x="292" y={p.y + p.h / 2 + 13} fontSize="10.5" fontFamily={mono} fill={inkSecondary}>{p.code}</text>
        </g>
      ))}
      <line x1="146" y1="72" x2="146" y2="92" stroke={inkSecondary} strokeWidth="1.8" markerEnd="url(#os-mem-arr)" />
      <line x1="196" y1="124" x2="196" y2="104" stroke={inkSecondary} strokeWidth="1.8" markerEnd="url(#os-mem-arr)" />
      <text x="171" y="102" textAnchor="middle" fontSize="10" fill={inkMuted}>빈 공간</text>
    </DiagramFrame>
  );
}

// ─── 스레드가 공유하는 것 ───────────────────────────────────────────────────

export function OsThreadMemoryDiagram() {
  return (
    <DiagramFrame
      title="한 프로세스 안의 스레드 세 개"
      viewBox="0 0 640 214"
      caption="위쪽의 코드, 데이터, 힙, 열린 파일 목록은 모든 스레드가 공유한다. 한 스레드가 전역 변수의 값을 바꾸면 다른 스레드도 바뀐 값을 읽는다. 아래쪽의 레지스터와 스택은 스레드마다 따로 있다."
    >
      <rect x="14" y="10" width="612" height="194" rx="12" fill={cardBg} stroke={inkMuted} strokeWidth="1.4" />
      <text x="28" y="30" fontSize="11.5" fontWeight="700" fill={ink}>프로세스(PID 하나, 주소 공간 하나)</text>
      {["코드", "데이터(전역 변수)", "힙", "열린 파일 목록"].map((t, i) => (
        <Box key={t} x={28 + i * 147} y={40} w={139} h={34} label={t} fontSize={12} stroke={colors.blue} />
      ))}
      <text x="612" y="90" textAnchor="end" fontSize="10.5" fill={colors.blue}>모든 스레드가 공유</text>
      {[1, 2, 3].map((n, i) => (
        <g key={n}>
          <rect x={28 + i * 197} y={98} width={186} height={94} rx="9" fill="none" stroke={colors.orange} strokeWidth="1.5" strokeDasharray="5 3" />
          <text x={28 + i * 197 + 12} y={116} fontSize="11.5" fontWeight="700" fill={colors.orange}>스레드 {n}</text>
          <Box x={28 + i * 197 + 10} y={124} w={166} h={26} label="레지스터 · 프로그램 카운터" fontSize={11} rx={5} />
          <Box x={28 + i * 197 + 10} y={156} w={166} h={26} label="스택(지역 변수)" fontSize={11} rx={5} />
        </g>
      ))}
    </DiagramFrame>
  );
}

// ─── 다단계 피드백 큐 ───────────────────────────────────────────────────────

export function OsMlfqDiagram() {
  const queues = [
    { name: "큐 0(맨 위, 가장 먼저 선택)", q: "할당 시간 2", y: 34, jobs: ["새 작업", "대화형 작업"] },
    { name: "큐 1", q: "할당 시간 4", y: 96, jobs: ["중간 길이 작업"] },
    { name: "큐 2(맨 아래)", q: "할당 시간 8", y: 158, jobs: ["긴 계산 1", "긴 계산 2"] },
  ];
  return (
    <DiagramFrame
      title="우선순위별 큐 세 개로 구성한 다단계 피드백 큐"
      viewBox="0 0 640 222"
      caption="스케줄러는 작업이 있는 큐 가운데 우선순위가 가장 높은 큐에서 작업을 선택한다. 할당 시간을 다 쓴 작업은 한 단계 아래 큐로 옮기고, 정해진 주기마다 모든 작업을 맨 위 큐로 옮긴다. 할당 시간의 숫자는 시간 단위의 수다."
    >
      <Arrowhead id="os-mlfq-arr" color={colors.orange} />
      <Arrowhead id="os-mlfq-boost-arr" color={colors.aqua} />
      {queues.map((row) => (
        <g key={row.name}>
          <text x="96" y={row.y - 6} fontSize="11" fontWeight="700" fill={ink}>{row.name}</text>
          <text x="452" y={row.y - 6} textAnchor="end" fontSize="10.5" fill={inkSecondary}>{row.q}</text>
          <rect x="96" y={row.y} width="356" height="36" rx="7" fill={cardBg} stroke={colors.blue} strokeWidth="1.4" />
          {row.jobs.map((j, i) => (
            <Box key={j} x={104 + i * 114} y={row.y + 6} w={106} h={24} label={j} fontSize={11} rx={5} />
          ))}
        </g>
      ))}
      {[52, 114].map((y) => (
        <path key={y} d={`M 452 ${y} C 496 ${y} 496 ${y + 62} 458 ${y + 62}`} fill="none" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#os-mlfq-arr)" />
      ))}
      <text x="496" y="86" fontSize="11" fill={colors.orange} fontWeight="700">한 단계 아래로</text>
      <text x="496" y="102" fontSize="10.5" fill={inkSecondary}>할당 시간을 다 씀</text>
      <path d="M 96 176 C 48 176 48 52 90 52" fill="none" stroke={colors.aqua} strokeWidth="1.8" markerEnd="url(#os-mlfq-boost-arr)" />
      <text x="6" y="112" fontSize="11" fontWeight="700" fill={colors.aqua}>맨 위로</text>
      <text x="6" y="127" fontSize="10.5" fill={inkSecondary}>주기마다</text>
    </DiagramFrame>
  );
}

// ─── 교착 상태의 자원 할당 그래프 ────────────────────────────────────────────

export function OsDeadlockGraphDiagram() {
  const node = (x: number, y: number, text: string, sub: string, round: boolean) => (
    <g>
      <rect x={x - 62} y={y - 24} width="124" height="48" rx={round ? 24 : 6} fill={cardBg} stroke={round ? colors.blue : colors.orange} strokeWidth="1.8" />
      <text x={x} y={y - 2} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={round ? colors.blue : colors.orange}>{text}</text>
      <text x={x} y={y + 14} textAnchor="middle" fontSize="10.5" fill={inkSecondary}>{sub}</text>
    </g>
  );
  return (
    <DiagramFrame
      title="두 스레드와 두 잠금 사이의 순환 대기"
      viewBox="0 0 640 232"
      caption="실선 화살표는 잠금에서 그 잠금을 보유한 스레드로, 점선 화살표는 스레드에서 그 스레드가 기다리는 잠금으로 이어진다. 화살표를 따라가면 T1 → 잠금 B → T2 → 잠금 A → T1으로 순환한다. 종류마다 자원이 하나뿐이면 이 순환은 교착 상태를 뜻한다."
    >
      <Arrowhead id="os-dead-arr" />
      {node(120, 44, "스레드 T1", "A를 보유하고 B를 기다림", true)}
      {node(520, 188, "스레드 T2", "B를 보유하고 A를 기다림", true)}
      {node(120, 188, "잠금 A", "하나뿐", false)}
      {node(520, 44, "잠금 B", "하나뿐", false)}
      <line x1="120" y1="164" x2="120" y2="72" stroke={inkSecondary} strokeWidth="2" markerEnd="url(#os-dead-arr)" />
      <text x="132" y="121" fontSize="11" fill={inkSecondary}>T1이 보유</text>
      <line x1="182" y1="44" x2="454" y2="44" stroke={inkSecondary} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#os-dead-arr)" />
      <text x="318" y="36" textAnchor="middle" fontSize="11" fill={inkSecondary}>T1이 대기</text>
      <line x1="520" y1="68" x2="520" y2="160" stroke={inkSecondary} strokeWidth="2" markerEnd="url(#os-dead-arr)" />
      <text x="508" y="121" textAnchor="end" fontSize="11" fill={inkSecondary}>T2가 보유</text>
      <line x1="458" y1="188" x2="186" y2="188" stroke={inkSecondary} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#os-dead-arr)" />
      <text x="322" y="180" textAnchor="middle" fontSize="11" fill={inkSecondary}>T2가 대기</text>
    </DiagramFrame>
  );
}

// ─── 4단계 페이지 테이블 ────────────────────────────────────────────────────

export function OsMultilevelPageTableDiagram() {
  const levels = ["1단계", "2단계", "3단계", "4단계"];
  return (
    <DiagramFrame
      title="x86-64의 48비트 가상 주소와 4단계 페이지 테이블"
      viewBox="0 0 640 264"
      caption="9비트 번호 네 개는 각 단계의 표(항목 512개, 크기 4 KiB)에서 읽을 항목의 번호다. 마지막 표의 항목에 물리 프레임 번호가 있고, 그 뒤에 가상 주소의 마지막 12비트인 오프셋을 그대로 붙이면 물리 주소가 된다."
    >
      <Arrowhead id="os-mlpt-arr" color={colors.blue} />
      {levels.map((name, i) => (
        <g key={name}>
          <rect x={20 + i * 116} y={24} width={112} height={32} rx="5" fill={card2Bg} stroke={colors.blue} strokeWidth="1.5" />
          <text x={76 + i * 116} y={44} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={colors.blue}>{name} 번호 9비트</text>
        </g>
      ))}
      <rect x="484" y="24" width="136" height="32" rx="5" fill={card2Bg} stroke={colors.orange} strokeWidth="1.5" />
      <text x="552" y="44" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={colors.orange}>오프셋 12비트</text>
      <text x="20" y="16" fontSize="10.5" fontFamily={mono} fill={inkMuted}>비트 47</text>
      <text x="620" y="16" textAnchor="end" fontSize="10.5" fontFamily={mono} fill={inkMuted}>비트 0</text>

      {levels.map((name, i) => {
        const x = 36 + i * 116;
        // 표마다 고른 줄(그림용으로 1~3번째 줄 가운데 하나)
        const picked = (i % 3) + 1;
        return (
          <g key={name}>
            {[0, 1, 2, 3, 4].map((r) => (
              <rect key={r} x={x} y={96 + r * 22} width="80" height="22" fill={cardBg} stroke={inkMuted} strokeOpacity="0.55" />
            ))}
            <rect x={x} y={96 + picked * 22} width="80" height="22" fill={card2Bg} stroke={colors.blue} strokeWidth="1.8" />
            <text x={x + 40} y={222} textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>{name} 표</text>
            <line x1={x + 40} y1={56} x2={x + 40} y2={92} stroke={colors.blue} strokeWidth="1.3" strokeDasharray="4 3" />
            {i < 3 && (
              <path d={`M ${x + 80} ${107 + picked * 22} L ${x + 98} ${107 + picked * 22} L ${x + 98} 100 L ${x + 112} 100`} fill="none" stroke={colors.blue} strokeWidth="1.8" markerEnd="url(#os-mlpt-arr)" />
            )}
          </g>
        );
      })}
      <text x="20" y="250" fontSize="10.5" fill={inkMuted}>CR3 레지스터에 1단계 표의 물리 주소가 있다. 인텔 문서에서는 네 표를 차례로 PML4, PDPT, PD, PT라 한다.</text>
      <rect x="500" y="96" width="104" height="110" rx="6" fill={cardBg} stroke={colors.orange} strokeWidth="1.8" />
      <text x="552" y="120" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={colors.orange}>물리 프레임</text>
      <text x="552" y="136" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>4 KiB</text>
      <rect x="500" y="164" width="104" height="16" fill={card2Bg} stroke={colors.orange} strokeWidth="1.2" />
      <text x="552" y="176" textAnchor="middle" fontSize="10" fill={ink}>접근할 바이트</text>
      <line x1="464" y1="129" x2="494" y2="129" stroke={colors.blue} strokeWidth="1.8" markerEnd="url(#os-mlpt-arr)" />
      <path d="M 616 56 L 616 172 L 608 172" fill="none" stroke={colors.orange} strokeWidth="1.6" strokeDasharray="4 3" />
    </DiagramFrame>
  );
}

// ─── inode의 블록 포인터 ────────────────────────────────────────────────────

export function OsInodeBlocksDiagram() {
  const block = (x: number, y: number, text: string, color: string, w = 74) => (
    <g>
      <rect x={x} y={y} width={w} height="24" rx="4" fill={card2Bg} stroke={color} strokeWidth="1.3" />
      <text x={x + w / 2} y={y + 16} textAnchor="middle" fontSize="10.5" fill={ink}>{text}</text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={inkSecondary} strokeWidth="1.4" markerEnd="url(#os-inode-arr)" />;
  return (
    <DiagramFrame
      title="inode가 데이터 블록을 가리키는 네 가지 방법"
      viewBox="0 0 640 264"
      caption="블록이 4 KiB이고 포인터가 4바이트이면, 포인터 블록 하나에 블록 번호 1,024개를 저장한다. 직접 포인터를 사용하면 디스크를 한 번 읽어 데이터를 얻고, 간접 단계가 하나 늘 때마다 디스크를 한 번씩 더 읽는다."
    >
      <Arrowhead id="os-inode-arr" />
      <rect x="16" y="14" width="164" height="236" rx="8" fill={cardBg} stroke={colors.blue} strokeWidth="1.8" />
      <text x="98" y="34" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.blue}>inode</text>
      <text x="98" y="54" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>크기 · 권한 · 링크 수 · 시각</text>
      {[
        { y: 66, t: "직접 포인터 12개" },
        { y: 114, t: "단일 간접 포인터" },
        { y: 160, t: "이중 간접 포인터" },
        { y: 206, t: "삼중 간접 포인터" },
      ].map((r) => (
        <g key={r.t}>
          <rect x="26" y={r.y} width="144" height="30" rx="5" fill={card2Bg} stroke={gridline} strokeWidth="1.2" />
          <text x="98" y={r.y + 19} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={ink}>{r.t}</text>
        </g>
      ))}
      {arrow(170, 81, 532, 81)}
      {block(538, 69, "데이터", colors.orange)}
      {arrow(170, 129, 226, 129)}
      {block(232, 117, "번호 1,024개", colors.aqua, 84)}
      {arrow(316, 129, 532, 129)}
      {block(538, 117, "데이터", colors.orange)}
      {arrow(170, 175, 226, 175)}
      {block(232, 163, "번호 1,024개", colors.aqua, 84)}
      {arrow(316, 175, 328, 175)}
      {block(334, 163, "번호 1,024개", colors.aqua, 84)}
      {arrow(418, 175, 532, 175)}
      {block(538, 163, "데이터", colors.orange)}
      {arrow(170, 221, 226, 221)}
      {block(232, 209, "번호 1,024개", colors.aqua, 84)}
      {arrow(316, 221, 328, 221)}
      {block(334, 209, "번호 1,024개", colors.aqua, 84)}
      {arrow(418, 221, 430, 221)}
      {block(436, 209, "번호 1,024개", colors.aqua, 84)}
      {arrow(520, 221, 532, 221)}
      {block(538, 209, "데이터", colors.orange)}
    </DiagramFrame>
  );
}
