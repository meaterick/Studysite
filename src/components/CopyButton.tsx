"use client";

import { useState } from "react";

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // 클립보드 API를 못 쓰는 환경(권한 없음 등)에서는 조용히 무시합니다.
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-2xs font-medium text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink pointer-coarse:min-h-10 pointer-coarse:px-3 pointer-coarse:text-[13px]"
      aria-label="코드 복사"
    >
      {copied ? "복사됨 ✓" : "복사"}
    </button>
  );
}
