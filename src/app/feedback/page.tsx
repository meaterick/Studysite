import { permanentRedirect } from "next/navigation";

export default function LegacyFeedbackPage() {
  permanentRedirect("/");
}
