import DiagramFrame, { card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";

// 컴퓨터 구조론의 움직이지 않는 그림

const wire = { stroke: inkSecondary, strokeWidth: 1.6, fill: "none" } as const;

function Part({ x, y, w, h, title, sub, fill = card2Bg, bold = false }: { x: number; y: number; w: number; h: number; title: string; sub?: string; fill?: string; bold?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} stroke={bold ? ink : "var(--border-strong)"} strokeWidth={bold ? 1.7 : 1.2} />
      <text x={x + w / 2} y={y + h / 2 + (sub ? -3 : 4)} textAnchor="middle" fontSize="12" fontWeight="600" fill={ink}>{title}</text>
      {sub && <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" fontSize="10.5" fill={inkSecondary}>{sub}</text>}
    </g>
  );
}

/** 위아래로 양쪽에 화살촉이 있는 짧은 선 */
const Link = ({ x, top, bottom }: { x: number; top: number; bottom: number }) => (
  <g>
    <path d={`M${x},${top + 6} V${bottom - 6}`} {...wire} />
    <path d={`M${x},${top} L${x - 4},${top + 8} L${x + 4},${top + 8} Z M${x},${bottom} L${x - 4},${bottom - 8} L${x + 4},${bottom - 8} Z`} fill={inkSecondary} />
  </g>
);

export const ComputerOrganization = () => (
  <DiagramFrame title="컴퓨터의 구성 요소" viewBox="0 0 400 292" minWidth={300} maxWidth={560} caption="프로세서는 버스로 주기억장치와 입출력 장치에 주소, 데이터, 제어 신호를 전달한다. 명령어와 데이터는 같은 주기억장치에 저장된다.">
    <rect x={10} y={10} width={176} height={150} rx={8} fill={cardBg} stroke={ink} strokeWidth={1.7} />
    <text x={98} y={30} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>프로세서(CPU)</text>
    <Part x={22} y={42} w={152} h={40} title="제어 장치" sub="명령어를 해독한다" />
    <Part x={22} y={94} w={152} h={54} title="데이터패스" sub="레지스터 · 연산 장치" />
    <path d="M98,82 V88" {...wire} />
    <path d="M98,94 L94,87 L102,87 Z" fill={inkSecondary} />
    <rect x={214} y={10} width={176} height={150} rx={8} fill={cardBg} stroke={ink} strokeWidth={1.7} />
    <text x={302} y={30} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>주기억장치</text>
    <Part x={226} y={42} w={152} h={48} title="명령어" sub="실행할 프로그램" fill={`color-mix(in srgb, ${colors.blue} 12%, ${cardBg})`} />
    <Part x={226} y={100} w={152} h={48} title="데이터" sub="계산에 사용할 값" fill={`color-mix(in srgb, ${colors.orange} 14%, ${cardBg})`} />
    <Link x={98} top={160} bottom={186} />
    <Link x={302} top={160} bottom={186} />
    <rect x={10} y={186} width={380} height={26} rx={4} fill={card2Bg} stroke={inkMuted} strokeWidth={1.2} />
    <text x={200} y={203} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={ink}>버스(주소 · 데이터 · 제어 신호)</text>
    <Link x={68} top={212} bottom={238} />
    <Link x={200} top={212} bottom={238} />
    <Link x={332} top={212} bottom={238} />
    <Part x={10} y={238} w={116} h={44} title="입력 장치" sub="키보드 · 센서" />
    <Part x={142} y={238} w={116} h={44} title="출력 장치" sub="화면 · 스피커" />
    <Part x={274} y={238} w={116} h={44} title="보조기억장치" sub="SSD · 하드 디스크" />
  </DiagramFrame>
);
