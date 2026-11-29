import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

const PROFILE_ID = process.env.SAMORA_ZERNIO_PROFILE_ID;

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

function mergeAnalytics(instagram: Record<string, unknown> | null, facebook: Record<string, unknown> | null) {
  const ig = (instagram ?? {}) as Record<string, any>;
  const fb = (facebook ?? {}) as Record<string, any>;
  const igTotals = ig.totals ?? {};
  const fbTotals = fb.totals ?? {};
  const keys = ["impressions", "reach", "likes", "comments", "shares", "saves", "clicks", "views"];
  const totals: Record<string, number> = {};
  for (const key of keys) totals[key] = Number(igTotals[key] ?? 0) + Number(fbTotals[key] ?? 0);
  const dailyMap = new Map<string, Record<string, number>>();
  for (const day of [...(Array.isArray(ig.daily) ? ig.daily : []), ...(Array.isArray(fb.daily) ? fb.daily : [])]) {
    const current = dailyMap.get(day.date) ?? { impressions: 0, reach: 0, engagement: 0, views: 0, followersGained: 0 };
    for (const key of Object.keys(current)) current[key] += Number(day[key] ?? 0);
    dailyMap.set(day.date, current);
  }
  const daily = [...dailyMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, values]) => ({ date, ...values }));
  const topPosts = [...(Array.isArray(ig.topPosts) ? ig.topPosts : []), ...(Array.isArray(fb.topPosts) ? fb.topPosts : [])]
    .sort((a, b) => Number(b.metrics?.engagementRate ?? 0) - Number(a.metrics?.engagementRate ?? 0)).slice(0, 5);
  const recentPosts = [...(Array.isArray(ig.recentPosts) ? ig.recentPosts : []), ...(Array.isArray(fb.recentPosts) ? fb.recentPosts : [])]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()).slice(0, 10);
  return {
    dateRange: ig.dateRange ?? fb.dateRange,
    totals,
    followers: { current: Number(ig.followers?.current ?? 0) + Number(fb.followers?.current ?? 0), gained: Number(ig.followers?.gained ?? 0) + Number(fb.followers?.gained ?? 0) },
    daily,
    topPosts,
    recentPosts,
    dataAsOf: [ig.dataAsOf, fb.dataAsOf].filter(Boolean).sort().at(-1) ?? null,
  };
}

export async function GET() {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  if (!PROFILE_ID) return NextResponse.json({ error: "Social profile ID is not configured." }, { status: 503 });

  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 29);
  const date = (value: Date) => value.toISOString().slice(0, 10);
  const range = { from: date(from), to: date(to) };
  const q = (values: Record<string, string>) => new URLSearchParams(values).toString();

  const [instagram, facebook, instagramInbox, facebookInbox, instagramComments, facebookComments] = await Promise.all([
    read<Record<string, any>>(`/analytics/dashboard?${q({ profileId: PROFILE_ID, platform: "instagram", fromDate: range.from, toDate: range.to, topPosts: "5", recentPosts: "5" })}`),
    read<Record<string, any>>(`/analytics/dashboard?${q({ profileId: PROFILE_ID, platform: "facebook", fromDate: range.from, toDate: range.to, topPosts: "5", recentPosts: "5" })}`),
    read<Record<string, unknown>>(`/inbox/conversations?${q({ profileId: PROFILE_ID, platform: "instagram", limit: "5", sortOrder: "desc" })}`),
    read<Record<string, unknown>>(`/inbox/conversations?${q({ profileId: PROFILE_ID, platform: "facebook", limit: "5", sortOrder: "desc" })}`),
    read<Record<string, unknown>>(`/inbox/comments?${q({ profileId: PROFILE_ID, platform: "instagram", limit: "5", sortBy: "date", sortOrder: "desc", view: "summary" })}`),
    read<Record<string, unknown>>(`/inbox/comments?${q({ profileId: PROFILE_ID, platform: "facebook", limit: "5", sortBy: "date", sortOrder: "desc", view: "summary" })}`),
  ]);

  const combined = instagram.data && facebook.data ? mergeAnalytics(instagram.data, facebook.data) : null;
  return NextResponse.json({
    range,
    analytics: { data: combined, error: instagram.error || facebook.error },
    platformAnalytics: { instagram, facebook },
    inbox: { instagram: instagramInbox, facebook: facebookInbox },
    activity: { instagram: instagramComments, facebook: facebookComments },
    syncedAt: new Date().toISOString(),
  });
}
