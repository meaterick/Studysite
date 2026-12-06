import DiagramFrame, { cardBg, colors, ink, inkSecondary } from "./DiagramFrame";
import { Axes, linear, linePath, sample } from "./chart";

export function AcWaveform() {
  const sx = linear(0, 40, 54, 424);
  const sy = linear(-10, 10, 180, 42);
  const wave = linePath(sample((ms) => 10 * Math.sin(2 * Math.PI * ms / 20), 0, 40).map(([ms, volts]) => [sx(ms), sy(volts)]));

  return (
    <DiagramFrame title="최댓값 10 V인 50 Hz 정현파" viewBox="0 0 448 221" minWidth={320} caption="두 마루는 5 ms와 25 ms에 놓인다. 가로축에서 두 마루 사이의 간격인 20 ms가 주기다.">
      <Axes left={54} top={42} width={370} height={138} sx={sx} sy={sy} xTicks={[0, 5, 10, 15, 20, 25, 30, 35, 40]} yTicks={[-10, 0, 10]} xLabel="시간 (ms)" yLabel="전압 (V)" />
      <path d={wave} fill="none" stroke={colors.blue} strokeWidth={2.6} />
      <path d={`M${sx(5)} 37 V23 H${sx(25)} V37`} fill="none" stroke={inkSecondary} />
      <text x={sx(15)} y={16} textAnchor="middle" fontSize={12} fill={inkSecondary}>주기 20 ms</text>
      {[5, 25].map((ms) => <circle key={ms} cx={sx(ms)} cy={sy(10)} r={4} fill={colors.blue} />)}
    </DiagramFrame>
  );
}

export function RcLowPassCircuit() {
  return (
    <DiagramFrame title="축전기 양단에서 출력 읽기" viewBox="0 0 420 185" minWidth={310} caption="저항 R과 축전기 C를 직렬로 연결한다. 위쪽 접점과 아래쪽 기준 노드 사이 전압이 출력이다.">
      <g fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d="M66 70 V46 H125 l8 -9 11 18 11 -18 11 18 11 -18 11 18 8 -9 H342" />
        <path d="M66 114 V144 H342 M251 46 V86 M251 108 V144 M233 86 H269 M233 108 H269" />
        <circle cx="66" cy="92" r="22" />
        <path d="M52 92 C56 82 61 82 66 92 S76 102 80 92" stroke={colors.blue} />
      </g>
      <g fill={ink}>
        <circle cx="251" cy="46" r="3.6" />
        <circle cx="251" cy="144" r="3.6" />
      </g>
      <path d="M342 50 V140" stroke={colors.orange} strokeWidth={1.8} strokeDasharray="4 4" />
      <circle cx="342" cy="46" r="4.5" fill={cardBg} stroke={colors.orange} strokeWidth={2} />
      <circle cx="342" cy="144" r="4.5" fill={cardBg} stroke={colors.orange} strokeWidth={2} />
      <g fontSize={14} fill={inkSecondary}>
        <text x="157" y="28">R</text>
        <text x="278" y="102">C</text>
        <text x="66" y="166" textAnchor="middle">입력</text>
        <text x="251" y="166" textAnchor="middle">기준 노드</text>
        <text x="356" y="99" fill={colors.orange}>출력</text>
      </g>
    </DiagramFrame>
  );
}

export function PlaneWaveDirections() {
  return (
    <DiagramFrame title="진공 평면파의 세 방향" viewBox="0 0 460 170" minWidth={310} caption="전기장이 위쪽(+y), 자기장이 종이 면에서 바깥쪽(+z)을 향하는 순간 파동은 오른쪽(+x)으로 진행한다.">
      <path d="M124 119 H398 M387 111 L398 119 L387 127" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M124 119 V34 M116 45 L124 34 L132 45" fill="none" stroke={colors.blue} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="124" cy="119" r="14" fill={cardBg} stroke={colors.orange} strokeWidth={2.6} />
      <circle cx="124" cy="119" r="4.5" fill={colors.orange} />
      <text x="124" y="21" textAnchor="middle" fontSize="14" fill={colors.blue}>전기장 E · +y</text>
      <text x="393" y="101" textAnchor="end" fontSize="14" fill={inkSecondary}>진행 방향 · +x</text>
      <text x="124" y="154" textAnchor="middle" fontSize="14" fill={colors.orange}>자기장 B · +z</text>
    </DiagramFrame>
  );
}
