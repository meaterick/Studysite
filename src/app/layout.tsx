import { headers } from "next/headers";
import type { Metadata } from "next";
import localFont from "next/font/local";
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
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { UserScopeProvider } from "@/components/UserScope";
import { getCurrentUser } from "@/lib/dal";

// 도트 글꼴: 갈무리11 Bold(SIL OFL 1.1, 라이선스는 ./fonts/Galmuri-OFL.md). 콩룡 마을(허브)처럼 이 글꼴을 쓰는
// 화면에서만 내려받도록 미리 불러오지 않는다. 12px의 정수 배일 때 도트가 가장 또렷하다.
const pixelFont = localFont({
  src: "./fonts/Galmuri11-Bold.woff2",
  weight: "700",
  display: "swap",
  preload: false,
  variable: "--font-pixel",
  fallback: ["Pretendard Variable", "Apple SD Gothic Neo", "sans-serif"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: {
    default: "meaterickedu | 다분야 자율 학습",
    template: "%s | meaterickedu",
  },
  description:
    "Python, 수학, 개발 도구, 데이터, 머신러닝, 딥러닝, LLM, 전자기학, 임베디드까지 — 원하는 분야를 골라 브라우저에서 바로 실습하며 성장하는 자율 학습 플랫폼 meaterickedu입니다.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang="ko"
      className={`h-full antialiased ${pixelFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          nonce={nonce}
          // Avoid a flash of the wrong theme: read the stored preference before paint.
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.setAttribute('data-motion','full');}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-page text-ink">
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
        </UserScopeProvider>
      </body>
    </html>
  );
}
