import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useTr } from "#i18n";
import { withLang } from "@/i18n/config";

// 화면 이동 링크. next/link 대신 이것을 쓴다(eslint.config.mjs가 확인한다).
// 이 사이트의 화면은 모두 요청할 때 만들고 loading 화면을 두지 않아서, 링크를 미리 받아도 본문은 오지 않는다. 그런데도 화면에 보이는
// 링크마다 요청이 나가 레슨 화면 하나를 여는 서버 부담이 두 배가 되므로, 누르기 전에는 받지 않는다.
// 사이트 안 주소에는 지금 언어의 표시(/en, /zh, /es)를 붙인다.
export default function Link({ prefetch = false, href, title, ...props }: ComponentProps<typeof NextLink>) {
  const tr = useTr();
  return <NextLink prefetch={prefetch} href={tr.lang !== "ko" && typeof href === "string" ? withLang(tr.lang, href) : href} title={title && tr(title)} {...props} />;
}
