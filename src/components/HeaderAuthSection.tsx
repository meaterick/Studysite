import Link from "@/components/Link";
import NavLink from "./NavLink";
import { NAV_BADGE, NAV_STYLES } from "./navStyles";
import { getCurrentUser } from "@/lib/dal";
import { countOpenContentReports } from "@/lib/reportStore";

/** 넓은 화면 머리글의 로그인 상태에 따른 메뉴. 휴대폰에서는 MobileTabBar가 같은 항목을 보인다. */
export default async function HeaderAuthSection() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/login" className="btn btn-primary btn-sm ml-2">
        로그인
      </Link>
    );
  }

  const openReports = user.role === "admin" ? countOpenContentReports() : 0;
  return (
    <>
      <NavLink href="/" exact className={NAV_STYLES.base} activeClassName={NAV_STYLES.active} inactiveClassName={NAV_STYLES.idle}>
        홈
      </NavLink>
      <NavLink href="/town" className={NAV_STYLES.base} activeClassName={NAV_STYLES.active} inactiveClassName={NAV_STYLES.idle}>
        마을
      </NavLink>
      {user.role === "admin" && (
        <NavLink href="/operator" className={NAV_STYLES.base} activeClassName={NAV_STYLES.active} inactiveClassName={NAV_STYLES.idle}>
          운영자
          {openReports > 0 && (
            <span className={NAV_BADGE}>
              {openReports}
              <span className="sr-only">개의 미처리 오류 제보</span>
            </span>
          )}
        </NavLink>
      )}
      <NavLink
        href="/account"
        className="ml-2 grid h-8 w-8 place-items-center rounded-full border text-[13px] font-semibold transition pointer-coarse:h-10 pointer-coarse:w-10"
        activeClassName="border-[var(--text-primary)] bg-[var(--surface-card-2)] text-ink"
        inactiveClassName="border-[var(--border-strong)] text-ink-secondary hover:border-[var(--text-primary)] hover:text-ink"
      >
        <span aria-hidden="true">{user.name.slice(0, 1)}</span>
        <span className="sr-only">내 계정 ({user.name})</span>
      </NavLink>
    </>
  );
}
