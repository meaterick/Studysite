"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

// 좁은 화면에서 상단 네비게이션(커리큘럼/내 진도/피드백함/로그인 등)을
// 한 줄에 다 넣으면 넘치는 부분이 잘려 보이는 문제가 있었다 — 특히
// 오른쪽 정렬(justify-end) + 가로 스크롤 조합에서는 스크롤이 가능하다는
// 표시(스크롤바)조차 없어 사용자가 잘렸다고 느끼기 쉽다. 이 컴포넌트는
// 그 항목들을 작은 화면에서는 햄버거 버튼 뒤로 감춰, 어떤 화면 너비에서도
// 잘리지 않고 전부 접근 가능하게 한다.
export default function HeaderMobileMenu({ children }: { children: ReactNode }) {
  // 링크를 눌러 페이지가 바뀌면 메뉴가 닫힌 상태로 시작해야 한다 — pathname을
  // key로 줘서 경로가 바뀔 때마다 패널을 통째로 다시 마운트시키는 방식으로
  // 해결한다(effect 안에서 직접 setState하는 것보다 React가 권장하는 패턴).
  const pathname = usePathname();
  return <MobileMenuPanel key={pathname}>{children}</MobileMenuPanel>;
}

function MobileMenuPanel({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        className="icon-btn"
      >
        <Icon name={open ? "close" : "menu"} size={20} />
      </button>

      {open && (
        <div id="mobile-nav-panel" className="absolute right-0 top-full z-50 mt-3 w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-[var(--border-hairline)] bg-[var(--menu-bg,var(--surface-card))] p-2 shadow-[var(--shadow-raised)]">
          {children}
        </div>
      )}
    </div>
  );
}
