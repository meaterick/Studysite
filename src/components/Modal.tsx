"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useKeyboardInset } from "./useKeyboardInset";

/**
 * 화면 위에 뜨는 창. <dialog>의 showModal()을 쓰므로 어떤 부모 안에 두어도(머리글처럼 backdrop-filter가 있는 곳에서도) 화면 전체를 덮고,
 * 초점 가두기, Esc 닫기, 뒤 화면 막기를 브라우저가 맡는다. 바깥을 누르면 닫힌다.
 *
 * 모양은 globals.css의 .modal이 정한다. 휴대폰에서 sheet는 아래에서 올라오는 판, full은 화면 전체이고, 넓은 화면에서는 둘 다 가운데 뜨는 창이다.
 */
export default function Modal({
  open,
  onClose,
  label,
  labelledBy,
  variant = "sheet",
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  label?: string;
  labelledBy?: string;
  variant?: "sheet" | "full";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useKeyboardInset(open);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={`modal modal-${variant} ${className}`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && children}
    </dialog>
  );
}
