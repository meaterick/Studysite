import DiagramFrame, { colors, ink, inkSecondary, inkMuted, gridline, card2Bg, cardBg } from "./DiagramFrame";
import { Axes, Markers, Arr, Lines, linear, linePath, sample, mono } from "./chart";

export function IfElifFlowDiagram() {
  const P = "ief";
  return (
    <DiagramFrame
      title="독립된 if 두 개 vs 연결된 if / elif (x = 92일 때)"
      viewBox="0 0 680 264"
      caption="왼쪽(if + if)은 첫 조건이 참이어도 두 번째 if를 다시 검사하므로 두 블록이 모두 실행된다. 오른쪽(if + elif)은 첫 조건이 참이면 아래 elif 분기를 건너뛰어 하나만 실행한다."
    >
      <Markers prefix={P} colors={{ ink: inkSecondary, blue: colors.blue, orange: colors.orange, green: colors.green }} />
      {/* Left panel: if + if */}
      <rect x="14" y="12" width="318" height="240" rx="10" fill={cardBg} stroke={gridline} />
      <text x="173" y="34" textAnchor="middle" fontSize="12" fontWeight="700" fill={colors.orange}>
        독립된 if + if (모두 검사)
      </text>
      <rect x="52" y="48" width="124" height="32" rx="6" fill={card2Bg} stroke={colors.orange} strokeWidth="1.6" />
      <text x="114" y="68" textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={ink}>if x &gt;= 90:</text>
      <Arr x1={176} y1={64} x2={214} y2={64} color={colors.orange} marker={`${P}-orange`} width={1.8} />
      <rect x="218" y="48" width="96" height="32" rx="6" fill={colors.orange} fillOpacity="0.16" stroke={colors.orange} />
      <text x="266" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>실행됨 (A)</text>

      <Arr x1={114} y1={80} x2={114} y2={116} color={inkSecondary} marker={`${P}-ink`} width={1.6} />
      <text x="122" y="102" fontSize="9.5" fill={inkMuted}>다음 if도 검사</text>

      <rect x="52" y="120" width="124" height="32" rx="6" fill={card2Bg} stroke={colors.orange} strokeWidth="1.6" />
      <text x="114" y="140" textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={ink}>if x &gt;= 80:</text>
      <Arr x1={176} y1={136} x2={214} y2={136} color={colors.orange} marker={`${P}-orange`} width={1.8} />
      <rect x="218" y="120" width="96" height="32" rx="6" fill={colors.orange} fillOpacity="0.16" stroke={colors.orange} />
      <text x="266" y="140" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.orange}>또 실행됨 (B)</text>

      <rect x="34" y="176" width="278" height="60" rx="7" fill={card2Bg} stroke={gridline} />
      <Lines x={173} y={197} lines={["결과: A와 B가 둘 다 실행된다", "(최종 grade = 'B'로 덮어씌워지는 실수)"]} size={10.5} color={inkSecondary} />

      {/* Right panel: if + elif */}
      <rect x="348" y="12" width="318" height="240" rx="10" fill={cardBg} stroke={gridline} />
      <text x="507" y="34" textAnchor="middle" fontSize="12" fontWeight="700" fill={colors.green}>
        연결된 if + elif (하나만 실행)
      </text>
      <rect x="386" y="48" width="124" height="32" rx="6" fill={card2Bg} stroke={colors.green} strokeWidth="1.6" />
      <text x="448" y="68" textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={ink}>if x &gt;= 90:</text>
      <Arr x1={510} y1={64} x2={548} y2={64} color={colors.green} marker={`${P}-green`} width={1.8} />
      <rect x="552" y="48" width="96" height="32" rx="6" fill={colors.green} fillOpacity="0.16" stroke={colors.green} />
      <text x="600" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.green}>실행됨 (A)</text>

      <line x1="448" y1="80" x2="448" y2="116" stroke={gridline} strokeWidth="1.4" strokeDasharray="4 3" />
      <text x="456" y="102" fontSize="9.5" fill={inkMuted}>참이면 건너뜀</text>

      <rect x="386" y="120" width="124" height="32" rx="6" fill={card2Bg} stroke={gridline} strokeDasharray="4 3" />
      <text x="448" y="140" textAnchor="middle" fontSize="11" fontFamily={mono} fill={inkMuted}>elif x &gt;= 80:</text>
      <rect x="552" y="120" width="96" height="32" rx="6" fill={card2Bg} stroke={gridline} />
      <text x="600" y="140" textAnchor="middle" fontSize="10.5" fill={inkMuted}>실행 안 함</text>

      <rect x="368" y="176" width="278" height="60" rx="7" fill={card2Bg} stroke={colors.green} strokeOpacity="0.4" />
      <Lines x={507} y={197} lines={["결과: 첫 참 분기(A)만 실행 후 종료", "서로 배타적인 구간 분류에 사용한다"]} size={10.5} color={ink} />
    </DiagramFrame>
  );
}

export function LoopTraceTableDiagram() {
  const rows = [
    { step: "시작 전", x: "—", before: "0", op: "total = 0", after: "0" },
    { step: "1회차", x: "3", before: "0", op: "0 + 3", after: "3" },
    { step: "2회차", x: "5", before: "3", op: "3 + 5", after: "8" },
    { step: "3회차", x: "2", before: "8", op: "8 + 2", after: "10" },
  ];
  const cols = [76, 172, 286, 424, 570];
  return (
    <DiagramFrame
      title="for 반복문 상태 추적표: for x in [3, 5, 2]: total += x"
      viewBox="0 0 660 220"
      caption="반복문을 읽을 때는 매 회차마다 반복 변수 x와 누적 변수 total의 값이 어떻게 바뀌는지 표로 추적한다. 반복이 끝나면 total에 최종 합계 10이 남는다."
    >
      <rect x="20" y="16" width="620" height="34" rx="6" fill={colors.blue} fillOpacity="0.14" stroke={colors.blue} strokeOpacity="0.35" />
      {["단계", "현재 원소 x", "계산 전 total", "실행 식", "계산 후 total"].map((h, i) => (
        <text key={h} x={cols[i]} y="38" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={ink}>
          {h}
        </text>
      ))}
      {rows.map((r, idx) => {
        const y = 58 + idx * 36;
        const last = idx === rows.length - 1;
        return (
          <g key={r.step}>
            <rect x="20" y={y} width="620" height="32" rx="5" fill={last ? colors.green : card2Bg} fillOpacity={last ? 0.12 : 1} stroke={last ? colors.green : gridline} />
            <text x={cols[0]} y={y + 20} textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>{r.step}</text>
            <text x={cols[1]} y={y + 20} textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.blue}>{r.x}</text>
            <text x={cols[2]} y={y + 20} textAnchor="middle" fontSize="11.5" fontFamily={mono} fill={inkSecondary}>{r.before}</text>
            <text x={cols[3]} y={y + 20} textAnchor="middle" fontSize="11.5" fontFamily={mono} fill={ink}>{r.op}</text>
            <text x={cols[4]} y={y + 20} textAnchor="middle" fontSize="12" fontFamily={mono} fontWeight="800" fill={last ? colors.green : colors.orange}>{r.after}</text>
          </g>
        );
      })}
    </DiagramFrame>
  );
}

export function BigOGrowthDiagram() {
  const A = { left: 62, top: 24, width: 410, height: 176 };
  const sx = linear(1, 20, A.left, A.left + A.width);
  const sy = linear(0, 120, A.top + A.height, A.top);
  const curves = [
    { name: "O(1)", color: colors.green, fn: () => 2, endY: 2 },
    { name: "O(log n)", color: colors.aqua, fn: (n: number) => Math.log2(n) * 3, endY: Math.log2(20) * 3 },
    { name: "O(n)", color: colors.blue, fn: (n: number) => n, endY: 20 },
    { name: "O(n log n)", color: colors.orange, fn: (n: number) => n * Math.log2(n), endY: 20 * Math.log2(20) },
    { name: "O(n²)", color: colors.red, fn: (n: number) => Math.min(120, n * n), endY: 120 },
  ];
  return (
    <DiagramFrame
      title="입력 크기 n에 따른 대표 빅오(Big-O) 증가 속도 비교"
      viewBox="0 0 680 248"
      caption="입력 크기 n이 작을 때는 차이가 작아 보이지만, n이 커질수록 O(n²)는 가파르게 치솟는다. 반복문 안의 리스트 탐색(O(n²))을 집합 조회(O(n))로 바꾸면 큰 데이터에서 수백~수천 배 빨라진다."
    >
      <Axes {...A} sx={sx} sy={sy} xTicks={[1, 5, 10, 15, 20]} yTicks={[0, 40, 80, 120]} xLabel="입력 크기 n" yLabel="상대 연산 횟수" />
      {curves.map((c) => {
        const pts = sample(c.fn, 1, 20, 80)
          .filter(([, y]) => y <= 120)
          .map(([x, y]) => [sx(x), sy(y)] as [number, number]);
        return <path key={c.name} d={linePath(pts)} fill="none" stroke={c.color} strokeWidth="2.4" />;
      })}
      <rect x="492" y="28" width="172" height="168" rx="8" fill={card2Bg} stroke={gridline} />
      <text x="506" y="50" fontSize="11.5" fontWeight="700" fill={ink}>증가율 범례</text>
      {curves.slice().reverse().map((c, i) => (
        <g key={c.name}>
          <line x1="506" y1={72 + i * 24} x2="528" y2={72 + i * 24} stroke={c.color} strokeWidth="2.8" />
          <text x="536" y={76 + i * 24} fontSize="11.5" fontFamily={mono} fontWeight="700" fill={c.color}>{c.name}</text>
        </g>
      ))}
    </DiagramFrame>
  );
}

export function FunctionMachineCompositionDiagram() {
  const P = "fmc";
  return (
    <DiagramFrame
      title="합성함수 (g ∘ f)(x) = g(f(x)): 오른쪽 f를 먼저, 왼쪽 g를 나중에 적용"
      viewBox="0 0 680 186"
      caption="f(x) = x + 1, g(u) = 2u일 때 입력 x = 3을 먼저 f에 넣어 중간값 u = 4를 얻고, 그 결과를 g에 넣어 최종 출력 8을 얻는다. 반대로 (f ∘ g)(3)은 7로 순서가 바뀌면 결과도 달라진다."
    >
      <Markers prefix={P} colors={{ blue: colors.blue, orange: colors.orange, green: colors.green }} />
      <rect x="24" y="56" width="88" height="58" rx="8" fill={card2Bg} stroke={colors.blue} strokeWidth="1.8" />
      <Lines x={68} y={80} lines={["입력 x", "x = 3"]} size={12} weight={700} color={colors.blue} />

      <Arr x1={114} y1={85} x2={166} y2={85} color={colors.blue} marker={`${P}-blue`} width={2.2} />

      <rect x="172" y="46" width="136" height="78" rx="10" fill={colors.blue} fillOpacity="0.12" stroke={colors.blue} strokeWidth="2" />
      <Lines x={240} y={76} lines={["① 먼저 f 적용", "f(x) = x + 1"]} size={12} weight={700} color={ink} />

      <Arr x1={310} y1={85} x2={366} y2={85} color={colors.orange} marker={`${P}-orange`} width={2.2} />
      <text x="338" y="72" textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={colors.orange}>u = 4</text>

      <rect x="372" y="46" width="136" height="78" rx="10" fill={colors.orange} fillOpacity="0.12" stroke={colors.orange} strokeWidth="2" />
      <Lines x={440} y={76} lines={["② 그다음 g 적용", "g(u) = 2u"]} size={12} weight={700} color={ink} />

      <Arr x1={510} y1={85} x2={560} y2={85} color={colors.green} marker={`${P}-green`} width={2.2} />

      <rect x="566" y="56" width="90" height="58" rx="8" fill={colors.green} fillOpacity="0.14" stroke={colors.green} strokeWidth="1.8" />
      <Lines x={611} y={80} lines={["출력 g(f(x))", "8"]} size={12} weight={700} color={colors.green} />

      <text x="340" y="160" textAnchor="middle" fontSize="11.5" fill={inkSecondary}>
        신경망의 여러 층도 h(x) = f₃(f₂(f₁(x)))처럼 합성함수를 연쇄적으로 이어 붙인 구조다
      </text>
    </DiagramFrame>
  );
}

export function ExpLogMirrorDiagram() {
  const A = { left: 68, top: 24, width: 320, height: 210 };
  const sx = linear(-3, 5, A.left, A.left + A.width);
  const sy = linear(-3, 5, A.top + A.height, A.top);
  const expPts = sample((x) => Math.exp(x), -3, Math.log(5), 100).map(([x, y]) => [sx(x), sy(y)] as [number, number]);
  const logPts = sample((x) => Math.log(x), Math.exp(-3), 5, 100).map(([x, y]) => [sx(x), sy(y)] as [number, number]);
  return (
    <DiagramFrame
      title="지수함수 y = eˣ와 자연로그 y = ln x는 직선 y = x에 대해 대칭이다"
      viewBox="0 0 680 264"
      caption="지수함수는 (0, 1)을 지나며 항상 양수(y > 0)이고, 자연로그는 (1, 0)을 지나며 양수 입력(x > 0)에서만 정의된다. 두 함수는 서로 역함수 관계(ln(eˣ) = x, e^(ln x) = x)다."
    >
      <Axes {...A} sx={sx} sy={sy} xTicks={[-2, 0, 2, 4]} yTicks={[-2, 0, 2, 4]} xLabel="x" yLabel="y" />
      <line x1={sx(-3)} y1={sy(-3)} x2={sx(5)} y2={sy(5)} stroke={inkMuted} strokeWidth="1.5" strokeDasharray="5 4" />
      <path d={linePath(expPts)} fill="none" stroke={colors.blue} strokeWidth="2.6" />
      <path d={linePath(logPts)} fill="none" stroke={colors.orange} strokeWidth="2.6" />
      <circle cx={sx(0)} cy={sy(1)} r="5" fill={colors.blue} />
      <text x={sx(0) - 8} y={sy(1) - 8} textAnchor="end" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={colors.blue}>(0, 1)</text>
      <circle cx={sx(1)} cy={sy(0)} r="5" fill={colors.orange} />
      <text x={sx(1) + 8} y={sy(0) + 16} fontSize="10.5" fontFamily={mono} fontWeight="700" fill={colors.orange}>(1, 0)</text>

      <rect x="424" y="30" width="236" height="198" rx="10" fill={card2Bg} stroke={gridline} />
      <text x="440" y="56" fontSize="12" fontWeight="700" fill={colors.blue}>y = eˣ (지수함수)</text>
      <Lines x={440} y={76} lines={["• 정의역: 모든 실수 ℝ", "• 치역: y > 0 (항상 양수)", "• (0, 1) 통과, 빠르게 증가"]} size={10.5} anchor="start" />
      <text x="440" y="140" fontSize="12" fontWeight="700" fill={colors.orange}>y = ln x (자연로그)</text>
      <Lines x={440} y={160} lines={["• 정의역: x > 0 (0·음수 불가)", "• 치역: 모든 실수 ℝ", "• (1, 0) 통과, 곱셈을 덧셈으로"]} size={10.5} anchor="start" />
    </DiagramFrame>
  );
}

export function SigmaAnatomyDiagram() {
  const P = "sga";
  return (
    <DiagramFrame
      title="시그마(Σ) 기호 해부: 수식과 파이썬 for 반복문의 1:1 대응"
      viewBox="0 0 680 218"
      caption="아래쪽(i = 1)은 시작값, 위쪽(4)은 끝값(포함), 오른쪽(2i + 1)은 매 단계 더할 일반항이다. 파이썬의 sum(2 * i + 1 for i in range(1, 5))와 정확히 같다."
    >
      <Markers prefix={P} colors={{ blue: colors.blue, orange: colors.orange, green: colors.green }} />
      <rect x="20" y="18" width="350" height="182" rx="10" fill={cardBg} stroke={gridline} />
      <text x="150" y="122" textAnchor="middle" fontSize="58" fontWeight="700" fill={ink}>Σ</text>
      <text x="150" y="64" textAnchor="middle" fontSize="16" fontFamily={mono} fontWeight="800" fill={colors.orange}>4</text>
      <text x="150" y="148" textAnchor="middle" fontSize="15" fontFamily={mono} fontWeight="800" fill={colors.blue}>i = 1</text>
      <text x="242" y="114" textAnchor="middle" fontSize="22" fontFamily={mono} fontWeight="700" fill={colors.green}>(2i + 1)</text>

      <Arr x1={82} y1={58} x2={132} y2={58} color={colors.orange} marker={`${P}-orange`} width={1.6} />
      <text x="76" y="62" textAnchor="end" fontSize="10.5" fontWeight="700" fill={colors.orange}>끝값 (포함)</text>
      <Arr x1={82} y1={144} x2={116} y2={144} color={colors.blue} marker={`${P}-blue`} width={1.6} />
      <text x="76" y="148" textAnchor="end" fontSize="10.5" fontWeight="700" fill={colors.blue}>시작 인덱스</text>
      <Arr x1={242} y1={148} x2={242} y2={126} color={colors.green} marker={`${P}-green`} width={1.6} />
      <text x="242" y="166" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.green}>매 항의 식</text>
      <text x="195" y="190" textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={ink}>= 3 + 5 + 7 + 9 = 24</text>

      <rect x="392" y="18" width="268" height="182" rx="10" fill={card2Bg} stroke={gridline} />
      <text x="412" y="44" fontSize="12" fontWeight="700" fill={ink}>같은 계산의 파이썬 코드</text>
      <Lines
        x={412}
        y={74}
        lines={[
          "total = 0",
          "for i in range(1, 5):  # 1..4",
          "    total += 2 * i + 1",
          "print(total)  # 24",
        ]}
        size={11.5}
        anchor="start"
        color={ink}
      />
      <text x="412" y="178" fontSize="10.5" fontWeight="600" fill={colors.orange}>
        주의: range(1, 5)는 끝값 5를 제외해 4까지 센다
      </text>
    </DiagramFrame>
  );
}

export function TensorAxesShapesDiagram() {
  const cell = (x: number, y: number, w: number, h: number, label: string, color: string) => (
    <g key={`${x}-${y}-${label}`}>
      <rect x={x} y={y} width={w} height={h} rx="4" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="1.4" />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={ink}>{label}</text>
    </g>
  );
  return (
    <DiagramFrame
      title="스칼라(0D) → 벡터(1D) → 행렬(2D) → 텐서(3D)와 shape 표기"
      viewBox="0 0 680 210"
      caption="배열의 축(axis) 개수가 차원(ndim)이며, 각 축의 길이를 튜플로 적은 것이 shape다. 2D 행렬은 (행 수, 열 수), 3D 텐서는 (배치/깊이, 행, 열) 순으로 읽는다."
    >
      {/* 0D */}
      <text x="66" y="28" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>0D 스칼라</text>
      <text x="66" y="45" textAnchor="middle" fontSize="10.5" fontFamily={mono} fill={inkSecondary}>shape ()</text>
      {cell(44, 82, 44, 34, "7", colors.green)}

      {/* 1D */}
      <text x="206" y="28" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>1D 벡터</text>
      <text x="206" y="45" textAnchor="middle" fontSize="10.5" fontFamily={mono} fill={inkSecondary}>shape (3,)</text>
      {[1, 4, 2].map((v, i) => cell(148 + i * 40, 82, 36, 34, String(v), colors.blue))}
      <text x="206" y="136" textAnchor="middle" fontSize="10" fill={colors.blue}>axis 0 (길이 3) →</text>

      {/* 2D */}
      <text x="386" y="28" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>2D 행렬</text>
      <text x="386" y="45" textAnchor="middle" fontSize="10.5" fontFamily={mono} fill={inkSecondary}>shape (2, 3)</text>
      {[[1, 2, 3], [4, 5, 6]].map((row, r) =>
        row.map((v, c) => cell(328 + c * 40, 68 + r * 38, 36, 34, String(v), colors.orange)),
      )}
      <text x="386" y="160" textAnchor="middle" fontSize="10" fill={colors.orange}>axis 1 (열 3) →</text>
      <text x="318" y="106" textAnchor="end" fontSize="9.5" fill={colors.orange}>axis 0↓</text>

      {/* 3D */}
      <text x="576" y="28" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>3D 텐서</text>
      <text x="576" y="45" textAnchor="middle" fontSize="10.5" fontFamily={mono} fill={inkSecondary}>shape (2, 2, 3)</text>
      {/* Back slice */}
      <rect x="526" y="58" width="116" height="72" rx="6" fill={colors.violet} fillOpacity="0.1" stroke={colors.violet} strokeDasharray="4 3" />
      {/* Front slice */}
      <rect x="510" y="76" width="116" height="72" rx="6" fill={cardBg} stroke={colors.violet} strokeWidth="1.8" />
      {[[1, 2, 3], [4, 5, 6]].map((row, r) =>
        row.map((v, c) => cell(516 + c * 36, 82 + r * 32, 32, 28, String(v), colors.violet)),
      )}
      <text x="576" y="172" textAnchor="middle" fontSize="10" fill={colors.violet}>2장의 (2, 3) 행렬을 겹침</text>
    </DiagramFrame>
  );
}

export function PmfPdfCdfCompareDiagram() {
  const L = { left: 52, top: 38, width: 256, height: 146 };
  const R = { left: 396, top: 38, width: 256, height: 146 };
  const lx = linear(0, 5, L.left, L.left + L.width);
  const ly = linear(0, 0.5, L.top + L.height, L.top);
  const rx = linear(-3, 3, R.left, R.left + R.width);
  const ry = linear(0, 0.5, R.top + R.height, R.top);
  const bars = [
    { k: 1, p: 0.15 },
    { k: 2, p: 0.35 },
    { k: 3, p: 0.3 },
    { k: 4, p: 0.2 },
  ];
  const pdf = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
  const curve = sample(pdf, -3, 3, 120).map(([x, y]) => [rx(x), ry(y)] as [number, number]);
  const shadePts = sample(pdf, -1, 1, 60).map(([x, y]) => [rx(x), ry(y)] as [number, number]);
  const shadeD = `M ${rx(-1)} ${ry(0)} ` + shadePts.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + ` L ${rx(1)} ${ry(0)} Z`;
  return (
    <DiagramFrame
      title="이산 확률질량함수(PMF) vs 연속 확률밀도함수(PDF)"
      viewBox="0 0 680 236"
      caption="왼쪽(PMF): 이산 확률변수는 각 막대의 높이 자체가 확률 P(X = k)이며 모든 막대 높이의 합이 1이다. 오른쪽(PDF): 연속 확률변수는 한 점의 확률이 0이고, 구간 [a, b] 아래의 넓이(적분)가 확률 P(a ≤ X ≤ b)이며 전체 넓이가 1이다."
    >
      <text x={L.left + L.width / 2} y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill={colors.blue}>
        이산 PMF: 막대 높이 = 확률
      </text>
      <Axes {...L} sx={lx} sy={ly} xTicks={[1, 2, 3, 4]} yTicks={[0, 0.2, 0.4]} xLabel="값 k" yLabel="P(X=k)" />
      {bars.map((b) => (
        <g key={b.k}>
          <rect x={lx(b.k) - 16} y={ly(b.p)} width="32" height={ly(0) - ly(b.p)} rx="4" fill={colors.blue} fillOpacity="0.72" />
          <text x={lx(b.k)} y={ly(b.p) - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill={ink}>{b.p}</text>
        </g>
      ))}

      <text x={R.left + R.width / 2} y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill={colors.orange}>
        연속 PDF: 구간 아래 넓이 = 확률
      </text>
      <Axes {...R} sx={rx} sy={ry} xTicks={[-2, -1, 0, 1, 2]} yTicks={[0, 0.2, 0.4]} xLabel="값 x" yLabel="밀도 f(x)" />
      <path d={shadeD} fill={colors.orange} fillOpacity="0.28" />
      <path d={linePath(curve)} fill="none" stroke={colors.orange} strokeWidth="2.4" />
      <text x={rx(0)} y={ry(0.16)} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={colors.orange}>
        P(-1 ≤ X ≤ 1) ≈ 0.68
      </text>
    </DiagramFrame>
  );
}
