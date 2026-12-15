"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import PixelSprite from "./PixelSprite";
import { PixelHeart, SnackIcon } from "./SnackIcon";
import type { CompanionMood } from "@/lib/companion/catalog";
import { renameCompanionAction } from "@/lib/companion/actions";
import {
  NICKNAME_MAX,
  POKE_COMBO,
  REWARD_KINDS,
  REWARD_LABEL,
  REWARD_SNACK,
  REWARD_XP,
  josa,
  pokeLine,
  sanitizeNickname,
  wakeLine,
  type CompanionView,
  type RewardSourceKind,
} from "@/lib/companion/rules";

export interface AlbumStage {
  stage: number;
  name: string;
  minLevel: number;
  tagline: string;
  spriteUrl: string;
}

export interface PixelStageProps {
  userName: string;
  view: CompanionView;
  greeting: string;
  sleepy: boolean;
  todaySnackCount: number;
  album: AlbumStage[];
  affinities: { slug: string; title: string; color: string; xp: number }[];
  recentRewards: { sourceKind: RewardSourceKind; fieldTitle: string; xpDelta: number }[];
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function GrowthBar({ label, detail, pct, color, ariaLabel }: { label: string; detail: string; pct: number; color: string; ariaLabel: string }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-medium text-ink-secondary">{label}</span>
        <span className="shrink-0 font-mono tabular-nums text-ink-muted">{detail}</span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] p-[2px]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={ariaLabel}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{
            width: `${Math.max(6, pct)}%`,
            background: `repeating-linear-gradient(90deg, ${color} 0 6px, color-mix(in srgb, ${color} 78%, white) 6px 8px)`,
          }}
        />
      </div>
    </div>
  );
}

/**
 * 로그인 홈("내 학습 허브")의 콩룡 방.
 * 눌러서 쓰다듬으면 하트가 피어오르고, 다섯 번 연달아 쓰다듬으면 춤을 춘다. 오래 쉬었다 오면 낮잠을 자고 있다가 반갑게 깬다.
 */
export default function PixelStage({
  userName,
  view,
  greeting,
  sleepy,
  todaySnackCount,
  album,
  affinities,
  recentRewards,
}: PixelStageProps) {
  const [mood, setMood] = useState<CompanionMood>(sleepy ? "sleep" : "idle");
  const [line, setLine] = useState(greeting);
  const [lineKey, setLineKey] = useState(0);
  const [pokes, setPokes] = useState(0);
  const [hearts, setHearts] = useState<{ id: number; dx: number; size: number }[]>([]);
  const [nickname, setNickname] = useState(view.nickname);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(view.nickname);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const timers = useRef({ mood: 0, hearts: new Set<number>() });
  const heartSeq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.mood);
      t.hearts.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const say = (text: string) => {
    setLine(text);
    setLineKey((k) => k + 1);
  };

  const react = (next: CompanionMood, ms: number) => {
    setMood(next);
    window.clearTimeout(timers.current.mood);
    timers.current.mood = window.setTimeout(() => setMood("idle"), ms);
  };

  const spawnHearts = (count: number) => {
    if (prefersReducedMotion()) return;
    const born = Array.from({ length: count }, (_, i) => ({
      id: ++heartSeq.current,
      dx: Math.round((Math.random() - 0.5) * 56) + (i - (count - 1) / 2) * 14,
      size: 12 + Math.round(Math.random() * 6),
    }));
    setHearts((h) => [...h.slice(-8), ...born]);
    const ids = new Set(born.map((b) => b.id));
    const heartTimers = timers.current.hearts;
    const timer = window.setTimeout(() => {
      heartTimers.delete(timer);
      setHearts((h) => h.filter((x) => !ids.has(x.id)));
    }, 1050);
    heartTimers.add(timer);
  };

  const handlePoke = () => {
    if (mood === "sleep") {
      say(wakeLine(userName));
      react("celebrate", 1800);
      spawnHearts(1);
      return;
    }
    const n = pokes + 1;
    setPokes(n);
    say(pokeLine(view.stage, n, Math.random()));
    if (n % POKE_COMBO === 0) {
      react("celebrate", 2600);
      spawnHearts(3);
    } else {
      react("love", 1500);
      spawnHearts(1);
    }
  };

  const startEditing = () => {
    setDraft(nickname);
    setRenameError(null);
    setEditing(true);
  };

  const submitRename = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeNickname(draft);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof renameCompanionAction>>;
      try {
        res = await renameCompanionAction(clean);
      } catch {
        setRenameError("이름을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      if (!res.ok) {
        setRenameError(res.error);
        return;
      }
      setNickname(res.nickname);
      setEditing(false);
      setRenameError(null);
      say(`이제 제 이름은 ${josa(res.nickname, "이에요/예요")}! 마음에 쏙 들어요 ♥`);
      react("love", 1800);
      spawnHearts(2);
    });
  };

  const accent = view.accentColor;
  const night = mood === "sleep";

  return (
    <section aria-label={`${josa(nickname, "와/과")} 함께하는 성장 공간`} className="glass-card relative overflow-hidden p-5 sm:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(55% 100% at 10% 0%, color-mix(in srgb, ${accent} 16%, transparent), transparent 70%)`,
        }}
      />
      <div className="relative grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        {/* 콩룡의 방 */}
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={handlePoke}
            aria-label={night ? `${nickname} 깨우기` : `${nickname} 쓰다듬기`}
            className="group relative flex h-64 w-full flex-col items-center justify-end overflow-hidden rounded-[28px] ring-1 ring-[var(--border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_34px_-22px_rgba(0,0,0,0.6)] transition hover:ring-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{
              background: `linear-gradient(180deg, color-mix(in srgb, ${accent} ${night ? 8 : 18}%, var(--surface-card-2)) 0%, var(--surface-card-2) 70%, color-mix(in srgb, ${accent} 26%, var(--surface-card)) 70%, color-mix(in srgb, ${accent} 14%, var(--surface-card)) 100%)`,
            }}
          >
            {/* 벽지 물방울 무늬 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[70%] opacity-[0.16]"
              style={{
                backgroundImage: `radial-gradient(circle, ${accent} 1.6px, transparent 1.8px)`,
                backgroundSize: "18px 18px",
              }}
            />
            {/* 창문: 낮잠을 잘 때는 밤하늘 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-4 h-11 w-14 overflow-hidden rounded-md border-2 border-[color-mix(in_srgb,var(--text-primary)_24%,transparent)]"
              style={{
                background: night ? "linear-gradient(180deg, #1f2556, #3d3f86)" : "linear-gradient(180deg, #a9dcff, #e6f5ff)",
              }}
            >
              {night ? (
                <>
                  <span className="absolute left-2 top-1.5 h-3 w-3 rounded-full bg-[#ffe7a1] shadow-[0_0_8px_#ffe7a1]" />
                  <span className="companion-twinkle absolute right-2 top-2 h-1 w-1 bg-white" />
                  <span className="companion-twinkle absolute bottom-2 right-4 h-1 w-1 bg-white [animation-delay:0.5s]" />
                </>
              ) : (
                <>
                  <span className="absolute left-1.5 top-2 h-2.5 w-6 rounded-full bg-white/95" />
                  <span className="absolute left-3.5 top-1 h-2.5 w-3.5 rounded-full bg-white/95" />
                </>
              )}
              <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-[color-mix(in_srgb,var(--text-primary)_24%,transparent)]" />
              <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-[color-mix(in_srgb,var(--text-primary)_24%,transparent)]" />
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-3.5 rounded-full bg-[var(--surface-page)]/85 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-ink ring-1 ring-[var(--border-hairline)] backdrop-blur-sm"
            >
              STAGE {view.stage}/{view.totalStages}
            </span>

            {/* 하트 */}
            <span aria-hidden="true" className="pointer-events-none absolute bottom-36 left-1/2 z-20">
              {hearts.map((h) => (
                <span
                  key={h.id}
                  className="companion-heart absolute -translate-x-1/2"
                  style={{ "--heart-dx": `${h.dx}px` } as CSSProperties}
                >
                  <PixelHeart size={h.size} />
                </span>
              ))}
            </span>

            {/* 러그 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 left-1/2 h-6 w-44 -translate-x-1/2 rounded-[50%]"
              style={{
                background: `radial-gradient(closest-side, color-mix(in srgb, ${accent} 46%, transparent), color-mix(in srgb, ${accent} 22%, transparent) 70%, transparent)`,
              }}
            />
            <span className="relative z-10 mb-3 transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0.5">
              <PixelSprite spriteUrl={view.spriteUrl} mood={mood} scale={5} alt={`${nickname}(${view.stageName})`} />
            </span>
          </button>

          {/* 이름표 */}
          {editing ? (
            <form onSubmit={submitRename} className="flex w-full flex-col items-center gap-1.5">
              <label htmlFor="companion-nickname" className="sr-only">
                새 이름
              </label>
              <div className="flex w-full items-center gap-1.5">
                <input
                  id="companion-nickname"
                  ref={inputRef}
                  value={draft}
                  maxLength={NICKNAME_MAX * 2}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(false);
                  }}
                  placeholder={`최대 ${NICKNAME_MAX}자`}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-sm text-ink"
                />
                <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
                  {pending ? "저장 중" : "저장"}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary btn-sm">
                  취소
                </button>
              </div>
              <p className={`text-[11px] ${renameError ? "text-[var(--status-bad)]" : "text-ink-muted"}`} role={renameError ? "alert" : undefined}>
                {renameError ?? "비워 두면 기본 이름 ‘콩이’로 돌아가요."}
              </p>
            </form>
          ) : (
            <div className="flex flex-col items-center gap-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-[-0.02em] text-ink">{nickname}</span>
                <button
                  type="button"
                  onClick={startEditing}
                  className="rounded-full px-1.5 py-0.5 text-[11px] font-medium text-ink-muted ring-1 ring-[var(--border-hairline)] transition hover:text-ink hover:ring-[var(--border-strong)]"
                >
                  이름 짓기
                </button>
              </div>
              <span className="text-[11px] text-ink-muted">{night ? "콕 눌러서 깨워 주세요" : "콕 눌러서 쓰다듬어 주세요"}</span>
            </div>
          )}
        </div>

        {/* 말풍선 & 성장 정보 */}
        <div className="min-w-0 space-y-5">
          <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3.5 shadow-[0_10px_24px_-18px_rgba(0,0,0,0.45)]">
            <span
              aria-hidden="true"
              className="absolute -left-[7px] top-6 hidden h-3 w-3 rotate-45 border-b border-l border-[var(--border-hairline)] bg-[var(--surface-card)] lg:block"
            />
            <span
              aria-hidden="true"
              className="absolute -top-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-[var(--border-hairline)] bg-[var(--surface-card)] lg:hidden"
            />
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: `color-mix(in srgb, ${accent} 70%, var(--text-primary))` }}>
              {nickname}
            </p>
            <p key={lineKey} role="status" className="companion-pop mt-1 text-base font-semibold leading-snug text-ink sm:text-lg">
              {line}
            </p>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-bold text-ink"
                style={{
                  background: `color-mix(in srgb, ${accent} 22%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${accent} 50%, transparent)`,
                }}
              >
                Lv.{view.level}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-ink">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: accent }} />
                {view.stageName}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">{view.xp.toLocaleString()} XP</span>
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                <SnackIcon kind="check_pass" />
                오늘 받은 간식 {todaySnackCount}개
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">{view.tagline}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <GrowthBar
              label={view.isMaxLevel ? "최고 레벨 달성!" : `Lv.${view.level} → Lv.${view.level + 1}`}
              detail={view.isMaxLevel ? "MAX" : `${view.xpToNextLevel.toLocaleString()} XP 남음`}
              pct={view.levelPct}
              color={accent}
              ariaLabel="다음 레벨까지 진행률"
            />
            <GrowthBar
              label={view.nextStageName ? `다음 모습: ${view.nextStageName}` : "모든 모습을 만났어요!"}
              detail={view.nextStageName ? `Lv.${view.nextStageLevel}까지 ${view.xpToNextStage.toLocaleString()} XP` : "COMPLETE"}
              pct={view.stagePct}
              color="var(--accent)"
              ariaLabel="다음 진화까지 진행률"
            />
          </div>

          {/* 성장 앨범 */}
          <div>
            <p className="mb-2 text-xs font-medium text-ink-secondary">성장 앨범</p>
            <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {album.map((s) => {
                const met = s.stage <= view.stage;
                const current = s.stage === view.stage;
                return (
                  <li
                    key={s.stage}
                    title={met ? s.tagline : `Lv.${s.minLevel}이 되면 만날 수 있어요`}
                    className={`flex flex-col items-center rounded-xl px-1 pb-1.5 pt-1 ${
                      current
                        ? "bg-[var(--surface-card)] ring-2"
                        : "bg-[color-mix(in_srgb,var(--text-primary)_4%,transparent)] ring-1 ring-[var(--border-hairline)]"
                    }`}
                    style={current ? ({ "--tw-ring-color": accent } as CSSProperties) : undefined}
                  >
                    <PixelSprite
                      spriteUrl={s.spriteUrl}
                      scale={2}
                      mood="idle"
                      paused={!current}
                      silhouette={!met}
                      alt={met ? s.name : `아직 만나지 못한 ${s.stage}단계 모습`}
                    />
                    <span className={`mt-0.5 text-center text-[11px] font-semibold leading-tight ${met ? "text-ink" : "text-ink-muted"}`}>
                      {met ? s.name : "???"}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">Lv.{s.minLevel}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* 간식 기록 · 좋아하는 분야 */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
            {recentRewards.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 font-medium text-ink-muted">최근 먹은 간식</span>
                {recentRewards.slice(0, 4).map((r, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-card-2)] py-0.5 pl-1 pr-2 text-[11px] text-ink-secondary"
                  >
                    <SnackIcon kind={r.sourceKind} />
                    {REWARD_SNACK[r.sourceKind].name} · {r.fieldTitle}
                    <strong className="font-mono text-[var(--status-good)]">+{r.xpDelta}</strong>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-ink-muted">자동 채점 문제를 처음 맞히면 {nickname}에게 간식이 배달돼요. 첫 쿠키를 기다리고 있어요!</p>
            )}
            {affinities.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 font-medium text-ink-muted">좋아하는 분야</span>
                {affinities.slice(0, 4).map((a) => (
                  <Link
                    key={a.slug}
                    href={`/fields/${a.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] px-2.5 py-0.5 text-[11px] text-ink-secondary transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />
                    <span>{a.title}</span>
                    <span className="font-mono tabular-nums text-ink-muted">{a.xp.toLocaleString()}</span>
                  </Link>
                ))}
              </div>
            )}
            <details className="group rounded-xl bg-[color-mix(in_srgb,var(--text-primary)_4%,transparent)] px-3 py-2">
              <summary className="cursor-pointer select-none font-medium text-ink-secondary marker:text-ink-muted">간식 메뉴판</summary>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {REWARD_KINDS.map((kind) => (
                  <li key={kind} className="flex items-center gap-2 text-[11px] text-ink-secondary">
                    <SnackIcon kind={kind} scale={2} />
                    <span className="min-w-0">
                      <strong className="font-semibold text-ink">{REWARD_SNACK[kind].name}</strong> · {REWARD_LABEL[kind]}
                    </span>
                    <span className="ml-auto font-mono font-bold text-[var(--status-good)]">+{REWARD_XP[kind]}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                간식은 문제를 처음 맞힐 때 한 번씩 받아요. 며칠 쉬었다 와도 경험치는 줄지 않고, {josa(nickname, "은/는")} 낮잠을 자며 기다려요.
              </p>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
