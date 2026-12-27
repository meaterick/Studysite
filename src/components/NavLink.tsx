"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/Link";
import { splitLang } from "@/i18n/config";

/**
 * 머리글·운영자 메뉴의 링크. 지금 보고 있는 화면(또는 그 하위 화면)이면 aria-current와 강조 모양을 준다.
 * exact: 하위 경로는 활성으로 보지 않는다(예: /operator 대시보드).
 * 옆으로 넘기는 메뉴에서는 지금 보고 있는 항목이 보이는 자리까지 넘겨 둔다.
 */
export default function NavLink({
  href,
  children,
  exact = false,
  className = "",
  activeClassName = "",
  inactiveClassName = "",
}: {
  href: string;
  children: ReactNode;
  exact?: boolean;
  className?: string;
  activeClassName?: string;
  inactiveClassName?: string;
}) {
  const pathname = splitLang(usePathname()).path;
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const link = ref.current;
    const menu = link?.closest("nav");
    if (active && link && menu && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = link.offsetLeft - (menu.clientWidth - link.offsetWidth) / 2;
  }, [active]);
  return (
    <Link ref={ref} href={href} aria-current={active ? "page" : undefined} className={`${className} ${active ? activeClassName : inactiveClassName}`}>
      {children}
    </Link>
  );
}
