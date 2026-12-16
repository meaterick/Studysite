"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import VillagerSprite, { type VillagerMood } from "./VillagerSprite";
import { CoinIcon, MaterialIcon } from "./PixelIcons";
import { deliveryToast, isRewardKind, josa, pokeLine, type RewardSourceKind, type VillageView } from "@/lib/companion/rules";
import { buildLabel, townChange, townProgress } from "@/lib/companion/town";
import { COIN_NAME, formatCoins } from "@/lib/companion/shop";
import type { CompanionReward } from "@/lib/companion/engine";

interface CompanionEventDetail {
  kind?: string;
  reward?: Partial<CompanionReward>;
}

interface DeliveryToast {
  id: number;
  kinds: RewardSourceKind[];
  text: string;
  coins: number;
  /** "뚝딱! 콩빵집 완공" 같은 마을 소식 줄 */
  news: string[];
}

const HIDE_KEY = "meatericked:mini-companion-hidden";
const BUILD_COLOR = "#ec8a5d";

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.length > 0) : [];
}

/**
 * 레슨·프로젝트 상단의 작은 마을 위젯.
 * 확인 문제·출력 예측·코딩 실습·프로젝트 자동 테스트를 처음 통과하면 건축 자재가 도착했다고 알려 주고(+XP),
 * 건물이 완공되거나 마을이 커지면 함께 알려 준다. 자재는 다음에 허브에 오면 하늘에서 내려와 주민들이 나른다.
 */
export default function MiniCompanion({ initial }: { initial: VillageView }) {
  const [xp, setXp] = useState(initial.xp);
  const [mood, setMood] = useState<VillagerMood>("idle");
  const [toast, setToast] = useState<DeliveryToast | null>(null);
  const [announce, setAnnounce] = useState("");
  const [line, setLine] = useState<string | null>(null);
  const [pokes, setPokes] = useState(0);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [wallet, setWallet] = useState<number | null>(null);
  const timers = useRef({ mood: 0, toast: 0 });
  const progress = townProgress(xp);
  const label = buildLabel(progress);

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
      if (!r || !r.awarded || typeof r.totalXp !== "number") {
        react("cheer", 1200);
        return;
      }
      const total = r.totalXp;
      const gained = typeof r.gainedXp === "number" ? r.gainedXp : 0;
      const previous = typeof r.previousXp === "number" ? r.previousXp : Math.max(0, total - gained);
      setXp((x) => Math.max(x, total));

      const kinds = (r.snacks ?? []).map((s) => s?.kind).filter((k): k is RewardSourceKind => typeof k === "string" && isRewardKind(k));
      const text = deliveryToast(kinds, gained);
      // 무중단 배포 중 이전 버전 서버가 돌려준 결과에는 마을 소식이 없을 수 있으므로 XP로 다시 계산한다.
      const change = townChange(previous, total);
      const completed = strings(r.completed).length > 0 ? strings(r.completed) : change.completed;
      const tierUp = typeof r.tierUp === "string" ? r.tierUp : change.tierUp?.name ?? null;
      const news = [
        ...completed.map((name) => `뚝딱! ${name} 완공`),
        ...strings(r.fieldBuildings).map((name) => `뚝딱! ${name} 완공`),
        ...(tierUp ? [`마을이 ${josa(tierUp, "(으)로")} 커졌어요!`] : []),
      ];
      const coins = typeof r.coins === "number" ? r.coins : 0;
      setToast({ id: Date.now(), kinds, text, coins, news });
      if (typeof r.wallet === "number") setWallet(r.wallet);
      // 화면 읽기 프로그램용 문장: 이미 !·.·?로 끝나는 줄에는 마침표를 덧붙이지 않는다.
      const sentences = [text, ...(coins > 0 ? [`${COIN_NAME} ${coins}개 획득`] : []), ...news];
      setAnnounce(sentences.map((line) => (/[.!?]$/.test(line) ? line : `${line}.`)).join(" "));
      window.clearTimeout(t.toast);
      t.toast = window.setTimeout(() => setToast(null), news.length ? 4200 : 2600);
      react("cheer", news.length ? 3200 : 2000);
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
        title={`${initial.name} 공사 현황 다시 보이기`}
        className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 font-mono text-[11px] text-ink-muted transition hover:border-[var(--border-strong)] hover:text-ink"
      >
        {progress.current ? `공사 ${progress.pct}%` : "완공"}
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${initial.name} 공사 현황: ${label}${progress.current ? ` ${progress.pct}%` : ""}, 누적 ${progress.xp.toLocaleString()} XP`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1 pl-2 pr-2.5 text-xs transition hover:border-[var(--border-strong)]"
      >
        <VillagerSprite mood={mood} scale={2} />
        <span className="hidden flex-col items-start gap-1 leading-none sm:flex">
          <span className="max-w-[7.5rem] truncate text-[11px] font-semibold text-ink">{progress.current ? progress.current.name : "완공!"}</span>
          <span className="block h-1 w-14 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_10%,transparent)]">
            <span
              className="block h-full rounded-full transition-[width] duration-700"
              style={{ width: `${Math.max(6, progress.pct)}%`, background: BUILD_COLOR }}
            />
          </span>
        </span>
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>

      {/* 자재 도착 알림 */}
      {toast && (
        <div
          key={toast.id}
          aria-hidden="true"
          className="companion-pop pointer-events-none absolute right-0 top-full z-[60] mt-2 flex items-center gap-2 whitespace-nowrap rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1.5 pl-2 pr-3 shadow-[var(--shadow-raised)]"
        >
          <span className="flex -space-x-1.5">
            {toast.kinds.map((k, i) => (
              <MaterialIcon key={`${k}-${i}`} kind={k} scale={2} />
            ))}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-bold text-ink">{toast.text}</span>
            {toast.coins > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary">
                <CoinIcon scale={1} /> {COIN_NAME} +{formatCoins(toast.coins)}
              </span>
            )}
            {toast.news.map((n) => (
              <span key={n} className="text-[11px] font-bold text-[var(--accent)]">
                ★ {n}
              </span>
            ))}
          </span>
        </div>
      )}

      {/* 눌렀을 때 펼쳐지는 공사 현황 카드 */}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-raised)]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={poke}
                aria-label="심부름꾼에게 인사하기"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] transition hover:border-[var(--border-strong)]"
              >
                <VillagerSprite mood={mood} scale={3} />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{initial.name}</p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {progress.tier.name} · <span className="font-mono tabular-nums">{progress.xp.toLocaleString()} XP</span>
                </p>
              </div>
            </div>
            <div className="mt-3">
              <p className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="font-semibold text-ink">{label}</span>
                {progress.current && <span className="font-mono tabular-nums text-ink-muted">{progress.xpLeft.toLocaleString()} XP 남음</span>}
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]">
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(5, progress.pct)}%`, background: BUILD_COLOR }} />
              </div>
            </div>
            {wallet !== null && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                <CoinIcon scale={1} /> 지갑에 {COIN_NAME} <strong className="tabular-nums text-ink">{formatCoins(wallet)}</strong>개
              </p>
            )}
            <p className="mt-2 min-h-[2.5em] text-[11px] leading-relaxed text-ink-muted" aria-live="polite">
              {line ??
                `문제를 처음 맞힐 때마다 건축 자재와 ${josa(COIN_NAME, "을/를")} 받아요. 허브에 가면 자재가 하늘에서 내려오고, 주민들이 날라서 마을을 지어요!`}
            </p>
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
              <Link href="/" onClick={() => setOpen(false)} className="font-medium text-[var(--accent)] hover:underline">
                마을 보러 가기 →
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
