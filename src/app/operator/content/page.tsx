import Link from "@/components/Link";
import { requireAdmin } from "@/lib/dal";
import { MODULES } from "@/content/course";
import { FIELDS, fieldModuleCode } from "@/content/catalog";
import { descriptiveCountsByLesson, lessonCompletionCounts } from "@/lib/learningStore";
import { checkStatMap, LOW_FIRST_TRY, MIN_ANSWERS } from "@/lib/operatorStats";
import { countUsersByRole } from "@/lib/userStore";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "콘텐츠 · 정답과 통계" };

export default async function OperatorContentPage() {
  await requireAdmin("/operator/content");
  const stats = checkStatMap();
  const completions = lessonCompletionCounts();
  const answers = descriptiveCountsByLesson();
  const members = countUsersByRole().member;
  const lessons = MODULES.flatMap((m) => m.lessons);
  const totals = {
    lessons: lessons.length,
    checks: lessons.reduce((n, l) => n + l.checks.length, 0),
    exercises: lessons.reduce((n, l) => n + (l.exercises?.length ?? 0), 0),
    descriptive: lessons.reduce((n, l) => n + (l.descriptive?.length ?? 0), 0),
    predicts: lessons.reduce((n, l) => n + (l.predicts?.length ?? 0), 0),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader
        title="콘텐츠 · 정답과 통계"
        description={`분야 ${FIELDS.length}개 · 레슨 ${totals.lessons}개 · 확인 문제 ${totals.checks} · 코딩 실습 ${totals.exercises} · 출력 예측 ${totals.predicts}. 통계는 학습자 ${members}명의 기록 기준입니다.`}
      />
      <p className="mb-8 text-sm leading-relaxed text-ink-secondary">
        응답이 {MIN_ANSWERS}명 이상이고 첫 시도 정답률이 {Math.round(LOW_FIRST_TRY * 100)}% 미만인 확인 문제를 ‘점검’ 대상으로 표시합니다.
      </p>

      <div className="space-y-12 max-sm:space-y-8">
        {FIELDS.map((field) => {
          const modules = field.modules;
          if (modules.length === 0) return null;
          return (
            <section key={field.slug} aria-labelledby={`field-${field.slug}`}>
              <h2 id={`field-${field.slug}`} className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-ink">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: field.color }} />
                {field.title}
                <span className="text-xs font-normal text-ink-muted">· 모듈 {modules.length}개</span>
              </h2>
              <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)]">
                <table className="data-table stack-table">
                  <thead>
                    <tr>
                      {["모듈", "레슨", "확인", "실습", "점검", "완료 평균", "서술형", ""].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {modules.map((m) => {
                      const checks = m.lessons.reduce((n, l) => n + l.checks.length, 0);
                      const exercises = m.lessons.reduce((n, l) => n + (l.exercises?.length ?? 0), 0);
                      const low = m.lessons.reduce((n, l) => n + l.checks.filter((c) => stats.get(`${l.id}/${c.key}`)?.low).length, 0);
                      const avg = m.lessons.length ? m.lessons.reduce((n, l) => n + (completions.get(l.id) ?? 0), 0) / m.lessons.length : undefined;
                      const written = m.lessons.reduce((n, l) => n + (answers.get(l.id)?.total ?? 0), 0);
                      return (
                        <tr key={m.slug}>
                          <td className="min-w-[14rem]">
                            <Link href={`/operator/content/${m.slug}`} className="font-medium text-ink underline-offset-2 hover:underline max-sm:-my-2.5 max-sm:block max-sm:py-2.5">
                              <span className="mr-2 font-mono text-xs text-ink-muted">{fieldModuleCode(m.slug)}</span>
                              {m.title}
                            </Link>
                          </td>
                          <td data-label="레슨" className="tabular-nums text-ink-secondary">
                            {m.lessons.length}
                          </td>
                          <td data-label="확인" className="tabular-nums text-ink-secondary">
                            {checks}
                          </td>
                          <td data-label="실습" className="tabular-nums text-ink-secondary">
                            {exercises}
                          </td>
                          <td data-label="점검" className={`tabular-nums ${low > 0 ? "font-medium text-[var(--status-critical)]" : "text-ink-muted"}`}>
                            {low}
                          </td>
                          <td data-label="완료 평균" className="tabular-nums text-ink-secondary">
                            {avg === undefined ? "—" : `${avg.toFixed(1)}명`}
                          </td>
                          <td data-label="서술형" className="tabular-nums text-ink-secondary">
                            {written}
                          </td>
                          {/* 휴대폰에서는 모듈 이름이 같은 화면을 연다. */}
                          <td className="text-right max-sm:hidden">
                            <Link href={`/operator/content/${m.slug}`} className="btn btn-ghost btn-sm">
                              정답·통계
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
