"use client";

import CodeEditor from "@/components/editor/CodeEditor";
import type { CodeLang } from "@/content/types";

/** TODO 실습용 편집기. Shift+Enter로 실행, Ctrl(⌘)+Enter로 채점한다. */
export default function LabEditor({
  lang,
  value,
  onChange,
  onRun,
  onGrade,
  runLabel,
  readOnly,
}: {
  lang: CodeLang;
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  onGrade: () => void;
  runLabel?: string;
  readOnly?: boolean;
}) {
  const lineCount = Math.max(value.split("\n").length, 5);
  const minHeight = Math.min(Math.max(lineCount * 21 + 24, 130), 420);

  return (
    <CodeEditor
      lang={lang}
      value={value}
      onChange={onChange}
      onRun={onRun}
      onGrade={onGrade}
      runLabel={runLabel}
      readOnly={readOnly}
      minHeight={minHeight}
      maxHeight={560}
      ariaLabel="코딩 실습 편집기"
    />
  );
}
