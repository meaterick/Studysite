"use client";

import { useEffect, useImperativeHandle, useRef, type RefObject } from "react";
import { TownWorld, type WorldEvents, type WorldView } from "./world";

/** 화면의 단추가 장면을 움직이는 손잡이. 장면이 준비되기 전에는 null이다 */
export type TownApi = Pick<TownWorld, "gather" | "confirm" | "cancel" | "centre" | "show" | "zoom" | "turn" | "frameAll" | "pokeFirst" | "shout"> & { focus: () => void };

export interface TownCanvasProps {
  view: WorldView;
  on: WorldEvents;
  api: RefObject<TownApi | null>;
  label: string;
  /** 이 기기에서 3D를 그릴 수 없다 */
  onFail: () => void;
}

const still = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * 3D 마을이 그려지는 곳. three.js와 모형은 마을 화면에서만 받도록 TownStage가 이 파일을 따로 불러온다.
 * React는 무엇을 그릴지(view)만 건네고, 그리기와 손가락 처리는 TownWorld가 한다.
 */
export default function TownCanvas({ view, on, api, label, onFail }: TownCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<TownWorld | null>(null);
  const latest = useRef(view);
  const events = useRef(on);
  const fail = useRef(onFail);

  useEffect(() => {
    latest.current = view;
    events.current = on;
    fail.current = onFail;
    world.current?.set(view);
  });

  useEffect(() => {
    // 불러오는 중이라는 글이 먼저 보이게 한 박자 쉬고 만든다
    let made: TownWorld | null = null;
    const id = window.setTimeout(() => {
      try {
        made = new TownWorld(host.current!, latest.current, events, still());
      } catch (error) {
        console.warn("3D 마을을 만들지 못했습니다.", error);
        fail.current();
        return;
      }
      world.current = made;
    }, 30);
    return () => {
      window.clearTimeout(id);
      world.current = null;
      made?.dispose();
    };
  }, []);

  useImperativeHandle(
    api,
    () => ({
      gather: (id) => world.current?.gather(id),
      confirm: (id) => world.current?.confirm(id),
      cancel: (id) => world.current?.cancel(id),
      centre: () => world.current?.centre() ?? { x: 0, z: 0 },
      show: (x, z) => world.current?.show(x, z),
      zoom: (k) => world.current?.zoom(k),
      turn: (by) => world.current?.turn(by),
      frameAll: () => world.current?.frameAll(),
      pokeFirst: () => world.current?.pokeFirst(),
      shout: (id, text) => world.current?.shout(id, text),
      focus: () => host.current?.focus({ preventScroll: true }),
    }),
    []
  );

  return (
    <div
      ref={host}
      role="application"
      tabIndex={0}
      aria-label={label}
      className="town-view"
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
        if (world.current?.key(e.key)) e.preventDefault();
      }}
    />
  );
}
