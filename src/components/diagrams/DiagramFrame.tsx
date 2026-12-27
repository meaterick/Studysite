import type { ComponentProps } from "react";
import DiagramFigure from "@/components/DiagramFigure";
import { useTr } from "#i18n";

/**
 * 그림의 틀. 크게 보기 창을 여는 단추가 있어 브라우저에서도 실행되므로 따로 두고, 색과 크기 상수는 서버에서도 읽을 수 있게 여기에 둔다.
 * 그림의 문구는 그 그림을 그리는 쪽(서버나 실험 파일)에만 있으므로 제목과 설명은 넘기기 전에 번역한다.
 */
export default function DiagramFrame({ title, caption, ...props }: ComponentProps<typeof DiagramFigure>) {
  const tr = useTr();
  return <DiagramFigure title={tr(title)} caption={caption && tr(caption)} {...props} />;
}

/** 휴대폰에서도 옆으로 밀지 않고 보이도록 폭 330 안팎으로 그린 그림의 크기 */
export const NARROW = { minWidth: 240, maxWidth: 460 };

export const ink = "var(--text-primary)";
export const inkSecondary = "var(--text-secondary)";
export const inkMuted = "var(--text-muted)";
export const gridline = "var(--border-hairline)";
export const cardBg = "var(--surface-card)";
export const card2Bg = "var(--surface-card-2)";
export const colors = {
  blue: "var(--series-blue)",
  orange: "var(--series-orange)",
  aqua: "var(--series-aqua)",
  yellow: "var(--series-yellow)",
  magenta: "var(--series-magenta)",
  green: "var(--series-green)",
  violet: "var(--series-violet)",
  red: "var(--series-red)",
};
