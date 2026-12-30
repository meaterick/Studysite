import { getTr } from "@/i18n/server";
import { getCurrentUser } from "@/lib/dal";
import { countOpenContentReports } from "@/lib/reportStore";
import Icon, { type IconName } from "./Icon";
import MobileTab from "./MobileTab";
import { NAV_BADGE } from "./navStyles";

/**
 * 휴대폰(md 미만)의 주 메뉴. 한 손으로 쥐었을 때 엄지가 닿는 화면 아래에 둔다.
 * 레슨과 프로젝트 화면에서는 그 화면의 전환 단추가 같은 자리를 쓰므로 숨긴다(globals.css의 .tabbar).
 */
export default async function MobileTabBar() {
  const [user, tr] = await Promise.all([getCurrentUser(), getTr()]);
  const openReports = user?.role === "admin" ? countOpenContentReports() : 0;
  const tabs: { href: string; label: string; icon: IconName; exact?: boolean; search?: boolean; badge?: number }[] = [
    { href: "/", label: "홈", icon: "home", exact: true },
    { href: "/fields", label: tr.lang === "ko" ? "분야" : tr("분야 목록"), icon: "layers" },
    ...(user ? [{ href: "/town", label: "마을", icon: "town" as const }] : []),
    { href: "/search", label: "검색", icon: "search", search: true },
    ...(user?.role === "admin" ? [{ href: "/operator", label: "운영자", icon: "sliders" as const, badge: openReports }] : []),
    user ? { href: "/account", label: "내 계정", icon: "user" } : { href: "/login", label: "로그인", icon: "user" },
  ];
  return (
    <nav aria-label="주 메뉴" className="tabbar md:hidden print:hidden">
      {tabs.map((t) => (
        <MobileTab key={t.href} href={t.href} exact={t.exact} search={t.search}>
          <span className="relative">
            <Icon name={t.icon} size={22} strokeWidth={1.5} />
            {!!t.badge && (
              <span className={`${NAV_BADGE} absolute -right-2.5 -top-1.5`}>
                {t.badge}
                <span className="sr-only">개의 미처리 오류 제보</span>
              </span>
            )}
          </span>
          {t.label}
        </MobileTab>
      ))}
    </nav>
  );
}
