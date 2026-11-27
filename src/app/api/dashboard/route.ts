import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

const PROFILE_ID = "6b09b07f50134a74bf0f5735";
const ACCOUNTS = {
  instagram: "6b09b0930f866261f09bc228",
  facebook: "6b09b15579792691f4f655f9",
};

async function read<T>(path: string): Promise<{ data: T | null; error: string | null }> {
  try {
    return { data: await zernioRequest<T>(path), error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof ZernioApiError
        ? error.message
        : "This data could not be loaded right now.",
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
  const [analytics, instagramInbox, facebookInbox, instagramComments, facebookComments] = await Promise.all([
    read<Record<string, unknown>>(`/analytics/daily-metrics?${q({ profileId: PROFILE_ID, fromDate: range.from, toDate: range.to })}`),
    read<Record<string, unknown>>(`/inbox/conversations?${q({ accountId: ACCOUNTS.instagram, platform: "instagram", limit: "5", sortOrder: "desc" })}`),
    read<Record<string, unknown>>(`/inbox/conversations?${q({ accountId: ACCOUNTS.facebook, platform: "facebook", limit: "5", sortOrder: "desc" })}`),
    read<Record<string, unknown>>(`/inbox/comments?${q({ accountId: ACCOUNTS.instagram, platform: "instagram", limit: "5", sortBy: "date", sortOrder: "desc", view: "summary" })}`),
    read<Record<string, unknown>>(`/inbox/comments?${q({ accountId: ACCOUNTS.facebook, platform: "facebook", limit: "5", sortBy: "date", sortOrder: "desc", view: "summary" })}`),
  ]);

  return NextResponse.json({
    range,
    analytics,
    inbox: {
      instagram: instagramInbox,
      facebook: facebookInbox,
    },
    activity: {
      instagram: instagramComments,
      facebook: facebookComments,
    },
    channels: [
      { platform: "instagram", accountId: ACCOUNTS.instagram, username: "samorapk2008", name: "SAMORA | Curated Streetwear pk" },
      { platform: "facebook", accountId: ACCOUNTS.facebook, username: "Samora", name: "Samora" },
    ],
    syncedAt: new Date().toISOString(),
  });
}
