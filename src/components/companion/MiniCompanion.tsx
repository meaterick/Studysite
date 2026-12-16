"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PixelSprite from "./PixelSprite";
import { CoinIcon, SnackIcon } from "./SnackIcon";
import EvolutionScene, { buildEvolution, type Evolution } from "./EvolutionScene";
import { bodyLift, getCompanionDefinition, type CompanionMood } from "@/lib/companion/catalog";
import {
  REWARD_SNACK,
  companionView,
  isRewardKind,
  josa,
  pokeLine,
  type CompanionView,
  type RewardSourceKind,
} from "@/lib/companion/rules";
import { COIN_NAME, formatCoins } from "@/lib/companion/shop";
import type { CompanionReward } from "@/lib/companion/engine";

interface CompanionEventDetail {
  kind?: string;
  reward?: CompanionReward;
}

interface SnackToast {
  id: number;
  kinds: RewardSourceKind[];
  text: string;
  coins: number;
  levelUp: string | null;
}

const HIDE_KEY = "meatericked:mini-companion-hidden";
const REST_MOOD: CompanionMood = "studying";

/**
 * 레슨·프로젝트 상단의 작은 콩이.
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
  const [wallet, setWallet] = useState<number | null>(null);
  const timers = useRef({ mood: 0, toast: 0 });
  const closeEvolution = useCallback(() => setEvolution(null), []);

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
      // 이전 버전 서버가 돌려준 결과에는 콩알이 없을 수 있다(무중단 배포 중).
      const coins = typeof r.coins === "number" ? r.coins : 0;
      const levelUp = r.leveledUp ? `Lv.${r.level} 달성!` : null;
      setToast({ id: Date.now(), kinds, text, coins, levelUp });
      if (typeof r.wallet === "number") setWallet(r.wallet);
      const coinText = coins > 0 ? ` ${COIN_NAME} ${coins}개 획득.` : "";
      setAnnounce(`${text}.${coinText}${levelUp ? ` ${levelUp}` : ""}`);
      window.clearTimeout(t.toast);
      t.toast = window.setTimeout(() => setToast(null), r.leveledUp ? 3600 : 2600);
      react("celebrate", r.leveledUp ? 3200 : 2200);

      if (r.evolved) {
        setEvolution(buildEvolution(characterId, nickname, r.previousStage, r.stage));
      }
    };

    window.addEventListener("meatericked:companion-event", onCompanionEvent);
    return () => {
      window.removeEventListener("meatericked:companion-event", onCompanionEvent);
      window.clearTimeout(t.mood);
      window.clearTimeout(t.toast);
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
        <PixelSprite spriteUrl={view.spriteUrl} mood={mood} scale={1} lift={bodyLift(view.body)} alt="" />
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
            {toast.coins > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary">
                <CoinIcon scale={1} /> {COIN_NAME} +{formatCoins(toast.coins)}
              </span>
            )}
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
                <PixelSprite spriteUrl={view.spriteUrl} mood={mood} scale={2} lift={bodyLift(view.body)} alt="" />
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
            {wallet !== null && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                <CoinIcon scale={1} /> 지갑에 {COIN_NAME} <strong className="tabular-nums text-ink">{formatCoins(wallet)}</strong>개
              </p>
            )}
            <p className="mt-2 min-h-[2.5em] text-[11px] leading-relaxed text-ink-muted" aria-live="polite">
              {petLine ?? `문제를 처음 맞힐 때마다 간식과 ${josa(COIN_NAME, "을/를")} 받아요. 모은 ${josa(COIN_NAME, "(으)로")} 내 학습 허브에서 간식을 사 주거나 콩 마을을 꾸밀 수 있어요!`}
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
      {evolution && <EvolutionScene evolution={evolution} onClose={closeEvolution} />}
    </div>
  );
}
