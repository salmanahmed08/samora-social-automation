import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

export async function GET() {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const data = await zernioRequest<{ accounts?: unknown[] }>("/accounts");
    return NextResponse.json({ accounts: data.accounts ?? [] });
  } catch (error) {
    const status = error instanceof ZernioApiError ? error.status : 502;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load accounts." }, { status });
  }
}
