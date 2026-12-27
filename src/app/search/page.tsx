import type { Metadata } from "next";
import Link from "@/components/Link";
import Inline from "@/components/Inline";
import PageHeader from "@/components/PageHeader";
import { searchIn } from "@/lib/search";
import { FIELDS } from "@/content/catalog";
import { withLang } from "@/i18n/config";
import { getTr } from "@/i18n/server";
import { fieldHref } from "@/lib/routes";
import Icon from "@/components/Icon";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTr())("검색") });

const KIND_LABEL = { field: "분야", module: "모듈", lesson: "레슨" } as const;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const { lang } = await getTr();
  const results = q ? await searchIn(lang, q, 40) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader title="전체 검색" description={`${FIELDS.length}개 분야의 모듈, 레슨, 핵심 개념과 용어를 한 번에 찾습니다.`} />

      <form action={withLang(lang, "/search")} method="get" className="mb-10 flex gap-2 max-sm:mb-6">
        <label htmlFor="catalog-search-input" className="sr-only">
          검색어
        </label>
        <input
          id="catalog-search-input"
          name="q"
          type="search"
          defaultValue={q}
          // 결과가 있을 때는 화면 키보드가 결과를 가리지 않게 한다.
          autoFocus={!q}
          placeholder="예: 역전파, UART, 옴의 법칙"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 py-3 text-sm text-ink placeholder:text-ink-muted"
        />
        <button type="submit" className="btn btn-primary">
          검색
        </button>
      </form>

      {!q ? (
        <section>
          <p className="mb-3 text-xs font-semibold text-ink-muted">분야 바로가기</p>
          <div className="flex flex-wrap gap-2">
            {FIELDS.map((f) => (
              <Link key={f.slug} href={fieldHref(f.slug)} className="btn btn-secondary btn-sm">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: f.color }} />
                {f.title}
              </Link>
            ))}
          </div>
        </section>
      ) : results.length === 0 ? (
        <p className="border-y border-[var(--border-hairline)] py-12 text-center text-sm text-ink-muted">
          “{q}”에 해당하는 학습 자료를 찾지 못했습니다.
        </p>
      ) : (
        <div>
          <p className="mb-4 text-xs text-ink-muted">검색 결과 {results.length}건</p>
          <ul className="rows border-y border-[var(--border-hairline)]">
            {results.map((r) => (
              <li key={`${r.kind}:${r.href}:${r.title}`}>
                <Link href={r.href} className="group row-hover -mx-3 flex items-center justify-between gap-4 rounded-xl px-3 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: r.fieldColor }} />
                        {KIND_LABEL[r.kind]}
                      </span>
                      <span>·</span>
                      <span className="truncate">{r.subtitle}</span>
                    </div>
                    <p className="mt-1 text-[15px] font-semibold text-ink group-hover:underline group-hover:underline-offset-4">{r.title}</p>
                    {r.snippet && <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted"><Inline text={r.snippet} /></p>}
                  </div>
                  <Icon name="chevronRight" size={16} className="shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
