"use server";

import { headers } from "next/headers";
import { refresh } from "next/cache";
import { requireAdmin } from "../dal";
import { clientIp } from "./context";
import { applySecurityChange } from "./management";

/**
 * 보안 센터의 모든 변경(IP 차단·허용·해제, 사건 처리, 정책, 국외 접속 차단, 방어 단계)이 지나는 서버 액션.
 * 화면을 거치지 않은 직접 호출도 막도록 여기서 관리자를 다시 확인하고, management.ts가 DB 기준으로 한 번 더 확인한다.
 * 본인 IP는 폼 값이 아니라 요청 헤더(nginx가 덮어쓴 X-Real-IP)에서만 읽는다.
 */
export async function manageSecurity(_prev: { ok: boolean; message: string } | null, formData: FormData): Promise<{ ok: boolean; message: string }> {
  const admin = await requireAdmin("/operator/security");
  const result = applySecurityChange(admin.id, clientIp(await headers()), formData);
  if (result.ok) refresh();
  return result;
}
