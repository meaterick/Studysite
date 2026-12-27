"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import Icon from "./Icon";

interface SearchHit {
  kind: "field" | "module" | "lesson";
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  fieldColor: string;
}

const KIND_LABEL = { field: "분야", module: "모듈", lesson: "레슨" } as const;

export default function SearchButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: ctrl.signal });
        if (res.ok) {
          const data = (await res.json()) as { results: SearchHit[] };
          setResults(data.results ?? []);
        }
      } catch {
        // 취소된 요청 무시
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="전체 검색 열기 (Ctrl+K)"
        className={
          compact
            ? "inline-flex items-center rounded-full bg-[var(--surface-card)] px-3 py-1.5 text-xs text-ink-secondary ring-1 ring-[var(--border-hairline)] transition hover:bg-[var(--surface-card-2)] hover:text-ink"
            : "inline-flex items-center gap-2.5 rounded-full bg-[var(--surface-card)] py-1.5 pl-3.5 pr-2 text-xs text-ink-secondary ring-1 ring-[var(--border-hairline)] transition hover:bg-[var(--surface-card-2)] hover:text-ink hover:ring-[var(--border-strong)]"
        }
      >
        <span>검색</span>
        {!compact && (
          <kbd className="hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2 py-0.5 font-mono text-[10px] text-ink-muted sm:inline">
            Ctrl K
          </kbd>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="학습 자료 빠른 검색"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-[var(--surface-card)] shadow-[var(--shadow-raised)] ring-1 ring-[var(--border-strong)]">
            <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (!next.trim()) setResults([]);
                }}
                placeholder="분야, 모듈, 레슨, 핵심 개념 검색…"
                aria-label="검색어 입력"
                className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-xs text-ink-muted hover:text-ink">
                ESC
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {!query.trim() ? (
                <p className="px-3 py-6 text-center text-xs text-ink-muted">
                  키워드를 입력하거나{" "}
                  <Link href="/search" onClick={() => setOpen(false)} className="font-medium text-ink underline underline-offset-4">
                    전체 검색 페이지
                  </Link>
                  로 이동할 수 있습니다.
                </p>
              ) : loading ? (
                <p className="px-3 py-6 text-center text-xs text-ink-muted">검색 중…</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-ink-muted">일치하는 결과가 없습니다.</p>
              ) : (
                <ul className="space-y-0.5">
                  {results.map((r) => (
                    <li key={`${r.kind}:${r.href}:${r.title}`}>
                      <Link
                        href={r.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-[var(--surface-card-2)]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: r.fieldColor }} />
                            <span>{KIND_LABEL[r.kind]}</span>
                            <span>·</span>
                            <span className="truncate">{r.subtitle}</span>
                          </p>
                          <p className="truncate font-medium text-ink">{r.title}</p>
                        </div>
                        <Icon name="chevronRight" size={14} className="shrink-0 text-ink-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
