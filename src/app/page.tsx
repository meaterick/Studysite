import { createHash } from "node:crypto";
import Link from "next/link";
import { FIELDS, getField, type Field } from "@/content/catalog";
import { getLesson } from "@/content/course";
import { getCurrentUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress, lessonAutoProgress } from "@/lib/study";
import { fieldHref, learnHref } from "@/lib/routes";
import { getCompanionDefinition } from "@/lib/companion/catalog";
import { companionGreeting, josa } from "@/lib/companion/rules";
import { getCompanionSnapshot, getUserFields } from "@/lib/companion/engine";
import { getWorldSnapshot } from "@/lib/companion/economy";
import { startOfTodayKst } from "@/lib/companion/time";
import { townSeed } from "@/lib/companion/town";
import PixelStage from "@/components/companion/PixelStage";
import PixelSprite from "@/components/companion/PixelSprite";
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

function LearningHub({ userId, userName }: { userId: string; userName: string }) {
  const record = getLearningRecord(userId);
  const world = getWorldSnapshot(userId);
  const now = world.now;
  const snapshot = getCompanionSnapshot(userId, now);
  const def = getCompanionDefinition(snapshot.characterId);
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

  const greeting = companionGreeting({
    stage: snapshot.stage,
    xp: snapshot.xp,
    userName,
    topFieldTitle: affinities[0]?.title,
    sleepy: snapshot.sleepy,
    seed: snapshot.greetingSeed,
  });
  const album = def.stages.map((s) => ({
    stage: s.stage,
    name: s.name,
    minLevel: s.minLevel,
    tagline: s.tagline,
    spriteUrl: s.spriteUrl,
  }));

  const recentRewards = snapshot.recentRewards.map((r) => ({
    sourceKind: r.sourceKind,
    fieldTitle: getField(r.fieldSlug)?.title ?? r.fieldSlug,
    xpDelta: r.xpDelta,
  }));

  // 콩룡 마을: 최근 보상은 하늘에서 내려오는 간식 꾸러미가 된다. 본 꾸러미는 브라우저가 기억한다(사용자마다 다른 이름).
  const todayStart = startOfTodayKst(now);
  const parcels = snapshot.recentRewards.map((r) => ({
    id: `${r.sourceKind}:${r.sourceId}`,
    kind: r.sourceKind,
    field: r.fieldSlug,
    xp: r.xpDelta,
    at: r.createdAt,
    today: r.createdAt >= todayStart,
  }));
  const townKey = createHash("sha256").update(`kong-town:${userId}`).digest("hex").slice(0, 16);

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

      {/* 콩룡의 방 */}
      <PixelStage
        userName={userName}
        view={snapshot.view}
        greeting={greeting}
        sleepy={snapshot.sleepy}
        todaySnackCount={snapshot.todaySnackCount}
        album={album}
        affinities={affinities}
        recentRewards={recentRewards}
        wallet={world.wallet}
        inventory={world.inventory}
        now={now}
        townSeed={townSeed(townKey)}
        festival={world.festival}
        parcels={parcels}
        storageKey={`kong-town:${townKey}`}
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
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] px-6 py-10 text-center">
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
  const def = getCompanionDefinition();
  const totalLessons = FIELDS.reduce((n, f) => n + f.lessons.length, 0);
  const totalAuto = FIELDS.reduce((n, f) => n + f.checksTotal + f.exercisesTotal + f.predictsTotal, 0);
  const showcaseMoods = ["idle", "love", "celebrate", "studying", "idle", "celebrate"] as const;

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
            <span className="text-[var(--accent)]">함께 성장</span>하세요
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-secondary sm:text-base">
            Python, 수학, 데이터, 머신러닝, 딥러닝, LLM, 전자기학, 임베디드까지 {FIELDS.length}개 분야·{totalLessons}개 레슨이 잠금 없이 동등하게 열려 있습니다. 왼쪽에서 개념을 읽고 오른쪽에서 코드를 실행·채점할 때마다 아기 용 {josa(def.species, "이/가")} 공부 간식을 받아먹고 알에서 깨어나 쑥쑥 자랍니다.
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

        {/* 콩룡 성장 미리보기 카드 */}
        <div className="glass-card relative overflow-hidden p-6">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-ink">PIXEL PARTNER EVOLUTION</span>
            <span className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2.5 py-0.5 font-mono text-[11px] text-ink-muted">
              {def.stages.length} STAGES · 무처벌 성장
            </span>
          </div>
          <ol
            className="mt-4 grid grid-cols-3 gap-x-2 gap-y-3 rounded-2xl p-4 text-center ring-1 ring-[var(--border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--accent) 12%, var(--surface-card-2)) 0%, var(--surface-card-2) 100%)",
            }}
          >
            {def.stages.map((st, idx) => (
              <li key={st.stage} className="flex flex-col items-center">
                <PixelSprite spriteUrl={st.spriteUrl} mood={showcaseMoods[idx % showcaseMoods.length]} scale={2} alt={st.name} />
                <span className="mt-1 font-mono text-[10px] font-bold text-ink-muted">Lv.{st.minLevel}</span>
                <span className="text-[11px] font-semibold text-ink">{st.name}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
            확인 문제는 쿠키, 출력 예측은 딸기, 코딩 실습은 컵케이크! 문제를 처음 맞힐 때마다 {josa(def.species, "이/가")} 간식을 받아먹고 레벨이 올라요. 이름도 지어 주고 쓰다듬어 줄 수 있어요. 며칠 쉬었다 와도 경험치는 줄지 않고, 낮잠을 자며 기다립니다.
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
            body: "이미 맞힌 문제도 ‘다시 풀기’로 언제든 복습할 수 있으며, 자동 채점을 통과하면 콩룡이 간식을 받아먹으며 바로 기뻐합니다.",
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
