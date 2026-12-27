import { NextRequest, NextResponse } from "next/server";
import { isLang } from "@/i18n/config";
import { consumeRate, RATE_RULES } from "@/lib/rateLimit";
import { securityRequest } from "@/lib/security/signals";
import { sharedSearch } from "@/lib/sharedSearch";

export const dynamic = "force-dynamic";

const MAX_QUERY = 100;

/** 공개 검색. 로그인 없이 쓰므로 검색어 길이를 제한하고 IP별 요청 한도를 둔다(검색 반복으로 CPU를 묶지 못하게). */
export async function GET(req: NextRequest) {
  const context = securityRequest(req);
  if (context.ip && !consumeRate(`search:${context.ip}`, RATE_RULES.search, { ...context, status: 429, detail: "검색 요청 한도 초과" })) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": "5", "Cache-Control": "no-store" } });
  }
  const lang = req.nextUrl.searchParams.get("lang");
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, MAX_QUERY);
  const results = q.trim().length > 0 ? await (await sharedSearch())(isLang(lang) ? lang : "ko", q, 20) : [];
  return NextResponse.json({ query: q, results }, { headers: { "Cache-Control": "private, max-age=30" } });
}
