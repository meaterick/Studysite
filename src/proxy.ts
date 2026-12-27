import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LANG_COOKIE, LANG_HEADER, isLang, isUntranslated, splitLang, withLang } from "@/i18n/config";
import { publicOrigin } from "@/lib/publicOrigin";
import { inspectRequestPath, logPath } from "@/lib/security/catalog";
import { clientIp, deviceLabel, type SecurityContext } from "@/lib/security/context";
import { blockedResponse, blockingRule } from "@/lib/security/gate";
import { checkSession, createSession, touchSession, type SessionCheck } from "@/lib/security/sessions";
import { recordSecurityEvent } from "@/lib/security/signals";
import { decryptSession, encryptSession, SESSION_COOKIE, sessionCookieOptions, type SessionPayload } from "@/lib/session";

const PUBLIC_IMAGE_PATHS = new Set(["/images/aegis-mark.svg", "/images/aegis-oauth-logo.png"]);
const PUBLIC_STATIC_PATHS = new Set([
  "/favicon.ico", "/apple-icon.png", "/icon.svg", "/manifest.webmanifest", "/brand/icon-192.png", "/brand/icon-512.png", "/brand/icon-maskable-512.png",
  "/pyodide-worker.js", "/c-worker.js", "/js-worker.js", "/web-sandbox.html", "/api/health",
]);
const INDUCED_NOTE = "다른 사이트가 유도한 요청 · 균형 정책에서는 단독으로 차단하지 않음";

type Auth = { payload: SessionPayload | null; check: SessionCheck | null };

/** 쿠키 서명(JWT) 확인 뒤 DB 확인(계정·세션 버전·세션 폐기·유휴 만료). DB를 읽지 못하면 check = null(로그인 안 된 것으로 다루되 쿠키는 지우지 않는다). */
async function authenticate(token: string | undefined): Promise<Auth> {
  const payload = await decryptSession(token);
  if (!payload) return { payload: null, check: { ok: false, reason: "missing" } };
  try {
    return { payload, check: checkSession(payload) };
  } catch {
    return { payload, check: null };
  }
}

// 요청 입구. 순서: IP 차단 → 민감 경로 탐색(404) → 허용 메서드 → 외부 출처 변경 요청(CSRF) → 정적 파일 통과 →
// 언어 주소 → 세션 확인(위조·폐기 쿠키는 지운다) → 로그인·권한이 필요한 영역 → 요청마다 새 nonce의 CSP.
// 하는 일은 메모리 조회와 SQLite 기본키 조회 두 번뿐이다(Next.js 권장: Proxy에서 느린 작업을 하지 않는다).
// 실제 권한 확인은 각 페이지·서버 액션이 requireUser/requireAdmin으로 다시 한다 — Proxy는 1차 방어선일 뿐이다.
export async function proxy(req: NextRequest) {
  // 언어 표시(/en, /zh, /es)를 뗀 경로로 모든 것을 판단한다. 화면은 언어마다 따로 있지 않고, 언어는 헤더로 넘긴다.
  const { lang, path: pathname } = splitLang(req.nextUrl.pathname);
  const local = (path: string) => new URL(withLang(lang, path), publicOrigin(req));
  // 다른 사이트가 방문자의 브라우저로 보내게 한 요청(<img src="/.env">, 외부 폼 제출 등)은 거절·기록하고 '유도 요청'(soft) 계열로 센다.
  // 그래야 균형 정책에서 공격자가 남의 브라우저로 학교·회사 IP를 자동 차단시킬 수 없고, 이 헤더를 꾸민 도구도 점수에서 빠지지 않는다.
  const ctx: SecurityContext = { ip: clientIp(req.headers), method: req.method, path: pathname, induced: isBrowserInduced(req) };
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  let auth: Auth | undefined;
  const session = async () => (auth ??= await authenticate(token));
  const verifiedAdmin = async () => {
    if (!token) return false;
    const { check } = await session();
    return !!check?.ok && check.user.role === "admin";
  };

  // 1) IP 차단(정적 파일 포함). 현재 DB 기준 관리자는 공유 IP가 잘못 막혀도 들어와 풀 수 있다.
  const rule = blockingRule(ctx.ip);
  if (rule && !(await verifiedAdmin())) {
    recordSecurityEvent("ip_blocked", { ...ctx, path: "/ip-blocked", status: 403, detail: `요청 경로 ${logPath(pathname)}` });
    return blockedResponse(rule);
  }

  // 2) 환경 파일·Git·관리 도구 탐색: 항상 404. 운영자 본인의 점검은 위험 점수에 넣지 않는다.
  const probe = inspectRequestPath(pathname);
  if (probe) {
    recordSecurityEvent("probe", { ...ctx, status: 404, detail: `${probe.category} · ${probe.reason}${ctx.induced ? ` · ${INDUCED_NOTE}` : ""}`, skipDetection: await verifiedAdmin() });
    return new NextResponse(null, { status: 404 });
  }

  // 3) 서비스가 쓰지 않는 메서드
  if (!["GET", "HEAD", "OPTIONS", "POST"].includes(req.method)) {
    // 다른 출처의 페이지는 사전 요청(preflight) 없이 이런 메서드를 보낼 수 없다. 유도 헤더가 붙어 있어도 꾸민 것이다.
    recordSecurityEvent("request_rejected", { ...ctx, induced: false, status: 405, skipDetection: await verifiedAdmin() });
    return new NextResponse(null, { status: 405, headers: { Allow: "GET, HEAD, OPTIONS, POST", "Cache-Control": "no-store" } });
  }

  // 4) 다른 사이트에서 보낸 변경 요청(서버 액션·로그아웃 포함)
  if (req.method === "POST") {
    const origin = req.headers.get("origin");
    const fetchSite = req.headers.get("sec-fetch-site");
    const validOrigin = origin === publicOrigin(req);
    if ((origin && !validOrigin) || fetchSite === "cross-site" || (!validOrigin && fetchSite !== "same-origin")) {
      recordSecurityEvent("csrf_rejected", { ...ctx, status: 403, detail: ctx.induced ? INDUCED_NOTE : "" });
      return new NextResponse(null, { status: 403 });
    }
  }

  // 5) 정적 파일·상태 확인은 IP 차단만 거치고 세션 확인·CSP 없이 통과한다.
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/sprites/") ||
    PUBLIC_STATIC_PATHS.has(pathname) ||
    PUBLIC_IMAGE_PATHS.has(pathname)
  ) {
    // 파일은 언어 표시가 없는 주소 하나로만 준다(실행 워커의 CSP가 그 주소에 걸려 있다).
    return lang === "ko" ? NextResponse.next() : new NextResponse(null, { status: 404 });
  }

  // 6) 언어. 번역하지 않는 영역(운영자 화면, API)에는 언어 표시가 없고, 고른 언어가 있으면 언어 표시가 없는 주소도 그 언어로 연다.
  const preferred = req.cookies.get(LANG_COOKIE)?.value;
  const target = lang !== "ko" && isUntranslated(pathname) ? pathname : lang === "ko" && isLang(preferred) && isDocumentRequest(req) ? withLang(preferred, pathname) : req.nextUrl.pathname;
  if (target !== req.nextUrl.pathname) {
    return NextResponse.redirect(new URL(target + req.nextUrl.search, publicOrigin(req)), { headers: { "Cache-Control": "private, no-store" } });
  }

  // 7) 세션
  const { payload, check } = token ? await session() : { payload: null, check: null };
  const user = check?.ok ? check.user : undefined;
  // 서명이 맞지 않거나 만료된 쿠키(위조 가능성)는 기록하고 지운다. 폐기·유휴 만료된 세션은 기록 없이 지운다.
  const clearCookie = !!token && (!payload || (!!check && !check.ok));
  if (token && !payload) recordSecurityEvent("invalid_session", { ...ctx, status: 200 });
  let renewed: string | undefined;
  if (check?.ok && payload) {
    const agent = deviceLabel(req.headers.get("user-agent"));
    if (check.session) touchSession(check.session, { ip: ctx.ip, agent });
    // 이전 버전이 발급한 쿠키(세션 id 없음)는 첫 페이지 이동에서 등록된 세션으로 바꾼다(기기 목록·개별 로그아웃 가능).
    else if (check.legacy && isDocumentRequest(req)) {
      try {
        const sid = createSession(check.user.id, { ip: ctx.ip, agent });
        renewed = await encryptSession({ uid: check.user.id, role: check.user.role, sv: check.user.sessionVersion, sid });
      } catch {
        // 바꾸지 못해도 이번 요청은 이전 쿠키로 계속한다.
      }
    }
  }
  const finish = (response: NextResponse) => {
    if (renewed) response.cookies.set(SESSION_COOKIE, renewed, sessionCookieOptions());
    else if (clearCookie) response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    return response;
  };
  const toLogin = () => {
    const url = local("/login");
    url.searchParams.set("from", withLang(lang, pathname));
    return finish(NextResponse.redirect(url));
  };

  if ((pathname === "/login" || pathname === "/signup") && user) {
    return finish(NextResponse.redirect(local("/account")));
  }

  // 구체적인 학습 자료(모듈·레슨·과제·진도·공개 화이트리스트 외 모든 레슨 이미지)는 로그인한 사용자만 볼 수 있습니다.
  if (isLearningArea(pathname)) {
    const imageRequest = pathname.startsWith("/images/");
    if (!user) return imageRequest ? finish(new NextResponse(null, { status: 401 })) : toLogin();
    if (imageRequest) {
      const response = NextResponse.next();
      response.headers.set("Cache-Control", "private, max-age=3600");
      return finish(response);
    }
  }

  const isAccountArea = pathname === "/account" || pathname.startsWith("/account/");
  const isOperatorArea = pathname === "/operator" || pathname.startsWith("/operator/");
  if ((isAccountArea || isOperatorArea) && !user) {
    if (isOperatorArea) recordSecurityEvent("auth_required", { ...ctx, status: 307 });
    return toLogin();
  }
  if (isOperatorArea && user && user.role !== "admin") {
    recordSecurityEvent("forbidden", { ...ctx, userId: user.id, status: 307 });
    return finish(NextResponse.redirect(local("/")));
  }

  // All HTML pages already render dynamically through the cookie-backed root layout.
  // Overwrite caller-controlled nonce/CSP headers; Next attaches this nonce to its own scripts.
  const nonce = randomBytes(24).toString("base64");
  const csp = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
    `connect-src 'self'${process.env.NODE_ENV === "production" ? "" : " ws: wss:"}`, "worker-src 'self' blob:",
    "frame-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ");
  // 이번 요청을 그리는 페이지도 바꾼(또는 지운) 세션 쿠키를 보게 한다.
  if (renewed) req.cookies.set(SESSION_COOKIE, renewed);
  else if (clearCookie) req.cookies.delete(SESSION_COOKIE);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set(LANG_HEADER, lang);
  // 언어 표시가 있는 주소를 그 화면으로 잇는 일은 next.config.ts의 rewrites가 한다.
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  return finish(response);
}

function isLearningArea(pathname: string): boolean {
  return (
    pathname.startsWith("/learn/") ||
    (pathname.startsWith("/images/") && !PUBLIC_IMAGE_PATHS.has(pathname))
  );
}

/** Fetch Metadata: 다른 사이트의 페이지가 이 브라우저로 보내게 한 요청인가. */
function isBrowserInduced(req: NextRequest): boolean {
  const site = req.headers.get("sec-fetch-site");
  return site === "cross-site" || site === "same-site";
}

/** 주소창 이동(문서 요청)만. 한 화면이 동시에 보내는 RSC·프리페치·이미지 요청마다 세션을 새로 만들지 않는다. */
function isDocumentRequest(req: NextRequest): boolean {
  if (req.method !== "GET" || req.headers.has("rsc") || req.headers.has("next-router-prefetch")) return false;
  const dest = req.headers.get("sec-fetch-dest");
  return dest ? dest === "document" : (req.headers.get("accept") ?? "").includes("text/html");
}

export const config = {
  // IP bans also apply to static files. Their post-gate auth path above stays inexpensive.
  matcher: ["/:path*"],
};
