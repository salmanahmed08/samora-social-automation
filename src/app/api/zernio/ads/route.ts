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
    const to = new Date();
    const from = new Date(to);
    from.setDate(from.getDate() - 29);
    const date = (value: Date) => value.toISOString().slice(0, 10);
    const common = new URLSearchParams({
      accountId,
      adAccountId,
      platform: "facebook",
      fromDate: date(from),
      toDate: date(to),
    });
    const [finance, campaigns, timeline] = await Promise.all([
      zernioRequest<Record<string, unknown>>(`/ads/accounts/finance?${new URLSearchParams({ accountId, adAccountId })}`),
      zernioRequest<Record<string, unknown>>(`/ads/campaigns?${new URLSearchParams({ ...Object.fromEntries(common), limit: "20", source: "all" })}`),
      zernioRequest<Record<string, unknown>>(`/ads/timeline?${common}`),
    ]);
    return NextResponse.json({ finance, campaigns, timeline, range: { from: date(from), to: date(to) } });
  } catch (error) {
    const status = error instanceof ZernioApiError ? error.status : 502;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load Meta Ads data." },
      { status },
    );
  }
}
