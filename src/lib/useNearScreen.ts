"use client";

import { useEffect, useState, type RefObject } from "react";

/** 요소가 화면 근처에 한 번이라도 왔는가. 무거운 편집기와 실행 환경을 그때 준비한다. */
export function useNearScreen(ref: RefObject<HTMLElement | null>, margin = "400px"): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near, margin]);
  return near;
}
