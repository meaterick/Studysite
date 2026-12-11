"use client";

import PythonEditor from "@/components/editor/PythonEditor";

/** TODO 실습용 Python 편집기. Shift+Enter로 실행, Ctrl(⌘)+Enter로 채점한다. */
export default function LabEditor({
  value,
  onChange,
  onRun,
  onGrade,
  readOnly,
}: {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  onGrade: () => void;
  readOnly?: boolean;
}) {
  const lineCount = Math.max(value.split("\n").length, 5);
  const minHeight = Math.min(Math.max(lineCount * 21 + 24, 130), 420);

  return (
    <PythonEditor
      value={value}
      onChange={onChange}
      onRun={onRun}
      onGrade={onGrade}
      readOnly={readOnly}
      minHeight={minHeight}
      maxHeight={560}
      ariaLabel="코딩 실습 편집기"
    />
  );
}
