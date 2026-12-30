"use client";

import { useEffect, useState } from "react";
import { HERO_FRAMES, HERO_RATIO, type HeroFrame } from "./heroFrames";

/** 콩이가 하는 일. glad는 몇 번 뛰고 잠시 쉬기를 되풀이한다 */
export type HeroMood = "idle" | "walk" | "read" | "cheer" | "glad" | "sleep";

const HOP: ReadonlyArray<readonly [HeroFrame, number]> = [
  ["cheer-1", 170],
  ["cheer-2", 210],
];

/** 동작마다 보여 줄 칸과 시간(ms). 첫 칸은 움직임 줄이기 설정에서 멈춰 보여 줄 대표 칸이다 */
const SEQUENCES: Record<HeroMood, ReadonlyArray<readonly [HeroFrame, number]>> = {
  idle: [
    ["idle", 2300],
    ["blink", 130],
    ["idle", 1500],
    ["blink", 130],
  ],
  walk: [
    ["walk-1", 130],
    ["walk-2", 110],
    ["walk-3", 130],
    ["walk-4", 110],
  ],
  read: [
    ["read-1", 2400],
    ["read-2", 180],
  ],
  cheer: HOP,
  glad: [...HOP, ...HOP, ["idle", 2600], ["blink", 130], ["idle", 1700]],
  sleep: [
    ["sleep-1", 1300],
    ["sleep-2", 1300],
  ],
};

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 마을 밖(홈·레슨)에 나온 콩이. 마을의 3D 모형을 미리 찍어 둔 그림(scripts/town/render.mjs)을 이어 붙여 움직인다.
 * 시대(era)마다 옷차림이 다르다. 이름은 옆 글자로 읽히므로 장식으로 숨긴다.
 */
export default function HeroSprite({ mood = "idle", era = 1, size = 48, className = "" }: { mood?: HeroMood; era?: number; size?: number; className?: string }) {
  const [step, setStep] = useState(0);
  const seq = SEQUENCES[mood];
  const [frame, ms] = seq[step % seq.length];

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = window.setTimeout(() => setStep((n) => n + 1), ms);
    return () => window.clearTimeout(id);
  }, [ms, step]);

  return (
    <span
      aria-hidden="true"
      className={`hero-sprite ${className}`}
      style={{
        width: Math.round(size * HERO_RATIO),
        height: size,
        backgroundImage: `url(/sprites/hero/era-${era}.webp)`,
        backgroundSize: `${HERO_FRAMES.length * 100}% 100%`,
        backgroundPosition: `${(HERO_FRAMES.indexOf(frame) / (HERO_FRAMES.length - 1)) * 100}% 0`,
      }}
    />
  );
}
