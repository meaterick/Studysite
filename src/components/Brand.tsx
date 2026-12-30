// 상표. 이름 첫 글자 m의 두 아치가 겹치고, 겹친 면만 진하다.
// 도형은 src/app/icon.svg와 같다. 32칸 바탕에서 좌표를 2칸 단위로 맞춰 16px 탭 아이콘에서도 가장자리가 번지지 않는다.
// 탭 아이콘은 도형을 바탕에 꽉 채우고, 크게 쓰는 곳은 여백을 두려고 0.86배로 줄인다.
// 화면 모드와 상관없이 같은 색을 쓴다(탭, 홈 화면 아이콘, 머리글이 항상 같은 모양이도록).
export function BrandMark({ size = 26, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="8" fill="#fff" />
      <g transform="translate(2.24 2.24) scale(0.86)">
        <path fill="#9b7af0" d="M2 26V15a9 9 0 0 1 18 0v11zM12 26V15a9 9 0 0 1 18 0v11z" />
        <path fill="#4f1fd0" d="M12 26V15a9 9 0 0 1 4-7.483A9 9 0 0 1 20 15v11z" />
      </g>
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
