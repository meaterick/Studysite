"use client";

import { useState } from "react";
import DiagramFrame, { colors, ink, inkSecondary, inkMuted, card2Bg } from "./DiagramFrame";
import { pressable } from "./controls";
import { ArrowDefs, Arrow, Box, Label } from "./primitives";

const TOKENS = ["고양이가", "생선을", "맛있게", "먹었다"];

// 토큰 4개짜리 예시의 attention 가중치(각 행의 합=1). "생선을" 행은
// self-attention 레슨 본문의 숫자 예제(q=[1,1,0,1], dk=4)를 softmax로 계산한 값과 같고,
// 나머지 행은 Query를 바꾸면 가중치가 달라지는 것을 보이도록 정한 예시 값이다.
const WEIGHTS = [
  [0.62, 0.13, 0.05, 0.2],
  [0.19, 0.51, 0.11, 0.19],
  [0.05, 0.15, 0.4, 0.4],
  [0.08, 0.6, 0.12, 0.2],
];

export default function InteractiveAttention() {
  const [query, setQuery] = useState(3);
  const tokX = [80, 220, 360, 500];
  const tokY = 40;
  const weights = WEIGHTS[query];

  return (
    <DiagramFrame
      title="Self-Attention: Query가 Key들과의 유사도로 Value를 가중합"
      viewBox="0 0 620 300"
      interactive
      phoneText={1.35}
      caption={`토큰을 선택하면 Query가 바뀐다. 현재 Query는 "${TOKENS[query]}"이다. 화살표가 굵을수록 그 토큰의 가중치가 크다. 실제 Transformer에서는 이 가중치를 softmax(Q·Kᵀ/√dk)로 계산한다.`}
    >
      <ArrowDefs />
      {TOKENS.map((t, i) => (
        <g key={i} {...pressable(`Query로 선택: ${t}`, () => setQuery(i), i === query)}>
          {/* 줄여 그린 휴대폰에서도 손끝으로 누를 수 있게 누르는 자리를 넓힌다. */}
          <rect x={tokX[i] - 66} y={0} width={132} height={tokY + 66} fill="transparent" />
          <Box
            x={tokX[i] - 44}
            y={tokY}
            w={88}
            h={38}
            label={t}
            fill={i === query ? colors.violet : card2Bg}
            labelColor={i === query ? "#fff" : ink}
          />
          <Label x={tokX[i]} y={tokY + 56} text={i === query ? "Query (선택해 변경)" : "Key / Value"} color={i === query ? colors.violet : inkSecondary} size={10} />
        </g>
      ))}
      {TOKENS.map((_, i) => (
        <Arrow
          key={i}
          x1={tokX[query]}
          y1={tokY + 38 + 18}
          x2={tokX[i]}
          y2={170}
          color={colors.orange}
          strokeWidth={0.6 + weights[i] * 4}
        />
      ))}
      {TOKENS.map((_, i) => (
        <Label key={i} x={(tokX[query] + tokX[i]) / 2} y={170 - 8} text={`${(weights[i] * 100).toFixed(0)}%`} color={colors.orange} weight={700} size={11} />
      ))}
      <Box x={tokX[1] + (tokX[2] - tokX[1]) / 2 - 70} y={210} w={140} h={44} label="출력" sub="Σ 가중치 × Value" fill={colors.blue} labelColor="#fff" subColor="#eaf2fd" />
      <Label x={310} y={280} text="softmax(Q·Kᵀ / √dk) · V" color={inkMuted} size={11} />
    </DiagramFrame>
  );
}
