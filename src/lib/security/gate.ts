import "server-only";
import { NextResponse } from "next/server";
import { isGeoBlocked } from "./geo";
import { isBannableIp } from "./ip";
import { activeIpRule, ipEnforcementEnabled, type IpRule } from "./rules";

// 요청 입구의 IP 차단 판단. 규칙은 메모리 스냅숏에서 찾으므로(2초마다 리비전 한 줄 확인) 요청마다 DB를 읽지 않는다.

const holder = globalThis as unknown as { __aegisGateErrorAt?: number };

/** 차단 중인 IP면 그 규칙을 돌려준다. 규칙 저장소를 읽지 못하면 서비스를 막지 않는다(IP 차단은 보조 방어선이다). */
export function blockingRule(ip: string | undefined): IpRule | undefined {
  if (!ip || !ipEnforcementEnabled() || !isBannableIp(ip)) return undefined;
  try {
    const rule = activeIpRule(ip);
    return rule?.mode === "deny" ? rule : undefined;
  } catch {
    if (Date.now() - (holder.__aegisGateErrorAt ?? 0) > 60_000) {
      holder.__aegisGateErrorAt = Date.now();
      console.error("[security] ip rule store unavailable");
    }
    return undefined;
  }
}

/** 국외 접속 차단 대상이면 true(geo.ts). 예상하지 못한 오류가 나면 막지 않고 1분에 한 번만 알린다. */
export function geoBlocked(ip: string | undefined): boolean {
  try {
    return isGeoBlocked(ip);
  } catch {
    if (Date.now() - (holder.__aegisGateErrorAt ?? 0) > 60_000) {
      holder.__aegisGateErrorAt = Date.now();
      console.error("[security] geo gate unavailable");
    }
    return false;
  }
}

export function geoBlockedResponse(): NextResponse {
  return new NextResponse("한국에서만 이용할 수 있는 사이트입니다. 해외에서는 접속할 수 없습니다.\nThis site is available only in South Korea.\n", {
    status: 403,
    headers: { "cache-control": "private, no-store", "content-type": "text/plain; charset=utf-8" },
  });
}

export function blockedResponse(rule: IpRule): NextResponse {
  const seconds = rule.expires_at ? Math.max(1, Math.ceil((Date.parse(rule.expires_at) - Date.now()) / 1000)) : 3600;
  return new NextResponse("접근이 일시적으로 제한되었습니다. 잠시 후 다시 시도하거나 운영자에게 문의해 주십시오.", {
    status: 403,
    headers: { "cache-control": "private, no-store", "content-type": "text/plain; charset=utf-8", "retry-after": String(seconds) },
  });
}
