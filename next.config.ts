import type { NextConfig } from "next";
import { LANGS, SOURCE_LANG } from "./src/i18n/config";

const isDev = process.env.NODE_ENV !== "production";

// Static/API fallback policy. Dynamic HTML receives a fresh nonce policy from src/proxy.ts;
// framework scripts and the theme bootstrap carry the same nonce. Inline styles remain allowed
// for KaTeX/CodeMirror. Pyodide keeps a separate worker-only CDN/WASM policy below.
const SITE_CSP = [
  "default-src 'self'",
  `script-src 'self'${isDev ? " 'unsafe-inline' 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Build runs on GitHub-hosted runners (the OCI box only has 1GB RAM — not
  // enough headroom for `next build`). "standalone" bundles a minimal
  // server + pruned node_modules into .next/standalone so the OCI box only
  // ever has to run `node server.js`, never `npm install`/`next build`.
  output: "standalone",
  // images.unoptimized=true이므로 미사용 sharp/@img 네이티브 바이너리(~38 MB)를 standalone 번들에서 제외한다.
  outputFileTracingExcludes: {
    "/**": ["./node_modules/@img/**", "./node_modules/sharp/**"],
  },
  // 응답에 프레임워크 이름(x-powered-by: Next.js)을 싣지 않는다. 자동 스캐너가 버전별 취약점을 고르는 단서를 줄인다.
  poweredByHeader: false,
  experimental: {
    // 과제 제출(서버 액션)에 첨부 파일이 실린다: 파일 합계 9MB + 본문 여유분.
    // nginx의 client_max_body_size(.github/workflows/deploy.yml)와 함께 맞춰야 한다.
    serverActions: { bodySizeLimit: "10mb" },
    proxyClientMaxBodySize: "10mb",
  },
  async rewrites() {
    // 언어 표시(/en, /zh, /es)를 뗀 화면을 연다. 언어는 src/proxy.ts가 헤더로 넘긴다.
    // proxy.ts의 NextResponse.rewrite는 쓰지 않는다. 서버를 127.0.0.1로 켜고 HTTPS 뒤에 두면 바꾼 주소를 외부 주소로 여겨 다시 접속한다.
    const prefix = LANGS.filter((lang) => lang !== SOURCE_LANG).join("|");
    return { beforeFiles: [{ source: `/:lang(${prefix})/:path*`, destination: "/:path*" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    // 예전 화면 주소(즐겨찾기)를 새 주소로 보낸다. 예전 주차 주소(/weeks/...)는 src/app/weeks의 페이지가 맡는다.
    return [
      { source: "/feedback/review/:path*", destination: "/feedback#review", permanent: false },
      { source: "/operator/answers", destination: "/operator/members/answers", permanent: false },
      { source: "/operator/quiz-answers", destination: "/operator/content", permanent: false },
      { source: "/operator/quality-log", destination: "/operator/content", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // 모든 응답에 기본 보안 헤더: 위의 CSP, 다른 사이트가 이 사이트를 iframe에 넣지 못하게 하고(클릭재킹),
        // MIME 추측을 끄고, 외부로 나가는 Referer에 경로를 싣지 않는다. (HSTS는 HTTPS를 끝내는 nginx가 붙인다.)
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: SITE_CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), browsing-topics=()" },
          // 다른 사이트가 연 창과 window.opener로 이어지지 않게 한다(로그인은 팝업이 아니라 전체 페이지 이동이라 영향 없음).
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        // (아래 규칙이 위 규칙보다 뒤에 있어야 워커 응답의 CSP를 덮어쓴다.)
        // Python 실행 워커는 사용자가 쓴 코드를 돌린다. 워커 자신의 CSP로 Pyodide 고정 버전 CDN 외의
        // 모든 연결·스크립트 로드를 막아, 코드가 로그인 쿠키로 이 사이트에 요청하지 못하게 한다.
        source: "/pyodide-worker.js",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; script-src https://cdn.jsdelivr.net/pyodide/v0.29.5/full/ 'unsafe-eval' 'wasm-unsafe-eval'; " +
              "connect-src https://cdn.jsdelivr.net/pyodide/v0.29.5/full/; worker-src 'none'; frame-ancestors 'none'",
          },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
      {
        // C 실행 워커도 같은 방식으로 격리한다. 고정 버전 컴파일러를 받는 주소만 열고, JavaScript의 eval은 막는다.
        source: "/c-worker.js",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; script-src https://cdn.jsdelivr.net/npm/@yowasp/clang@22.0.0-git20695-13/gen/ 'wasm-unsafe-eval'; " +
              "connect-src https://cdn.jsdelivr.net/npm/@yowasp/clang@22.0.0-git20695-13/gen/; worker-src 'none'; frame-ancestors 'none'",
          },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
      {
        // JavaScript 실행 워커: 받을 것이 없으므로 모든 연결을 막고, 학습자의 코드를 실행할 eval만 연다.
        // 실행할 때마다 워커를, 채점할 때 항목마다 프레임을 새로 열므로 두 파일은 하루 동안 서버에 다시 묻지 않게 한다(버전은 lib/jsRunner.ts).
        source: "/js-worker.js",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'; worker-src 'none'; frame-ancestors 'none'" },
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
      {
        // 화면 실습(HTML·CSS·DOM)을 여는 빈 페이지. 주소창에 직접 열어도 sandbox 지시어 때문에 출처 없는 문서가 되어
        // 이 사이트의 쿠키와 저장소에 닿지 못한다. 네트워크 연결, 바깥 파일, 폼 전송, 다른 창 열기도 모두 막는다.
        source: "/web-sandbox.html",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value:
              "sandbox allow-scripts allow-forms; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; " +
              "img-src data: blob:; font-src data:; media-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'",
          },
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
    ];
  },
  images: {
    // 콘텐츠 이미지는 전부 이 저장소 안의 로컬 파일이고 반입 전에 이미 적당한
    // 크기로 줄여둔다. Next의 실시간 이미지 최적화(sharp)는 CPU/메모리를
    // 꽤 쓰는데, OCI 박스가 1GB RAM뿐이라 그 비용을 감수할 이유가 없다 —
    // <Image>는 그대로 두어 레이아웃 시프트 방지·지연 로딩 이점만 취한다.
    unoptimized: true,
  },
};

export default nextConfig;
