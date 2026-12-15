import type { CSSProperties } from "react";
import Link from "next/link";
import FieldPinButton from "@/components/companion/FieldPinButton";
import { CoinIcon } from "@/components/companion/SnackIcon";
import { josa } from "@/lib/companion/rules";
import { COIN_NAME } from "@/lib/companion/shop";
import { THEME_SPRITES } from "@/lib/companion/world";
import type { ThemeId } from "@/lib/companion/shop";

export interface QuestField {
  slug: string;
  code: string;
  title: string;
  color: string;
  summary: string;
  href: string;
  done: number;
  total: number;
  pct: number;
  modules: number;
  lessons: number;
  next?: { href: string; title: string; started: boolean };
}

const PIN_COLORS = ["#ff6f9a", "#6f8cf6", "#f4b63c", "#5fd3a6", "#b49cf6"];

/**
 * 콩룡 마을 땅 아래 흙 단면에 꽂힌 퀘스트 게시판. 담아 둔 분야는 쪽지로, 나머지 분야는 작은 팻말로 보여 준다.
 * 문제를 풀면 간식(경험치)과 콩알을 받으므로 "이어서 학습"이 곧 마을로 돌아가는 퀘스트다.
 */
export default function QuestBoard({ theme, myFields, otherFields }: { theme: ThemeId; myFields: QuestField[]; otherFields: QuestField[] }) {
  const soilTop = THEME_SPRITES[theme].soilTop;
  return (
    <section id="quest-board" aria-labelledby="quest-board-heading" className="village-soil scroll-mt-16">
      <div
        aria-hidden="true"
        className="village-soil-top"
        style={{ backgroundImage: `url(${soilTop.url})`, backgroundSize: `calc(var(--px) * ${soilTop.w}) calc(var(--px) * ${soilTop.h})` }}
      />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <div className="quest-sign mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h2 id="quest-board-heading" className="text-[24px] leading-tight">
              퀘스트 게시판
            </h2>
            <p className="mt-0.5 inline-flex flex-wrap items-center gap-1">
              내 학습 분야 {myFields.length}개 · 문제를 처음 맞히면 간식과 <CoinIcon /> {josa(COIN_NAME, "을/를")} 받아요
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            <Link href="/search" className="px-btn px-btn-sm">
              주제 검색
            </Link>
            <Link href="/fields" className="px-btn px-btn-sm px-btn-sky">
              전체 9개 분야
            </Link>
          </div>
        </div>

        {myFields.length === 0 ? (
          <div className="quest-note mx-auto mt-10 max-w-md px-5 pb-5 pt-6 text-center" style={{ "--pin": PIN_COLORS[0] } as CSSProperties}>
            <p>아직 담아 둔 학습 분야가 없어요.</p>
            <p className="mt-1 text-[var(--ink-soft)]">아래 팻말에서 관심 있는 분야를 담거나 바로 첫 레슨을 열어 보세요. 모든 분야는 잠금 없이 열려 있어요.</p>
          </div>
        ) : (
          <ul className="mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {myFields.map((f, i) => (
              <li
                key={f.slug}
                className="quest-note px-4 pb-4 pt-5"
                style={{ "--pin": PIN_COLORS[i % PIN_COLORS.length] } as CSSProperties}
              >
                <div className="flex items-start justify-between gap-2">
                  <Link href={f.href} className="min-w-0 hover:underline">
                    <span className="inline-flex items-center gap-1.5 text-[var(--ink-soft)]">
                      <span aria-hidden="true" className="inline-block h-2 w-2" style={{ background: f.color }} />
                      {f.code}
                    </span>
                    <span className="block text-[24px] leading-tight">{f.title}</span>
                  </Link>
                  <FieldPinButton fieldSlug={f.slug} initialPinned={true} pixel />
                </div>
                <div className="mt-3">
                  <p className="flex justify-between text-[var(--ink-soft)]">
                    <span>자동 채점 진행</span>
                    <span>
                      {f.done}/{f.total} ({f.pct}%)
                    </span>
                  </p>
                  <div
                    className="px-bar mt-1"
                    role="progressbar"
                    aria-label={`${f.title} 진행률`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={f.pct}
                    style={{ "--fill": f.pct === 100 ? "#5fd3a6" : f.color } as CSSProperties}
                  >
                    <span style={{ width: `${Math.max(3, f.pct)}%` }} />
                  </div>
                </div>
                {f.next && (
                  <p className="mt-2.5 truncate text-[var(--ink-soft)]">
                    다음: <span className="text-[var(--ink)]">{f.next.title}</span>
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <Link href={f.href} className="underline decoration-2 underline-offset-4">
                    모듈 목록
                  </Link>
                  {f.next && (
                    <Link href={f.next.href} className="px-btn px-btn-mint px-btn-sm">
                      {f.next.started ? "이어서 학습 ▶" : "시작하기 ▶"}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {otherFields.length > 0 && (
          <div className="mt-14">
            <h3 className="px-kicker">다른 분야 둘러보기</h3>
            <ul className="mt-4 grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {otherFields.map((f) => (
                <li key={f.slug} className="quest-sign flex flex-col px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={f.href} className="min-w-0 hover:underline">
                      <span className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="inline-block h-2 w-2" style={{ background: f.color }} />
                        {f.title}
                      </span>
                    </Link>
                    <FieldPinButton fieldSlug={f.slug} initialPinned={false} pixel />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[#5e3a2c]">{f.summary}</p>
                  <p className="mt-auto flex items-center justify-between pt-2 text-[#5e3a2c]">
                    <span>
                      모듈 {f.modules} · 레슨 {f.lessons}
                    </span>
                    <Link href={f.href} className="text-[#3a2418] underline decoration-2 underline-offset-4">
                      살펴보기 →
                    </Link>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
