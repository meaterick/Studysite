import "server-only";
import type { SecurityKind } from "./catalog";
import type { SecurityContext } from "./context";
import { logSecurityEvent } from "./events";
import { observeKind } from "./engine";

export { securityRequest, clientIp, type SecurityContext } from "./context";

/**
 * 보안 신호의 단일 입구: 기록(5분 묶음, 1초 단위 일괄 저장)과 위험 점수 반영을 함께 한다.
 * 실패해도 원래 요청의 결과(거절·허용)를 바꾸지 않는다.
 */
export function recordSecurityEvent(kind: SecurityKind, context: SecurityContext = {}): void {
  try {
    logSecurityEvent(kind, context);
  } catch {}
  try {
    observeKind(kind, context);
  } catch {
    const state = globalThis as unknown as { __aegisEngineErrorAt?: number };
    if (Date.now() - (state.__aegisEngineErrorAt ?? 0) > 60_000) {
      state.__aegisEngineErrorAt = Date.now();
      console.error("[security] risk engine unavailable");
    }
  }
}
