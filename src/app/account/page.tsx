import { getTr } from "@/i18n/server";
import { getCurrentSession, requireUser } from "@/lib/dal";
import { formatDate, formatDateTime } from "@/lib/datetime";
import { logoutAllDevices } from "@/lib/accountActions";
import { maskIp } from "@/lib/security/ip";
import { listUserSessions } from "@/lib/security/sessions";
import DeleteAccountButton from "@/components/account/DeleteAccountButton";
import DeviceSessions, { type DeviceSessionView } from "@/components/account/DeviceSessions";
import PageHeader from "@/components/PageHeader";

export const generateMetadata = async () => ({ title: (await getTr())("내 계정") });

const ROLE_LABEL: Record<string, string> = { admin: "관리자", member: "학습자" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const current = await getCurrentSession();
  const rows = [
    { k: "역할", v: ROLE_LABEL[user.role] ?? user.role },
    { k: "가입일", v: formatDate(user.createdAt) },
    { k: "로그인", v: "Google" },
  ];
  // 세션 id는 DB에 저장된 해시값이다(쿠키 값이 아니다). 화면에는 IP를 일부 가려서 보여 준다.
  const sessions: DeviceSessionView[] = listUserSessions(user.id).map((s) => ({
    id: s.id,
    device: s.agent || "알 수 없는 기기",
    network: maskIp(s.ip),
    lastSeen: formatDateTime(s.last_seen_at),
    since: formatDate(s.created_at),
    current: !!current && s.id === current.sessionId,
  }));

  return (
    <div className="mx-auto max-w-xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader title="내 계정" />

      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[var(--border-strong)] text-xl font-semibold text-ink">
          {user.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold tracking-[-0.02em] text-ink">{user.name}</p>
          <p className="truncate text-sm text-ink-muted">{user.email}</p>
        </div>
      </div>

      <dl className="rows mt-8 border-y border-[var(--border-hairline)] text-sm">
        {rows.map((r) => (
          <div key={r.k} className="flex items-baseline justify-between gap-6 py-3.5">
            <dt className="shrink-0 text-ink-muted">{r.k}</dt>
            <dd className="min-w-0 break-all text-right text-ink">{r.v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <form action="/logout" method="post" className="flex-1">
          <button className="btn btn-secondary w-full">로그아웃</button>
        </form>
        <form action={logoutAllDevices} className="flex-1">
          <button className="btn btn-ghost w-full border border-[var(--border-hairline)]">모든 기기 로그아웃</button>
        </form>
      </div>

      <section aria-labelledby="devices-heading" className="mt-14">
        <h2 id="devices-heading" className="text-sm font-semibold text-ink">
          로그인된 기기
        </h2>
        <p className="mb-4 mt-1 text-sm text-ink-muted">
          모르는 기기가 보이면 그 기기를 로그아웃하세요. 오래 쓰지 않은 기기는 자동으로 로그아웃됩니다(관리자 7일, 학습자 14일).
        </p>
        {sessions.length > 0 ? (
          <DeviceSessions sessions={sessions} />
        ) : (
          <p className="border-y border-[var(--border-hairline)] py-3.5 text-sm text-ink-muted">기기 목록은 다음 로그인부터 표시됩니다.</p>
        )}
      </section>

      <section aria-labelledby="danger-heading" className="mt-20 border-t border-[var(--border-hairline)] pt-8">
        <h2 id="danger-heading" className="text-sm font-semibold text-ink">
          회원 탈퇴
        </h2>
        <p className="mb-5 mt-1 text-sm text-ink-muted">계정 정보, 학습 기록, 과제 작업이 즉시 삭제되며 되돌릴 수 없습니다.</p>
        <DeleteAccountButton />
      </section>
    </div>
  );
}
