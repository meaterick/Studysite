import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import Link from "next/link";
import { FIELDS, getField, type Field } from "@/content/catalog";
import { getLesson } from "@/content/course";
import { getCurrentUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, lessonAutoProgress } from "@/lib/study";
import { fieldHref, learnHref } from "@/lib/routes";
import { RESOURCES, RESOURCE_INFO, heroGreeting, type Resource } from "@/lib/companion/rules";
import { getCompanionSnapshot, getUserFields } from "@/lib/companion/engine";
import { startOfTodayKst } from "@/lib/companion/time";
import { BUILD_ORDER, FIELD_BUILDING_XP, FIELD_ORDER, TOWN_TIERS, townProgress, townSeed, tripsFor, type RewardJob } from "@/lib/companion/town";
import { TOWN_GUIDE_COOKIE, TOWN_SEEN_COOKIE, parseTownSeen, townGuideCookie, townGuideSeen, townSeenCookie } from "@/lib/companion/townCookie";
import PixelStage from "@/components/companion/PixelStage";
import TownShowcase from "@/components/companion/TownShowcase";
import { ResourceIcon } from "@/components/companion/PixelIcons";
import FieldPinButton from "@/components/companion/FieldPinButton";
import Icon from "@/components/Icon";

export const metadata = {
  title: "meaterickedu | 다분야 자율 학습",
};

/** 첫 화면 자원 설명: 자원마다 얻는 법 */
const RESOURCE_HOW: Record<Resource, string> = { wood: "나무 베기", stone: "바위 캐기", food: "열매·콩 거두기" };

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    return <LearningHub userId={user.id} userName={user.name} />;
  }
  return <PublicLanding />;
}

function resolveResumeLesson(field: Field, lastLessonId: string, record: ReturnType<typeof getLearningRecord>) {
  if (lastLessonId) {
    const remembered = getLesson(lastLessonId);
    if (remembered && field.modules.some((m) => m.slug === remembered.module)) {
      const p = lessonAutoProgress(remembered, record);
      if (p.total === 0 || p.done < p.total) return remembered;
    }
  }
  return (
    field.lessons.find((l) => {
      const p = lessonAutoProgress(l, record);
      return p.total > 0 && p.done < p.total;
    }) ?? field.lessons[0]
  );
}

async function LearningHub({ userId, userName }: { userId: string; userName: string }) {
  const record = getLearningRecord(userId);
  const snapshot = getCompanionSnapshot(userId);
  const now = snapshot.now;
  const userFields = getUserFields(userId);
  const userFieldMap = new Map(userFields.map((uf) => [uf.fieldSlug, uf]));

  // 분야별 친화도 정렬
  const affinities = Object.entries(snapshot.fieldAffinity)
    .map(([slug, xp]) => {
      const f = getField(slug);
      return f ? { slug: f.slug, title: f.title, color: f.color, xp } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x && x.xp > 0)
    .sort((a, b) => b.xp - a.xp);

  // 콩 마을: 지난번 허브에 온 뒤 받은 보상(최근 6건까지)은 콩이가 숲에 다녀올 일이 된다(보상마다 나무·돌·식량으로 나뉜다).
  // 어디까지 봤는지는 쿠키가 기억한다(처음이거나 다른 사람의 쿠키면 오늘 받은 보상만 모으러 간다).
  const townKey = createHash("sha256").update(`kong-town:${userId}`).digest("hex").slice(0, 16);
  const jar = await cookies();
  const seenMs = parseTownSeen(jar.get(TOWN_SEEN_COOKIE)?.value, townKey);
  const todayMs = Date.parse(startOfTodayKst(now));
  const rewards = snapshot.recentRewards
    .map((r) => ({ r, ms: Date.parse(r.createdAt) }))
    .filter((x) => Number.isFinite(x.ms) && x.r.xpDelta > 0);
  const unseen: RewardJob[] = rewards
    .filter(({ ms }) => (seenMs === null ? ms >= todayMs : ms > seenMs))
    .reverse()
    .map(({ r }) => ({ id: `${r.sourceKind}:${r.sourceId}`, kind: r.sourceKind, field: r.fieldSlug, xp: r.xpDelta }));
  const jobs = tripsFor(unseen, snapshot.xp);
  const newestMs = rewards.reduce((m, x) => Math.max(m, x.ms), 0);
  const seenCookie = newestMs > 0 && newestMs !== seenMs ? townSeenCookie(townKey, newestMs) : null;

  // 인사말은 모은 자원이 공사장에 닿기 전 마을(처음 그리는 모습)에 맞춘다.
  const shownXp = Math.max(0, snapshot.xp - jobs.reduce((n, j) => n + j.xp, 0));
  const greeting = heroGreeting({
    tier: townProgress(shownXp).tier.tier,
    xp: shownXp,
    heroName: snapshot.village.heroName,
    topFieldTitle: affinities[0]?.title,
    sleepy: snapshot.sleepy,
    seed: snapshot.greetingSeed,
  });

  // 내 학습 분야: 핀 고정되었거나 자동 채점 진행 이력이 있는 분야(최근 활동 순)
  const myFields = FIELDS.filter((f) => {
    const entry = userFieldMap.get(f.slug);
    if (entry) return entry.pinned;
    return fieldAutoProgress(f, record).done > 0;
  }).sort((a, b) => {
    const ua = userFieldMap.get(a.slug)?.updatedAt ?? "";
    const ub = userFieldMap.get(b.slug)?.updatedAt ?? "";
    return ub.localeCompare(ua);
  });

  const myFieldSlugs = new Set(myFields.map((f) => f.slug));
  const otherFields = FIELDS.filter((f) => !myFieldSlugs.has(f.slug));

  // 콩 마을 상자의 "문제 풀러 가기": 가장 최근에 공부한 분야의 다음 레슨(아직 고른 분야가 없으면 첫 분야의 첫 레슨)
  const nextField = myFields[0] ?? FIELDS[0];
  const nextLesson = nextField ? resolveResumeLesson(nextField, userFieldMap.get(nextField.slug)?.lastLesson ?? "", record) : undefined;
  const nextStudy =
    nextField && nextLesson
      ? { href: learnHref(nextField.slug, nextLesson.module, nextLesson.id), field: nextField.title, lesson: nextLesson.title }
      : null;

  // "키우는 법" 안내: 처음 온 날과, 아직 아무것도 짓지 않았을 때(첫 정답 전)에는 펼쳐 둔다
  const guideSeen = townGuideSeen(jar.get(TOWN_GUIDE_COOKIE)?.value, townKey);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">내 학습 허브</p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
            안녕하세요, {userName}님
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/search" className="btn btn-secondary btn-sm">
            주제 검색
          </Link>
          <Link href="/fields" className="btn btn-secondary btn-sm">
            전체 9개 분야
          </Link>
        </div>
      </div>

      {/* 콩 마을: 숲과 동물뿐인 야생에서 콩이 혼자 시작해, 문제를 풀 때마다 나무를 베고 돌을 캐 마을과 문명을 짓는다 */}
      <PixelStage
        userName={userName}
        village={snapshot.village}
        greeting={greeting}
        sleepy={snapshot.sleepy}
        affinities={affinities}
        now={now}
        townSeed={townSeed(townKey)}
        jobs={jobs}
        seenCookie={seenCookie}
        storageKey={`kong-town:${townKey}`}
        next={nextStudy}
        guideOpen={!guideSeen || snapshot.xp === 0}
        guideCookie={guideSeen ? null : townGuideCookie(townKey)}
      />

      {/* 내가 선택한 / 진행 중인 학습 분야 */}
      <section aria-labelledby="my-fields-heading" className="mt-12">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="my-fields-heading" className="section-title">
              내 학습 분야
            </h2>
            <p className="mt-1 text-xs text-ink-muted">관심 분야를 담아 두고 바로 이어서 학습할 수 있습니다.</p>
          </div>
          <span className="font-mono text-xs tabular-nums text-ink-muted">{myFields.length}개 선택됨</span>
        </div>

        {myFields.length === 0 ? (
          <div data-kong-perch="field" className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] px-6 py-10 text-center">
            <p className="text-sm font-medium text-ink">아직 담아 둔 학습 분야가 없습니다.</p>
            <p className="mt-1.5 text-xs text-ink-muted">
              아래 9개 분야 중 관심 있는 분야를 담거나 바로 첫 레슨을 열어 보세요. 모든 분야는 잠금 없이 동등하게 열려 있습니다.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myFields.map((field) => {
              const prog = fieldAutoProgress(field, record);
              const pct = Math.round(prog.ratio * 100);
              const entry = userFieldMap.get(field.slug);
              const resumeLesson = resolveResumeLesson(field, entry?.lastLesson ?? "", record);
              return (
                <article
                  key={field.slug}
                  data-kong-perch="field"
                  data-kong-label={field.title}
                  className="glass-card glass-card-interactive relative flex flex-col justify-between overflow-hidden p-5"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-24"
                    style={{
                      background: `radial-gradient(60% 100% at 95% 0%, color-mix(in srgb, ${field.color} 12%, transparent), transparent 72%)`,
                    }}
                  />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={fieldHref(field.slug)} className="group min-w-0">
                        <p className="flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
                          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: field.color }} />
                          <span>{field.code}</span>
                        </p>
                        <h3 className="mt-1 text-base font-bold tracking-[-0.02em] text-ink transition-colors group-hover:text-[var(--accent)]">
                          {field.title}
                        </h3>
                      </Link>
                      <FieldPinButton fieldSlug={field.slug} initialPinned={true} compact />
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums">
                        <span className="text-ink-secondary">자동 채점 진행</span>
                        <span className="font-mono text-ink-muted">
                          {prog.done}/{prog.total} ({pct}%)
                        </span>
                      </div>
                      <div className="meter">
                        <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--status-good)" : field.color }} />
                      </div>
                    </div>

                    {resumeLesson && (
                      <p className="mt-3 truncate text-xs text-ink-muted">
                        다음: <span className="text-ink-secondary">{resumeLesson.title}</span>
                      </p>
                    )}
                  </div>

                  <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                    <Link href={fieldHref(field.slug)} className="text-xs font-medium text-ink-muted transition hover:text-ink">
                      모듈 목록
                    </Link>
                    {resumeLesson && (
                      <Link href={learnHref(field.slug, resumeLesson.module, resumeLesson.id)} className="btn btn-primary btn-sm">
                        {prog.done > 0 ? "이어서 학습" : "시작하기"}
                        <Icon name="arrowRight" size={13} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 다른 분야 둘러보기 */}
      {otherFields.length > 0 && (
        <section aria-labelledby="explore-fields-heading" className="mt-14">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="explore-fields-heading" className="section-title">
              다른 분야 둘러보기
            </h2>
            <Link href="/fields" className="text-xs font-medium text-ink-muted transition hover:text-ink">
              상세 카탈로그 →
            </Link>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {otherFields.map((field) => (
              <div
                key={field.slug}
                data-kong-perch="field"
                data-kong-label={field.title}
                className="glass-card glass-card-interactive flex flex-col justify-between p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={fieldHref(field.slug)} className="group min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-ink group-hover:underline group-hover:underline-offset-4">
                        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: field.color }} />
                        {field.title}
                      </span>
                    </Link>
                    <FieldPinButton fieldSlug={field.slug} initialPinned={false} compact />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">{field.summary}</p>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] tabular-nums text-ink-muted">
                  <span>
                    모듈 {field.modules.length} · 레슨 {field.lessons.length}
                  </span>
                  <Link href={fieldHref(field.slug)} className="font-medium text-ink-secondary hover:text-ink">
                    살펴보기 →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function PublicLanding() {
  const totalLessons = FIELDS.reduce((n, f) => n + f.lessons.length, 0);
  const totalAuto = FIELDS.reduce((n, f) => n + f.checksTotal + f.exercisesTotal + f.predictsTotal, 0);
  const fieldTitles = Object.fromEntries(FIELDS.map((f) => [f.slug, f.title]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      {/* 히어로 */}
      <section className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)] lg:items-center">
        <div>
          <p className="kicker">meaterickedu · multi-field self-directed learning</p>
          <h1 className="mt-3 text-3xl font-bold leading-[1.15] tracking-[-0.04em] text-ink sm:text-5xl">
            원하는 분야를 골라,
            <br />
            브라우저에서 바로 실습하며
            <br />
            <span className="text-[var(--accent)]">마을을 지으며</span> 배우세요
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-secondary sm:text-base">
            Python, 수학, 데이터, 머신러닝, 딥러닝, LLM, 전자기학, 임베디드까지 {FIELDS.length}개 분야·{totalLessons}개 레슨이 잠금 없이 동등하게 열려 있습니다. 왼쪽에서 개념을 읽고 오른쪽에서 코드를 실행·채점할 때마다 작은 콩이가 나무를 베고 돌을 캐 와, 숲과 동물뿐인 야생에 나만의 마을과 문명을 한 채씩 지어 갑니다.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login" className="btn btn-primary btn-lg">
              Google로 시작하기
            </Link>
            <Link href="/fields" className="btn btn-secondary btn-lg">
              9개 분야 둘러보기
            </Link>
          </div>
          <p className="mt-4 text-xs text-ink-muted">
            설치 없이 브라우저에서 즉시 Python 실행 · 자동 채점 문항 {totalAuto.toLocaleString()}개 · 카탈로그 전체 공개
          </p>
        </div>

        {/* 콩 마을 짓기 미리보기 카드 */}
        <div className="glass-card relative overflow-hidden p-6">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-ink">PIXEL VILLAGE BUILDER</span>
            <span className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2.5 py-0.5 font-mono text-[11px] text-ink-muted">
              {`건물 ${BUILD_ORDER.length + FIELD_ORDER.length}채 · 문명 ${TOWN_TIERS.length}단계`}
            </span>
          </div>
          <div className="-mx-2 mt-3">
            <TownShowcase fieldTitles={fieldTitles} />
          </div>
          <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5">
            {RESOURCES.map((res) => (
              <li key={res} className="flex items-center gap-1.5 text-[11px] leading-tight">
                <ResourceIcon res={res} scale={1} />
                <span className="min-w-0">
                  <span className="font-semibold text-ink">{RESOURCE_INFO[res].name}</span>
                  <span className="block text-[10px] text-ink-muted">{RESOURCE_HOW[res]}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[10px] leading-relaxed text-ink-muted">{TOWN_TIERS.map((t) => t.name).join(" → ")}</p>
          <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
            처음엔 숲과 동물뿐인 야생에 콩이 혼자예요. 문제를 처음 맞힐 때마다 콩이가 나무를 베고 돌을 캐고 열매를 따 와 모닥불·천막·콩밭을 차례로 짓고, 집이 생기면 친구들이 이사 와요. 원시 시대에서 시작해 왕국·기계 시대를 지나 로켓을 쏘아 올리는 우주 시대까지 문명을 일궈요. 한 분야에서 {FIELD_BUILDING_XP} XP를 모으면 파이썬 학당 같은 그 분야 건물도 생겨요. 며칠 쉬어도 지은 건물은 그대로예요.
          </p>
        </div>
      </section>

      {/* 3대 핵심 특징 */}
      <section aria-label="핵심 학습 구조" className="mt-16 grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "9개 분야 완전 동등",
            body: "필수/선택 계층이나 잠금 벽 없이 Python부터 전자기학·임베디드까지 원하는 분야를 자유롭게 선택해 시작합니다.",
          },
          {
            title: "2단 분할 통합 워크벤치",
            body: "왼쪽 본문과 오른쪽 CodeMirror 6 + Pyodide 실습창을 한 화면에 두고, 페이지 이동 없이 읽고 바로 실행·채점합니다.",
          },
          {
            title: "재도전과 즉각 피드백",
            body: `이미 맞힌 문제도 ‘다시 풀기’로 언제든 복습할 수 있으며, 자동 채점을 통과하면 곧바로 콩이가 숲에서 나무를 베고 돌을 캐 마을을 짓습니다.`,
          },
        ].map((item) => (
          <div key={item.title} className="glass-card p-5">
            <h2 className="text-sm font-bold text-ink">{item.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{item.body}</p>
          </div>
        ))}
      </section>

      {/* 9개 분야 공개 카탈로그 그리드 */}
      <section aria-labelledby="landing-fields-heading" className="mt-20">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="landing-fields-heading" className="section-title">
              학습 분야 ({FIELDS.length})
            </h2>
            <p className="mt-1 text-xs text-ink-muted">로그인 전에도 모든 분야의 커리큘럼과 레슨 구성을 자유롭게 살펴볼 수 있습니다.</p>
          </div>
          <Link href="/fields" className="text-xs font-medium text-[var(--accent)] hover:underline">
            전체 카탈로그 보기 →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((field) => (
            <Link
              key={field.slug}
              href={fieldHref(field.slug)}
              className="glass-card glass-card-interactive group relative flex flex-col justify-between overflow-hidden p-5 hover:-translate-y-0.5"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-20"
                style={{
                  background: `radial-gradient(60% 100% at 95% 0%, color-mix(in srgb, ${field.color} 12%, transparent), transparent 72%)`,
                }}
              />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: field.color }} />
                    {field.code}
                  </span>
                  <span className="text-[11px] tabular-nums text-ink-muted">
                    레슨 {field.lessons.length}개
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold tracking-[-0.02em] text-ink group-hover:text-[var(--accent)]">
                  {field.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{field.summary}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {field.topics.slice(0, 3).map((t) => (
                  <span key={t} className="pill text-[11px]">
                    {t}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
