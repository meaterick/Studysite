import DiagramFrame, { NARROW, card2Bg, cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { GROUP_COLORS, KarnaughMap } from "./KarnaughMap";
import { GATE_INFO, gateGeometry } from "./logicCircuits";
import { Expr, GateShape } from "./LogicCircuitView";
import { minimalCover, productText } from "./logicMinimize";
import { GATE_TYPES, bitsOf, signedValue, type GateType } from "./logicSimulations";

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

// ─── 게이트 기호 ─────────────────────────────────────────────────────────────

const SYMBOLS = GATE_TYPES as readonly Exclude<GateType, "BUF">[];

export function GateSymbolsDiagram() {
  return (
    <DiagramFrame
      title="논리 게이트의 기호"
      viewBox="0 0 350 292"
      {...NARROW}
      caption="왼쪽이 입력, 오른쪽이 출력이다. 출력에 있는 작은 원은 결과를 반대로 바꾼다는 표시다. XOR과 XNOR은 OR의 입력 쪽에 곡선을 하나 더 그린다."
    >
      {SYMBOLS.map((type, i) => {
        const x = 8 + (i % 2) * 176;
        const y = 34 + Math.floor(i / 2) * 74;
        const gate = { type, x: x + 22, y, inputs: type === "NOT" ? ["A"] : ["A", "B"] };
        const { pins, out } = gateGeometry(gate);
        return (
          <g key={type}>
            {pins.map((pin, k) => (
              <line key={k} x1={x} x2={pin.x} y1={pin.y} y2={pin.y} stroke={inkSecondary} strokeWidth={1.6} />
            ))}
            <line x1={out.x} x2={out.x + 20} y1={y} y2={y} stroke={inkSecondary} strokeWidth={1.6} />
            <GateShape gate={gate} />
            <text x={x + 96} y={y - 1} fontSize="14" fontWeight="700" fill={ink}>{type}</text>
            <text x={x + 96} y={y + 15} fontSize="10.5" fill={inkSecondary}>{GATE_INFO[type].korean}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

// ─── 카르노 맵 ───────────────────────────────────────────────────────────────

/** 본문에 넣는 카르노 맵. 묶음은 계산으로 구한다. */
function MapFigure({ title, names, ones, dontCares, caption }: { title: string; names: string[]; ones: number[]; dontCares?: number[]; caption: string }) {
  const n = names.length as 3 | 4;
  const terms = minimalCover(n, ones, dontCares);
  return (
    <figure className="not-prose bleed my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card">
      <div className="border-b border-[var(--border-hairline)] px-4 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted max-sm:hidden">그림 · Diagram</p>
        <h4 className="text-sm font-semibold text-ink">{title}</h4>
      </div>
      <div className="space-y-3 p-4">
        <KarnaughMap n={n} names={names} ones={ones} dontCares={dontCares} terms={terms} label={title} />
        <p className="text-center font-mono text-sm font-semibold text-ink">
          Y = {terms.map((t, i) => (
            <span key={i}>{i > 0 && " + "}<span style={{ color: GROUP_COLORS[i] }}><Expr text={productText(t, names)} /></span></span>
          ))}
        </p>
      </div>
      <figcaption className="border-t border-[var(--border-hairline)] px-4 py-2.5 text-xs text-ink-secondary">{caption}</figcaption>
    </figure>
  );
}

export const MajorityMapDiagram = () => (
  <MapFigure
    title="다수결 함수의 카르노 맵"
    names={["A", "B", "C"]}
    ones={[3, 5, 6, 7]}
    caption="테두리 하나가 곱항 하나다. 테두리와 같은 색으로 적은 항이 그 묶음에서 나온다. 7번 칸은 세 묶음에 모두 포함된다."
  />
);

export const DigitMapDiagram = () => (
  <MapFigure
    title="5 이상인 십진수 한 자리를 판정하는 카르노 맵"
    names={["A", "B", "C", "D"]}
    ones={[5, 6, 7, 8, 9]}
    dontCares={[10, 11, 12, 13, 14, 15]}
    caption="X는 입력되지 않는 10~15번의 무관항이다. X를 1로 보면 8번과 9번 칸을 아래 두 행 전체로 넓게 묶을 수 있다."
  />
);
