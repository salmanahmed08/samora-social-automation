import { NextRequest, NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

export async function GET(request: NextRequest) {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const from = request.nextUrl.searchParams.get("from");
  const to = request.nextUrl.searchParams.get("to");
  if (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) return NextResponse.json({ error: "Invalid from date." }, { status: 400 });
  if (to && !/^\d{4}-\d{2}-\d{2}$/.test(to)) return NextResponse.json({ error: "Invalid to date." }, { status: 400 });

  try {
    const query = new URLSearchParams({ sortBy: "engagement", limit: "20" });
    if (from) query.set("fromDate", from);
    if (to) query.set("toDate", to);
    const data = await zernioRequest<Record<string, unknown>>(`/analytics?${query.toString()}`);
    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof ZernioApiError ? error.status : 502;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load analytics." }, { status });
  }
}
