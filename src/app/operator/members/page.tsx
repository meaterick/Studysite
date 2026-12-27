import { headers } from "next/headers";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Link from "@/components/Link";
import { requireAdmin } from "@/lib/dal";
import { deleteUser, findUserById, listUsers, setUserRole } from "@/lib/userStore";
import { audit } from "@/lib/security/audit";
import { recordSecurityEvent, securityRequest } from "@/lib/security/signals";
import { completedLessonsByUser, descriptiveCountsByUser, lastLearningActivity } from "@/lib/learningStore";
import { MODULES } from "@/content/course";
import { formatDateTime, formatDate } from "@/lib/datetime";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import MembersTabs from "./MembersTabs";

export const metadata = { title: "학습자 관리" };

const ROLE_LABEL: Record<string, string> = { admin: "관리자", member: "학습자" };
const TOTAL_LESSONS = MODULES.reduce((n, m) => n + m.lessons.length, 0);

type AnswerCount = { total: number; weak: number };

export default async function MembersPage({ searchParams }: PageProps<"/operator/members">) {
  const admin = await requireAdmin("/operator/members");
  const { error } = await searchParams;
  const members = listUsers();
  const adminCount = members.filter((m) => m.role === "admin").length;
  const completed = completedLessonsByUser();
  const lastActivity = lastLearningActivity();
  const answerCounts = descriptiveCountsByUser();

  async function toggleRole(formData: FormData) {
    "use server";
    const actingAdmin = await requireAdmin("/operator/members");
    const id = String(formData.get("id") ?? "");
    const nextRole = formData.get("role") === "admin" ? "admin" : "member";
    const target = findUserById(id);
    if (!target) redirect("/operator/members");
    try {
      setUserRole(id, nextRole);
    } catch (err) {
      if (err instanceof Error && err.message === "LAST_ADMIN") {
        redirect("/operator/members?error=lastadmin");
      }
      throw err;
    }
    recordSecurityEvent("admin_change", {
      ...securityRequest({ headers: await headers(), method: "POST" }, actingAdmin.id),
      path: "/operator/members/role",
      status: 200,
      detail: `권한 변경 (${target.id}: ${target.role} -> ${nextRole})`,
    });
    audit(actingAdmin.id, "member", target.id, `권한 변경 ${target.role} → ${nextRole} (모든 세션 종료)`);
    redirect("/operator/members");
  }

  async function removeMember(formData: FormData) {
    "use server";
    const actingAdmin = await requireAdmin("/operator/members");
    const id = String(formData.get("id") ?? "");
    if (id === actingAdmin.id) {
      redirect("/operator/members?error=self");
    }
    const target = findUserById(id);
    try {
      await deleteUser(id);
    } catch (err) {
      if (err instanceof Error && err.message === "LAST_ADMIN") {
        redirect("/operator/members?error=lastadmin");
      }
      throw err;
    }
    if (target) {
      recordSecurityEvent("admin_change", {
        ...securityRequest({ headers: await headers(), method: "POST" }, actingAdmin.id),
        path: "/operator/members/delete",
        status: 200,
        detail: `관리자 회원 삭제 (${target.id}, ${target.role})`,
      });
      audit(actingAdmin.id, "member", target.id, `회원 삭제 (${target.role})`);
    }
    redirect("/operator/members");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader title="학습자 관리" description={`가입 ${members.length}명 · 관리자 ${adminCount}명. 이름을 누르면 전체 학습 기록을 확인할 수 있습니다.`} />
      <MembersTabs current="list" />

      {error === "lastadmin" && (
        <p role="alert" className="callout callout-danger mb-6 text-[var(--status-critical)]">
          마지막 관리자 계정은 학습자로 변경하거나 삭제할 수 없습니다.
        </p>
      )}
      {error === "self" && (
        <p role="alert" className="callout callout-danger mb-6 text-[var(--status-critical)]">
          본인 계정은 이 화면에서 삭제할 수 없습니다. 탈퇴는 내 계정 페이지를 이용해 주십시오.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)]">
        <table className="data-table stack-table">
          <thead>
            <tr>
              {["이름", "역할", "가입일", "완료 레슨", "서술형 기록", "마지막 활동", ""].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <MemberRow
                key={m.id}
                member={m}
                adminId={admin.id}
                done={completed.get(m.id)}
                lastActivity={lastActivity.get(m.id)}
                answers={answerCounts.get(m.id) ?? { total: 0, weak: 0 }}
                toggleRole={toggleRole}
                removeMember={removeMember}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MemberRow({
  member,
  adminId,
  done,
  lastActivity,
  answers,
  toggleRole,
  removeMember,
}: {
  member: ReturnType<typeof listUsers>[number];
  adminId: string;
  done: Set<string> | undefined;
  lastActivity: string | undefined;
  answers: AnswerCount;
  toggleRole: (formData: FormData) => Promise<void>;
  removeMember: (formData: FormData) => Promise<void>;
}) {
  const doneCount = done ? done.size : 0;
  const nextRole = member.role === "admin" ? "member" : "admin";

  return (
    <tr>
      <td>
        <Link href={`/operator/members/${member.id}`} className="font-medium text-ink underline-offset-2 hover:underline">
          {member.name}
        </Link>{" "}
        {member.id === adminId && <span className="text-xs font-normal text-ink-muted">(나)</span>}
        <span className="block text-xs text-ink-muted max-sm:break-all">{member.email}</span>
      </td>
      <td data-label="역할" className="whitespace-nowrap text-ink-secondary">
        {ROLE_LABEL[member.role]}
      </td>
      <td data-label="가입일" className="whitespace-nowrap tabular-nums text-ink-secondary">
        {formatDate(member.createdAt)}
      </td>
      <td data-label="완료 레슨" className="whitespace-nowrap tabular-nums text-ink-secondary">
        {doneCount} / {TOTAL_LESSONS}
      </td>
      <td data-label="서술형 기록" className="whitespace-nowrap tabular-nums text-ink-secondary">
        {answers.total > 0 ? (
          <Link href={`/operator/members/${member.id}`} className="underline-offset-2 hover:text-ink hover:underline">
            {answers.total}개
          </Link>
        ) : (
          <span className="text-ink-muted">없음</span>
        )}
      </td>
      <td data-label="마지막 활동" className="whitespace-nowrap text-xs tabular-nums text-ink-muted">
        {lastActivity ? formatDateTime(lastActivity) : "기록 없음"}
      </td>
      <td data-row="">
        <div className="flex items-center justify-end gap-1 max-sm:mt-2 max-sm:justify-start max-sm:gap-2">
          <Link href={`/operator/members/${member.id}`} className="btn btn-secondary btn-sm">
            학습 기록
          </Link>
          {member.id !== adminId && (
            <form action={toggleRole}>
              <input type="hidden" name="id" value={member.id} />
              <input type="hidden" name="role" value={nextRole} />
              <ConfirmSubmitButton
                message={`${member.name}님의 역할을 ${ROLE_LABEL[nextRole]}(으)로 변경합니다. 기존 로그인 세션은 즉시 만료됩니다. 계속하시겠습니까?`}
                className="btn btn-ghost btn-sm"
              >
                {member.role === "admin" ? "해제" : "관리자 지정"}
              </ConfirmSubmitButton>
            </form>
          )}
          <form action={removeMember}>
            <input type="hidden" name="id" value={member.id} />
            <ConfirmSubmitButton
              message={`${member.name}님의 계정과 학습 기록·초안을 모두 삭제합니다. 되돌릴 수 없습니다. 계속하시겠습니까?`}
              className="btn btn-ghost btn-sm text-[var(--status-critical)] hover:text-[var(--status-critical)]"
            >
              삭제
            </ConfirmSubmitButton>
          </form>
        </div>
      </td>
    </tr>
  );
}
