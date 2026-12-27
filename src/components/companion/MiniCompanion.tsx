"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import VillagerSprite, { type VillagerMood } from "./VillagerSprite";
import { EnergyIcon } from "./PixelIcons";
import { REWARD_XP, XP_PER_UNIT, josa, pokeLine, resourceToast, type VillageView } from "@/lib/companion/rules";
import { heroRow, tierAt } from "@/lib/companion/town";
import type { CompanionReward } from "@/lib/companion/engine";

interface CompanionEventDetail {
  kind?: string;
  reward?: Partial<CompanionReward>;
}

interface GainToast {
  id: number;
  units: number;
}

const HIDE_KEY = "meatericked:mini-companion-hidden";

/**
 * 레슨·프로젝트 상단의 작은 마을 위젯. 콩이의 기운을 보여 준다.
 * 확인 문제·출력 예측·코딩 실습·프로젝트 자동 테스트를 처음 통과하면 "기운 +N"이 톡 튀어나오고,
 * 허브에 가면 그 기운으로 숲에서 나무·돌·열매를 모아 무엇이든 지을 수 있다. 무엇을 배우는지(분야)는 마을과 상관없다.
 */
export default function MiniCompanion({ initial, energy: initialEnergy, era }: { initial: VillageView; energy: number; era: number }) {
  const [energy, setEnergy] = useState(initialEnergy);
  const [mood, setMood] = useState<VillagerMood>("idle");
  const [toast, setToast] = useState<GainToast | null>(null);
  const [announce, setAnnounce] = useState("");
  const [line, setLine] = useState<string | null>(null);
  const [pokes, setPokes] = useState(0);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const timers = useRef({ mood: 0, toast: 0 });
  const tier = tierAt(era);
  const checkUnits = Math.floor(REWARD_XP.check_pass / XP_PER_UNIT);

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
    const t = timers.current;
    const react = (next: VillagerMood, ms: number) => {
      setMood(next);
      window.clearTimeout(t.mood);
      t.mood = window.setTimeout(() => setMood("idle"), ms);
    };

    const onCompanionEvent = (ev: Event) => {
      const r = (ev as CustomEvent<CompanionEventDetail>).detail?.reward;
      if (!r || !r.awarded) {
        react("cheer", 1200);
        return;
      }
      // 새로 생긴 기운: 서버가 준 값을 먼저 쓰고(무중단 배포 중 이전 버전 서버의 결과에도 맞게) 없으면 XP로 계산한다
      const gainedXp = typeof r.gainedXp === "number" ? r.gainedXp : 0;
      const units = typeof r.resources === "number" ? r.resources : Math.floor(gainedXp / XP_PER_UNIT);
      if (typeof r.balance === "number") setEnergy(r.balance);
      else setEnergy((b) => b + units);
      if (units <= 0) {
        react("cheer", 1200);
        return;
      }
      setToast({ id: Date.now(), units });
      setAnnounce(`${resourceToast(units)}. 허브의 숲에서 재료를 모을 수 있어요.`);
      window.clearTimeout(t.toast);
      t.toast = window.setTimeout(() => setToast(null), 2800);
      react("cheer", 2000);
    };

    window.addEventListener("meatericked:companion-event", onCompanionEvent);
    return () => {
      window.removeEventListener("meatericked:companion-event", onCompanionEvent);
      window.clearTimeout(t.mood);
      window.clearTimeout(t.toast);
    };
  }, []);

  // 펼친 카드도 Esc로 닫는다.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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

  const poke = () => {
    const n = pokes + 1;
    setPokes(n);
    setLine(pokeLine(n, Math.random()));
    setMood("cheer");
    window.clearTimeout(timers.current.mood);
    timers.current.mood = window.setTimeout(() => setMood("idle"), 1400);
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => toggleHide(false)}
        title={`${initial.name} 다시 보이기`}
        className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 font-mono text-[11px] text-ink-muted transition hover:border-[var(--border-strong)] hover:text-ink"
      >
        기운 {energy}
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          // 카드를 펼치면 "기운 +N" 알림은 접는다(카드 제목을 가리지 않게)
          setToast(null);
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-label={`${initial.name}: 기운 ${energy}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1 pl-2 pr-2.5 text-xs transition hover:border-[var(--border-strong)]"
      >
        <VillagerSprite mood={mood} row={heroRow(era)} scale={2} />
        <span className="hidden items-center gap-1.5 leading-none sm:flex">
          <EnergyIcon size={13} />
          <span className="text-[11px] text-ink-secondary">기운</span>
          <span className="font-mono text-xs font-bold tabular-nums text-ink">{energy}</span>
        </span>
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>

      {/* 기운이 생겼을 때 */}
      {toast && (
        <div
          key={toast.id}
          aria-hidden="true"
          className="companion-pop pointer-events-none absolute right-0 top-full z-[60] mt-2 flex items-center gap-2 whitespace-nowrap rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1.5 pl-2.5 pr-3 shadow-[var(--shadow-raised)]"
        >
          <EnergyIcon />
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-bold text-ink">{resourceToast(toast.units)}</span>
            <span className="text-[11px] text-ink-muted">허브의 숲에서 재료를 모아요!</span>
          </span>
        </div>
      )}

      {/* 눌렀을 때 펼쳐지는 마을 카드 */}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-raised)]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={poke}
                aria-label={`${initial.heroName} 쓰다듬기`}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] transition hover:border-[var(--border-strong)]"
              >
                <VillagerSprite mood={mood} row={heroRow(era)} scale={3} />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{initial.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-secondary">
                  {tier.name} ·
                  <EnergyIcon size={13} />
                  기운 <span className="font-mono font-bold tabular-nums text-ink">{energy}</span>
                </p>
              </div>
            </div>
            <p className="mt-3 min-h-[2.5em] text-[11px] leading-relaxed text-ink-muted" aria-live="polite">
              {line ??
                `문제를 처음 맞힐 때마다 기운이 생겨요(확인 문제 하나면 ${checkUnits}). 허브의 숲에서 ${josa(initial.heroName, "이/가")} 기운으로 나무·돌·열매를 모아 와요!`}
            </p>
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
              <Link href="/" onClick={() => setOpen(false)} className="font-medium text-[var(--accent)] hover:underline">
                마을로 가기 →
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
