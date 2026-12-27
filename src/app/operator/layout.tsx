import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/dal";
import NavLink from "@/components/NavLink";

// 운영자 화면끼리 오갈 때마다 대시보드로 돌아가지 않아도 되도록, 모든 운영자 화면 위에 같은 메뉴를 둔다.
// 접근 권한은 각 페이지의 requireAdmin이 확인하고, 이 메뉴는 관리자에게만 그린다.
const OPERATOR_NAV = [
  { href: "/operator", label: "대시보드", exact: true },
  { href: "/operator/reports", label: "오류 제보" },
  { href: "/operator/members", label: "학습자" },
  { href: "/operator/content", label: "콘텐츠" },
  { href: "/operator/settings", label: "운영 설정" },
  { href: "/operator/security", label: "보안 센터" },
  { href: "/operator/system", label: "시스템" },
];

export default async function OperatorLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      {user?.role === "admin" && (
        <div className="border-b border-[var(--border-hairline)] print:hidden">
          <nav aria-label="운영자 메뉴" className="scroll-x relative mx-auto flex max-w-6xl items-center gap-6 px-4 max-sm:gap-5 sm:px-6">
            <span className="kicker shrink-0 max-sm:hidden">Operator</span>
            {OPERATOR_NAV.map((item) => (
              <NavLink key={item.href} href={item.href} exact={item.exact} className="tab py-3 text-sm">
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
      {children}
    </>
  );
}
