"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import VillagerSprite, { type VillagerMood } from "./VillagerSprite";
import { ResourceIcon } from "./PixelIcons";
import { RESOURCES, gatherToast, josa, pokeLine, type Resource, type VillageView } from "@/lib/companion/rules";
import { buildLabel, completeNews, hasFarm, resourceNeeds, townChange, townProgress } from "@/lib/companion/town";
import type { CompanionReward } from "@/lib/companion/engine";

interface CompanionEventDetail {
  kind?: string;
  reward?: Partial<CompanionReward>;
}

interface GatherToast {
  id: number;
  /** 이번에 모은 자원 종류(아이콘) */
  res: Resource[];
  text: string;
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
 * 확인 문제·출력 예측·코딩 실습·프로젝트 자동 테스트를 처음 통과하면 콩이가 나무를 베거나 돌을 캐거나 열매를 땄다고
 * 알려 주고(+XP), 건물이 완공되거나 친구가 이사 오거나 문명이 커지면 함께 알려 준다. 허브에 가면 콩이가 숲에서
 * 그 자원을 모아 공사장으로 나르는 모습을 볼 수 있다.
 */
export default function MiniCompanion({ initial }: { initial: VillageView }) {
  const [xp, setXp] = useState(initial.xp);
  const [mood, setMood] = useState<VillagerMood>("idle");
  const [toast, setToast] = useState<GatherToast | null>(null);
  const [announce, setAnnounce] = useState("");
  const [line, setLine] = useState<string | null>(null);
  const [pokes, setPokes] = useState(0);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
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

      // 모은 자원과 마을 소식은 XP로 다시 계산한다(완공 이름은 서버가 준 것을 먼저 쓴다. 무중단 배포 중 이전 버전 서버의 결과에도 맞다).
      const change = townChange(previous, total);
      const res = RESOURCES.filter((k) => change.got[k] > 0);
      const text = gatherToast(change.got, gained, initial.heroName, hasFarm(previous));
      const completed = strings(r.completed).length > 0 ? strings(r.completed) : change.completed;
      const tierUp = typeof r.tierUp === "string" ? r.tierUp : change.tierUp?.name ?? null;
      const news = [
        ...completed.map(completeNews),
        ...strings(r.fieldBuildings).map((name) => `뚝딱! ${name} 완공`),
        ...(change.friends > 0 ? [`새 친구 ${change.friends}명이 이사 왔어요!`] : []),
        ...(tierUp ? [`${josa(tierUp, "이/가")} 열렸어요!`] : []),
      ];
      setToast({ id: Date.now(), res, text, news });
      // 화면 읽기 프로그램용 문장: 이미 !·.·?로 끝나는 줄에는 마침표를 덧붙이지 않는다.
      const sentences = [text, ...news];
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
  }, [initial.heroName]);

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

      {/* 자원 모으기 알림 */}
      {toast && (
        <div
          key={toast.id}
          aria-hidden="true"
          className="companion-pop pointer-events-none absolute right-0 top-full z-[60] mt-2 flex items-center gap-2 whitespace-nowrap rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1.5 pl-2 pr-3 shadow-[var(--shadow-raised)]"
        >
          <span className="flex -space-x-1.5">
            {toast.res.map((k) => (
              <ResourceIcon key={k} res={k} scale={2} />
            ))}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-bold text-ink">{toast.text}</span>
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
                aria-label={`${initial.heroName} 쓰다듬기`}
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
              {/* 지금 짓는 건물에 모은 자원 / 필요한 자원 */}
              {progress.current && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tabular-nums text-ink-muted">
                  {resourceNeeds(progress).map((n) => (
                    <span key={n.res} className="flex items-center gap-0.5">
                      <ResourceIcon res={n.res} />
                      <span className="sr-only">{n.name}</span>
                      {n.have}/{n.need}
                    </span>
                  ))}
                </p>
              )}
            </div>
            <p className="mt-2 min-h-[2.5em] text-[11px] leading-relaxed text-ink-muted" aria-live="polite">
              {line ??
                `문제를 처음 맞힐 때마다 ${josa(initial.heroName, "이/가")} 나무를 베고 돌을 캐고 열매를 따 와 마을을 지어요. 허브에 가면 그 모습을 볼 수 있어요!`}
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
