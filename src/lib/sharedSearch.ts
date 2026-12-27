import "server-only";
import type { searchCatalog } from "@/content/searchIndex";

// 페이지와 API 라우트는 서로 다른 묶음으로 빌드되어, 검색 API가 콘텐츠를 직접 가져오면 학습 자료 전체(10MB)를 한 벌 더 읽는다.
// 메모리를 더 쓰고, 읽는 동안 서버가 다른 요청에 답하지 못한다. 그래서 페이지가 이미 읽은 검색 함수를 등록해 두고 API가 함께 쓴다.
type Search = typeof searchCatalog;
const holder = globalThis as unknown as { __aegisSearch?: Search };

/** 페이지 쪽에서 검색 함수를 등록한다(검색 단추가 있는 SiteHeader). */
export function shareSearch(search: Search): void {
  holder.__aegisSearch = search;
}

/** 등록된 검색 함수. 서버가 시작된 뒤 아직 어떤 화면도 그리지 않았으면 콘텐츠를 직접 읽는다. */
export async function sharedSearch(): Promise<Search> {
  return holder.__aegisSearch ?? (await import("@/content/searchIndex")).searchCatalog;
}
