import { useLang } from "#i18n";
import { SOURCE_LANG } from "@/i18n/config";
import { KoreanOriginal } from "./LanguageSelect";

/** 번역한 학습 자료의 머리에 두는 안내. missing: 아직 번역하지 않은 글이 있다. */
export default function TranslationNote({ missing = false }: { missing?: boolean }) {
  const lang = useLang();
  if (lang === SOURCE_LANG) return null;
  return (
    <p className="mt-3 text-xs leading-relaxed text-ink-muted">
      {missing ? "자동 번역한 글이며, 아직 번역하지 않은 부분은 한국어로 보입니다." : "자동 번역한 글입니다."} <KoreanOriginal>한국어 원문 보기</KoreanOriginal>
    </p>
  );
}
