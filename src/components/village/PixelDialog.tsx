"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * 도트 패널 모양의 대화상자. 브라우저 기본 <dialog>(showModal)를 써서 초점 가두기·Esc 닫기·배경 클릭을
 * 그대로 얻는다. open이 바뀔 때만 열고 닫으며, 사용자가 Esc나 바깥을 눌러 닫으면 onClose로 알린다.
 */
export default function PixelDialog({
  id,
  title,
  open,
  onClose,
  children,
  footer,
}: {
  id: string;
  title: ReactNode;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={`${id}-title`}
      className="px-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="px-panel">
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-[var(--ink)] bg-[var(--paper-2)] px-3.5 py-2">
          <h2 id={`${id}-title`} className="text-[12px] sm:text-[24px] leading-tight">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="px-btn px-btn-sm" aria-label="닫기">
            ✕
          </button>
        </div>
        <div className="px-dialog-body">{children}</div>
        {footer && <div className="border-t-[3px] border-[var(--ink)] bg-[var(--paper-2)] px-3.5 py-2.5">{footer}</div>}
      </div>
    </dialog>
  );
}
