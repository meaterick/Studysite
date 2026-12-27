import type { MetadataRoute } from "next";

// 휴대폰에서 "홈 화면에 추가"했을 때의 이름과 아이콘. 새 파일을 더하면 src/proxy.ts의 PUBLIC_STATIC_PATHS에도 넣는다.
// display가 standalone이면 아이폰에서 로그인 쿠키가 브라우저와 따로 관리되므로, 뒤로 가기가 있는 minimal-ui를 쓴다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "meaterickedu",
    short_name: "meaterickedu",
    description: "분야를 골라 읽고, 브라우저에서 바로 실습하는 자율 학습 사이트",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "minimal-ui",
    background_color: "#fbfcfe",
    theme_color: "#fbfcfe",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
