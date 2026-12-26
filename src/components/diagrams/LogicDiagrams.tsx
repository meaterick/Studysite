import DiagramFrame, { NARROW, card2Bg, cardBg, colors, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { bitsOf, signedValue } from "./logicSimulations";

// ─── 4비트 2의 보수의 값 ─────────────────────────────────────────────────────

export function TwosComplementWheelDiagram() {
  const cx = 170;
  const cy = 172;
  return (
    <DiagramFrame
      title="4비트 비트열을 읽는 두 가지 방법"
      viewBox="0 0 340 344"
      {...NARROW}
      caption="원의 바깥쪽 글자는 비트열, 안쪽 수는 2의 보수로 읽은 값이다. 시계 방향으로 한 칸 이동하면 비트열에 1을 더한 것이다. 빨간 선에서 7 다음이 −8로 바뀌는데, 이 경계를 넘는 계산의 결과는 4비트로 나타낼 수 없다."
    >
      <circle cx={cx} cy={cy} r={104} fill="none" stroke={inkMuted} strokeWidth="1.2" />
      {Array.from({ length: 16 }, (_, i) => {
        const angle = ((i + 0.5) / 16) * 2 * Math.PI - Math.PI / 2;
        const at = (r: number) => [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
        const [bx, by] = at(104);
        const [tx, ty] = at(137);
        const [vx, vy] = at(77);
        const value = signedValue(bitsOf(i, 4));
        const color = value < 0 ? colors.orange : colors.blue;
        return (
          <g key={i}>
            <circle cx={bx} cy={by} r={6} fill={color} />
            <text x={tx} y={ty + 4} textAnchor="middle" fontSize="12" fontFamily={mono} fill={inkSecondary}>{bitsOf(i, 4).join("")}</text>
            <text x={vx} y={vy + 5} textAnchor="middle" fontSize="13.5" fontWeight="700" fontFamily={mono} fill={color}>{value < 0 ? `−${-value}` : value}</text>
          </g>
        );
      })}
      <line x1={cx} y1={cy + 60} x2={cx} y2={cy + 156} stroke={colors.red} strokeWidth="2" strokeDasharray="5 4" />
      <rect x={cx - 47} y={cy - 26} width={94} height={52} rx={8} fill={card2Bg} stroke={cardBg} />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.blue}>0 이상: 8개</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.orange}>음수: 8개</text>
    </DiagramFrame>
  );
}
