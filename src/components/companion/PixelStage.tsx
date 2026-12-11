"use client";

import { useState } from "react";
import Link from "next/link";
import PixelSprite from "./PixelSprite";
import type { CompanionMood } from "@/lib/companion/catalog";
import { REWARD_LABEL, type RewardSourceKind } from "@/lib/companion/rules";

export interface PixelStageProps {
  userName: string;
  stage: number;
  stageName: string;
  tagline: string;
  spriteUrl: string;
  accentColor: string;
  xp: number;
  nextStageName?: string;
  xpToNext: number;
  pct: number;
  greeting: string;
  affinities: { slug: string; title: string; color: string; xp: number }[];
  recentRewards: { sourceKind: RewardSourceKind; fieldTitle: string; xpDelta: number }[];
  totalStages: number;
}

/**
 * 로그인 홈("내 학습 허브")의 도트 캐릭터 메인 스테이지.
 * 레트로 픽셀 랩 배경 위에서 캐릭터가 살아 움직이며, 클릭하면 반갑게 인사한다.
 */
export default function PixelStage({
  userName,
  stage,
  stageName,
  tagline,
  spriteUrl,
  accentColor,
  xp,
  nextStageName,
  xpToNext,
  pct,
  greeting,
  affinities,
  recentRewards,
  totalStages,
}: PixelStageProps) {
  const [mood, setMood] = useState<CompanionMood>("idle");
  const [cheerCount, setCheerCount] = useState(0);

  const handlePoke = () => {
    setMood("celebrate");
    setCheerCount((n) => n + 1);
    window.setTimeout(() => setMood("idle"), 1600);
  };

  return (
    <section
      aria-label="내 도트 학습 파트너"
      className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center">
        {/* 레트로 픽셀 룸 스테이지 */}
        <button
          type="button"
          onClick={handlePoke}
          title="캐릭터를 눌러 인사해 보세요!"
          className="group relative flex h-52 flex-col items-center justify-end overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] p-4 text-center transition hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--accent) 14%, var(--surface-card-2)) 0%, color-mix(in srgb, var(--surface-card-2) 92%, transparent) 68%, color-mix(in srgb, var(--border-strong) 38%, var(--surface-card)) 68%, color-mix(in srgb, var(--border-hairline) 75%, var(--surface-card)) 100%)",
          }}
        >
          {/* 레트로 픽셀 창문/그리드 장식 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[68%] opacity-25"
            style={{
              backgroundImage:
                "linear-gradient(to right, var(--border-strong) 1px, transparent 1px), linear-gradient(to bottom, var(--border-strong) 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface-page)]/90 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-ink"
          >
            STAGE {stage}/{totalStages}
          </span>
          {cheerCount > 0 && mood === "celebrate" && (
            <span className="pointer-events-none absolute right-3 top-3 animate-bounce rounded-md bg-[var(--accent)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--on-accent)]">
              ★ 반가워요!
            </span>
          )}
          <div className="relative z-10 mb-1 transition-transform duration-150 group-hover:-translate-y-0.5">
            <PixelSprite spriteUrl={spriteUrl} mood={mood} scale={4} alt={`${stageName} 도트 캐릭터`} />
          </div>
          <span className="relative z-10 font-mono text-[11px] font-semibold text-ink-muted">클릭해 인사하기</span>
        </button>

        {/* 성장 정보 & 상태 패널 */}
        <div className="min-w-0 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold"
                style={{
                  background: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
                  color: "var(--text-primary)",
                  border: `1px solid color-mix(in srgb, ${accentColor} 45%, transparent)`,
                }}
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: accentColor }} />
                Lv.{stage} {stageName}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">{xp} XP</span>
              <span className="text-xs text-ink-muted">· {userName}님의 학습 파트너</span>
            </div>
            <p className="mt-2.5 text-base font-semibold leading-snug text-ink sm:text-lg">{greeting}</p>
            <p className="mt-1 text-xs text-ink-muted">{tagline}</p>
          </div>

          {/* 다음 진화 경험치 바 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink-secondary">
                {nextStageName ? `다음 진화: ${nextStageName}` : "최고 진화 단계 달성!"}
              </span>
              <span className="font-mono tabular-nums text-ink-muted">
                {nextStageName ? `${xpToNext} XP 남음 (${pct}%)` : "MAX"}
              </span>
            </div>
            <div
              className="h-3 overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card-2)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="캐릭터 진화 진행률"
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, pct)}%`,
                  background: `linear-gradient(90deg, ${accentColor}, var(--accent))`,
                }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-ink-muted">
              확인 문제 +10 · 출력 예측 +15 · 코딩 실습 +35 · 미니 프로젝트 +60 XP · 쉬었다 돌아와도 경험치는 줄어들지 않습니다.
            </p>
          </div>

          {/* 분야 친화도 & 최근 보상 */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
            {affinities.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-ink-muted">축적 에너지</span>
                {affinities.slice(0, 4).map((a) => (
                  <Link
                    key={a.slug}
                    href={`/fields/${a.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2.5 py-0.5 text-[11px] text-ink-secondary transition hover:border-[var(--border-strong)] hover:text-ink"
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />
                    <span>{a.title}</span>
                    <span className="font-mono tabular-nums text-ink-muted">{a.xp}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <span className="text-ink-muted">첫 자동 채점 문제를 풀면 분야별 에너지 배지가 쌓입니다.</span>
            )}
            {recentRewards.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-ink-muted">최근 성장</span>
                {recentRewards.slice(0, 2).map((r, i) => (
                  <span key={i} className="rounded-full bg-[var(--surface-card-2)] px-2 py-0.5 text-[11px] text-ink-secondary">
                    {r.fieldTitle} · {REWARD_LABEL[r.sourceKind]} <strong className="font-mono text-[var(--status-good)]">+{r.xpDelta}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
