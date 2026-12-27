import Link from "@/components/Link";
import { Suspense } from "react";
import { BrandMark, Wordmark } from "./Brand";
import LanguageSelect from "./LanguageSelect";
import ThemeToggle from "./ThemeToggle";
import HeaderAuthSection from "./HeaderAuthSection";
import NavLink from "./NavLink";
import SearchButton from "./SearchButton";
import { NAV_STYLES } from "./navStyles";
import { searchIn } from "@/lib/search";
import { shareSearch } from "@/lib/sharedSearch";

const NAV = [
  { href: "/fields", label: "학습 분야" },
];

function AuthSkeleton() {
  return <span aria-hidden className="h-8 w-20 animate-pulse rounded-full bg-[var(--surface-card-2)]" />;
}

/**
 * 머리글. 넓은 화면에서는 위에 붙어 있고 메뉴를 모두 보인다.
 * 휴대폰에서는 상표와 화면 모드만 두고 본문과 함께 밀려 올라간다(메뉴는 아래의 MobileTabBar가 맡는다).
 */
export default function SiteHeader() {
  shareSearch(searchIn);
  return (
    <header className="site-header z-40 border-b border-[var(--border-hairline)] bg-page pt-[env(safe-area-inset-top)] md:sticky md:top-0 md:bg-page/80 md:backdrop-blur-xl md:backdrop-saturate-150 print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
        <Link href="/" aria-label="meaterickedu 홈" className="flex h-11 shrink-0 items-center gap-2.5">
          <BrandMark size={26} />
          <Wordmark className="text-[17px]" />
        </Link>

        <nav aria-label="주 메뉴" className="hidden min-w-0 flex-1 items-center justify-end gap-1 md:flex">
          <SearchButton />
          {NAV.map((item) => (
            <NavLink key={item.href} href={item.href} className={NAV_STYLES.base} activeClassName={NAV_STYLES.active} inactiveClassName={NAV_STYLES.idle}>
              {item.label}
            </NavLink>
          ))}
          <Suspense fallback={<AuthSkeleton />}>
            <HeaderAuthSection />
          </Suspense>
          <span aria-hidden="true" className="mx-2 h-4 w-px bg-[var(--border-strong)]" />
          <LanguageSelect />
          <ThemeToggle />
        </nav>

        <div className="-mr-2.5 flex items-center md:hidden">
          <LanguageSelect />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
