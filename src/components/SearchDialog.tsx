"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "@/components/Link";
import { useLang } from "@/i18n/client";
import { withLang } from "@/i18n/config";
import { OPEN_SEARCH_EVENT } from "@/lib/searchDialog";
import Icon from "./Icon";
import Modal from "./Modal";

interface SearchHit {
  kind: "field" | "module" | "lesson";
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  fieldColor: string;
}

export interface SearchShortcut {
  title: string;
  href: string;
  color: string;
}

const KIND_LABEL = { field: "분야", module: "모듈", lesson: "레슨" } as const;

/** 마지막으로 받은 답. query가 지금 검색어와 다르면 아직 답을 기다리는 중이다. */
interface Answer {
  query: string;
  hits: SearchHit[];
  failed?: boolean;
}
const NO_ANSWER: Answer = { query: "", hits: [] };

/** 어느 화면에서나 여는 검색 창(Ctrl+K, 머리글의 검색, 휴대폰 아래 메뉴의 검색). 아직 입력하지 않았을 때는 분야로 바로 가는 목록을 보인다. */
export default function SearchDialog({ shortcuts }: { shortcuts: SearchShortcut[] }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState(NO_ANSWER);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // 누른 순간에 바로 열고 초점을 옮겨야 아이폰에서 화면 키보드가 함께 올라온다.
    const show = () => {
      flushSync(() => setOpen(true));
      inputRef.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (document.querySelector("dialog[open]")) setOpen(false);
        else show();
      }
    };
    window.addEventListener(OPEN_SEARCH_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const trimmed = query.trim();
  useEffect(() => {
    if (!open || !trimmed) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}${lang === "ko" ? "" : `&lang=${lang}`}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { results?: SearchHit[] };
        setAnswer({ query: trimmed, hits: data.results ?? [] });
      } catch {
        // 검색어가 바뀌어 취소한 요청은 그냥 둔다.
        if (!ctrl.signal.aborted) setAnswer({ query: trimmed, hits: [], failed: true });
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [trimmed, open, lang]);

  const close = () => setOpen(false);

  return (
    <Modal open={open} onClose={close} label="학습 자료 빠른 검색" variant="full" className="search-dialog">
      {/* 입력하고 키보드의 "검색"을 누르면 전체 검색 화면으로 간다. */}
      <form action={withLang(lang, "/search")} method="get" role="search" className="flex shrink-0 items-center gap-2 border-b border-[var(--border-hairline)] px-4 py-2 has-[input:focus-visible]:border-[var(--accent)] md:py-3">
        <Icon name="search" size={18} className="shrink-0 text-ink-muted md:hidden" />
        <input
          ref={inputRef}
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value.trim()) setAnswer(NO_ANSWER);
          }}
          placeholder="분야, 모듈, 레슨, 핵심 개념"
          aria-label="검색어 입력"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted focus-visible:shadow-none! md:min-h-0 md:pointer-coarse:min-h-11"
        />
        <button type="button" onClick={close} className="btn btn-ghost btn-sm shrink-0 px-3">
          닫기
        </button>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 md:max-h-[60vh]">
        {!trimmed ? (
          <section aria-label="분야 바로가기" className="px-1 pb-2 pt-3 md:px-2">
            <p className="px-2 text-xs font-medium text-ink-muted">분야 바로가기</p>
            <ul className="mt-1 grid grid-cols-2 gap-x-1">
              {shortcuts.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} onClick={close} className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-[15px] text-ink transition hover:bg-[var(--surface-card-2)] md:min-h-9 md:text-sm">
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
                    <span className="min-w-0 truncate">{s.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : answer.hits.length === 0 ? (
          <p role="status" className="px-3 py-8 text-center text-sm text-ink-muted">
            {answer.query !== trimmed
              ? "검색 중입니다."
              : answer.failed
                ? "검색 결과를 받지 못했습니다. 잠시 뒤에 다시 검색해 보십시오."
                : "일치하는 결과가 없습니다. 다른 낱말로 찾아 보십시오."}
          </p>
        ) : (
          <ul className="space-y-0.5" aria-label="검색 결과">
            {answer.hits.map((r) => (
              <li key={`${r.kind}:${r.href}:${r.title}`}>
                <Link href={r.href} onClick={close} className="flex min-h-14 items-center justify-between gap-3 rounded-xl px-3 py-2 text-[15px] transition hover:bg-[var(--surface-card-2)] md:min-h-0 md:py-2.5 md:text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{r.title}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: r.fieldColor }} />
                      <span className="shrink-0">{KIND_LABEL[r.kind]}</span>
                      <span className="truncate">{r.subtitle}</span>
                    </span>
                  </span>
                  <Icon name="chevronRight" size={14} className="shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
