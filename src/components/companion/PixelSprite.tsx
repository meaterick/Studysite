"use client";

import { useEffect, useState } from "react";
import { SPRITE_SHEET, type CompanionMood } from "@/lib/companion/catalog";

/**
 * 표정별 프레임 순서와 각 프레임을 보여 줄 시간(ms).
 * 시트의 프레임 뜻은 scripts/sprites/generate-sprites.py를 따른다.
 * - idle: 0 기본 → 1 쉬기 → 2 살짝 들썩(새싹이 살랑, 씨앗은 꼼지락) → 3 눈 깜빡
 * - studying: 고개를 끄덕이며 책 읽기 / celebrate: 콩콩 점프 / sleep: 새근새근 / love: 하트 뿅뿅
 * 첫 프레임은 움직임 줄이기 설정에서 멈춰 보여 줄 대표 프레임이기도 하다.
 */
const SEQUENCES: Record<CompanionMood, ReadonlyArray<readonly [frame: number, ms: number]>> = {
  idle: [
    [0, 900],
    [1, 220],
    [2, 1100],
    [3, 140],
    [2, 900],
    [1, 220],
  ],
  studying: [
    [0, 460],
    [1, 460],
    [2, 460],
    [3, 460],
  ],
  celebrate: [
    [1, 110],
    [2, 170],
    [3, 120],
    [0, 150],
  ],
  sleep: [
    [0, 760],
    [1, 760],
    [2, 760],
    [3, 760],
  ],
  love: [
    [0, 280],
    [1, 280],
    [2, 280],
    [3, 280],
  ],
};

const MOOD_COUNT = Object.keys(SPRITE_SHEET.rows).length;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 정수 배율로 선명하게 렌더링하는 32×32 픽셀 스프라이트 시트 애니메이터.
 * 움직임 줄이기(prefers-reduced-motion) 사용자에게는 표정별 대표 프레임을 멈춰 보여 준다.
 * alt를 비우면 장식으로 보고 보조 기술에서 숨긴다.
 */
export default function PixelSprite({
  spriteUrl,
  mood = "idle",
  scale = 3,
  alt,
  className = "",
  silhouette = false,
  paused = false,
  lift = 0,
}: {
  spriteUrl: string;
  mood?: CompanionMood;
  /** 1~6 정수 배율(32px × scale) */
  scale?: number;
  alt: string;
  className?: string;
  /** 아직 만나지 못한 단계: 실루엣으로만 보여 준다. */
  silhouette?: boolean;
  paused?: boolean;
  /** 위로 올려 그릴 그림 px(몸을 가운데에 두려면 catalog.ts의 bodyLift) */
  lift?: number;
}) {
  // 표정이 바뀌면 렌더링 중에 곧바로 첫 프레임부터 다시 센다(이펙트에서 상태를 되돌리지 않는다).
  const [tick, setTick] = useState<{ mood: CompanionMood; step: number }>({ mood, step: 0 });
  const sequence = SEQUENCES[mood];
  const step = tick.mood === mood ? tick.step % sequence.length : 0;

  useEffect(() => {
    if (paused || silhouette || prefersReducedMotion()) return;
    const seq = SEQUENCES[mood];
    let timer = 0;
    let i = 0;
    const advance = () => {
      i = (i + 1) % seq.length;
      setTick({ mood, step: i });
      timer = window.setTimeout(advance, seq[i][1]);
    };
    timer = window.setTimeout(advance, seq[0][1]);
    return () => window.clearTimeout(timer);
  }, [mood, paused, silhouette]);

  const s = Math.min(6, Math.max(1, Math.round(scale)));
  const size = SPRITE_SHEET.frameSize * s;
  const frame = sequence[step][0];
  const row = SPRITE_SHEET.rows[mood];
  const decorative = alt.trim() === "";

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative ? true : undefined}
      className={`pixelated inline-block shrink-0 select-none ${silhouette ? "sprite-silhouette" : ""} ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${spriteUrl})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${SPRITE_SHEET.framesPerRow * size}px ${MOOD_COUNT * size}px`,
        backgroundPosition: `${-frame * size}px ${-row * size}px`,
        translate: lift > 0 ? `0 ${-lift * s}px` : undefined,
      }}
    />
  );
}
