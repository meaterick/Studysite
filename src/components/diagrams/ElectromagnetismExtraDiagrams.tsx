import DiagramFrame, { card2Bg, cardBg, colors, gridline, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";

export function VoltageDividerDiagram() {
  return (
    <DiagramFrame
      title="직렬 저항 전압 분배기 (Voltage Divider)"
      viewBox="0 0 680 284"
      caption="무부하 상태에서는 두 저항 R₁과 R₂에 같은 전류 I가 흐른다. 출력 전압 V_out은 R₂에 걸리는 전압 강하이며 전체 저항 중 R₂가 차지하는 비율로 결정된다."
    >
      <defs>
        <marker id="em-vdiv-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
        <marker id="em-vdiv-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.blue} />
        </marker>
      </defs>

      {/* Left panel: Circuit schematic */}
      <rect x="14" y="14" width="320" height="256" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="174" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>
        전압 분배 회로도
      </text>

      {/* Top input node V_in */}
      <circle cx="136" cy="58" r="4.5" fill={colors.orange} />
      <text x="122" y="62" textAnchor="end" fontSize="12" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        V_in
      </text>
      <line x1="136" y1="62" x2="136" y2="84" stroke={ink} strokeWidth="2.2" />

      {/* Current arrow I along top wire */}
      <line x1="112" y1="68" x2="112" y2="96" stroke={colors.orange} strokeWidth="1.8" markerEnd="url(#em-vdiv-orange)" />
      <text x="104" y="86" textAnchor="end" fontSize="11" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        I
      </text>

      {/* Resistor R1 */}
      <rect x="122" y="84" width="28" height="52" rx="4" fill={card2Bg} stroke={colors.orange} strokeWidth="2" />
      <text x="160" y="106" fontSize="12" fontFamily={mono} fontWeight="700" fill={ink}>
        R₁
      </text>
      <text x="160" y="122" fontSize="10" fontFamily={mono} fill={inkSecondary}>
        V₁ = I · R₁
      </text>

      {/* Wire between R1 and R2 + V_out tap */}
      <line x1="136" y1="136" x2="136" y2="174" stroke={ink} strokeWidth="2.2" />
      <circle cx="136" cy="155" r="4.5" fill={colors.blue} />
      <line x1="136" y1="155" x2="236" y2="155" stroke={colors.blue} strokeWidth="2.2" markerEnd="url(#em-vdiv-blue)" />
      <rect x="242" y="140" width="76" height="30" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="1.8" />
      <text x="280" y="159" textAnchor="middle" fontSize="12" fontFamily={mono} fontWeight="700" fill={colors.blue}>
        V_out
      </text>

      {/* Resistor R2 */}
      <rect x="122" y="174" width="28" height="52" rx="4" fill={card2Bg} stroke={colors.blue} strokeWidth="2" />
      <text x="160" y="196" fontSize="12" fontFamily={mono} fontWeight="700" fill={ink}>
        R₂
      </text>
      <text x="160" y="212" fontSize="10" fontFamily={mono} fill={inkSecondary}>
        V₂ = V_out
      </text>

      {/* Wire to GND */}
      <line x1="136" y1="226" x2="136" y2="242" stroke={ink} strokeWidth="2.2" />
      <line x1="118" y1="242" x2="154" y2="242" stroke={ink} strokeWidth="2.2" />
      <line x1="124" y1="248" x2="148" y2="248" stroke={ink} strokeWidth="1.8" />
      <line x1="130" y1="254" x2="142" y2="254" stroke={ink} strokeWidth="1.4" />
      <text x="162" y="252" fontSize="11" fontFamily={mono} fontWeight="600" fill={inkMuted}>
        GND (0 V)
      </text>

      {/* V_out measurement bracket */}
      <line x1="280" y1="176" x2="280" y2="238" stroke={colors.blue} strokeWidth="1.2" strokeDasharray="4 3" />
      <line x1="158" y1="242" x2="280" y2="242" stroke={gridline} strokeWidth="1.2" strokeDasharray="3 3" />
      <text x="280" y="256" textAnchor="middle" fontSize="9.5" fill={inkMuted}>
        GND 기준 측정
      </text>

      {/* Right panel: Equations & worked example */}
      <rect x="352" y="14" width="314" height="256" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="509" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>
        분배 공식과 수치 확인
      </text>

      {/* Step 1: Total current */}
      <rect x="370" y="50" width="278" height="44" rx="7" fill={card2Bg} stroke={gridline} strokeWidth="1.2" />
      <text x="382" y="67" fontSize="10.5" fontWeight="600" fill={inkSecondary}>
        1. 직렬 전체 전류 (KVL + 옴의 법칙)
      </text>
      <text x="382" y="84" fontSize="12" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        I = V_in / (R₁ + R₂)
      </text>

      {/* Step 2: Output voltage formula */}
      <rect x="370" y="104" width="278" height="58" rx="7" fill={card2Bg} stroke={colors.blue} strokeWidth="1.8" />
      <text x="382" y="122" fontSize="10.5" fontWeight="600" fill={inkSecondary}>
        2. 출력 전압 (R₂ 양단의 전압 강하)
      </text>
      <text x="382" y="147" fontSize="13.5" fontFamily={mono} fontWeight="700" fill={colors.blue}>
        V_out = V_in × R₂ / (R₁ + R₂)
      </text>

      {/* Worked example */}
      <rect x="370" y="174" width="278" height="82" rx="7" fill={card2Bg} stroke={colors.aqua} strokeWidth="1.4" />
      <text x="382" y="193" fontSize="10.5" fontWeight="700" fill={colors.aqua}>
        예시: 5 V 센서 신호 → 3.3 V MCU 입력
      </text>
      <text x="382" y="212" fontSize="11" fontFamily={mono} fill={ink}>
        V_in = 5 V, R₁ = 1 kΩ, R₂ = 2 kΩ
      </text>
      <text x="382" y="229" fontSize="11" fontFamily={mono} fill={inkSecondary}>
        I = 5 / 3000 ≈ 1.67 mA
      </text>
      <text x="382" y="246" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={ink}>
        V_out = 5 × (2 / 3) ≈ 3.33 V
      </text>
    </DiagramFrame>
  );
}

export function LorentzMotorForceDiagram() {
  return (
    <DiagramFrame
      title="자기력의 직교 방향(오른손 법칙)과 직류 전동기 코일의 회전"
      viewBox="0 0 680 296"
      caption="왼쪽은 전류(또는 양전하 속도)와 자기장, 자기력의 세 방향이 서로 수직임을 보인다. 오른쪽은 N·S극 사이의 사각 코일 양변에 반대 방향의 전류가 흘러 크기가 같고 방향이 반대인 두 힘이 돌림힘(회전)을 만드는 원리다."
    >
      <defs>
        <marker id="em-lorentz-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.orange} />
        </marker>
        <marker id="em-lorentz-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.blue} />
        </marker>
        <marker id="em-lorentz-aqua" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.aqua} />
        </marker>
        <marker id="em-lorentz-violet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,1 L9,5 L0,9 z" fill={colors.violet} />
        </marker>
      </defs>

      {/* Left panel: 3D Orthogonal Axes (Right-hand rule) */}
      <rect x="14" y="14" width="302" height="268" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="165" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>
        직교하는 세 물리량 (오른손 법칙)
      </text>

      {/* Origin at (126, 152) */}
      {/* Right-angle markers */}
      <path d="M 126 134 L 144 134 L 144 152" fill="none" stroke={gridline} strokeWidth="1.3" />
      <path d="M 126 138 L 114 146 L 114 160" fill="none" stroke={gridline} strokeWidth="1.3" />

      {/* Force F axis (upward) */}
      <line x1="126" y1="152" x2="126" y2="58" stroke={colors.orange} strokeWidth="2.8" markerEnd="url(#em-lorentz-orange)" />
      <text x="136" y="70" fontSize="12" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        F (자기력 · 엄지)
      </text>

      {/* Magnetic field B axis (right) */}
      <line x1="126" y1="152" x2="262" y2="152" stroke={colors.aqua} strokeWidth="2.8" markerEnd="url(#em-lorentz-aqua)" />
      <text x="206" y="141" textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.aqua}>
        B (자기장 · 중지)
      </text>

      {/* Current I / qv axis (down-left perspective out of plane) */}
      <line x1="126" y1="152" x2="62" y2="196" stroke={colors.blue} strokeWidth="2.8" markerEnd="url(#em-lorentz-blue)" />
      <text x="26" y="182" fontSize="11" fontFamily={mono} fontWeight="700" fill={colors.blue}>
        I 또는 qv
      </text>
      <text x="26" y="196" fontSize="10" fill={inkSecondary}>
        (검지)
      </text>

      {/* Angle arc between I and B */}
      <path d="M 152 152 A 26 26 0 0 1 104 167" fill="none" stroke={inkMuted} strokeWidth="1.3" strokeDasharray="3 2" />
      <text x="148" y="175" fontSize="10.5" fontFamily={mono} fill={inkSecondary}>
        θ = 90°
      </text>

      {/* Origin dot */}
      <circle cx="126" cy="152" r="4" fill={ink} />

      {/* Formula boxes at bottom of left panel */}
      <rect x="28" y="212" width="274" height="58" rx="7" fill={card2Bg} stroke={gridline} strokeWidth="1.2" />
      <text x="40" y="233" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={ink}>
        도선 자기력: F = B · I · L · sin θ
      </text>
      <text x="40" y="255" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.blue}>
        로런츠 힘:  F = q · v · B · sin θ
      </text>

      {/* Right panel: DC Motor Coil Torque */}
      <rect x="332" y="14" width="334" height="268" rx="10" fill={cardBg} stroke={gridline} strokeWidth="1.4" />
      <text x="499" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={ink}>
        직류 전동기 코일의 돌림힘 (단면도)
      </text>

      {/* N pole (left magnet) */}
      <rect x="348" y="96" width="52" height="104" rx="6" fill={card2Bg} stroke={colors.red} strokeWidth="2" />
      <text x="374" y="155" textAnchor="middle" fontSize="18" fontWeight="800" fill={colors.red}>
        N
      </text>

      {/* S pole (right magnet) */}
      <rect x="598" y="96" width="52" height="104" rx="6" fill={card2Bg} stroke={colors.blue} strokeWidth="2" />
      <text x="624" y="155" textAnchor="middle" fontSize="18" fontWeight="800" fill={colors.blue}>
        S
      </text>

      {/* Magnetic field lines B: N -> S */}
      {[116, 148, 180].map((y) => (
        <line
          key={y}
          x1="406"
          y1={y}
          x2="590"
          y2={y}
          stroke={colors.aqua}
          strokeWidth="1.5"
          strokeDasharray="5 4"
          markerEnd="url(#em-lorentz-aqua)"
        />
      ))}
      <text x="499" y="109" textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={colors.aqua}>
        외부 자기장 B (N → S)
      </text>

      {/* Coil bar connecting left and right wire cross-sections */}
      <line x1="444" y1="148" x2="554" y2="148" stroke={ink} strokeWidth="3" />

      {/* Center rotation axle */}
      <circle cx="499" cy="148" r="5" fill={cardBg} stroke={ink} strokeWidth="2" />
      <text x="499" y="170" textAnchor="middle" fontSize="10" fill={inkMuted}>
        회전축
      </text>

      {/* Left wire: current INTO page (⊗), B to right -> F = I x B is DOWNWARD */}
      <circle cx="444" cy="148" r="12" fill={card2Bg} stroke={colors.blue} strokeWidth="2.2" />
      <line x1="438" y1="142" x2="450" y2="154" stroke={colors.blue} strokeWidth="2" />
      <line x1="450" y1="142" x2="438" y2="154" stroke={colors.blue} strokeWidth="2" />
      <line x1="444" y1="162" x2="444" y2="216" stroke={colors.orange} strokeWidth="2.6" markerEnd="url(#em-lorentz-orange)" />
      <text x="434" y="206" textAnchor="end" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        F↓
      </text>

      {/* Right wire: current OUT OF page (⊙), B to right -> F = I x B is UPWARD */}
      <circle cx="554" cy="148" r="12" fill={card2Bg} stroke={colors.blue} strokeWidth="2.2" />
      <circle cx="554" cy="148" r="3.6" fill={colors.blue} />
      <line x1="554" y1="134" x2="554" y2="80" stroke={colors.orange} strokeWidth="2.6" markerEnd="url(#em-lorentz-orange)" />
      <text x="564" y="96" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        F↑
      </text>

      {/* Curved torque arrow showing counter-clockwise rotation */}
      <path
        d="M 526 124 A 34 34 0 0 0 474 124"
        fill="none"
        stroke={colors.violet}
        strokeWidth="2.2"
        markerEnd="url(#em-lorentz-violet)"
      />
      <text x="499" y="76" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={colors.violet}>
        반시계 돌림힘 (τ)
      </text>

      {/* Legend at bottom of right panel */}
      <rect x="348" y="232" width="302" height="38" rx="7" fill={card2Bg} stroke={gridline} strokeWidth="1.2" />
      <text x="499" y="249" textAnchor="middle" fontSize="10.5" fill={ink}>
        ⊗ 화면 안으로 들어가는 전류 · ⊙ 화면 밖으로 나오는 전류
      </text>
      <text x="499" y="264" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>
        반 바퀴마다 정류자가 전류 방향을 반전시켜 같은 방향으로 계속 회전
      </text>
    </DiagramFrame>
  );
}
