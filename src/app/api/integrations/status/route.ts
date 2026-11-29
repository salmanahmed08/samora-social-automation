import { NextResponse } from "next/server";
import { requireDashboardUser } from "@/lib/supabase/server";
import { zernioRequest, ZernioApiError } from "@/lib/zernio";

type SocialAccount = {
  id?: string;
  _id?: string;
  platform: string;
  username?: string;
  displayName?: string;
  status?: string;
  profileUrl?: string;
};

type AccountHealth = {
  accountId: string;
  platform: string;
  username?: string;
  displayName?: string;
  status: "healthy" | "warning" | "error";
  canPost?: boolean;
  canFetchAnalytics?: boolean;
  tokenStatus?: { valid?: boolean; expiresAt?: string; expiresIn?: string; needsRefresh?: boolean };
  permissions?: { missingRequired?: string[]; optional?: Array<{ scope: string; granted: boolean }> };
  issues?: string[];
  recommendations?: string[];
};

async function readHealth(account: SocialAccount) {
  const accountId = account.id ?? account._id;
  if (!accountId) return { account, health: null, error: "Zernio account ID is missing." };
  try {
    const health = await zernioRequest<AccountHealth>(`/accounts/${encodeURIComponent(accountId)}/health`);
    return { account, health, error: null };
  } catch (cause) {
    return {
      account,
      health: null,
      error: cause instanceof Error ? cause.message : "Account health could not be checked.",
    };
  }
}

function configured(value: string | undefined) {
  return Boolean(value?.trim());
}

export async function GET() {
  const { user } = await requireDashboardUser().catch(() => ({ user: null }));
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const profileId = process.env.SAMORA_ZERNIO_PROFILE_ID;
  let accounts: SocialAccount[] = [];
  let zernioError: string | null = null;

  try {
    const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";
    const response = await zernioRequest<{ accounts?: SocialAccount[] }>(`/accounts${query}`);
    accounts = response.accounts ?? [];
  } catch (cause) {
    zernioError = cause instanceof ZernioApiError
      ? cause.message
      : "Zernio could not be reached. Check the server credential.";
  }

  const relevantAccounts = accounts
    .filter((account) => account.platform === "instagram" || account.platform === "facebook")
    .map((account) => ({ ...account, id: account.id ?? account._id ?? "" }))
    .filter((account) => Boolean(account.id));
  const checks = await Promise.all(relevantAccounts.map(readHealth));
  const channels = checks.map(({ account, health, error }) => ({
    id: account.id ?? account._id ?? account.username ?? account.platform,
    platform: account.platform,
    username: account.username,
    displayName: account.displayName,
    profileUrl: account.profileUrl,
    status: error ? "error" : health?.status ?? "warning",
    canPost: health?.canPost ?? false,
    canFetchAnalytics: health?.canFetchAnalytics ?? false,
    tokenValid: health?.tokenStatus?.valid ?? false,
    tokenExpiresAt: health?.tokenStatus?.expiresAt ?? null,
    missingPermissions: health?.permissions?.missingRequired ?? [],
    issues: health?.issues ?? (error ? [error] : []),
    recommendations: health?.recommendations ?? [],
  }));

  const bothChannelsPresent = ["instagram", "facebook"].every((platform) =>
    channels.some((channel) => channel.platform === platform)
  );
  const channelFailures = channels.filter((channel) => channel.status !== "healthy").length;
  const zernioStatus = zernioError
    ? "error"
    : !bothChannelsPresent
      ? "warning"
      : channelFailures > 0
        ? "warning"
        : "connected";

  const integrations = [
    {
      id: "zernio",
      label: "Zernio",
      status: zernioStatus,
      detail: zernioError
        ? zernioError
        : `${channels.length} social account(s) checked; Instagram and Facebook ${bothChannelsPresent ? "found" : "not both connected"}.`,
    },
    {
      id: "openai",
      label: "OpenAI",
      status: configured(process.env.OPENAI_API_KEY) ? "configured" : "not_configured",
      detail: configured(process.env.OPENAI_API_KEY) ? "Server credential is configured; live model test is pending." : "Add OPENAI_API_KEY to enable AI content and reply suggestions.",
    },
    {
      id: "whatsapp",
      label: "WhatsApp Business",
      status: configured(process.env.WHATSAPP_ACCESS_TOKEN) && configured(process.env.WHATSAPP_PHONE_NUMBER_ID) ? "configured" : "not_configured",
      detail: configured(process.env.WHATSAPP_ACCESS_TOKEN) && configured(process.env.WHATSAPP_PHONE_NUMBER_ID) ? "Cloud API credentials are present; webhook and send test are pending." : "Cloud API credentials are not fully configured in this app.",
    },
    {
      id: "google_sheets",
      label: "Google Sheets",
      status: configured(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) && configured(process.env.GOOGLE_SPREADSHEET_ID) ? "configured" : "not_configured",
      detail: configured(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) && configured(process.env.GOOGLE_SPREADSHEET_ID) ? "Credentials and spreadsheet ID are present; read test is pending." : "Connect the product spreadsheet and service account.",
    },
    {
      id: "n8n",
      label: "n8n Automation",
      status: configured(process.env.N8N_BASE_URL) && configured(process.env.N8N_WEBHOOK_SECRET) ? "configured" : "not_configured",
      detail: configured(process.env.N8N_BASE_URL) && configured(process.env.N8N_WEBHOOK_SECRET) ? "Endpoint and webhook secret are present; workflow test is pending." : "Optional orchestration service is not configured.",
    },
    {
      id: "voice",
      label: "AI Voice",
      status: configured(process.env.VOICE_PROVIDER) && configured(process.env.VOICE_API_KEY) ? "configured" : "not_configured",
      detail: configured(process.env.VOICE_PROVIDER) && configured(process.env.VOICE_API_KEY) ? "Provider credentials are present; Pakistan number capability is not yet verified." : "Voice provider selection is pending.",
    },
  ];

  return NextResponse.json({
    integrations,
    channels,
    checkedAt: new Date().toISOString(),
    summary: {
      connected: integrations.filter((item) => item.status === "connected").length,
      configured: integrations.filter((item) => item.status === "configured").length,
      warning: integrations.filter((item) => item.status === "warning").length,
      error: integrations.filter((item) => item.status === "error").length,
      notConfigured: integrations.filter((item) => item.status === "not_configured").length,
    },
  });
}
