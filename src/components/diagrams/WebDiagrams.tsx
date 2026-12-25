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

// ─── HTML 글이 DOM 트리가 되는 모습 ───────────────────────────────────

export function WebDomTreeDiagram() {
  const source = ["<main>", "  <h1>할 일</h1>", '  <ul id="todos">', "    <li>장보기</li>", "    <li>운동</li>", "  </ul>", "</main>"];
  const node = (x: number, y: number, label: string, text = false) => (
    <g key={`${label}-${x}`}>
      <rect x={x - 42} y={y} width="84" height="26" rx={text ? 13 : 6} fill={text ? cardBg : card2Bg} stroke={text ? inkMuted : colors.blue} strokeWidth="1.3" strokeDasharray={text ? "4 3" : undefined} />
      <text x={x} y={y + 17} textAnchor="middle" fontSize="11.5" fontFamily={text ? undefined : mono} fill={ink}>{label}</text>
    </g>
  );
  const edge = (x1: number, y1: number, x2: number, y2: number) => <line key={`${x1}-${x2}-${y1}`} x1={x1} y1={y1 + 26} x2={x2} y2={y2} stroke={inkSecondary} strokeWidth="1.3" />;
  return (
    <DiagramFrame
      title="HTML 문서와 DOM 트리"
      viewBox="0 0 640 226"
      caption="브라우저는 HTML 문서를 읽고 요소를 부모와 자식 관계로 연결한 DOM 트리를 만든다. 실선으로 그린 것은 요소, 점선으로 그린 것은 텍스트다. 줄바꿈과 공백도 텍스트로 트리에 포함되지만 그림에서는 생략했다."
    >
      <Arrowhead id="web-dom-arr" color={colors.orange} />
      <rect x="10" y="26" width="206" height="172" rx="8" fill={card2Bg} />
      {source.map((line, i) => (
        <text key={i} x="22" y={52 + i * 21} fontSize="11.5" fontFamily={mono} fill={ink} style={{ whiteSpace: "pre" }}>{line}</text>
      ))}
      <line x1="226" y1="112" x2="268" y2="112" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#web-dom-arr)" />
      <text x="247" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>해석</text>
      {edge(440, 12, 340, 66)}
      {edge(440, 12, 516, 66)}
      {edge(340, 66, 340, 180)}
      {edge(516, 66, 464, 122)}
      {edge(516, 66, 580, 122)}
      {edge(464, 122, 464, 180)}
      {edge(580, 122, 580, 180)}
      {node(440, 12, "main")}
      {node(340, 66, "h1")}
      {node(516, 66, "ul#todos")}
      {node(464, 122, "li")}
      {node(580, 122, "li")}
      {node(340, 180, "할 일", true)}
      {node(464, 180, "장보기", true)}
      {node(580, 180, "운동", true)}
    </DiagramFrame>
  );
}

// ─── 상태에서 화면으로 가는 한 방향 흐름 ───────────────────────────────

export function WebStateFlowDiagram() {
  return (
    <DiagramFrame
      title="이벤트 → 상태 → 화면"
      viewBox="0 0 640 178"
      caption="이벤트를 처리하는 코드는 상태만 바꾼다. 화면은 항상 상태를 기준으로 다시 그린다. 화면에 표시된 값을 읽어 화면의 다른 부분을 고치지 않는다."
    >
      <Arrowhead id="web-flow-arr" color={colors.orange} />
      <Box x={16} y={36} w={168} h={62} label="이벤트" sub="클릭, 입력, 서버 응답" stroke={colors.blue} />
      <Box x={236} y={36} w={168} h={62} label="상태" sub="{ todos, filter }" stroke={colors.orange} />
      <Box x={456} y={36} w={168} h={62} label="화면" sub="render(state)" stroke={colors.aqua} />
      <line x1="184" y1="67" x2="230" y2="67" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#web-flow-arr)" />
      <line x1="404" y1="67" x2="450" y2="67" stroke={colors.orange} strokeWidth="2.2" markerEnd="url(#web-flow-arr)" />
      <text x="207" y="28" textAnchor="middle" fontSize="11" fill={inkSecondary}>바꾼다</text>
      <text x="427" y="28" textAnchor="middle" fontSize="11" fill={inkSecondary}>그린다</text>
      <path d="M 540 98 L 540 142 L 100 142 L 100 104" fill="none" stroke={inkMuted} strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#web-flow-arr)" />
      <text x="320" y="162" textAnchor="middle" fontSize="11" fill={inkSecondary}>사용자가 새 화면을 보고 다시 조작한다</text>
    </DiagramFrame>
  );
}
