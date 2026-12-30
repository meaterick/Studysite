import { FIELDS, type Field } from "@/content/catalog";
import { getLesson } from "@/content/course";
import { getUserFields } from "@/lib/companion/engine";
import type { getLearningRecord } from "@/lib/learningStore";
import { learnHref } from "@/lib/routes";
import { fieldAutoProgress, lessonAutoProgress } from "@/lib/study";

type LearningRecord = ReturnType<typeof getLearningRecord>;

/** 이 분야에서 이어서 볼 레슨: 마지막에 보던 레슨을 아직 다 풀지 않았으면 그것, 아니면 덜 푼 첫 레슨 */
export function resumeLessonOf(field: Field, lastLessonId: string, record: LearningRecord) {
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

/** 홈과 콩 마을이 함께 쓰는 "이어서 학습": 내 분야(최근 활동 순)와, 가장 최근에 공부한 분야의 다음 레슨(고른 분야가 없으면 첫 분야의 첫 레슨) */
export function studyPlanOf(userId: string, record: LearningRecord) {
  const entries = new Map(getUserFields(userId).map((uf) => [uf.fieldSlug, uf]));
  // 내 학습 분야: 담아 두었거나 자동 채점 진행 이력이 있는 분야
  const myFields = FIELDS.filter((f) => entries.get(f.slug)?.pinned ?? fieldAutoProgress(f, record).done > 0).sort((a, b) =>
    (entries.get(b.slug)?.updatedAt ?? "").localeCompare(entries.get(a.slug)?.updatedAt ?? "")
  );
  const field = myFields[0] ?? FIELDS[0];
  const lesson = field && resumeLessonOf(field, entries.get(field.slug)?.lastLesson ?? "", record);
  return { entries, myFields, next: field && lesson ? { field, lesson, href: learnHref(field.slug, lesson.module, lesson.id) } : null };
}
