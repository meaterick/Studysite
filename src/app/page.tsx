import { cookies } from "next/headers";
import Link from "@/components/Link";
import { FIELDS, type Field } from "@/content/catalog";
import { getLesson } from "@/content/course";
import { getCurrentUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, lessonAutoProgress } from "@/lib/study";
import { fieldHref, learnHref } from "@/lib/routes";
import { REWARD_XP, XP_PER_UNIT, heroGreeting, josa } from "@/lib/companion/rules";
import { getCompanionSnapshot, getUserFields, townKeyOf } from "@/lib/companion/engine";
import { BUILD_ITEMS, GATHER_YIELD, STARTER_ENERGY, TOWN_TIERS, civComplete, townSeed } from "@/lib/companion/town";
import { TOWN_GUIDE_COOKIE, TOWN_INCOME_COOKIE, parseTownIncome, townGuideCookie, townGuideSeen, townIncomeCookie } from "@/lib/companion/townCookie";
import PixelStage from "@/components/companion/PixelStage";
import TownShowcase from "@/components/companion/TownShowcase";
import { EnergyIcon } from "@/components/companion/PixelIcons";
import FieldPinButton from "@/components/companion/FieldPinButton";
import Icon from "@/components/Icon";

export const metadata = {
  title: "meaterickedu | 다분야 자율 학습",
};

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

  // 콩 마을: 지난번 허브에 온 뒤 문제를 맞혀 새로 생긴 기운은 콩이가 알린다. 어디까지 알렸는지는 쿠키가 기억한다
  // (처음이거나 다른 사람의 쿠키면 알리지 않고 인사만 한다). 무엇을 배웠는지(분야)는 마을과 상관없다.
  const town = snapshot.town;
  const townKey = townKeyOf(userId);
  const jar = await cookies();
  const seenIncome = parseTownIncome(jar.get(TOWN_INCOME_COOKIE)?.value, townKey);
  const gained = seenIncome === null ? 0 : Math.max(0, town.income - seenIncome);
  const incomeCookie = seenIncome !== town.income ? townIncomeCookie(townKey, town.income) : null;
  const greeting = heroGreeting({
    tier: town.era,
    empty: town.items.length === 0,
    civDone: civComplete(town.items, town.era),
    heroName: snapshot.village.heroName,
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
  const studyHref = nextField && nextLesson ? learnHref(nextField.slug, nextLesson.module, nextLesson.id) : null;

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
            전체 {FIELDS.length}개 분야
          </Link>
        </div>
      </div>

      {/* 콩 마을: 야생 숲의 맨몸 콩이 하나에서 시작해, 문제를 맞혀 생긴 기운으로 숲에서 재료를 모아 문명을 일으킨다 */}
      <PixelStage
        userName={userName}
        village={snapshot.village}
        town={town}
        gained={gained}
        greeting={greeting}
        sleepy={snapshot.sleepy}
        now={now}
        townSeed={townSeed(townKey)}
        incomeCookie={incomeCookie}
        storageKey={`kong-town:${townKey}`}
        studyHref={studyHref}
        guideOpen={!guideSeen || town.items.length === 0}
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
              아래 {FIELDS.length}개 분야 중 관심 있는 분야를 담거나 바로 첫 레슨을 열어 보세요. 모든 분야는 잠금 없이 동등하게 열려 있습니다.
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
  const checkUnits = Math.floor(REWARD_XP.check_pass / XP_PER_UNIT);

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
            Python, 수학, 데이터, 머신러닝, 딥러닝, LLM, 전자기학, 임베디드, 운영체제, 웹 개발, C 언어, 논리회로, 컴퓨터 구조론까지 {FIELDS.length}개 분야·{totalLessons}개 레슨이 잠금 없이 동등하게 열려 있습니다. 왼쪽에서 개념을 읽고 오른쪽에서 코드를 실행·채점할 때마다 콩이의 기운이 생기고, 그 기운으로 야생 숲에서 재료를 모아 나만의 마을을 마음대로 지어 갑니다.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login" className="btn btn-primary btn-lg">
              Google로 시작하기
            </Link>
            <Link href="/fields" className="btn btn-secondary btn-lg">
              {FIELDS.length}개 분야 둘러보기
            </Link>
          </div>
          <p className="mt-4 text-xs text-ink-muted">
            설치 없이 브라우저에서 바로 Python·C 실행 · 자동 채점 문항 {totalAuto.toLocaleString()}개 · 카탈로그 전체 공개
          </p>
        </div>

        {/* 콩 마을 짓기 미리보기 카드 */}
        <div className="glass-card relative overflow-hidden p-6">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-ink">PIXEL FOREST VILLAGE</span>
            <span className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2.5 py-0.5 font-mono text-[11px] text-ink-muted">
              {`짓기 ${BUILD_ITEMS.length}가지 · 시대 ${TOWN_TIERS.length}단계`}
            </span>
          </div>
          <div className="-mx-2 mt-3">
            <TownShowcase />
          </div>
          <ol className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5">
            {[
              { title: "문제 맞히기", body: `한 문제에 기운 ${checkUnits}부터` },
              { title: "숲에서 모으기", body: "나무·돌·열매" },
              { title: "짓고 발전하기", body: "과제를 지으면 새 시대" },
            ].map((step, i) => (
              <li key={step.title} className="flex items-start gap-1.5 text-[11px] leading-tight">
                {i === 0 ? (
                  <EnergyIcon size={14} className="mt-px" />
                ) : (
                  <span aria-hidden="true" className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] font-mono text-[9px] font-bold text-ink">
                    {i + 1}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="font-semibold text-ink">{step.title}</span>
                  <span className="block text-[10px] text-ink-muted">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[10px] leading-relaxed text-ink-muted">{TOWN_TIERS.map((t) => t.name).join(" → ")}</p>
          <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
            처음엔 야생 숲에 맨몸의 콩이 혼자예요. 문제를 처음 맞힐 때마다 기운이 생기고(처음 {josa(String(STARTER_ENERGY), "은/는")} 선물), 숲의 나무·바위·덤불을 누르면 콩이가 기운 하나로 나무·돌·열매를 {GATHER_YIELD}개씩 모아 와요. 모은 재료로 모닥불·천막부터 성·기차역·로켓까지 원하는 자리에 지어요. 시대의 과제를 모두 지으면 다음 시대가 열리고 콩이의 옷차림도 바뀌어요. 첫 집은 콩이의 집이고, 그다음 집부터 친구가 이사 와요. 벤 나무는 다시 자라고, 허물면 재료가 그대로 돌아와요.
          </p>
        </div>
      </section>

      {/* 3대 핵심 특징 */}
      <section aria-label="핵심 학습 구조" className="mt-16 grid gap-4 sm:grid-cols-3">
        {[
          {
            title: `${FIELDS.length}개 분야 완전 동등`,
            body: "필수/선택 계층이나 잠금 벽 없이 Python부터 C 언어·컴퓨터 구조론까지 원하는 분야를 자유롭게 선택해 시작합니다.",
          },
          {
            title: "2단 분할 통합 워크벤치",
            body: "왼쪽 본문과 오른쪽 Python·C 실습창을 한 화면에 두고, 페이지 이동 없이 읽고 바로 실행·채점합니다.",
          },
          {
            title: "재도전과 즉각 피드백",
            body: `이미 맞힌 문제도 ‘다시 풀기’로 언제든 복습할 수 있으며, 자동 채점을 통과하면 곧바로 콩이의 기운이 생겨 숲에서 마을 재료를 모을 수 있습니다.`,
          },
        ].map((item) => (
          <div key={item.title} className="glass-card p-5">
            <h2 className="text-sm font-bold text-ink">{item.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{item.body}</p>
          </div>
        ))}
      </section>

      {/* 전체 분야 공개 카탈로그 그리드 */}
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
