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

// ─── RISC-V 명령어의 여섯 형식 ──────────────────────────────────────────────────

const RD = ["rd", 5, colors.orange] as const;
const RS1 = ["rs1", 5, colors.blue] as const;
const RS2 = ["rs2", 5, colors.aqua] as const;
const F3 = ["funct3", 3, colors.magenta] as const;
const OP = ["opcode", 7, colors.violet] as const;
/** 즉시값의 비트. 이름에는 비트 번호만 적는다. */
const imm = (name: string, width: number) => [name, width, colors.green] as const;

const FORMATS: [name: string, fields: (readonly [name: string, width: number, color: string])[]][] = [
  ["R", [["funct7", 7, colors.magenta], RS2, RS1, F3, RD, OP]],
  ["I", [imm("11:0", 12), RS1, F3, RD, OP]],
  ["S", [imm("11:5", 7), RS2, RS1, F3, imm("4:0", 5), OP]],
  ["B", [imm("12", 1), imm("10:5", 6), RS2, RS1, F3, imm("4:1", 4), imm("11", 1), OP]],
  ["U", [imm("31:12", 20), RD, OP]],
  ["J", [imm("20", 1), imm("10:1", 10), imm("11", 1), imm("19:12", 8), RD, OP]],
];

export const InstructionFormats = () => {
  const [left, bit, height] = [24, 12.2, 26];
  return (
    <DiagramFrame title="RISC-V 명령어의 여섯 가지 형식" viewBox={`0 0 420 ${26 + FORMATS.length * 33}`} minWidth={330} maxWidth={620} caption="초록색 칸은 즉시값이고, 칸의 숫자는 그 칸에 저장하는 즉시값의 비트 번호다. rs1, rs2, rd, funct3, opcode는 어느 형식에서나 같은 위치에 있다.">
      {[31, 25, 24, 20, 19, 15, 14, 12, 11, 7, 6, 0].map((n) => (
        <text key={n} x={left + (31.5 - n) * bit} y={14} textAnchor="middle" fontSize="8.5" fill={inkMuted}>{n}</text>
      ))}
      {FORMATS.map(([name, fields], row) => {
        const y = 21 + row * 33;
        return (
          <g key={name}>
            <text x={10} y={y + 17.5} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>{name}</text>
            {fields.map(([label, width, color], i) => {
              const x = left + fields.slice(0, i).reduce((sum, f) => sum + f[1], 0) * bit;
              return (
                <g key={label + i}>
                  <rect x={x} y={y} width={width * bit} height={height} fill={`color-mix(in srgb, ${color} 17%, ${cardBg})`} stroke={color} strokeWidth={1.1} />
                  <text x={x + (width * bit) / 2} y={y + 16.5} textAnchor="middle" fontSize={width === 1 ? 8.5 : 10} fontWeight="600" fill={ink}>{label}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </DiagramFrame>
  );
};
