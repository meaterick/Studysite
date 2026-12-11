import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/content/searchIndex";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const results = q.trim().length > 0 ? searchCatalog(q, 20) : [];
  return NextResponse.json({ query: q, results }, { headers: { "Cache-Control": "private, max-age=30" } });
}
