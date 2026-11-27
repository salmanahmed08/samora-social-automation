import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

const PROFILE_ID = "6b09b07f50134a74bf0f5735";

async function read<T>(path: string): Promise<{ data: T | null; error: string | null }> {
  try {
    return { data: await zernioRequest<T>(path), error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof ZernioApiError ? error.message : "This data could not be loaded right now.",
    };
  }
}

export async function GET() {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 29);
  const date = (value: Date) => value.toISOString().slice(0, 10);
  const range = { from: date(from), to: date(to) };
  const q = (values: Record<string, string>) => new URLSearchParams(values).toString();

  const [analytics, instagram, facebook, instagramInbox, facebookInbox, instagramComments, facebookComments] = await Promise.all([
    read<Record<string, unknown>>(`/analytics/dashboard?${q({ profileId: PROFILE_ID, platform: "all", fromDate: range.from, toDate: range.to, topPosts: "5", recentPosts: "5" })}`),
    read<Record<string, unknown>>(`/analytics/dashboard?${q({ profileId: PROFILE_ID, platform: "instagram", fromDate: range.from, toDate: range.to, topPosts: "3", recentPosts: "3" })}`),
    read<Record<string, unknown>>(`/analytics/dashboard?${q({ profileId: PROFILE_ID, platform: "facebook", fromDate: range.from, toDate: range.to, topPosts: "3", recentPosts: "3" })}`),
    read<Record<string, unknown>>(`/inbox/conversations?${q({ profileId: PROFILE_ID, platform: "instagram", limit: "5", sortOrder: "desc" })}`),
    read<Record<string, unknown>>(`/inbox/conversations?${q({ profileId: PROFILE_ID, platform: "facebook", limit: "5", sortOrder: "desc" })}`),
    read<Record<string, unknown>>(`/inbox/comments?${q({ profileId: PROFILE_ID, platform: "instagram", limit: "5", sortBy: "date", sortOrder: "desc", view: "summary" })}`),
    read<Record<string, unknown>>(`/inbox/comments?${q({ profileId: PROFILE_ID, platform: "facebook", limit: "5", sortBy: "date", sortOrder: "desc", view: "summary" })}`),
  ]);

  return NextResponse.json({
    range,
    analytics,
    platformAnalytics: { instagram, facebook },
    inbox: { instagram: instagramInbox, facebook: facebookInbox },
    activity: { instagram: instagramComments, facebook: facebookComments },
    syncedAt: new Date().toISOString(),
  });
}
