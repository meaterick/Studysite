"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { HERO_ROW, TOWN_SPRITES, VILLAGER_FRAMES, VILLAGER_ROWS, type VillagerFrame } from "@/lib/companion/town";

/** 콩 주민이 하는 일(그림 시트의 동작 칸을 이어 붙여 움직인다) */
export type VillagerMood = "idle" | "walk" | "carry" | "work" | "cheer" | "sleep" | "sit";

/** 동작마다 보여 줄 칸과 시간(ms). 첫 칸은 움직임 줄이기 설정에서 멈춰 보여 줄 대표 칸이다 */
const SEQUENCES: Record<VillagerMood, ReadonlyArray<readonly [VillagerFrame, number]>> = {
  idle: [
    ["idle", 1700],
    ["blink", 140],
    ["idle", 1300],
    ["blink", 140],
  ],
  walk: [
    ["walk-a", 160],
    ["walk-b", 160],
  ],
  carry: [
    ["carry-a", 160],
    ["carry-b", 160],
  ],
  work: [
    ["work-a", 240],
    ["work-b", 240],
  ],
  cheer: [
    ["cheer", 190],
    ["idle", 150],
  ],
  sleep: [["sleep", 1000]],
  sit: [
    ["sit", 2200],
    ["sleep", 600],
  ],
};

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 콩 주민 한 명(9×12 도트)을 정수 배율로 선명하게 그린다. 기본은 야생의 콩이(맨몸). 시대별 옷차림은 row={heroRow(era)}.
 * label을 비우면 장식으로 보고 보조 기술에서 숨긴다.
 */
export default function VillagerSprite({
  mood = "idle",
  row = HERO_ROW,
  scale = 2,
  label,
  className = "",
}: {
  mood?: VillagerMood;
  /** 그림 시트의 줄(콩 종류나 콩이의 옷차림). 기본은 야생의 콩이 */
  row?: number;
  scale?: number;
  label?: string;
  className?: string;
}) {
  const [step, setStep] = useState(0);
  const seq = SEQUENCES[mood];
  const [frame, ms] = seq[step % seq.length];

  useEffect(() => {
    if (seq.length < 2 || prefersReducedMotion()) return;
    const id = window.setTimeout(() => setStep((n) => n + 1), ms);
    return () => window.clearTimeout(id);
  }, [seq, ms, step]);

  const sp = TOWN_SPRITES.villagers;
  const style: CSSProperties = {
    width: sp.w * scale,
    height: sp.h * scale,
    backgroundImage: `url(${sp.url})`,
    backgroundSize: `${sp.w * sp.frames * scale}px ${sp.h * VILLAGER_ROWS * scale}px`,
    backgroundPosition: `${-VILLAGER_FRAMES.indexOf(frame) * sp.w * scale}px ${-row * sp.h * scale}px`,
  };
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`villager-sprite ${className}`}
      style={style}
    />
  );
}
