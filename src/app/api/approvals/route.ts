import { NextRequest, NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";

export async function GET() {
  const { supabase, user } = await requireDashboardUser().catch(() => ({ supabase: null, user: null }));
  if (!user || !supabase) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase
    .from("content_approvals")
    .select("id,title,caption,platforms,media_urls,status,scheduled_for,created_at,updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: "Unable to load approval queue." }, { status: 500 });
  return NextResponse.json({ approvals: data });
}

export async function POST(request: NextRequest) {
  const { supabase, user } = await requireDashboardUser().catch(() => ({ supabase: null, user: null }));
  if (!user || !supabase) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const caption = typeof body?.caption === "string" ? body.caption.trim() : "";
  const platforms = Array.isArray(body?.platforms) ? body.platforms.filter((p: unknown) => typeof p === "string") : [];

  if (!title || !caption || platforms.length === 0) {
    return NextResponse.json({ error: "title, caption and at least one platform are required." }, { status: 400 });
  }
  if (title.length > 160 || caption.length > 5000 || platforms.length > 8) {
    return NextResponse.json({ error: "Content exceeds allowed limits." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("content_approvals")
    .insert({ user_id: user.id, title, caption, platforms, status: "pending_approval" })
    .select("id,title,caption,platforms,status,created_at")
    .single();

  if (error) return NextResponse.json({ error: "Unable to save approval request." }, { status: 500 });
  return NextResponse.json({ approval: data }, { status: 201 });
}
