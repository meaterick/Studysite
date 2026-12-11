"use client";

import { useEffect, useState } from "react";
import type { CompanionMood } from "@/lib/companion/catalog";

const ROW_INDEX: Record<CompanionMood, number> = {
  idle: 0,
  studying: 1,
  celebrate: 2,
};

const FRAME_MS: Record<CompanionMood, number> = {
  idle: 420,
  studying: 280,
  celebrate: 170,
};

/**
 * 정수 배율로 선명하게 렌더링하는 32×32 픽셀 스프라이트 시트 애니메이터.
 * prefers-reduced-motion 사용자는 0번 프레임으로 고정 표시한다.
 */
export default function PixelSprite({
  spriteUrl,
  mood = "idle",
  scale = 3,
  alt,
  className = "",
}: {
  spriteUrl: string;
  mood?: CompanionMood;
  scale?: 1 | 2 | 3 | 4;
  alt: string;
  className?: string;
}) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % 4);
    }, FRAME_MS[mood]);
    return () => window.clearInterval(timer);
  }, [mood]);

  const size = 32 * scale;
  const row = ROW_INDEX[mood];
  const bgW = 128 * scale;
  const bgH = 96 * scale;
  const posX = -frame * size;
  const posY = -row * size;

  return (
    <span
      role="img"
      aria-label={alt}
      className={`pixelated inline-block shrink-0 select-none ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${spriteUrl})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${bgW}px ${bgH}px`,
        backgroundPosition: `${posX}px ${posY}px`,
      }}
    />
  );
}
