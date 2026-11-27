const ZERNIO_BASE_URL = "https://zernio.com/api/v1";

export class ZernioApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ZernioApiError";
  }
}

export async function zernioRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const apiKey = process.env.ZERNIO_API_KEY;
  if (!apiKey) throw new ZernioApiError("Zernio is not configured on the server.", 503);

  const response = await fetch(`${ZERNIO_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload?.message === "string" ? payload.message : "Zernio request failed.";
    throw new ZernioApiError(message, response.status);
  }
  return payload as T;
}
