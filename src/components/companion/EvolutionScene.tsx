"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PixelSprite from "./PixelSprite";
import { getCompanionDefinition } from "@/lib/companion/catalog";
import { evolutionMessage } from "@/lib/companion/rules";

export interface Evolution {
  from: string;
  to: string;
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
    stageName: to.name,
    tagline: to.tagline,
    message: evolutionMessage(nickname, to.name),
    accent: to.accentColor,
  };
}

/**
 * 새 모습으로 자랄 때의 진화 장면. 반짝이며 떨리는 예전 모습을 1.5초 보여 준 뒤 새 모습을 공개한다.
 * 동작 줄이기 설정이면 바로 새 모습을 보여 준다. 열리면 버튼으로 초점을 옮기고 Esc나 바깥을 눌러 닫는다.
 * pixel이면 허브 마을과 같은 도트 패널·도트 글꼴로 그린다.
 */
export default function EvolutionScene({
  evolution,
  onClose,
  pixel = false,
}: {
  evolution: Evolution;
  onClose: () => void;
  pixel?: boolean;
}) {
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
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 ${pixel ? "bg-[rgba(22,17,42,0.62)]" : "bg-black/55 backdrop-blur-sm"}`}
      onClick={onClose}
    >
      <div
        className={
          pixel
            ? "companion-pop village-root px-panel relative w-full max-w-sm px-6 pb-6 pt-6 text-center"
            : "companion-pop relative w-full max-w-xs overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-6 pb-6 pt-7 text-center shadow-[var(--shadow-raised)]"
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
          <span
            aria-hidden="true"
            className="companion-glow absolute inset-0 rounded-full"
            style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${evolution.accent} 55%, transparent), transparent)` }}
          />
          {phase === "flash" ? (
            <PixelSprite key="from" spriteUrl={evolution.from} mood="idle" scale={4} alt="" className="companion-evo-flash relative" />
          ) : (
            <PixelSprite key="to" spriteUrl={evolution.to} mood="celebrate" scale={4} alt={evolution.stageName} className="relative" />
          )}
        </div>
        {pixel ? (
          <p className="mt-3">
            <span className="px-kicker">{phase === "flash" ? "두근두근…" : "EVOLUTION!"}</span>
          </p>
        ) : (
          <p
            className="mt-3 font-mono text-[11px] font-bold tracking-[0.2em]"
            style={{ color: `color-mix(in srgb, ${evolution.accent} 75%, var(--text-primary))` }}
          >
            {phase === "flash" ? "두근두근…" : "EVOLUTION!"}
          </p>
        )}
        <h2
          id="companion-evolution-title"
          className={pixel ? "mt-2 text-[24px] leading-[1.35]" : "mt-1.5 text-lg font-bold leading-snug tracking-[-0.02em] text-ink"}
        >
          {phase === "flash" ? "어? 몸이 반짝반짝 빛나요!" : evolution.message}
        </h2>
        {phase === "reveal" && (
          <p className={pixel ? "mt-2 text-[var(--ink-soft)]" : "mt-2 text-xs leading-relaxed text-ink-secondary"}>{evolution.tagline}</p>
        )}
        <button
          ref={closeRef}
          type="button"
          onClick={() => (phase === "flash" ? setPhase("reveal") : onClose())}
          className={pixel ? "px-btn px-btn-pink mt-5" : "btn btn-primary btn-sm mt-5"}
        >
          {phase === "flash" ? "건너뛰기" : "축하해 주기 ♥"}
        </button>
      </div>
    </div>,
    document.body
  );
}
