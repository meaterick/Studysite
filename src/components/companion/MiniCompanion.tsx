"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PixelSprite from "./PixelSprite";
import type { CompanionMood } from "@/lib/companion/catalog";
import type { RewardGrantResult } from "@/lib/companion/engine";

interface CompanionEventDetail {
  kind?: string;
  reward?: RewardGrantResult;
}

const HIDE_KEY = "meatericked:mini-companion-hidden";

/**
 * 레슨·프로젝트 상단 바에 배치되는 소형 실시간 도트 캐릭터 위젯.
 * 확인 문제·출력 예측·코딩 실습·프로젝트 자동 테스트 통과 시 즉시 환호하고 +XP / 진화 토스트를 띄운다.
 */
export default function MiniCompanion({
  initialXp,
  initialStage,
  initialStageName,
  initialSpriteUrl,
  initialPct,
}: {
  initialXp: number;
  initialStage: number;
  initialStageName: string;
  initialSpriteUrl: string;
  initialPct: number;
}) {
  const [xp, setXp] = useState(initialXp);
  const [stage, setStage] = useState(initialStage);
  const [stageName, setStageName] = useState(initialStageName);
  const [spriteUrl, setSpriteUrl] = useState(initialSpriteUrl);
  const [mood, setMood] = useState<CompanionMood>("studying");
  const [toast, setToast] = useState<{ text: string; evolved: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const timerRef = useRef<number | null>(null);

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
    const onCompanionEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<CompanionEventDetail>).detail;
      const r = detail?.reward;
      if (!r || !r.awarded) return;

      const milestoneXp = (r.milestones ?? []).reduce((sum, m) => sum + m.xpDelta, 0);
      const gained = r.xpDelta + milestoneXp;
      setXp(r.totalXp);
      setStage(r.stage);
      setStageName(r.stageName);
      setSpriteUrl(r.spriteUrl);
      setMood("celebrate");
      setToast({
        text: r.leveledUp ? `진화! Lv.${r.stage} ${r.stageName} (+${gained} XP)` : `+${gained} XP!`,
        evolved: r.leveledUp,
      });

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setMood("studying");
        setToast(null);
      }, r.leveledUp ? 4200 : 2600);
    };

    window.addEventListener("meatericked:companion-event", onCompanionEvent);
    return () => {
      window.removeEventListener("meatericked:companion-event", onCompanionEvent);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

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

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => toggleHide(false)}
        title="도트 캐릭터 보이기"
        className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 font-mono text-[11px] text-ink-muted transition hover:border-[var(--border-strong)] hover:text-ink"
      >
        Lv.{stage}
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`도트 파트너 ${stageName}, 현재 ${xp} XP`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] py-0.5 pl-1 pr-2.5 text-xs transition hover:border-[var(--border-strong)]"
      >
        <PixelSprite spriteUrl={spriteUrl} mood={mood} scale={1} alt="" />
        <span className="hidden font-mono text-[11px] font-semibold tabular-nums text-ink sm:inline">
          Lv.{stage} · {xp} XP
        </span>
      </button>

      {/* 실시간 XP / 진화 토스트 */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-xl px-3 py-1.5 font-mono text-xs font-bold shadow-lg ${
            toast.evolved
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "bg-[var(--status-good)] text-[var(--on-accent)]"
          }`}
        >
          ★ {toast.text}
        </div>
      )}

      {/* 클릭 팝오버 */}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-raised)]">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] p-1.5">
                <PixelSprite spriteUrl={spriteUrl} mood={mood} scale={2} alt={stageName} />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-ink">
                  Lv.{stage} {stageName}
                </p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-ink-secondary">{xp} XP</p>
                <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-[var(--surface-card-2)]">
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(5, initialPct)}%` }} />
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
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
    </div>
  );
}
