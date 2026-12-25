import DiagramFrame, { card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { Box } from "./primitives";

/** 화살촉. 한 페이지에 그림이 여러 개 놓이므로 id는 그림마다 달라야 한다. */
function Arrowhead({ id, color = inkSecondary }: { id: string; color?: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0,1 L9,5 L0,9 z" fill={color} />
      </marker>
    </defs>
  );
}

// ─── 변수가 놓이는 메모리 영역 ─────────────────────────────────────────

export function CMemoryAreasDiagram() {
  const code: { text: string; to?: number }[] = [
    { text: "int total = 0;", to: 2 },
    { text: "" },
    { text: "int main(void) {" },
    { text: "    int count = 3;", to: 0 },
    { text: "    int *values =", to: 0 },
    { text: "        malloc(12);", to: 1 },
    { text: "    …" },
    { text: "    free(values);" },
    { text: "}" },
  ];
  const areas = [
    { name: "스택", items: "count, values", life: "함수가 끝나면 사라진다", color: colors.blue },
    { name: "힙", items: "int 3개를 저장할 12바이트", life: "free를 호출할 때까지 남는다", color: colors.orange },
    { name: "정적 영역", items: "total", life: "프로그램이 끝날 때까지 남는다", color: colors.aqua },
    { name: "코드", items: "main의 기계어", life: "프로그램이 끝날 때까지 남는다", color: inkMuted },
  ];
  const lineY = (i: number) => 46 + i * 20;
  const areaY = (i: number) => 14 + i * 56;
  return (
    <DiagramFrame
      title="프로그램의 메모리 영역"
      viewBox="0 0 640 244"
      caption="values는 스택에 저장된 포인터 변수이고, 힙에 할당한 12바이트의 시작 주소를 저장한다. 함수가 끝나 values가 사라져도 힙의 메모리는 free를 호출할 때까지 남는다."
    >
      <Arrowhead id="c-mem-arr" />
      <rect x="10" y="24" width="190" height="196" rx="8" fill={card2Bg} />
      {code.map(({ text, to }, i) => (
        <g key={i}>
          <text x="20" y={lineY(i)} fontSize="11.5" fontFamily={mono} fill={ink} style={{ whiteSpace: "pre" }}>{text}</text>
          {to !== undefined && (
            <line x1={26 + text.length * 7} y1={lineY(i) - 4} x2="282" y2={areaY(to) + 24} stroke={areas[to].color} strokeWidth="1.5" markerEnd="url(#c-mem-arr)" />
          )}
        </g>
      ))}
      {areas.map((a, i) => (
        <g key={a.name}>
          <rect x="286" y={areaY(i)} width="344" height="48" rx="8" fill={cardBg} stroke={a.color} strokeWidth="1.6" />
          <text x="300" y={areaY(i) + 21} fontSize="13" fontWeight="700" fill={ink}>{a.name}</text>
          <text x="300" y={areaY(i) + 38} fontSize="11" fill={inkSecondary}>{a.life}</text>
          <text x="618" y={areaY(i) + 21} textAnchor="end" fontSize="11.5" fill={ink}>{a.items}</text>
        </g>
      ))}
    </DiagramFrame>
  );
}

// ─── 여러 파일이 프로그램 하나가 되는 과정 ─────────────────────────────

export function CBuildFilesDiagram() {
  return (
    <DiagramFrame
      title="파일 3개로 실행 파일을 만드는 과정"
      viewBox="0 0 640 214"
      caption="헤더 파일의 내용은 .c 파일에서 #include를 작성한 위치에 삽입된다. .c 파일은 하나씩 따로 컴파일하고, 링커가 그 결과를 실행 파일 하나로 합친다. counter.c만 고쳤다면 counter.c만 다시 컴파일한 뒤 링크하면 된다."
    >
      <Arrowhead id="c-files-arr" />
      <Arrowhead id="c-files-inc" color={colors.violet} />
      <Box x={16} y={84} w={120} h={46} label="counter.h" sub="함수의 선언" stroke={colors.violet} />
      <Box x={196} y={14} w={120} h={46} label="main.c" sub="counter_add 호출" stroke={colors.blue} />
      <Box x={196} y={154} w={120} h={46} label="counter.c" sub="counter_add의 정의" stroke={colors.blue} />
      <Box x={376} y={14} w={100} h={46} label="main.o" sub="기계어" />
      <Box x={376} y={154} w={100} h={46} label="counter.o" sub="기계어" />
      <Box x={536} y={84} w={92} h={46} label="실행 파일" stroke={colors.green} />
      {[37, 177].map((y) => (
        <g key={y}>
          <line x1="137" y1="107" x2="193" y2={y} stroke={colors.violet} strokeWidth="1.6" strokeDasharray="5 3" markerEnd="url(#c-files-inc)" />
          <line x1="317" y1={y} x2="373" y2={y} stroke={inkSecondary} strokeWidth="1.8" markerEnd="url(#c-files-arr)" />
          <line x1="477" y1={y} x2="534" y2={y < 100 ? 98 : 116} stroke={inkSecondary} strokeWidth="1.8" markerEnd="url(#c-files-arr)" />
        </g>
      ))}
      <text x="138" y="58" textAnchor="middle" fontSize="11" fontFamily={mono} fill={colors.violet}>#include</text>
      <text x="345" y="28" textAnchor="middle" fontSize="11" fill={inkSecondary}>컴파일</text>
      <text x="345" y="168" textAnchor="middle" fontSize="11" fill={inkSecondary}>컴파일</text>
      <text x="520" y="62" textAnchor="middle" fontSize="11" fill={inkSecondary}>링크</text>
    </DiagramFrame>
  );
}
