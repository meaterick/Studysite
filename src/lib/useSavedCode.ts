"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadCellCode, resetCellCode, saveCellCode } from "./codeStore";

/**
 * 이 브라우저에 저장해 둔 코드를 불러오고, 고치면 자동으로 저장한다.
 * codeRef는 렌더를 기다리지 않고 읽는 최신 내용이다(마지막 입력 직후에 실행해도 이전 코드로 실행하지 않도록).
 */
export function useSavedCode(key: string, starter: string) {
  const [code, setCode] = useState(starter);
  const codeRef = useRef(starter);
  const [loaded, setLoaded] = useState(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  const replace = useCallback((next: string) => {
    codeRef.current = next;
    setCode(next);
  }, []);

  const save = useCallback(() => {
    if (!pending.current) return;
    clearTimeout(pending.current);
    pending.current = null;
    void saveCellCode(key, codeRef.current);
  }, [key]);

  useEffect(() => {
    let cancelled = false;
    void loadCellCode(key).then((saved) => {
      if (cancelled) return;
      replace(saved ?? starter);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [key, starter, replace]);

  // 화면을 떠날 때 기다리던 저장을 마친다.
  useEffect(() => save, [save]);

  const edit = useCallback(
    (next: string) => {
      if (next === codeRef.current) return;
      replace(next);
      if (pending.current) clearTimeout(pending.current);
      pending.current = setTimeout(save, 400);
    },
    [replace, save],
  );

  /** 저장한 코드를 지우고 시작 코드로 돌아간다. */
  const reset = useCallback(async () => {
    if (pending.current) clearTimeout(pending.current);
    pending.current = null;
    await resetCellCode(key);
    replace(starter);
  }, [key, starter, replace]);

  return { code, codeRef, loaded, edit, reset };
}
