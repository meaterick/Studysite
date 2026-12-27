import "server-only";
import { searchCatalog, type SearchHit } from "@/content/searchIndex";
import type { Lang } from "@/i18n/config";
import { translateFor } from "@/i18n/server";

/** 그 언어의 제목과 소개로 찾는다. 한국어로 적은 검색어도 찾는다. */
export async function searchIn(lang: Lang, query: string, limit: number): Promise<SearchHit[]> {
  return searchCatalog(query, limit, await translateFor(lang));
}
