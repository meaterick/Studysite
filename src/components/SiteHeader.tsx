import Link from "@/components/Link";
import { Suspense } from "react";
import ThemeToggle from "./ThemeToggle";
import HeaderAuthSection from "./HeaderAuthSection";
import HeaderMobileMenu from "./HeaderMobileMenu";
import NavLink from "./NavLink";
import SearchButton from "./SearchButton";
import { NAV_STYLES } from "./navStyles";
import { searchCatalog } from "@/content/searchIndex";
import { shareSearch } from "@/lib/sharedSearch";

const NAV = [
  { href: "/fields", label: "학습 분야" },
];

function AuthSkeleton() {
  return <span aria-hidden className="h-8 w-20 animate-pulse rounded-full bg-[var(--surface-card-2)]" />;
}

/** 픽셀 감성의 간결한 meaterickedu 브랜드 마크 */
function BrandMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 12 12" aria-hidden="true" className="pixelated h-6 w-6 shrink-0">
      <rect x="1" y="1" width="10" height="10" rx="2" fill="var(--accent)" />
      <rect x="2.5" y="3" width="1.5" height="6" fill="var(--on-accent)" />
      <rect x="8" y="3" width="1.5" height="6" fill="var(--on-accent)" />
      <rect x="4" y="4" width="1.5" height="2" fill="var(--on-accent)" />
      <rect x="6.5" y="4" width="1.5" height="2" fill="var(--on-accent)" />
      <rect x="5.25" y="5.5" width="1.5" height="2" fill="var(--on-accent)" />
    </svg>
  );
}

export default function SiteHeader() {
  shareSearch(searchCatalog);
  const bar = NAV_STYLES.bar;
  const menu = NAV_STYLES.menu;
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-page/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="meaterickedu 홈" className="flex shrink-0 items-center gap-2.5">
          <BrandMark />
          <span className="font-mono text-[15px] font-bold tracking-[-0.03em] text-ink">meaterickedu</span>
        </Link>

        {/* md 이상: 한 줄 가로 메뉴 */}
        <nav aria-label="주 메뉴" className="hidden min-w-0 flex-1 items-center justify-end gap-1 md:flex">
          <SearchButton />
          {NAV.map((item) => (
            <NavLink key={item.href} href={item.href} className={bar.base} activeClassName={bar.active} inactiveClassName={bar.idle}>
              {item.label}
            </NavLink>
          ))}
          <Suspense fallback={<AuthSkeleton />}>
            <HeaderAuthSection />
          </Suspense>
          <span aria-hidden="true" className="mx-2 h-4 w-px bg-[var(--border-strong)]" />
          <ThemeToggle />
        </nav>

        {/* md 미만: 검색 + 햄버거 메뉴 */}
        <div className="flex items-center gap-1 md:hidden">
          <SearchButton compact />
          <HeaderMobileMenu>
            <div className="flex flex-col gap-0.5">
              {NAV.map((item) => (
                <NavLink key={item.href} href={item.href} className={menu.base} activeClassName={menu.active} inactiveClassName={menu.idle}>
                  {item.label}
                </NavLink>
              ))}
              <NavLink href="/search" className={menu.base} activeClassName={menu.active} inactiveClassName={menu.idle}>
                전체 검색
              </NavLink>
              <div className="mx-3 my-1.5 border-t border-[var(--border-hairline)]" />
              <Suspense fallback={<AuthSkeleton />}>
                <HeaderAuthSection variant="menu" />
              </Suspense>
              <div className="mx-3 my-1.5 border-t border-[var(--border-hairline)]" />
              <div className="flex items-center justify-between gap-2 px-3 py-1">
                <span className="text-[13px] text-ink-muted">화면 모드</span>
                <ThemeToggle />
              </div>
            </div>
          </HeaderMobileMenu>
        </div>
      </div>
    </header>
  );
}
