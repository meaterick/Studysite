"use client";

import { useEffect } from "react";

/** 주소 표시줄이 접히고 펴지는 것과 키보드를 가르는 높이(px) */
const KEYBOARD = 120;

let users = 0;
/** 이 화면 폭에서 본 가장 큰 높이. 키보드가 올라오면 문서 높이까지 줄이는 브라우저에서 비교할 기준이다. */
let tallest = { width: 0, height: 0 };

function update() {
  const view = window.visualViewport!;
  const root = document.documentElement;
  if (tallest.width !== window.innerWidth) tallest = { width: window.innerWidth, height: 0 };
  tallest.height = Math.max(tallest.height, view.height);
  // 두 손가락으로 확대한 동안에도 보이는 영역이 줄어들므로, 확대하지 않았을 때만 키보드로 본다.
  const zoomed = view.scale > 1.05;
  const covered = zoomed ? 0 : window.innerHeight - view.height - view.offsetTop;
  root.style.setProperty("--keyboard-inset", `${covered > 80 ? Math.round(covered) : 0}px`);
  root.toggleAttribute("data-keyboard", !zoomed && (covered > KEYBOARD || tallest.height - view.height > KEYBOARD));
}

/**
 * 휴대폰의 화면 키보드가 가린 높이를 <html>의 --keyboard-inset에 넣고(키보드가 없으면 0px), 올라와 있는 동안 data-keyboard를 붙인다.
 * 화면 키보드가 올라와도 브라우저는 고정 요소의 자리를 바꾸지 않으므로, 키보드 바로 위에 붙이거나 그 위까지만 쓸 요소가 이 값을 쓴다.
 */
export function useKeyboardInset(active = true) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return;
    if (users++ === 0) {
      view.addEventListener("resize", update);
      view.addEventListener("scroll", update);
    }
    update();
    return () => {
      if (--users > 0) return;
      view.removeEventListener("resize", update);
      view.removeEventListener("scroll", update);
      document.documentElement.style.removeProperty("--keyboard-inset");
      document.documentElement.removeAttribute("data-keyboard");
    };
  }, [active]);
}
