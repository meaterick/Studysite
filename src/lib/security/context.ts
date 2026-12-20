import "server-only";
import { normalizeIp } from "./ip";

export interface SecurityContext {
  ip?: string;
  userId?: string;
  method?: string;
  path?: string;
  status?: number;
  detail?: string;
  /** 탐지 점수에 넣지 않는다(검증된 운영자 요청·이미 거절한 요청) */
  skipDetection?: boolean;
  /** 다른 사이트가 유도했을 수 있는 요청(Fetch Metadata). 점수를 '유도 요청' 계열로 센다. */
  induced?: boolean;
  /** 신호가 실제로 생긴 시각(ms). 서버 로그처럼 늦게 읽는 출처에서 쓴다. */
  signalAt?: number;
}

/** 프록시가 덮어쓰는 X-Real-IP만, 그것도 TRUST_PROXY=1(루프백 nginx 뒤)일 때만 믿는다. */
export function clientIp(headers: Headers): string {
  return process.env.TRUST_PROXY === "1" ? normalizeIp(headers.get("x-real-ip")?.trim() ?? "") : "";
}

export function securityRequest(request: { headers: Headers; url?: string; method?: string }, userId?: string): SecurityContext {
  let pathname = "";
  try {
    pathname = request.url ? new URL(request.url).pathname : "";
  } catch {}
  return { ip: clientIp(request.headers), userId, method: request.method, path: pathname };
}

/** 기기 표시용 짧은 이름. 원문 User-Agent는 저장하지 않는다. */
export function deviceLabel(userAgent: string | null | undefined): string {
  const ua = (userAgent ?? "").slice(0, 512);
  if (!ua) return "알 수 없는 기기";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "삼성 인터넷"
    : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /curl|wget|python|httpx|go-http|node/i.test(ua) ? "스크립트" : "브라우저";
  const os = /Windows/.test(ua) ? "Windows" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android"
    : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "기타";
  return `${browser} · ${os}`;
}
