import { permanentRedirect } from "next/navigation";
import { getLesson, getModule } from "@/content/course";
import { LEGACY_STAGE_LESSON, LEGACY_WEEK_ASSIGNMENT_MODULE } from "@/content/curriculum/legacy";
import { assignmentHref, lessonHref } from "@/lib/routes";

// 예전 8주 구성의 주소(/weeks/...)를 새 위치로 보낸다. 즐겨찾기나 예전 안내문의 링크가 끊기지 않게 하려는 것이다.
// - /weeks/<주차>/sections/<단계> → 그 단계를 이어받은 레슨
// - /weeks/<주차>/assignment → 그 주차 과제를 이어받은 모듈의 과제
// - 그 밖의 주소(주차 개요·실습·퀴즈·백지공부 등) → 커리큘럼
// API 라우트가 아니라 페이지로 두어, 다른 화면이 읽은 콘텐츠를 함께 쓴다(라우트로 두면 콘텐츠를 한 벌 더 읽는다).

function legacyTarget(path: string[]): string {
  const [week, page, id] = path;
  if (page === "sections" && id) {
    const lesson = getLesson(LEGACY_STAGE_LESSON[id] ?? "");
    if (lesson) return lessonHref(lesson.module, lesson.id);
  }
  if (page === "assignment" && week) {
    const mod = getModule(LEGACY_WEEK_ASSIGNMENT_MODULE[week] ?? "");
    if (mod?.assignment) return assignmentHref(mod.slug);
  }
  return "/fields";
}

export default async function LegacyWeekPage({ params }: PageProps<"/weeks/[[...path]]">) {
  const { path = [] } = await params;
  permanentRedirect(legacyTarget(path));
}
