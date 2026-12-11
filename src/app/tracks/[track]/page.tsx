import { notFound, permanentRedirect } from "next/navigation";
import { LEGACY_TRACK_TO_FIELD, type FieldSlug } from "@/content/catalog";
import { fieldHref } from "@/lib/routes";

export default async function LegacyTrackPage({ params }: PageProps<"/tracks/[track]">) {
  const { track } = await params;
  const fieldSlug = (LEGACY_TRACK_TO_FIELD as Record<string, FieldSlug | undefined>)[track];
  if (!fieldSlug) notFound();
  permanentRedirect(fieldHref(fieldSlug));
}
