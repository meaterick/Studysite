import type { SVGProps } from "react";

// 화면 곳곳의 이모지(🔒 ▶ ✓ ⚠)를 같은 굵기의 선 아이콘으로 바꿔 통일감을 준다.
// 글자 색(currentColor)을 따르므로 색은 부모에서 정한다.

const PATHS = {
  check: <path d="M4.5 10.5l3.5 3.5 7.5-8" />,
  lock: (
    <>
      <rect x="4.5" y="9" width="11" height="8" rx="2" />
      <path d="M7 9V6.5a3 3 0 016 0V9" />
    </>
  ),
  arrowRight: <path d="M4 10h12m-4.5-4.5L16 10l-4.5 4.5" />,
  arrowLeft: <path d="M16 10H4m4.5-4.5L4 10l4.5 4.5" />,
  arrowUpRight: <path d="M6.5 13.5l7-7m-5.5 0h5.5V12" />,
  chevronRight: <path d="M8 5l5 5-5 5" />,
  chevronDown: <path d="M5 8l5 5 5-5" />,
  play: <path d="M7 5.5v9l7.5-4.5L7 5.5z" fill="currentColor" stroke="none" />,
  alert: (
    <>
      <path d="M10 3.5l7 12.5H3L10 3.5z" />
      <path d="M10 8.5v3.5m0 2.2v.1" />
    </>
  ),
  sun: (
    <>
      <circle cx="10" cy="10" r="3.4" />
      <path d="M10 2.5v1.6m0 11.8v1.6M2.5 10h1.6m11.8 0h1.6M4.7 4.7l1.1 1.1m8.4 8.4l1.1 1.1M4.7 15.3l1.1-1.1m8.4-8.4l1.1-1.1" />
    </>
  ),
  moon: <path d="M15.5 12.3A6.2 6.2 0 017.7 4.5a6.2 6.2 0 107.8 7.8z" />,
  globe: (
    <>
      <circle cx="10" cy="10" r="6.8" />
      <path d="M3.4 10h13.2M10 3.2c2.2 2 3.2 4.3 3.2 6.8s-1 4.8-3.2 6.8c-2.2-2-3.2-4.3-3.2-6.8s1-4.8 3.2-6.8z" />
    </>
  ),
  close: <path d="M5 5l10 10M15 5L5 15" />,
  message: <path d="M4 5.5h12v8H8.5L5 16.5v-3H4v-8z" />,
  pencil: <path d="M12.6 4.4l3 3L7.8 15.2 4.4 16l.8-3.4 7.4-8.2zM11 6l3 3" />,
  panelRightClose: (
    <>
      <rect x="3" y="3.5" width="14" height="13" rx="2" />
      <path d="M12.5 3.5v13M7 8l2 2-2 2" />
    </>
  ),
  panelRightOpen: (
    <>
      <rect x="3" y="3.5" width="14" height="13" rx="2" />
      <path d="M12.5 3.5v13M9.5 8l-2 2 2 2" />
    </>
  ),
  home: <path d="M3.5 9L10 3.5 16.5 9v7.5h-4.5V12H8v4.5H3.5V9z" />,
  // 마을: 지붕과 굴뚝이 있는 작은 집 옆의 나무
  town: (
    <>
      <path d="M2.75 16.5V10l4.5-4 4.5 4v6.5h-9zM6 16.5V13h2.5v3.5" />
      <path d="M15 16.5V12m0 0c-1.6 0-2.5-1.2-2.5-2.9S13.5 5.5 15 4c1.5 1.500 2.500 3.400 2.500 5.100S16.600 12 15 12z" />
    </>
  ),
  layers: <path d="M10 3.5l7 3.5-7 3.5L3 7l7-3.5zM3 10.25l7 3.5 7-3.5M3 13.5L10 17l7-3.5" />,
  search: (
    <>
      <circle cx="9" cy="9" r="5" />
      <path d="M12.75 12.75L16.5 16.5" />
    </>
  ),
  user: (
    <>
      <circle cx="10" cy="7" r="3.25" />
      <path d="M4 16.5c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5" />
    </>
  ),
  sliders: <path d="M3.5 6h6.5m4 0h2.5M3.5 14H6m4 0h6.5M12 4v4m-4 4v4" />,
  book: <path d="M10 5.5C8.5 4.3 6.3 4 3.5 4v11c2.8 0 5 .3 6.5 1.5 1.5-1.2 3.7-1.5 6.5-1.5V4c-2.8 0-5 .3-6.5 1.5zm0 0v11" />,
  list: <path d="M7.5 5.5h9m-9 4.5h9m-9 4.5h9M3.7 5.5h.1m-.1 4.5h.1m-.1 4.5h.1" />,
  expand: <path d="M11.5 3.5h5v5m0-5l-5.5 5.5M8.5 16.5h-5v-5m0 5L9 11" />,
  indent: <path d="M3.5 5h13m-13 10h13M9.5 10h7M3.5 7.8L6 10l-2.5 2.2" />,
  outdent: <path d="M3.5 5h13m-13 10h13M9.5 10h7M6 7.8L3.5 10 6 12.2" />,
  undo: <path d="M6.5 4L3 7.5 6.5 11M3.5 7.5h8a4.5 4.5 0 010 9H8" />,
  redo: <path d="M13.5 4L17 7.5 13.5 11M16.5 7.5h-8a4.5 4.5 0 000 9H12" />,
  plus: <path d="M10 4.5v11M4.5 10h11" />,
  minus: <path d="M4.5 10h11" />,
  // 한 방향으로 도는 화살표
  rotate: <path d="M15.8 11.5a6 6 0 11-1.300-5.600M15 3v3.500h-3.500" />,
  // 네 귀퉁이: 한눈에 보기
  frame: <path d="M3.5 7.500v-4h4m5 0h4v4m0 5v4h-4m-5 0h-4v-4" />,
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 16, strokeWidth = 1.6, ...rest }: { name: IconName; size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
