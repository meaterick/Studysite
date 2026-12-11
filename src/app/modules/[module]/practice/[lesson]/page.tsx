import { notFound, permanentRedirect } from "next/navigation";
import { getModule } from "@/content/course";
import { lessonHref } from "@/lib/routes";

export default async function LegacyPracticePage({ params }: PageProps<"/modules/[module]/practice/[lesson]">) {
  const { module: slug, lesson: lessonId } = await params;
  const mod = getModule(slug);
  const lesson = mod?.lessons.find((l) => l.id === lessonId);
  if (!mod || !lesson) notFound();
  permanentRedirect(lessonHref(mod.slug, lesson.id));
}
