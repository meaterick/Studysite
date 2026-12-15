"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import PixelSprite from "./PixelSprite";
import { SnackIcon } from "./SnackIcon";
import { getCompanionDefinition, type CompanionMood } from "@/lib/companion/catalog";
import {
  REWARD_SNACK,
  companionView,
  evolutionMessage,
  isRewardKind,
  pokeLine,
  type CompanionView,
  type RewardSourceKind,
} from "@/lib/companion/rules";
import type { CompanionReward } from "@/lib/companion/engine";

interface CompanionEventDetail {
  kind?: string;
  reward?: CompanionReward;
}

interface SnackToast {
  id: number;
  kinds: RewardSourceKind[];
  text: string;
  levelUp: string | null;
}

interface Evolution {
  from: string;
  to: string;
  stageName: string;
  tagline: string;
  message: string;
  accent: string;
  phase: "flash" | "reveal";
}

const HIDE_KEY = "meatericked:mini-companion-hidden";
const REST_MOOD: CompanionMood = "studying";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 레슨·프로젝트 상단의 작은 콩룡.
 * 확인 문제·출력 예측·코딩 실습·프로젝트 자동 테스트를 처음 통과하면 간식을 받아먹고(+XP),
 * 레벨이 오르면 알려 주고, 새 모습으로 자라면 진화 장면을 보여 준다.
 */
export default function MiniCompanion({ initial }: { initial: CompanionView }) {
  const [view, setView] = useState(initial);
  const [mood, setMood] = useState<CompanionMood>(REST_MOOD);
  const [toast, setToast] = useState<SnackToast | null>(null);
  const [announce, setAnnounce] = useState("");
  const [evolution, setEvolution] = useState<Evolution | null>(null);
  const [petLine, setPetLine] = useState<string | null>(null);
  const [pets, setPets] = useState(0);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const timers = useRef({ mood: 0, toast: 0, evo: 0 });
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(HIDE_KEY) === "1") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- 마운트 시 사용자 표시 설정 1회 복원
        setHidden(true);
      }
    } catch {
      // 무시
    }
  }, []);

  useEffect(() => {
    const characterId = initial.characterId;
    const nickname = initial.nickname;
    const t = timers.current;

    const react = (next: CompanionMood, ms: number) => {
      setMood(next);
      window.clearTimeout(t.mood);
      t.mood = window.setTimeout(() => setMood(REST_MOOD), ms);
    };

    const onCompanionEvent = (ev: Event) => {
      const r = (ev as CustomEvent<CompanionEventDetail>).detail?.reward;
      if (!r || !r.awarded) {
        react("celebrate", 1200);
        return;
      }
      const def = getCompanionDefinition(characterId);
      setView(companionView(def, r.totalXp, nickname));

      const kinds = r.snacks.map((s) => s.kind).filter(isRewardKind);
      const names = kinds.map((k) => REWARD_SNACK[k].name).join(" · ");
      const text = `${names || "간식"} 냠냠! +${r.gainedXp} XP`;
      const levelUp = r.leveledUp ? `Lv.${r.level} 달성!` : null;
      setToast({ id: Date.now(), kinds, text, levelUp });
      setAnnounce(levelUp ? `${text} ${levelUp}` : text);
      window.clearTimeout(t.toast);
      t.toast = window.setTimeout(() => setToast(null), r.leveledUp ? 3600 : 2600);
      react("celebrate", r.leveledUp ? 3200 : 2200);

      if (r.evolved) {
        const from = def.stages.find((s) => s.stage === r.previousStage)?.spriteUrl ?? r.spriteUrl;
        const to = def.stages.find((s) => s.stage === r.stage);
        const reduced = prefersReducedMotion();
        setEvolution({
          from,
          to: r.spriteUrl,
          stageName: r.stageName,
          tagline: to?.tagline ?? "",
          message: evolutionMessage(nickname, r.stageName),
          accent: to?.accentColor ?? "var(--accent)",
          phase: reduced ? "reveal" : "flash",
        });
        window.clearTimeout(t.evo);
        if (!reduced) {
          t.evo = window.setTimeout(() => setEvolution((e) => (e ? { ...e, phase: "reveal" } : e)), 1500);
        }
      }
    };

    window.addEventListener("meatericked:companion-event", onCompanionEvent);
    return () => {
      window.removeEventListener("meatericked:companion-event", onCompanionEvent);
      window.clearTimeout(t.mood);
      window.clearTimeout(t.toast);
      window.clearTimeout(t.evo);
    };
  }, [initial.characterId, initial.nickname]);

  // 상태 카드도 Esc로 닫는다.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // 진화 장면: 열리면 확인 버튼으로 초점을 옮기고 Esc로 닫는다.
  const evolving = evolution !== null;
  useEffect(() => {
    if (!evolving) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEvolution(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [evolving]);

  const toggleHide = (next: boolean) => {
    setHidden(next);
    setOpen(false);
    try {
      if (next) localStorage.setItem(HIDE_KEY, "1");
      else localStorage.removeItem(HIDE_KEY);
    } catch {
      // 무시
    }
  };

  const pet = () => {
    const n = pets + 1;
    setPets(n);
    setPetLine(pokeLine(view.stage, n, Math.random()));
    setMood("love");
    window.clearTimeout(timers.current.mood);
    timers.current.mood = window.setTimeout(() => setMood(REST_MOOD), 1400);
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => toggleHide(false)}
        title={`${view.nickname} 다시 보이기`}
        className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 font-mono text-[11px] text-ink-muted transition hover:border-[var(--border-strong)] hover:text-ink"
      >
        Lv.{view.level}
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`도트 파트너 ${view.nickname}(${view.stageName}) Lv.${view.level}, ${view.xp} XP`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] py-0.5 pl-0.5 pr-2.5 text-xs transition hover:border-[var(--border-strong)]"
      >
        <PixelSprite spriteUrl={view.spriteUrl} mood={mood} scale={1} alt="" />
        <span className="hidden flex-col items-start gap-1 leading-none sm:flex">
          <span className="font-mono text-[11px] font-semibold tabular-nums text-ink">Lv.{view.level}</span>
          <span className="block h-1 w-12 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_10%,transparent)]">
            <span
              className="block h-full rounded-full transition-[width] duration-700"
              style={{ width: `${Math.max(6, view.levelPct)}%`, background: view.accentColor }}
            />
          </span>
        </span>
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>

      {/* 간식 토스트 */}
      {toast && (
        <div
          key={toast.id}
          aria-hidden="true"
          className="companion-pop pointer-events-none absolute right-0 top-full z-[60] mt-2 flex items-center gap-2 whitespace-nowrap rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1.5 pl-2 pr-3 shadow-[var(--shadow-raised)]"
        >
          <span className="flex -space-x-1.5">
            {toast.kinds.map((k, i) => (
              <SnackIcon key={`${k}-${i}`} kind={k} scale={2} />
            ))}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-bold text-ink">{toast.text}</span>
            {toast.levelUp && <span className="font-mono text-[11px] font-bold text-[var(--accent)]">★ {toast.levelUp}</span>}
          </span>
        </div>
      )}

      {/* 눌렀을 때 펼쳐지는 상태 카드 */}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-raised)]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={pet}
                aria-label={`${view.nickname} 쓰다듬기`}
                className="shrink-0 rounded-xl border border-[var(--border-hairline)] p-1 transition hover:border-[var(--border-strong)]"
                style={{ background: `color-mix(in srgb, ${view.accentColor} 14%, var(--surface-card-2))` }}
              >
                <PixelSprite spriteUrl={view.spriteUrl} mood={mood} scale={2} alt="" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">
                  {view.nickname} <span className="text-xs font-medium text-ink-muted">{view.stageName}</span>
                </p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-ink-secondary">
                  Lv.{view.level} · {view.xp.toLocaleString()} XP
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]">
                  <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(5, view.levelPct)}%`, background: view.accentColor }} />
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {view.isMaxLevel ? "최고 레벨이에요!" : `다음 레벨까지 ${view.xpToNextLevel.toLocaleString()} XP`}
                </p>
              </div>
            </div>
            {view.nextStageName && (
              <p className="mt-3 rounded-lg bg-[var(--surface-card-2)] px-2.5 py-1.5 text-[11px] text-ink-secondary">
                다음 모습 <strong className="text-ink">{view.nextStageName}</strong> · Lv.{view.nextStageLevel}
              </p>
            )}
            <p className="mt-2 min-h-[2.5em] text-[11px] leading-relaxed text-ink-muted" aria-live="polite">
              {petLine ?? "문제를 처음 맞힐 때마다 간식을 받아먹고 쑥쑥 자라요. 그림을 눌러 쓰다듬어 보세요!"}
            </p>
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
              <Link href="/" onClick={() => setOpen(false)} className="font-medium text-[var(--accent)] hover:underline">
                내 학습 허브 →
              </Link>
              <button type="button" onClick={() => toggleHide(true)} className="text-ink-muted hover:text-ink">
                접어두기
              </button>
            </div>
          </div>
        </>
      )}

      {/* 진화 장면 */}
      {evolution &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="companion-evolution-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setEvolution(null)}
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
                {evolution.phase === "flash" ? (
                  <PixelSprite key="from" spriteUrl={evolution.from} mood="idle" scale={4} alt="" className="companion-evo-flash relative" />
                ) : (
                  <PixelSprite key="to" spriteUrl={evolution.to} mood="celebrate" scale={4} alt={evolution.stageName} className="relative" />
                )}
              </div>
              <p className="mt-3 font-mono text-[11px] font-bold tracking-[0.2em]" style={{ color: `color-mix(in srgb, ${evolution.accent} 75%, var(--text-primary))` }}>
                {evolution.phase === "flash" ? "두근두근…" : "EVOLUTION!"}
              </p>
              <h2 id="companion-evolution-title" className="mt-1.5 text-lg font-bold leading-snug tracking-[-0.02em] text-ink">
                {evolution.phase === "flash" ? "어? 몸이 반짝반짝 빛나요!" : evolution.message}
              </h2>
              {evolution.phase === "reveal" && <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{evolution.tagline}</p>}
              <button
                ref={closeRef}
                type="button"
                onClick={() => {
                  if (evolution.phase === "flash") {
                    window.clearTimeout(timers.current.evo);
                    setEvolution({ ...evolution, phase: "reveal" });
                  } else {
                    setEvolution(null);
                  }
                }}
                className="btn btn-primary btn-sm mt-5"
              >
                {evolution.phase === "flash" ? "건너뛰기" : "축하해 주기 ♥"}
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
