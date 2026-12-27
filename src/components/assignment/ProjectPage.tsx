"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PagePreview from "@/components/lab/PagePreview";
import type { CodeLang } from "@/content/types";
import { composeProject, type PageSource } from "@/lib/jsJob";
import { useNearScreen } from "@/lib/useNearScreen";

/** 웹 프로젝트의 칸 하나. name은 파일 이름이다. */
export interface ProjectFile {
  id: string;
  lang?: CodeLang;
  name?: string;
  code: string;
}

const TYPING_PAUSE_MS = 300;

/**
 * 웹 프로젝트의 모든 칸을 합친 화면. HTML과 CSS는 입력을 멈추면, JavaScript는 실행할 때 반영한다.
 * onOpened는 다시 연 화면에 새로 반영한 칸들과, 오류가 났으면 그 칸을 알려 준다.
 */
export function useProjectPage(initial: ProjectFile[], read: () => ProjectFile[], onOpened: (files: ProjectFile[], failed: ProjectFile | null) => void) {
  const [page, setPage] = useState<PageSource>(() => composeProject(initial));
  const scripts = useRef(page.scripts);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = useCallback(
    async (withScripts: boolean) => {
      if (timer.current) clearTimeout(timer.current);
      const files = read();
      const next = composeProject(files);
      if (withScripts) scripts.current = next.scripts;
      else next.scripts = scripts.current;
      setPage(next);
      const { firstPageError } = await import("@/lib/jsRunner");
      const error = await firstPageError(next);
      // 오류 문구는 "파일 이름 N번째 줄"로 시작한다. 파일이 하나뿐이거나 이름을 모르면 마지막 스크립트로 본다.
      const failed = error ? (files.find((f) => f.name && error.startsWith(f.name)) ?? files.findLast((f) => f.lang === "javascript") ?? null) : null;
      onOpened(withScripts ? files : files.filter((f) => f.lang !== "javascript"), failed);
    },
    [read, onOpened],
  );

  const openSoon = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void open(false), TYPING_PAUSE_MS);
  }, [open]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { page, open, openSoon };
}

export function ProjectPreview({ page }: { page: PageSource }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearScreen(ref);
  return (
    <div ref={ref} className="bleed overflow-hidden rounded-xl border border-t-0 border-[var(--border-hairline)]">
      <PagePreview page={near ? page : null} learner={page} />
    </div>
  );
}
