import Link from "@/components/Link";
import NavLink from "./NavLink";
import { NAV_BADGE, NAV_STYLES, type NavVariant } from "./navStyles";
import { getCurrentUser } from "@/lib/dal";
import { countOpenContentReports } from "@/lib/reportStore";

export default async function HeaderAuthSection({ variant = "bar" }: { variant?: NavVariant }) {
  const user = await getCurrentUser();
  const openReports = user?.role === "admin" ? countOpenContentReports() : 0;
  const s = NAV_STYLES[variant];
  const link = (href: string, label: string, options?: { exact?: boolean; badge?: number; badgeLabel?: string }) => (
    <NavLink href={href} exact={options?.exact} className={s.base} activeClassName={s.active} inactiveClassName={s.idle}>
      {label}
      {(options?.badge ?? 0) > 0 && (
        <span className={NAV_BADGE}>
          {options!.badge}
          <span className="sr-only">{options!.badgeLabel}</span>
        </span>
      )}
    </NavLink>
  );

  if (!user) {
    return (
      <Link href="/login" className={`btn btn-primary btn-sm ${variant === "bar" ? "ml-2" : "mt-1 w-full"}`}>
        로그인
      </Link>
    );
  }

  const initial = user.name.slice(0, 1);
  return (
    <>
      {link("/", "내 허브", { exact: true })}
      {user.role === "admin" && link("/operator", "운영자", { badge: openReports, badgeLabel: "개의 미처리 오류 제보" })}
      {variant === "bar" ? (
        <NavLink
          href="/account"
          className="ml-2 grid h-8 w-8 place-items-center rounded-full border text-[13px] font-semibold transition"
          activeClassName="border-[var(--text-primary)] bg-[var(--surface-card-2)] text-ink"
          inactiveClassName="border-[var(--border-strong)] text-ink-secondary hover:border-[var(--text-primary)] hover:text-ink"
        >
          <span aria-hidden="true">{initial}</span>
          <span className="sr-only">내 계정 ({user.name})</span>
        </NavLink>
      ) : (
        <NavLink href="/account" className={s.base} activeClassName={s.active} inactiveClassName={s.idle}>
          <span className="flex items-center gap-2.5">
            <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-full border border-[var(--border-strong)] text-[11px] font-semibold">
              {initial}
            </span>
            {user.name}
          </span>
          <span className="text-xs text-ink-muted">내 계정</span>
        </NavLink>
      )}
    </>
  );
}
