import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";

export async function GET() {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  return NextResponse.json({
    zernio: Boolean(process.env.ZERNIO_API_KEY),
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
  });
}
