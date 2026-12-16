"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PixelSprite from "./PixelSprite";
import { bodyLift, getCompanionDefinition } from "@/lib/companion/catalog";
import { evolutionMessage } from "@/lib/companion/rules";

export interface Evolution {
  from: string;
  to: string;
  /** 몸을 빛 가운데에 두려고 위로 올리는 그림 px */
  fromLift: number;
  toLift: number;
  stageName: string;
  tagline: string;
  message: string;
  accent: string;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** 진화 장면에 넘길 값을 만든다(이전 단계 → 새 단계). */
export function buildEvolution(characterId: string, nickname: string, previousStage: number, stage: number): Evolution {
  const def = getCompanionDefinition(characterId);
  const from = def.stages.find((s) => s.stage === previousStage) ?? def.stages[0];
  const to = def.stages.find((s) => s.stage === stage) ?? def.stages[def.stages.length - 1];
  return {
    from: from.spriteUrl,
    to: to.spriteUrl,
    fromLift: bodyLift(from.body),
    toLift: bodyLift(to.body),
    stageName: to.name,
    tagline: to.tagline,
    message: evolutionMessage(nickname, to.name),
    accent: to.accentColor,
  };
}

/**
 * 새 모습으로 자랄 때의 진화 장면. 반짝이며 떨리는 예전 모습을 1.5초 보여 준 뒤 새 모습을 공개한다.
 * 동작 줄이기 설정이면 바로 새 모습을 보여 준다. 열리면 버튼으로 초점을 옮기고 Esc나 바깥을 눌러 닫는다.
 */
export default function EvolutionScene({ evolution, onClose }: { evolution: Evolution; onClose: () => void }) {
  const [phase, setPhase] = useState<"flash" | "reveal">(() => (prefersReducedMotion() ? "reveal" : "flash"));
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (phase !== "flash") return;
    const t = window.setTimeout(() => setPhase("reveal"), 1500);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="companion-evolution-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="companion-pop relative w-full max-w-xs overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-6 pb-6 pt-7 text-center shadow-[var(--shadow-raised)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
          <span
            aria-hidden="true"
            className="companion-glow absolute inset-0 rounded-full"
            style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${evolution.accent} 55%, transparent), transparent)` }}
          />
          {phase === "flash" ? (
            <PixelSprite key="from" spriteUrl={evolution.from} mood="idle" scale={4} lift={evolution.fromLift} alt="" className="companion-evo-flash relative" />
          ) : (
            <PixelSprite key="to" spriteUrl={evolution.to} mood="celebrate" scale={4} lift={evolution.toLift} alt={evolution.stageName} className="relative" />
          )}
        </div>
        <p
          className="mt-3 font-mono text-[11px] font-bold tracking-[0.2em]"
          style={{ color: `color-mix(in srgb, ${evolution.accent} 75%, var(--text-primary))` }}
        >
          {phase === "flash" ? "두근두근…" : "EVOLUTION!"}
        </p>
        <h2 id="companion-evolution-title" className="mt-1.5 text-lg font-bold leading-snug tracking-[-0.02em] text-ink">
          {phase === "flash" ? "어? 몸이 반짝반짝 빛나요!" : evolution.message}
        </h2>
        {phase === "reveal" && <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{evolution.tagline}</p>}
        <button
          ref={closeRef}
          type="button"
          onClick={() => (phase === "flash" ? setPhase("reveal") : onClose())}
          className="btn btn-primary btn-sm mt-5"
        >
          {phase === "flash" ? "건너뛰기" : "축하해 주기 ♥"}
        </button>
      </div>
    </div>,
    document.body
  );
}
