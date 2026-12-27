"use client";

import { useEffect, useRef, type RefObject } from "react";

/** 실제로 넘길 수 있는 가장 가까운 칸. 없으면 페이지 전체를 넘긴다. */
function scrollPane(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  }
  return null;
}

/**
 * 결과가 보이는 데까지만 화면을 아래로 넘긴다. 단추는 코드 위에, 결과는 코드 아래에 있어 코드가 길면
 * 눌러도 달라진 것이 보이지 않기 때문이다. 이미 보이거나, 기다리는 동안 다른 곳으로 옮겨 갔으면 움직이지 않는다.
 * @param card 단추와 결과를 함께 담은 칸
 */
export function revealBelow(result: HTMLElement | null, card: HTMLElement | null): void {
  if (!result || !card) return;
  const at = result.getBoundingClientRect(), box = card.getBoundingClientRect();
  if (box.bottom < 0 || box.top > window.innerHeight) return;
  const pane = scrollPane(result), view = pane?.getBoundingClientRect();
  // 좁은 화면에서는 위아래에 붙어 있는 줄이 가리는 만큼을 뺀다(globals.css의 scroll-padding).
  const covered = getComputedStyle(document.documentElement);
  const bottom = view?.bottom ?? window.innerHeight - (parseFloat(covered.scrollPaddingBottom) || 0);
  if (at.bottom <= bottom) return;
  // 결과가 화면보다 길면 첫 줄부터 보인다. 페이지 위쪽은 머리글이 가리므로 그만큼 띄운다.
  const top = view ? view.top + 16 : parseFloat(covered.scrollPaddingTop) || 160;
  const by = Math.min(at.bottom + 24 - bottom, at.top - top);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (by > 0) (pane ?? window).scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
}

/** 실행이나 채점이 끝나면 결과를 보여 준다. 돌려주는 ref를 결과를 담은 요소에 단다. */
export function useRevealWhenDone<T extends HTMLElement>(running: boolean, card: RefObject<HTMLElement | null>): RefObject<T | null> {
  const result = useRef<T>(null);
  const started = useRef(false);
  useEffect(() => {
    if (!running && started.current) revealBelow(result.current, card.current);
    started.current = running;
  }, [running, card]);
  return result;
}
