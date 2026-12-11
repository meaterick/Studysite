import { permanentRedirect } from "next/navigation";

export default function LegacyProgressPage() {
  permanentRedirect("/");
}
