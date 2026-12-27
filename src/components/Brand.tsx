// 상표. 이름 첫 글자 m의 두 아치가 왼쪽에서 오른쪽으로 한 단 높아진다.
// 도형은 src/app/icon.svg와 같다. 32칸 바탕에서 좌표를 2칸 단위로 맞춰 16px 탭 아이콘에서도 획이 번지지 않는다.
// 화면 모드와 상관없이 같은 색을 쓴다(탭, 홈 화면 아이콘, 머리글이 항상 같은 모양이도록).
export function BrandMark({ size = 26, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="8" fill="#3451d1" />
      <path fill="#fff" d="M6 26v-6a6 6 0 0 1 8-5.66V12a6 6 0 0 1 12 0v14h-4V12a2 2 0 0 0-4 0v14h-4v-6a2 2 0 0 0-4 0v6z" />
    </svg>
  );
}

/** 상표 이름. 앞부분은 굵게, edu는 가늘고 옅게 써서 두 낱말로 읽히게 한다. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-bold leading-none tracking-[-0.03em] text-ink ${className}`}>
      meaterick<span className="font-medium text-ink-muted">edu</span>
    </span>
  );
}
