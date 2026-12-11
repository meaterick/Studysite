import { notFound, permanentRedirect } from "next/navigation";
import { getModule } from "@/content/course";
import { assignmentHref } from "@/lib/routes";

export default async function LegacyAssignmentPage({ params }: PageProps<"/modules/[module]/assignment">) {
  const { module: slug } = await params;
  const mod = getModule(slug);
  if (!mod) notFound();
  permanentRedirect(assignmentHref(mod.slug));
}
