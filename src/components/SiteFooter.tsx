import Link from "@/components/Link";

const LINKS = [
  { href: "/fields", label: "학습 분야" },
  { href: "/search", label: "검색" },
  { href: "/privacy", label: "개인정보처리방침" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-hairline)] print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 md:py-8">
        <p>meaterickedu · 다분야 자율 학습 · 인용 출처는 각 본문에 표기</p>
        <nav aria-label="바닥글" className="-my-1 flex flex-wrap gap-x-5 max-md:-mx-2.5 max-md:gap-x-0">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="px-2.5 py-3 transition hover:text-ink md:p-0 md:pointer-coarse:py-3">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
