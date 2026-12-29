import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
// 글꼴은 npm 패키지(pretendard, @fontsource)에서 자체 호스팅한다. next/font/google은 빌드할 때마다 Google Fonts에서
// CSS·글꼴 파일을 내려받는데, 그 응답 형식에 따라 빌드가 실패한 적이 있어(Turbopack "queries have exactly one entry")
// 빌드가 외부 서비스에 의존하지 않게 했다. 글꼴 파일과 유니코드 구간 분할은 Google Fonts와 같다.
// 화면 글꼴: Pretendard Variable(유니코드 구간 분할로 필요한 글자만 내려받는다).
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "katex/dist/katex.min.css";
import "./globals.css";
import MobileTabBar from "@/components/MobileTabBar";
import SearchDialog from "@/components/SearchDialog";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { UserScopeProvider } from "@/components/UserScope";
import { FIELDS } from "@/content/catalog";
import { getCurrentUser } from "@/lib/dal";
import { fieldHref } from "@/lib/routes";
import { LanguageProvider } from "@/i18n/client";
import { HTML_LANG } from "@/i18n/config";
import { getTr } from "@/i18n/server";

const TITLE = "meaterickedu | 다분야 자율 학습";
const DESCRIPTION =
  "Python, 수학, 개발 도구, 데이터, 머신러닝, 딥러닝, LLM, 전자기학, 임베디드, 운영체제, 웹 개발, C 언어, 논리회로, 컴퓨터 구조론까지 — 원하는 분야를 골라 브라우저에서 바로 실습하며 성장하는 자율 학습 플랫폼 meaterickedu입니다.";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: { default: tr(TITLE), template: "%s | meaterickedu" }, description: tr(DESCRIPTION) };
}

export const viewport: Viewport = {
  // 카메라 자리가 있는 화면도 끝까지 쓴다. 가려지지 않게 하는 여백은 globals.css의 env(safe-area-inset-*)가 맡는다.
  // 두 손가락 확대는 막지 않는다.
  viewportFit: "cover",
  // 브라우저 주소창 색. 화면 모드를 직접 고르면 ThemeToggle이 그 색으로 바꾼다.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfcfe" },
    { media: "(prefers-color-scheme: dark)", color: "#08090c" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const tr = await getTr();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang={HTML_LANG[tr.lang]}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <script
          nonce={nonce}
          // Avoid a flash of the wrong theme: read the stored preference before paint.
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-page text-ink">
        <LanguageProvider lang={tr.lang}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--inverse-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--inverse-fg)] focus:shadow-lg"
          >
            본문으로 건너뛰기
          </a>
          <UserScopeProvider uid={user?.id ?? "guest"}>
            <SiteHeader />
            <main id="main-content" className="flex-1">{children}</main>
            <SiteFooter />
            <MobileTabBar />
            <SearchDialog shortcuts={FIELDS.map((f) => ({ title: tr(f.title), href: fieldHref(f.slug), color: f.color }))} />
          </UserScopeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
