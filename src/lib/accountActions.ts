"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "./dal";
import { deleteSession } from "./session";
import { bumpSessionVersion, deleteUser } from "./userStore";
import { recordSecurityEvent, securityRequest } from "./securityEvents";

export type DeleteAccountState = { error: string } | null;

/** 현재 계정의 모든 기기 세션을 즉시 폐기하고 로그아웃한다. */
export async function logoutAllDevices(): Promise<void> {
  const user = await requireUser("/account");
  bumpSessionVersion(user.id);
  recordSecurityEvent("admin_change", {
    ...securityRequest({ headers: await headers(), method: "POST" }, user.id),
    path: "/account/logout-all",
    status: 200,
    detail: "사용자 요청으로 모든 기기 세션 무효화",
  });
  await deleteSession();
  redirect("/login");
}

/**
 * 로그인한 본인의 계정을 삭제(회원 탈퇴)한다. 확인은 화면의 확인 창에서 받는다.
 * 마지막 관리자 보호는 deleteUser()의 SQLite 트랜잭션 안에서 원자적으로 검증한다.
 */
export async function deleteMyAccount(): Promise<DeleteAccountState> {
  const user = await requireUser("/account");
  try {
    await deleteUser(user.id);
  } catch (err) {
    if (err instanceof Error && err.message === "LAST_ADMIN") {
      return { error: "마지막 관리자 계정은 탈퇴할 수 없습니다. 다른 관리자 계정이 남아 있어야 탈퇴할 수 있습니다." };
    }
    throw err;
  }
  recordSecurityEvent("admin_change", {
    ...securityRequest({ headers: await headers(), method: "POST" }, user.id),
    path: "/account/delete",
    status: 200,
    detail: `회원 자진 탈퇴 (${user.role})`,
  });
  await deleteSession();
  redirect("/");
}
