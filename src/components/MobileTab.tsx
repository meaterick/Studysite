"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/Link";
import { splitLang } from "@/i18n/config";
import { openSearch } from "@/lib/searchDialog";

/** 휴대폰 아래 메뉴의 한 칸. 검색은 화면을 옮기지 않고 검색 창을 연다(스크립트가 준비되기 전에는 검색 화면으로 이동한다). */
export default function MobileTab({ href, exact = false, search = false, children }: { href: string; exact?: boolean; search?: boolean; children: ReactNode }) {
  const pathname = splitLang(usePathname()).path;
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="tabbar-item"
      onClick={
        search
          ? (e) => {
              e.preventDefault();
              openSearch();
            }
          : undefined
      }
    >
      {children}
    </Link>
  );
}
