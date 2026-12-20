import "server-only";
import { ensureDb } from "./db";
import { startSecurityAutomation } from "./security/automation";
import { startEdgeMonitor } from "./security/edge";
import { startHostMonitor } from "./security/host";
import { validateSecurityConfig } from "./securityConfig";

// 서버가 요청을 받기 전에 한 번 실행한다(src/instrumentation.ts): 보안 설정을 확인하고 DB를 열어 마이그레이션을 끝낸 뒤,
// 웹 서버·호스트 수집과 보안 자동화 루프(30초: 차단 만료·사건 자동 종료·방어 단계 조정·점검·정리)를 시작한다.
// 여기서 실패하면 서버가 시작되지 않아 배포 스크립트의 상태 확인이 실패하고 이전 버전이 계속 서비스한다.
export function startDataServices(): void {
  const g = globalThis as unknown as { __aegisDataServices?: boolean };
  if (g.__aegisDataServices) return;

  validateSecurityConfig();
  ensureDb();
  // 수집기가 먼저 한 번 읽어야 자동화 루프의 첫 보안 점검이 수집 상태를 '읽지 못함'으로 잘못 기록하지 않는다(배포마다 생기던 거짓 경보).
  startHostMonitor();
  startEdgeMonitor();
  startSecurityAutomation();
  g.__aegisDataServices = true;
}
