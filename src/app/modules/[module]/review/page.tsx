import { notFound, permanentRedirect } from "next/navigation";
import { getModule } from "@/content/course";
import { moduleHref } from "@/lib/routes";

export default async function LegacyReviewPage({ params }: PageProps<"/modules/[module]/review">) {
  const { module: slug } = await params;
  const mod = getModule(slug);
  if (!mod) notFound();
  permanentRedirect(moduleHref(mod.slug));
}
