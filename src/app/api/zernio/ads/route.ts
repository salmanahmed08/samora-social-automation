import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

export async function GET() {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const accountId = process.env.ZERNIO_META_SOCIAL_ACCOUNT_ID;
  const adAccountId = process.env.ZERNIO_META_AD_ACCOUNT_ID;
  if (!accountId || !adAccountId) {
    return NextResponse.json({ error: "Meta Ads account IDs are not configured." }, { status: 503 });
  }

  try {
    const params = new URLSearchParams({
      accountId,
      adAccountId,
      platform: "facebook",
      limit: "20",
      source: "all",
    });
    const [adAccounts, campaigns] = await Promise.all([
      zernioRequest<Record<string, unknown>>(`/ad-accounts?${new URLSearchParams({ accountId, live: "true" })}`),
      zernioRequest<Record<string, unknown>>(`/ads/campaigns?${params}`),
    ]);
    return NextResponse.json({ adAccounts, campaigns });
  } catch (error) {
    const status = error instanceof ZernioApiError ? error.status : 502;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load Meta Ads data." },
      { status },
    );
  }
}
