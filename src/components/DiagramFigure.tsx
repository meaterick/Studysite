"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import Icon from "./Icon";
import Modal from "./Modal";

/** 이 폭까지는 휴대폰 화면에 맞춰 줄인다. 더 넓은 그림은 줄이면 글자를 읽을 수 없으므로 원래 크기로 두고 옆으로 넘겨 본다. */
const FITS_PHONE = 470;
/** 휴대폰 화면에 맞춰 줄인 그림은 이 폭으로 그린 그림과 글자 크기가 같아지도록 글자만 키운다. */
const PHONE_TEXT_WIDTH = 400;
/** 글자를 이보다 더 키우면 그림의 선이나 옆 글자와 겹친다. */
const MAX_PHONE_TEXT = 1.5;

/**
 * 본문 그림의 틀(diagrams/DiagramFrame.tsx로 가져다 쓴다). 휴대폰에서 넓은 그림은 옆으로 넘겨 보거나, 단추를 눌러
 * 가로로 돌린 화면에서 한눈에 본다. 조작하는 그림은 값을 바꾼 결과가 바로 보이도록 언제나 화면 폭에 맞춘다.
 */
export default function DiagramFigure({
  title,
  caption,
  children,
  viewBox,
  minWidth = 480,
  maxWidth,
  controls,
  interactive = false,
  phoneText,
}: {
  title: string;
  caption?: string;
  children: ReactNode;
  viewBox: string;
  minWidth?: number;
  /** 휴대폰에 맞춰 좁게 그린 그림이 넓은 화면에서 지나치게 커지지 않게 한다. 그림은 가운데에 놓인다. */
  maxWidth?: number;
  /** 슬라이더·버튼 등 SVG 밖에 놓이는 조작 UI. 있으면 헤더 아래에 렌더링됩니다. */
  controls?: ReactNode;
  /** true면 헤더에 "직접 조작해 보십시오" 배지를 붙여 인터랙티브 다이어그램임을 알립니다. */
  interactive?: boolean;
  /** 화면 폭에 맞춰 줄인 그림에서 글자를 키우는 배율. 기본값으로 글자가 겹치는 그림에서만 정한다. */
  phoneText?: number;
}) {
  const [open, setOpen] = useState(false);
  const headingId = useId();
  const [, , width, height] = viewBox.trim().split(/[\s,]+/).map(Number);
  const fits = interactive || width <= FITS_PHONE;
  const size = {
    maxWidth,
    "--min": `${minWidth}px`,
    "--phone": fits ? "0px" : `${width}px`,
    "--text": phoneText ?? Math.min(MAX_PHONE_TEXT, Math.max(1, width / PHONE_TEXT_WIDTH)),
  } as CSSProperties;
  const zoomable = width > PHONE_TEXT_WIDTH;

  return (
    <figure className={`diagram-frame not-prose bleed my-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-card ${controls ? "diagram-live" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5 max-sm:flex-nowrap max-sm:pr-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted max-sm:hidden">그림 · Diagram</p>
          <h4 className="text-sm font-semibold text-ink">{title}</h4>
        </div>
        {interactive && (
          <span className="shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-white max-sm:hidden" style={{ background: "var(--series-blue)" }}>
            직접 조작해 보십시오 ↓
          </span>
        )}
        {zoomable && (
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="btn btn-ghost btn-code -my-1 shrink-0 gap-1.5 text-ink-secondary sm:hidden">
            <Icon name="expand" size={14} />
            크게 보기
          </button>
        )}
      </div>
      {controls && <div className="diagram-controls border-b border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-4 py-3">{controls}</div>}
      <div className={`p-4 max-sm:px-2 max-sm:py-3 ${controls ? "diagram-stage" : "scroll-x"}`}>
        <svg
          viewBox={viewBox}
          style={size}
          className={`w-full min-w-[var(--phone)] sm:min-w-[var(--min)] ${fits ? "diagram-fit" : ""} ${maxWidth ? "mx-auto block" : ""}`}
          role="img"
          aria-label={title}
        >
          {children}
        </svg>
      </div>
      {caption && <figcaption className="border-t border-[var(--border-hairline)] px-4 py-2.5 text-xs text-ink-secondary">{caption}</figcaption>}

      {zoomable && (
        <Modal open={open} onClose={() => setOpen(false)} labelledBy={headingId} variant="full">
          {/* 세로로 든 휴대폰에서는 넓은 그림을 옆으로 돌려 화면의 긴 쪽을 다 쓴다. */}
          <div className="diagram-zoom" data-turn={width > height * 1.1 || undefined}>
            <div className="flex items-center justify-between gap-3 pl-4 pr-1">
              <p id={headingId} className="min-w-0 truncate text-sm font-semibold text-ink">
                {title}
              </p>
              <button type="button" onClick={() => setOpen(false)} aria-label="닫기" className="icon-btn shrink-0">
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="min-h-0 flex-1 px-3 pb-3">
              <svg viewBox={viewBox} className="block h-full w-full" role="img" aria-label={title}>
                {children}
              </svg>
            </div>
          </div>
        </Modal>
      )}
    </figure>
  );
}
