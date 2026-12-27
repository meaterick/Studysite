// 검색 창은 화면마다 하나만 두고(components/SearchDialog.tsx), 여는 단추는 여러 곳에 둔다. 단추는 이 이벤트만 보낸다.
export const OPEN_SEARCH_EVENT = "meatericked:open-search";

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}
